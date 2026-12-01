import { escapeCode, highlightCode } from './code-theme.mjs';

// A conservative display vocabulary for the existing, unmarked lesson text.
// This is not a JavaScript parser or a change to stored curriculum/quiz values.
const names = [
  'typeof', 'instanceof', 'let', 'const', 'var', 'function', 'class', 'return',
  'throw', 'try', 'catch', 'finally', 'async', 'await', 'yield', 'new', 'import',
  'export', 'default', 'extends', 'null', 'undefined', 'true', 'false', 'this', 'super',
  'Promise', 'Map', 'Set', 'WeakMap', 'WeakSet', 'JSON', 'Object', 'Array', 'String',
  'Number', 'BigInt', 'Boolean', 'Symbol', 'Date', 'Intl', 'RegExp', 'Error',
  'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'AggregateError',
  'NaN', 'Infinity', 'Proxy', 'Reflect', 'ArrayBuffer', 'SharedArrayBuffer',
  'Uint8Array', 'DataView', 'Atomics', 'WeakRef', 'FinalizationRegistry',
  'document', 'window', 'globalThis', 'console', 'fetch', 'setTimeout',
  'setInterval', 'clearTimeout', 'clearInterval', 'queueMicrotask',
  'requestAnimationFrame', 'cancelAnimationFrame', 'structuredClone',
  'AbortController', 'AbortSignal', 'URL', 'URLSearchParams', 'Request', 'Response',
  'Headers', 'FormData', 'Blob', 'File', 'Worker', 'MessageChannel', 'MessagePort',
  'localStorage', 'sessionStorage', 'indexedDB', 'history', 'location',
  'Buffer', 'EventEmitter', 'process', 'require', 'exports', 'TextEncoder', 'TextDecoder',
];
const identifier = '[A-Za-z_$][\\w$]*';
const member = `${identifier}(?:\\??\\.${identifier})*`;
const atom = `(?:${member}|-?\\d+(?:\\.\\d+)?n?)`;
// Proper names and specification type labels are not executable expressions.
// Match the whole name before individual API keywords, after complete calls.
const termNames = [
  'Web Worker', 'Web API', 'DOM API', 'Node.js', 'JavaScript', 'ECMAScript',
  'Promise 반응', 'Promise 작업', 'Fetch 표준', 'Script', 'Module',
  'CommonJS', 'UTF-16', 'UTF-8', 'Undefined', 'Null', 'Boolean', 'String',
  'Symbol', 'Number', 'BigInt', 'Object', 'ESM', 'DOM',
];
const termPattern = termNames.map(name => name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|');
const patterns = [
  '(?<product>Node\\.js|node\\.js)',
  'node:[a-z][a-z0-9_/]*',
  `(?:typeof|void|delete|await|new)\\s+${atom}`,
  `(?:${member})\\([^\\n()]*\\)`,
  `${identifier}(?:\\??\\.${identifier})+`,
  `#[A-Za-z_$][\\w$]*`,
  '(?:"use strict"|\'use strict\')',
  '(?:"[A-Za-z0-9_$][\\w$-]*"|\'[A-Za-z0-9_$][\\w$-]*\')',
  `(?<term>${termPattern})`,
  `(?:${names.join('|')})`,
  '(?:===|!==|=>|\\?\\?|\\?\\.|&&|\\|\\|)',
];
const vocabulary = new Set(names);
const proseNames = new Set(['Node.js', 'node.js']);

function codeCandidate(value) {
  if (proseNames.has(value)) return false;
  // An uppercase abbreviation followed by an English explanation, e.g.
  // TDZ(Temporal Dead Zone), is a term label, not a call expression.
  const call = /^([A-Za-z_$][\w$]*)\((.*)\)$/u.exec(value);
  if (call && /^[A-Z]/u.test(call[1]) && !vocabulary.has(call[1])) return false;
  return true;
}

function beginnerText(source, state) {
  if (!state?.terms?.length || state.used.size >= state.maximum) return escapeCode(source);
  const choices = state.terms.flatMap(term => term.triggers.map(trigger => ({ term, trigger })))
    .sort((a, b) => b.trigger.length - a.trigger.length);
  const byTrigger = new Map(choices.map(choice => [choice.trigger, choice.term]));
  const escaped = choices.map(choice => choice.trigger.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'));
  if (!escaped.length) return escapeCode(source);
  const matches = new RegExp(`(?:${escaped.join('|')})`, 'gu');
  let result = '', end = 0;
  for (const match of source.matchAll(matches)) {
    const term = byTrigger.get(match[0]);
    const before = source[match.index - 1] ?? '';
    const after = source[match.index + match[0].length] ?? '';
    if (/^[A-Za-z]/u.test(match[0]) && (/[A-Za-z0-9_]/u.test(before) || /[A-Za-z0-9_]/u.test(after))) continue;
    if (!term || state.used.has(term.id) || state.used.size >= state.maximum) continue;
    result += escapeCode(source.slice(end, match.index));
    result += `<button type="button" class="inline-term beginner-term" data-term="${escapeCode(term.id)}" aria-haspopup="dialog" aria-label="${escapeCode(match[0])} 쉬운 뜻 보기" title="${escapeCode(term.summary)}">${escapeCode(match[0])}</button>`;
    end = match.index + match[0].length;
    state.used.add(term.id);
  }
  return result + escapeCode(source.slice(end));
}

function unmarkedText(source, termState) {
  const matches = new RegExp(`(?<![A-Za-z0-9_$])(?:${patterns.join('|')})(?![A-Za-z0-9_$])`, 'gu');
  let result = '', end = 0;
  for (const match of source.matchAll(matches)) {
    const technicalName = match.groups?.term || match.groups?.product;
    if (!technicalName && !codeCandidate(match[0])) continue;
    result += beginnerText(source.slice(end, match.index), termState);
    result += technicalName
      ? `<span class="technical-term">${escapeCode(match[0])}</span>`
      : `<code class="inline-code">${highlightCode(match[0])}</code>`;
    end = match.index + match[0].length;
  }
  return result + beginnerText(source.slice(end), termState);
}

// Authors mark complete expressions with matching backtick runs. Only these
// delimiters are interpreted; raw HTML and all other Markdown remain text.
// Two backticks can enclose a JavaScript template literal containing one.
function codeSegments(source) {
  const runs = [...source.matchAll(/`+/gu)];
  const nextOfLength = new Map();
  const closing = new Map();
  for (let index = runs.length - 1; index >= 0; index--) {
    const size = runs[index][0].length;
    if (nextOfLength.has(size)) closing.set(index, nextOfLength.get(size));
    nextOfLength.set(size, index);
  }
  const segments = [];
  let end = 0;
  for (let index = 0; index < runs.length; index++) {
    const closeIndex = closing.get(index);
    if (closeIndex === undefined) continue;
    const open = runs[index], close = runs[closeIndex];
    const start = open.index + open[0].length;
    if (start === close.index) continue;
    let code = source.slice(start, close.index);
    // Padding separates the outer delimiter from a template's own backticks.
    if (open[0].length > 1 && code.startsWith(' ') && code.endsWith(' ') && /\S/u.test(code)) code = code.slice(1, -1);
    segments.push({ code: false, text: source.slice(end, open.index) });
    segments.push({ code: true, text: code });
    end = close.index + close[0].length;
    index = closeIndex;
  }
  segments.push({ code: false, text: source.slice(end) });
  return segments;
}

const renderSegment = (segment, termState) => segment.code
  ? `<code class="inline-code">${highlightCode(segment.text)}</code>`
  : unmarkedText(segment.text, termState);

export function learningText(value) {
  const source = String(value ?? '');
  if (source.length > 200_000) return escapeCode(source);
  return codeSegments(source).map(segment => renderSegment(segment)).join('');
}

export function learningParagraphs(value, { terms = [], maximum = 5 } = {}) {
  const source = String(value ?? '');
  if (source.length > 200_000) return source.split(/\n\s*\n/u).filter(Boolean).map(part => `<p>${escapeCode(part)}</p>`).join('');
  const termState = { terms, maximum: Math.max(0, Math.min(8, maximum)), used: new Set() };
  const paragraphs = [];
  let current = '';
  for (const segment of codeSegments(source)) {
    if (segment.code) { current += renderSegment(segment, termState); continue; }
    const parts = segment.text.split(/\n\s*\n/u);
    current += unmarkedText(parts[0], termState);
    for (const part of parts.slice(1)) {
      if (current) paragraphs.push(`<p>${current}</p>`);
      current = unmarkedText(part, termState);
    }
  }
  if (current) paragraphs.push(`<p>${current}</p>`);
  return paragraphs.join('');
}
