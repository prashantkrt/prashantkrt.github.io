/*
 * Debugger tracers. Each one runs the program once and records every executed line:
 *   step   = { l: line, f: function, d: depth, v: [[name, value]], o: output length }
 *   result = { steps, output, error, compileError, errorLine, truncated, engine, codePoints }
 * The panel in compiler-debug.js then moves forwards and backwards through the recording.
 */
(function () {
  'use strict';

  const MARK = '@@DBG@@';
  const MAX_STEPS = 600;
  const ACORN_SRC = 'https://cdn.jsdelivr.net/npm/acorn@8.14.0/dist/acorn.js';
  const ACORN_SRI = 'sha384-QoXUlHTFkLIpGEiQL1Rr+czKBhMO4sCNoX37mnWcXTrISFO/a6PC4dpqecmGuIjz';

  const b64 = (text) => {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    bytes.forEach((byte) => { bin += String.fromCharCode(byte); });
    return btoa(bin);
  };

  // Harnesses send gzip + base64 JSON so long recordings stay within service output limits.
  async function decode(payload) {
    const bytes = Uint8Array.from(atob(payload.trim()), (c) => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(stream).text());
  }

  async function fromStdout(stdout, failure) {
    const at = (stdout || '').lastIndexOf(MARK);
    if (at < 0) throw new Error(failure || 'The debug run returned no data (it may have exceeded the time limit).');
    return decode(stdout.slice(at + MARK.length).split('\n')[0]);
  }

  /* ---------- Python ---------- */

  const pythonHarness = (code, stdin) => `
import sys, json, base64, gzip, io, reprlib, types, builtins, traceback

_SRC = base64.b64decode("${b64(code)}").decode()
_IN = base64.b64decode("${b64(stdin)}").decode()
_steps = []
_out = io.StringIO()

class _Stop(BaseException):
    pass

_r = reprlib.Repr()
_r.maxstring = 60
_r.maxother = 60
_r.maxlist = _r.maxtuple = _r.maxset = 12
_r.maxdict = 8
_r.maxlevel = 3

def _val(v):
    try:
        if type(v).__repr__ is object.__repr__ and hasattr(v, '__dict__'):
            s = type(v).__name__ + '(' + ', '.join(k + '=' + _r.repr(x) for k, x in list(vars(v).items())[:8]) + ')'
        else:
            s = _r.repr(v)
    except Exception:
        s = '<' + type(v).__name__ + '>'
    return s if len(s) <= 120 else s[:117] + '...'

_SKIP = (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)

def _vars(frame):
    found = []
    for k, v in list(frame.f_locals.items()):
        if k.startswith('__') or k.startswith('.') or isinstance(v, _SKIP):
            continue
        found.append([k, _val(v)])
        if len(found) >= 30:
            break
    return found

def _record(frame, extra=None):
    if len(_steps) >= ${MAX_STEPS} or _out.tell() > 20000:
        raise _Stop
    depth, f = 0, frame.f_back
    while f:
        if f.f_code.co_filename == 'main.py':
            depth += 1
        f = f.f_back
    name = frame.f_code.co_name
    _steps.append({'l': frame.f_lineno, 'f': 'main' if name == '<module>' else name, 'd': depth,
                   'v': _vars(frame) + ([extra] if extra else []), 'o': _out.tell()})

def _trace(frame, event, arg):
    if frame.f_code.co_filename != 'main.py':
        return None
    if event == 'line':
        _record(frame)
    elif event == 'return' and (arg is not None or frame.f_code.co_name == '<module>'):
        _record(frame, None if frame.f_code.co_name == '<module>' else ['return value', _val(arg)])
    return _trace

def _run():
    res = {'steps': _steps, 'output': '', 'error': '', 'compileError': '', 'errorLine': 0, 'truncated': False}
    try:
        program = compile(_SRC, 'main.py', 'exec')
    except SyntaxError as e:
        res['compileError'] = ''.join(traceback.format_exception_only(type(e), e))
        res['errorLine'] = e.lineno or 0
        return res
    old = sys.stdin, sys.stdout, sys.stderr
    sys.stdin, sys.stdout, sys.stderr = io.StringIO(_IN), _out, _out
    try:
        sys.settrace(_trace)
        exec(program, {'__name__': '__main__', '__builtins__': builtins})
    except _Stop:
        res['truncated'] = True
    except SystemExit:
        pass
    except BaseException as e:
        sys.settrace(None)
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == 'main.py']
        res['errorLine'] = frames[-1].lineno if frames else 0
        res['error'] = 'Traceback (most recent call last):\\n' + ''.join(
            '  File "main.py", line %d, in %s\\n' % (f.lineno, f.name) for f in frames[-6:]
        ) + ''.join(traceback.format_exception_only(type(e), e))
    finally:
        sys.settrace(None)
        sys.stdin, sys.stdout, sys.stderr = old
    res['output'] = _out.getvalue()[:20000]
    return res

_payload = base64.b64encode(gzip.compress(json.dumps(_run()).encode())).decode()
`;

  async function tracePython({ code, stdin, wandbox, deps, onStatus }) {
    const harness = pythonHarness(code, stdin);
    const printed = harness + `sys.__stdout__.write('${MARK}' + _payload + '\\n')\n`;
    let result;
    let engine;
    if (wandbox) {
      onStatus('Recording on ' + wandbox + '...');
      const data = await deps.runWandbox(wandbox, printed, '');
      result = await fromStdout(data.program_output, data.program_error || data.compiler_message);
      engine = wandbox;
    } else {
      try {
        const py = await deps.loadPyodideRuntime(onStatus);
        onStatus('Recording in browser Python...');
        const scope = py.toPy({});
        try {
          result = await decode(py.runPython(harness + '_payload\n', { globals: scope }));
        } finally {
          scope.destroy();
        }
        engine = 'Python 3.12 (browser)';
      } catch (err) {
        if (!/Pyodide CDN/i.test(String(err && err.message))) throw err;
        const data = await deps.runCodapi('python', { 'main.py': printed }, '');
        result = await fromStdout(data.stdout, data.stderr);
        engine = 'Python (cloud)';
      }
    }
    return Object.assign(result, { engine, codePoints: true });
  }

  /* ---------- Java: a JDI debugger that runs next to the program on the server ---------- */

  const javaHarness = (code, stdin, fileName, release) => `
import com.sun.jdi.*;
import com.sun.jdi.connect.*;
import com.sun.jdi.event.*;
import com.sun.jdi.request.*;
import javax.tools.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.zip.GZIPOutputStream;

public class Main {
  static final StringBuilder steps = new StringBuilder();
  static final Set<String> userClasses = new LinkedHashSet<>();
  static StepRequest step;
  static Path out;
  static int count = 0;

  static final String LAUNCHER = String.join("\\n",
    "import java.io.*;",
    "import java.lang.reflect.*;",
    "public class DbgLaunch__ {",
    "  static void done() {}",
    "  public static void main(String[] args) throws Throwable {",
    "    File dir = new File(args[0]);",
    "    PrintStream ps = new PrintStream(new FileOutputStream(new File(dir, \\"out.txt\\")), true, \\"UTF-8\\");",
    "    System.setOut(ps);",
    "    System.setErr(ps);",
    "    System.setIn(new FileInputStream(new File(dir, \\"in.txt\\")));",
    "    try {",
    "      Method main = null;",
    "      for (int i = 1; i < args.length && main == null; i++) {",
    "        for (Method m : Class.forName(args[i], false, DbgLaunch__.class.getClassLoader()).getDeclaredMethods()) {",
    "          if (m.getName().equals(\\"main\\") && (m.getParameterCount() == 0 || m.getParameterTypes()[0] == String[].class)) { main = m; break; }",
    "        }",
    "      }",
    "      if (main == null) throw new RuntimeException(\\"No main method found\\");",
    "      main.setAccessible(true);",
    "      Object self = null;",
    "      if (!Modifier.isStatic(main.getModifiers())) {",
    "        Constructor<?> c = main.getDeclaringClass().getDeclaredConstructor();",
    "        c.setAccessible(true);",
    "        self = c.newInstance();",
    "      }",
    "      main.invoke(self, main.getParameterCount() == 0 ? new Object[0] : new Object[] { new String[0] });",
    "    } catch (Throwable e) {",
    "      Throwable t = e instanceof InvocationTargetException || e instanceof ExceptionInInitializerError ? e.getCause() : e;",
    "      try (PrintStream err = new PrintStream(new FileOutputStream(new File(dir, \\"err.txt\\")), true, \\"UTF-8\\")) {",
    "        err.println(\\"Exception in thread \\\\\\"main\\\\\\" \\" + t);",
    "        for (StackTraceElement f : t.getStackTrace()) {",
    "          String n = f.getClassName();",
    "          if (n.startsWith(\\"jdk.\\") || n.startsWith(\\"java.lang.reflect\\") || n.equals(\\"DbgLaunch__\\")) continue;",
    "          err.println(\\"\\\\tat \\" + f);",
    "        }",
    "      }",
    "    }",
    "    done();",
    "  }",
    "}");

  static String text(String b) {
    return new String(Base64.getDecoder().decode(b), StandardCharsets.UTF_8);
  }

  static String q(String s) {
    StringBuilder b = new StringBuilder("\\"");
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '"' || c == '\\\\') b.append('\\\\').append(c);
      else if (c < 32 || Character.isSurrogate(c)) b.append(String.format("\\\\u%04x", (int) c));
      else b.append(c);
    }
    return b.append('"').toString();
  }

  static String cut(String s) {
    return s.length() <= 120 ? s : s.substring(0, 117) + "...";
  }

  static String read(Path p) {
    try {
      return Files.exists(p) ? new String(Files.readAllBytes(p), StandardCharsets.UTF_8) : "";
    } catch (IOException e) {
      return "";
    }
  }

  static String shortName(String type) {
    return type.substring(type.lastIndexOf('.') + 1);
  }

  static String format(Value v, ThreadReference thread, int depth) {
    try {
      if (v == null) return "null";
      if (v instanceof CharValue) return "'" + ((CharValue) v).value() + "'";
      if (v instanceof PrimitiveValue) return v.toString();
      if (v instanceof StringReference) {
        String s = ((StringReference) v).value();
        return "\\"" + (s.length() <= 60 ? s : s.substring(0, 57) + "...") + "\\"";
      }
      if (v instanceof ArrayReference) {
        ArrayReference a = (ArrayReference) v;
        if (depth > 1) return "[...]";
        int n = Math.min(a.length(), 12);
        StringJoiner j = new StringJoiner(", ", "[", a.length() > n ? ", ... " + a.length() + " items]" : "]");
        for (Value item : n == 0 ? List.<Value>of() : a.getValues(0, n)) j.add(format(item, thread, depth + 1));
        return j.toString();
      }
      ObjectReference o = (ObjectReference) v;
      ReferenceType type = o.referenceType();
      String name = type.name();
      if (userClasses.contains(name)) {
        if (depth > 1) return shortName(name);
        StringJoiner j = new StringJoiner(", ", shortName(name) + " {", "}");
        int n = 0;
        for (Field f : type.allFields()) {
          if (f.isStatic() || f.isSynthetic()) continue;
          if (n++ == 8) { j.add("..."); break; }
          j.add(f.name() + "=" + format(o.getValue(f), thread, depth + 1));
        }
        return j.toString();
      }
      boolean printable = (name.startsWith("java.lang.") || name.startsWith("java.util.") || name.startsWith("java.math.") || name.startsWith("java.time."))
          && !name.equals("java.util.Scanner") && !name.equals("java.util.Random") && !name.contains("Stream");
      if (printable && type instanceof ClassType) {
        Method m = ((ClassType) type).concreteMethodByName("toString", "()Ljava/lang/String;");
        if (m != null && !m.declaringType().name().equals("java.lang.Object")) {
          Value r = o.invokeMethod(thread, m, List.of(), ObjectReference.INVOKE_SINGLE_THREADED);
          if (r instanceof StringReference) return cut(((StringReference) r).value());
        }
      }
      return shortName(name);
    } catch (Exception e) {
      return "?";
    }
  }

  static void record(ThreadReference thread) throws Exception {
    List<StackFrame> frames = thread.frames();
    StackFrame top = frames.get(0);
    Location at = top.location();
    if (!userClasses.contains(at.declaringType().name()) || at.lineNumber() < 1) return;
    int depth = -1;
    for (StackFrame f : frames) if (userClasses.contains(f.location().declaringType().name())) depth++;
    Method method = at.method();
    String fn = method.isConstructor() ? "new " + shortName(at.declaringType().name())
        : method.isStaticInitializer() ? "static init" : method.name();

    // Read every value first: invoking toString() later invalidates the stack frame.
    Map<String, Value> vars = new LinkedHashMap<>();
    ObjectReference self = top.thisObject();
    if (self != null) vars.put("this", self);
    try {
      for (LocalVariable lv : top.visibleVariables()) vars.put(lv.name(), top.getValue(lv));
    } catch (AbsentInformationException e) {
      // lambdas and bridge methods may carry no local table
    }
    ReferenceType type = at.declaringType();
    for (Field f : type.fields()) {
      if (vars.size() >= 30) break;
      if (f.isStatic() && !f.isSynthetic() && !f.isFinal()) vars.put(shortName(type.name()) + "." + f.name(), type.getValue(f));
    }

    if (count > 0) steps.append(',');
    count++;
    steps.append("{\\"l\\":").append(at.lineNumber()).append(",\\"f\\":").append(q(fn))
        .append(",\\"d\\":").append(Math.max(depth, 0)).append(",\\"o\\":").append(read(out).length()).append(",\\"v\\":[");
    step.disable();
    boolean first = true;
    for (Map.Entry<String, Value> e : vars.entrySet()) {
      if (!first) steps.append(',');
      first = false;
      steps.append('[').append(q(e.getKey())).append(',').append(q(format(e.getValue(), thread, 0))).append(']');
    }
    step.enable();
    steps.append("]}");
  }

  static void emit(String error, String compileError, boolean truncated, String output) throws Exception {
    String json = "{\\"steps\\":[" + steps + "],\\"output\\":" + q(output.length() > 20000 ? output.substring(0, 20000) : output)
        + ",\\"error\\":" + q(error) + ",\\"compileError\\":" + q(compileError) + ",\\"errorLine\\":0,\\"truncated\\":" + truncated + "}";
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    try (GZIPOutputStream gz = new GZIPOutputStream(bytes)) {
      gz.write(json.getBytes(StandardCharsets.UTF_8));
    }
    System.out.println("${MARK}" + Base64.getEncoder().encodeToString(bytes.toByteArray()));
  }

  public static void main(String[] args) throws Exception {
    Path dir = Files.createTempDirectory("dbg");
    Path src = dir.resolve("${fileName}");
    Path launcher = dir.resolve("DbgLaunch__.java");
    Files.writeString(src, text("${b64(code)}"));
    Files.writeString(launcher, LAUNCHER);
    Files.writeString(dir.resolve("in.txt"), text("${b64(stdin)}"));
    out = dir.resolve("out.txt");

    List<String> options = new ArrayList<>(List.of("-g", "-encoding", "UTF-8", "-d", dir.toString()));
    ${release ? `options.addAll(List.of("--release", "${release}", "-Xlint:-options"));` : ''}
    options.add(src.toString());
    options.add(launcher.toString());
    ByteArrayOutputStream log = new ByteArrayOutputStream();
    if (ToolProvider.getSystemJavaCompiler().run(null, log, log, options.toArray(new String[0])) != 0) {
      emit("", log.toString("UTF-8").replace(dir.toString() + "/", ""), false, "");
      return;
    }

    try (var files = Files.walk(dir)) {
      files.map(p -> dir.relativize(p).toString())
          .filter(n -> n.endsWith(".class") && !n.startsWith("DbgLaunch__"))
          .forEach(n -> userClasses.add(n.substring(0, n.length() - 6).replace('/', '.')));
    }
    List<String> candidates = new ArrayList<>(userClasses);
    candidates.removeIf(n -> n.contains("$"));
    String preferred = "${fileName}".replace(".java", "");
    candidates.sort(Comparator.comparing(n -> shortName(n).equals(preferred) ? 0 : 1));

    LaunchingConnector connector = Bootstrap.virtualMachineManager().defaultConnector();
    Map<String, Connector.Argument> a = connector.defaultArguments();
    a.get("main").setValue("DbgLaunch__ " + dir + " " + String.join(" ", candidates).replace("$", "\\\\$"));
    a.get("options").setValue("-cp " + dir + " -Xmx32m -XX:TieredStopAtLevel=1");
    VirtualMachine vm = connector.launch(a);
    EventRequestManager requests = vm.eventRequestManager();

    List<MethodEntryRequest> entries = new ArrayList<>();
    for (String name : userClasses) {
      MethodEntryRequest r = requests.createMethodEntryRequest();
      r.addClassFilter(name);
      r.enable();
      entries.add(r);
    }
    MethodEntryRequest finish = requests.createMethodEntryRequest();
    finish.addClassFilter("DbgLaunch__");
    finish.enable();

    boolean truncated = false;
    long deadline = System.currentTimeMillis() + 6000;
    try {
      loop:
      while (true) {
        EventSet set = vm.eventQueue().remove(1000);
        if (System.currentTimeMillis() > deadline) { truncated = true; break; }
        if (set == null) continue;
        for (Event e : set) {
          if (e instanceof MethodEntryEvent) {
            MethodEntryEvent entry = (MethodEntryEvent) e;
            if (entry.method().declaringType().name().equals("DbgLaunch__")) {
              if (!entry.method().name().equals("done")) continue;
              if (step != null) step.disable();
              finish.disable();
            } else if (step == null) {
              for (MethodEntryRequest r : entries) r.disable();
              step = requests.createStepRequest(entry.thread(), StepRequest.STEP_LINE, StepRequest.STEP_INTO);
              for (String skip : new String[] {"java.*", "javax.*", "jdk.*", "sun.*", "com.sun.*", "DbgLaunch__"}) step.addClassExclusionFilter(skip);
              step.enable();
              record(entry.thread());
            }
          } else if (e instanceof StepEvent) {
            record(((StepEvent) e).thread());
            if (count >= ${MAX_STEPS} || (Files.exists(out) && Files.size(out) > 20000)) { truncated = true; break loop; }
          }
        }
        set.resume();
      }
    } catch (VMDisconnectedException done) {
      // the program finished
    }
    if (truncated) vm.process().destroyForcibly();
    emit(read(dir.resolve("err.txt")), "", truncated, read(out));
  }
}
`;

  async function traceJava({ code, stdin, verId, deps, onStatus }) {
    const publicClass = code.match(/\bpublic\s+(?:final\s+|abstract\s+)?(?:class|record|enum|interface)\s+([A-Za-z_]\w*)/);
    const fileName = (publicClass ? publicClass[1] : 'Main') + '.java';
    const release = verId === '25' ? '' : verId;
    onStatus('Compiling and recording on the Java server...');
    const data = await deps.runWandbox('openjdk-jdk-22+36', javaHarness(code, stdin, fileName, release), '');
    const result = await fromStdout(data.program_output, data.compiler_message || data.program_error);
    const failed = /:(\d+): error:/.exec(result.compileError) || /\bat [^\n(]+\([\w$]+\.java:(\d+)\)/.exec(result.error);
    result.errorLine = failed ? Number(failed[1]) : 0;
    result.engine = release ? 'OpenJDK 22 (--release ' + release + ')' : 'OpenJDK 22';
    return result;
  }

  /* ---------- JavaScript: instrument the source, run it in a worker ---------- */

  let acornPromise = null;

  function loadAcorn() {
    if (window.acorn) return Promise.resolve(window.acorn);
    if (acornPromise) return acornPromise;
    acornPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = ACORN_SRC;
      script.integrity = ACORN_SRI;
      script.crossOrigin = 'anonymous';
      script.onload = () => resolve(window.acorn);
      script.onerror = () => {
        acornPromise = null;
        script.remove();
        reject(new Error('Could not load the JavaScript parser (offline or CDN blocked).'));
      };
      document.head.appendChild(script);
    });
    return acornPromise;
  }

  const isNode = (value) => value && typeof value.type === 'string';
  const childNodes = (node) => Object.keys(node).flatMap((key) => (Array.isArray(node[key]) ? node[key] : [node[key]]).filter(isNode));

  function patternNames(pattern, into) {
    if (!pattern) return into;
    if (pattern.type === 'Identifier') into.push(pattern.name);
    else if (pattern.type === 'ObjectPattern') pattern.properties.forEach((p) => patternNames(p.type === 'RestElement' ? p.argument : p.value, into));
    else if (pattern.type === 'ArrayPattern') pattern.elements.forEach((p) => patternNames(p, into));
    else if (pattern.type === 'RestElement') patternNames(pattern.argument, into);
    else if (pattern.type === 'AssignmentPattern') patternNames(pattern.left, into);
    return into;
  }

  function declaredNames(statements) {
    const names = [];
    statements.forEach((s) => {
      if (s.type === 'VariableDeclaration') s.declarations.forEach((d) => patternNames(d.id, names));
    });
    return names;
  }

  function instrument(acorn, code) {
    const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, locations: true });
    const inserts = [];
    let order = 0;
    const insert = (pos, text) => inserts.push({ pos, text, order: order++ });
    const probe = (node, scope) => {
      const names = [...new Set(scope)].filter((n) => !n.startsWith('__db'));
      return '__dbs(__dbf,' + node.loc.start.line + ',[' + names.map((n) => '["' + n + '",()=>' + n + ']').join(',') + ']);';
    };

    const statements = (list, scope) => {
      const inner = scope.concat(declaredNames(list));
      list.forEach((s) => {
        if (s.type !== 'FunctionDeclaration' && s.type !== 'EmptyStatement' && !s.directive) insert(s.start, probe(s, inner));
        visit(s, inner, '');
      });
    };
    // A single-statement body gets braces so the probe stays inside it.
    const body = (node, scope) => {
      if (!node) return;
      if (node.type === 'BlockStatement') {
        statements(node.body, scope);
        return;
      }
      insert(node.start, '{' + probe(node, scope));
      visit(node, scope, '');
      insert(node.end, '}');
    };

    const fn = (node, scope, name) => {
      const params = node.params.reduce((all, p) => patternNames(p, all), []);
      const label = JSON.stringify((node.id && node.id.name) || name || 'anonymous');
      const inner = params.slice();
      node.params.forEach((p) => visit(p, scope, ''));
      const open = 'const __dbf=__dbe(' + label + ');try{';
      const close = '}finally{__dbx(__dbf)}';
      if (node.body.type !== 'BlockStatement') {
        const from = node.params.length ? node.params[node.params.length - 1].end : node.start;
        insert(code.indexOf('=>', from) + 2, '{' + open + probe(node.body, inner) + 'return (');
        visit(node.body, inner, '');
        insert(node.end, ')' + close + '}');
        return;
      }
      const list = node.body.body;
      const first = list.find((s) => !s.directive);
      insert(first ? first.start : node.body.end - 1, open);
      statements(list, inner);
      insert(node.body.end - 1, close);
    };

    function visit(node, scope, name) {
      switch (node.type) {
        case 'FunctionDeclaration':
        case 'FunctionExpression':
        case 'ArrowFunctionExpression':
          fn(node, scope, name);
          return;
        case 'BlockStatement':
        case 'StaticBlock':
          statements(node.body, scope);
          return;
        case 'IfStatement':
          visit(node.test, scope, '');
          body(node.consequent, scope);
          body(node.alternate, scope);
          return;
        case 'ForStatement':
        case 'ForInStatement':
        case 'ForOfStatement': {
          const head = node.init || node.left;
          const inner = head && head.type === 'VariableDeclaration' ? scope.concat(declaredNames([head])) : scope;
          childNodes(node).filter((c) => c !== node.body).forEach((c) => visit(c, inner, ''));
          body(node.body, inner);
          return;
        }
        case 'WhileStatement':
        case 'DoWhileStatement':
        case 'WithStatement':
          visit(node.test || node.object, scope, '');
          body(node.body, scope);
          return;
        case 'SwitchStatement': {
          visit(node.discriminant, scope, '');
          const inner = scope.concat(declaredNames(node.cases.flatMap((c) => c.consequent)));
          node.cases.forEach((c) => {
            if (c.test) visit(c.test, inner, '');
            statements(c.consequent, inner);
          });
          return;
        }
        case 'CatchClause':
          statements(node.body.body, scope.concat(patternNames(node.param, [])));
          return;
        case 'VariableDeclarator':
          if (node.init) visit(node.init, scope, node.id.name || '');
          return;
        case 'AssignmentExpression':
          visit(node.left, scope, '');
          visit(node.right, scope, node.left.name || (node.left.property && node.left.property.name) || '');
          return;
        case 'Property':
        case 'MethodDefinition':
        case 'PropertyDefinition': {
          if (node.computed) visit(node.key, scope, '');
          const key = node.key.name || node.key.value || '';
          if (!node.value) return;
          // Shorthand methods start their function node at "(", so the parameters are handled the same way.
          visit(node.value, scope, String(key));
          return;
        }
        default:
          childNodes(node).forEach((c) => visit(c, scope, ''));
      }
    }

    statements(ast.body, []);
    inserts.sort((a, b) => a.pos - b.pos || a.order - b.order);
    let result = '';
    let last = 0;
    inserts.forEach((ins) => {
      result += code.slice(last, ins.pos) + ins.text;
      last = ins.pos;
    });
    return result + code.slice(last);
  }

  // Serialised into the worker.
  function jsRuntime() {
    self.onmessage = (ev) => {
      const { code, stdinLines, max } = ev.data;
      let depth = 0;
      let count = 0;
      let printed = 0;
      let busy = false;
      let line = 0;
      let inputAt = 0;
      const Halt = { halt: true };

      const show = (v, level, seen) => {
        if (typeof v === 'string') return JSON.stringify(v.length > 60 ? v.slice(0, 57) + '...' : v);
        if (typeof v === 'bigint') return v + 'n';
        if (typeof v === 'function') return 'ƒ ' + (v.name || 'anonymous');
        if (v === null || typeof v !== 'object') return String(v);
        if (seen.has(v)) return '[circular]';
        if (v instanceof Error) return v.name + ': ' + v.message;
        if (v instanceof Date || v instanceof RegExp) return String(v);
        if (v instanceof Promise) return 'Promise';
        const tag = v.constructor && v.constructor.name;
        if (level > 2) return Array.isArray(v) ? '[...]' : '{...}';
        seen.add(v);
        const item = (x) => show(x, level + 1, seen);
        const list = (items, total) => items.join(', ') + (total > items.length ? ', ...' : '');
        let text;
        if (Array.isArray(v) || ArrayBuffer.isView(v)) text = '[' + list(Array.from(v.slice(0, 12), item), v.length) + ']';
        else if (v instanceof Map) text = 'Map {' + list([...v].slice(0, 8).map(([k, x]) => item(k) + ' => ' + item(x)), v.size) + '}';
        else if (v instanceof Set) text = 'Set {' + list([...v].slice(0, 12).map(item), v.size) + '}';
        else {
          const keys = Object.keys(v);
          const body = list(keys.slice(0, 8).map((k) => {
            const d = Object.getOwnPropertyDescriptor(v, k);
            return k + ': ' + (d.get ? '(getter)' : item(d.value));
          }), keys.length);
          text = (tag && tag !== 'Object' ? tag + ' ' : '') + '{' + body + '}';
        }
        seen.delete(v);
        return text;
      };
      const clip = (s) => (s.length > 120 ? s.slice(0, 117) + '...' : s);

      const finish = (extra) => postMessage(Object.assign({ type: 'done' }, extra));
      const fail = (err) => {
        if (err === Halt) return;
        finish({ error: String((err && err.stack && err.name + ': ' + err.message) || err), errorLine: line });
      };

      self.__dbe = (name) => ({ n: name, d: ++depth });
      self.__dbx = (frame) => { depth = frame.d - 1; };
      self.__dbs = (frame, at, getters) => {
        if (busy) return;
        if (count >= max || printed > 20000) {
          finish({ truncated: true });
          throw Halt;
        }
        busy = true;
        depth = frame.d;
        line = at;
        const vars = [];
        for (const [name, get] of getters) {
          if (vars.length >= 30) break;
          try {
            const value = get();
            if (typeof value !== 'function') vars.push([name, clip(show(value, 0, new Set()))]);
          } catch (_) { /* not initialised yet */ }
        }
        count++;
        postMessage({ type: 'step', step: { l: at, f: frame.n, d: frame.d, v: vars, o: printed } });
        busy = false;
      };

      const write = (args) => {
        if (busy) return;
        const text = args.map((a) => (typeof a === 'string' ? a : show(a, 0, new Set()))).join(' ') + '\n';
        if (printed > 20000) return;
        printed += text.length;
        postMessage({ type: 'out', text });
      };
      const log = (...args) => write(args);
      const fakeConsole = { log, info: log, warn: log, error: log, debug: log, table: log, trace: log };
      const input = () => (inputAt < stdinLines.length ? stdinLines[inputAt++] : '');

      self.onunhandledrejection = (e) => fail(e.reason);
      self.onerror = (message) => { finish({ error: String(message), errorLine: line }); return true; };

      try {
        new Function('console', 'input', 'readline', 'const __dbf={n:"main",d:0};' + code)(fakeConsole, input, input);
        // Give pending timers and promises a moment to run.
        setTimeout(() => finish({}), 400);
      } catch (err) {
        fail(err);
      }
    };
  }

  async function traceJavaScript({ code, stdin, onStatus }) {
    onStatus('Preparing the JavaScript debugger...');
    const acorn = await loadAcorn();
    const result = { steps: [], output: '', error: '', compileError: '', errorLine: 0, truncated: false, engine: 'Browser JavaScript' };
    let instrumented;
    try {
      instrumented = instrument(acorn, code);
    } catch (err) {
      if (!err.loc) throw err;
      return Object.assign(result, { compileError: 'SyntaxError: ' + err.message, errorLine: err.loc.line });
    }
    const url = URL.createObjectURL(new Blob(['(' + jsRuntime.toString() + ')();'], { type: 'application/javascript' }));
    const worker = new Worker(url);
    return new Promise((resolve) => {
      const end = (extra) => {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve(Object.assign(result, extra));
      };
      const timer = setTimeout(() => end({ truncated: true }), 4000);
      worker.onmessage = (ev) => {
        const msg = ev.data;
        if (msg.type === 'step') result.steps.push(msg.step);
        else if (msg.type === 'out') result.output += msg.text;
        else end({ error: msg.error || '', errorLine: msg.errorLine || 0, truncated: Boolean(msg.truncated) });
      };
      worker.onerror = (err) => {
        err.preventDefault();
        end({ error: err.message || 'JavaScript execution error' });
      };
      worker.postMessage({ code: instrumented, stdinLines: stdin.split(/\r?\n/), max: MAX_STEPS });
    });
  }

  const TRACERS = { python: tracePython, javascript: traceJavaScript, java: traceJava };

  window.DebugTracers = {
    trace: (lang, request) => TRACERS[lang](request),
    instrument
  };
})();
