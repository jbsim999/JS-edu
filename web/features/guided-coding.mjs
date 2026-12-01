import { guideProgress, meaningfulCodeLines, parsedFunction } from "./code-analysis.mjs";

function logicalChunks(lines) {
  const chunks = [];
  for (const line of lines) {
    const trimmed = line.trimStart();
    if (chunks.length && /^(?:\?|:|\|\||&&|\.)/u.test(trimmed)) chunks[chunks.length - 1] += `\n${line}`;
    else chunks.push(line);
  }
  return chunks;
}

export function functionGuide(source, name, prefix = "") {
  if (typeof source !== "string" || typeof name !== "string" || !name) return null;
  const node = parsedFunction(source, name);
  if (!node) return null;
  const body = source.slice(node.body.start + 1, node.body.end - 1);
  const meaningful = meaningfulCodeLines(body);
  const lines = meaningful ? logicalChunks(meaningful) : [];
  const whole = source.slice(node.start, node.end).trim();
  return lines.length ? { whole, lines } : null;
}

export function sourceGuide(source) {
  if (typeof source !== "string") return null;
  const meaningful = meaningfulCodeLines(source);
  const lines = meaningful ? logicalChunks(meaningful) : [];
  return lines.length ? { whole: source.trim(), lines } : null;
}

export function guideStep(lines, learnerSource) {
  return guideProgress(lines, learnerSource);
}

const codeName = value => `\`${value}\``;

