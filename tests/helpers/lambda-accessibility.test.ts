import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runLambdaAccessibilityScan } from '../../src/utils/lambdaAccessibility.js';

test('runs the LambdaTest accessibility scan command', async () => {
  const scripts: string[] = [];
  await runLambdaAccessibilityScan(async script => {
    scripts.push(script);
  });

  assert.deepEqual(scripts, ['lambda-accessibility-scan']);
});
