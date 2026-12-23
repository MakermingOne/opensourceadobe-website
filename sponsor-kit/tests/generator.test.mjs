import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('site generation keeps existing files, store, keys and tracking isolated', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'partner-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const file of ['site.mjs', 'sites', 'src/config.mjs', 'wrangler.jsonc'])
    cpSync(new URL('../' + file, import.meta.url), join(cwd, file), { recursive: true });
  const invoke = (...args) =>
    execFileSync(process.execPath, ['site.mjs', ...args], {
      cwd,
      stdio: 'pipe',
      env: { TEST_DB_ID: crypto.randomUUID() },
    });
  const fields = ['new', 'third', 'https://third.example.org', 'Third Site', 'team@third.example.org'];
  invoke(...fields);
  assert.throws(() => invoke(...fields));
  invoke('check', 'third');
  invoke('prepare', 'third');
  const cfg = JSON.parse(readFileSync(join(cwd, 'wrangler.generated.json')));
  assert.equal(cfg.vars.MODE, 'test');
  assert.equal(cfg.vars.PAYMENTS, 'paused');
  assert.equal(cfg.vars.SITE.name, 'Third Site');
  assert.equal(cfg.vars.GA_ID, undefined);
  assert.equal(cfg.vars.WAFFO_STORE, undefined);
  assert.throws(() => invoke('prepare', 'third'));
});
