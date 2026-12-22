import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const cli = new URL('../check-models.js', import.meta.url).href;
const sentinel = 'offline-test-do-not-log';

function run(mode) {
  const dir = mkdtempSync(join(tmpdir(), 'beecup-models-'));
  try {
    const program = `
      globalThis.fetch = async (url, options) => {
        const key = process.env.GEMINI_API_KEY;
        if (!key) process.exit(2);
        if (url !== 'https://generativelanguage.googleapis.com/v1beta/models' ||
            options?.headers?.['x-goog-api-key'] !== key || options?.redirect !== 'error') process.exit(3);
        if (process.env.MODE === 'network') throw Error(key);
        if (process.env.MODE === 'http') return { ok: false, json: async () => ({ error: key }) };
        const models = process.env.MODE === 'echo' ? [key] : [{ name: 'test' }];
        return { ok: true, json: async () => ({ models, extra: key }) };
      };
      await import(${JSON.stringify(cli)});
    `;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', program], {
      cwd: dir, encoding: 'utf8',
      env: { MODE: mode, VITE_GEMINI_API_KEY: sentinel, GEMINI_API_KEY: mode === 'missing' ? '' : sentinel },
    });
    assert.equal(result.status, mode === 'success' ? 0 : 1);
    assert.ok(!(result.stdout + result.stderr).includes(sentinel));
    const output = join(dir, 'models.json');
    assert.equal(existsSync(output), mode === 'success');
    if (mode === 'success') {
      assert.deepEqual(JSON.parse(readFileSync(output, 'utf8')), { models: [{ name: 'test' }] });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const mode of ['missing', 'success', 'network', 'http', 'echo']) {
  test('check-models without external requests: ' + mode, () => run(mode));
}
