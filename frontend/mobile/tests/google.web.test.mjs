import assert from 'node:assert/strict';
import test from 'node:test';

async function browser(t) {
  const scripts = [];
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  globalThis.window = { setTimeout, clearTimeout };
  globalThis.document = {
    createElement: () => ({ remove: t.mock.fn() }),
    head: { appendChild: script => scripts.push(script) },
  };
  t.after(() => {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  });
  const module = await import(`../src/services/auth/google.web.ts?case=${encodeURIComponent(t.name)}`);
  return { scripts, module };
}

test('concurrent browser mounts share one Google script', async t => {
  const { scripts, module } = await browser(t);
  const first = module.loadGoogleIdentity();
  const second = module.loadGoogleIdentity();
  assert.equal(scripts.length, 1);
  assert.equal(first, second);
  const identity = {};
  window.google = { accounts: { id: identity } };
  scripts[0].onload();
  assert.equal(await first, identity);
});

test('a failed Google script can be retried', async t => {
  const { scripts, module } = await browser(t);
  const failed = module.loadGoogleIdentity();
  scripts[0].onerror();
  await assert.rejects(failed, /Could not load/);
  assert.equal(scripts[0].remove.mock.callCount(), 1);
  const retry = module.loadGoogleIdentity();
  assert.equal(scripts.length, 2);
  const identity = {};
  window.google = { accounts: { id: identity } };
  scripts[1].onload();
  assert.equal(await retry, identity);
});

test('signing out disables browser auto-selection', async t => {
  const { module } = await browser(t);
  const disable = t.mock.fn();
  window.google = { accounts: { id: { disableAutoSelect: disable } } };
  await module.clearGoogleSession();
  assert.equal(disable.mock.callCount(), 1);
});
