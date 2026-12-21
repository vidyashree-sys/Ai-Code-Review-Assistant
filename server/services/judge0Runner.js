const LANGUAGE_IDS = Object.freeze({
  javascript: 63,
  typescript: 74,
  python: 71,
  java: 62,
  cpp: 54,
  csharp: 51,
  go: 60,
  rust: 73,
  php: 68,
  ruby: 72,
});

const { getQuickJS } = require('quickjs-emscripten');

async function runJavaScriptInQuickJS(source) {
  const QuickJS = await getQuickJS();
  const runtime = QuickJS.newRuntime();
  runtime.setMemoryLimit(128 * 1024 * 1024);
  let runtimeDeadline = Date.now() + 15000;
  runtime.setInterruptHandler(() => Date.now() > runtimeDeadline);

  const context = runtime.newContext();
  const lines = [];

  const log = context.newFunction('log', (handle) => {
    if (handle) {
      const text = context.getString(handle);
      lines.push(text);
    }
  });
  const consoleObject = context.newObject();
  context.setProp(consoleObject, 'log', log);
  context.setProp(context.global, 'console', consoleObject);
  log.dispose();
  consoleObject.dispose();

  const result = context.evalCode(source, 'solution.js');
  if (result.error) {
    const errorHandle = result.error;
    const details = context.dump(errorHandle);
    errorHandle.dispose();
    if (details?.name === 'Interrupted' || details?.message === 'interrupted') {
      throw new Error('Time Limit Exceeded');
    }
    throw new Error(typeof details === 'string' ? details : details?.message || 'JavaScript runtime error');
  }
  result.value.dispose();
  context.dispose();
  runtime.dispose();
  return { stdout: lines.join('\n'), stderr: '' };
}

async function runHostedFallback(language, source) {
  const compiler = language === 'java'
    ? 'openjdk-jdk-21+35'
    : language === 'python'
      ? 'cpython-3.11.18'
      : null;
  if (!compiler) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const compileSource = language === 'java'
      ? source.replace(/public\s+class\s+Main\b/, 'class Main')
      : source;
    const response = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ compiler, code: compileSource }),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.compiler_message || result.message || `Hosted compiler returned HTTP ${response.status}`);
    }
    if (result.status !== '0') {
      throw new Error(
        result.compiler_error?.trim()
          || result.compiler_message?.trim()
          || result.program_error?.trim()
          || result.program_message?.trim()
          || 'Hosted compiler returned a runtime error.',
      );
    }
    return result.program_output || '';
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Hosted Java/Python compiler timed out.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

const snakeCase = (name) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
const pascalCase = (name) => `${name[0].toUpperCase()}${name.slice(1)}`;

function languageMethodName(functionName, language) {
  if (['python', 'rust', 'ruby'].includes(language)) return snakeCase(functionName);
  if (language === 'csharp') return pascalCase(functionName);
  return functionName;
}

function languageParameterName(name, language) {
  return ['python', 'rust', 'ruby'].includes(language) ? snakeCase(name) : name;
}

function quoted(value) {
  return JSON.stringify(value);
}

function literal(value, type, language) {
  if (type === 'listNode') {
    const values = value;
    switch (language) {
      case 'javascript': return `buildList(${JSON.stringify(values)})`;
      case 'python': return `build_list(${JSON.stringify(values)})`;
      case 'java': return `buildList(new int[]{${values.join(',')}})`;
      case 'cpp': return `buildList(vector<int>{${values.join(',')}})`;
      case 'csharp': return `Program.BuildList(new int[]{${values.join(',')}})`;
      case 'go': return `buildList([]int{${values.join(',')}})`;
      case 'rust': return `build_list(vec![${values.join(',')}])`;
      case 'php': return `buildList(${phpLiteral(values)})`;
      case 'ruby': return `build_list(${JSON.stringify(values)})`;
      default: throw new Error(`Linked lists are not supported for ${language}`);
    }
  }

  if (type === 'intArray') {
    switch (language) {
      case 'java': return `new int[]{${value.join(',')}}`;
      case 'cpp': return `vector<int>{${value.join(',')}}`;
      case 'csharp': return `new int[]{${value.join(',')}}`;
      case 'go': return `[]int{${value.join(',')}}`;
      case 'rust': return `vec![${value.join(',')}]`;
      case 'php': return phpLiteral(value);
      case 'ruby': return JSON.stringify(value);
      default: return JSON.stringify(value);
    }
  }

  if (type === 'stringArray') {
    switch (language) {
      case 'java': return `new String[]{${value.map(quoted).join(',')}}`;
      case 'cpp': return `vector<string>{${value.map(quoted).join(',')}}`;
      case 'csharp': return `new string[]{${value.map(quoted).join(',')}}`;
      case 'go': return `[]string{${value.map(quoted).join(',')}}`;
      case 'rust': return `vec![${value.map((item) => `${quoted(item)}.to_string()`).join(',')}]`;
      case 'php': return phpLiteral(value);
      case 'ruby': return JSON.stringify(value);
      default: return JSON.stringify(value);
    }
  }

  if (type === 'string') {
    if (language === 'php') return phpLiteral(value);
    if (language === 'ruby') return JSON.stringify(value);
    if (language === 'rust') return `${quoted(value)}.to_string()`;
    return quoted(value);
  }
  if (type === 'bool') return language === 'php' ? (value ? 'true' : 'false') : String(value);
  return String(value);
}

