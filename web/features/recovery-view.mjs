import { createBrowserRunner, fingerprintSource } from '../execution/browser-runner.mjs';
import { createModuleRunner } from '../execution/module-runner.mjs';
import { createDomRunner } from '../execution/dom-runner.mjs';
import { highlightCode, attachCodeEditor, syncCodeEditor } from './code-theme.mjs';
import { analyzeRecoverySource } from './recovery-analysis.mjs';
import { sourceGuide, guideStep } from './guided-coding.mjs';
import { recoveryLearningStage } from './recovery-catalog.mjs';
import { createRecoveryProgress } from './recovery-progress.mjs';
import { loadRecoveryData, allRecoveryExercises, recoveryContext, recoverySource, predictionMatches } from './recovery-session.mjs';
import { createDeveloperEnglish } from './developer-english.mjs';

const escape = value => String(value ?? '').replace(/[&<>"']/gu, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const labels = { predict: '예측', guided: '읽고 따라쓰기', repair: '빈칸·수정', independent: '독립 변형', review: '다른 날 복습', assessment: '기준 문제' };
const typescriptEditorEntries = [
  ['string', 'string', 'string 타입', '문자열 값의 타입이에요.'], ['number', 'number', 'number 타입', '숫자 값의 타입이에요.'],
  ['boolean', 'boolean', 'boolean 타입', '참·거짓 값의 타입이에요.'], ['unknown', 'unknown', 'unknown 타입', '확인한 뒤 사용해야 하는 모르는 값의 타입이에요.'],
  ['any', 'any', 'any 타입', '타입 검사를 느슨하게 만들어요. 가능한 한 unknown이나 구체 타입을 써요.'],
  ['void', 'void', 'void 반환 타입', '함수가 결과 값을 돌려주지 않을 때 써요.'], ['never', 'never', 'never 타입', '도달할 수 없는 분기를 나타낼 때 써요.'],
  ['Record', 'Record<', 'Record<Key, Value>', '키와 값 타입을 정한 객체 타입을 만들어요.'],
  ['ReactNode', 'ReactNode', 'ReactNode 타입', '컴포넌트의 children처럼 React가 표시할 수 있는 내용의 타입이에요.'],
];
const valueText = value => typeof value === 'string' ? value : JSON.stringify(value);
const metricText = metric => metric?.total ? `${metric.passed} / ${metric.total} (${Math.round(metric.rate * 100)}%)` : '아직 기록 없음';
const sourceOf = variant => variant.referenceSource ?? variant.source ?? '';

// The view owns DOM state only. Attempts, evidence, drafts and review dates live in recovery-progress.
export async function createRecoveryView({ root, storage, namespace = 'js-edu', onVisibility = () => {}, onRoute = () => {} }) {
  const data = await loadRecoveryData();
  const progress = createRecoveryProgress(storage, namespace);
  const developerEnglish = createDeveloperEnglish(storage, namespace);
  let englishResult = null;
  const exercises = allRecoveryExercises(data.lessons);
  const graderById = new Map(data.lessons.flatMap(lesson => lesson.variants.map(variant => [variant.exercise.id, variant.grader])));
  const loadGrader = async exercise => structuredClone(graderById.get(exercise.id));
  const bodyRunner = createBrowserRunner({ exercises: exercises.filter(exercise => exercise.runner.kind === 'function-body' && !exercise.hostRequirements?.includes('browser-dom')), loadGrader });
  const moduleRunner = createModuleRunner({ exercises: exercises.filter(exercise => exercise.runner.kind === 'module-files'), loadGrader });
  const domRunner = createDomRunner({ exercises: exercises.filter(exercise => exercise.hostRequirements?.includes('browser-dom')), loadGrader });
  let lesson = null, variant = null, attempt = null, phase = null, sequence = null, sequenceIndex = 0, learningStageId = null;
  let composing = false, result = null, running = false, generation = 0, detachEditor = () => {}, guideIndex = -1;
  let selectedTrackId = data.catalog.tracks?.[0]?.id || 'javascript';
  const get = selector => root.querySelector(selector);
  const variants = item => item.variants;
  const runnerFor = item => item.exercise.hostRequirements?.includes('browser-dom') ? domRunner : item.exercise.runner.kind === 'module-files' ? moduleRunner : bodyRunner;
  const statusNotice = () => {
    const status = progress.status();
    const kind = typeof status === 'string' ? status : status?.status;
    return ['corrupt', 'read-error', 'write-error', 'unavailable'].includes(kind)
      ? '저장 공간에 기록하지 못했습니다. 화면의 초안은 유지됩니다. 기록 내보내기로 보관해 주세요. 손상된 원본은 자동으로 덮어쓰지 않습니다.' : '';
  };
  const track = () => data.catalog.tracks?.find(item => item.id === selectedTrackId) || data.catalog.tracks?.[0];
  const referenceLanguageName = () => selectedTrackId === 'react' ? 'React' : selectedTrackId === 'typescript' ? 'TypeScript' : 'JavaScript';
  const trackForLesson = id => data.catalog.tracks?.find(item => item.stageIds.some(stageId => data.catalog.learningStages.find(stage => stage.id === stageId)?.lessonIds.includes(id)));
  const trackStages = () => { const current = track(); return data.catalog.learningStages.filter(stage => current?.stageIds.includes(stage.id)); };
  const trackLessons = () => data.lessons.filter(item => trackStages().some(stage => stage.lessonIds.includes(item.id)));
  const setRoute = () => {
    progress.saveRoute({ track: selectedTrackId, ...(lesson ? { lesson: lesson.id } : {}), ...(variant ? { variant: variant.id } : {}), ...(phase ? { assessment: phase } : {}) });
    onRoute({ path: 'recovery', recoveryLesson: lesson?.id || null, recoveryVariant: variant?.id || null, recoveryPhase: phase || null });
  };
  const show = () => { root.hidden = false; onVisibility(true); };
  const cancel = () => { generation++; running = false; void bodyRunner.cancel(); void moduleRunner.cancel(); void domRunner.cancel(); detachEditor(); };
  const saveDraft = () => {
    const input = get('#recovery-code');
    if (input && lesson && variant) progress.saveDraft(lesson, variant, input.value);
  };
  const saveLabel = () => {
    const node = get('#recovery-save');
    if (node) node.textContent = statusNotice() || '이 기기에 저장됨';
  };
  const welcome = () => {
    saveDraft(); cancel(); lesson = variant = null; phase = null; show();
    const savedRoute = progress.snapshot().lastRoute || {};
    const activeTrack = track();
    const trackButtons = (data.catalog.tracks || []).map(item => `<button class="${item.id === selectedTrackId ? 'primary-button' : 'secondary-button'}" data-course-track="${escape(item.id)}" aria-pressed="${item.id === selectedTrackId}">${escape(item.title)}</button>`).join('');
    const stageButtons = trackStages().map(stage => `<button class="secondary-button" data-start-stage="${escape(stage.id)}">${escape(stage.title)} 시작 · ${escape(stage.description)}</button>`).join('');
    const resumeButton = data.lessons.some(item => item.id === savedRoute.lesson)
      ? `<button class="plain-button" data-action="resume">마지막 수업 이어하기</button>` : '';
    root.innerHTML = `<section class="recovery-welcome"><p class="section-eyebrow">학습 트랙 선택</p><h1 tabindex="-1">무엇을 배울까요?</h1><p>${escape(activeTrack?.description || '')}</p><div class="recovery-entry-actions" aria-label="학습 트랙">${trackButtons}</div><h2>${escape(activeTrack?.title || '')} · 1~5단계</h2><div class="recovery-entry-actions">${selectedTrackId === 'javascript' ? '<button class="primary-button" data-action="diagnose">기초 1단계 짧은 진단</button>' : ''}${stageButtons}${resumeButton}<button class="secondary-button" data-action="english-open">개발 영어 3분 연습</button><button class="plain-button" data-action="exit">기존 과정 계속</button></div>${['react','typescript'].includes(selectedTrackId) ? `<p class="code-note">${escape(activeTrack.title)} 예제를 출처와 함께 보여 주고 입력을 비교해요. 예제 비교는 해당 언어의 실행이나 정답 검증을 뜻하지 않아요.</p>` : '<p class="code-note">예측·따라쓰기·수정·독립 문제·복습을 한 줄씩 연습해요.</p>'}</section>`;
  };
  const renderEnglish = () => {
    const card = developerEnglish.current();
    if (!card) {
      const score = developerEnglish.score();
      root.innerHTML = `<section class="recovery-welcome"><p class="section-eyebrow">DEVELOPER ENGLISH · 짧게, 자주</p><h1 tabindex="-1">${score.total ? '오늘 연습 끝!' : '오늘 복습할 단어가 없어요'}</h1><p>${score.total ? `오늘은 ${score.total}개 중 ${score.correct}개를 바로 골랐어요. 헷갈린 단어는 내일, 익숙한 단어는 3일·7일 뒤 다시 보여 줄게요.` : '새 단어와 복습 단어를 하루 최대 5개씩 보여 줘요. 다음 복습 날짜에 다시 와 주세요.'}</p><p class="code-note">뜻을 외우기보다 코드에서 어떤 부분을 가리키는지 떠올리는 연습이에요.</p><button class="primary-button" data-action="english-home">학습 트랙으로 돌아가기</button></section>`;
      root.querySelector('h1')?.focus({ preventScroll: true }); return;
    }
    const choices = englishResult ? card.choices.map(([label, correct], index) => `<button class="secondary-button" disabled aria-pressed="${index === englishResult.optionIndex}">${escape(label)}${correct ? ' ✓' : index === englishResult.optionIndex ? ' ← 내가 고른 답' : ''}</button>`).join('') : card.choices.map(([label], index) => `<button class="secondary-button" data-english-answer="${index}">${escape(label)}</button>`).join('');
    const feedback = englishResult ? `<section role="status" class="recovery-feedback"><strong>${englishResult.correct ? '맞았어요!' : '괜찮아, 다시 떠올리는 연습이에요.'}</strong><p><span lang="en">${escape(card.plainEnglish)}</span></p><p>${escape(card.meaning)}</p><p>${escape(card.contrast)}</p></section>` : '<p class="code-note">먼저 코드에서 해당 단어가 가리키는 곳을 골라봐요. 틀려도 괜찮아요.</p>';
    root.innerHTML = `<section class="recovery-welcome"><p class="section-eyebrow">DEVELOPER ENGLISH · 오늘 ${developerEnglish.index + 1} / ${developerEnglish.total}</p><h1 tabindex="-1" lang="en">${escape(card.word)}</h1><p>${escape(card.question)}</p><pre class="syntax-code"><code>${highlightCode(card.example)}</code></pre><div class="recovery-entry-actions" aria-label="뜻 고르기">${choices}</div>${feedback}<div class="recovery-entry-actions">${englishResult ? `<button class="primary-button" data-action="english-next">${developerEnglish.index + 1 < developerEnglish.total ? '다음 단어' : '오늘 연습 마치기'}</button>` : ''}<button class="plain-button" data-action="english-home">학습 트랙으로 돌아가기</button></div></section>`;
    root.querySelector('h1')?.focus({ preventScroll: true });
  };
  const exit = () => { saveDraft(); cancel(); root.hidden = true; onVisibility(false); onRoute({ path: 'legacy', recoveryLesson: null, recoveryVariant: null, recoveryPhase: null }); document.getElementById('lesson-heading')?.focus(); };
  const initialSource = item => item.initialSource ?? item.exercise.editable?.initialBody ?? item.exercise.workspace?.files.find(file => file.editable)?.source ?? '';
  const getDraft = () => {
    const restored = progress.draft(lesson, variant);
    return typeof restored === 'string' ? restored : restored?.source ?? initialSource(variant);
  };
  const select = (selectedLesson, selectedVariant, options = {}) => {
    saveDraft(); cancel(); lesson = selectedLesson; variant = selectedVariant; result = null; guideIndex = -1;
    if (!options.keepSequence) { sequence = null; phase = null; }
    selectedTrackId = trackForLesson(lesson.id)?.id || selectedTrackId;
    learningStageId = recoveryLearningStage(data.catalog, lesson.id).id;
    attempt = progress.startAttempt(lesson, variant);
    show(); render(); setRoute();
    get('#recovery-task-title')?.focus({ preventScroll: true });
  };
  const open = () => {
    const params = new URL(location.href).searchParams;
    const restoredRoute = progress.snapshot().lastRoute || {};
    selectedTrackId = restoredRoute.track || selectedTrackId;
    const explicitLesson = params.get('recoveryLesson');
    if (!explicitLesson) { welcome(); onRoute({ path: 'recovery' }); return; }
    const selectedLesson = data.lessons.find(item => item.id === explicitLesson) || trackLessons()[0] || data.lessons[0];
    const selectedVariant = variants(selectedLesson).find(item => item.id === (params.get('recoveryVariant') || restoredRoute.variant)) || variants(selectedLesson).find(item => item.id === selectedLesson.stages[0]?.variantId) || variants(selectedLesson)[0];
    const savedPhase = params.get('recoveryPhase') || restoredRoute.assessment;
    const savedSequence = data.catalog.assessments?.[savedPhase]?.tasks;
    const savedIndex = savedSequence?.findIndex(item => item.lessonId === selectedLesson.id && item.variantId === selectedVariant.id);
    if (savedIndex >= 0) { phase = savedPhase; sequence = savedSequence; sequenceIndex = savedIndex; }
    select(selectedLesson, selectedVariant, { keepSequence: savedIndex >= 0 });
  };
  const chooseSequence = name => {
    const assessment = data.catalog.assessments?.[name];
    const entries = assessment?.tasks;
    if (!Array.isArray(entries) || !entries.length) { select(data.lessons[0], data.lessons[0].variants[0]); return; }
    sequence = entries; sequenceIndex = 0; phase = name;
    const item = entries[0];
    select(data.lessons.find(lesson => lesson.id === item.lessonId), data.lessons.find(lesson => lesson.id === item.lessonId).variants.find(variant => variant.id === item.variantId), { keepSequence: true });
  };
  const next = () => {
    if (sequence) {
      const item = sequence[++sequenceIndex];
      if (item) { const nextLesson = data.lessons.find(lesson => lesson.id === item.lessonId); select(nextLesson, nextLesson.variants.find(variant => variant.id === item.variantId), { keepSequence: true }); return; }
      const completedPhase = phase;
      sequence = null; phase = null;
      const completed = progress.snapshot().attempts.filter(item => item.completedAt && data.catalog.assessments[completedPhase].tasks.some(task => task.lessonId === item.lessonId && task.variantId === item.variantId));
      const needsPractice = completed.find(item => item.outcome !== 'passed' || item.assistanceMode === 'assisted');
      const recommended = data.lessons.find(item => item.id === needsPractice?.lessonId) || data.lessons[0];
      renderSummary(`작성 기준 문제 3개를 마쳤어요. 실행 결과와 도움 사용을 기록했어요. 추천 시작: ${recommended.title}. 원하는 수업을 바로 골라도 좋아요.`); return;
    }
    const stageIndex = lesson.stages.findIndex(stage => stage.variantId === variant.id);
    const nextStage = lesson.stages[stageIndex + 1];
    if (nextStage) { select(lesson, lesson.variants.find(item => item.id === nextStage.variantId)); return; }
    renderSummary('이번 미니수업을 마쳤어요. 다음 수업으로 이어가거나 여기서 쉬어도 좋아요.');
  };
  const attemptId = () => typeof attempt === 'string' ? attempt : attempt?.attemptId;
  const guidance = () => {
    const text = get('#recovery-code')?.value ?? '';
    const guide = variant?.exercise.runner.kind === 'reference-typing'
      ? { whole: sourceOf(variant), lines: sourceOf(variant).split(/\r?\n/u).filter(line => line.trim()) }
      : sourceGuide(sourceOf(variant));
    if (!guide) return null;
    const step = variant.exercise.runner.kind === 'reference-typing'
      ? referenceTypingStep(guide.lines, text) : guideStep(guide.lines, text);
    return { guide, step };
  };
  const referenceTypingStep = (lines, text) => {
    const expected = lines.map(line => line.trim());
    const actual = String(text ?? '').split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
    let index = 0;
    while (index < expected.length && index < actual.length && expected[index] === actual[index]) index++;
    return { index: index === expected.length && actual.length === expected.length ? expected.length : index,
      total: expected.length, line: expected[index] || '', complete: index === expected.length && actual.length === expected.length };
  };
  const updateGuide = () => {
    if (variant?.kind !== 'guided' || composing) return;
    const current = guidance();
    if (!current) return;
    const { guide, step } = current;
    const previous = guideIndex;
    guideIndex = step.index;
    const start = Math.max(0, step.index - 2), end = Math.min(guide.lines.length, step.index + 2);
    get('#recovery-context').innerHTML = guide.lines.slice(start, end).map((line, index) => `<span class="recovery-code-line${start + index === step.index ? ' active' : ''}">${highlightCode(line)}</span>`).join('');
    const block = currentBlock(guide, step);
    get('#recovery-meaning').textContent = step.complete ? (variant.exercise.runner.kind === 'reference-typing' ? '따라쓰기 단계 완료. 예제와 비교해요.' : '따라쓰기 단계 완료. 실행으로 동작을 확인해요.') : block?.meaning || '강조된 코드 조각을 같은 위치에 입력해요.';
    get('#recovery-why').textContent = block?.why && block.why !== block.meaning ? block.why : '';
    get('#recovery-misconception').textContent = block?.misconception && block.misconception !== block.meaning && block.misconception !== block.why ? block.misconception : '';
    get('#recovery-guide-count').textContent = step.complete ? '따라쓰기 단계 완료' : `현재 조각 ${step.index + 1} / ${step.total}`;
    if (previous !== guideIndex) get('#recovery-announcement').textContent = step.complete ? '따라쓰기 단계 완료' : `다음 코드 조각 ${step.index + 1}`;
  };
  const learningStage = () => trackStages().find(item => item.id === learningStageId) || recoveryLearningStage(data.catalog, lesson?.id);
  const stagePicker = () => `<label class="recovery-stage-picker">${escape(track()?.title || '학습')} 단계 <select id="recovery-learning-stage">${trackStages().map(item => `<option value="${escape(item.id)}"${item.id === learningStage().id ? ' selected' : ''}>${escape(item.title)} · ${item.lessonIds.length}강</option>`).join('')}</select></label>`;
  const currentBlock = (guide, step) => {
    let offset = 0, activeOffset = 0;
    const source = sourceOf(variant);
    for (let i = 0; i <= Math.min(step.index, guide.lines.length - 1); i++) {
      activeOffset = source.indexOf(guide.lines[i], offset);
      if (activeOffset < 0) return variant.blocks?.[Math.min(step.index, variant.blocks.length - 1)];
      offset = activeOffset + guide.lines[i].length;
    }
    const lineNumber = source.slice(0, activeOffset).split('\n').length;
    return variant.blocks?.find(block => block.sourceRange.startLine <= lineNumber && block.sourceRange.endLine >= lineNumber);
  };
  const invocationCard = (item, predict) => {
    const invocation = item.invocation;
    if (!invocation) return '';
    return `<section class="recovery-invocation" aria-label="실제 입력과 호출"><p class="recovery-input-type">${escape(invocation.inputsDescription)}</p><p class="recovery-call-label">호출${predict ? ' · 반환값을 예상해요' : ' → 기대 반환값'}</p><pre class="syntax-code"><code>${highlightCode(invocation.call)}${predict ? '' : `<span class="recovery-result-arrow"> → </span>${highlightCode(JSON.stringify(invocation.expected), 'json')}`}</code></pre>${!predict && invocation.afterCall ? `<details><summary>실행 뒤 원본 확인</summary><pre>${escape(JSON.stringify(invocation.afterCall, null, 2))}</pre></details>` : ''}</section>`;
  };
  const render = () => {
    detachEditor();
    const guided = variant.kind === 'guided', predict = variant.kind === 'predict';
    const draft = getDraft();
    const group = learningStage();
    const available = data.lessons.filter(item => group.lessonIds.includes(item.id));
    const title = variant.prompt || variant.title;
    const secondary = variant.instructions || variant.description;
    root.innerHTML = `<section class="recovery-shell">
      <div class="recovery-toolbar">${stagePicker()}<label>미니수업 <select id="recovery-lesson">${available.map(item => `<option value="${escape(item.id)}"${item.id === lesson.id ? ' selected' : ''}>${data.catalog.lessons.find(entry => entry.id === item.id).order}. ${escape(item.title)}</option>`).join('')}</select></label><button class="plain-button" data-action="summary">기록·복습</button><button class="plain-button" data-action="exit">기존 과정</button></div>
      <div class="recovery-stagebar" aria-label="수업 안의 연습">${lesson.stages.map(stage => `<button class="recovery-stage" data-variant="${escape(stage.variantId)}" aria-pressed="${stage.variantId === variant.id}">${escape(stage.title || labels[stage.kind] || stage.kind)}${!stage.title && lesson.stages.filter(item => item.kind === stage.kind).length > 1 ? ' ' + (lesson.stages.filter(item => item.kind === stage.kind).findIndex(item => item.id === stage.id) + 1) : ''}</button>`).join('')}</div>
      <header class="recovery-task-header">${phase ? `<p class="recovery-assessment-note">기초 1단계 · ${escape(data.catalog.assessments[phase].title)} · ${sequenceIndex + 1} / ${sequence.length}</p>` : ''}<h1 id="recovery-task-title" tabindex="-1">${escape(title)}</h1></header>
      <div class="recovery-workbench">
        <section class="recovery-question-pane" aria-label="문제와 입력">
          ${invocationCard(variant, predict)}
          ${variant.exampleSourceUrl ? `<details class="recovery-block-details"${predict ? '' : ' open'}><summary>${escape(referenceLanguageName())} 예제${predict ? ' 출처' : ' · 보고 입력하기'}</summary>${predict ? '' : `<pre class="syntax-code"><code>${highlightCode(variant.exampleSource)}</code></pre>`}<a href="${escape(variant.exampleSourceUrl)}" target="_blank" rel="noopener noreferrer">공식 문서에서 더 읽기</a><p>${escape(variant.exampleAttribution || `${referenceLanguageName()} 공식 문서 참고`)}</p></details>` : ''}
          ${predict ? `<pre class="syntax-code recovery-example" tabindex="0"><code>${highlightCode(variant.source || sourceOf(variant))}</code></pre><label for="recovery-answer">${escape(variant.prediction?.question && variant.prediction.question.trim() !== title.trim() ? variant.prediction.question : '예상한 반환값')}</label><input id="recovery-answer" autocomplete="off" spellcheck="false" placeholder="숫자·문자열·배열 등">` : guided ? `<p id="recovery-guide-count" class="recovery-chip"></p><pre class="recovery-example" tabindex="0"><code id="recovery-context"></code></pre><p id="recovery-meaning" class="recovery-meaning"></p><details class="recovery-block-details"><summary>이 조각이 필요한 이유</summary><p id="recovery-why"></p><p id="recovery-misconception" class="code-note"></p></details>` : `${secondary && secondary.trim() !== title.trim() ? `<p class="recovery-meaning">${escape(secondary)}</p>` : ''}`}
          <div class="recovery-help"><button class="plain-button" data-action="hint">힌트</button>${!predict && !guided ? '<button class="plain-button" data-action="example">풀이 보기 · 도움 기록</button>' : ''}<p id="recovery-hint"></p><pre id="recovery-help-example" class="syntax-code" tabindex="0" hidden></pre></div>
        </section>
        ${predict ? '' : `<section class="recovery-editor-pane"><label for="recovery-code">${variant.exercise.runner.kind === 'module-files' ? '함수 전체 작성 · main.mjs' : variant.exercise.runner.kind === 'reference-typing' ? `${escape(referenceLanguageName())} 예제 직접 입력` : '함수 안쪽 작성'}</label>${variant.exercise.workspace?.files.some(file => !file.editable) ? `<details class="recovery-editing-help"><summary>함께 읽을 파일 보기</summary>${variant.exercise.workspace.files.filter(file => !file.editable).map(file => `<h3>${escape(file.path)}</h3><pre class="syntax-code"><code>${highlightCode(file.source)}</code></pre>`).join('')}</details>` : ''}${variant.exercise.editable?.prefix ? `<pre class="recovery-wrapper syntax-code">${highlightCode(variant.exercise.editable.prefix)}</pre>` : ''}<div class="code-input"><pre class="code-mirror" aria-hidden="true"><code></code></pre><textarea id="recovery-code" data-language="${selectedTrackId === 'typescript' ? 'typescript' : 'javascript'}" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off" rows="7" aria-describedby="recovery-editor-help" maxlength="100000"></textarea></div>${variant.exercise.editable?.suffix ? `<pre class="recovery-wrapper syntax-code">${highlightCode(variant.exercise.editable.suffix)}</pre>` : ''}<details id="recovery-editor-help" class="recovery-editing-help"><summary>입력 도움·단축키</summary><p>Tab 자동완성 · Esc 닫기 · Ctrl/⌘ Enter 확인. 붙여넣기와 문법 도움은 사용할 수 있어요. 정답 힌트나 풀이를 열면 도움 받은 시도로 기록해요.</p><p>따라쓰기의 강조 조각은 입력에 맞춰 바뀌어요. 타자 속도는 코드 이해와 따로 봐요.</p></details></section>`}
      </div>
      <div class="recovery-actions"><button id="recovery-check" class="primary-button" data-action="check">${predict ? '예측 확인' : variant.exampleSourceUrl ? '예제와 비교' : '실행해서 확인'}</button><button id="recovery-next" class="secondary-button" data-action="next" hidden>다음으로</button><button class="plain-button" data-action="skip">건너뛰기</button></div>
      <div id="recovery-feedback" class="recovery-feedback" role="status"></div><p id="recovery-save" class="save-status"></p><p id="recovery-announcement" class="sr-only" role="status" aria-live="polite"></p>
    </section>`;
    const input = get('#recovery-code');
    if (input) { input.value = draft; detachEditor = attachCodeEditor(input, { entries: selectedTrackId === 'typescript' ? typescriptEditorEntries : [] }); }
    updateGuide(); saveLabel();
  };
  const complete = (outcome, details = {}) => {
    progress.completeAttempt(attemptId(), { outcome, ...details });
    saveLabel();
  };
  const check = async () => {
    if (running || composing || !lesson || !variant || !get('#recovery-check')) return;
    const selectedLesson = lesson, selectedVariant = variant, selectedAttempt = attemptId();
    const text = variant.kind === 'predict' ? sourceOf(variant) : get('#recovery-code').value;
    const answer = get('#recovery-answer')?.value;
    if (variant.kind === 'predict' && !answer?.trim()) { get('#recovery-feedback').textContent = '예상한 결과를 먼저 입력해 보세요.'; get('#recovery-answer').focus(); return; }
    if (variant.kind === 'guided' && !guidance()?.step.complete) { get('#recovery-feedback').textContent = '현재 조각부터 이어 써요. 따라쓰기 판정과 실행 검사는 따로 확인해요.'; return; }
    if (variant.kind !== 'predict') {
      if (variant.exercise.runner.kind !== 'reference-typing') {
        const analysis = analyzeRecoverySource(variant, text);
        if (analysis.status !== 'valid') {
          get('#recovery-feedback').textContent = analysis.message;
          if (analysis.status !== 'unsupported') {
            complete(analysis.status === 'structure-mismatch' ? 'checks-failed' : analysis.status);
            attempt = progress.startAttempt(lesson, variant);
          }
          return;
        }
      }
    }
    if (selectedVariant.exercise.runner.kind === 'reference-typing') {
      const sourceFingerprint = await fingerprintSource(text);
      const predictionCorrect = selectedVariant.kind === 'predict'
        ? predictionMatches(answer, selectedVariant.prediction.answer) : undefined;
      if (selectedVariant.kind === 'predict') {
        progress.completeAttempt(selectedAttempt, { predictionCorrect });
        get('#recovery-feedback').textContent = `${predictionCorrect ? '예측이 예제 결과와 같아요.' : '예측 결과를 공식 예제와 비교해 봐요.'} 예제 결과: ${valueText(selectedVariant.invocation.expected)}. ${referenceLanguageName()} 코드는 이 연습에서 실행하지 않았어요.`;
        get('#recovery-next').hidden = false;
      } else {
        const normalize = value => String(value ?? '').split(/\r?\n/u).map(line => line.trim()).filter(Boolean).join('\n');
        const matched = normalize(text) === normalize(selectedVariant.referenceSource);
        progress.completeAttempt(selectedAttempt, { outcome: matched ? 'reference-matched' : 'checks-failed', sourceFingerprint });
        get('#recovery-feedback').textContent = matched
          ? `공식 예제의 코드 줄을 모두 입력했어요. 이 기록은 ${referenceLanguageName()} 실행 검사가 아니라 예제 입력 완료예요.`
          : '아직 예제와 다른 줄이 있어요. 다음 강조 조각과 위 코드를 대조해 보세요.';
        get('#recovery-next').hidden = !matched;
      }
      get('#recovery-check').textContent = '다시 비교';
      attempt = progress.startAttempt(lesson, variant);
      saveLabel();
      return;
    }
    saveDraft();
    const token = ++generation;
    running = true; get('#recovery-check').disabled = true; get('#recovery-feedback').textContent = '격리된 실행기에서 확인하고 있어요…';
    try {
      const source = recoverySource(selectedVariant, text);
      const sourceFingerprint = await fingerprintSource(source);
      const runner = runnerFor(selectedVariant);
      const environment = await runner.getEnvironment({ exerciseId: selectedVariant.exercise.id });
      const identity = recoveryContext(selectedLesson, selectedVariant);
      const response = await runner.submit({ ...identity, requestId: crypto.randomUUID(), source, sourceFingerprint });
      if (token !== generation || lesson !== selectedLesson || variant !== selectedVariant) return;
      result = response;
      const passed = response.status === 'success' && response.checks?.length > 0 && response.checks.every(check => check.passed);
      const predictionCorrect = selectedVariant.kind === 'predict' ? predictionMatches(answer, selectedVariant.prediction.answer) : undefined;
      progress.completeAttempt(selectedAttempt, { outcome: passed ? 'passed' : ({ 'compilation-error': 'syntax-error', 'infrastructure-error': 'environment-error', timeout: 'runtime-error' }[response.status] || response.status), predictionCorrect,
        submission: { identity, result: response }, sourceFingerprint, environmentFingerprint: environment.environmentFingerprint });
      const feedback = get('#recovery-feedback');
      if (selectedVariant.kind === 'predict' && passed) {
        feedback.textContent = `${predictionCorrect ? '예측과 같아요.' : '예상과 비교해 봐요.'} 실제 결과: ${valueText(response.checks[0].actual)}. ${selectedVariant.prediction.explanation || ''}`;
      } else if (passed) feedback.textContent = selectedVariant.kind === 'guided' ? '따라쓰기 · 실행 확인 완료' : attempt.assistanceMode === 'independent' ? '검사 통과 · 도움 없이 해결' : '검사 통과 · 도움 받아 해결';
      else {
        const failed = response.checks?.find(check => !check.passed);
        const messages = { 'compilation-error': '문법을 확인해요.', 'runtime-error': '실행 중 오류가 났어요.', 'timeout': '반복 조건을 확인해요.', 'infrastructure-error': '실행 환경을 연결하지 못했어요. 학습 실패로 세지 않아요.', 'checks-failed': '목표와 결과를 비교해 봐요.' };
        feedback.textContent = `${messages[response.status] || '현재 코드를 다시 확인해요.'} ${failed ? `${failed.label}: 기대 ${valueText(failed.expected)}, 실제 ${valueText(failed.actual) ?? failed.error}` : response.compilerOutput || response.stderr || ''}`;
      }
      get('#recovery-next').hidden = !passed && selectedVariant.kind !== 'predict';
      get('#recovery-check').textContent = passed ? '다시 확인' : '다시 실행해서 확인';
      // A retry is a separate attempt; first responses remain immutable.
      attempt = progress.startAttempt(lesson, variant);
      saveLabel();
    } catch (error) { if (token === generation) get('#recovery-feedback').textContent = `실행 환경을 확인해 주세요. ${error.message}`; }
    finally { if (token === generation) { running = false; get('#recovery-check').disabled = false; } }
  };
  const renderSummary = (message = '') => {
    saveDraft(); cancel(); show();
    const due = progress.due(trackLessons());
    const snapshot = progress.snapshot();
    const metrics = snapshot.metrics || {};
    const group = learningStage();
    const available = trackLessons().filter(item => group.lessonIds.includes(item.id));
    const trackItems = trackLessons();
    const following = lesson && trackItems[trackItems.indexOf(lesson) + 1];
    const referenceMatches = snapshot.attempts.filter(item => trackItems.some(entry => entry.id === item.lessonId) && item.outcome === 'reference-matched').length;
    const learningNote = ['react','typescript'].includes(selectedTrackId)
      ? `<p>예제 코드 줄 입력 확인: ${referenceMatches}회. ${escape(referenceLanguageName())} 실행 검사나 실력 통과 기록은 아니에요.</p>`
      : '<p>각 개념의 서로 다른 새 문제 2개를 도움 없이 통과하면 ‘혼자 해결 경험’, 적어도 다음 날 다른 변형을 통과하면 ‘다른 날 다시 해결’로 기록해요. 영구 숙달을 뜻하지 않아요.</p>';
    root.innerHTML = `<section class="recovery-shell recovery-summary"><div class="recovery-toolbar"><h1 tabindex="-1">${escape(track()?.title || '')} 학습 기록</h1>${stagePicker()}<button class="plain-button" data-action="exit">기존 과정</button></div>${message ? `<p role="status">${escape(message)}</p>` : ''}${learningNote}${following ? `<button class="primary-button" data-open-lesson="${escape(following.id)}">다음 수업 ${data.catalog.lessons.find(item => item.id === following.id).order}. ${escape(following.title)}</button>` : ''}<div class="recovery-summary-grid">${available.map((item, index) => { const summary = progress.summary(item); return `<article><h2>${data.catalog.lessons.find(entry => entry.id === item.id).order}. ${escape(item.title)}</h2><p>${escape(summary.label || summary.state || JSON.stringify(summary))}</p><button class="secondary-button" data-open-lesson="${escape(item.id)}">이 수업 연습</button><button class="plain-button" data-review-lesson="${escape(item.id)}">다른 변형 복습</button></article>`; }).join('')}</div>${due.length ? `<button class="primary-button" data-review-lesson="${escape(due[0].lessonId)}">오늘 추천 복습 1개 열기</button>` : ''}<p>${due.length ? '오늘 추천 복습 1개가 있어요. 한 개 복습한 뒤 새 미니수업 하나로 시작해 보세요.' : '지금 밀린 복습은 없어요. 오늘은 새 수업 하나로 시작해도 좋아요.'}</p>${selectedTrackId === 'javascript' ? '<details><summary>기초 1단계(1~6) 기준 문제</summary><div class="recovery-toolbar"><button class="secondary-button" data-assessment="baseline">처음 기준 문제 3개</button><button class="secondary-button" data-assessment="post">기초 1단계 뒤 문제 3개</button><button class="secondary-button" data-assessment="day">다음 날 문제 3개</button><button class="secondary-button" data-assessment="week">일주일 뒤 문제 3개</button></div><p class="code-note">문제 난도가 완전히 같지는 않아요. 전후 비율은 개인 학습의 신호이며 일반적 효과의 증명이 아니에요.</p></details>' : ''}<details><summary>로컬 기록·초안 내보내기 / 가져오기</summary><p>회복 경로 기록만 다룹니다. 기존 과정 기록은 그대로 보존해요.</p><button class="secondary-button" data-action="export">기록 내보내기</button><label>기록 JSON 가져오기 <input id="recovery-import" type="file" accept="application/json,.json"></label><button class="plain-button" data-action="reset">회복 기록 초기화</button><p id="recovery-data-feedback" role="status"></p></details>${selectedTrackId === 'javascript' ? `<details><summary>첫 예측·독립 해결·도움 사용 기록 보기</summary><dl id="recovery-metrics"><dt>처음 예측한 결과</dt><dd>${metricText(metrics.firstPrediction)}</dd><dt>새 변형 첫 시도에서 혼자 통과</dt><dd>${metricText(metrics.firstIndependent)}</dd><dt>정답 도움을 사용한 시도</dt><dd>${metricText(metrics.answerHelp)}</dd><dt>다른 날 새 변형 첫 시도 통과</dt><dd>${metricText(metrics.firstDelayed)}</dd></dl><p>키 입력 전체는 모으지 않아요. 기록은 이 기기에 남아요.</p></details>` : ''}<p class="save-status">${escape(statusNotice())}</p></section>`;
    root.querySelector('h1')?.focus({ preventScroll: true });
  };
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.courseTrack) { selectedTrackId = button.dataset.courseTrack; phase = null; sequence = null; welcome(); return; }
    if (button.dataset.englishAnswer !== undefined) { englishResult = developerEnglish.answer(Number(button.dataset.englishAnswer)); renderEnglish(); return; }
    if (button.dataset.variant) { select(lesson, lesson.variants.find(item => item.id === button.dataset.variant)); return; }
    if (button.dataset.startStage) {
      const stage = trackStages().find(item => item.id === button.dataset.startStage);
      const first = data.lessons.find(item => item.id === stage?.lessonIds[0]);
      if (first) { selectedTrackId = trackForLesson(first.id)?.id || selectedTrackId; select(first, first.variants.find(item => item.id === first.stages[0].variantId)); }
      return;
    }
    if (button.dataset.assessment) { chooseSequence(button.dataset.assessment); return; }
    if (button.dataset.openLesson || button.dataset.reviewLesson) {
      const nextLesson = data.lessons.find(item => item.id === (button.dataset.openLesson || button.dataset.reviewLesson));
      const nextReviewId = progress.recommendReview(nextLesson) || nextLesson.reviewVariants[0];
      const item = button.dataset.reviewLesson ? nextLesson.variants.find(item => item.id === nextReviewId) : nextLesson.variants.find(item => item.id === nextLesson.stages[0].variantId);
      select(nextLesson, item); return;
    }
    switch (button.dataset.action) {
      case 'exit': exit(); break;
      case 'english-open': { saveDraft(); cancel(); lesson = variant = null; phase = null; englishResult = null; developerEnglish.start(); renderEnglish(); break; }
      case 'english-next': { if (developerEnglish.next()) englishResult = null; renderEnglish(); break; }
      case 'english-home': englishResult = null; welcome(); break;
      case 'resume': {
        const saved = progress.snapshot().lastRoute || {};
        const savedLesson = data.lessons.find(item => item.id === saved.lesson);
        const savedVariant = savedLesson?.variants.find(item => item.id === saved.variant);
        if (savedLesson && savedVariant) { selectedTrackId = trackForLesson(savedLesson.id)?.id || selectedTrackId; select(savedLesson, savedVariant); }
        break;
      }
      case 'diagnose': if (selectedTrackId === 'javascript') chooseSequence('baseline'); break;
      case 'check': void check(); break;
      case 'next': next(); break;
      case 'skip': complete('skipped'); next(); break;
      case 'summary': renderSummary(); break;
      case 'hint': {
        const level = Math.min((attempt?.hintLevel || 0) + 1, variant.hints?.length || 1);
        attempt = progress.help(attemptId(), { hintLevel: level });
        get('#recovery-hint').textContent = variant.hints?.[level - 1] || variant.blocks?.[0]?.misconception || '요구하는 결과와 return 뒤의 값을 비교해 보세요.';
        break;
      }
      case 'example': {
        attempt = progress.help(attemptId(), { exampleViewed: true });
        const example = get('#recovery-help-example'); example.hidden = false;
        example.innerHTML = highlightCode(variant.helpExample || sourceOf(variant));
        get('#recovery-hint').textContent = '이번 시도는 도움 받은 해결로 기록해요. 초안에는 자동으로 넣지 않아요.'; break;
      }
      case 'export': {
        const exported = progress.exportData();
        const blob = new Blob([typeof exported === 'string' ? exported : JSON.stringify(exported, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob), anchor = document.createElement('a'); anchor.href = url; anchor.download = `javascript-recovery-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); break;
      }
      case 'reset': {
        if (confirm('회복 경로의 초안과 시도 기록을 초기화할까요? 기존 과정 기록은 유지됩니다. 먼저 내보내기로 보관할 수 있어요.')) { try { progress.reset(); renderSummary('회복 경로 기록을 초기화했어요.'); } catch (error) { get('#recovery-data-feedback').textContent = error.message; } } break;
      }
    }
  });
  root.addEventListener('change', async event => {
    if (event.target.id === 'recovery-learning-stage') {
      learningStageId = event.target.value;
      if (root.querySelector('.recovery-summary')) renderSummary();
      else { const first = data.lessons.find(item => item.id === learningStage().lessonIds[0]); select(first, first.variants.find(item => item.id === first.stages[0].variantId)); }
    }
    if (event.target.id === 'recovery-lesson') { const selected = data.lessons.find(item => item.id === event.target.value); select(selected, selected.variants.find(item => item.id === selected.stages[0].variantId)); }
    if (event.target.id === 'recovery-import') {
      try { const file = event.target.files[0]; if (!file || file.size > 5_000_000) throw new Error('5MB 이하의 기록 JSON을 선택해 주세요.'); progress.importData(await file.text()); renderSummary('회복 기록을 가져왔어요.'); }
      catch (error) { get('#recovery-data-feedback').textContent = `가져오지 못했어요. ${error.message}`; }
    }
  });
  root.addEventListener('compositionstart', event => { if (event.target.id === 'recovery-code') composing = true; });
  root.addEventListener('compositionend', event => { if (event.target.id === 'recovery-code') { composing = false; saveDraft(); updateGuide(); } });
  root.addEventListener('input', event => {
    if (event.target.id !== 'recovery-code') return;
    result = null; generation++; running = false;
    get('#recovery-check').disabled = false; get('#recovery-next').hidden = true; get('#recovery-feedback').textContent = '';
    if (!composing && !event.isComposing) { saveDraft(); updateGuide(); saveLabel(); }
  });
  root.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.isComposing && !composing) { event.preventDefault(); void check(); }
    if (event.target.id === 'recovery-answer' && event.key === 'Enter' && !event.isComposing) { event.preventDefault(); void check(); }
  });
  window.addEventListener('pagehide', saveDraft);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveDraft(); });
  return Object.freeze({ open, welcome, exit, summary: renderSummary, save: saveDraft, hasUnsaved: () => progress.status().dirty });
}
