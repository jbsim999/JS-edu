import { parse, version } from "../vendor/acorn/acorn.mjs";

// Acorn is intentionally pinned and local: no network or loose-parser recovery.
export const parserIdentity = Object.freeze({ name: "acorn", version, ecmaVersion: "latest" });
const options = { ecmaVersion: "latest", sourceType: "module" };
const bodyPrefix = "async function* __learningGuide__() {\n";
const bodySuffix = "\n}";

export function astIdentity(value) {
  if (Array.isArray(value)) return value.map(astIdentity);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value)
      .filter(([key]) => !["start", "end", "loc", "range", "raw"].includes(key))
      .map(([key, item]) => [key, astIdentity(item)]));
  }
  return typeof value === "bigint" ? { bigint: String(value) } : value;
}

function read(source, context) {
  const prefix = context === "function-body" ? bodyPrefix : "";
  const suffix = context === "function-body" ? bodySuffix : "";
  const tokens = [];
  const comments = [];
  let ast = null;
  let error = null;
  try {
    ast = parse(`${prefix}${source}${suffix}`, { ...options, onToken: tokens, onComment: comments });
  } catch (caught) {
    error = { message: caught.message, position: Math.max(0, (caught.pos ?? 0) - prefix.length) };
  }
  const local = item => ({ ...item, start: item.start - prefix.length, end: item.end - prefix.length });
  return {
    ast, error, context,
    tokens: tokens.filter(token => token.type.label !== "eof" && token.start >= prefix.length
      && token.end <= prefix.length + source.length).map(local),
    comments: comments.filter(comment => comment.start >= prefix.length
      && comment.end <= prefix.length + source.length).map(local),
  };
}

export function analyzeCode(source, { context = "module", prefix = "", suffix = "" } = {}) {
  const input = String(source ?? "");
  const result = read(`${prefix}${input}${suffix}`, context);
  if (result.error) {
    // A parse failure is diagnostic only, never a failed learning submission.
    const incomplete = result.error.position >= prefix.length + input.trimEnd().length
      || /Unterminated/u.test(result.error.message);
    return { ...result, status: incomplete ? "incomplete" : "syntax-error", supported: true };
  }
  return { ...result, status: "valid", supported: true };
}

const referenceCache = new Map();
function referenceAnalysis(source) {
  if (referenceCache.has(source)) return referenceCache.get(source);
  const module = read(source, "module");
  const result = module.ast ? module : read(source, "function-body");
  if (referenceCache.size >= 32) referenceCache.delete(referenceCache.keys().next().value);
  referenceCache.set(source, result);
  return result;
}

function sameAst(first, second) {
  return JSON.stringify(astIdentity(first)) === JSON.stringify(astIdentity(second));
}

function tokenIdentity(token) {
  const value = token.value;
  return JSON.stringify([token.type.label, token.type.label === "regexp"
    ? [value.pattern, value.flags] : typeof value === "bigint" ? String(value) : value]);
}

// Only the authored prefix may advance. A completed chunk is reassembled with
// the authored remainder and strictly parsed, so ASI and token boundaries count.
export function guideProgress(lines, learnerSource) {
  const total = Array.isArray(lines) ? lines.length : 0;
  if (!total) return { index: 0, total: 0, line: "", complete: true };
  const expected = lines.join("\n");
  const learner = String(learnerSource ?? "");
  const reference = referenceAnalysis(expected);
  if (!reference.ast) return { index: 0, total, line: lines[0], complete: false, analysisStatus: "unsupported" };
  const actual = read(learner, reference.context);
  if (actual.ast && sameAst(reference.ast, actual.ast)) {
    return { index: total, total, line: "", complete: true };
  }
  const expectedTokens = reference.tokens.filter(token => token.type.label !== ";");
  const actualTokens = actual.tokens.filter(token => token.type.label !== ";");
  let shared = 0;
  while (shared < expectedTokens.length && shared < actualTokens.length
    && tokenIdentity(expectedTokens[shared]) === tokenIdentity(actualTokens[shared])) shared += 1;
  const boundaries = [];
  let end = 0;
  // The final chunk requires the complete learner program, not a truncated copy.
  for (let index = 0; index < total - 1; index += 1) {
    end += lines[index].length + (index ? 1 : 0);
    const count = expectedTokens.filter(token => token.end <= end).length;
    if (!count || count > shared) break;
    boundaries.push({ index, count, end });
  }
  // Most input events already contain a valid completed prefix. Check the last
  // eligible boundary first rather than parsing every earlier chunk again.
  for (const { index, count, end: expectedEnd } of boundaries.reverse()) {
    const last = actualTokens[count - 1];
    const next = actualTokens[count];
    const semicolon = actual.tokens.find(token => token.start >= last.end
      && (!next || token.end <= next.start) && token.type.label === ";");
    const boundary = semicolon?.end ?? last.end;
    const assembled = `${learner.slice(0, boundary)}\n${expected.slice(expectedEnd)}`;
    const candidate = read(assembled, reference.context);
    if (candidate.ast && sameAst(candidate.ast, reference.ast)) {
      return { index: index + 1, total, line: lines[index + 1], complete: false };
    }
  }
  return { index: 0, total, line: lines[0], complete: false };
}

export function parsedFunction(source, name) {
  const result = read(source, "module");
  if (!result.ast) return null;
  for (const statement of result.ast.body) {
    const node = statement.declaration ?? statement;
    if (node.type === "FunctionDeclaration" && node.id?.name === name) return node;
  }
  return null;
}

export function meaningfulCodeLines(source) {
  const result = referenceAnalysis(source);
  if (!result.ast) return null;
  const characters = source.split("");
  for (const comment of result.comments) {
    for (let index = comment.start; index < comment.end; index += 1) {
      if (characters[index] !== "\n" && characters[index] !== "\r") characters[index] = " ";
    }
  }
  const cleaned = characters.join("");
  let offset = 0;
  return cleaned.split(/\r?\n/u).filter(line => {
    const start = offset;
    offset += line.length + (source[offset + line.length] === "\r" ? 2 : 1);
    return result.tokens.some(token => token.start < start + line.length && token.end > start);
  });
}
