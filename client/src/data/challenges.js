import challengeCatalog from '../../../shared/challenges.json';

const snakeCase = (name) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
const pascalCase = (name) => `${name[0].toUpperCase()}${name.slice(1)}`;

function createStarter(challenge, language) {
  const methodName = ['python', 'rust', 'ruby'].includes(language)
    ? snakeCase(challenge.functionName)
    : language === 'csharp'
      ? pascalCase(challenge.functionName)
      : challenge.functionName;
  const params = challenge.params.map((param) => (
    ['python', 'rust', 'ruby'].includes(language) ? snakeCase(param.name) : param.name
  ));
  const types = {
    typescript: { int: 'number', bool: 'boolean', string: 'string', intArray: 'number[]', stringArray: 'string[]', listNode: 'ListNode | null' },
    java: { int: 'int', bool: 'boolean', string: 'String', intArray: 'int[]', stringArray: 'String[]', listNode: 'ListNode' },
    cpp: { int: 'int', bool: 'bool', string: 'string', intArray: 'vector<int>', stringArray: 'vector<string>', listNode: 'ListNode*' },
    csharp: { int: 'int', bool: 'bool', string: 'string', intArray: 'int[]', stringArray: 'string[]', listNode: 'ListNode' },
    go: { int: 'int', bool: 'bool', string: 'string', intArray: '[]int', stringArray: '[]string', listNode: '*ListNode' },
    rust: { int: 'i32', bool: 'bool', string: 'String', intArray: 'Vec<i32>', stringArray: 'Vec<String>', listNode: 'Option<Box<ListNode>>' },
  };
  const returns = types[language]?.[challenge.returnType];
  let signature;

  if (language === 'javascript') signature = `function ${methodName}(${params.join(', ')})`;
  else if (language === 'typescript') {
    const args = challenge.params.map((param, index) => `${params[index]}: ${types.typescript[param.type]}`);
    signature = `function ${methodName}(${args.join(', ')}): ${returns}`;
  } else if (language === 'python') signature = `def ${methodName}(${params.join(', ')}):`;
  else if (language === 'java') {
    const args = challenge.params.map((param, index) => `${types.java[param.type]} ${params[index]}`);
    signature = `public ${returns} ${methodName}(${args.join(', ')})`;
  } else if (language === 'cpp') {
    const args = challenge.params.map((param, index) => `${types.cpp[param.type]} ${params[index]}`);
    signature = `${returns} ${methodName}(${args.join(', ')})`;
  } else if (language === 'csharp') {
    const args = challenge.params.map((param, index) => `${types.csharp[param.type]} ${params[index]}`);
    signature = `public ${returns} ${methodName}(${args.join(', ')})`;
  } else if (language === 'go') {
    const args = challenge.params.map((param, index) => `${params[index]} ${types.go[param.type]}`);
    signature = `func ${methodName}(${args.join(', ')}) ${returns}`;
  } else if (language === 'rust') {
    const args = challenge.params.map((param, index) => `${params[index]}: ${types.rust[param.type]}`);
    signature = `fn ${methodName}(${args.join(', ')}) -> ${returns}`;
  } else if (language === 'php') signature = `function ${methodName}(${params.map((param) => `$${param}`).join(', ')})`;
  else if (language === 'ruby') signature = `def ${methodName}(${params.join(', ')})`;
  else return '';

  if (language === 'python') return `${signature}\n    # Write your solution here.\n    pass`;
  if (language === 'ruby') return `${signature}\n  # Write your solution here.\nend`;
  if (language === 'php') return `${signature} {\n    // Write your solution here.\n}`;
  if (language === 'javascript' || language === 'typescript') {
    return `${signature} {\n  // Write your solution here.\n}`;
  }
  return `${signature} {\n    // Write your solution here.\n}`;
}

export const supportedLanguages = [
  ['javascript', 'JavaScript'],
  ['typescript', 'TypeScript'],
  ['python', 'Python 3'],
  ['java', 'Java'],
  ['cpp', 'C++'],
  ['csharp', 'C#'],
  ['go', 'Go'],
  ['rust', 'Rust'],
  ['php', 'PHP'],
  ['ruby', 'Ruby'],
];

export const challenges = challengeCatalog.map((challenge) => ({
  ...challenge,
  starterCode: createStarter(challenge, 'javascript'),
}));

export const challengeTopics = [...new Set(challenges.map((challenge) => challenge.topic))];
export const getChallengeStarter = (challenge, language) => createStarter(challenge, language);
