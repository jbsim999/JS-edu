import test from 'node:test';
import assert from 'node:assert/strict';
import { annotateGuide, compactGuideNote, explainGuideLine, functionGuide, guideStep, sourceGuide } from '../web/features/guided-coding.mjs';

test('a worked example becomes only the editable function body, without demo calls', () => {
  const source = `// lesson\nfunction classifyInput(record, key) {\n  const value = record[key];\n  return { value, present: Object.hasOwn(record, key) };\n}\nconsole.log(classifyInput({}, 'x'));`;
  const guide = functionGuide(source, 'classifyInput', 'export function classifyInput(record, key) {\n');
  assert.equal(guide.whole.includes('console.log'), false);
  assert.deepEqual(guide.lines, [
    '  const value = record[key];',
    '  return { value, present: Object.hasOwn(record, key) };',
  ]);
});

test('the guide advances one code line at a time while ignoring harmless formatting and starter comments', () => {
  const lines = ['  const value = record[key];', '  return value;'];
  assert.deepEqual(guideStep(lines, '  // TODO'), { index: 0, total: 2, line: lines[0], complete: false });
  assert.deepEqual(guideStep(lines, `  // TODO\n${lines[0]}`), { index: 1, total: 2, line: lines[1], complete: false });
  assert.equal(guideStep(["const values = ['A', 'B'];"], "const values=['A','B']").complete, true);
  assert.equal(guideStep(["const value = 'A B';"], "const value = 'AB';").complete, false);
  assert.equal(guideStep(lines, lines.join('\n')).complete, true);
});

test('strings and comments containing braces do not truncate a guided function', () => {
  const source = `async function build(value = {}) {\n  const text = "}"; // { ignored\n  /* } ignored */\n  return { value, text };\n}\nconsole.log('outside');`;
  const guide = functionGuide(source, 'build');
  assert.match(guide.whole, /return \{ value, text \};/u);
  assert.equal(guide.whole.includes('outside'), false);
});

test('common JavaScript lines receive short reading explanations beside the code', () => {
  assert.match(explainGuideLine("  const language = ['Promise', 'Map'];"), /const는 이름의 재할당을 막지만 배열 내용의 변경까지 막지는/u);
  assert.doesNotMatch(explainGuideLine("  const node = ['node:fs', 'node:path'];"), /분류|비교할/u);
  assert.match(explainGuideLine('  const value = input;'), /새로 선언.*다른 값을 다시 대입할 수 없습니다/u);
  assert.equal(explainGuideLine("  let layer = 'unknown';"), '`layer`라는 바꿀 수 있는 변수를 새로 선언하고, 초깃값으로 `unknown`을 저장합니다.');
  assert.match(explainGuideLine("  layer = 'web';"), /이미 선언된|값을 오른쪽 값으로 바꿉니다/u);
  assert.equal(explainGuideLine('  return requested.map((name) => {'), '`requested`의 값을 하나씩 꺼내 `name`이라는 이름으로 부르고, 같은 순서의 새 배열을 만들기 시작합니다.');
  assert.equal(explainGuideLine("    if (language.includes(name)) layer = 'language';"), '`language` 목록에 `name`이 있으면, 이미 선언된 `layer`의 값을 `language`으로 바꿉니다.');
  assert.match(explainGuideLine('    return { name, layer, available: provided.includes(name) };'), /제공되는 이름/u);
});

test('the optional whole function places a plain-language comment on each code line', () => {
  const annotated = annotateGuide('export function read(input) {', ['  const value = input;', '  return value;'], '}');
  assert.match(annotated, /const value = input; \/\/ value를 새로 선언하고 오른쪽 값을 처음 값으로 넣습니다\./u);
  assert.match(annotated, /return value; \/\/ 함수 결과 돌려주기/u);
});

test('editor annotations stay on the code line so explanations do not double vertical length', () => {
  assert.equal(compactGuideNote("if (language.includes(name)) layer = 'language';"), 'language에 name이 있으면 layer: language');
  const annotated = annotateGuide('function f() {', ['  const values = [1, 2];', '  return values;'], '}');
  assert.equal(annotated.split('\n').length, 4);
});

test('a whole-file exercise guides only meaningful code lines and explains module syntax', () => {
  const guide = sourceGuide("// fixed note\nimport { readFile } from 'node:fs/promises';\n\nexport async function read(path) {\n  return readFile(path);\n}\n");
  assert.equal(guide.lines.length, 4);
  assert.match(explainGuideLine(guide.lines[0]), /모듈에서/u);
  assert.match(explainGuideLine(guide.lines[1]), /다른 파일에서도/u);
});
