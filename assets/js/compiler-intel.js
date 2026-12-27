/* Completion, snippets and spelling for the Live Compiler editor. No DOM access here. */
(function (root) {
  'use strict';

  /* ---------- Source scanning ---------- */

  // Returns the source with strings and comments blanked (same length), plus their ranges.
  function scan(src, lang) {
    const out = src.split('');
    const spans = [];
    const n = src.length;
    const blank = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
    const add = (type, a, b, closed) => { spans.push({ type, from: a, to: b, closed }); };
    let i = 0;
    while (i < n) {
      const c = src[i];
      if ((lang === 'python' && c === '#') || (lang !== 'python' && c === '/' && src[i + 1] === '/')) {
        let j = src.indexOf('\n', i);
        if (j === -1) j = n;
        add('cmt', i, j, false); blank(i, j); i = j; continue;
      }
      if (lang !== 'python' && c === '/' && src[i + 1] === '*') {
        const e = src.indexOf('*/', i + 2);
        const j = e === -1 ? n : e + 2;
        add('cmt', i, j, e !== -1); blank(i, j); i = j; continue;
      }
      if (c === '"' || c === "'" || (lang === 'javascript' && c === '`')) {
        const triple = (lang !== 'javascript') && src.substr(i, 3) === c + c + c;
        const q = triple ? c + c + c : c;
        const fstring = lang === 'python' && /(^|[^\w])(f|rf|fr)$/i.test(src.slice(Math.max(0, i - 3), i));
        const template = c === '`';
        let j = i + q.length;
        let partStart = i;
        let closed = false;
        while (j < n) {
          if (src[j] === '\\') { j += 2; continue; }
          if (!triple && !template && src[j] === '\n') break;
          if (src.substr(j, q.length) === q) { j += q.length; closed = true; break; }
          // Code inside f"{...}" and `${...}` stays visible to completion.
          const opens = (template && src[j] === '$' && src[j + 1] === '{') || (fstring && src[j] === '{' && src[j + 1] !== '{');
          if (opens) {
            const codeStart = j + (template ? 2 : 1);
            let depth = 1;
            let k = codeStart;
            while (k < n && depth && src[k] !== '\n' && !(src[k] === c && !template)) {
              if (src[k] === '{') depth++; else if (src[k] === '}') depth--;
              k++;
            }
            add('str', partStart, codeStart, true); blank(partStart, codeStart);
            partStart = depth ? k : k - 1;
            j = k;
            continue;
          }
          if (fstring && src[j] === '{') j++;
          j++;
        }
        j = Math.min(j, n);
        add('str', partStart, j, closed); blank(partStart, j); i = j; continue;
      }
      i++;
    }
    return { code: out.join(''), spans };
  }

  function insideText(spans, pos) {
    return spans.some((s) => pos > s.from && (pos < s.to || (pos === s.to && !s.closed)));
  }

  /* ---------- Language data ---------- */

  const words = (s) => s.split(' ').filter(Boolean);

  const KEYWORDS = {
    java: words('abstract assert boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public record return short static super switch synchronized this throw throws transient try var void volatile while yield true false null sealed permits'),
    python: words('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield True False None match case self'),
    javascript: words('async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while yield true false null undefined NaN Infinity')
  };

  const PY_BUILTINS = words('print len range int str float bool list dict set tuple sum min max abs enumerate zip sorted reversed map filter input open type isinstance issubclass round pow divmod ord chr hex bin oct any all iter next repr format hash id callable getattr setattr hasattr vars dir super object property staticmethod classmethod frozenset bytes bytearray complex slice Exception ValueError TypeError KeyError IndexError AttributeError ZeroDivisionError RuntimeError StopIteration OverflowError FileNotFoundError NameError ImportError RecursionError NotImplementedError AssertionError OSError EOFError KeyboardInterrupt ArithmeticError __init__ __main__ __name__ __str__ __repr__ __len__ __eq__ __lt__ __hash__ __iter__ __next__ __add__ __getitem__');
  const JS_GLOBALS = words('console Math JSON Object Array String Number Boolean Map Set WeakMap WeakSet Promise Date RegExp Error TypeError RangeError SyntaxError Intl Symbol BigInt window document globalThis process require module exports setTimeout setInterval clearTimeout clearInterval queueMicrotask parseInt parseFloat isNaN isFinite fetch prompt alert structuredClone encodeURIComponent decodeURIComponent input readline constructor prototype arguments Proxy Reflect URL Buffer Uint8Array Int32Array Float64Array ArrayBuffer localStorage performance');

  // Java classes that need an import, by package.
  const JAVA_PACKAGES = {
    'java.util': 'ArrayList List LinkedList HashMap Map TreeMap LinkedHashMap HashSet Set TreeSet LinkedHashSet Deque ArrayDeque Queue PriorityQueue Arrays Collections Scanner Iterator Optional Random StringTokenizer Stack Vector Objects Comparator Collection UUID BitSet EnumMap NoSuchElementException InputMismatchException ConcurrentModificationException',
    'java.util.stream': 'Stream Collectors IntStream LongStream DoubleStream',
    'java.util.function': 'Function Predicate Consumer Supplier BiFunction BiConsumer BinaryOperator UnaryOperator',
    'java.util.concurrent': 'ExecutorService Executors ConcurrentHashMap CompletableFuture Future Callable CountDownLatch TimeUnit',
    'java.util.concurrent.atomic': 'AtomicInteger AtomicLong AtomicBoolean AtomicReference',
    'java.io': 'BufferedReader InputStreamReader BufferedWriter OutputStreamWriter PrintWriter IOException UncheckedIOException File',
    'java.math': 'BigInteger BigDecimal RoundingMode',
    'java.time': 'LocalDate LocalDateTime LocalTime Duration Instant'
  };
  const JAVA_IMPORT_OF = {};
  Object.keys(JAVA_PACKAGES).forEach((p) => words(JAVA_PACKAGES[p]).forEach((c) => { JAVA_IMPORT_OF[c] = p; }));
  const JAVA_LANG = words('String System Math Integer Long Double Float Boolean Character Byte Short Number Object StringBuilder StringBuffer Thread Runnable Exception RuntimeException IllegalArgumentException IllegalStateException NullPointerException ArithmeticException ArrayIndexOutOfBoundsException IndexOutOfBoundsException StringIndexOutOfBoundsException NumberFormatException UnsupportedOperationException ClassCastException InterruptedException CloneNotSupportedException Error Throwable Iterable Comparable AutoCloseable CharSequence Override Deprecated FunctionalInterface SuppressWarnings SafeVarargs Record Enum Void Class Main');
  const JAVA_PACKAGE_WORDS = words('java javax util io stream math time concurrent function atomic lang nio net text regex file');

  const PY_MODULES = {
    math: 'sqrt(x) floor(x) ceil(x) gcd(a,b) lcm(a,b) inf pi e nan log(x) log2(x) log10(x) pow(x,y) fabs(x) factorial(n) isqrt(n) comb(n,k) perm(n,k) prod(it) dist(p,q) hypot(x,y) sin(x) cos(x) tan(x) isclose(a,b)',
    random: 'randint(a,b) choice(seq) shuffle(x) random() randrange(n) sample(pop,k) uniform(a,b) seed(a) choices(pop)',
    sys: 'stdin stdout stderr argv exit() setrecursionlimit(n) getrecursionlimit() maxsize path version version_info',
    heapq: 'heappush(heap,item) heappop(heap) heapify(x) heappushpop(heap,item) heapreplace(heap,item) nlargest(n,it) nsmallest(n,it) merge(a,b)',
    collections: 'deque() Counter() defaultdict(type) OrderedDict() namedtuple(name,fields) ChainMap()',
    itertools: 'permutations(it) combinations(it,r) combinations_with_replacement(it,r) product(a,b) accumulate(it) chain(a,b) groupby(it) cycle(it) count() repeat(x) pairwise(it) zip_longest(a,b)',
    functools: 'lru_cache(maxsize) cache reduce(fn,it) partial(fn) cmp_to_key(fn) wraps(fn)',
    re: 'match(pattern,s) search(pattern,s) findall(pattern,s) sub(pattern,repl,s) split(pattern,s) compile(pattern) finditer(pattern,s) fullmatch(pattern,s) escape(s) IGNORECASE',
    json: 'dumps(obj) loads(s) dump(obj,fp) load(fp)',
    time: 'time() sleep(secs) perf_counter() monotonic() strftime(fmt)',
    datetime: 'datetime date timedelta timezone',
    bisect: 'bisect_left(a,x) bisect_right(a,x) insort(a,x) bisect(a,x)',
    string: 'ascii_lowercase ascii_uppercase ascii_letters digits punctuation whitespace',
    os: 'path getcwd() listdir(path) environ remove(path) makedirs(path)',
    typing: 'List Dict Set Tuple Optional Union Any Callable Iterable',
    dataclasses: 'dataclass field',
    asyncio: 'run(coro) gather() sleep(secs) create_task(coro)'
  };
  const PY_FROM = {
    deque: 'collections', Counter: 'collections', defaultdict: 'collections', OrderedDict: 'collections', namedtuple: 'collections',
    lru_cache: 'functools', cache: 'functools', reduce: 'functools', partial: 'functools',
    permutations: 'itertools', combinations: 'itertools', accumulate: 'itertools',
    heappush: 'heapq', heappop: 'heapq', heapify: 'heapq', bisect_left: 'bisect', bisect_right: 'bisect', dataclass: 'dataclasses'
  };

  // "name(args):ReturnType" entries separated by spaces. No parentheses = a field.
  const MEMBERS = {
    java: {
      'static:System': 'out:PrintStream err:PrintStream in:InputStream currentTimeMillis():long nanoTime():long arraycopy(src,srcPos,dest,destPos,length):void exit(status):void getProperty(key):String lineSeparator():String getenv(name):String identityHashCode(x):int',
      PrintStream: 'println(x):void print(x):void printf(format,args):void flush():void format(format,args):PrintStream',
      String: 'length():int charAt(index):char substring(begin):String indexOf(str):int lastIndexOf(str):int contains(s):boolean startsWith(prefix):boolean endsWith(suffix):boolean equals(obj):boolean equalsIgnoreCase(s):boolean compareTo(s):int toUpperCase():String toLowerCase():String trim():String strip():String split(regex):String[] replace(target,replacement):String replaceAll(regex,replacement):String toCharArray():char[] isEmpty():boolean isBlank():boolean chars():IntStream format(args):String formatted(args):String repeat(count):String concat(str):String matches(regex):boolean hashCode():int intern():String',
      'static:String': 'valueOf(x):String join(delimiter,elements):String format(format,args):String copyValueOf(data):String',
      StringBuilder: 'append(x):StringBuilder insert(offset,x):StringBuilder reverse():StringBuilder toString():String length():int charAt(index):char setCharAt(index,ch):void deleteCharAt(index):StringBuilder delete(start,end):StringBuilder indexOf(str):int replace(start,end,str):StringBuilder isEmpty():boolean setLength(n):void',
      List: 'add(element):boolean get(index) set(index,element) remove(index) size():int isEmpty():boolean contains(o):boolean indexOf(o):int lastIndexOf(o):int addAll(c):boolean clear():void sort(comparator):void stream():Stream forEach(action):void toArray() subList(from,to):List iterator() removeIf(filter):boolean getFirst() getLast() reversed():List',
      'static:List': 'of(elements):List copyOf(coll):List',
      Map: 'put(key,value) get(key) getOrDefault(key,defaultValue) containsKey(key):boolean containsValue(value):boolean remove(key) size():int isEmpty():boolean keySet():Set values():List entrySet():Set merge(key,value,fn) putIfAbsent(key,value) computeIfAbsent(key,fn) computeIfPresent(key,fn) forEach(action):void clear():void putAll(map):void',
      'static:Map': 'of(k,v):Map entry(k,v)',
      Set: 'add(element):boolean contains(o):boolean remove(o):boolean size():int isEmpty():boolean addAll(c):boolean retainAll(c):boolean removeAll(c):boolean containsAll(c):boolean stream():Stream clear():void iterator() forEach(action):void',
      'static:Set': 'of(elements):Set',
      Deque: 'offer(e):boolean poll() peek() push(e):void pop() add(e):boolean addFirst(e):void addLast(e):void offerFirst(e):boolean offerLast(e):boolean pollFirst() pollLast() peekFirst() peekLast() isEmpty():boolean size():int clear():void',
      PriorityQueue: 'offer(e):boolean poll() peek() add(e):boolean size():int isEmpty():boolean clear():void remove(o):boolean contains(o):boolean',
      Scanner: 'nextInt():int nextLine():String next():String nextLong():long nextDouble():double nextBoolean():boolean hasNext():boolean hasNextInt():boolean hasNextLine():boolean close():void',
      BufferedReader: 'readLine():String close():void lines():Stream read():int',
      Stream: 'filter(predicate):Stream map(mapper):Stream mapToInt(mapper):IntStream mapToObj(mapper):Stream collect(collector) toList():List forEach(action):void reduce(identity,accumulator) sorted():Stream distinct():Stream limit(n):Stream skip(n):Stream count():long anyMatch(predicate):boolean allMatch(predicate):boolean noneMatch(predicate):boolean findFirst() findAny() min(comparator) max(comparator) flatMap(mapper):Stream toArray() peek(action):Stream',
      IntStream: 'filter(predicate):IntStream map(mapper):IntStream mapToObj(mapper):Stream sum():int average() min() max() boxed():Stream toArray() forEach(action):void count():long sorted():IntStream distinct():IntStream',
      'static:IntStream': 'range(start,end):IntStream rangeClosed(start,end):IntStream of(values):IntStream',
      'static:Stream': 'of(values):Stream iterate(seed,fn):Stream generate(supplier):Stream',
      'static:Collectors': 'toList() toSet() toMap(keyFn,valueFn) groupingBy(classifier) joining(delimiter) counting() summingInt(fn) partitioningBy(predicate) mapping(fn,downstream)',
      'static:Math': 'abs(a) max(a,b) min(a,b) pow(a,b):double sqrt(a):double floor(a):double ceil(a):double round(a):long random():double log(a):double log10(a):double floorDiv(x,y) floorMod(x,y) cbrt(a):double hypot(x,y):double addExact(x,y) multiplyExact(x,y) PI E',
      'static:Arrays': 'sort(array):void toString(array):String fill(array,value):void asList(values):List stream(array):Stream copyOf(array,length) copyOfRange(array,from,to) binarySearch(array,key):int equals(a,b):boolean deepToString(array):String',
      'static:Collections': 'sort(list):void reverse(list):void max(coll) min(coll) shuffle(list):void swap(list,i,j):void frequency(coll,o):int unmodifiableList(list):List emptyList():List nCopies(n,o):List reverseOrder()',
      'static:Integer': 'parseInt(s):int valueOf(s) MAX_VALUE MIN_VALUE toString(i):String toBinaryString(i):String compare(x,y):int sum(a,b):int bitCount(i):int max(a,b):int min(a,b):int',
      'static:Long': 'parseLong(s):long valueOf(s) MAX_VALUE MIN_VALUE toString(i):String compare(x,y):int',
      'static:Double': 'parseDouble(s):double valueOf(s) MAX_VALUE MIN_VALUE compare(a,b):int isNaN(v):boolean',
      'static:Character': 'isDigit(ch):boolean isLetter(ch):boolean isLetterOrDigit(ch):boolean isUpperCase(ch):boolean isLowerCase(ch):boolean toUpperCase(ch):char toLowerCase(ch):char isWhitespace(ch):boolean getNumericValue(ch):int',
      'static:Objects': 'equals(a,b):boolean hash(values):int requireNonNull(obj) isNull(obj):boolean nonNull(obj):boolean toString(o):String',
      'static:Thread': 'sleep(millis):void currentThread()',
      Array: 'length clone()',
      Object: 'toString():String equals(obj):boolean hashCode():int getClass()'
    },
    python: {
      str: 'upper():str lower():str strip():str split(sep):list join(iterable):str replace(old,new):str find(sub) index(sub) count(sub) startswith(prefix) endswith(suffix) format(args):str isdigit() isalpha() isalnum() isupper() islower() isspace() title():str capitalize():str splitlines():list lstrip():str rstrip():str zfill(width):str center(width):str rfind(sub) swapcase():str encode()',
      list: 'append(x) extend(iterable) insert(i,x) remove(x) pop(i) sort() reverse() index(x) count(x) copy():list clear()',
      dict: 'get(key,default) keys() values() items() pop(key) update(other) setdefault(key,default) popitem() copy():dict clear() fromkeys(keys)',
      set: 'add(x) remove(x) discard(x) union(other):set intersection(other):set difference(other):set symmetric_difference(other):set issubset(other) issuperset(other) update(other) pop() clear() copy():set',
      deque: 'append(x) appendleft(x) pop() popleft() extend(it) extendleft(it) rotate(n) clear() count(x) reverse() remove(x)',
      Counter: 'most_common(n):list elements() update(it) subtract(it) total() get(key,default) keys() values() items()',
      file: 'read() readline() readlines() write(s) writelines(lines) close()'
    },
    javascript: {
      'static:console': 'log(data):void error(data):void warn(data):void info(data):void table(data):void time(label):void timeEnd(label):void trace():void group(label):void groupEnd():void count(label):void assert(cond,msg):void dir(obj):void debug(data):void',
      'static:Math': 'floor(x) ceil(x) round(x) abs(x) max(a,b) min(a,b) pow(x,y) sqrt(x) random() trunc(x) sign(x) log(x) log2(x) log10(x) cbrt(x) hypot(x,y) PI E',
      'static:JSON': 'stringify(value):String parse(text)',
      'static:Object': 'keys(obj):Array values(obj):Array entries(obj):Array assign(target,source) freeze(obj) fromEntries(entries) hasOwn(obj,key) create(proto)',
      'static:Array': 'from(iterable):Array isArray(value) of(items):Array',
      'static:Number': 'isInteger(v) isNaN(v) isFinite(v) parseInt(s) parseFloat(s) MAX_SAFE_INTEGER MIN_SAFE_INTEGER MAX_VALUE EPSILON',
      'static:String': 'fromCharCode(code):String raw',
      'static:Promise': 'all(promises):Promise allSettled(promises):Promise race(promises):Promise any(promises):Promise resolve(value):Promise reject(reason):Promise',
      'static:Date': 'now() parse(s)',
      String: 'length charAt(index):String charCodeAt(index) at(index) slice(start,end):String substring(start,end):String indexOf(s) lastIndexOf(s) includes(s) startsWith(s) endsWith(s) split(separator):Array replace(pattern,replacement):String replaceAll(pattern,replacement):String toUpperCase():String toLowerCase():String trim():String padStart(len,fill):String padEnd(len,fill):String repeat(count):String match(regexp) matchAll(regexp) concat(s):String localeCompare(s) codePointAt(i)',
      Array: 'length push(item) pop() shift() unshift(item) map(fn):Array filter(fn):Array reduce(fn,initial) forEach(fn) find(fn) findIndex(fn) some(fn) every(fn) includes(item) indexOf(item) slice(start,end):Array splice(start,count):Array sort(compareFn):Array reverse():Array join(separator):String concat(other):Array flat():Array flatMap(fn):Array at(index) fill(value):Array keys() entries() values() toSorted(compareFn):Array toReversed():Array findLast(fn) lastIndexOf(item)',
      Map: 'set(key,value):Map get(key) has(key) delete(key) clear() size forEach(fn) keys() values() entries()',
      Set: 'add(value):Set has(value) delete(value) clear() size forEach(fn) values()',
      Promise: 'then(onFulfilled):Promise catch(onRejected):Promise finally(onFinally):Promise',
      Number: 'toFixed(digits):String toString(radix):String toPrecision(p):String toLocaleString():String'
    }
  };

  const memberCache = new Map();
  function membersOf(lang, type) {
    const key = lang + '/' + type;
    if (memberCache.has(key)) return memberCache.get(key);
    let spec = lang === 'python' && PY_MODULES[type.replace(/^static:/, '')] && type.startsWith('static:')
      ? PY_MODULES[type.slice(7)] : (MEMBERS[lang] || {})[type];
    const list = spec ? words(spec).map((entry) => {
      const m = entry.match(/^([A-Za-z_]\w*)(\(([^)]*)\))?(?::(.+))?$/);
      return { name: m[1], call: m[2] !== undefined, args: m[3] || '', ret: m[4] || '' };
    }) : null;
    memberCache.set(key, list);
    return list;
  }

  /* ---------- Templates ---------- */
  // Body markers: «1:text» is a Tab stop with preset text, «0» is where the caret ends up.
  // $var / $class / $method are filled in from the surrounding code.

  const T = (triggers, detail, body, imports) => ({ triggers: words(triggers), detail, body, imports: imports || [] });
  const JU = (...names) => names.map((n) => 'java.util.' + n);

  const TEMPLATES = {
    java: [
      T('sout sou sop sysout syso sot sopl souln println', 'System.out.println()', 'System.out.println(«0»);'),
      T('soutp print', 'System.out.print()', 'System.out.print(«0»);'),
      T('soutv sopv', 'print a variable with its name', 'System.out.println("$var = " + $var);«0»'),
      T('soutm', 'print the current method name', 'System.out.println("$class.$method");«0»'),
      T('souf printf soutf sopf', 'System.out.printf()', 'System.out.printf("«1:%s»%n", «0»);'),
      T('serr', 'System.err.println()', 'System.err.println(«0»);'),
      T('psvm main mainm', 'public static void main', 'public static void main(String[] args) {\n\t«0»\n}'),
      T('fori', 'for (int i = 0; i < n; i++)', 'for (int i = 0; i < «1:n»; i++) {\n\t«0»\n}'),
      T('forr', 'reverse for loop', 'for (int i = «1:n» - 1; i >= 0; i--) {\n\t«0»\n}'),
      T('foreach iter fore for', 'for-each loop', 'for (var «1:item» : «2:items») {\n\t«0»\n}'),
      T('while', 'while loop', 'while («1:condition») {\n\t«0»\n}'),
      T('dowhile', 'do / while loop', 'do {\n\t«0»\n} while («1:condition»);'),
      T('if', 'if block', 'if («1:condition») {\n\t«0»\n}'),
      T('ifelse', 'if / else', 'if («1:condition») {\n\t«2»\n} else {\n\t«0»\n}'),
      T('elseif elif', 'else if block', 'else if («1:condition») {\n\t«0»\n}'),
      T('switch', 'switch', 'switch («1:value») {\n\tcase «2:1» -> «3:{}»;\n\tdefault -> «0:{}»;\n}'),
      T('trycatch tryc', 'try / catch', 'try {\n\t«0»\n} catch (Exception e) {\n\te.printStackTrace();\n}'),
      T('tryf', 'try / finally', 'try {\n\t«0»\n} finally {\n\t\n}'),
      T('scanner sc scan', 'Scanner on System.in', 'Scanner «1:sc» = new Scanner(System.in);«0»', JU('Scanner')),
      T('br', 'BufferedReader on System.in', 'BufferedReader br = new BufferedReader(new InputStreamReader(System.in));«0»', ['java.io.BufferedReader', 'java.io.InputStreamReader']),
      T('st', 'StringTokenizer', 'StringTokenizer st = new StringTokenizer(«0»);', JU('StringTokenizer')),
      T('list al arraylist', 'new ArrayList', 'List<«1:Integer»> «2:list» = new ArrayList<>();«0»', JU('List', 'ArrayList')),
      T('map hm hashmap', 'new HashMap', 'Map<«1:Integer», «2:Integer»> «3:map» = new HashMap<>();«0»', JU('Map', 'HashMap')),
      T('set hs hashset', 'new HashSet', 'Set<«1:Integer»> «2:set» = new HashSet<>();«0»', JU('Set', 'HashSet')),
      T('stack', 'ArrayDeque as a stack', 'Deque<«1:Integer»> «2:stack» = new ArrayDeque<>();«0»', JU('Deque', 'ArrayDeque')),
      T('queue', 'ArrayDeque as a queue', 'Queue<«1:Integer»> «2:queue» = new ArrayDeque<>();«0»', JU('Queue', 'ArrayDeque')),
      T('pq minheap', 'min-heap PriorityQueue', 'PriorityQueue<«1:Integer»> «2:pq» = new PriorityQueue<>();«0»', JU('PriorityQueue')),
      T('maxheap', 'max-heap PriorityQueue', 'PriorityQueue<«1:Integer»> «2:pq» = new PriorityQueue<>(Collections.reverseOrder());«0»', JU('PriorityQueue', 'Collections')),
      T('sb', 'StringBuilder', 'StringBuilder «1:sb» = new StringBuilder();«0»'),
      T('arr array', 'new array', 'int[] «1:arr» = new int[«2:n»];«0»'),
      T('cls class', 'class', 'class «1:Name» {\n\t«0»\n}'),
      T('record', 'record', 'record «1:Name»(«2:int value») {}«0»'),
      T('interface', 'interface', 'interface «1:Name» {\n\t«0»\n}'),
      T('enum', 'enum', 'enum «1:Name» {\n\t«0»\n}'),
      T('psf', 'public static final constant', 'public static final «1:int» «2:NAME» = «0»;'),
      T('psm method meth', 'public static method', 'public static «1:void» «2:name»(«3») {\n\t«0»\n}'),
      T('thr', 'throw new exception', 'throw new «1:IllegalArgumentException»("«0»");'),
      T('lambda', 'lambda', '(«1:x») -> «0»')
    ],
    python: [
      T('print pr prn sout sou sop sysout syso log clg', 'print()', 'print(«0»)'),
      T('pf printf souf', 'print(f"...")', 'print(f"«0»")'),
      T('soutv printv', 'print a variable with its name', 'print(f"{$var=}")«0»'),
      T('def fn func', 'function', 'def «1:name»(«2»):\n\t«0:pass»'),
      T('cls class', 'class with __init__', 'class «1:Name»:\n\tdef __init__(self«2»):\n\t\t«0:pass»'),
      T('init', '__init__ method', 'def __init__(self«1»):\n\t«0:pass»'),
      T('fori', 'for i in range(n)', 'for «1:i» in range(«2:n»):\n\t«0»'),
      T('forr', 'reverse range loop', 'for i in range(«1:n» - 1, -1, -1):\n\t«0»'),
      T('fore', 'for with enumerate', 'for «1:i», «2:item» in enumerate(«3:items»):\n\t«0»'),
      T('for foreach iter', 'for-each loop', 'for «1:item» in «2:items»:\n\t«0»'),
      T('while', 'while loop', 'while «1:condition»:\n\t«0»'),
      T('if', 'if block', 'if «1:condition»:\n\t«0»'),
      T('ifelse', 'if / else', 'if «1:condition»:\n\t«2:pass»\nelse:\n\t«0:pass»'),
      T('tryexcept try trycatch', 'try / except', 'try:\n\t«1:pass»\nexcept Exception as e:\n\t«0:print(e)»'),
      T('with withopen', 'with open(...)', 'with open(«1:"file.txt"») as «2:f»:\n\t«0»'),
      T('lc', 'list comprehension', '[«1:x» for «2:x» in «3:items»]«0»'),
      T('dc', 'dict comprehension', '{«1:k»: «2:v» for «3:k, v» in «4:items»}«0»'),
      T('grid', '2D grid', '[[0] * «1:cols» for _ in range(«2:rows»)]«0»'),
      T('deque', 'deque queue', '«1:q» = deque([«0»])', ['from collections import deque']),
      T('counter', 'Counter', '«1:counts» = Counter(«0»)', ['from collections import Counter']),
      T('ddict', 'defaultdict', '«1:adj» = defaultdict(«2:list»)«0»', ['from collections import defaultdict']),
      T('heap', 'heapq min-heap', '«1:h» = []\nheapq.heappush(«1:h», «0»)', ['import heapq']),
      T('lru memo', '@lru_cache memoised function', '@lru_cache(None)\ndef «1:solve»(«2:n»):\n\t«0:pass»', ['from functools import lru_cache']),
      T('inf', 'float("inf")', 'float("inf")«0»'),
      T('inp', 'read an int', '«1:n» = int(input())«0»'),
      T('ints readints', 'read a list of ints', '«1:a» = list(map(int, input().split()))«0»'),
      T('readline', 'fast line input', 'line = sys.stdin.readline().strip()«0»', ['import sys']),
      T('ifmain', 'if __name__ == "__main__"', 'if __name__ == "__main__":\n\t«0»'),
      T('main psvm', 'main() and entry point', 'def main():\n\t«0»\n\n\nif __name__ == "__main__":\n\tmain()')
    ],
    javascript: [
      T('clg log cl sout sou sop sysout syso print console', 'console.log()', 'console.log(«0»);'),
      T('soutv logv clgv', 'log a variable with its name', 'console.log("$var =", $var);«0»'),
      T('cerr serr', 'console.error()', 'console.error(«0»);'),
      T('cwarn', 'console.warn()', 'console.warn(«0»);'),
      T('ctab', 'console.table()', 'console.table(«0»);'),
      T('fn func', 'function', 'function «1:name»(«2») {\n\t«0»\n}'),
      T('afn arrow', 'arrow function', 'const «1:name» = («2») => {\n\t«0»\n};'),
      T('asyncfn', 'async function', 'async function «1:name»(«2») {\n\t«0»\n}'),
      T('cls class', 'class', 'class «1:Name» {\n\tconstructor(«2») {\n\t\t«0»\n\t}\n}'),
      T('fori', 'for (let i = 0; i < n; i++)', 'for (let i = 0; i < «1:n»; i++) {\n\t«0»\n}'),
      T('forr', 'reverse for loop', 'for (let i = «1:n» - 1; i >= 0; i--) {\n\t«0»\n}'),
      T('forof foreach iter fore for', 'for...of loop', 'for (const «1:item» of «2:items») {\n\t«0»\n}'),
      T('forin', 'for...in loop', 'for (const «1:key» in «2:object») {\n\t«0»\n}'),
      T('while', 'while loop', 'while («1:condition») {\n\t«0»\n}'),
      T('if', 'if block', 'if («1:condition») {\n\t«0»\n}'),
      T('ifelse', 'if / else', 'if («1:condition») {\n\t«2»\n} else {\n\t«0»\n}'),
      T('elseif elif', 'else if block', 'else if («1:condition») {\n\t«0»\n}'),
      T('switch', 'switch', 'switch («1:value») {\n\tcase «2:1»:\n\t\t«0»\n\t\tbreak;\n\tdefault:\n\t\tbreak;\n}'),
      T('trycatch try', 'try / catch', 'try {\n\t«0»\n} catch (err) {\n\tconsole.error(err);\n}'),
      T('map', 'new Map()', 'const «1:map» = new Map();«0»'),
      T('set', 'new Set()', 'const «1:set» = new Set();«0»'),
      T('arr2d', '2D array', 'const «1:grid» = Array.from({ length: «2:rows» }, () => Array(«3:cols»).fill(0));«0»'),
      T('sortasc', 'numeric ascending sort', '.sort((a, b) => a - b)«0»'),
      T('sortdesc', 'numeric descending sort', '.sort((a, b) => b - a)«0»'),
      T('prom', 'new Promise', 'new Promise((resolve, reject) => {\n\t«0»\n});'),
      T('timeout', 'setTimeout', 'setTimeout(() => {\n\t«0»\n}, «1:1000»);')
    ]
  };

  // expr.suffix  ->  rewritten statement. $e is the expression.
  const POSTFIX = {
    java: [
      T('sout sou sop sysout println', 'System.out.println(expr)', 'System.out.println($e);«0»'),
      T('soutv', 'print expr with its text', 'System.out.println("$q = " + $e);«0»'),
      T('var', 'var name = expr', 'var «1:name» = $e;«0»'),
      T('for foreach iter', 'loop over expr', 'for (var «1:item» : $e) {\n\t«0»\n}'),
      T('fori', 'index loop up to expr', 'for (int i = 0; i < $len; i++) {\n\t«0»\n}'),
      T('if', 'if (expr)', 'if ($e) {\n\t«0»\n}'),
      T('not', '!expr', '!$e«0»'),
      T('return ret', 'return expr', 'return $e;«0»'),
      T('null', 'if (expr == null)', 'if ($e == null) {\n\t«0»\n}'),
      T('notnull nn', 'if (expr != null)', 'if ($e != null) {\n\t«0»\n}')
    ],
    python: [
      T('print sout sop sysout log', 'print(expr)', 'print($e)«0»'),
      T('len', 'len(expr)', 'len($e)«0»'),
      T('for', 'loop over expr', 'for «1:item» in $e:\n\t«0»'),
      T('fori', 'for i in range(expr)', 'for i in range($e):\n\t«0»'),
      T('if', 'if expr', 'if $e:\n\t«0»'),
      T('not', 'not expr', 'not $e«0»'),
      T('return ret', 'return expr', 'return $e«0»'),
      T('var', 'name = expr', '«1:name» = $e«0»')
    ],
    javascript: [
      T('log clg sout sop sysout', 'console.log(expr)', 'console.log($e);«0»'),
      T('const', 'const name = expr', 'const «1:name» = $e;«0»'),
      T('let', 'let name = expr', 'let «1:name» = $e;«0»'),
      T('for forof', 'loop over expr', 'for (const «1:item» of $e) {\n\t«0»\n}'),
      T('fori', 'index loop up to expr', 'for (let i = 0; i < $len; i++) {\n\t«0»\n}'),
      T('if', 'if (expr)', 'if ($e) {\n\t«0»\n}'),
      T('not', '!expr', '!$e«0»'),
      T('return ret', 'return expr', 'return $e;«0»'),
      T('await', 'await expr', 'await $e«0»')
    ]
  };

  /* ---------- What the file itself declares ---------- */

  const JAVA_TYPE = '(?:int|long|double|float|boolean|char|byte|short|var|[A-Z]\\w*(?:\\s*<[^;=(){}]*>)?)(?:\\s*\\[\\s*\\])*';

  function symbols(code, lang, original) {
    const out = new Map(); // name -> { kind, type, at }
    const classes = new Map(); // class name -> [member]
    const set = (name, kind, type, at) => {
      if (!name || KEYWORDS[lang].includes(name)) return;
      const old = out.get(name);
      if (!old) out.set(name, { kind, type: type || '', at });
      else if (!old.type && type) old.type = type;
    };
    let m;
    const each = (re, fn) => { re.lastIndex = 0; while ((m = re.exec(code))) fn(m); };
    const rhs = (at) => (original || code).slice(at, at + 80).replace(/^\s+/, '');

    if (lang === 'java') {
      each(/\b(class|interface|enum|record)\s+([A-Za-z_]\w*)/g, (x) => set(x[2], 'class', '', x.index));
      each(new RegExp('\\b(' + JAVA_TYPE + '|void)\\s+([a-z_$][\\w$]*)\\s*\\(', 'g'), (x) => {
        if (!/^(new|return|else)$/.test(x[1])) set(x[2], 'method', x[1] === 'void' ? 'void' : baseType(x[1]), x.index);
      });
      each(new RegExp('\\b(' + JAVA_TYPE + ')\\s+([A-Za-z_$][\\w$]*)\\s*(?=(=|;|:|,|\\)))', 'g'), (x) => {
        let type = baseType(x[1]);
        if (type === 'var') {
          const v = rhs(x.index + x[0].length).replace(/^=\s*/, '');
          const made = v.match(/^new\s+([A-Za-z_]\w*)/);
          type = made ? made[1] : v[0] === '"' ? 'String' : /^\d/.test(v) ? 'int' : '';
        }
        set(x[2], 'var', type, x.index);
      });
      each(/\bfor\s*\(\s*(?:int|long|var)\s+(\w+)/g, (x) => set(x[1], 'var', 'int', x.index));
    } else if (lang === 'python') {
      each(/^[ \t]*class\s+([A-Za-z_]\w*)/gm, (x) => set(x[1], 'class', '', x.index));
      each(/^[ \t]*(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)?/gm, (x) => {
        set(x[1], 'method', '', x.index);
        x[2].split(',').forEach((p) => {
          const a = p.trim().match(/^\*{0,2}([A-Za-z_]\w*)\s*(?::\s*([A-Za-z_]\w*))?/);
          if (a) set(a[1], 'var', a[2] || '', x.index);
        });
      });
      each(/^[ \t]*([A-Za-z_]\w*)\s*(?::\s*([A-Za-z_][\w.]*)[^=\n]*)?=(?!=)/gm, (x) => {
        const v = rhs(x.index + x[0].length);
        let type = x[2] || '';
        if (!type) {
          if (v[0] === '[' || /^list\(/.test(v) || /^sorted\(/.test(v)) type = 'list';
          else if (v[0] === '{') type = /^\{\s*\}|:/.test(v.split('\n')[0]) ? 'dict' : 'set';
          else if (/^(f|r|b)?["']/i.test(v) || /^(str|input)\(/.test(v)) type = 'str';
          else {
            const call = v.match(/^([A-Za-z_]\w*)\(/);
            if (call) type = call[1] === 'defaultdict' ? 'dict' : call[1] === 'open' ? 'file' : call[1];
          }
        }
        set(x[1], 'var', type, x.index);
      });
      each(/^[ \t]*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)+)\s*=(?!=)/gm, (x) => x[1].split(',').forEach((v) => set(v.trim(), 'var', '', x.index)));
      each(/\bfor\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+in\b/g, (x) => x[1].split(',').forEach((v) => set(v.trim(), 'var', '', x.index)));
      each(/\b(?:as|global|nonlocal)\s+([A-Za-z_]\w*)/g, (x) => set(x[1], 'var', '', x.index));
      each(/\blambda\s+([^:\n]*):/g, (x) => x[1].split(',').forEach((v) => set(v.trim(), 'var', '', x.index)));
      each(/^[ \t]*(?:from\s+[\w.]+\s+)?import\s+([^\n]+)/gm, (x) => x[1].split(',').forEach((v) => {
        const parts = v.trim().replace(/[()]/g, '').split(/\s+as\s+/);
        set(parts[parts.length - 1].split('.')[0], 'module', '', x.index);
      }));
    } else {
      each(/\bclass\s+([A-Za-z_$][\w$]*)/g, (x) => set(x[1], 'class', '', x.index));
      each(/\bfunction\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(([^)]*)\)?/g, (x) => {
        set(x[1], 'method', '', x.index);
        x[2].split(',').forEach((p) => set((p.trim().match(/^(?:\.\.\.)?([A-Za-z_$][\w$]*)/) || [])[1], 'var', '', x.index));
      });
      each(/\b(const|let|var)\s+([A-Za-z_$][\w$]*)/g, (x) => {
        const v = rhs(x.index + x[0].length);
        let type = '';
        const eq = v.match(/^=\s*/);
        if (eq) {
          const r = v.slice(eq[0].length);
          const made = r.match(/^new\s+([A-Za-z_$][\w$]*)/);
          if (made) type = made[1];
          else if (r[0] === '[' || /^Array\.(from|of)\(/.test(r)) type = 'Array';
          else if (/^["'`]/.test(r)) type = 'String';
          else if (/^-?\d/.test(r)) type = 'Number';
          if (/^(async\s*)?(\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/.test(r) || /^(async\s+)?function\b/.test(r)) { set(x[2], 'method', '', x.index); return; }
        }
        set(x[2], 'var', type, x.index);
      });
      each(/\b(?:const|let|var)\s*[[{]([^\]}=]*)[\]}]/g, (x) => x[1].split(',').forEach((p) => set((p.split(':').pop().trim().match(/^(?:\.\.\.)?([A-Za-z_$][\w$]*)/) || [])[1], 'var', '', x.index)));
      each(/\(([^()]*)\)\s*=>/g, (x) => x[1].split(',').forEach((p) => set((p.trim().match(/^(?:\.\.\.)?([A-Za-z_$][\w$]*)/) || [])[1], 'var', '', x.index)));
      each(/\b([A-Za-z_$][\w$]*)\s*=>/g, (x) => set(x[1], 'var', '', x.index));
      each(/\bcatch\s*\(\s*([A-Za-z_$][\w$]*)/g, (x) => set(x[1], 'var', '', x.index));
      each(/^[ \t]*(?:static\s+)?(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*\{/gm, (x) => {
        if (KEYWORDS.javascript.includes(x[1])) return;
        set(x[1], 'method', '', x.index);
        x[2].split(',').forEach((p) => set((p.trim().match(/^(?:\.\.\.)?([A-Za-z_$][\w$]*)/) || [])[1], 'var', '', x.index));
      });
    }
    collectClassMembers(code, lang, classes);
    return { names: out, classes };
  }

  function baseType(t) {
    if (/\[\s*\]\s*$/.test(t)) return 'Array';
    return t.replace(/\s*<.*$/, '').trim();
  }

  function collectClassMembers(code, lang, classes) {
    const re = lang === 'python' ? /^([ \t]*)class\s+([A-Za-z_]\w*)[^\n]*:/gm : /\b(?:class|record)\s+([A-Za-z_$][\w$]*)[^{;]*\{/g;
    let m;
    while ((m = re.exec(code))) {
      const found = new Map();
      let body = '';
      if (lang === 'python') {
        const lines = code.slice(m.index + m[0].length).split('\n');
        const depth = m[1].length;
        for (const line of lines) {
          if (line.trim() && line.match(/^[ \t]*/)[0].length <= depth) break;
          body += line + '\n';
        }
        body.replace(/\bdef\s+([A-Za-z_]\w*)\s*\(([^)]*)/g, (_, n, args) => { if (!n.startsWith('__')) found.set(n, { name: n, call: true, args: args.replace(/^\s*self\s*,?\s*/, ''), ret: '' }); });
        body.replace(/\bself\.([A-Za-z_]\w*)\s*=(?!=)/g, (_, n) => found.set(n, { name: n, call: false, args: '', ret: '' }));
        classes.set(m[2], [...found.values()]);
      } else {
        let depth = 1;
        let k = m.index + m[0].length;
        let flat = '';
        while (k < code.length && depth) {
          const c = code[k];
          if (c === '{') depth++;
          else if (c === '}') depth--;
          if (depth === 1 && c !== '}') flat += c;
          body += c;
          k++;
        }
        if (lang === 'java') {
          flat.replace(new RegExp('\\b(' + JAVA_TYPE + '|void)\\s+([a-z_]\\w*)\\s*(\\(([^)]*)|=|;)', 'g'), (_, t, n, tail, args) => {
            if (n !== 'main') found.set(n, { name: n, call: tail[0] === '(', args: args || '', ret: t === 'void' ? 'void' : baseType(t) });
          });
        } else {
          flat.replace(/(?:^|\n)\s*(?:static\s+)?(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g, (_, n, args) => { if (n !== 'constructor' && !KEYWORDS.javascript.includes(n)) found.set(n, { name: n, call: true, args, ret: '' }); });
          body.replace(/\bthis\.([A-Za-z_$][\w$]*)\s*=(?!=)/g, (_, n) => found.set(n, { name: n, call: false, args: '', ret: '' }));
        }
        classes.set(m[1], [...found.values()]);
      }
    }
  }

  /* ---------- Matching ---------- */

  // Optimal string alignment distance, giving up once it must exceed max.
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev2 = null;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      let best = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
        row[j] = d;
        if (d < best) best = d;
      }
      if (best > max) return max + 1;
      prev2 = prev;
      prev = row;
    }
    return prev[b.length];
  }

  const humps = (s) => (s[0] + s.slice(1).replace(/[^A-Z_]+/g, '').replace(/_/g, '')).toLowerCase();

  // { score, soft } — soft matches are guesses that Enter must not accept on its own.
  function match(prefix, label) {
    if (!prefix) return { score: 100, soft: false };
    const p = prefix.toLowerCase();
    const l = label.toLowerCase();
    const caseBonus = label.startsWith(prefix) ? 15 : 0;
    if (l === p) return { score: 1000 + caseBonus, soft: false };
    if (l.startsWith(p)) return { score: 800 + caseBonus - Math.min(60, l.length - p.length), soft: false };
    if (p.length >= 2 && humps(label).startsWith(p)) return { score: 600 - Math.min(60, l.length), soft: false };
    if (p.length >= 3 && l.includes(p)) return { score: 500 - Math.min(60, l.indexOf(p) * 2 + l.length - p.length), soft: false };
    if (p.length >= 3 && l[0] === p[0]) {
      let k = 0;
      for (let i = 0; i < l.length && k < p.length; i++) if (l[i] === p[k]) k++;
      if (k === p.length) return { score: 400 - Math.min(60, l.length - p.length), soft: true };
    }
    if (p.length >= 3) {
      const max = p.length >= 6 ? 2 : 1;
      let d = max + 1;
      for (let len = p.length - 1; len <= p.length + 1; len++) d = Math.min(d, distance(p, l.slice(0, len), max));
      if (d <= max) return { score: 300 - d * 40 - Math.min(30, Math.abs(l.length - p.length)), soft: true };
    }
    return null;
  }

  /* ---------- Completion ---------- */

  const BONUS = { var: 60, field: 50, method: 45, module: 30, template: 25, postfix: 20, keyword: 18, class: 10, import: 40 };

  function lineStartOf(text, pos) { return text.lastIndexOf('\n', pos - 1) + 1; }

  // The expression that ends right before index `end` (used for "expr." completion).
  function receiverBefore(code, end) {
    let i = end;
    while (i > 0) {
      const c = code[i - 1];
      if (/[\w$.]/.test(c)) { i--; continue; }
      if (c === ')' || c === ']') {
        const open = c === ')' ? '(' : '[';
        let depth = 0;
        let k = i - 1;
        for (; k >= 0; k--) {
          if (code[k] === c) depth++;
          else if (code[k] === open && --depth === 0) break;
        }
        if (k < 0) break;
        i = k;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') { i = code.lastIndexOf(c, i - 2); if (i < 0) return 0; continue; }
      break;
    }
    return i;
  }

  // Works out what type the text before a dot has.
  function typeOf(expr, lang, sym) {
    expr = expr.trim();
    if (!expr) return null;
    if (/^["'`]/.test(expr) && /["'`]$/.test(expr)) return { type: lang === 'python' ? 'str' : 'String' };
    const segs = [];
    let depth = 0;
    let cur = '';
    let recased = false;
    // Dots and brackets inside string literals are not code.
    for (const c of expr.replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, (q) => q[0] + 'x'.repeat(q.length - 2) + q[0])) {
      if (c === '(' || c === '[') depth++;
      if (c === ')' || c === ']') depth--;
      if (c === '.' && !depth) { segs.push(cur); cur = ''; } else cur += c;
    }
    segs.push(cur);
    let current = null;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i].trim();
      const name = (s.match(/^(?:new\s+)?([A-Za-z_$][\w$]*)?/) || [])[1] || '';
      const called = /\)$/.test(s);
      const indexed = /\]$/.test(s);
      if (i === 0) {
        if (/^["'`]/.test(s)) current = { type: lang === 'python' ? 'str' : 'String' };
        else if (lang !== 'python' && /^new\s/.test(s)) current = { type: name };
        else if (lang === 'python' && /^\[/.test(s)) current = { type: 'list' };
        else if (name === 'this' || name === 'self') current = { self: true };
        else if (indexed) current = null;
        else if (sym.names.has(name)) {
          const info = sym.names.get(name);
          if (info.kind === 'class') current = called ? { type: name } : { type: 'static:' + name };
          else if (info.kind === 'module') current = { type: 'static:' + name };
          else current = info.type ? { type: info.type } : null;
        } else if (lang === 'python' && PY_MODULES[name]) current = { type: 'static:' + name };
        else if (membersOf(lang, 'static:' + name) || (lang === 'java' && (JAVA_LANG.includes(name) || JAVA_IMPORT_OF[name]))) current = { type: 'static:' + name };
        else if (lang === 'python' && called && ['str', 'list', 'dict', 'set', 'deque', 'Counter'].includes(name)) current = { type: name };
        else {
          const right = [...Object.keys(MEMBERS[lang]).filter((k) => k.startsWith('static:')).map((k) => k.slice(7)), ...(lang === 'java' ? JAVA_LANG.concat(Object.keys(JAVA_IMPORT_OF)) : [])]
            .find((k) => k.toLowerCase() === name.toLowerCase());
          if (right && !called) { current = { type: 'static:' + right }; segs[i] = segs[i].replace(name, right); recased = true; }
          else current = null;
        }
      } else {
        if (!current) return null;
        const list = current.self ? [] : (membersOf(lang, current.type) || sym.classes.get(current.type.replace(/^static:/, '')) || []);
        let hit = list.find((x) => x.name === name);
        if (!hit) {
          hit = list.find((x) => x.name.toLowerCase() === name.toLowerCase());
          if (hit) { segs[i] = segs[i].replace(name, hit.name); recased = true; }
        }
        if (!hit || !hit.ret || indexed) return null;
        current = { type: hit.ret.endsWith('[]') ? 'Array' : hit.ret };
      }
    }
    if (current && recased) current.fixed = segs.join('.');
    return current;
  }

  function memberItems(info, lang, sym, code, pos, prefix) {
    const items = [];
    const push = (m, owner, boost) => items.push({
      label: m.name, kind: m.call ? 'method' : 'field', member: m,
      detail: (m.call ? '(' + m.args + ')' : '') + (m.ret ? ' : ' + m.ret : '') || owner, boost: boost || 0
    });
    let list = null;
    let owner = '';
    if (info && info.self) {
      // The class around the caret.
      const before = code.slice(0, pos);
      const found = [...before.matchAll(/\bclass\s+([A-Za-z_$][\w$]*)/g)].pop();
      owner = found ? found[1] : '';
      list = sym.classes.get(owner) || [];
    } else if (info) {
      owner = info.type.replace(/^static:/, '');
      list = membersOf(lang, info.type) || sym.classes.get(owner) || null;
    }
    if (list) list.forEach((m) => push(m, owner));
    if (list && info.type && lang === 'java' && !info.type.startsWith('static:') && info.type !== 'PrintStream') {
      membersOf('java', 'Object').forEach((m) => { if (!list.some((x) => x.name === m.name)) push(m, 'Object', -30); });
    }
    if (!list) {
      // Unknown type: what this file already uses after a dot, then common members.
      const seen = new Set();
      for (const m of code.matchAll(/\.\s*([A-Za-z_$][\w$]*)(\s*\()?/g)) {
        const name = m[1];
        if (m.index + m[0].indexOf(name) === pos - prefix.length || seen.has(name)) continue;
        seen.add(name);
        push({ name, call: Boolean(m[2]), args: '', ret: '' }, 'used in this file', 20);
      }
      if (prefix) {
        Object.keys(MEMBERS[lang]).forEach((type) => {
          if (type.startsWith('static:')) return;
          membersOf(lang, type).forEach((m) => { if (!seen.has(m.name)) { seen.add(m.name); push(m, type, -60); } });
        });
      }
    }
    return items;
  }

  function templateItems(list, prefix, kind) {
    const items = [];
    list.forEach((t) => {
      let best = null;
      let shown = t.triggers[0];
      t.triggers.forEach((trig) => {
        const m = match(prefix, trig);
        if (m && !m.soft && (!best || m.score > best.score)) { best = m; shown = trig; }
      });
      if (prefix && !best) return;
      items.push({ label: shown, kind, detail: t.detail, template: t, score: (best || { score: 100 }).score, soft: false, exact: prefix.toLowerCase() === shown.toLowerCase() });
    });
    return items;
  }

  function complete(src, pos, lang, opts) {
    const force = Boolean(opts && opts.force);
    const { code, spans } = scan(src, lang);
    if (insideText(spans, pos)) return null;
    const before = code.slice(0, pos);
    const prefix = (before.match(/[A-Za-z_$][\w$]*$/) || [''])[0];
    const from = pos - prefix.length;
    if (/[\d]/.test(src[from - 1] || '') || /[\w$]/.test(src[pos] || '')) if (!force) return null;
    const lineStart = lineStartOf(src, from);
    const head = code.slice(lineStart, from);
    const dot = /\.\s*$/.test(head) && !/\.\.\s*$/.test(head);
    const sym = symbols(code.slice(0, from) + ' '.repeat(prefix.length) + code.slice(pos), lang, src);
    let items = [];

    const importLine = head.match(lang === 'python' ? /^\s*(?:from\s+|import\s+)$|^\s*from\s+([\w.]+)\s+import\s+(?:[\w]+\s*,\s*)*$/ : /^\s*import\s+(static\s+)?([\w.]*)$/);
    if (importLine) {
      if (lang === 'java') {
        const typed = (importLine[2] || '') + prefix;
        const all = Object.keys(JAVA_PACKAGES).map((p) => p + '.*').concat(Object.keys(JAVA_IMPORT_OF).map((c) => JAVA_IMPORT_OF[c] + '.' + c));
        items = all.map((full) => {
          const short = full.split('.').pop();
          const m = full.startsWith(typed) ? { score: 900 - full.length } : (!typed.includes('.') && match(typed, short));
          return m && { label: full, kind: 'import', detail: 'import', insert: full + ';«0»', from: lineStart + head.indexOf('import') + 7, score: m.score };
        }).filter(Boolean);
      } else if (lang === 'python') {
        const names = importLine[1] ? words(PY_MODULES[importLine[1]] || '').map((w) => w.replace(/\(.*$/, '')) : Object.keys(PY_MODULES);
        items = names.map((name) => { const m = match(prefix, name); return m && { label: name, kind: 'module', detail: importLine[1] || 'module', insert: name + '«0»', score: m.score, soft: m.soft }; }).filter(Boolean);
      }
      return finish(items, from, prefix, force);
    }

    if (dot) {
      const dotAt = lineStart + head.lastIndexOf('.');
      const quoted = code.split('');
      spans.forEach((span) => {
        if (span.type !== 'str' || !span.closed || !/["'`]/.test(src[span.to - 1])) return;
        quoted[span.from] = src[span.from];
        quoted[span.to - 1] = src[span.to - 1];
      });
      const exprStart = receiverBefore(quoted.join(''), dotAt);
      const expr = src.slice(exprStart, dotAt);
      if (/^\d+$/.test(expr.trim()) || !expr.trim()) return null;
      const info = typeOf(expr, lang, sym);
      items = memberItems(info, lang, sym, code, pos, prefix).map((it) => {
        const m = match(prefix, it.label);
        return m && Object.assign(it, { score: m.score + it.boost, soft: m.soft, exact: false });
      }).filter(Boolean);

      // Postfix templates apply to a whole statement such as  `total + 1.sout`
      const stmt = code.slice(lineStart, dotAt).match(/^(\s*(?:.*[;{}]\s*)?)(.*)$/);
      const exprText = src.slice(lineStart + stmt[1].length, dotAt).trim();
      const statement = exprText && !/(^|[^=!<>+\-*/%])=(?!=)|^(return|if|for|while|import|package|def|class)\b/.test(stmt[2].trim()) && balanced(stmt[2]);
      if (statement && !/^(static:)/.test((info && info.type) || '')) {
        const post = templateItems(POSTFIX[lang] || [], prefix, 'postfix');
        post.forEach((it) => {
          if (!prefix) it.score = 40;
          it.from = lineStart + stmt[1].length;
          it.expr = exprText;
          it.exprType = (info && info.type) || '';
        });
        items = items.concat(post);
      }
      if (info && info.fixed) items.forEach((it) => { it.recase = { from: exprStart, to: exprStart + info.fixed.length, text: info.fixed }; });
      return finish(items, from, prefix, force || !prefix);
    }

    if (!prefix && !force) return null;
    // Naming something new: stay out of the way.
    if (!force) {
      const h = head.trimStart();
      const naming = lang === 'java'
        ? /(?:^|[(,;{]\s*|\b(?:final|static|private|public|protected)\s+)(?:int|long|double|float|boolean|char|byte|short|var|void|[A-Z]\w*(?:<.*>)?(?:\[\])*)\s+$/.test(h) || /\b(class|interface|enum|record)\s+$/.test(h)
        : lang === 'python' ? /\b(def|class|as|for|lambda)\s+$/.test(h) : /\b(const|let|var|function|class)\s+$/.test(h);
      if (naming) return null;
    }

    items = templateItems(TEMPLATES[lang] || [], prefix, 'template');
    const add = (label, kind, detail, extra) => {
      const m = match(prefix, label);
      if (m) items.push(Object.assign({ label, kind, detail, score: m.score, soft: m.soft, exact: false }, extra));
    };
    sym.names.forEach((info, name) => {
      const kind = info.kind === 'class' ? 'class' : info.kind === 'method' ? 'method' : info.kind === 'module' ? 'module' : 'var';
      add(name, kind, info.type ? info.type : kind === 'var' ? 'local' : kind, kind === 'method' ? { member: { name, call: true, args: '?', ret: info.type } } : null);
    });
    KEYWORDS[lang].forEach((k) => add(k, 'keyword', 'keyword'));
    if (lang === 'java') {
      JAVA_LANG.forEach((c) => { if (!sym.names.has(c)) add(c, 'class', 'java.lang'); });
      Object.keys(JAVA_IMPORT_OF).forEach((c) => { if (!sym.names.has(c)) add(c, 'class', JAVA_IMPORT_OF[c], { imports: [JAVA_IMPORT_OF[c] + '.' + c] }); });
    } else if (lang === 'python') {
      PY_BUILTINS.forEach((b) => { if (!sym.names.has(b)) add(b, /^[A-Z]/.test(b) ? 'class' : 'method', 'built-in', /^[a-z]/.test(b) ? { member: { name: b, call: true, args: '?', ret: '' } } : null); });
      Object.keys(PY_MODULES).forEach((mod) => { if (!sym.names.has(mod)) add(mod, 'module', 'import ' + mod, { imports: ['import ' + mod] }); });
      Object.keys(PY_FROM).forEach((n) => { if (!sym.names.has(n)) add(n, 'class', 'from ' + PY_FROM[n], { imports: ['from ' + PY_FROM[n] + ' import ' + n] }); });
    } else {
      JS_GLOBALS.forEach((g) => { if (!sym.names.has(g)) add(g, /^[A-Z]|^(console|window|document|process)$/.test(g) ? 'class' : 'method', 'global'); });
    }
    return finish(items, from, prefix, force);
  }

  function balanced(s) {
    let d = 0;
    for (const c of s) { if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; if (d < 0) return false; }
    return d === 0;
  }

  function finish(items, from, prefix, force) {
    const lower = prefix.toLowerCase();
    items.forEach((it) => {
      it.rank = it.score + (it.kind === 'template' && it.exact ? 80 : BONUS[it.kind] || 0) + (POPULAR.includes(it.label) ? 8 : 0);
    });
    // A keyword typed in full must not turn into its template on Enter.
    items.sort((a, b) => b.rank - a.rank || a.label.length - b.label.length || a.label.localeCompare(b.label));
    const seen = new Set();
    items = items.filter((it) => {
      const key = it.label + '|' + (it.template ? 't' + it.detail : 'w');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 40);
    if (!items.length) return null;
    const exactWord = items.find((it) => !it.template && it.label === prefix);
    // Nothing left to add.
    if (!force && exactWord && items.every((it) => it === exactWord || it.soft)) return null;
    const top = items[0];
    let preselect = !top.soft && !(exactWord && !(top.template && top.exact)) && (prefix.length > 1 || force || !prefix);
    if (exactWord && (exactWord.kind === 'keyword' || exactWord.kind === 'var')) {
      preselect = false;
      items.splice(items.indexOf(exactWord), 1);
      items.unshift(exactWord);
    }
    return { from, prefix, items, preselect, lower };
  }

  // A full abbreviation typed right before Tab, even with the list closed.
  function abbreviation(src, pos, lang) {
    const { code, spans } = scan(src, lang);
    if (insideText(spans, pos)) return null;
    const m = code.slice(0, pos).match(/(^|[^\w$.])([A-Za-z_]\w*)$/);
    if (!m) return null;
    const word = m[2].toLowerCase();
    const t = (TEMPLATES[lang] || []).find((x) => x.triggers.includes(word));
    if (!t) return null;
    const from = pos - m[2].length;
    const sym = symbols(code.slice(0, from) + ' '.repeat(m[2].length) + code.slice(pos), lang, src);
    const declared = sym.names.get(m[2]);
    if (declared && declared.kind !== 'method' && declared.kind !== 'class') return null;
    return { from, item: { label: word, kind: 'template', template: t } };
  }

  /* ---------- Turning a chosen item into edits ---------- */

  function fillVariables(body, src, at, lang) {
    if (!/\$(var|class|method)/.test(body)) return body;
    const code = scan(src, lang).code.slice(0, at);
    const sym = symbols(code, lang, src.slice(0, at));
    const vars = [...sym.names].filter(([n, i]) => i.kind === 'var' && n !== 'args').sort((a, b) => b[1].at - a[1].at);
    const method = [...sym.names].filter(([, i]) => i.kind === 'method').sort((a, b) => b[1].at - a[1].at)[0];
    const cls = [...sym.names].filter(([, i]) => i.kind === 'class').sort((a, b) => b[1].at - a[1].at)[0];
    return body
      .replace(/\$var/g, vars.length ? vars[0][0] : 'value')
      .replace(/\$method/g, method ? method[0] : 'main')
      .replace(/\$class/g, cls ? cls[0] : 'Main');
  }

  function importEdit(src, line, lang) {
    const clean = scan(src, lang).code;
    if (lang === 'java') {
      const full = line.replace(/^import\s+|;$/g, '');
      const pack = full.slice(0, full.lastIndexOf('.'));
      const re = new RegExp('^\\s*import\\s+(' + full.replace(/\./g, '\\.') + '|' + pack.replace(/\./g, '\\.') + '\\.\\*)\\s*;', 'm');
      if (re.test(clean)) return null;
      const imports = [...clean.matchAll(/^[ \t]*import\s[^;\n]+;[^\n]*$/gm)];
      if (imports.length) { const last = imports[imports.length - 1]; const at = last.index + last[0].length; return { from: at, to: at, text: '\nimport ' + full + ';' }; }
      const pkg = clean.match(/^[ \t]*package\s[^;\n]+;[^\n]*$/m);
      if (pkg) { const at = pkg.index + pkg[0].length; return { from: at, to: at, text: '\n\nimport ' + full + ';' }; }
      return { from: 0, to: 0, text: 'import ' + full + ';\n\n' };
    }
    if (lang === 'python') {
      const m = line.match(/^from (\S+) import (\S+)$/);
      const present = m
        ? new RegExp('^[ \\t]*from\\s+' + m[1] + '\\s+import\\s+[^\\n]*(\\*|\\b' + m[2] + '\\b)', 'm')
        : new RegExp('^[ \\t]*import\\s+[^\\n]*\\b' + line.replace('import ', '') + '\\b', 'm');
      if (present.test(clean)) return null;
      const imports = [...clean.matchAll(/^(from\s+\S+\s+import|import)\s[^\n(]*$/gm)];
      if (imports.length) { const last = imports[imports.length - 1]; const at = last.index + last[0].length; return { from: at, to: at, text: '\n' + line }; }
      return { from: 0, to: 0, text: line + '\n' + (src.startsWith('import') || src.startsWith('from') ? '' : '\n') };
    }
    return null;
  }

  // Returns { from, to, text, stops: [[start, end]], imports: [edit] } relative to the current source.
  function expand(item, src, from, pos, lang, indent) {
    const start = item.from != null ? item.from : from;
    const lineStart = lineStartOf(src, start);
    const lead = src.slice(lineStart, start).match(/^[ \t]*/)[0];
    const unit = ' '.repeat(indent || 4);
    const next = src[pos] || '';
    const restOfLine = src.slice(pos, (src.indexOf('\n', pos) + 1 || src.length + 1) - 1);
    let body;
    let imports = (item.imports || []).slice();

    if (item.template) {
      body = fillVariables(item.template.body, src, start, lang);
      imports = item.template.imports.slice();
      if (item.expr != null) {
        const len = item.exprType === 'Array' ? item.expr + '.length' : item.exprType === 'String' && lang === 'java' ? item.expr + '.length()' : /^(List|Set|Map|Deque|PriorityQueue)$/.test(item.exprType) ? item.expr + '.size()' : /^(Array|String)$/.test(item.exprType) && lang === 'javascript' ? item.expr + '.length' : item.expr;
        body = body.replace(/\$len/g, () => len).replace(/\$q/g, () => item.expr.replace(/["\\]/g, '\\$&')).replace(/\$e/g, () => item.expr);
      }
    } else if (item.insert) {
      body = item.insert;
    } else if (item.member && item.member.call && next !== '(') {
      const hasArgs = Boolean(item.member.args);
      body = item.label + (hasArgs ? '(«0»)' : '()«0»');
      const statement = /^\s*([A-Za-z_$][\w$]*(\([^()]*\))?\.)*$/.test(src.slice(lineStart, start));
      if (lang === 'java' && item.member.ret === 'void' && statement && !restOfLine.trim()) body += ';';
    } else {
      body = item.label;
    }

    if (lang === 'java') imports = imports.map((x) => (x.startsWith('import ') ? x : 'import ' + x + ';'));
    if (item.kind === 'class' && lang === 'python' && item.imports) imports = item.imports.slice();

    body = body.replace(/\n/g, '\n' + lead).replace(/\t/g, unit);
    let text = '';
    const stops = [];
    let last = 0;
    body.replace(/«(\d)(?::([^»]*))?»/g, (m, n, preset, at) => {
      text += body.slice(last, at);
      const s = text.length;
      text += preset || '';
      stops.push({ n: Number(n) || 99, from: s, to: text.length });
      last = at + m.length;
      return m;
    });
    text += body.slice(last);
    let end = pos;
    if (next === ';' && /;$/.test(text)) end = pos + 1;
    stops.sort((a, b) => a.n - b.n);
    // The same numbered stop used twice is the same name: keep the first.
    const unique = stops.filter((s, i) => !i || s.n !== stops[i - 1].n);
    const ranges = unique.map((s) => [start + s.from, start + s.to]);
    if (!ranges.length) ranges.push([start + text.length, start + text.length]);
    return {
      from: start, to: end, text, stops: ranges,
      imports: imports.map((line) => importEdit(src, lang === 'java' ? line.replace(/^import |;$/g, '').replace(/^/, 'import ') : line, lang)).filter(Boolean)
        .reduce((all, e) => {
          const same = all.find((x) => x.from === e.from);
          if (same) same.text = e.from === 0 ? e.text.replace(/\n+$/, '\n') + same.text : same.text + e.text;
          else all.push(e);
          return all;
        }, item.recase ? [item.recase] : [])
    };
  }

  /* ---------- Spelling in code ---------- */

  const TYPO_FIXES = { fro: 'for', nwe: 'new', dfe: 'def', itn: 'int', teh: 'the', adn: 'and', nto: 'not', rof: 'for', ofr: 'for', els: 'else', esle: 'else', ture: 'true', flase: 'false', slef: 'self' };
  const COMMON_NAMES = new Set(words('args argv i j k n m x y z a b c tmp temp res ans val key num arr str obj len idx pos left right mid low high sum cnt count max min map set list dict data item items node root head tail next prev src dst out err in ch s t dp fn cb vals keys row col grid seen q st sb br sc pq heap path name size value result total index start end flag done line lines word words char chars input output nums numbers text type user id cls self kwargs main solve test run add get put'));

  function knownNames(lang) {
    const known = new Set(KEYWORDS[lang]);
    Object.keys(MEMBERS[lang]).forEach((type) => {
      if (type.startsWith('static:')) known.add(type.slice(7));
      membersOf(lang, type).forEach((m) => known.add(m.name));
    });
    if (lang === 'java') { JAVA_LANG.forEach((x) => known.add(x)); Object.keys(JAVA_IMPORT_OF).forEach((x) => known.add(x)); JAVA_PACKAGE_WORDS.forEach((x) => known.add(x)); ['PrintStream', 'InputStream', 'args', 'length'].forEach((x) => known.add(x)); }
    else if (lang === 'python') { PY_BUILTINS.forEach((x) => known.add(x)); Object.keys(PY_MODULES).forEach((mod) => { known.add(mod); words(PY_MODULES[mod]).forEach((w) => known.add(w.replace(/\(.*$/, ''))); }); }
    else JS_GLOBALS.forEach((x) => known.add(x));
    return known;
  }
  const knownCache = {};

  // Words you most likely meant first: keywords, then everyday names.
  const POPULAR = words('System out println print public static void class int String return for while if else new import true false null this break continue def self len range str list dict append None True False console log const let function length push map filter');

  function suggestFor(word, pool, max) {
    const lower = word.toLowerCase();
    const found = [];
    pool.forEach((cand) => {
      if (cand === word || cand.length < 2) return;
      const c = cand.toLowerCase();
      const d = c === lower ? 0 : distance(lower, c, max);
      if (d > max) return;
      const rank = d * 100 + (c[0] === lower[0] ? 0 : 30) + (POPULAR.includes(cand) ? 0 : 10) + Math.abs(cand.length - word.length) + (cand[0] === word[0] ? 0 : 1);
      found.push({ cand, d, rank });
    });
    return found.sort((a, b) => a.rank - b.rank).slice(0, 4);
  }

  // Issues: { from, to, word, type: 'typo'|'import', message, fixes: [{label, edit}] }
  function check(src, lang, opts) {
    const typingAt = opts && opts.typingAt != null ? opts.typingAt : -1;
    const ignore = (opts && opts.ignore) || new Set();
    const { code } = scan(src, lang);
    const sym = symbols(code, lang, src);
    const known = knownCache[lang] || (knownCache[lang] = knownNames(lang));
    const pool = new Set([...known, ...sym.names.keys()]);
    const issues = [];
    const importedJava = lang === 'java' ? new Set([...code.matchAll(/^\s*import\s+(?:static\s+)?([\w.]+(?:\.\*)?)\s*;/gm)].map((m) => m[1])) : null;
    const reported = new Set();
    const re = /[A-Za-z_$][\w$]*/g;
    let m;
    while ((m = re.exec(code))) {
      const word = m[0];
      const from = m.index;
      const to = from + word.length;
      if (typingAt > from && typingAt <= to) continue;
      if (ignore.has(word) || /\d/.test(code[from - 1] || '') || code[from - 1] === '@') continue;
      const afterDot = /\.\s*$/.test(code.slice(Math.max(0, from - 40), from));
      const onImport = /^\s*(import|from|package)\b/.test(code.slice(lineStartOf(code, from), from + word.length));

      if (lang === 'java' && !afterDot && !onImport && JAVA_IMPORT_OF[word] && !sym.names.has(word)) {
        const pack = JAVA_IMPORT_OF[word];
        if (!importedJava.has(pack + '.' + word) && !importedJava.has(pack + '.*') && !reported.has(word)) {
          reported.add(word);
          issues.push({ from, to, word, type: 'import', message: word + ' is not imported', fixes: [{ label: 'import ' + pack + '.' + word + ';', edit: importEdit(src, 'import ' + pack + '.' + word, 'java') }] });
        }
        continue;
      }
      if (lang === 'python' && !afterDot && !onImport && PY_MODULES[word] && !sym.names.has(word) && code[to] === '.') {
        if (!reported.has(word)) {
          reported.add(word);
          issues.push({ from, to, word, type: 'import', message: word + ' is not imported', fixes: [{ label: 'import ' + word, edit: importEdit(src, 'import ' + word, 'python') }] });
        }
        continue;
      }

      if (lang === 'python' && !afterDot && /^(length|lenght|legnth|lengh)$/.test(word) && code[to] === '(' && !sym.names.has(word)) {
        issues.push({ from, to, word, type: 'typo', message: 'Python uses len()', fixes: [{ label: 'len', edit: { from, to, text: 'len' } }] });
        continue;
      }

      if (word.length < 3 || known.has(word) || COMMON_NAMES.has(word)) continue;
      const info = sym.names.get(word);
      // Names the file declares are the author's choice.
      if (info) continue;
      // Python creates names by assigning, keyword arguments included.
      if (lang === 'python' && /^\s*=(?!=)/.test(code.slice(to))) continue;
      if (lang === 'javascript' && /^\s*:/.test(code.slice(to))) continue;

      let candidates = pool;
      let max = word.length >= 6 ? 2 : 1;
      if (afterDot) {
        const dotAt = code.lastIndexOf('.', from - 1);
        const info2 = typeOf(src.slice(receiverBefore(code, dotAt), dotAt), lang, sym);
        const owner = info2 && info2.type;
        const list = owner && (membersOf(lang, owner) || sym.classes.get(owner.replace(/^static:/, '')));
        if (list) {
          if (list.some((x) => x.name === word)) continue;
          candidates = new Set(list.map((x) => x.name));
        } else {
          const all = new Set(sym.names.keys());
          Object.keys(MEMBERS[lang]).forEach((t) => membersOf(lang, t).forEach((x) => all.add(x.name)));
          candidates = all;
          if (word.length < 5) continue;
          max = 1;
        }
      }
      let found = suggestFor(word, candidates, max);
      if (TYPO_FIXES[word]) found = [{ cand: TYPO_FIXES[word], d: 1 }];
      else if (word.length === 3) found = found.filter((f) => f.d === 0);
      if (!found.length) continue;
      // Capitalised differently only: `string` -> `String`, `system` -> `System`.
      issues.push({
        from, to, word, type: 'typo',
        message: '"' + word + '" looks misspelled',
        fixes: found.map((f) => ({ label: f.cand, edit: { from, to, text: f.cand } }))
      });
    }
    return issues.slice(0, 50);
  }

  /* ---------- Words inside strings and comments ---------- */

  const TECH_WORDS = new Set(words('args argv arg println printf stdin stdout stderr boolean int str dict tuple enum init async await const param params func config auth login logout signup username email url uri api json xml html css js ts py java jar javac jdk jvm sql db repo git http https ok okay etc vs eg ie dev devs app apps util utils lib libs impl env var vars num nums arr idx len sum fib gcd lcm dfs bfs dp todo fixme fizz buzz fizzbuzz hashmap arraylist namespace runtime timestamp filename dropdown checkbox hostname localhost regex charset iterator iterable substring subarray palindrome anagram memoization memoize recursion prashant tiwary'));

  // Plain English words worth checking: not code, links, paths, ALLCAPS or camelCase.
  function textWords(src, lang, opts) {
    const typingAt = opts && opts.typingAt != null ? opts.typingAt : -1;
    const ignore = (opts && opts.ignore) || new Set();
    const { code, spans } = scan(src, lang);
    const inCode = new Set((code.match(/[A-Za-z_$][\w$]*/g) || []).map((w) => w.toLowerCase()));
    const known = knownCache[lang] || (knownCache[lang] = knownNames(lang));
    const out = [];
    spans.forEach((span) => {
      const text = src.slice(span.from, span.to).replace(/\\[nrt"'\\]|%[-+0-9.]*[a-zA-Z]|https?:\/\/\S+|\S+@\S+|\{[^}\n]*\}|\$\{[^}\n]*\}|[\w.]*[\/\\][\w.\/\\]*/g, (m) => ' '.repeat(m.length));
      const re = /[A-Za-z]+(?:'[a-z]+)?/g;
      let m;
      while ((m = re.exec(text))) {
        const word = m[0];
        const from = span.from + m.index;
        const to = from + word.length;
        if (word.length < 3 || /[A-Z].*[A-Z]|[a-z][A-Z]/.test(word)) continue;
        if (/[\d_]/.test(text[m.index - 1] || '') || /[\d_]/.test(text[m.index + word.length] || '')) continue;
        if (typingAt > from && typingAt <= to) continue;
        const low = word.toLowerCase();
        if (ignore.has(word) || ignore.has(low) || inCode.has(low) || TECH_WORDS.has(low) || known.has(word) || known.has(low)) continue;
        out.push({ from, to, word });
      }
    });
    return out.slice(0, 400);
  }

  const api = { complete, abbreviation, expand, check, textWords, scan, distance };
  root.CodeIntel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
