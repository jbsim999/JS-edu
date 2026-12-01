import prism from '../vendor/prism/prism.mjs';

// Presentation only. Graders and persistence always read the original textarea value.
export const highlightingLimit = 20_000;
const supportedLanguages = new Set(['javascript', 'typescript', 'json', 'markup', 'css']);
export const escapeCode = value => String(value).replace(/[&<>"'\r]/gu, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\r': '&#13;',
})[char]);

export function codeLanguage(filename = 'example.js') {
  const extension = String(filename).split('.').at(-1).toLowerCase();
  if (['js', 'mjs', 'cjs'].includes(extension)) return 'javascript';
  if (['ts', 'tsx', 'mts', 'cts'].includes(extension)) return 'typescript';
  if (extension === 'json') return 'json';
  if (['html', 'xml', 'svg'].includes(extension)) return 'markup';
  if (extension === 'css') return 'css';
  return 'plain';
}

export function highlightCode(value, language = 'javascript') {
  const source = String(value);
  if (source.length > highlightingLimit || !supportedLanguages.has(language)) return escapeCode(source);
  // Prism's default HTML encoder normalizes NBSP to a regular space. Render its
  // grammar tokens ourselves so source characters (including string values) survive.
  const render = token => {
    if (typeof token === 'string') return escapeCode(token);
    if (Array.isArray(token)) return token.map(render).join('');
    const classes = [token.type, ...(Array.isArray(token.alias) ? token.alias : [token.alias])]
      .filter(name => typeof name === 'string' && /^[a-z][a-z\d-]*$/u.test(name));
    return `<span class="token ${classes.join(' ')}">${render(token.content)}</span>`;
  };
  const grammarLanguage = language === 'typescript' ? 'javascript' : language;
  try { return render(prism.tokenize(source, prism.languages[grammarLanguage])); }
  catch { return escapeCode(source); }
}

export function syncCodeEditor(input) {
  if (!input) return;
  const surface = input.closest('.code-input');
  const mirror = surface?.querySelector('.code-mirror');
  const code = mirror?.firstElementChild;
  if (!code) return;
  const source = input.value;
  // A final blank line must have a line box, just as in the native textarea.
  code.innerHTML = highlightCode(source, input.dataset.language) + (source.endsWith('\n') ? '\n' : '');
  mirror.style.width = `${input.clientWidth}px`;
  mirror.style.height = `${input.clientHeight}px`;
  mirror.scrollTop = input.scrollTop;
  mirror.scrollLeft = input.scrollLeft;
  surface.classList.add('code-ready');
}

const defaultEditorEntries = Object.freeze([
  ['const', 'const ', '', '바뀌지 않을 이름을 만듭니다.'], ['let', 'let ', '', '나중에 다른 값을 넣을 수 있는 이름을 만듭니다.'],
  ['function', 'function ', 'function 이름(값)', '여러 일을 이름으로 묶습니다.'], ['return', 'return ', 'return 결과', '함수의 결과를 호출한 곳으로 돌려줍니다.'],
  ['if', 'if ()', 'if (조건)', '조건이 참일 때만 코드를 실행합니다.'], ['else', 'else ', 'else', '앞의 조건이 거짓일 때 실행합니다.'],
  ['for', 'for ()', 'for (초기값; 조건; 변화)', '코드를 여러 번 반복합니다.'], ['for...of', 'for (const item of items) {}', 'for (const 값 of 배열)', '목록의 값을 하나씩 꺼냅니다.'],
  ['async', 'async ', '', '함수 안에서 await를 쓸 수 있게 합니다.'], ['await', 'await ', 'await Promise', '비동기 결과가 준비될 때까지 기다립니다.'],
  ['try', 'try {}', 'try { 코드 } catch (error) { 처리 }', '실패할 수 있는 코드를 감쌉니다.'], ['catch', 'catch (error) {}', 'catch (error)', '발생한 오류를 받아 처리합니다.'],
  ['throw', 'throw new Error()', 'throw 값', '실패를 호출한 쪽에 알립니다.'], ['true', 'true', '', '참을 나타내는 값입니다.'],
  ['false', 'false', '', '거짓을 나타내는 값입니다.'], ['null', 'null', '', '의도적으로 값이 없음을 나타냅니다.'],
  ['undefined', 'undefined', '', '아직 정해진 값이 없음을 나타냅니다.'], ['console.log', 'console.log()', 'console.log(확인할 값)', '값을 콘솔에 표시해 확인합니다.'],
  ['Array.isArray', 'Array.isArray()', 'Array.isArray(값)', '값이 배열인지 확인합니다.'], ['Object.hasOwn', 'Object.hasOwn()', 'Object.hasOwn(객체, 이름)', '객체가 자기 프로퍼티를 가졌는지 확인합니다.'],
  ['map', 'map()', '배열.map((값) => 새값)', '배열의 각 값을 바꿔 새 배열을 만듭니다.'], ['filter', 'filter()', '배열.filter((값) => 조건)', '조건을 통과한 값만 새 배열에 모읍니다.'],
  ['reduce', 'reduce()', '배열.reduce((합계, 값) => 새합계, 시작값)', '여러 값을 하나의 결과로 모읍니다.'],
].map(([label, insert, signature, description]) => Object.freeze({ label, insert, signature, description })));

