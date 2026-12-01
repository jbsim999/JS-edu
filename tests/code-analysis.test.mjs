import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCode, astIdentity, parserIdentity } from '../web/features/code-analysis.mjs';
import { explainGuideLine, functionGuide, guideStep, sourceGuide } from '../web/features/guided-coding.mjs';

test('the offline strict parser has a pinned version and rejects recovered syntax', () => {
  assert.equal(parserIdentity.version, '8.15.0');
  assert.equal(analyzeCode('const value = ;').status, 'syntax-error');
  assert.equal(analyzeCode('function f() {').status, 'incomplete');
  assert.equal(analyzeCode('const text = "unfinished').status, 'incomplete');
});

test('an authored body is parsed in a complete function wrapper', () => {
  assert.equal(analyzeCode('return value;', { context: 'function-body' }).status, 'valid');
  assert.equal(analyzeCode('return value;').status, 'syntax-error');
  assert.notDeepEqual(astIdentity(analyzeCode('return\nvalue', { context: 'function-body' }).ast),
    astIdentity(analyzeCode('return value', { context: 'function-body' }).ast));
});

test('guide rejects merged identifiers, comments and ignored leading statements', () => {
  const lines = ['const value = 1;', 'return value;'];
  for (const input of ['constvalue=1;\nreturn value;', '/*\nconst value = 1;\nreturn value;\n*/',
    'throw new Error("oops");\nconst value = 1;\nreturn value;',
    'different();\nconst value = 1;\nreturn value;']) {
    assert.equal(guideStep(lines, input).index, 0, input);
  }
  assert.equal(guideStep(lines, 'const value = 1;\nreturn value;\nthrow 1;').complete, false);
});

test('guide accepts harmless formatting and equal quote values but preserves string contents', () => {
  const lines = ["const names = ['A', 'B'];", 'return names;'];
  assert.equal(guideStep(lines, 'const names=["A","B"]\nreturn names').complete, true);
  assert.equal(guideStep(["const name = 'A B';"], 'const name = "AB"').complete, false);
  assert.equal(guideStep(["const name = 'A B';"], 'const name = "A B"').complete, true);
});

test('regex, comments and template literals are parsed with their actual contexts', () => {
  for (const code of ['const pattern = /https?:\\/\\//;', 'const text = `// ${1 + 2}`;',
    'const text = `line\n\n// kept\n${"}"}`;']) {
    const guide = sourceGuide(code);
    assert.ok(guide, code);
    assert.equal(guideStep(guide.lines, code).complete, true, code);
  }
  const guide = sourceGuide('const value = 1; /* opening\n code in comment\n */\nreturn value;');
  assert.equal(guideStep(guide.lines, 'const value = 1;\nreturn value;').complete, true);
  assert.equal(sourceGuide('/*\nconst value = 1;\n*/'), null);
});

test('ASI is preserved rather than deleting semicolons from strings', () => {
  assert.equal(guideStep(['return value;'], 'return\nvalue;').complete, false);
  assert.equal(guideStep(['return', 'value;'], 'return value;').complete, false);
  assert.equal(guideStep(['const value = read();', '[1].forEach(show);'],
    'const value = read()\n[1].forEach(show)').complete, false);
  assert.equal(guideStep(['const a = 1;', 'const b = 2;'], 'const a=1\nconst b=2').complete, true);
});

test('open blocks advance only the exact authored prefix without skipping a wrong line', () => {
  const lines = ['const values = [1, 2];', 'for (const value of values) {', '  use(value);', '}'];
  assert.equal(guideStep(lines, 'const values=[1,2]\nfor(const value of values){').index, 2);
  assert.equal(guideStep(lines, 'const values=[1,2]\nwrong();\nfor(const value of values){').index, 1);
  assert.equal(guideStep(lines, 'const values=[1,2]\nfor(const value of values){\nuse(value)\n}').complete, true);
});

test('function extraction uses AST ranges across regex braces and template interpolations', () => {
  const source = 'function build(value = {}) {\nconst pattern = /}/;\nreturn `${value ? "}" : "{"}//`;\n}\nconsole.log("outside");';
  const guide = functionGuide(source, 'build');
  assert.ok(guide);
  assert.equal(guide.whole.includes('outside'), false);
  assert.equal(guideStep(guide.lines, guide.lines.join('\n')).complete, true);
});

test('closing a callback never invents a map return and catch starts error handling', () => {
  assert.doesNotMatch(explainGuideLine('});'), /map|객체 배열/u);
  assert.match(explainGuideLine('});'), /중괄호.*호출 괄호/u);
  assert.match(explainGuideLine('} catch (error) {'), /오류.*catch 블록.*시작/u);
});

test('ordinary call and the two optional-call positions explain different checks', () => {
  assert.match(explainGuideLine('object.method();'), /자동으로 확인하지 않습니다/u);
  assert.match(explainGuideLine('object?.method();'), /객체가 null.*메서드가 없을 때는 오류/u);
  assert.match(explainGuideLine('object.method?.();'), /메서드가 null.*객체가 없으면 오류/u);
});

test('const array contents, function definition and callback return are distinguished', () => {
  assert.match(explainGuideLine('const values = [];'), /재할당.*배열 내용의 변경까지 막지는/u);
  assert.match(explainGuideLine('const handler = () => {'), /함수 값.*호출할 때 실행/u);
  assert.match(explainGuideLine('return result;'), /가장 안쪽 함수.*콜백/u);
});
