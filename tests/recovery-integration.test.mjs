import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createLearningServer } from '../web/serve.mjs';
import { normalizeRoute } from '../web/features/learning-data.mjs';
import { writeLastRoute, readLastRoute } from '../web/features/workspace-state.mjs';
import { analyzeRecoverySource } from '../web/features/recovery-analysis.mjs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { inventory, selectPackageSource } from '../scripts/desktop-integrity.mjs';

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

test('committed public guides and recovery assets survive the product source boundary', async () => {
  const catalog = JSON.parse(await readFile(new URL('../curriculum/recovery/catalog.json', import.meta.url)));
  const exercises = JSON.parse(await readFile(new URL('../curriculum/exercises.json', import.meta.url))).exercises;
  for (const exercise of exercises) {
    const guide = await readFile(new URL(`../curriculum/guides/${exercise.id}.mjs`, import.meta.url), 'utf8');
    assert.equal(guide, await readFile(new URL(`../${exercise.referenceFile}`, import.meta.url), 'utf8'), exercise.id);
  }
  const manifest = JSON.parse(await readFile(new URL('../web/vendor/acorn/NOTICE.json', import.meta.url)));
  const parser = await readFile(new URL('../web/vendor/acorn/acorn.mjs', import.meta.url));
  assert.equal(createHash('sha256').update(parser).digest('hex'), manifest.moduleSha256);
  for (const [folder, required] of [
    ['curriculum', ['recovery/catalog.json', ...catalog.lessons.map(item => item.file.slice('curriculum/'.length)), ...exercises.map(item => `guides/${item.id}.mjs`)]],
    ['web', ['vendor/acorn/acorn.mjs', 'vendor/acorn/NOTICE.json', 'vendor/acorn/LICENSE', 'features/recovery-view.mjs']],
  ]) {
    const entries = await inventory(fileURLToPath(new URL(`../${folder}/`, import.meta.url)));
    const paths = new Set(entries.filter(item => item.type === 'file').map(item => `${folder}/${item.path}`));
    const selected = selectPackageSource(entries, { folder, trackedPaths: paths, allowDirty: false, candidatePaths: new Set() });
    for (const relative of required) assert.ok(selected.some(item => item.path === relative && item.type === 'file'), `${folder}/${relative}`);
  }
});

test('reference-only tracks keep prediction results hidden until answering and cannot claim executable grades', async () => {
  const catalog = JSON.parse(await readFile(new URL('../curriculum/recovery/catalog.json', import.meta.url)));
  for (const item of catalog.lessons) {
    const lesson = JSON.parse(await readFile(new URL(`../${item.file}`, import.meta.url)));
    for (const variant of lesson.variants.filter(value => value.exercise.runner.kind === 'reference-typing')) {
      assert.equal(variant.exercise.available, false); assert.equal(variant.exercise.executionVerified, false);
      assert.deepEqual(variant.grader.cases, []);
      assert.doesNotMatch(variant.invocation.call, /→/u, variant.exercise.id);
    }
    for (const id of lesson.reviewVariants) assert.equal(lesson.variants.find(value => value.id === id)?.kind, 'review', `${lesson.id}/${id}`);
  }
});
