import { validSubmission } from './learning-progress.mjs';
import { recoveryContext } from './recovery-session.mjs';

export const recoverySchemaVersion = 1;
const DAY = 86400000;
const intervals = [1, 3, 7];
const clone = value => structuredClone(value);
const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const finiteTime = value => Number.isFinite(value) && value >= 0;
const validPass = pass => object(pass) && typeof pass.variantId === 'string' && typeof pass.attemptId === 'string' && finiteTime(pass.completedAt);
const empty = () => ({ schemaVersion: 1, attempts: [], drafts: {}, concepts: {}, lastRoute: null });
const keyFor = (lesson, variant) => JSON.stringify([lesson.id, lesson.revision, variant.id, 'main.mjs']);
const conceptKey = (lesson, conceptId) => JSON.stringify([lesson.id, lesson.revision, conceptId]);
const dayOf = time => { const date = new Date(time); return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`; };
const valid = value => object(value) && value.schemaVersion === 1 && Array.isArray(value.attempts) && value.attempts.length <= 10000
  && object(value.drafts) && object(value.concepts) && value.attempts.every(item => object(item)
    && ['attemptId', 'lessonId', 'revision', 'variantId', 'stageKind', 'assistanceMode'].every(key => typeof item[key] === 'string')
    && finiteTime(item.startedAt) && (item.completedAt === null || finiteTime(item.completedAt))
    && Number.isInteger(item.hintLevel) && item.hintLevel >= 0 && item.hintLevel <= 3 && typeof item.exampleViewed === 'boolean'
    && Array.isArray(item.conceptIds) && item.conceptIds.every(id => typeof id === 'string')
    && ['in-progress', 'correct', 'incorrect', 'passed', 'unverified', 'reference-matched', 'incomplete', 'syntax-error', 'runtime-error', 'checks-failed', 'environment-error', 'cancelled'].includes(item.outcome)
    && ['independent', 'assisted', 'practice'].includes(item.assistanceMode))
  && Object.values(value.drafts).every(item => object(item) && typeof item.source === 'string' && item.source.length <= 200000
    && ['lessonId', 'revision', 'variantId', 'stageId', 'filePath'].every(key => typeof item[key] === 'string'))
  && Object.values(value.concepts).every(item => object(item) && typeof item.conceptId === 'string'
    && Array.isArray(item.independentPasses) && Array.isArray(item.delayedPasses)
    && [...item.independentPasses, ...item.delayedPasses].every(pass => object(pass) && typeof pass.variantId === 'string' && typeof pass.attemptId === 'string' && finiteTime(pass.completedAt))
    && typeof item.guidedCompleted === 'boolean'
    && (item.nextReviewAt === null || finiteTime(item.nextReviewAt)));

export function createRecoveryProgress(storage, namespace = 'js-edu') {
  const key = `${namespace}:recovery:v1`;
  let value = empty();
  let state = { status: 'initial', blocked: false, dirty: false, message: '' };
  try {
    const raw = storage?.getItem(key);
    if (raw != null) {
      const parsed = JSON.parse(raw);
      if (!valid(parsed)) throw new Error('corrupt');
      value = parsed; state.status = 'saved';
    } else if (!storage) state.status = 'unavailable';
  } catch (error) {
    state = { status: error instanceof SyntaxError || error?.message === 'corrupt' ? 'corrupt' : 'read-error', blocked: true, dirty: false,
      message: '저장 기록을 읽지 못했어요. 원본을 덮어쓰지 않고 이번 화면의 초안을 메모리에 유지해요. 내보내기로 보관할 수 있어요.' };
  }
  function persist() {
    state.dirty = true;
    if (state.blocked) return status();
    if (!storage) { state.status = 'unavailable'; return status(); }
    try { storage.setItem(key, JSON.stringify(value)); state = { status: 'saved', blocked: false, dirty: false, message: '' }; }
    catch { state.status = 'write-error'; state.message = '저장하지 못했어요. 현재 초안은 이 화면에 남아 있어요. 내보내기로 보관해 주세요.'; }
    return status();
  }
  function status() { return { ...state }; }
  function find(id) { const attempt = value.attempts.find(item => item.attemptId === id); if (!attempt) throw new Error('시도 기록을 찾을 수 없어요.'); return attempt; }
  function nowSafe(time) { return finiteTime(time) ? Math.floor(time) : Date.now(); }
  function startAttempt(lesson, variant, time = Date.now()) {
    const startedAt = nowSafe(time);
    const previous = value.attempts.filter(item => item.lessonId === lesson.id && item.revision === lesson.revision && item.variantId === variant.id);
    const pending = previous.find(item => item.completedAt === null);
    if (pending) {
      const identity = recoveryContext(lesson, variant);
      if (Object.keys(identity).every(key => pending.identity?.[key] === identity[key])) return clone(pending);
      // Preserve the unfinished old request, including help, when a corrected runner identity invalidates it.
      pending.completedAt = Math.max(pending.startedAt, startedAt);
      pending.outcome = 'environment-error';
      pending.reason = 'exercise-identity-changed';
    }
    const exposedHint = previous.reduce((level, item) => Math.max(level, item.hintLevel), 0);
    const exposedExample = previous.some(item => item.exampleViewed);
    const independentKind = ['independent', 'review', 'assessment'].includes(variant.kind);
    const attempt = { attemptId: `recovery-${startedAt.toString(36)}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`,
      lessonId: lesson.id, revision: lesson.revision, variantId: variant.id, stageId: variant.id, stageKind: variant.kind,
      conceptIds: [...(variant.conceptIds || lesson.conceptIds)], startedAt, completedAt: null, hintLevel: exposedHint, exampleViewed: exposedExample || variant.kind === 'guided',
      assistanceMode: independentKind ? (exposedHint > 0 || exposedExample ? 'assisted' : 'independent') : 'practice', outcome: 'in-progress',
      identity: recoveryContext(lesson, variant), submission: null, predictionCorrect: null, firstAttempt: !previous.some(item => item.completedAt !== null && !['environment-error', 'cancelled', 'unverified'].includes(item.outcome)) };
    value.attempts.push(attempt); persist(); return clone(attempt);
  }
  function help(id, { hintLevel = 0, exampleViewed = false } = {}) {
    const attempt = find(id);
    if (attempt.completedAt !== null) return clone(attempt);
    attempt.hintLevel = Math.max(attempt.hintLevel, Math.min(3, Math.max(0, Math.floor(hintLevel) || 0)));
    attempt.exampleViewed ||= Boolean(exampleViewed);
    if (attempt.hintLevel > 0 || attempt.exampleViewed) attempt.assistanceMode = ['independent', 'review', 'assessment'].includes(attempt.stageKind) ? 'assisted' : 'practice';
    persist(); return clone(attempt);
  }
  function completeAttempt(id, payload = {}, time = Date.now()) {
    const attempt = find(id);
    if (attempt.completedAt !== null) return clone(attempt);
    const completedAt = Math.max(attempt.startedAt, nowSafe(time));
    const passed = payload.outcome === 'passed' && validSubmission(payload.submission, attempt.identity, payload.sourceFingerprint, payload.environmentFingerprint);
    attempt.completedAt = completedAt;
    attempt.predictionCorrect = typeof payload.predictionCorrect === 'boolean' ? payload.predictionCorrect : null;
    attempt.outcome = attempt.stageKind === 'predict' && payload.outcome === 'environment-error' ? 'environment-error'
      : attempt.stageKind === 'predict' ? (attempt.predictionCorrect ? 'correct' : 'incorrect')
      : payload.outcome === 'passed' ? (passed ? 'passed' : 'unverified') : (['reference-matched', 'incomplete', 'syntax-error', 'runtime-error', 'checks-failed', 'environment-error', 'cancelled'].includes(payload.outcome) ? payload.outcome : 'incomplete');
    if (passed) {
      attempt.submission = clone(payload.submission);
      attempt.sourceFingerprint = payload.sourceFingerprint;
      attempt.environmentFingerprint = payload.environmentFingerprint;
      attempt.graderRevision = attempt.identity.graderRevision;
    }
    let delayedEligible = attempt.stageKind === 'review';
    for (const conceptId of attempt.conceptIds) {
      const ckey = conceptKey({ id: attempt.lessonId, revision: attempt.revision }, conceptId);
      const concept = value.concepts[ckey] ||= { conceptId, lessonId: attempt.lessonId, revision: attempt.revision, guidedCompleted: false,
        independentPasses: [], delayedPasses: [], lastAttemptAt: null, nextReviewAt: null };
      concept.lastAttemptAt = Math.max(concept.lastAttemptAt || 0, completedAt);
      if (passed && attempt.stageKind === 'guided') concept.guidedCompleted = true;
      if (passed && attempt.stageKind === 'independent' && attempt.assistanceMode === 'independent'
        && !concept.independentPasses.some(item => item.variantId === attempt.variantId)) {
        concept.independentPasses.push({ variantId: attempt.variantId, attemptId: id, completedAt });
        if (!concept.nextReviewAt) concept.nextReviewAt = completedAt + DAY;
      }
      const previous = concept.independentPasses.slice().sort((a, b) => b.completedAt - a.completedAt)[0];
      const conceptDelayedEligible = Boolean(previous && concept.independentPasses.length >= 2
        && completedAt >= previous.completedAt && dayOf(completedAt) !== dayOf(previous.completedAt));
      delayedEligible &&= conceptDelayedEligible;
      const delayed = passed && attempt.stageKind === 'review' && attempt.assistanceMode === 'independent' && previous && concept.independentPasses.length >= 2
        && completedAt >= previous.completedAt && dayOf(completedAt) !== dayOf(previous.completedAt)
        && !concept.delayedPasses.some(item => item.variantId === attempt.variantId);
      if (delayed) {
        concept.delayedPasses.push({ variantId: attempt.variantId, attemptId: id, completedAt });
        concept.nextReviewAt = concept.lastAttemptAt + intervals[Math.min(concept.delayedPasses.length, 2)] * DAY;
      } else if (['review', 'independent'].includes(attempt.stageKind) && (!passed || attempt.assistanceMode === 'assisted')
        && attempt.outcome !== 'environment-error') concept.nextReviewAt = concept.lastAttemptAt + DAY;
    }
    attempt.delayedEligible = delayedEligible;
    attempt.firstDelayedAttempt = delayedEligible && !value.attempts.some(item => item.attemptId !== id
      && item.lessonId === attempt.lessonId && item.revision === attempt.revision && item.variantId === attempt.variantId
      && item.completedAt !== null && item.delayedEligible && !['environment-error', 'cancelled', 'unverified'].includes(item.outcome));
    persist(); return clone(attempt);
  }
  function saveDraft(lesson, variant, source) {
    if (typeof source !== 'string' || source.length > 200000) throw new Error('초안 크기를 확인해 주세요.');
    value.drafts[keyFor(lesson, variant)] = { lessonId: lesson.id, revision: lesson.revision, variantId: variant.id, stageId: variant.id, filePath: 'main.mjs', source };
    persist(); return source;
  }
  function draft(lesson, variant) { return value.drafts[keyFor(lesson, variant)]?.source ?? variant.initialSource ?? ''; }
  function summary(lesson, time = Date.now()) {
    const concepts = lesson.conceptIds.map(id => value.concepts[conceptKey(lesson, id)]).filter(Boolean);
    const attempts = value.attempts.filter(item => item.lessonId === lesson.id && item.revision === lesson.revision);
    const unique = field => [...new Set(concepts.flatMap(item => item[field].map(pass => pass.variantId)))];
    const independent = unique('independentPasses'); const delayed = unique('delayedPasses');
    const guidedCompleted = concepts.length === lesson.conceptIds.length && concepts.every(item => item.guidedCompleted);
    const independentReady = concepts.length === lesson.conceptIds.length && concepts.every(item => new Set(item.independentPasses.map(pass => pass.variantId)).size >= 2);
    const delayedReady = independentReady && concepts.every(item => item.delayedPasses.length > 0);
    const dates = concepts.map(item => item.nextReviewAt).filter(finiteTime);
    const nextReviewAt = dates.length ? Math.min(...dates) : null;
    return { guidedCompleted, independentPasses: independent.length, delayedPasses: delayed.length, independentVariants: independent,
      delayedVariants: delayed, nextReviewAt, reviewDue: nextReviewAt !== null && nextReviewAt <= nowSafe(time),
      independentReady, delayedReady,
      label: delayedReady ? '다른 날 다시 해결' : independentReady ? '혼자 해결 경험' : guidedCompleted || attempts.length ? '도움 받아 연습' : '아직 연습 전',
      attempts: attempts.length, executionPasses: attempts.filter(item => item.outcome === 'passed').length };
  }
  function due(lessons, time = Date.now(), limit = 1) {
    return lessons.map(lesson => ({ lesson, summary: summary(lesson, time) })).filter(item => item.summary.reviewDue)
      .sort((a, b) => a.summary.nextReviewAt - b.summary.nextReviewAt).slice(0, Math.max(0, Math.min(3, limit)))
      .map(({ lesson, summary: item }) => ({ lessonId: lesson.id, variantId: recommendReview(lesson, time), nextReviewAt: item.nextReviewAt }));
  }
  function recommendReview(lesson, time = Date.now()) {
    const item = summary(lesson, time);
    const dueConceptIds = lesson.conceptIds.filter(id => {
      const concept = value.concepts[conceptKey(lesson, id)];
      return concept?.nextReviewAt !== null && concept?.nextReviewAt <= nowSafe(time);
    });
    const candidates = lesson.reviewVariants.map(id => lesson.variants.find(variant => variant.id === id)).filter(Boolean);
    const relevant = candidates.filter(variant => !dueConceptIds.length || (variant.conceptIds || lesson.conceptIds).some(id => dueConceptIds.includes(id)));
    const records = id => value.attempts.filter(attempt => attempt.lessonId === lesson.id && attempt.revision === lesson.revision && attempt.variantId === id);
    const choose = variants => variants.find(variant => records(variant.id).length === 0)
      || variants.find(variant => !item.delayedVariants.includes(variant.id) && !records(variant.id).some(attempt => attempt.hintLevel > 0 || attempt.exampleViewed))
      || variants.find(variant => !item.delayedVariants.includes(variant.id));
    return (choose(relevant) || choose(candidates) || relevant[0] || candidates[0])?.id || null;
  }
  function exportData() { return JSON.stringify(value, null, 2); }
  function importData(json) {
    const parsed = typeof json === 'string' ? JSON.parse(json) : clone(json);
    if (!valid(parsed)) throw new Error('회복 기록 형식이나 버전을 확인해 주세요. 기존 기록은 그대로예요.');
    if (state.blocked) throw new Error('손상된 원본을 보존하고 있어 가져오기로 덮어쓰지 않아요. 먼저 원본을 별도로 보관해 주세요.');
    const attempts = new Map(value.attempts.map(item => [item.attemptId, item]));
    for (const attempt of parsed.attempts) if (!attempts.has(attempt.attemptId)) attempts.set(attempt.attemptId, attempt);
    const concepts = clone(parsed.concepts);
    for (const [id, local] of Object.entries(value.concepts)) {
      const incoming = concepts[id];
      if (!incoming) { concepts[id] = local; continue; }
      const union = field => [...new Map([...incoming[field], ...local[field]].map(pass => [pass.variantId, pass])).values()];
      concepts[id] = { ...local, guidedCompleted: local.guidedCompleted || incoming.guidedCompleted,
        independentPasses: union('independentPasses'), delayedPasses: union('delayedPasses'),
        lastAttemptAt: Math.max(local.lastAttemptAt || 0, incoming.lastAttemptAt || 0) || null,
        nextReviewAt: [local.nextReviewAt, incoming.nextReviewAt].filter(finiteTime).sort((a, b) => a - b)[0] ?? null };
    }
    // Merging exports never replaces an in-memory draft with an older copy.
    value = { ...value, attempts: [...attempts.values()], drafts: { ...parsed.drafts, ...value.drafts }, concepts };
    persist(); return status();
  }
  function reset() {
    if (state.blocked) throw new Error('손상된 원본은 자동으로 지우지 않아요.');
    try { storage?.removeItem(key); } catch { throw new Error('기록을 지우지 못했어요. 현재 기록은 유지돼요.'); }
    value = empty(); state = { status: storage ? 'initial' : 'unavailable', blocked: false, dirty: false, message: '' }; return status();
  }
  function saveRoute(route) {
    if (!object(route) || !['lesson', 'variant', 'assessment'].every(key => route[key] === undefined || typeof route[key] === 'string')) throw new Error('회복 경로를 확인해 주세요.');
    value.lastRoute = Object.fromEntries(['lesson', 'variant', 'assessment'].filter(key => typeof route[key] === 'string').map(key => [key, route[key]])); persist();
  }
  function metrics() {
    const finished = value.attempts.filter(item => item.completedAt !== null);
    const eligible = item => !['environment-error', 'cancelled', 'unverified'].includes(item.outcome);
    const ratio = (passed, total) => ({ passed, total, rate: total ? passed / total : null });
    const predict = finished.filter(item => item.stageKind === 'predict' && item.firstAttempt && eligible(item));
    const independent = finished.filter(item => item.stageKind === 'independent' && item.firstAttempt && eligible(item));
    const independentAttempts = finished.filter(item => ['independent', 'review', 'assessment'].includes(item.stageKind) && eligible(item));
    const review = finished.filter(item => item.stageKind === 'review' && item.firstDelayedAttempt && eligible(item));
    const delayedIds = new Set(Object.values(value.concepts).flatMap(item => item.delayedPasses.map(pass => pass.attemptId)));
    const assessments = Object.fromEntries(['baseline', 'post', 'day', 'week'].map(phase => {
      const attempts = finished.filter(item => item.stageKind === 'assessment' && item.variantId.startsWith(`assessment-${phase}-`) && item.firstAttempt && eligible(item));
      return [phase, ratio(attempts.filter(item => item.outcome === 'passed' && item.assistanceMode === 'independent').length, attempts.length)];
    }));
    return { firstPrediction: ratio(predict.filter(item => item.predictionCorrect).length, predict.length),
      firstIndependent: ratio(independent.filter(item => item.outcome === 'passed' && item.assistanceMode === 'independent').length, independent.length),
      answerHelp: ratio(independentAttempts.filter(item => item.assistanceMode === 'assisted').length, independentAttempts.length),
      firstDelayed: ratio(review.filter(item => delayedIds.has(item.attemptId)).length, review.length), assessments };
  }
  return Object.freeze({ snapshot: () => ({ ...clone(value), metrics: metrics() }), metrics, status, startAttempt, help, completeAttempt, saveDraft, draft, summary, due, recommendReview, exportData, importData, reset, save: persist, saveRoute });
}