function phpLiteral(value) {
  if (Array.isArray(value)) return `array(${value.map(phpLiteral).join(',')})`;
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
}

function functionSignature(challenge, language) {
  const method = languageMethodName(challenge.functionName, language);
  const params = challenge.params.map((param) => languageParameterName(param.name, language));
  const types = {
    java: { int: 'int', bool: 'boolean', string: 'String', intArray: 'int[]', stringArray: 'String[]', listNode: 'ListNode' },
    cpp: { int: 'int', bool: 'bool', string: 'string', intArray: 'vector<int>', stringArray: 'vector<string>', listNode: 'ListNode*' },
    csharp: { int: 'int', bool: 'bool', string: 'string', intArray: 'int[]', stringArray: 'string[]', listNode: 'ListNode' },
    go: { int: 'int', bool: 'bool', string: 'string', intArray: '[]int', stringArray: '[]string', listNode: '*ListNode' },
    rust: { int: 'i32', bool: 'bool', string: 'String', intArray: 'Vec<i32>', stringArray: 'Vec<String>', listNode: 'Option<Box<ListNode>>' },
  };
  const returns = types[language]?.[challenge.returnType];

  if (language === 'javascript') return `function ${method}(${params.join(', ')}) {`;
  if (language === 'typescript') {
    const tsTypes = { int: 'number', bool: 'boolean', string: 'string', intArray: 'number[]', stringArray: 'string[]', listNode: 'ListNode | null' };
    const args = challenge.params.map((param, index) => `${params[index]}: ${tsTypes[param.type]}`);
    return `function ${method}(${args.join(', ')}): ${tsTypes[challenge.returnType]} {`;
  }
  if (language === 'python') return `def ${method}(${params.join(', ')}):`;
  if (language === 'java') {
    return `public ${returns} ${method}(${challenge.params.map((param, index) => `${types.java[param.type]} ${params[index]}`).join(', ')}) {`;
  }
  if (language === 'cpp') {
    return `${returns} ${method}(${challenge.params.map((param, index) => `${types.cpp[param.type]} ${params[index]}`).join(', ')}) {`;
  }
  if (language === 'csharp') {
    return `public ${returns} ${method}(${challenge.params.map((param, index) => `${types.csharp[param.type]} ${params[index]}`).join(', ')}) {`;
  }
  if (language === 'go') {
    return `func ${method}(${challenge.params.map((param, index) => `${params[index]} ${types.go[param.type]}`).join(', ')}) ${returns} {`;
  }
  if (language === 'rust') {
    const args = challenge.params.map((param, index) => `${params[index]}: ${types.rust[param.type]}`);
    return `fn ${method}(${args.join(', ')}) -> ${returns} {`;
  }
  if (language === 'php') return `function ${method}(${params.map((name) => `$${name}`).join(', ')}) {`;
  if (language === 'ruby') return `def ${method}(${params.join(', ')})`;
  throw new Error(`Unsupported programming language: ${language}`);
}

function starterFor(challenge, language) {
  const signature = functionSignature(challenge, language);
  const comment = language === 'python' || language === 'ruby'
    ? `    # Write your solution here.\n    pass`
    : language === 'php'
      ? '    // Write your solution here.'
      : language === 'go' || language === 'rust'
        ? '    // Write your solution here.'
        : '    // Write your solution here.';

  if (language === 'python' || language === 'ruby') return `${signature}\n${comment}`;
  if (language === 'php') return `${signature} {\n${comment}\n}`;
  return `${signature}\n${comment}\n}`;
}