export function attachCodeEditor(input, { entries = [] } = {}) {
  if (!input) return () => {};
  input.dataset.codeAttached = 'true';
  const controller = new AbortController();
  const { signal } = controller;
  const surface = input.closest('.code-input');
  const vocabulary = [...entries, ...defaultEditorEntries].filter((entry, index, all) => entry?.label && all.findIndex(item => item.label === entry.label) === index);
  const popup = document.createElement('div');
  popup.className = 'editor-assist';
  popup.hidden = true;
  popup.innerHTML = '<p class="editor-signature" hidden></p><div class="editor-completions" role="listbox" aria-label="코드 자동완성"></div>';
  const findbar = document.createElement('div');
  findbar.className = 'editor-findbar';
  findbar.hidden = true;
  findbar.innerHTML = '<label>코드 찾기 <input type="search" autocomplete="off" spellcheck="false"></label><button type="button" aria-label="코드 찾기 닫기">×</button>';
  surface.append(popup, findbar);
  const completions = popup.querySelector('.editor-completions');
  const signature = popup.querySelector('.editor-signature');
  const findInput = findbar.querySelector('input');
  let suggestions = [];
  let selected = 0;

  const word = () => {
    const match = input.value.slice(0, input.selectionStart).match(/[A-Za-z_$][\w$]*$/u);
    return match ? { value: match[0], start: input.selectionStart - match[0].length, end: input.selectionStart } : null;
  };
  const notify = () => input.dispatchEvent(new Event('input', { bubbles: true }));
  const closeAssist = () => { popup.hidden = true; completions.replaceChildren(); suggestions = []; input.removeAttribute('aria-activedescendant'); };
  const renderAssist = (force = false) => {
    const current = word();
    suggestions = !current || (!force && current.value.length < 2) ? [] : vocabulary.filter(item => item.label.toLowerCase().startsWith(current.value.toLowerCase()) && item.label !== current.value).slice(0, 7);
    selected = Math.min(selected, Math.max(0, suggestions.length - 1));
    completions.replaceChildren(...suggestions.map((item, index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.id = `editor-completion-${index}`; button.className = 'editor-completion';
      button.setAttribute('role', 'option'); button.setAttribute('aria-selected', String(index === selected));
      const label = document.createElement('strong'); label.textContent = item.label;
      const help = document.createElement('span'); help.textContent = item.description;
      button.append(label, help);
      button.addEventListener('mousedown', event => { event.preventDefault(); accept(index); }, { signal });
      return button;
    }));
    const before = input.value.slice(0, input.selectionStart);
    const call = before.match(/([A-Za-z_$][\w$]*)\([^()]*$/u)?.[1];
    const activeSignature = call && vocabulary.find(item => item.label === call && item.signature);
    signature.hidden = !activeSignature;
    signature.textContent = activeSignature ? `${activeSignature.signature} — ${activeSignature.description}` : '';
    popup.hidden = !suggestions.length && !activeSignature;
    if (suggestions.length) input.setAttribute('aria-activedescendant', `editor-completion-${selected}`);
  };
  const accept = (index = selected) => {
    const item = suggestions[index], current = word();
    if (!item || !current) return;
    input.setRangeText(item.insert, current.start, current.end, 'end');
    notify(); closeAssist(); input.focus();
  };
  const findNext = () => {
    const query = findInput.value;
    if (!query) return;
    const from = input.selectionEnd;
    let index = input.value.indexOf(query, from);
    if (index < 0) index = input.value.indexOf(query);
    if (index >= 0) { input.focus(); input.setSelectionRange(index, index + query.length); findInput.focus(); }
  };
  const scroll = () => {
    const mirror = surface.querySelector('.code-mirror');
    mirror.scrollTop = input.scrollTop;
    mirror.scrollLeft = input.scrollLeft;
  };
  input.addEventListener('input', () => { syncCodeEditor(input); renderAssist(); }, { signal });
  input.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key === ' ') { event.preventDefault(); renderAssist(true); return; }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') { event.preventDefault(); findbar.hidden = false; findInput.focus(); findInput.select(); return; }
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') { event.preventDefault(); document.querySelector('[data-execute="run"]:not([disabled])')?.click(); return; }
    if (!popup.hidden && suggestions.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault(); selected = (selected + (event.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length; renderAssist(true); return;
    }
    if (!popup.hidden && suggestions.length && (event.key === 'Tab' || event.key === 'Enter')) { event.preventDefault(); accept(); return; }
    if (event.key === 'Escape' && !popup.hidden) { event.preventDefault(); closeAssist(); return; }
    if (input.readOnly || event.metaKey || event.ctrlKey || event.altKey) return;
    const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
    if (pairs[event.key]) {
      const start = input.selectionStart, end = input.selectionEnd, selectedText = input.value.slice(start, end);
      if (["'", '"', '`'].includes(event.key) && input.value[start] === event.key && start === end) { event.preventDefault(); input.setSelectionRange(start + 1, start + 1); return; }
      event.preventDefault(); input.setRangeText(`${event.key}${selectedText}${pairs[event.key]}`, start, end, 'end');
      input.setSelectionRange(start + 1, start + 1 + selectedText.length); notify(); return;
    }
    if (event.key === 'Enter') {
      const start = input.selectionStart, lineStart = input.value.lastIndexOf('\n', start - 1) + 1;
      const indent = input.value.slice(lineStart, start).match(/^\s*/u)?.[0] ?? '';
      const opens = /\{\s*$/u.test(input.value.slice(lineStart, start));
      const closes = opens && input.value[start] === '}';
      event.preventDefault();
      const insertion = closes ? `\n${indent}  \n${indent}` : `\n${indent}${opens ? '  ' : ''}`;
      input.setRangeText(insertion, start, input.selectionEnd, 'end');
      const caret = closes ? start + indent.length + 3 : input.selectionStart;
      input.setSelectionRange(caret, caret); notify();
    }
  }, { signal });
  findInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); findNext(); }
    if (event.key === 'Escape') { event.preventDefault(); findbar.hidden = true; input.focus(); }
  }, { signal });
  findbar.querySelector('button').addEventListener('click', () => { findbar.hidden = true; input.focus(); }, { signal });
  input.addEventListener('scroll', scroll, { passive: true, signal });
  input.addEventListener('compositionstart', () => surface.classList.add('code-composing'), { signal });
  input.addEventListener('compositionend', () => {
    syncCodeEditor(input);
    surface.classList.remove('code-composing');
  }, { signal });
  const observer = new ResizeObserver(() => {
    if (!input.isConnected) { observer.disconnect(); return; }
    syncCodeEditor(input);
  });
  observer.observe(input);
  syncCodeEditor(input);
  return () => { observer.disconnect(); controller.abort(); popup.remove(); findbar.remove(); delete input.dataset.codeAttached; };
}
