// @ts-nocheck - plain JS test file, not TypeScript
const test = require('node:test');
const assert = require('node:assert/strict');

let buildPrompt;

test('load module', async () => {
  const mod = await import('../src/prompt-builder.js');
  buildPrompt = mod.buildPrompt;
  assert.ok(buildPrompt, 'buildPrompt should be exported');
});

test('builds a grounded prompt from detailed context', () => {
  const result = buildPrompt(
    'Create a bold, professional hero image for Launch Week. Use #1234AB and centered composition. Title: Build Together.',
  );

  assert.equal(result.success, true);
  assert.ok(result.suggestedPrompt.includes('Create a visual based'));
  assert.ok(result.suggestedPrompt.includes('#1234AB'));
  assert.ok(result.suggestedPrompt.includes('Build Together'));
  assert.deepEqual(result.missing, []);
});

test('reports missing requirements instead of inventing them', () => {
  const result = buildPrompt('Create a launch campaign visual.');

  assert.equal(result.success, true);
  assert.deepEqual(result.missing, [
    'mood',
    'brand colors',
    'composition',
    'required text',
  ]);
});

test('uses an explicit style override', () => {
  const result = buildPrompt('Create a campaign visual', 'flat-design');

  assert.equal(result.success, true);
  assert.ok(result.suggestedPrompt.includes('Style: flat-design'));
});