function listNodeSupport(language) {
  switch (language) {
    case 'javascript':
      return `class ListNode { constructor(val, next = null) { this.val = val; this.next = next; } }
function buildList(values) { let head = null; let tail = null; for (const val of values) { const node = new ListNode(val); if (tail) tail.next = node; else head = node; tail = node; } return head; }
function listValues(head) { const values = []; const seen = new Set(); while (head && values.length <= 10000) { if (seen.has(head)) throw new Error("Linked list contains a cycle"); seen.add(head); values.push(head.val); head = head.next; } return values; }`;
    case 'typescript':
      return `class ListNode { val: number; next: ListNode | null; constructor(val: number, next: ListNode | null = null) { this.val = val; this.next = next; } }
function buildList(values: number[]): ListNode | null { let head: ListNode | null = null; let tail: ListNode | null = null; for (const val of values) { const node = new ListNode(val); if (tail) tail.next = node; else head = node; tail = node; } return head; }
function listValues(head: ListNode | null): number[] { const values: number[] = []; const seen = new Set<ListNode>(); while (head && values.length <= 10000) { if (seen.has(head)) throw new Error("Linked list contains a cycle"); seen.add(head); values.push(head.val); head = head.next; } return values; }`;
    case 'python':
      return `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
def build_list(values):
    head = None
    for val in reversed(values):
        head = ListNode(val, head)
    return head
def list_values(head):
    values = []
    seen = set()
    while head and len(values) <= 10000:
        if id(head) in seen: raise ValueError("Linked list contains a cycle")
        seen.add(id(head))
        values.append(head.val)
        head = head.next
    return values`;
    case 'java':
      return `static class ListNode { int val; ListNode next; ListNode(int val) { this.val = val; } }`;
    case 'cpp':
      return `struct ListNode { int val; ListNode* next; ListNode(int value) : val(value), next(nullptr) {} };`;
    case 'csharp':
      return `public class ListNode { public int val; public ListNode next; public ListNode(int value) { val = value; } }`;
    case 'go':
      return `type ListNode struct { Val int; Next *ListNode }
func buildList(values []int) *ListNode { dummy := &ListNode{}; tail := dummy; for _, value := range values { tail.Next = &ListNode{Val: value}; tail = tail.Next }; return dummy.Next }
func listValues(head *ListNode) []int { values := []int{}; seen := map[*ListNode]bool{}; for head != nil && len(values) <= 10000 { if seen[head] { panic("linked list contains a cycle") }; seen[head] = true; values = append(values, head.Val); head = head.Next }; return values }`;
    case 'rust':
      return `#[derive(Debug, PartialEq, Eq)]
struct ListNode { val: i32, next: Option<Box<ListNode>> }
fn build_list(values: Vec<i32>) -> Option<Box<ListNode>> { values.into_iter().rev().fold(None, |next, val| Some(Box::new(ListNode { val, next }))) }
fn list_values(mut head: &Option<Box<ListNode>>) -> Vec<i32> { let mut values = Vec::new(); while let Some(node) = head { values.push(node.val); head = &node.next; } values }`;
    case 'php':
      return `class ListNode { public $val; public $next; function __construct($val, $next = null) { $this->val = $val; $this->next = $next; } }
function buildList($values) { $head = null; foreach (array_reverse($values) as $value) $head = new ListNode($value, $head); return $head; }
function listValues($head) { $values = []; $seen = new SplObjectStorage(); while ($head !== null && count($values) <= 10000) { if ($seen->contains($head)) throw new Exception('Linked list contains a cycle'); $seen->attach($head); $values[] = $head->val; $head = $head->next; } return $values; }`;
    case 'ruby':
      return `class ListNode
  attr_accessor :val, :next
  def initialize(val, next_node = nil); @val = val; @next = next_node; end
end
def build_list(values); values.reverse.reduce(nil) { |next_node, value| ListNode.new(value, next_node) }; end
def list_values(head); values = []; seen = {}; while head && values.length <= 10000; raise 'Linked list contains a cycle' if seen[head.object_id]; seen[head.object_id] = true; values << head.val; head = head.next; end; values; end`;
    default: return '';
  }
}

