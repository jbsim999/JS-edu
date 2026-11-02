import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createLearningServer } from '../web/serve.mjs';
import { normalizeRoute } from '../web/features/learning-data.mjs';
import { writeLastRoute, readLastRoute } from '../web/features/workspace-state.mjs';
import { analyzeRecoverySource } from '../web/features/recovery-analysis.mjs';

const readLesson = async id => JSON.parse(await readFile(new URL(`../curriculum/recovery/lessons/${id}.json`, import.meta.url)));
test('recovery serves only the declared authored lessons and pinned parser resources', async t => {
  const server = createLearningServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  for (const path of ['/features/recovery-catalog.mjs', '/features/recovery-analysis.mjs', '/features/recovery-view.mjs', '/features/recovery-progress.mjs', '/features/recovery-session.mjs', '/features/code-analysis.mjs', '/vendor/acorn/acorn.mjs', '/vendor/acorn/LICENSE', '/vendor/acorn/NOTICE.json', '/curriculum/recovery/catalog.json']) {
    const response = await fetch(origin + path); assert.equal(response.status, 200, path);
    assert.ok((await response.text()).length > 0, path);
  }
  const catalog = await (await fetch(origin + '/curriculum/recovery/catalog.json')).json();
  for (const lesson of catalog.lessons) assert.equal((await fetch(origin + '/' + lesson.file)).status, 200);
  for (const path of ['/curriculum/recovery/lessons/unknown.json', '/curriculum/recovery/../exercises.json', '/web/vendor/acorn/acorn.mjs', '/vendor/acorn/package.json']) {
    if (path.includes('../')) continue; // Fetch normalizes paths before sending; allowlist raw traversal is covered by server tests.
    assert.equal((await fetch(origin + path)).status, 404, path);
  }
});
test('recovery route fields survive normalization and last route storage without changing legacy identity', () => {
  const entries = [{id:'old-lesson',ready:true,track:'common',lesson:{supportedVersions:['ES2026']}}];
  const route = normalizeRoute(new URLSearchParams('lesson=old-lesson&path=recovery&recoveryLesson=recovery-values-and-const&recoveryVariant=guided-a&recoveryPhase=baseline'), entries, ['ES2026']);
  const values = new Map(); const storage = { getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value) };
  writeLastRoute(storage,'js-edu',route);
  const { term, ...persistedRoute } = route; assert.deepEqual(readLastRoute(storage,'js-edu'),persistedRoute);
  assert.equal(route.lesson,'old-lesson'); assert.equal(route.path,'recovery');
  assert.equal(normalizeRoute(new URLSearchParams('path=recovery&recoveryVariant=../private'),entries,['ES2026']).recoveryVariant,undefined);
});
test('authored const and let syntax goals reject mere output hardcoding but accept meaningful alternate expressions', async () => {
  const first = await readLesson('recovery-values-and-const');
  const item = first.variants.find(item=>item.id==='transfer-a');
  assert.equal(analyzeRecoverySource(item,'return 2500;').status,'structure-mismatch');
  assert.equal(analyzeRecoverySource(item,'constticket=2500;return 2500;').status,'structure-mismatch');
  assert.equal(analyzeRecoverySource(item,'const ticket = 2000 + 500; return ticket').status,'valid');
  assert.equal(analyzeRecoverySource(item,'const ticket =').status,'incomplete');
  const second = await readLesson('recovery-let-and-update');
  const update = second.variants.find(item=>item.id==='transfer-a');
  assert.equal(analyzeRecoverySource(update,'let total=7; return total;').status,'structure-mismatch');
  assert.equal(analyzeRecoverySource(update,'let total=4; total += 3; return total;').status,'valid');
});