export function explainGuideLine(line) {
  const code = String(line ?? "").trim().replace(/\s+/gu, " ");
  let match;
  if (!code) return "빈 줄로 코드 덩어리를 나눕니다.";
  if ((match = code.match(/^import\s+.+\s+from\s+(['"])(.+)\1;?$/u))) {
    return `${codeName(match[2])} 모듈에서 이 파일에 필요한 기능을 가져옵니다.`;
  }
  if ((match = code.match(/^export\s+(async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/u))) {
    return `${codeName(match[2])} ${match[1] ? "비동기 " : ""}함수를 정의하고, 다른 파일에서도 사용할 수 있게 공개합니다.`;
  }
  if ((match = code.match(/^(async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/u))) {
    return `${codeName(match[2])} ${match[1] ? "비동기 " : ""}함수를 정의합니다. 괄호 안 이름은 호출할 때 받은 값을 가리키는 매개변수입니다.`;
  }
  if ((match = code.match(/^export\s+(const|let)\s+([A-Za-z_$][\w$]*)\s*=/u))) {
    const binding = match[1] === "const" ? "상수" : "변수";
    const initial = match[1] === "const" ? "처음 값을 저장하고" : "초깃값을 저장하고";
    return `${codeName(match[2])}라는 ${binding}를 새로 선언해 ${initial}, 다른 파일에서도 사용할 수 있게 공개합니다.`;
  }
  if ((match = code.match(/^const\s+([A-Za-z_$][\w$]*)\s*=\s*\[.*\];?$/u))) {
    return `${codeName(match[1])}를 선언하고 배열을 처음 값으로 넣습니다. const는 이름의 재할당을 막지만 배열 내용의 변경까지 막지는 않습니다.`;
  }
  if ((match = code.match(/^return\s+([A-Za-z_$][\w$]*)\.map\(\(([A-Za-z_$][\w$]*)\)\s*=>\s*\{$/u))) {
    return `${codeName(match[1])}의 값을 하나씩 꺼내 ${codeName(match[2])}이라는 이름으로 부르고, 같은 순서의 새 배열을 만들기 시작합니다.`;
  }
  if ((match = code.match(/^let\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`])unknown\2;?$/u))) {
    return `${codeName(match[1])}라는 바꿀 수 있는 변수를 새로 선언하고, 초깃값으로 ${codeName("unknown")}을 저장합니다.`;
  }
  if ((match = code.match(/^(else\s+)?if\s*\(([A-Za-z_$][\w$]*)\.includes\(([A-Za-z_$][\w$]*)\)\)\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`])([^'"`]+)\5;?$/u))) {
    const prefix = match[1] ? "앞 조건에 맞지 않고 " : "";
    return `${prefix}${codeName(match[2])} 목록에 ${codeName(match[3])}이 있으면, 이미 선언된 ${codeName(match[4])}의 값을 ${codeName(match[6])}으로 바꿉니다.`;
  }
  if ((match = code.match(/^(else\s+)?if\s*\(([A-Za-z_$][\w$]*)\s*===\s*(['"`])([^'"`]+)\3\)\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`])([^'"`]+)\6;?$/u))) {
    const prefix = match[1] ? "앞 조건에 맞지 않고 " : "";
    return `${prefix}${codeName(match[2])}이 ${codeName(match[4])}이면, 이미 선언된 ${codeName(match[5])}의 값을 ${codeName(match[7])}으로 바꿉니다.`;
  }
  if (/^return\s+\{.*provided\.includes\(/u.test(code)) {
    return `이름과 분류를 객체로 묶습니다. ${codeName("provided.includes(name)")}으로 지금 제공되는 이름인지도 확인합니다.`;
  }
  if (/^\}\);?$/u.test(code)) return "구문 안내: 앞에서 열린 중괄호와 호출 괄호를 닫습니다. 반환 대상과 호출 시점은 앞 문맥에서 확인합니다.";
  if ((match = code.match(/^(const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(.+);?$/u))) {
    const immutable = match[1] === "const" ? " 이 이름에 다른 값을 다시 대입할 수 없습니다." : " 나중에 이 이름의 값을 다시 바꿀 수 있습니다.";
    const functionValue = /^(?:async\s+)?(?:function\b|(?:[A-Za-z_$][\w$]*|\([^)]*\))\s*=>)/u.test(match[3]);
    return functionValue
      ? `${codeName(match[2])}를 선언하고 함수 값을 저장합니다. 본문은 이 함수를 호출할 때 실행합니다.${immutable}`
      : `${codeName(match[2])}를 새로 선언하고 오른쪽 값을 처음 값으로 넣습니다.${immutable}`;
  }
  if ((match = code.match(/^(const|let)\s+([\[{].+[\]}])\s*=\s*(.+);?$/u))) {
    const binding = match[1] === "const" ? "상수" : "변수";
    return `오른쪽 값에서 필요한 부분을 꺼내, 왼쪽 구조 분해 모양에 적힌 이름을 새 ${binding}로 선언합니다.`;
  }
  if (/^(?:const|let)\s+[\[{].*,$/u.test(code)) {
    return "오른쪽 값에서 필요한 부분을 꺼내 새 상수나 변수로 선언하는 구조 분해를 시작합니다. 다음 줄에서 나머지 이름을 이어 씁니다.";
  }
  if ((match = code.match(/^let\s+([A-Za-z_$][\w$]*)\s*;?$/u))) {
    return `${codeName(match[1])}라는 바꿀 수 있는 변수를 새로 선언합니다. 아직 값을 넣지 않아 처음 값은 ${codeName("undefined")}입니다.`;
  }
  if ((match = code.match(/^((?:this\.)?[A-Za-z_$#][\w$#.]*)\.push\((.*)\);?$/u))) {
    return `${codeName(match[1])} 배열의 맨 뒤에 괄호 안의 값을 추가합니다.`;
  }
  if ((match = code.match(/^([A-Za-z_$][\w$]*)\.(set|add|delete)\(/u))) {
    const actions = { set: "키와 값을 저장", add: "값을 추가", delete: "값을 삭제" };
    return `${codeName(match[1])}에서 괄호 안의 값을 사용해 ${actions[match[2]]}합니다.`;
  }
  if ((match = code.match(/^(?:this\.)?([A-Za-z_$#][\w$#.]*)\s*(\+=|-=|\+\+|--|=)\s*(.*);?$/u))) {
    return `${codeName(match[1])}의 값을 ${match[2] === "=" ? "오른쪽 값으로 바꿉니다" : "오른쪽 계산에 따라 갱신합니다"}.`;
  }
  if ((match = code.match(/^([A-Za-z_$][\w$]*(?:\[[^\]]+\])+(?:\.[A-Za-z_$][\w$]*)*)\s*=\s*(.+);?$/u))) {
    return `이미 있는 ${codeName(match[1])} 위치의 값을 오른쪽 결과로 바꿉니다.`;
  }
  if ((match = code.match(/^([A-Za-z_$][\w$]*)\s*:\s*(.+),?$/u))) {
    return `새 객체의 ${codeName(match[1])} 필드에 오른쪽 값을 넣습니다.`;
  }
  if (/^else\s+if\s*\(/u.test(code)) return "앞 조건이 거짓이고 이번 조건이 참일 때 이어지는 코드를 실행합니다.";
  if (/^else\s+/u.test(code)) return "앞 조건이 거짓일 때 이 줄의 동작을 실행합니다.";
  if (/^if\s*\(/u.test(code)) return "괄호 안 조건이 참인지 확인하고, 참일 때 이어지는 코드를 실행합니다.";
  if (/^(?:\?|:|\|\||&&)/u.test(code) || /(?:\|\||&&)$/.test(code)) return "앞줄의 조건이나 선택식을 이어서 작성합니다. 전체 조건이 완성된 뒤 참인지 판단합니다.";
  if (/\|\|.*\)\s*\{$/u.test(code) || /&&.*\)\s*\{$/u.test(code)) return "앞줄에서 이어진 여러 조건을 마무리하고, 전체 조건이 참일 때 실행할 코드 블록을 시작합니다.";
  if (/\)\s*(?:throw|continue|break|return)\b/u.test(code)) return "앞줄에서 이어진 조건을 마무리하고, 조건이 참이면 뒤의 동작을 실행합니다.";
  if (/^return\b/u.test(code)) return "구문 안내: 이 return을 감싸는 가장 안쪽 함수의 실행을 마치고 값을 돌려줍니다. 콜백 안이라면 그 콜백에서 반환합니다.";
  if (/^for(?:\s+await)?\s*\(.*\bof\b/u.test(code)) return "반복 가능한 값에서 하나씩 꺼내 반복 변수에 넣고 본문을 실행합니다.";
  if (/^for\s*\(/u.test(code) || /^for\s+await\s*\(/u.test(code)) return "괄호 안에서 반복에 사용할 값을 준비하고, 조건에 맞는 동안 같은 작업을 반복합니다.";
  if (/^while\s*\(/u.test(code)) return "괄호 안 조건이 참인 동안 같은 작업을 반복합니다.";
  if (/^switch\s*\(/u.test(code)) return "값에 따라 실행할 코드 갈래를 선택합니다.";
  if (/^case\b/u.test(code)) return "앞에서 선택한 값이 이 경우와 같을 때 실행합니다.";
  if (/^await\b/u.test(code)) return "비동기 작업이 끝날 때까지 기다린 뒤 다음 줄로 이동합니다.";
  if (/^throw\b/u.test(code)) return "계속 실행할 수 없는 상황을 오류로 호출한 곳에 알립니다.";
  if (/^yield\b/u.test(code)) return "값 하나를 호출한 쪽에 건네고, 다음 요청이 올 때까지 함수 실행을 잠시 멈춥니다.";
  if (code === "continue;") return "이번 반복의 남은 코드를 건너뛰고 다음 값으로 넘어갑니다.";
  if (code === "break;") return "현재 반복이나 선택 구문을 여기에서 끝냅니다.";
  if (/^try\s*\{$/u.test(code)) return "오류가 날 수 있는 코드를 실행해 봅니다.";
  if (/^try\s*\{.+\}$/u.test(code)) return "중괄호 안의 동작을 실행해 보고, 오류가 나면 뒤의 catch에서 처리할 수 있게 합니다.";
  if (/^(?:\}\s*)?catch\b/u.test(code)) return "try에서 오류가 나면 전달된 오류를 받아 처리하는 catch 블록을 시작합니다.";
  if (/^finally\s*\{.+\}$/u.test(code)) return "성공하거나 오류가 나도 마지막에 중괄호 안의 정리 동작을 실행합니다.";
  if (/^class\s+/u.test(code) || /^export\s+class\s+/u.test(code)) return "관련된 데이터와 동작을 한 종류의 객체로 만들 수 있도록 클래스를 정의합니다.";
  if (/^(?:async\s+|constructor|get\s+|set\s+|static\s+)?[A-Za-z_$#][\w$#]*\s*\([^)]*\)\s*\{$/u.test(code)) return "객체에서 사용할 메서드를 새로 정의합니다. 괄호 안 이름은 메서드가 받을 값입니다.";
  if (/^(?:async\s+|constructor|get\s+|set\s+|static\s+)?[A-Za-z_$#][\w$#]*\s*\([^)]*\)\s*\{.+\},?$/u.test(code)) return "객체에서 사용할 메서드를 정의하고, 중괄호 안의 동작을 그 메서드의 본문으로 둡니다.";
  if (/^\[Symbol\.[A-Za-z_$][\w$]*\]\(\)\s*\{.+\},?$/u.test(code)) return "잘 알려진 Symbol 이름의 메서드를 정의해, 자바스크립트가 해당 객체를 정해진 방식으로 다룰 수 있게 합니다.";
  if (/^#[A-Za-z_$][\w$]*\s*;?$/u.test(code)) return "클래스 밖에서는 직접 접근할 수 없는 비공개 필드를 선언합니다.";
  if (/^[A-Za-z_$][\w$]*\.addEventListener\(/u.test(code)) return "앞의 대상에 이벤트 처리 함수를 등록합니다. 해당 이벤트가 생기면 중괄호 안 코드를 실행합니다.";
  if (/=>\s*\{$/u.test(code)) return "함수 값과 본문을 작성합니다. 이 본문은 해당 함수가 호출될 때 실행됩니다.";
  if (/^(?:Object\.defineProperty|[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+)\([^)]*,?\s*\{$/u.test(code)) return "괄호 안의 대상과 설정값을 사용해 기능을 호출하고, 다음 줄에서 옵션 객체를 이어 작성합니다.";
  if (/^[A-Za-z_$][\w$]*\?\.[A-Za-z_$][\w$]*\([^)]*\);?$/u.test(code)) return "객체가 null 또는 undefined이면 호출을 건너뜁니다. 객체가 있으면 메서드를 호출하므로 메서드가 없을 때는 오류가 날 수 있습니다.";
  if (/^[A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*\?\.\([^)]*\);?$/u.test(code)) return "메서드가 null 또는 undefined이면 호출을 건너뜁니다. 객체 자체에는 먼저 접근하므로 객체가 없으면 오류가 날 수 있습니다.";
  if (/^[A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*\([^)]*\);?$/u.test(code)) return "객체의 메서드를 괄호 안의 값으로 호출합니다. 객체나 메서드의 존재 여부를 자동으로 확인하지 않습니다.";
  if (/^[A-Za-z_$][\w$]*,?$/u.test(code)) return "이미 선언된 같은 이름의 값을 새 객체의 속성으로 넣습니다.";
  if (/^(?:[A-Za-z_$][\w$]*(?::\s*[A-Za-z_$][\w$]*)?\s*,\s*)+[A-Za-z_$][\w$]*(?::\s*[A-Za-z_$][\w$]*)?,?$/u.test(code)) return "이미 선언된 값들을 새 객체의 속성으로 묶습니다. 콜론이 있으면 왼쪽은 속성 이름, 오른쪽은 가져올 값입니다.";
  if (/^[^;{}]+,$/u.test(code)) return "앞에서 시작한 객체나 값 목록에 이 속성 또는 값을 추가하고, 다음 줄에서 목록을 이어 갑니다.";
  if (/\]\s*;?$/u.test(code) && /\w+\([^)]*\)/u.test(code)) return "여러 함수 호출 결과를 배열의 값으로 넣고 목록을 마칩니다.";
  if (/^\(\{.+\}\[[^\]]+\]\s*\|\|.+\);?$/u.test(code)) return "객체에서 현재 키에 맞는 값을 고르고, 값이 없으면 기본값을 사용합니다.";
  if (/^(?:this\.)?[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)+\([^;]*\);?$/u.test(code)) return "구문 안내: 객체 속성에 접근해 호출하는 코드입니다. 선택적 연결의 검사 대상은 ?.가 놓인 위치에서 확인합니다.";
  if (/^void\s*\(async\s*\(\)\s*=>\s*\{$/u.test(code)) return "결과값을 따로 사용하지 않을 비동기 작업을 즉시 시작합니다.";
  if (code === "{" || code === "[") return "새 코드 블록이나 값 목록을 시작합니다.";
  if (/^[}\]](?:\)|;|,)*$/u.test(code)) return "앞에서 시작한 코드 블록이나 값 목록을 닫습니다.";
  if ((code.match(/;/gu) || []).length > 1) return "한 줄에 적힌 여러 코드 문장을 왼쪽부터 차례대로 실행합니다.";
  if ((match = code.match(/^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+)\((.*)\);?$/u))) return `${codeName(match[1])} 기능을 괄호 안의 값으로 호출합니다.`;
  if ((match = code.match(/^([A-Za-z_$][\w$]*)\((.*)\);?$/u))) return `${codeName(match[1])} 함수를 괄호 안의 값으로 호출합니다.`;
  if (/^\}/u.test(code)) return "앞에서 시작한 코드 블록을 닫습니다.";
  return "구문 안내: 이 조각의 의미는 앞뒤 코드와 함께 확인합니다. 이 자동 안내는 과제 전체 의미를 검수한 설명이 아닙니다.";
}

export function compactGuideNote(line) {
  const code = String(line ?? "").trim().replace(/\s+/gu, " ");
  let match;
  if ((match = code.match(/^const\s+([A-Za-z_$][\w$]*)\s*=\s*\[.*\];?$/u))) return `${match[1]}: 배열로 초기화, 이름 재할당 불가`;
  if ((match = code.match(/^return\s+([A-Za-z_$][\w$]*)\.map\(\(([A-Za-z_$][\w$]*)\)/u))) return `${match[1]} 값을 하나씩 ${match[2]}으로 처리`;
  if ((match = code.match(/^let\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`])unknown\2;?$/u))) return `${match[1]} 기본값: unknown`;
  if ((match = code.match(/^(?:else\s+)?if\s*\(([A-Za-z_$][\w$]*)\.includes\(([A-Za-z_$][\w$]*)\)\)\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`])([^'"`]+)\4;?$/u))) return `${match[1]}에 ${match[2]}이 있으면 ${match[3]}: ${match[5]}`;
  if ((match = code.match(/^(?:else\s+)?if\s*\(([A-Za-z_$][\w$]*)\s*===\s*(['"`])([^'"`]+)\2\)\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`])([^'"`]+)\5;?$/u))) return `${match[1]}이 ${match[3]}이면 ${match[4]}: ${match[6]}`;
  if (/^return\s+\{.*provided\.includes\(/u.test(code)) return "이름·분류·사용 가능 여부를 묶기";
  if (/^\}\);?$/u.test(code)) return "중괄호와 호출 괄호 닫기";
  if ((match = code.match(/^import\s+.+\s+from\s+(['"])(.+)\1;?$/u))) return `${match[2]} 기능 가져오기`;
  if ((match = code.match(/^export\s+(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/u))) return `${match[1]} 함수를 다른 파일에도 공개`;
  if ((match = code.match(/^export\s+(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/u))) return `${match[1]} 값을 다른 파일에도 공개`;
  if ((match = code.match(/^([A-Za-z_$][\w$]*)\.push\(/u))) return `${match[1]} 배열 끝에 값 추가`;
  if (/^return\b/u.test(code)) return "함수 결과 돌려주기";
  if (/^if\s*\(/u.test(code)) return "조건이 참인지 확인";
  if (/^else\s+if\s*\(/u.test(code)) return "앞 조건이 아니면 다음 조건 확인";
  if (/^await\b/u.test(code) || /\bawait\b/u.test(code)) return "비동기 작업이 끝날 때까지 기다리기";
  if (/^throw\b/u.test(code)) return "오류를 호출한 곳에 알리기";
  if (/^\}/u.test(code)) return "코드 블록 닫기";
  return explainGuideLine(line).replaceAll("`", "");
}

export function annotateLines(lines) {
  return lines.map(chunk => {
    const parts = chunk.split(/\r?\n/u);
    parts[parts.length - 1] = `${parts.at(-1)} // ${compactGuideNote(chunk)}`;
    return parts.join("\n");
  }).join("\n");
}

export function annotateGuide(prefix, lines, suffix) {
  return `${String(prefix).trimEnd()}\n${annotateLines(lines)}\n${String(suffix).trim()}`;
}