function generateJavaScript(challenge, tests, code, language = 'javascript') {
  const method = languageMethodName(challenge.functionName, language);
  const support = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode'
    ? `${listNodeSupport(language)}\n`
    : '';
  const testDeclaration = language === 'typescript'
    ? `const __cases: any[] = ${JSON.stringify(tests)};`
    : `const __cases = ${JSON.stringify(tests)};`;
  const call = language === 'typescript'
    ? `(${method} as (...args: any[]) => any)(...args)`
    : `${method}(...args)`;
  return `${support}${code}
${testDeclaration}
const __normalize = value => ${challenge.returnType === 'listNode' ? 'listValues(value)' : 'value'};
for (let i = 0; i < __cases.length; i++) {
  const test = __cases[i];
  const args = test.input.slice();
  ${challenge.params.map((param, index) => param.type === 'listNode' ? `args[${index}] = buildList(args[${index}]);` : '').filter(Boolean).join('\n  ')}
  const actual = __normalize(${call});
  const passed = JSON.stringify(actual) === JSON.stringify(test.expected);
  console.log("CASE|" + i + "|" + (passed ? "PASS" : "FAIL") + "|" + JSON.stringify(actual));
}`;
}

function generatePython(challenge, tests, code) {
  const method = languageMethodName(challenge.functionName, 'python');
  const support = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode'
    ? `${listNodeSupport('python')}\n`
    : '';
  return `import json
${support}${code}
__cases = json.loads(${quoted(JSON.stringify(tests))})
for i, test in enumerate(__cases):
    args = test["input"][:]
    ${challenge.params.map((param, index) => param.type === 'listNode' ? `args[${index}] = build_list(args[${index}])` : '').filter(Boolean).join('\n    ')}
    actual = ${challenge.returnType === 'listNode' ? 'list_values(' : ''}${method}(*args)${challenge.returnType === 'listNode' ? ')' : ''}
    passed = actual == test["expected"]
    print("CASE|{}|{}|{}".format(i, "PASS" if passed else "FAIL", json.dumps(actual, separators=(",", ":"))))`;
}

