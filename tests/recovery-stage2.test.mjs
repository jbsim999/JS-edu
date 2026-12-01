import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateRecoveryCatalog, recoveryLearningStage } from '../web/features/recovery-catalog.mjs';
import { recoveryContext, predictionMatches } from '../web/features/recovery-session.mjs';
import { createRecoveryProgress } from '../web/features/recovery-progress.mjs';
import { analyzeRecoverySource } from '../web/features/recovery-analysis.mjs';
const catalog = JSON.parse(readFileSync(new URL('../curriculum/recovery/catalog.json',import.meta.url)));
const lesson = id => JSON.parse(readFileSync(new URL(`../curriculum/recovery/lessons/${id}.json`,import.meta.url)));
const memory = () => { const items = new Map(); return {getItem:key=>items.get(key)??null,setItem:(key,value)=>items.set(key,value),removeItem:key=>items.delete(key)}; };

test('fixed roadmap groups preserve the fixed course stages without expanding the original assessment',()=>{
 assert.equal(validateRecoveryCatalog(catalog),catalog);
 const javascriptStages=catalog.tracks.find(track=>track.id==='javascript').stageIds.map(id=>catalog.learningStages.find(stage=>stage.id===id));
 assert.deepEqual(javascriptStages.map(stage=>stage.id),['foundation-1','foundation-2','web-1','async-1','small-app-1']);
 assert.deepEqual(javascriptStages.map(stage=>stage.lessonIds.length),[6,6,3,3,4]);
 assert.deepEqual(catalog.tracks.map(track=>track.id),['javascript','react','typescript']);
 for(const id of ['react','typescript'])assert.equal(catalog.tracks.find(track=>track.id===id).stageIds.length,5);
 assert.equal(recoveryLearningStage(catalog,'recovery-flow-and-scope').id,'foundation-2');
 for(const phase of Object.values(catalog.assessments)) for(const task of phase.tasks) assert.ok(catalog.learningStages[0].lessonIds.includes(task.lessonId));
 for(const change of [copy=>copy.lessons[6].file='../private.json',copy=>copy.learningStages[1].lessonIds.push(copy.learningStages[0].lessonIds[0]),copy=>copy.assessments.post.tasks[0].lessonId=copy.lessons[6].id,copy=>copy.lessons[6].order=20]) {
  const copy=structuredClone(catalog);change(copy);assert.throws(()=>validateRecoveryCatalog(copy));
 }
});
test('lesson storage revision and exercise execution revisions remain separate in every function variant',()=>{
 const functions=lesson('recovery-functions-and-return');assert.equal(functions.revision,'2');
 assert.equal(functions.variants.find(v=>v.id==='repair-b').exercise.contentRevision,'2');
 assert.equal(functions.variants.find(v=>v.id==='guided-a').exercise.contentRevision,'1');
 for(const variant of functions.variants) assert.equal(recoveryContext(functions,variant).contentRevision,variant.exercise.contentRevision);
});
test('an unfinished r20 identity is preserved as an environment issue while current request and help resume correctly',()=>{
 const functions=lesson('recovery-functions-and-return'),variant=functions.variants.find(v=>v.id==='transfer-a');
 const p=createRecoveryProgress(memory());
 const old=p.startAttempt(functions,{...variant,exercise:{...variant.exercise,contentRevision:functions.revision}},1000);
 p.help(old.attemptId,{hintLevel:1});
 const fresh=p.startAttempt(functions,variant,2000);
 assert.notEqual(old.attemptId,fresh.attemptId);assert.equal(fresh.identity.contentRevision,'1');assert.equal(fresh.assistanceMode,'assisted');
 const previous=p.snapshot().attempts.find(a=>a.attemptId===old.attemptId);assert.equal(previous.outcome,'environment-error');assert.equal(previous.identity.contentRevision,'2');
 assert.equal(fresh.firstAttempt,true);assert.equal(p.summary(functions).independentPasses,0);
});
test('function decomposition checks definitions and calls, while accepting different correct function bodies',()=>{
 const variant={exercise:{runner:{kind:'module-files'}},structure:{requiredFunctionNames:['lineTotal','solve'],requiredCalls:['lineTotal']}};
 assert.equal(analyzeRecoverySource(variant,'export function solve(price, count) {return price * count;}').status,'structure-mismatch');
 assert.equal(analyzeRecoverySource(variant,'function lineTotal(a,b){return a*b;} export function solve(a,b){function unused(){lineTotal(a,b);} return a*b;}').status,'structure-mismatch');
 assert.equal(analyzeRecoverySource(variant,'const lineTotal = (price,count) => count*price; export function solve(price,count) { return lineTotal(price,count); }').status,'valid');
});
test('map and filter syntax goals do not mistake comments or an unused nested function for application',()=>{
 const variant={exercise:{runner:{kind:'function-body'}},structure:{requiredMethods:['map']}};
 assert.equal(analyzeRecoverySource(variant,'// values.map(x => x)\nreturn values;').status,'structure-mismatch');
 assert.equal(analyzeRecoverySource(variant,'function unused(){return values.map(x=>x);} return values;').status,'structure-mismatch');
 assert.equal(analyzeRecoverySource(variant,'return values["map"](value => value * 2);').status,'valid');
});

test('JSON predictions accept object key order and whitespace while preserving values and keys',()=>{
 assert.equal(predictionMatches('{"count":2, "total":30}','{"total":30,"count":2}'),true);
 assert.equal(predictionMatches('{"count":2}', '{"total":30,"count":2}'),false);
 assert.equal(predictionMatches('{"total":"30","count":2}', '{"total":30,"count":2}'),false);
});
test('a callback goal requires invoking the received parameter, and accepts its renamed equivalent',()=>{
 const variant={exercise:{runner:{kind:'module-files'}},structure:{requiredFunctionNames:['apply','solve'],requiredCalls:['apply'],requiredParameterCalls:[{functionName:'apply',parameterIndex:1,minimumCalls:1}]}};
 assert.equal(analyzeRecoverySource(variant,'function apply(value, operation){return value*2;} export function solve(value){return apply(value, v=>v*2);}').status,'structure-mismatch');
 assert.equal(analyzeRecoverySource(variant,'function apply(value, fn){return fn(value);} export function solve(value){return apply(value, v=>v*2);}').status,'valid');
});
