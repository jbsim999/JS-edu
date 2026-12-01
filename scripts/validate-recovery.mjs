import assert from 'node:assert/strict';
import { validateRecoveryCatalog } from '../web/features/recovery-catalog.mjs';
import { readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { analyzeCode } from '../web/features/code-analysis.mjs';
import { analyzeRecoverySource } from '../web/features/recovery-analysis.mjs';
import { equalBehaviorValue, validateExercise, validateGrader } from '../web/execution/protocol.mjs';
import { recoverySource } from '../web/features/recovery-session.mjs';
import { validateModuleSnapshot } from '../web/execution/module-runner.mjs';

// Trusted authored fixtures only. Browser Worker behavior is a separate release check.
export async function observeRecoveryFixture(variant, source, probe) {
  let observed;
  const runner = variant.exercise.runner;
  let program;
  if (runner.kind === 'module-files') {
    const parsed = analyzeCode(source, { context: 'module' });
    assert.equal(parsed.status, 'valid');
    const exports = parsed.ast.body.filter(node => node.type === 'ExportNamedDeclaration');
    assert.ok(exports.every(node => node.declaration?.type === 'FunctionDeclaration'), 'Pilot fixtures only export function declarations');
    let body = source;
    for (const node of [...exports].reverse()) body = body.slice(0, node.start) + body.slice(node.declaration.start);
    program = `${body}\nconst submission = { ${exports.map(node => node.declaration.id.name).join(', ')} };\n${probe}`;
  } else {
    program = `const submission = { ${runner.exportName}: ${runner.async ? 'async ' : ''}function(${runner.parameters.join(',')}) { "use strict";\n${source}\n} };\n${probe}`;
  }
  let timer;
  try {
    await Promise.race([
      vm.runInNewContext(`(async () => { ${program} })()`, { observe: value => { observed = value; }, console: { log() {}, error() {} } }, { timeout: 250 }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Authored fixture timed out')), 500); }),
    ]);
  } finally { clearTimeout(timer); }
  return observed;
}
export function observeRecoveryInvocation(variant) {
  const invocation = variant.invocation;
  const parsed = analyzeCode(invocation.call, { context: 'module' });
  assert.equal(parsed.status, 'valid', variant.exercise.id + ' invocation syntax');
  const last = parsed.ast.body.at(-1);
  assert.equal(last?.type, 'ExpressionStatement', 'Invocation ends in the actual function call');
  assert.equal(last.expression.type, 'CallExpression', 'Invocation must call the function');
  const alias = variant.exercise.runner.kind === 'function-body' ? `const ${variant.exercise.runner.exportName} = submission.${variant.exercise.runner.exportName};\n` : '';
  const probe = `${alias}${invocation.call.slice(0, last.start)}observe(await (${invocation.call.slice(last.expression.start, last.expression.end)}));`;
  return observeRecoveryFixture(variant, variant.referenceSource, probe);
}
export async function validateRecoveryProject(projectRoot = fileURLToPath(new URL('..', import.meta.url))) {
  const catalog = JSON.parse(await readFile(join(projectRoot, 'curriculum/recovery/catalog.json'), 'utf8'));
  validateRecoveryCatalog(catalog);
  const lessons = await Promise.all(catalog.lessons.map(async item => {
    assert.match(item.file, /^curriculum\/recovery\/lessons\/recovery-[a-z-]+\.json$/u);
    const lesson = JSON.parse(await readFile(join(projectRoot, item.file), 'utf8'));
    assert.equal(item.id, lesson.id);return lesson;
  }));
  const seen = new Set();let variants=0, checks=0, wrongAnswers=0, alternatives=0, blocks=0, executedVariants=0, referenceTypingVariants=0;
  const browserRequired = [];
  for (const lesson of lessons) {
    for (const conceptId of lesson.conceptIds) for (const [kind, minimum] of [['guided',1],['independent',2],['review',1]]) {
      assert.ok(lesson.variants.filter(variant => variant.kind === kind && (variant.conceptIds || lesson.conceptIds).includes(conceptId)).length >= minimum, `${lesson.id} ${conceptId}: ${kind} evidence coverage`);
    }
    for (const kind of ['predict','guided','repair','independent','review']) assert.ok(lesson.variants.filter(v=>v.kind===kind).length >= (kind==='guided'?1:2), `${lesson.id} ${kind}`);
    assert.ok(lesson.variants.every(v=>!seen.has(v.exercise.id) && seen.add(v.exercise.id)), 'Unique exercise identity');
    for (const stage of lesson.stages) assert.ok(lesson.variants.some(v=>v.id===stage.variantId && v.kind===stage.kind));
    for (const review of lesson.reviewVariants) assert.ok(lesson.variants.some(v=>v.id===review && v.kind==='review'));
    for (const variant of lesson.variants) {
      variants++;
      assert.equal(variant.exercise.lessonId, lesson.id);assert.ok(typeof variant.exercise.contentRevision === 'string' && variant.exercise.contentRevision.length, 'Exercise revision is independent of lesson storage revision');
      assert.ok(variant.invocation && ['signature', 'inputsDescription', 'call'].every(key => typeof variant.invocation[key] === 'string' && variant.invocation[key].trim()), variant.exercise.id + ' input and call contract');
      assert.ok(Object.hasOwn(variant.invocation, 'expected'));
      assert.ok(Array.isArray(variant.hints) && variant.hints.length>=3);
      assert.ok(variant.hints.every(h=>typeof h==='string' && h.length));
      assert.ok(!JSON.stringify(variant).match(/[\u3040-\u30ff]/u), 'Product prose must be Korean');
      const typing = variant.exercise.runner.kind === 'reference-typing';
      const hostRequired = variant.exercise.hostRequirements?.includes('browser-dom')
        || variant.exercise.runner.kind === 'module-files' && analyzeCode(variant.referenceSource).ast?.body.some(node => node.type === 'ImportDeclaration');
      if (typing) {
        referenceTypingVariants++;
        assert.equal(variant.exercise.available, false, 'Reference typing must not claim execution availability');
        assert.equal(variant.exercise.executionVerified, false);
        assert.deepEqual(variant.grader.cases, []);
        assert.ok(variant.referenceSource.length > 0 && variant.exampleSourceUrl.startsWith('https://'));
      } else {
        if (variant.exercise.runner.kind === 'function-body') validateExercise(variant.exercise);
        else validateModuleSnapshot(variant.exercise, recoverySource(variant, variant.referenceSource));
        validateGrader(variant.grader,variant.exercise);
        assert.equal(analyzeRecoverySource(variant,variant.referenceSource).status,'valid',variant.exercise.id+' reference structure');
        if (hostRequired) browserRequired.push(variant.exercise.id);
        else {
          executedVariants++;
          const invocationValue = JSON.parse(JSON.stringify(await observeRecoveryInvocation(variant)));
          assert.ok(equalBehaviorValue(invocationValue, variant.invocation.expected), variant.exercise.id + ' invocation returns the displayed value');
          const observedInvocation = JSON.parse(JSON.stringify(await observeRecoveryFixture(variant, variant.referenceSource, variant.invocation.observation.probe)));
          assert.ok(equalBehaviorValue(observedInvocation, variant.invocation.observation.expected), variant.exercise.id + ' invocation observation');
          if (variant.invocation.afterCall) for (const [key, expected] of Object.entries(variant.invocation.afterCall)) assert.ok(equalBehaviorValue(observedInvocation[key], expected), variant.exercise.id + ' mutation observation');
        }
      }
      const lines=variant.referenceSource.split('\n');
      for (const block of variant.blocks) {
        blocks++;
        for(const key of ['blockId','meaning','why','misconception','reviewStatus','reviewedAgainstRevision']) assert.ok(typeof block[key]==='string' && block[key].length,key);
        assert.ok(block.sourceRange.startLine>=1 && block.sourceRange.endLine>=block.sourceRange.startLine && block.sourceRange.endLine<=lines.length);
        assert.deepEqual(block.conceptIds,variant.conceptIds||lesson.conceptIds);
        const observation=block.prediction.observation;
        if (!typing && !hostRequired) assert.ok(equalBehaviorValue(JSON.parse(JSON.stringify(await observeRecoveryFixture(variant,variant.referenceSource,observation.probe))),observation.expected),variant.exercise.id+' authored observation');
      }
      if (typing || hostRequired) continue;
      for (const item of variant.grader.cases) {
        checks++;
        assert.ok(equalBehaviorValue(JSON.parse(JSON.stringify(await observeRecoveryFixture(variant,variant.referenceSource,item.probe))),item.expected),variant.exercise.id+' '+item.id);
      }
      for (const source of variant.incorrectSources) {
        wrongAnswers++;
        let rejected = analyzeRecoverySource(variant,source).status!=='valid';
        if (!rejected) for (const item of variant.grader.cases) {
          try { if(!equalBehaviorValue(JSON.parse(JSON.stringify(await observeRecoveryFixture(variant,source,item.probe))),item.expected)) rejected=true; }
          catch { rejected=true; }
        }
        assert.ok(rejected,variant.exercise.id+' rejects representative wrong answer');
      }
      for (const source of variant.alternativeSources) {
        alternatives++;assert.equal(analyzeRecoverySource(variant,source).status,'valid');
        for(const item of variant.grader.cases) assert.ok(equalBehaviorValue(JSON.parse(JSON.stringify(await observeRecoveryFixture(variant,source,item.probe))),item.expected),variant.exercise.id+' accepts alternative');
      }
      if(variant.kind==='predict') {
        const actual=await observeRecoveryFixture(variant,variant.referenceSource,variant.prediction.observation.probe);
        assert.ok(equalBehaviorValue(JSON.parse(JSON.stringify(actual)),variant.prediction.observation.expected));
      }
    }
  }
  for(const phase of ['baseline','post','day','week']) {
    const set=catalog.assessments[phase];assert.equal(set.tasks.length,3);
    for(const task of set.tasks) assert.ok(lessons.find(l=>l.id===task.lessonId)?.variants.some(v=>v.id===task.variantId && v.kind==='assessment'));
  }
  return {lessons:lessons.length,variants,executedVariants,referenceTypingVariants,browserRequired,checks,blocks,wrongAnswers,alternatives,execution:'Node vm execution covers only trusted language fixtures; browser/DOM/module cases need separate real browser verification. Reference typing is structure-only, not execution.'};
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { console.log(JSON.stringify(await validateRecoveryProject(process.argv[2] || undefined),null,2)); }
  catch(error) { console.error(error);process.exitCode=1; }
}
