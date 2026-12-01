import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { glossary, beginnerTermTriggers, findTerms, normalizeSearch } from '../web/glossary-data.mjs';
import { learningParagraphs } from '../web/features/inline-code.mjs';

test('current roadmap lessons have valid related terms without duplicate glossary identities', async () => {
  const catalog = JSON.parse(await readFile(new URL('../curriculum/catalog.json', import.meta.url), 'utf8'));
  const ids = new Set(catalog.roadmap.map(row => row.id));
  assert.equal(new Set(glossary.map(term => term.id)).size, glossary.length);
  for (const term of glossary) {
    assert.ok(term.lessons.length > 0, term.id);
    assert.ok(term.lessons.every(id => ids.has(id)), term.id);
    assert.equal(new URL(term.source.url).protocol, 'https:');
  }
  for (const id of ids) assert.ok(findTerms('', id).length > 0, id);
});

test('normalized English and Korean aliases search the same terms across lesson routes', () => {
  assert.equal(normalizeSearch('  ＣＬＯＳＵＲＥ  '), 'closure');
  assert.equal(findTerms('  ＣＬＯＳＵＲＥ  ', 'values-and-types')[0].id, 'closure');
  assert.equal(findTerms('클로저', 'node-files-and-paths')[0].id, 'closure');
  assert.ok(findTerms('AbortSignal').some(term => term.english.includes('Abort')));
  assert.deepEqual(findTerms('없는말-정확검사-93812'), []);
});

test('beginner terms explain elementary words and highlight only the first useful occurrences', () => {
  const expected = ['beginner-code', 'beginner-execution', 'beginner-environment', 'beginner-browser', 'beginner-variable', 'beginner-function', 'beginner-object', 'beginner-array', 'beginner-input', 'beginner-output', 'beginner-api'];
  assert.deepEqual(beginnerTermTriggers.map(item => item.id).sort(), expected.sort());
  for (const id of expected) {
    const term = glossary.find(item => item.id === id);
    assert.ok(term, id);
    assert.ok(term.summary.length <= 55, `${id}: ${term.summary}`);
    assert.ok(term.example.length > 0, id);
  }
  const terms = beginnerTermTriggers.map(item => ({ ...item, summary: glossary.find(term => term.id === item.id).summary }));
  const html = learningParagraphs('코드를 실행하는 실행 환경은 브라우저다. 변수와 함수와 객체와 배열도 코드다.', { terms, maximum: 5 });
  assert.equal((html.match(/class="inline-term beginner-term"/gu) ?? []).length, 5);
  assert.equal((html.match(/data-term="beginner-execution"/gu) ?? []).length, 1);
  assert.match(html, /data-term="beginner-environment"[^>]*>실행 환경<\/button>/u);
  assert.doesNotMatch(learningParagraphs('`실행 환경`과 실행 환경', { terms }), /<code[^>]*>[^<]*<button/u);
});
