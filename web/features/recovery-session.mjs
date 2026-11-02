import { equalBehaviorValue } from '../execution/protocol.mjs';
import { validateRecoveryCatalog } from './recovery-catalog.mjs';
import { serializeModuleSource } from '../execution/module-runner.mjs';

export async function loadRecoveryData(fetcher = fetch) {
  const read = async path => {
    if (!/^curriculum\/recovery\/(?:catalog|lessons\/recovery-[a-z-]+)\.json$/u.test(path)) throw new Error('회복 수업 경로를 확인해 주세요.');
    const response = await fetcher(`/${path}`, { cache: 'no-store' });
    if (!response.ok) throw new Error('회복 수업을 불러오지 못했습니다.');
    return response.json();
  };
  const catalog = await read('curriculum/recovery/catalog.json');
  validateRecoveryCatalog(catalog);
  const lessons = await Promise.all(catalog.lessons.map(async item => {
    const lesson = await read(item.file);
    if (lesson.id !== item.id || !lesson.revision || !Array.isArray(lesson.variants) || !Array.isArray(lesson.stages)) throw new Error('회복 수업 연결을 확인해 주세요.');
    return lesson;
  }));
  return { catalog, lessons };
}

export const allRecoveryExercises = lessons => lessons.flatMap(lesson => lesson.variants.map(variant => variant.exercise));
export function recoveryContext(lesson, variant) {
  return { lessonId: lesson.id, contentRevision: variant.exercise.contentRevision, exerciseId: variant.exercise.id,
    targetVersion: 'ES2026', profileId: variant.exercise.profileId, graderRevision: variant.exercise.graderRevision };
}
export function recoverySource(variant, editorText) {
  if (variant.exercise.runner.kind !== 'module-files') return editorText;
  const workspace = variant.exercise.workspace;
  const files = Object.fromEntries(workspace.files.map(file => [file.path, file.editable && file.path === workspace.entry ? editorText : file.source]));
  return serializeModuleSource({ entry: workspace.entry, files });
}
export function recoveryVariant(lesson, id) { return lesson?.variants.find(variant => variant.id === id) || null; }
export function recoveryStage(lesson, stageId) {
  const stage = lesson?.stages.find(item => item.id === stageId) || lesson?.stages[0];
  return stage ? { stage, variant: recoveryVariant(lesson, stage.variantId) } : null;
}
export function predictionMatches(answer, expected) {
  if (typeof answer !== 'string' || typeof expected !== 'string') return false;
  try { return equalBehaviorValue(JSON.parse(answer.trim()), JSON.parse(expected.trim())); }
  catch { return answer.trim().replace(/^(['"])(.*)\1$/u, '$2') === expected.trim(); }
}

