const idPattern = /^[a-z][a-z0-9-]{0,99}$/u;
const requiredPhases = ['baseline', 'post', 'day', 'week'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

// A catalog declares its course groups explicitly. Lesson count follows that declaration.
export function validateRecoveryCatalog(catalog) {
  const need = (condition, message) => { if (!condition) throw new Error(`회복 목차: ${message}`); };
  need(catalog?.schemaVersion === 1, '지원하지 않는 형식입니다.');
  need(Array.isArray(catalog.lessons) && catalog.lessons.length > 0 && catalog.lessons.length <= 100, '수업 목록을 확인해 주세요.');
  const ids = new Set();
  catalog.lessons.forEach((lesson, index) => {
    need(idPattern.test(lesson?.id || '') && lesson.id.startsWith('recovery-') && !ids.has(lesson.id), '수업 ID가 중복되거나 올바르지 않습니다.');
    need(lesson.order === index + 1 && nonempty(lesson.title), '수업 번호와 제목을 확인해 주세요.');
    need(lesson.file === `curriculum/recovery/lessons/${lesson.id}.json`, '공개 수업 경로가 올바르지 않습니다.');
    ids.add(lesson.id);
  });
  need(Array.isArray(catalog.learningStages) && catalog.learningStages.length > 0, '학습 단계가 필요합니다.');
  const covered = new Set(), stageIds = new Set();
  for (const stage of catalog.learningStages) {
    need(idPattern.test(stage?.id || '') && !stageIds.has(stage.id) && nonempty(stage.title), '학습 단계 ID와 제목을 확인해 주세요.');
    need(Array.isArray(stage.lessonIds) && stage.lessonIds.length > 0, '단계별 수업 목록이 필요합니다.');
    for (const id of stage.lessonIds) {
      need(ids.has(id) && !covered.has(id), '모든 수업은 한 단계에만 연결해야 합니다.');
      covered.add(id);
    }
    stageIds.add(stage.id);
  }
  need(covered.size === ids.size, '단계에 연결되지 않은 수업이 있습니다.');
  if (catalog.tracks !== undefined) {
    need(Array.isArray(catalog.tracks) && catalog.tracks.length > 0, '학습 트랙이 필요합니다.');
    const trackIds = new Set(), trackStages = new Set();
    for (const track of catalog.tracks) {
      need(idPattern.test(track?.id || '') && !trackIds.has(track.id) && nonempty(track.title), '트랙 ID와 이름을 확인해 주세요.');
      need(Array.isArray(track.stageIds) && track.stageIds.length > 0, '트랙별 단계가 필요합니다.');
      for (const id of track.stageIds) {
        need(stageIds.has(id) && !trackStages.has(id), '각 단계는 한 트랙에만 연결해야 합니다.');
        trackStages.add(id);
      }
      trackIds.add(track.id);
    }
    need(trackStages.size === stageIds.size, '트랙에 연결되지 않은 단계가 있습니다.');
  }
  const assessmentStage = catalog.learningStages.find(stage => stage.id === (catalog.assessmentScope || 'foundation-1'));
  need(Boolean(assessmentStage), '기존 평가가 다루는 학습 단계를 확인해 주세요.');
  for (const phase of requiredPhases) {
    const assessment = catalog.assessments?.[phase];
    need(Array.isArray(assessment?.tasks) && assessment.tasks.length === 3, '기초 1단계의 기준 문제 3개를 유지해야 합니다.');
    need(assessment.tasks.every(task => assessmentStage.lessonIds.includes(task.lessonId) && idPattern.test(task.variantId || '')), '평가 범위가 원래 학습 단계를 벗어났습니다.');
  }
  return catalog;
}

export const recoveryLearningStage = (catalog, lessonId) => catalog.learningStages.find(stage => stage.lessonIds.includes(lessonId)) || catalog.learningStages[0];
