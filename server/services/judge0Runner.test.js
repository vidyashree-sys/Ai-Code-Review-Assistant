const assert = require('node:assert/strict');
const test = require('node:test');
const challenges = require('../../shared/challenges.json');
const challengeTests = require('../data/challengeTests');
const { sourceFor } = require('./judge0Runner');

const challenge = challenges.find((item) => item.id === 'max-subarray');

test('Java test harness accepts a complete Solution class without adding another class', () => {
  const source = sourceFor(
    'java',
    challenge,
    challengeTests['max-subarray'],
    `public class Solution {
  public int maxSubArray(int[] nums) {
    int current = nums[0];
    int best = nums[0];
    for (int i = 1; i < nums.length; i++) {
      current = Math.max(nums[i], current + nums[i]);
      best = Math.max(best, current);
    }
    return best;
  }
}`,
  );

  assert.equal((source.match(/\bclass Solution\b/g) || []).length, 1);
  assert.doesNotMatch(source, /\bpublic\s+class\s+Solution\b/);
  assert.match(source, /solution\.maxSubArray\(/);
});

test('Java test harness still wraps a method-only solution', () => {
  const source = sourceFor(
    'java',
    challenge,
    challengeTests['max-subarray'],
    'public int maxSubArray(int[] nums) { return nums[0]; }',
  );

  assert.equal((source.match(/\bclass Solution\b/g) || []).length, 1);
  assert.match(source, /solution\.maxSubArray\(/);
});
