import test from 'node:test';
import assert from 'node:assert/strict';
import { nextTypingIndex, typingMetrics, typingPracticeLevels } from '../web/features/typing-practice.mjs';

test('typing practice offers beginner, JavaScript word, and short code stages', () => {
  assert.deepEqual(Object.keys(typingPracticeLevels), ['basics', 'javascript', 'code']);
  assert.ok(Object.values(typingPracticeLevels).every(prompts => prompts.length >= 5));
  assert.match(typingPracticeLevels.javascript.join(' '), /function/);
  assert.match(typingPracticeLevels.code.join(' '), /reduce/);
});

test('typing metrics distinguish mistakes, completion, and measured speed', () => {
  assert.deepEqual(typingMetrics('const', ''), { correct: 0, accuracy: 100, charactersPerMinute: 0, complete: false });
  assert.deepEqual(typingMetrics('const', 'conzt', 6000), { correct: 4, accuracy: 80, charactersPerMinute: 50, complete: false });
  assert.equal(typingMetrics('const', 'c', 20).charactersPerMinute, 0);
  assert.equal(typingMetrics('const', 'const', 3000).complete, true);
  assert.equal(nextTypingIndex('basics', typingPracticeLevels.basics.length - 1), 0);
});
