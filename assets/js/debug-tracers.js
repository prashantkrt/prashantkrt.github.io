/*
 * Debugger tracers. Each one runs the program once and records every executed line:
 *   step   = { l: line, f: function, d: depth, v: [[name, value, type]], o: output length,
 *              c: call id, r: [[function, returned value]], e: 1 when recorded on return }
 *   value  = text, or { s: text, c: [[key, value]] } for something with parts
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

def _node(v, level, seen):
    if v is None or isinstance(v, (bool, int, float, complex, str, bytes)) or isinstance(v, _SKIP) or level >= 3 or id(v) in seen:
        return _val(v)
    try:
        if isinstance(v, dict):
            items = [(_val(k), x) for k, x in list(v.items())[:30]]
        elif isinstance(v, (list, tuple, set, frozenset)) or type(v).__name__ == 'deque':
            items = [(i, x) for i, x in enumerate(list(v)[:30])]
        elif hasattr(v, '__dict__'):
            items = list(vars(v).items())[:30]
        elif hasattr(type(v), '__slots__'):
            slots = type(v).__slots__
            items = [(k, getattr(v, k)) for k in ([slots] if isinstance(slots, str) else slots) if hasattr(v, k)]
        else:
            return _val(v)
        if not items:
            return _val(v)
        seen = seen | {id(v)}
        return {'s': _val(v), 'c': [[str(k), _node(x, level + 1, seen)] for k, x in items]}
    except Exception:
        return _val(v)

def _vars(frame):
    found = []
    for k, v in list(frame.f_locals.items()):
        if k.startswith('__') or k.startswith('.') or isinstance(v, _SKIP):
            continue
        found.append([k, _node(v, 0, set()), type(v).__name__])
        if len(found) >= 30:
            break
    return found

_ids = {}
_failing = set()
_size = [0]

def _record(frame, returned=None):
    if len(_steps) >= ${MAX_STEPS} or _out.tell() > 20000 or _size[0] > 1500000:
        raise _Stop
    depth, f = 0, frame.f_back
    while f:
        if f.f_code.co_filename == 'main.py':
            depth += 1
        f = f.f_back
    name = frame.f_code.co_name
    step = {'l': frame.f_lineno, 'f': 'main' if name == '<module>' else name, 'd': depth,
            'c': _ids.setdefault(frame, len(_ids) + 1), 'v': _vars(frame), 'o': _out.tell()}
    if returned is not None:
        step['e'] = 1
        step['r'] = returned
    _size[0] += len(json.dumps(step))
    _steps.append(step)

def _trace(frame, event, arg):
    if frame.f_code.co_filename != 'main.py':
        return None
    if event == 'line':
        _failing.discard(frame)
        _record(frame)
    elif event == 'exception':
        _failing.add(frame)
    elif event == 'return' and frame not in _failing:
        if frame.f_code.co_name == '<module>':
            _record(frame, [])
        elif arg is not None:
            _record(frame, [[frame.f_code.co_name, _node(arg, 0, set())]])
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

class Main {
  static final StringBuilder steps = new StringBuilder();
  static final Set<String> userClasses = new LinkedHashSet<>();
  static StepRequest step;
  static Path out;
  static int count = 0;
  static final List<Object[]> returns = new ArrayList<>();
  static final List<MethodExitRequest> exits = new ArrayList<>();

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

  static final class Node {
    final String s, brief;
    final List<String> keys = new ArrayList<>();
    final List<Node> kids = new ArrayList<>();
    Node(String s) { this(s, s); }
    Node(String s, String brief) { this.s = s; this.brief = brief; }
    void add(String key, Node kid) { keys.add(key); kids.add(kid); }
    String json() {
      if (kids.isEmpty()) return q(s);
      StringBuilder b = new StringBuilder("{\\"s\\":").append(q(s)).append(",\\"c\\":[");
      for (int i = 0; i < kids.size(); i++) b.append(i > 0 ? "," : "").append('[').append(q(keys.get(i))).append(',').append(kids.get(i).json()).append(']');
      return b.append("]}").toString();
    }
  }

  static String preview(String open, List<String> parts, int total, String close) {
    StringJoiner j = new StringJoiner(", ", open, close);
    for (String p : parts.subList(0, Math.min(parts.size(), 12))) j.add(p);
    if (total > 12) j.add("... " + total + " items");
    return cut(j.toString());
  }

  static Value call(ObjectReference o, String name, String signature, ThreadReference thread) throws Exception {
    Method m = ((ClassType) o.referenceType()).concreteMethodByName(name, signature);
    Value r = o.invokeMethod(thread, m, List.of(), ObjectReference.INVOKE_SINGLE_THREADED);
    if (r instanceof ObjectReference) ((ObjectReference) r).disableCollection();
    return r;
  }

  static Value field(ObjectReference o, String name) {
    for (Field f : o.referenceType().allFields()) if (!f.isStatic() && f.name().equals(name)) return o.getValue(f);
    throw new IllegalStateException(name);
  }

  static Node sequence(ArrayReference a, ThreadReference thread, int depth, Set<Long> seen, String open, String brief) {
    int length = a.length();
    List<Node> kids = new ArrayList<>();
    List<String> parts = new ArrayList<>();
    for (Value item : length == 0 ? List.<Value>of() : a.getValues(0, Math.min(length, 30))) {
      Node kid = value(item, thread, depth + 1, seen);
      kids.add(kid);
      parts.add(kid.brief);
    }
    String text = preview(open, parts, length, "]");
    Node out = new Node(text, brief == null ? text : brief + "(" + length + ")");
    for (int i = 0; i < kids.size(); i++) out.add(String.valueOf(i), kids.get(i));
    return out;
  }

  static Node value(Value v, ThreadReference thread, int depth, Set<Long> seen) {
    try {
      if (v == null) return new Node("null");
      if (v instanceof CharValue) return new Node("'" + ((CharValue) v).value() + "'");
      if (v instanceof PrimitiveValue) return new Node(v.toString());
      if (v instanceof StringReference) {
        String s = ((StringReference) v).value();
        return new Node("\\"" + (s.length() <= 60 ? s : s.substring(0, 57) + "...") + "\\"");
      }
      ObjectReference o = (ObjectReference) v;
      String name = o.referenceType().name();
      String label = shortName(name);
      if (name.startsWith("java.lang.") && List.of("Integer", "Long", "Double", "Float", "Short", "Byte", "Boolean", "Character").contains(label)) {
        return value(field(o, "value"), thread, depth, seen);
      }
      if (seen.contains(o.uniqueID())) return new Node(label + " (same object, shown above)", label);
      if (depth > 3) return new Node(label + " {...}", label);
      seen.add(o.uniqueID());
      try {
        return object(o, name, label, thread, depth, seen);
      } finally {
        seen.remove(o.uniqueID());
      }
    } catch (Exception e) {
      return new Node("?");
    }
  }

  static Node object(ObjectReference o, String name, String label, ThreadReference thread, int depth, Set<Long> seen) throws Exception {
    ReferenceType type = o.referenceType();
    if (o instanceof ArrayReference) return sequence((ArrayReference) o, thread, depth, seen, "[", null);
    ClassType kind = type instanceof ClassType ? (ClassType) type : null;
    if (userClasses.contains(name)) {
      if (kind != null && kind.superclass() != null && kind.superclass().name().equals("java.lang.Enum")) {
        return new Node(label + "." + ((StringReference) field(o, "name")).value());
      }
      List<String> parts = new ArrayList<>();
      List<Node> kids = new ArrayList<>();
      List<String> names = new ArrayList<>();
      for (Field f : type.allFields()) {
        if (f.isStatic() || f.isSynthetic() || !userClasses.contains(f.declaringType().name()) || names.size() == 30) continue;
        Node kid = value(o.getValue(f), thread, depth + 1, seen);
        names.add(f.name());
        kids.add(kid);
        parts.add(f.name() + "=" + kid.brief);
      }
      Node out = new Node(preview(label + " {", parts, parts.size(), "}"), label);
      for (int i = 0; i < kids.size(); i++) out.add(names.get(i), kids.get(i));
      return out;
    }
    if (name.startsWith("java.") && kind != null) {
      Set<String> contracts = new HashSet<>();
      for (InterfaceType i : kind.allInterfaces()) contracts.add(i.name());
      if (contracts.contains("java.util.Map")) {
        ObjectReference set = (ObjectReference) call(o, "entrySet", "()Ljava/util/Set;", thread);
        ArrayReference entries = (ArrayReference) call(set, "toArray", "()[Ljava/lang/Object;", thread);
        int length = entries.length();
        List<String> parts = new ArrayList<>();
        List<Node> keys = new ArrayList<>();
        List<Node> values = new ArrayList<>();
        for (Value item : length == 0 ? List.<Value>of() : entries.getValues(0, Math.min(length, 30))) {
          ObjectReference entry = (ObjectReference) item;
          Node key = value(field(entry, "key"), thread, depth + 1, seen);
          Node val = value(field(entry, "value"), thread, depth + 1, seen);
          keys.add(key);
          values.add(val);
          parts.add(key.brief + "=" + val.brief);
        }
        Node out = new Node(preview(label + " {", parts, length, "}"), label + "(" + length + ")");
        for (int i = 0; i < keys.size(); i++) out.add(keys.get(i).brief, values.get(i));
        return out;
      }
      if (contracts.contains("java.util.Collection")) {
        ArrayReference items = (ArrayReference) call(o, "toArray", "()[Ljava/lang/Object;", thread);
        return sequence(items, thread, depth, seen, label + " [", label);
      }
    }
    boolean printable = (name.startsWith("java.lang.") || name.startsWith("java.util.") || name.startsWith("java.math.") || name.startsWith("java.time."))
        && !name.equals("java.util.Scanner") && !name.equals("java.util.Random") && !name.contains("Stream");
    if (printable && kind != null) {
      Method m = kind.concreteMethodByName("toString", "()Ljava/lang/String;");
      if (m != null && !m.declaringType().name().equals("java.lang.Object")) {
        Value r = call(o, "toString", "()Ljava/lang/String;", thread);
        if (r instanceof StringReference) return new Node(cut(((StringReference) r).value()), label);
      }
    }
    return new Node(label);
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

    // Read every value first: invoking methods later invalidates the stack frame.
    Map<String, Value> vars = new LinkedHashMap<>();
    Map<String, String> types = new HashMap<>();
    ObjectReference self = top.thisObject();
    if (self != null) {
      vars.put("this", self);
      types.put("this", shortName(self.referenceType().name()));
    }
    try {
      for (LocalVariable lv : top.visibleVariables()) {
        vars.put(lv.name(), top.getValue(lv));
        types.put(lv.name(), shortName(lv.typeName()));
      }
    } catch (AbsentInformationException e) {
      // lambdas and bridge methods may carry no local table
    }
    ReferenceType type = at.declaringType();
    for (Field f : type.fields()) {
      if (vars.size() >= 30) break;
      if (f.isStatic() && !f.isSynthetic() && !f.isFinal()) {
        String key = shortName(type.name()) + "." + f.name();
        vars.put(key, type.getValue(f));
        types.put(key, shortName(f.typeName()));
      }
    }

    if (count > 0) steps.append(',');
    count++;
    steps.append("{\\"l\\":").append(at.lineNumber()).append(",\\"f\\":").append(q(fn))
        .append(",\\"d\\":").append(Math.max(depth, 0)).append(",\\"o\\":").append(read(out).length()).append(",\\"v\\":[");
    // Formatting runs methods inside the program, which must not report events.
    step.disable();
    for (MethodExitRequest r : exits) r.disable();
    boolean first = true;
    for (Map.Entry<String, Value> e : vars.entrySet()) {
      if (!first) steps.append(',');
      first = false;
      steps.append('[').append(q(e.getKey())).append(',').append(value(e.getValue(), thread, 0, new HashSet<>()).json())
          .append(',').append(q(types.getOrDefault(e.getKey(), ""))).append(']');
    }
    steps.append(']');
    if (!returns.isEmpty()) {
      steps.append(",\\"r\\":[");
      for (int i = 0; i < returns.size(); i++) {
        steps.append(i > 0 ? "," : "").append('[').append(q((String) returns.get(i)[0])).append(',')
            .append(value((Value) returns.get(i)[1], thread, 0, new HashSet<>()).json()).append(']');
      }
      steps.append(']');
      returns.clear();
    }
    for (MethodExitRequest r : exits) r.enable();
    step.enable();
    steps.append('}');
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
              for (String name : vm.canGetMethodReturnValues() ? userClasses : Set.<String>of()) {
                MethodExitRequest exit = requests.createMethodExitRequest();
                exit.addClassFilter(name);
                exit.enable();
                exits.add(exit);
              }
              record(entry.thread());
            }
          } else if (e instanceof MethodExitEvent) {
            MethodExitEvent exit = (MethodExitEvent) e;
            Method m = exit.method();
            if (returns.size() < 8 && !m.isConstructor() && !m.isStaticInitializer() && !m.isSynthetic() && !m.returnTypeName().equals("void")) {
              Value result = exit.returnValue();
              if (result instanceof ObjectReference) ((ObjectReference) result).disableCollection();
              returns.add(new Object[] { m.name(), result });
            }
          } else if (e instanceof StepEvent) {
            record(((StepEvent) e).thread());
            if (count >= ${MAX_STEPS} || steps.length() > 900000 || (Files.exists(out) && Files.size(out) > 20000)) { truncated = true; break loop; }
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

  /* ---------- Fast Single-JVM Java Tracer (runs on Codapi in ~3s; falls back to JDI if needed) ---------- */

  const JAVA_DBG_RUNTIME = (stdinB64) => `
final class __Dbg {
  static final java.io.ByteArrayOutputStream cap = new java.io.ByteArrayOutputStream();
  static final java.io.PrintStream realOut = System.out;
  static final StringBuilder sb = new StringBuilder();
  static int depth = -1, count = 0;
  static boolean emitted = false;
  static {
    java.io.PrintStream ps = new java.io.PrintStream(cap, true, java.nio.charset.StandardCharsets.UTF_8);
    System.setOut(ps);
    System.setErr(ps);
    try {
      byte[] inBytes = java.util.Base64.getDecoder().decode("${stdinB64}");
      System.setIn(new java.io.ByteArrayInputStream(inBytes));
    } catch (Exception ignored) {}
  }
  static void enter(String fn) { depth++; }
  static void exit() { if (depth >= 0) depth--; }
  static String q(String s) {
    if (s == null) return "null";
    StringBuilder b = new StringBuilder("\\"");
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '"' || c == '\\\\') b.append('\\\\').append(c);
      else if (c < 32 || Character.isSurrogate(c)) b.append(String.format("\\\\u%04x", (int) c));
      else b.append(c);
    }
    return b.append('"').toString();
  }
  static String clip(String s) { return s.length() <= 120 ? s : s.substring(0, 117) + "..."; }
  static String node(Object v, int lvl, java.util.Set<Integer> seen) {
    if (v == null) return q("null");
    if (v instanceof Character) return q("'" + v + "'");
    if (v instanceof Number || v instanceof Boolean) return q(String.valueOf(v));
    if (v instanceof String) {
      String s = (String) v;
      return q("\\"" + (s.length() <= 60 ? s : s.substring(0, 57) + "...") + "\\"");
    }
    int id = System.identityHashCode(v);
    if (lvl >= 2 || seen.contains(id)) return q(v.getClass().getSimpleName());
    seen.add(id);
    try {
      if (v.getClass().isArray()) {
        int len = java.lang.reflect.Array.getLength(v);
        StringBuilder prev = new StringBuilder("[");
        StringBuilder kids = new StringBuilder("[");
        int lim = Math.min(len, 16);
        for (int i = 0; i < lim; i++) {
          Object el = java.lang.reflect.Array.get(v, i);
          if (i > 0) { prev.append(", "); kids.append(','); }
          String p = String.valueOf(el);
          prev.append(p.length() > 20 ? p.substring(0, 17) + "..." : p);
          kids.append('[').append(q(String.valueOf(i))).append(',').append(node(el, lvl + 1, seen)).append(']');
        }
        if (len > lim) prev.append(", ...");
        prev.append(']');
        if (len == 0) return q("[]");
        return "{\\"s\\":" + q(clip(prev.toString())) + ",\\"c\\":" + kids.append(']') + "}";
      }
      if (v instanceof java.util.Collection) {
        Object[] arr = ((java.util.Collection<?>) v).toArray();
        return node(arr, lvl, seen);
      }
      if (v instanceof java.util.Map) {
        java.util.Map<?, ?> mp = (java.util.Map<?, ?>) v;
        StringBuilder kids = new StringBuilder("[");
        int i = 0;
        for (java.util.Map.Entry<?, ?> e : mp.entrySet()) {
          if (i >= 16) break;
          if (i > 0) kids.append(',');
          kids.append('[').append(q(String.valueOf(e.getKey()))).append(',').append(node(e.getValue(), lvl + 1, seen)).append(']');
          i++;
        }
        if (mp.isEmpty()) return q("{}");
        return "{\\"s\\":" + q(clip(v.getClass().getSimpleName() + "(" + mp.size() + ")")) + ",\\"c\\":" + kids.append(']') + "}";
      }
      String cls = v.getClass().getName();
      if (!cls.startsWith("java.") && !cls.startsWith("javax.") && !cls.startsWith("jdk.")) {
        java.lang.reflect.Field[] fs = v.getClass().getDeclaredFields();
        StringBuilder kids = new StringBuilder("[");
        int i = 0;
        for (java.lang.reflect.Field f : fs) {
          if (java.lang.reflect.Modifier.isStatic(f.getModifiers()) || i >= 12) continue;
          f.setAccessible(true);
          Object fv = f.get(v);
          if (i > 0) kids.append(',');
          kids.append('[').append(q(f.getName())).append(',').append(node(fv, lvl + 1, seen)).append(']');
          i++;
        }
        if (i > 0) return "{\\"s\\":" + q(v.getClass().getSimpleName() + " {...}") + ",\\"c\\":" + kids.append(']') + "}";
      }
      return q(clip(String.valueOf(v)));
    } catch (Throwable t) {
      return q(v.getClass().getSimpleName());
    } finally {
      seen.remove(id);
    }
  }
  static String kind(Object v) {
    if (v == null) return "null";
    return v.getClass().getSimpleName();
  }
  static void step(int line, String fn, Object... pairs) {
    if (count >= ${MAX_STEPS}) return;
    if (count > 0) sb.append(',');
    count++;
    sb.append("{\\"l\\":").append(line).append(",\\"f\\":").append(q(fn))
      .append(",\\"d\\":").append(Math.max(0, depth)).append(",\\"o\\":").append(cap.size()).append(",\\"v\\":[");
    for (int i = 0; i + 1 < pairs.length; i += 2) {
      if (i > 0) sb.append(',');
      Object val = pairs[i + 1];
      sb.append('[').append(q(String.valueOf(pairs[i]))).append(',').append(node(val, 0, new java.util.HashSet<>())).append(',').append(q(kind(val))).append(']');
    }
    sb.append("]}");
  }
  static <T> T ret(String fn, T val) {
    return val;
  }
  static void emit(String err) {
    if (emitted) return;
    emitted = true;
    try {
      String outStr = cap.toString(java.nio.charset.StandardCharsets.UTF_8);
      if (outStr.length() > 20000) outStr = outStr.substring(0, 20000);
      String json = "{\\"steps\\":[" + sb + "],\\"output\\":" + q(outStr) + ",\\"error\\":" + q(err == null ? "" : err) + ",\\"compileError\\":\\"\\",\\"errorLine\\":0,\\"truncated\\":" + (count >= ${MAX_STEPS}) + "}";
      java.io.ByteArrayOutputStream gzOut = new java.io.ByteArrayOutputStream();
      try (java.util.zip.GZIPOutputStream gz = new java.util.zip.GZIPOutputStream(gzOut)) {
        gz.write(json.getBytes(java.nio.charset.StandardCharsets.UTF_8));
      }
      realOut.println("${MARK}" + java.util.Base64.getEncoder().encodeToString(gzOut.toByteArray()));
    } catch (Throwable t) {
      t.printStackTrace(realOut);
    }
  }
}
`;

  function instrumentJavaFast(code, stdin) {
    // Lex Java source tokens cleanly to track line numbers, method scopes, loops, and initialized locals.
    const tokens = [];
    let i = 0;
    const n = code.length;
    let ln = 1;
    while (i < n) {
      const ch = code[i];
      if (ch === '\n') { ln++; i++; continue; }
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '/' && code[i + 1] === '/') {
        while (i < n && code[i] !== '\n') i++;
        continue;
      }
      if (ch === '/' && code[i + 1] === '*') {
        i += 2;
        while (i < n && !(code[i] === '*' && code[i + 1] === '/')) {
          if (code[i] === '\n') ln++;
          i++;
        }
        i += 2;
        continue;
      }
      if (ch === '"' && code[i + 1] === '"' && code[i + 2] === '"') {
        const s = i, sl = ln;
        i += 3;
        while (i < n && !(code[i] === '"' && code[i + 1] === '"' && code[i + 2] === '"')) {
          if (code[i] === '\\') { if (code[i + 1] === '\n') ln++; i += 2; continue; }
          if (code[i] === '\n') ln++;
          i++;
        }
        i += 3;
        tokens.push({ t: 'str', s, e: i, l: sl });
        continue;
      }
      if (ch === '"' || ch === "'") {
        const q = ch, s = i, sl = ln;
        i++;
        while (i < n && code[i] !== q) {
          if (code[i] === '\\') i += 2;
          else { if (code[i] === '\n') ln++; i++; }
        }
        i++;
        tokens.push({ t: 'str', s, e: i, l: sl });
        continue;
      }
      if (/[A-Za-z_$]/.test(ch)) {
        const s = i;
        while (i < n && /[A-Za-z0-9_$]/.test(code[i])) i++;
        tokens.push({ t: 'id', v: code.slice(s, i), s, e: i, l: ln });
        continue;
      }
      if (/[0-9]/.test(ch)) {
        const s = i;
        while (i < n && /[0-9A-Za-z_.xXbB]/.test(code[i])) i++;
        tokens.push({ t: 'num', v: code.slice(s, i), s, e: i, l: ln });
        continue;
      }
      tokens.push({ t: ch, v: ch, s: i, e: i + 1, l: ln });
      i++;
    }

    // Find `public static void main` method body brace span and helper methods in classes.
    const inserts = [];
    let order = 0;
    const addIns = (pos, text) => inserts.push({ pos, text, order: order++ });

    // Rewrite `public class X` on single-file Codapi when needed? No, Codapi main.java accepts class or public class?
    // Wait: Codapi runs `java main.java` (single-file launcher) or `javac Main.java` — earlier `public class Main` compiled in `main.java` seamlessly!
    // Check if there are multiple public classes or `switch` arrow lambdas that are tricky; keep brace matching tight.
    const matchParen = (openIdx) => {
      let d = 0;
      for (let k = openIdx; k < tokens.length; k++) {
        if (tokens[k].t === '(') d++;
        else if (tokens[k].t === ')') { d--; if (d === 0) return k; }
      }
      return -1;
    };
    const matchBrace = (openIdx) => {
      let d = 0;
      for (let k = openIdx; k < tokens.length; k++) {
        if (tokens[k].t === '{') d++;
        else if (tokens[k].t === '}') { d--; if (d === 0) return k; }
      }
      return -1;
    };

    const SKIP_MODS = new Set(['public', 'private', 'protected', 'static', 'final', 'synchronized', 'abstract', 'native', 'strictfp', 'default', 'var']);
    const CTRL_KWS = new Set(['if', 'else', 'for', 'while', 'switch', 'catch', 'synchronized', 'try', 'finally', 'do']);

    const extractParams = (pOpen, pClose) => {
      const names = [];
      for (let k = pOpen + 1; k < pClose; k++) {
        if (tokens[k].t === 'id' && (k + 1 === pClose || tokens[k + 1].t === ',')) {
          names.push(tokens[k].v);
        }
      }
      return names;
    };

    let mainFound = false;
    let braceDepth = 0;
    let classDepths = [];

    const instrumentBlock = (bOpen, bClose, fnName, initVars) => {
      const localScopes = [new Set(initVars)];
      let paren = 0;
      let angle = 0;
      let stmtStart = bOpen + 1;
      let skipNextStmt = false;

      const curVars = () => {
        const all = [];
        localScopes.forEach((s) => s.forEach((v) => { if (!all.includes(v)) all.push(v); }));
        return all;
      };

      const maybeDeclareInitVar = (sIdx, eIdx) => {
        // Detect initialized local declaration: e.g. `int x = ...;` or `var list = ...;` or `String a = ...;`
        let eqIdx = -1;
        let pd = 0, ad = 0;
        for (let k = sIdx; k < eIdx; k++) {
          const tk = tokens[k];
          if (tk.t === '(' || tk.t === '[' || tk.t === '{') pd++;
          else if (tk.t === ')' || tk.t === ']' || tk.t === '}') pd--;
          else if (tk.t === '<') ad++;
          else if (tk.t === '>') ad = Math.max(0, ad - 1);
          else if (pd === 0 && ad === 0 && tk.t === '=' && tokens[k - 1] && !/[=!<>]/.test(tokens[k - 1].t) && tokens[k + 1] && tokens[k + 1].t !== '=') {
            eqIdx = k;
            break;
          }
        }
        if (eqIdx <= sIdx + 1) return;
        const lhs = tokens.slice(sIdx, eqIdx).filter((t) => t.t !== '[' && t.t !== ']' && t.t !== '<' && t.t !== '>');
        const idTok = tokens[eqIdx - 1];
        if (!idTok || idTok.t !== 'id') return;
        // Must have a type or `var` before identifier (not `this.x =` or `x =` or `a[i] =`).
        const prev = tokens[eqIdx - 2];
        if (prev && (prev.t === 'id' || prev.t === '>' || prev.t === ']')) {
          if (tokens[sIdx].t === 'id' && tokens[sIdx].v !== 'return' && tokens[sIdx].v !== 'throw' && !CTRL_KWS.has(tokens[sIdx].v) && lhs.length >= 2) {
            localScopes[localScopes.length - 1].add(idTok.v);
          }
        }
      };

      const scanBlock = (openIdx, closeIdx, extraVars) => {
        if (extraVars && extraVars.length) localScopes.push(new Set(extraVars));
        else localScopes.push(new Set());
        let k = openIdx + 1;
        let pd = 0;
        let start = k;
        while (k < closeIdx) {
          const tk = tokens[k];
          if (tk.t === '(') {
            const pEnd = matchParen(k);
            // Detect `for (int i = ...)` or `for (String s : ...)` followed by `{`
            const headTok = tokens[start];
            if (pd === 0 && headTok && headTok.t === 'id' && headTok.v === 'for' && pEnd > k && tokens[pEnd + 1] && tokens[pEnd + 1].t === '{') {
              const bEnd = matchBrace(pEnd + 1);
              if (bEnd > pEnd + 1 && bEnd < closeIdx) {
                addIns(tk.l ? tokens[start].s : tokens[start].s, '__Dbg.step(' + headTok.l + ',' + JSON.stringify(fnName) + pairArgs(curVars()) + ');');
                const loopVars = [];
                for (let q = k + 1; q < pEnd; q++) {
                  if (tokens[q].t === 'id' && tokens[q + 1] && (tokens[q + 1].t === '=' || tokens[q + 1].t === ':') && tokens[q - 1] && (tokens[q - 1].t === 'id' || tokens[q - 1].t === '>' || tokens[q - 1].t === ']')) {
                    loopVars.push(tokens[q].v);
                  }
                }
                scanBlock(pEnd + 1, bEnd, loopVars);
                k = bEnd + 1;
                start = k;
                continue;
              }
            }
            // Single-line `if/while/for/else` without braces: insert step before header only, don't probe body
            if (pd === 0 && headTok && headTok.t === 'id' && (headTok.v === 'if' || headTok.v === 'while' || headTok.v === 'for') && pEnd > k && tokens[pEnd + 1] && tokens[pEnd + 1].t !== '{') {
              addIns(headTok.s, '__Dbg.step(' + headTok.l + ',' + JSON.stringify(fnName) + pairArgs(curVars()) + ');');
              // Advance to semicolon of single-line statement
              let s = pEnd + 1;
              while (s < closeIdx && tokens[s].t !== ';') {
                if (tokens[s].t === '{') s = matchBrace(s);
                s++;
              }
              k = s + 1;
              start = k;
              continue;
            }
            if (pd === 0 && headTok && headTok.t === 'id' && headTok.v === 'if' && pEnd > k && tokens[pEnd + 1] && tokens[pEnd + 1].t === '{') {
              const bEnd = matchBrace(pEnd + 1);
              if (bEnd > pEnd + 1 && bEnd < closeIdx) {
                addIns(headTok.s, '__Dbg.step(' + headTok.l + ',' + JSON.stringify(fnName) + pairArgs(curVars()) + ');');
                scanBlock(pEnd + 1, bEnd, []);
                k = bEnd + 1;
                start = k;
                continue;
              }
            }
            pd++;
          } else if (tk.t === ')') {
            pd = Math.max(0, pd - 1);
          } else if (tk.t === '{' && pd === 0) {
            const bEnd = matchBrace(k);
            if (bEnd > k && bEnd < closeIdx) {
              const headTok = tokens[start];
              if (headTok && headTok.t === 'id' && (headTok.v === 'else' || headTok.v === 'try' || headTok.v === 'finally' || headTok.v === 'catch' || headTok.v === 'while')) {
                addIns(headTok.s, '__Dbg.step(' + headTok.l + ',' + JSON.stringify(fnName) + pairArgs(curVars()) + ');');
                scanBlock(k, bEnd, []);
              }
              k = bEnd + 1;
              start = k;
              continue;
            }
          } else if (tk.t === ';' && pd === 0) {
            const headTok = tokens[start];
            if (headTok && headTok.t !== ';' && headTok.t !== '}') {
              const isElse = headTok.t === 'id' && headTok.v === 'else';
              const isCase = headTok.t === 'id' && (headTok.v === 'case' || headTok.v === 'default');
              if (!isElse && !isCase) {
                addIns(headTok.s, '__Dbg.step(' + headTok.l + ',' + JSON.stringify(fnName) + pairArgs(curVars()) + ');');
                maybeDeclareInitVar(start, k);
              }
            }
            start = k + 1;
          }
          k++;
        }
        localScopes.pop();
      };

      const pairArgs = (vars) => {
        if (!vars.length) return '';
        return ',' + vars.slice(0, 16).map((v) => JSON.stringify(v) + ',' + v).join(',');
      };

      scanBlock(bOpen, bClose, []);
    };

    for (let k = 0; k < tokens.length; k++) {
      const tk = tokens[k];
      if (tk.t === '{') {
        braceDepth++;
        const prev = tokens[k - 1];
        // Check if previous non-brace token sequence defines a class/interface/enum/record
        let isTypeDecl = false;
        for (let p = Math.max(0, k - 8); p < k; p++) {
          if (tokens[p].t === 'id' && (tokens[p].v === 'class' || tokens[p].v === 'interface' || tokens[p].v === 'enum' || tokens[p].v === 'record')) {
            isTypeDecl = true;
            break;
          }
        }
        if (isTypeDecl) classDepths.push(braceDepth);
        continue;
      }
      if (tk.t === '}') {
        if (classDepths.length && classDepths[classDepths.length - 1] === braceDepth) classDepths.pop();
        braceDepth = Math.max(0, braceDepth - 1);
        continue;
      }
      // Method definition at class top-level (`braceDepth === classDepths[last]`): `retType name(params) [throws ...] {`
      if (classDepths.length && braceDepth === classDepths[classDepths.length - 1] && tk.t === '(' && k >= 2) {
        const pClose = matchParen(k);
        if (pClose < 0) continue;
        let bOpen = pClose + 1;
        if (tokens[bOpen] && tokens[bOpen].t === 'id' && tokens[bOpen].v === 'throws') {
          while (bOpen < tokens.length && tokens[bOpen].t !== '{' && tokens[bOpen].t !== ';') bOpen++;
        }
        if (!tokens[bOpen] || tokens[bOpen].t !== '{') continue;
        const bClose = matchBrace(bOpen);
        if (bClose < 0) continue;
        const nameTok = tokens[k - 1];
        const prevTok = tokens[k - 2];
        if (!nameTok || nameTok.t !== 'id' || CTRL_KWS.has(nameTok.v) || !prevTok || prevTok.t === '=' || prevTok.t === '.') continue;
        const fnName = nameTok.v;
        const params = extractParams(k, pClose);
        const isMain = fnName === 'main';
        if (isMain) mainFound = true;
        addIns(tokens[bOpen].s + 1, '__Dbg.enter(' + JSON.stringify(fnName) + ');try{');
        instrumentBlock(bOpen, bClose, fnName, params);
        addIns(tokens[bClose].s, isMain
          ? '}catch(Throwable __e){__Dbg.emit(__e.toString());throw __e;}finally{__Dbg.exit();__Dbg.emit("");}'
          : '}finally{__Dbg.exit();}');
        k = bClose;
      }
    }

    if (!mainFound) return null;
    inserts.sort((a, b) => a.pos - b.pos || a.order - b.order);
    let out = '';
    let last = 0;
    for (const ins of inserts) {
      out += code.slice(last, ins.pos) + ins.text;
      last = ins.pos;
    }
    return out + code.slice(last) + '\n' + JAVA_DBG_RUNTIME(b64(stdin || ''));
  }

  async function traceJava({ code, stdin, verId, deps, onStatus }) {
    const publicClass = code.match(/\bpublic\s+(?:final\s+|abstract\s+)?(?:class|record|enum|interface)\s+([A-Za-z_]\w*)/);
    const fileName = (publicClass ? publicClass[1] : 'Main') + '.java';
    const release = verId === '25' ? '' : verId;

    // Fast path (~3s): single-JVM instrumented trace on Codapi when Java 25 is selected.
    if (verId === '25' && deps && deps.runCodapi) {
      const fastSrc = instrumentJavaFast(code, stdin);
      if (fastSrc) {
        try {
          onStatus('Fast-tracing on OpenJDK 25...');
          const res = await deps.runCodapi('java', { '': fastSrc }, '');
          if (res && res.stdout && res.stdout.includes(MARK)) {
            const parsed = await fromStdout(res.stdout, res.stderr);
            parsed.errorLine = 0;
            parsed.engine = 'OpenJDK 25 (Fast)';
            return parsed;
          }
        } catch (_) {
          // Fall through seamlessly to full OpenJDK JDI on Wandbox.
        }
      }
    }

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
        insert(code.indexOf('=>', from) + 2, '{' + open + probe(node.body, inner) + 'return __dbr(__dbf,(');
        visit(node.body, inner, '');
        insert(node.end, '))' + close + '}');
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
        case 'ReturnStatement':
          if (!node.argument) return;
          insert(node.argument.start, '__dbr(__dbf,(');
          visit(node.argument, scope, '');
          insert(node.argument.end, '))');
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
      let calls = 0;
      let returned = [];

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

      // A value with parts is sent as a tree so it can be opened in the debugger.
      const node = (v, level, seen) => {
        const text = clip(show(v, 0, new Set()));
        if (v === null || typeof v !== 'object' || level >= 3 || seen.has(v)) return text;
        let items;
        if (Array.isArray(v) || ArrayBuffer.isView(v)) items = Array.from(v.slice(0, 30), (x, i) => [String(i), x]);
        else if (v instanceof Map) items = [...v].slice(0, 30).map(([k, x]) => [clip(show(k, 1, new Set())), x]);
        else if (v instanceof Set) items = [...v].slice(0, 30).map((x, i) => [String(i), x]);
        else items = Object.keys(v).slice(0, 30).map((k) => {
          const d = Object.getOwnPropertyDescriptor(v, k);
          return [k, d.get ? '(getter)' : d.value];
        });
        if (!items.length) return text;
        seen.add(v);
        const parts = items.map(([k, x]) => [k, node(x, level + 1, seen)]);
        seen.delete(v);
        return { s: text, c: parts };
      };
      const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'Array'
        : typeof v === 'object' ? (v.constructor && v.constructor.name) || 'Object' : typeof v);

      const finish = (extra) => postMessage(Object.assign({ type: 'done' }, extra));
      const fail = (err) => {
        if (err === Halt) return;
        finish({ error: String((err && err.stack && err.name + ': ' + err.message) || err), errorLine: line });
      };

      self.__dbe = (name) => ({ n: name, d: ++depth, id: ++calls });
      self.__dbr = (frame, value) => {
        if (!busy && returned.length < 8 && value !== undefined) {
          busy = true;
          try { returned.push([frame.n, node(value, 0, new Set())]); } catch (_) { /* unreadable */ }
          busy = false;
        }
        return value;
      };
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
            if (typeof value !== 'function') vars.push([name, node(value, 0, new Set()), kind(value)]);
          } catch (_) { /* not initialised yet */ }
        }
        count++;
        postMessage({ type: 'step', step: { l: at, f: frame.n, d: frame.d, c: frame.id, v: vars, o: printed, r: returned } });
        returned = [];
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
        new Function('console', 'input', 'readline', 'const __dbf={n:"main",d:0,id:0};' + code)(fakeConsole, input, input);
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