function javaString(value) {
  return quoted(value).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function javaExpression(value, type) {
  if (type === 'listNode') return `buildList(new int[]{${value.join(',')}})`;
  if (type === 'intArray') return `new int[]{${value.join(',')}}`;
  if (type === 'stringArray') return `new String[]{${value.map(javaString).join(',')}}`;
  if (type === 'string') return javaString(value);
  return String(value);
}

function javaListNodeClass() {
  return 'static class ListNode { int val; ListNode next; ListNode(int val) { this.val = val; } }';
}

function javaBuildListHelper() {
  return 'static ListNode buildList(int[] values) { ListNode head = null, tail = null; for (int value : values) { ListNode node = new ListNode(value); if (tail == null) head = node; else tail.next = node; tail = node; } return head; }';
}

function javaListValuesHelper() {
  return 'static int[] listValues(ListNode head) { java.util.ArrayList<Integer> values = new java.util.ArrayList<>(); java.util.HashSet<ListNode> seen = new java.util.HashSet<>(); while (head != null && values.size() <= 10000) { if (!seen.add(head)) throw new RuntimeException("Linked list contains a cycle"); values.add(head.val); head = head.next; } return values.stream().mapToInt(Integer::intValue).toArray(); }';
}

function javaListHelpers() {
  return `${javaBuildListHelper()}\n${javaListValuesHelper()}`;
}

function javaNormalize(returnType, expression) {
  if (returnType === 'listNode') return `Arrays.toString(listValues((Solution.ListNode)${expression})).replace(" ", "")`;
  if (returnType === 'intArray') return `Arrays.toString((int[])${expression}).replace(" ", "")`;
  if (returnType === 'stringArray') return `Arrays.toString((String[])${expression})`;
  return `String.valueOf(${expression})`;
}

function generateJava(challenge, tests, code) {
  const method = languageMethodName(challenge.functionName, 'java');
  const hasList = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode';
  const source = code.replace(/^\s*package\s+[\w.]+\s*;\s*/m, '').trim();
  const solutionClassPattern = /(?:(?:public|final|abstract)\s+)*class\s+Solution\b/;
  const hasSolutionClass = solutionClassPattern.test(source);
  let solutionClass;
  if (hasSolutionClass) {
    solutionClass = source.replace(solutionClassPattern, 'class Solution');
    if (hasList) {
      const helpers = [];
      if (!/\bclass\s+ListNode\b/.test(solutionClass)) helpers.push(javaListNodeClass());
      if (!/\bbuildList\s*\(/.test(solutionClass)) helpers.push(javaBuildListHelper());
      if (!/\blistValues\s*\(/.test(solutionClass)) helpers.push(javaListValuesHelper());
      if (helpers.length) {
        solutionClass = solutionClass.replace(/class\s+Solution\b[^{]*\{/, (opening) => `${opening}\n${helpers.join('\n')}`);
      }
    }
  } else {
    solutionClass = `class Solution {
  ${hasList ? `${javaListNodeClass()}\n  ${javaListHelpers()}\n` : ''}
  ${source}
}`;
  }
  const methods = tests.map((test, index) => {
    const args = test.input.map((value, position) => javaExpression(value, challenge.params[position].type, 'java')).join(', ');
    const expected = javaExpression(test.expected, challenge.returnType, 'java');
    const normalActual = javaNormalize(challenge.returnType, 'actual');
    const equals = challenge.returnType === 'intArray'
      ? 'Arrays.equals((int[])actual, (int[])expected)'
      : challenge.returnType === 'stringArray'
        ? 'Arrays.equals((String[])actual, (String[])expected)'
        : challenge.returnType === 'listNode'
          ? 'Arrays.equals(listValues((Solution.ListNode)actual), listValues((Solution.ListNode)expected))'
          : 'Objects.equals(actual, expected)';
    return `Object actual${index} = solution.${method}(${args});
Object expected${index} = ${expected};
System.out.println("CASE|${index}|" + (${equals.replaceAll('actual', `actual${index}`).replaceAll('expected', `expected${index}`)} ? "PASS" : "FAIL") + "|" + ${normalActual.replace('actual', `actual${index}`)});`;
  }).join('\n');
  return `import java.util.*;
${solutionClass}
public class Main {
  ${hasList ? `static Solution.ListNode buildList(int[] values) { return Solution.buildList(values); }
  static int[] listValues(Solution.ListNode head) { return Solution.listValues(head); }` : ''}
  public static void main(String[] args) {
    Solution solution = new Solution();
    ${methods}
  }
}`;
}

function cppExpression(value, type) {
  if (type === 'listNode') return `buildList(vector<int>{${value.join(',')}})`;
  if (type === 'intArray') return `vector<int>{${value.join(',')}}`;
  if (type === 'stringArray') return `vector<string>{${value.map(quoted).join(',')}}`;
  if (type === 'string') return quoted(value);
  return String(value);
}

function generateCpp(challenge, tests, code) {
  const method = languageMethodName(challenge.functionName, 'cpp');
  const hasList = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode';
  const support = hasList
    ? `struct ListNode { int val; ListNode* next; ListNode(int value) : val(value), next(nullptr) {} };
ListNode* buildList(vector<int> values) { ListNode* head = nullptr; ListNode* tail = nullptr; for (int value : values) { auto* node = new ListNode(value); if (!tail) head = node; else tail->next = node; tail = node; } return head; }
vector<int> listValues(ListNode* head) { vector<int> values; unordered_set<ListNode*> seen; while (head && values.size() <= 10000) { if (!seen.insert(head).second) throw runtime_error("Linked list contains a cycle"); values.push_back(head->val); head = head->next; } return values; }`
    : '';
  const formattedOutput = tests.map((test, index) => {
    const args = test.input.map((value, position) => cppExpression(value, challenge.params[position].type)).join(', ');
    const expected = cppExpression(test.expected, challenge.returnType);
    const actual = challenge.returnType === 'listNode' ? `listValues(actual${index})` : `actual${index}`;
    const expectedValue = challenge.returnType === 'listNode' ? `listValues(${expected})` : expected;
    return `auto actual${index} = ${method}(${args});
auto expected${index} = ${expectedValue};
cout << "CASE|${index}|" << (${actual} == expected${index} ? "PASS" : "FAIL") << "|" << displayValue(${actual}) << "\\n";`;
  }).join('\n');

  return `#include <bits/stdc++.h>
using namespace std;
string displayValue(const vector<int>& values) { ostringstream out; out << "["; for (size_t i = 0; i < values.size(); ++i) { if (i) out << ","; out << values[i]; } out << "]"; return out.str(); }
string displayValue(const vector<string>& values) { ostringstream out; out << "["; for (size_t i = 0; i < values.size(); ++i) { if (i) out << ","; out << values[i]; } out << "]"; return out.str(); }
string displayValue(bool value) { return value ? "true" : "false"; }
string displayValue(int value) { return to_string(value); }
string displayValue(const string& value) { return value; }
${support}
${code}
int main() {
  ${formattedOutput}
}`;
}

function goExpression(value, type) {
  if (type === 'listNode') return `buildList([]int{${value.join(',')}})`;
  if (type === 'intArray') return `[]int{${value.join(',')}}`;
  if (type === 'stringArray') return `[]string{${value.map(quoted).join(',')}}`;
  if (type === 'string') return quoted(value);
  return String(value);
}

function generateGo(challenge, tests, code) {
  const method = languageMethodName(challenge.functionName, 'go');
  const hasList = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode';
  const support = hasList ? listNodeSupport('go') : '';
  const lines = tests.map((test, index) => {
    const args = test.input.map((value, position) => goExpression(value, challenge.params[position].type)).join(', ');
    const expectedType = challenge.returnType === 'listNode' ? 'intArray' : challenge.returnType;
    const expected = goExpression(test.expected, expectedType);
    const normalized = challenge.returnType === 'listNode' ? `listValues(actual${index})` : `actual${index}`;
    const expectedNormalized = challenge.returnType === 'listNode' ? expected : `expected${index}`;
    return `actual${index} := ${method}(${args})
expected${index} := ${expected}
fmt.Printf("CASE|${index}|%t|%v\\n", reflect.DeepEqual(${normalized}, ${expectedNormalized}), ${normalized})`;
  }).join('\n');
  return `package main
import ("fmt"; "reflect")
${support}
${code}
func main() {
  ${lines}
}`;
}

function rustExpression(value, type) {
  if (type === 'listNode') return `build_list(vec![${value.join(',')}])`;
  if (type === 'intArray') return `vec![${value.join(',')}]`;
  if (type === 'stringArray') return `vec![${value.map((item) => `${quoted(item)}.to_string()`).join(',')}]`;
  if (type === 'string') return `${quoted(value)}.to_string()`;
  return String(value);
}

function generateRust(challenge, tests, code) {
  const method = languageMethodName(challenge.functionName, 'rust');
  const hasList = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode';
  const support = hasList ? listNodeSupport('rust') : '';
  const lines = tests.map((test, index) => {
    const args = test.input.map((value, position) => rustExpression(value, challenge.params[position].type)).join(', ');
    const expectedType = challenge.returnType === 'listNode' ? 'intArray' : challenge.returnType;
    const expected = rustExpression(test.expected, expectedType);
    const normalized = challenge.returnType === 'listNode' ? `list_values(&actual${index})` : `actual${index}`;
    return `let actual${index} = ${method}(${args});
let expected${index} = ${expected};
println!("CASE|${index}|{}|{:?}", if ${normalized} == expected${index} { "PASS" } else { "FAIL" }, ${normalized});`;
  }).join('\n');
  return `${support}
${code}
fn main() {
  ${lines}
}`;
}

function generateCsharp(challenge, tests, code) {
  const method = languageMethodName(challenge.functionName, 'csharp');
  const hasList = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode';
  const support = hasList
    ? `public class ListNode { public int val; public ListNode next; public ListNode(int value) { val = value; } }`
    : '';
  const setup = hasList
    ? `public static ListNode BuildList(int[] values) { ListNode head = null, tail = null; foreach (int value in values) { ListNode node = new ListNode(value); if (tail == null) head = node; else tail.next = node; tail = node; } return head; }
  public static int[] ListValues(ListNode head) { var values = new System.Collections.Generic.List<int>(); var seen = new System.Collections.Generic.HashSet<ListNode>(); while (head != null && values.Count <= 10000) { if (!seen.Add(head)) throw new System.Exception("Linked list contains a cycle"); values.Add(head.val); head = head.next; } return values.ToArray(); }`
    : '';
  const lines = tests.map((test, index) => {
    const args = test.input.map((value, position) => {
      const type = challenge.params[position].type;
      if (type === 'listNode') return `BuildList(new int[]{${value.join(',')}})`;
      return cppExpression(value, type).replace('vector<int>', 'new int[]').replace('vector<string>', 'new string[]').replace(/\{([^{}]*)\}/g, '{$1}');
    }).join(', ');
    const expectedType = challenge.returnType === 'listNode' ? 'intArray' : challenge.returnType;
    const expected = cppExpression(test.expected, expectedType).replace('vector<int>', 'new int[]').replace('vector<string>', 'new string[]');
    const compareActual = challenge.returnType === 'listNode' ? `ListValues(actual${index})` : `actual${index}`;
    const compareExpected = challenge.returnType === 'listNode' ? expected : `expected${index}`;
    const compare = ['intArray', 'stringArray', 'listNode'].includes(challenge.returnType)
      ? `System.Collections.StructuralComparisons.StructuralEqualityComparer.Equals(${compareActual}, ${compareExpected})`
      : `Equals(actual${index}, expected${index})`;
    const display = challenge.returnType === 'listNode'
      ? `string.Join(",", ListValues(actual${index}))`
      : challenge.returnType === 'intArray'
        ? `string.Join(",", actual${index})`
        : challenge.returnType === 'stringArray'
          ? `string.Join(",", actual${index})`
          : `actual${index}.ToString()`;
    return `var actual${index} = solution.${method}(${args});
var expected${index} = ${expected};
Console.WriteLine("CASE|${index}|" + (${compare} ? "PASS" : "FAIL") + "|" + ${display});`;
  }).join('\n');
  return `using System;
using System.Collections;
${support}
public class Solution { ${code} }
public class Program {
  ${setup}
  public static void Main() {
    var solution = new Solution();
    ${lines}
  }
}`;
}

function rubyExpression(value, type) {
  if (type === 'listNode') return `build_list(${JSON.stringify(value)})`;
  return JSON.stringify(value);
}

function generateRuby(challenge, tests, code) {
  const method = languageMethodName(challenge.functionName, 'ruby');
  const hasList = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode';
  const support = hasList ? `${listNodeSupport('ruby')}\n` : '';
  const lines = tests.map((test, index) => {
    const args = test.input.map((value, position) => rubyExpression(value, challenge.params[position].type)).join(', ');
    const expected = rubyExpression(test.expected, challenge.returnType === 'listNode' ? 'intArray' : challenge.returnType);
    const normalized = challenge.returnType === 'listNode' ? `list_values(actual)` : 'actual';
    return `args = [${args}]
${challenge.params.map((param, position) => param.type === 'listNode' ? `args[${position}] = build_list(${JSON.stringify(test.input[position])})` : '').filter(Boolean).join('\n')}
actual = ${method}(*args)
actual = list_values(actual) if ${challenge.returnType === 'listNode'}
expected = ${expected}
puts "CASE|${index}|#{actual == expected ? 'PASS' : 'FAIL'}|#{actual.inspect}"`;
  }).join('\n');
  return `${support}${code}
${lines}`;
}

function generatePhp(challenge, tests, code) {
  const method = languageMethodName(challenge.functionName, 'php');
  const hasList = challenge.params.some((param) => param.type === 'listNode') || challenge.returnType === 'listNode';
  const support = hasList ? `${listNodeSupport('php')}\n` : '';
  const lines = tests.map((test, index) => {
    const args = test.input.map((value, position) => {
      const type = challenge.params[position].type;
      return type === 'listNode' ? `buildList(${phpLiteral(value)})` : phpLiteral(value);
    }).join(', ');
    const expected = phpLiteral(test.expected);
    const normalized = challenge.returnType === 'listNode' ? 'listValues($actual)' : '$actual';
    const compare = challenge.returnType === 'listNode' ? `$normalized === ${expected}` : `$actual === ${expected}`;
    return `$actual = ${method}(${args});
$normalized = ${normalized};
echo "CASE|${index}|" . (${compare} ? "PASS" : "FAIL") . "|" . json_encode($normalized) . "\\n";`;
  }).join('\n');
  return `<?php
${support}${code}
${lines}`;
}

function sourceFor(language, challenge, tests, code) {
  const generators = {
    javascript: generateJavaScript,
    typescript: generateJavaScript,
    python: generatePython,
    java: generateJava,
    cpp: generateCpp,
    csharp: generateCsharp,
    go: generateGo,
    rust: generateRust,
    php: generatePhp,
    ruby: generateRuby,
  };
  const generator = generators[language];
  if (!generator) throw new Error(`Unsupported programming language: ${language}`);
  return generator(challenge, tests, code, language);
}

function decodeOutput(value) {
  return value ? Buffer.from(value, 'base64').toString('utf8') : '';
}

function parseCases(stdout, tests) {
  const results = new Map();
  for (const line of stdout.split(/\r?\n/)) {
    const match = line.match(/^CASE\|(\d+)\|(PASS|FAIL|true|false)(?:\|(.*))?$/i);
    if (!match) continue;
    const index = Number(match[1]);
    if (index >= tests.length) continue;
    const passed = ['PASS', 'TRUE'].includes(match[2].toUpperCase());
    results.set(index, {
      passed,
      expected: tests[index].expected,
      actual: match[3] ?? (passed ? tests[index].expected : 'Output differed'),
    });
  }
  return tests.map((test, index) => results.get(index) || {
    passed: false,
    expected: test.expected,
    actual: 'No test result was produced',
  });
}

async function runJudge0(challenge, language, code, tests) {
  const languageId = LANGUAGE_IDS[language];
  if (!languageId) throw new Error('This programming language is not supported by the code runner.');
  if (typeof code !== 'string' || !code.trim() || code.length > 30000) {
    throw new Error('Solution code must contain between 1 and 30,000 characters.');
  }

  const baseUrl = process.env.JUDGE0_URL || 'http://localhost:2358';
  if (!process.env.JUDGE0_TOKEN) {
    throw new Error('JUDGE0_TOKEN is missing from server/.env. Set it to the same value as JUDGE0_AUTHN_TOKEN in judge0/.env.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/submissions?base64_encoded=true&wait=true`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.JUDGE0_TOKEN ? { 'X-Auth-Token': process.env.JUDGE0_TOKEN } : {}),
      },
      signal: controller.signal,
      body: JSON.stringify({
        source_code: Buffer.from(sourceFor(language, challenge, tests, code), 'utf8').toString('base64'),
        language_id: languageId,
        cpu_time_limit: 5,
        wall_time_limit: 10,
        memory_limit: language === 'java' ? 1024000 : 128000,
        max_file_size: 1024,
      }),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || result.message || `Code runner returned HTTP ${response.status}`);
    }
    if (!result.status) throw new Error('Code runner returned an invalid response.');

    const stdout = decodeOutput(result.stdout);
    const stderr = decodeOutput(result.stderr);
    const compileOutput = decodeOutput(result.compile_output);
    if (result.status.id === 3) {
      return {
        results: parseCases(stdout, tests),
        runtime: result.time || null,
        memory: result.memory || null,
      };
    }

    if (result.status.id === 5 && (language === 'javascript' || language === 'typescript')) {
      try {
        const fallback = await runJavaScriptInQuickJS(sourceFor(language, challenge, tests, code));
        if (fallback.stderr) {
          return {
            error: 'Runtime Error',
            details: fallback.stderr.slice(0, 4000),
            statusId: result.status.id,
          };
        }
        return {
          results: parseCases(fallback.stdout, tests),
          runtime: null,
          memory: null,
        };
      } catch (error) {
        if (error.message === 'Time Limit Exceeded') {
          return {
            error: 'Time Limit Exceeded',
            details: 'Your JavaScript solution exceeded the 15-second execution limit.',
            statusId: 5,
          };
        }
        throw new Error(`JavaScript fallback execution failed: ${error.message}`);
      }
    }

    if (['java', 'python'].includes(language)) {
      try {
        const fallbackOutput = await runHostedFallback(
          language,
          sourceFor(language, challenge, tests, code),
        );
        if (fallbackOutput !== null) {
          return {
            results: parseCases(fallbackOutput, tests),
            runtime: null,
            memory: null,
          };
        }
      } catch (fallbackError) {
        return {
          error: 'Hosted Compiler Error',
          details: fallbackError.message,
          statusId: result.status.id,
        };
      }
    }

    const details = [compileOutput, stderr, stdout].filter(Boolean).join('\n').slice(0, 4000);
    return {
      error: result.status.description || 'Code could not be executed.',
      details,
      statusId: result.status.id,
    };
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('The code runner timed out. Please try again.');
    if (error.name === 'TypeError' && error.message === 'fetch failed') {
      if (language === 'javascript' || language === 'typescript') {
        try {
          const fallback = await runJavaScriptInQuickJS(sourceFor(language, challenge, tests, code));
          if (fallback.stderr) {
            return {
              error: 'Runtime Error',
              details: fallback.stderr.slice(0, 4000),
              statusId: 7,
            };
          }
          return {
            results: parseCases(fallback.stdout, tests),
            runtime: null,
            memory: null,
          };
        } catch (fallbackError) {
          if (fallbackError.message === 'Time Limit Exceeded') {
            return {
              error: 'Time Limit Exceeded',
              details: 'Your JavaScript solution exceeded the 15-second execution limit.',
              statusId: 5,
            };
          }
          throw new Error(`JavaScript execution failed: ${fallbackError.message}`);
        }
      }
      if (['java', 'python'].includes(language)) {
        try {
          const fallbackOutput = await runHostedFallback(
            language,
            sourceFor(language, challenge, tests, code),
          );
          return {
            results: parseCases(fallbackOutput, tests),
            runtime: null,
            memory: null,
          };
        } catch (fallbackError) {
          throw new Error(`Hosted ${language} compiler failed: ${fallbackError.message}`);
        }
      }
      throw new Error(`Judge0 is unreachable at ${baseUrl}. Start the Judge0 Docker services and verify JUDGE0_URL.`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  LANGUAGE_IDS,
  starterFor,
  sourceFor,
  runJudge0,
};
