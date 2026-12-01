import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRecoveryProgress } from '../web/features/recovery-progress.mjs';
import { recoveryContext, predictionMatches } from '../web/features/recovery-session.mjs';
import { analyzeRecoverySource } from '../web/features/recovery-analysis.mjs';
import { validateRecoveryProject } from '../scripts/validate-recovery.mjs';
const lesson = JSON.parse(readFileSync(new URL('../curriculum/recovery/lessons/recovery-values-and-const.json', import.meta.url)));
const arrayLesson = JSON.parse(readFileSync(new URL('../curriculum/recovery/lessons/recovery-arrays-and-mutation.json', import.meta.url)));
const memory = () => { const data=new Map();return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}; };
const variant = (id,l=lesson) => l.variants.find(item=>item.id===id);
const DAY=86400000, start=new Date(2026,9,23,12).getTime();
function pass(progress,id,time=start,l=lesson){const v=variant(id,l),a=progress.startAttempt(l,v,time);return progress.completeAttempt(a.attemptId,{outcome:'passed',submission:{identity:recoveryContext(l,v),result:{...recoveryContext(l,v),requestId:'test-'+a.attemptId,actualRuntime:'trusted test runtime',sourceFingerprint:'sha256:current',environmentFingerprint:'environment-1',status:'success',checks:[{passed:true,id:'one'}]}},sourceFingerprint:'sha256:current',environmentFingerprint:'environment-1'},time);}

