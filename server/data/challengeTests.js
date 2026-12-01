module.exports = {
  'two-sum': [
    { input: [[2, 7, 11, 15], 9], expected: [0, 1] },
    { input: [[3, 2, 4], 6], expected: [1, 2] },
    { input: [[3, 3], 6], expected: [0, 1] },
  ],
  'max-subarray': [
    { input: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
    { input: [[1]], expected: 1 },
    { input: [[5, 4, -1, 7, 8]], expected: 23 },
  ],
  'contains-duplicate': [
    { input: [[1, 2, 3, 1]], expected: true },
    { input: [[1, 2, 3, 4]], expected: false },
    { input: [[1, 1, 1]], expected: true },
  ],
  'valid-palindrome': [
    { input: ['A man, a plan, a canal: Panama'], expected: true },
    { input: ['race a car'], expected: false },
    { input: [' '], expected: true },
  ],
  'valid-anagram': [
    { input: ['anagram', 'nagaram'], expected: true },
    { input: ['rat', 'car'], expected: false },
    { input: ['a', 'a'], expected: true },
  ],
  'valid-parentheses': [
    { input: ['()'], expected: true },
    { input: ['()[]{}'], expected: true },
    { input: ['([)]'], expected: false },
    { input: ['{[]}'], expected: true },
  ],
  'binary-search': [
    { input: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
    { input: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
    { input: [[5], 5], expected: 0 },
  ],
  'reverse-linked-list': [
    { input: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1] },
    { input: [[1, 2]], expected: [2, 1] },
    { input: [[]], expected: [] },
  ],
  'merge-sorted-arrays': [
    { input: [[1, 2, 4], [1, 3, 4]], expected: [1, 1, 2, 3, 4, 4] },
    { input: [[], [0]], expected: [0] },
    { input: [[-2, 4], [-1, 3]], expected: [-2, -1, 3, 4] },
  ],
  'product-except-self': [
    { input: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
    { input: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
    { input: [[2, 3]], expected: [3, 2] },
  ],
  'best-time-stock': [
    { input: [[7, 1, 5, 3, 6, 4]], expected: 5 },
    { input: [[7, 6, 4, 3, 1]], expected: 0 },
    { input: [[2, 4, 1]], expected: 2 },
  ],
  'running-sum': [
    { input: [[1, 2, 3, 4]], expected: [1, 3, 6, 10] },
    { input: [[1, 1, 1, 1, 1]], expected: [1, 2, 3, 4, 5] },
    { input: [[3, 1, 2, 10, 1]], expected: [3, 4, 6, 16, 17] },
  ],
  'pivot-index': [
    { input: [[1, 7, 3, 6, 5, 6]], expected: 3 },
    { input: [[1, 2, 3]], expected: -1 },
    { input: [[2, 1, -1]], expected: 0 },
  ],
  'search-insert-position': [
    { input: [[1, 3, 5, 6], 5], expected: 2 },
    { input: [[1, 3, 5, 6], 2], expected: 1 },
    { input: [[1, 3, 5, 6], 7], expected: 4 },
  ],
  'plus-one': [
    { input: [[1, 2, 3]], expected: [1, 2, 4] },
    { input: [[4, 3, 2, 1]], expected: [4, 3, 2, 2] },
    { input: [[9, 9]], expected: [1, 0, 0] },
  ],
  'maximum-product-subarray': [
    { input: [[2, 3, -2, 4]], expected: 6 },
    { input: [[-2, 0, -1]], expected: 0 },
    { input: [[-2, 3, -4]], expected: 24 },
  ],
  'majority-element': [
    { input: [[3, 2, 3]], expected: 3 },
    { input: [[2, 2, 1, 1, 1, 2, 2]], expected: 2 },
    { input: [[1]], expected: 1 },
  ],
  'single-number': [
    { input: [[2, 2, 1]], expected: 1 },
    { input: [[4, 1, 2, 1, 2]], expected: 4 },
    { input: [[1]], expected: 1 },
  ],
  'intersection-arrays': [
    { input: [[1, 2, 2, 1], [2, 2]], expected: [2] },
    { input: [[4, 9, 5], [9, 4, 9, 8, 4]], expected: [4, 9] },
    { input: [[], [1, 2]], expected: [] },
  ],
  'longest-common-prefix': [
    { input: [['flower', 'flow', 'flight']], expected: 'fl' },
    { input: [['dog', 'racecar', 'car']], expected: '' },
    { input: [['alone']], expected: 'alone' },
  ],
  'first-unique-character': [
    { input: ['leetcode'], expected: 0 },
    { input: ['loveleetcode'], expected: 2 },
    { input: ['aabb'], expected: -1 },
  ],
  'reverse-string': [
    { input: ['hello'], expected: 'olleh' },
    { input: ['Hannah'], expected: 'hannaH' },
    { input: [''], expected: '' },
  ],
  'is-subsequence': [
    { input: ['abc', 'ahbgdc'], expected: true },
    { input: ['axc', 'ahbgdc'], expected: false },
    { input: ['', 'abc'], expected: true },
  ],
  'longest-substring': [
    { input: ['abcabcbb'], expected: 3 },
    { input: ['bbbbb'], expected: 1 },
    { input: ['pwwkew'], expected: 3 },
  ],
  'ransom-note': [
    { input: ['a', 'b'], expected: false },
    { input: ['aa', 'aab'], expected: true },
    { input: ['aa', 'ab'], expected: false },
  ],
  'implement-strstr': [
    { input: ['sadbutsad', 'sad'], expected: 0 },
    { input: ['leetcode', 'leeto'], expected: -1 },
    { input: ['hello', 'll'], expected: 2 },
  ],
  'daily-temperatures': [
    { input: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
    { input: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
    { input: [[30, 60, 90]], expected: [1, 1, 0] },
  ],
  'baseball-game': [
    { input: [['5', '2', 'C', 'D', '+']], expected: 30 },
    { input: [['5', '-2', '4', 'C', 'D', '9', '+', '+']], expected: 27 },
    { input: [['1', 'C']], expected: 0 },
  ],
  'evaluate-rpn': [
    { input: [['2', '1', '+', '3', '*']], expected: 9 },
    { input: [['4', '13', '5', '/', '+']], expected: 6 },
    { input: [['10', '6', '9', '3', '+', '-11', '*', '/', '*', '17', '+', '5', '+']], expected: 22 },
  ],
  'next-greater-element': [
    { input: [[4, 1, 2], [1, 3, 4, 2]], expected: [-1, 3, -1] },
    { input: [[2, 4], [1, 2, 3, 4]], expected: [3, -1] },
    { input: [[1], [1]], expected: [-1] },
  ],
  'middle-linked-list': [
    { input: [[1, 2, 3, 4, 5]], expected: [3, 4, 5] },
    { input: [[1, 2, 3, 4, 5, 6]], expected: [4, 5, 6] },
    { input: [[1]], expected: [1] },
  ],
  'merge-two-lists': [
    { input: [[1, 2, 4], [1, 3, 4]], expected: [1, 1, 2, 3, 4, 4] },
    { input: [[], []], expected: [] },
    { input: [[], [0]], expected: [0] },
  ],
  'palindrome-linked-list': [
    { input: [[1, 2, 2, 1]], expected: true },
    { input: [[1, 2]], expected: false },
    { input: [[1]], expected: true },
  ],
  'sqrt-x': [
    { input: [8], expected: 2 },
    { input: [16], expected: 4 },
    { input: [0], expected: 0 },
  ],
  'find-peak-element': [
    { input: [[1, 2, 3, 1]], expected: 2 },
    { input: [[1, 2, 1]], expected: 1 },
    { input: [[1]], expected: 0 },
  ],
};
