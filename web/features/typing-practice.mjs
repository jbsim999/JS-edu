export const typingPracticeLevels = Object.freeze({
  basics: Object.freeze([
    "asdf jkl;", "fj fj dk dk", "hello world", "name value result", "read think write run",
  ]),
  javascript: Object.freeze([
    "const", "let value", "function", "return result", "console.log(value)", "if (ready) return true;",
  ]),
  code: Object.freeze([
    "function greet(name) {", "  return `Hello, ${name}`;", "}",
    "const total = prices.reduce((sum, price) => sum + price, 0);",
    "items.filter((item) => item.active).map((item) => item.name);",
  ]),
});

export function typingMetrics(target, typed, elapsedMs = 0) {
  const expected = String(target ?? "");
  const actual = String(typed ?? "");
  let correct = 0;
  for (let index = 0; index < actual.length; index += 1) if (actual[index] === expected[index]) correct += 1;
  const accuracy = actual.length ? Math.round((correct / actual.length) * 100) : 100;
  const charactersPerMinute = elapsedMs >= 1000 && actual.length
    ? Math.round((actual.length / elapsedMs) * 60000) : 0;
  return Object.freeze({ correct, accuracy, charactersPerMinute, complete: actual === expected });
}

export function nextTypingIndex(level, index) {
  const prompts = typingPracticeLevels[level] || typingPracticeLevels.basics;
  return (Number(index) + 1) % prompts.length;
}