test('authored recovery fixtures exercise real values, representative errors and alternative implementations',async()=>{
 const report=await validateRecoveryProject();assert.equal(report.lessons,32);assert.equal(report.variants,347);
 assert.equal(report.referenceTypingVariants,100);assert.equal(report.executedVariants,193);assert.equal(report.browserRequired.length,54);
 assert.equal(report.executedVariants+report.browserRequired.length+report.referenceTypingVariants,report.variants);
 assert.ok(report.checks>=339);assert.ok(report.wrongAnswers>=209);assert.ok(report.alternatives>=85);
});
test('guided success never increments independent or delayed evidence',()=>{
 const p=createRecoveryProgress(memory());pass(p,'guided-a');const s=p.summary(lesson);assert.equal(s.guidedCompleted,true);assert.equal(s.independentPasses,0);assert.equal(s.delayedPasses,0);
});
test('two different independent variants and a later fresh review yield separate states',()=>{
 const p=createRecoveryProgress(memory());pass(p,'transfer-a');pass(p,'transfer-a');assert.equal(p.summary(lesson).independentPasses,1);
 pass(p,'transfer-b');assert.equal(p.summary(lesson).label,'혼자 해결 경험');
 pass(p,'review-a');assert.equal(p.summary(lesson).delayedPasses,0);
 pass(p,'review-b',start+DAY);assert.equal(p.summary(lesson).label,'다른 날 다시 해결');
});
test('last independent learning day controls delayed credit',()=>{
 const p=createRecoveryProgress(memory());pass(p,'transfer-a',start);pass(p,'transfer-b',start+DAY);pass(p,'review-a',start+DAY);
 assert.equal(p.summary(lesson).delayedPasses,0);pass(p,'review-b',start+2*DAY);assert.equal(p.summary(lesson).delayedPasses,1);
});
test('answer help survives retries, pending reload and completed record restart',()=>{
 const storage=memory();let p=createRecoveryProgress(storage);let a=p.startAttempt(lesson,variant('transfer-a'),start);
 p.help(a.attemptId,{hintLevel:2,exampleViewed:true});p=createRecoveryProgress(storage);a=p.startAttempt(lesson,variant('transfer-a'),start+1);
 assert.equal(a.hintLevel,2);assert.equal(a.assistanceMode,'assisted');pass(p,'transfer-a');a=p.startAttempt(lesson,variant('transfer-a'),start+2);
 assert.equal(a.assistanceMode,'assisted');pass(p,'transfer-a');assert.equal(p.summary(lesson).independentPasses,0);
});
test('a stale source or changed grader result cannot grant independent credit',()=>{
 const p=createRecoveryProgress(memory()),v=variant('transfer-a'),a=p.startAttempt(lesson,v,start),identity=recoveryContext(lesson,v);
 const result={...identity,requestId:'stale',actualRuntime:'test',sourceFingerprint:'sha256:old',environmentFingerprint:'env',status:'success',checks:[{passed:true}]};
 const completed=p.completeAttempt(a.attemptId,{outcome:'passed',submission:{identity,result},sourceFingerprint:'sha256:new',environmentFingerprint:'env'},start);
 assert.equal(completed.outcome,'unverified');assert.equal(p.summary(lesson).independentPasses,0);
});
test('lesson revision and individual variant drafts never reuse previous evidence',()=>{
 const p=createRecoveryProgress(memory());p.saveDraft(lesson,variant('transfer-a'),'const ticket = 1;');p.saveDraft(lesson,variant('transfer-b'),'other');pass(p,'transfer-a');
 assert.equal(p.draft(lesson,variant('transfer-a')),'const ticket = 1;');assert.equal(p.draft(lesson,variant('transfer-b')),'other');
 const next={...lesson,revision:'2'};assert.equal(p.draft(next,variant('transfer-a')),'');assert.equal(p.summary(next).independentPasses,0);
});
test('write failure preserves memory and a corrupt record is never overwritten',()=>{
 const storage=memory(),p=createRecoveryProgress(storage);storage.setItem=()=>{throw Error('full');};p.saveDraft(lesson,variant('guided-a'),'my draft');
 assert.equal(p.status().status,'write-error');assert.equal(p.draft(lesson,variant('guided-a')),'my draft');
 const broken=memory();broken.data.set('js-edu:recovery:v1','{broken');const q=createRecoveryProgress(broken);q.saveDraft(lesson,variant('guided-a'),'safe');
 assert.equal(q.status().blocked,true);assert.equal(broken.data.get('js-edu:recovery:v1'),'{broken');assert.equal(q.draft(lesson,variant('guided-a')),'safe');assert.throws(()=>q.reset());
});
test('export/import merges evidence idempotently, keeps local drafts and reset only removes recovery namespace',()=>{
 const s1=memory(),p=createRecoveryProgress(s1);pass(p,'transfer-a');p.saveDraft(lesson,variant('transfer-a'),'local');
 const s2=memory(),q=createRecoveryProgress(s2);pass(q,'transfer-b');q.saveDraft(lesson,variant('transfer-a'),'remote');
 p.importData(q.exportData());p.importData(q.exportData());assert.equal(p.summary(lesson).independentPasses,2);assert.equal(p.draft(lesson,variant('transfer-a')),'local');assert.equal(p.snapshot().attempts.length,2);
 s1.data.set('js-edu:progress:v1:legacy','preserve');p.reset();assert.equal(s1.data.get('js-edu:progress:v1:legacy'),'preserve');assert.equal(p.snapshot().attempts.length,0);
 assert.throws(()=>p.importData('{"schemaVersion":2}'));assert.equal(p.snapshot().attempts.length,0);
});
test('past clock change does not schedule before latest attempt or give delayed credit',()=>{
 const p=createRecoveryProgress(memory());pass(p,'transfer-a',start);pass(p,'transfer-b',start+DAY);
 const a=p.startAttempt(lesson,variant('review-a'),start-DAY);p.completeAttempt(a.attemptId,{outcome:'checks-failed'},start-DAY);
 assert.ok(p.summary(lesson).nextReviewAt>=start+2*DAY);pass(p,'review-b',start-DAY);assert.equal(p.summary(lesson).delayedPasses,0);
});
test('array read and mutation evidence only attaches to practiced concept',()=>{
 const p=createRecoveryProgress(memory());pass(p,'guided-a',start,arrayLesson);let cs=Object.values(p.snapshot().concepts);assert.equal(cs.some(c=>c.conceptId==='array.mutate'&&c.guidedCompleted),false);
 pass(p,'transfer-a',start,arrayLesson);pass(p,'transfer-c',start,arrayLesson);assert.equal(p.summary(arrayLesson).independentReady,false);
 pass(p,'transfer-b',start,arrayLesson);pass(p,'transfer-d',start,arrayLesson);assert.equal(p.summary(arrayLesson).independentReady,true);
 cs=Object.values(p.snapshot().concepts);assert.equal(cs.find(c=>c.conceptId==='array.read').independentPasses.length,2);assert.equal(cs.find(c=>c.conceptId==='array.mutate').independentPasses.length,2);
});
test('first prediction and help metrics reflect attempts and exclude environment failure',()=>{
 const p=createRecoveryProgress(memory());let a=p.startAttempt(lesson,variant('predict-a'),start);p.completeAttempt(a.attemptId,{outcome:'environment-error',predictionCorrect:true},start);
 a=p.startAttempt(lesson,variant('predict-a'),start);p.completeAttempt(a.attemptId,{outcome:'passed',predictionCorrect:false},start);a=p.startAttempt(lesson,variant('predict-a'),start);p.completeAttempt(a.attemptId,{outcome:'passed',predictionCorrect:true},start);
 assert.deepEqual(p.snapshot().metrics.firstPrediction,{passed:0,total:1,rate:0});
 a=p.startAttempt(lesson,variant('transfer-a'),start);p.help(a.attemptId,{hintLevel:1});pass(p,'transfer-a');assert.deepEqual(p.snapshot().metrics.answerHelp,{passed:1,total:1,rate:1});
});
test('delayed metric excludes early practice and counts the first eligible delayed attempt',()=>{
 const p=createRecoveryProgress(memory());pass(p,'review-a',start);assert.equal(p.snapshot().metrics.firstDelayed.total,0);
 pass(p,'transfer-a',start);pass(p,'transfer-b',start);pass(p,'review-a',start+DAY);
 assert.deepEqual(p.snapshot().metrics.firstDelayed,{passed:1,total:1,rate:1});
});
test('review recommendations prefer a fresh variant after answer help rather than trapping the learner',()=>{
 const p=createRecoveryProgress(memory());pass(p,'transfer-a',start);pass(p,'transfer-b',start);
 const a=p.startAttempt(lesson,variant('review-a'),start+DAY);p.help(a.attemptId,{hintLevel:1});pass(p,'review-a',start+DAY);
 assert.equal(p.recommendReview(lesson,start+2*DAY),'review-b');assert.equal(p.due([lesson],start+2*DAY)[0].variantId,'review-b');
});
test('explicit const goal rejects concatenated names, comments and return-only hard coding',()=>{
 const v=variant('transfer-a');for(const source of ['constticket=2500;return 2500;','/*const ticket = 2500;*/ return 2500;','return 2500;']) assert.notEqual(analyzeRecoverySource(v,source).status,'valid');
 assert.equal(analyzeRecoverySource(v,'const ticket=2500\nreturn ticket').status,'valid');
});
test('prediction normalization permits quote/JSON spacing and preserves case and internal spaces',()=>{
 assert.equal(predictionMatches(' "name" ','name'),true);assert.equal(predictionMatches('["Mina", "Jin"]','["Mina","Jin"]'),true);
 assert.equal(predictionMatches('Mina','mina'),false);assert.equal(predictionMatches('a b','ab'),false);
});
test('nested corrupt concept evidence is blocked without overwriting the original record',()=>{
 const storage=memory(),p=createRecoveryProgress(storage);pass(p,'transfer-a');
 const broken=JSON.parse(storage.data.get('js-edu:recovery:v1'));Object.values(broken.concepts)[0].independentPasses=[null];
 const original=JSON.stringify(broken);storage.data.set('js-edu:recovery:v1',original);
 const restored=createRecoveryProgress(storage);assert.equal(restored.status().status,'corrupt');
 restored.saveDraft(lesson,variant('guided-a'),'still editable');assert.equal(storage.data.get('js-edu:recovery:v1'),original);
 assert.equal(restored.draft(lesson,variant('guided-a')),'still editable');
});
