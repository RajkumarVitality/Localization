import { browser } from '@wdio/globals';

type ScriptExecutor = (script: string) => Promise<unknown>;

export async function runLambdaAccessibilityScan(
  executeScript: ScriptExecutor = script => browser.execute(script)
): Promise<void> {
  await executeScript('lambda-accessibility-scan');
}
