<!-- branch-work-report:start -->

## main · Lite 학습 기능 통합과 0.2.0 배포

- **기준·상태**: 2026-12-01, 기존 main `b06ce3b`에서 작업한 `codex/integrate-lite`를 [PR #1](https://github.com/jbsim999/JS-edu/pull/1)로 병합했다. 패키징 소스는 `cc455b89a6abcd34ec6cf18ec2426ed6ce905824`이며 미병합 의존성은 없다. 이 후속 커밋은 배포 안내와 증거 문서만 갱신한다.
- **변경**: 기존 52강·55실습을 유지하고 회복 32강·347활동, 구체적인 설명·따라쓰기·용어 도움·타자·위치 복원을 통합했다. JS247변형은 실행 검사이며 React·TypeScript100활동은 예제 입력 비교다. 기존 피스타치오 화면과 전체 런타임 보존 계약을 유지한다.
- **검증**: 로컬 373 PASS/5skip, 독립 Chrome UI7그룹, JS247변형·397조건·대표오답263개·대안85개 PASS. 같은 소스의 일반4·고정Node2·데스크톱3 CI와 세CPU의 최종ZIP 대조·실제 앱 실행·복원·이동·회복 제출이 모두 통과했다. [정확한 파일·CI·검사 근거](docs/desktop-0.2.0-evidence.json), [통합 판단](docs/lite-integration.md)을 따른다.
- **전달**: [0.2.0 프리뷰](https://github.com/jbsim999/JS-edu/releases/tag/v0.2.0)에 세 앱·대응 제품 소스·출처·검증JSON·체크섬을 게시했다. 원본 Lite 이력과 이전 배포본은 보존했다. 교육 작성 스킬과 한국어 글쓰기 보완은 별도의 개인 스킬 저장소에 반영했다.
- **남은 범위**: 미서명/미공증 프리뷰다. 인터넷 다운로드 후 Gatekeeper, 실제 모바일·OS IME·스크린리더, 실제 학습 효과는 미검증이다. React·TypeScript 컴파일/렌더링 검사도 제공하지 않는다.

<!-- branch-work-report:end -->

<div align="center">

<img src="docs/assets/javascript-edu-banner.svg" alt="JavaScript-edu — 원리를 이해하고, 코드로 확인하는 JavaScript" width="100%" />

# JavaScript-edu

**원리를 이해하고, 코드로 확인하는 JavaScript.**

다른 언어 경험자의 JavaScript 전환 학습부터 현직 개발자의 브라우저·Node.js 심화까지.

[![ECMAScript](https://img.shields.io/badge/ECMAScript-2026-496440?style=flat-square)](docs/roadmap.md) [![Lessons](https://img.shields.io/badge/Lessons-52-806223?style=flat-square)](docs/roadmap.md) [![Exercises](https://img.shields.io/badge/Exercises-55-806223?style=flat-square)](curriculum/exercises.json) [![Status](https://img.shields.io/badge/Status-0.2.0%20preview-496440?style=flat-square)](docs/project-state.md) [![CI](https://github.com/jbsim999/JS-edu/actions/workflows/scaffold-check.yml/badge.svg?branch=main)](https://github.com/jbsim999/JS-edu/actions/workflows/scaffold-check.yml?query=branch%3Amain)

[교육 로드맵](docs/roadmap.md) · [개발 소스](https://github.com/jbsim999/JS-edu/tree/main) · [기여 안내](CONTRIBUTING.md) · [버그·제안](https://github.com/jbsim999/JS-edu/issues)

</div>

## 소개

JavaScript-edu는 **한국어 웹 교재와 로컬 코드 실행·자동 채점을 함께 제공하는 학습 앱**입니다. “같은 객체를 복사했는데 왜 원본이 바뀔까?”, “함수 호출이 끝난 뒤에도 값은 어떻게 남아 있을까?” 같은 질문을 코드를 바꾸고 실행하며 확인합니다.

수업은 **이론 → 예시 → 문제풀이 → 실무 심화 → 직접 코딩**으로 이어집니다. ECMAScript 언어 규칙과 브라우저·Node.js API를 나누어 설명하고, 공식 자료의 출처와 실제 실행 환경을 함께 제공합니다.

**손코딩 다시 시작** 경로에서는 짧게 예측하고, 예시를 읽고 입력한 뒤, 새 요구를 직접 풀고 다른 날 복습합니다. JavaScript 22강과 React·TypeScript 각5강을 선택할 수 있습니다. React·TypeScript는 예제 입력 비교까지 제공하며 해당 언어의 실행·컴파일 검사와 구분합니다. [회복 학습 로드맵](docs/javascript-learning-roadmap.md) · [통합 범위](docs/lite-integration.md)

> **개발 상태** — 기존 52강·55실습과 회복 32강·347활동을 제공합니다. 0.2.0 프리뷰는 Windows x64·Mac Intel·Apple Silicon의 최종 ZIP 대조와 실제 앱 검사를 통과했습니다. React·TypeScript 활동은 예제 입력 비교입니다. [0.2.0 프리뷰](https://github.com/jbsim999/JS-edu/releases/tag/v0.2.0) · [패키지 검증 기록](docs/desktop-0.2.0-evidence.json)


## 설치하고 시작하기

### 데스크톱 앱

**아래에서 자신의 컴퓨터에 맞는 앱 하나만 다운로드하세요.**

**[Windows x64 앱 다운로드](https://github.com/jbsim999/JS-edu/releases/download/v0.2.0/JavaScript-edu-0.2.0-win-x64.zip)** · **[Mac Apple Silicon 앱 다운로드](https://github.com/jbsim999/JS-edu/releases/download/v0.2.0/JavaScript-edu-0.2.0-mac-arm64.zip)** · **[Mac Intel 앱 다운로드](https://github.com/jbsim999/JS-edu/releases/download/v0.2.0/JavaScript-edu-0.2.0-mac-x64.zip)**

[릴리스·체크섬·검증 기록](https://github.com/jbsim999/JS-edu/releases/tag/v0.2.0)

전달받은 ZIP은 **폴더 전체를 압축 해제**해 사용하세요. Electron과 Node.js 전체 런타임이 포함되므로 따로 설치하거나 시스템 경로를 설정할 필요가 없습니다.

| 환경 | 선택할 파일 | 실행 방법 |
| --- | --- | --- |
| Windows x64 | `JavaScript-edu-<버전>-win-x64.zip` | `JavaScript-edu.exe` 실행 |
| Mac · Apple Silicon | `JavaScript-edu-<버전>-mac-arm64.zip` | `JavaScript-edu.app` 실행 |
| Mac · Intel | `JavaScript-edu-<버전>-mac-x64.zip` | `JavaScript-edu.app` 실행 |

1. 앱을 열고 수업과 학습 단계를 선택합니다.
2. 예시를 읽고 **직접 코딩**에서 코드를 작성합니다.
3. **실행**으로 결과를 확인하고 **제출**로 행동 검사를 받습니다. Node.js 실습은 첫 실행 동의가 필요합니다.

Windows는 x64용이며, Mac은 **macOS 13.5 이상**과 해당 CPU를 대상으로 합니다. 실행 파일이나 앱 내부 파일을 따로 옮기지 마세요. 미서명 프리뷰로 Developer ID 서명·공증 및 인터넷 다운로드 후 Gatekeeper 검증은 완료하지 않았습니다. [패키징 안내와 검증 범위](docs/packaging.md)

### 개발 소스로 바로 학습하기

Node.js 22 이상이 필요합니다. 외부 npm 의존성이 없어 별도의 패키지 설치 없이 시작합니다.

```sh
git clone --branch main https://github.com/jbsim999/JS-edu.git
cd JS-edu
npm run dev
```

브라우저에서 [로컬 학습 화면](http://127.0.0.1:4179/)을 엽니다. 서버는 이 PC에서만 접근합니다. Node.js 실습까지 실행하려면 **정확히 Node.js 24.22.0**으로 서버를 시작하거나 아래 실행 파일 경로를 지정합니다.

```powershell
# 설치한 공식 배포본 경로로 변경하세요. 시스템 PATH는 바꾸지 않습니다.
$env:JS_EDU_NODE_EXECUTABLE = 'C:\tools\node-v24.22.0-win-x64\node.exe'
npm run dev
```

버전이 다르거나 실행 파일이 없으면 화면에 이유를 표시합니다. 교재·퀴즈·코드 편집은 계속 사용할 수 있습니다. [고정 Node 공급자와 체크섬](runtime/node-vendor.json)

## 학습실 미리보기

![JavaScript-edu 0.2.0 회복 수업: 코드를 직접 작성하고 실제 실행 검사 결과를 확인한 화면](docs/assets/learning-workspace-0.2.0.png)

*0.2.0 Windows 네이티브 앱에서 독립 변형 문제를 실제 제출한 화면입니다. 밝은 테마·다크 모드를 제공하며 기존 과정과 새 회복 과정을 함께 사용할 수 있습니다.*

## 주요 기능

| 기능 | 학습 경험 |
| --- | --- |
| 원리부터 실무까지 | 값·참조·스코프·클로저부터 비동기 처리와 호스트별 프로젝트까지 학습 |
| 손코딩 다시 시작 | JS22강·React5강·TypeScript5강의 예측·안내 연습·독립 변형·복습과 도움 기록 |
| 다섯 단계 수업 | 개념을 읽고, 코드와 문제로 확인한 뒤 직접 구현 |
| 실제 코드 실행 | 브라우저 Worker·모듈·DOM과 로컬 Node.js에 맞는 실행 환경 사용 |
| 행동 기반 자동 채점 | 고정 입력·관찰 조건으로 정답과 미완성·대표 오답을 구분 |
| 읽기 쉬운 코드와 용어 | 함수·표현식 전체의 문법 색상, 타입·실행 환경 이름의 일관된 용어 표시, 밝은/어두운 테마 |
| 검색형 용어 사전 | 82개 용어의 한글·영문·별명 검색, 짧은 설명과 상세 팝업 |
| 이어서 학습 | 수업 개정별 코드 초안·메모·퀴즈·코딩 통과와 화면 설정 저장 |
| 편안한 학습 화면 | 피스타치오 색상과 노란 주요 버튼, 효과 ON/OFF, 오답 강조, 자료 카드, 넓은 목차와 확대·축소 |

퀴즈 통과·코딩 통과·설계 메모 자가 확인은 따로 기록합니다. 메모 저장을 자동 의미 평가로 취급하지 않으며, 자가 학습 완료는 공인 성적이나 자격 인증이 아닙니다.

본문에서는 `document`, `null`, `f()` 같은 **코드 표현**에 문법 색상을 적용합니다. Node.js·Web Worker 같은 **실행 환경 이름**과 Undefined·Null·Boolean·String·Symbol·Number·BigInt·Object 같은 **명세의 타입 이름**은 이름 전체를 동일한 용어 배경으로 표시합니다. 예를 들어 Null은 타입 이름이고 `null`은 실제 값입니다. 용어 이름의 배경은 그 이름이 그대로 실행 가능한 코드라는 뜻이 아닙니다. [표시 기준](docs/code-theme.md)

## 교육 과정

**공통 언어 32강 + 브라우저 8강 + Node.js 8강 + 통합 4강 · 코딩 실습 55개**

한 호스트 경로는 44강, 두 호스트를 모두 학습하면 52강입니다. 통합 강의의 호스트별 실습은 완료 강의 수를 중복 집계하지 않습니다.

| 과정 | 주요 주제 |
| --- | --- |
| 값과 실행 모델 | 데이터 타입, 변환·동등성, 정밀도, 실행 컨텍스트·스코프·호이스팅 |
| 함수와 상태 | this, 콜백, 클로저, 정보 은닉, 부분 적용·커링 |
| 객체와 자료 구조 | 불변성·얕은/깊은 복사, 프로토타입·클래스·상속, 배열·컬렉션 |
| 비동기와 모듈 | Promise·async/await, 오류·취소, 이터레이션, ESM과 경계 설계 |
| 브라우저 | DOM·이벤트, 폼, Fetch, 저장소, 접근성·렌더링·Worker |
| Node.js | 패키지·CLI, 파일·스트림, HTTP, 외부 요청, 생명주기·Worker·테스트 |
| 통합 프로젝트 | 공통 도메인, 호스트 연결, 실패·규모 대응, 인수 검증과 설계 설명 |

기준은 [ECMAScript 2026 · ECMA-262 제17판](https://262.ecma-international.org/17.0/)입니다. DOM·Fetch·fs 등 호스트 API와 언어 표준을 구분합니다. ES2026 표시는 교재 기준이며 포함 엔진의 모든 기능 지원 인증은 아닙니다. [전체 로드맵](docs/roadmap.md) · [요청 7장·71항목 대조](docs/requested-topics-audit.md)

## 실행 방식과 학습 기록

| 구분 | 데스크톱 앱 | 로컬 웹 교재 |
| --- | --- | --- |
| 브라우저 실습 | 포함 Electron의 브라우저 실행기 | 현재 브라우저의 Worker·모듈·DOM 실행기 |
| Node.js 실습 | 포함 Node.js 24.22.0 | 지정한 로컬 Node.js 24.22.0 |
| 학습 코드 | 브라우저 또는 로컬 프로세스에서 실행 | 브라우저 또는 로컬 서버에서 실행 |
| 학습 기록 | 사용자별 앱 데이터 | 해당 브라우저의 로컬 저장소 |

외부 채점 서비스로 코드를 전송하지 않습니다. Node.js 학습 코드는 네트워크를 사용할 수 있으며 **OS 보안 샌드박스가 아닙니다**. 브라우저 실행기에도 호스트별 제한이 있습니다. [실행 설계](docs/runtime-design.md) · [Node 실행 계약](docs/node-runtime-contract.md)

앱과 브라우저 간, 기기 간 자동 동기화는 제공하지 않습니다. 앱을 정상 종료한 뒤 새 버전을 별도 폴더에 해제하면 기존 사용자 데이터를 사용합니다. 앱 업데이트 시 사용자 데이터 폴더를 보존하세요. 교재·고정 실습·코드 색상은 로컬에서 동작하며 외부 공식 자료 링크에는 인터넷이 필요합니다.

## 개발과 검증

| 명령 | 목적 |
| --- | --- |
| `npm run dev` | 로컬 학습 화면 시작 |
| `npm run check` | 교재 연결·구문·회귀·공통 실습과 예제 검사 |
| `npm run check:recovery` | 회복32강347활동의 연결과 Node VM 실행 가능 변형 검사; DOM·모듈은 브라우저로 분리 |
| `npm run check:node` | 고정 Node에서 11과제의 정답·starter·대표 오답·예제와 정리 검사 |
| `npm run package:desktop` | 현재 OS/CPU에서 전체 런타임 포함 ZIP 생성·최종 해제본 대조 |
| `node scripts/check-desktop-smoke.mjs <해제폴더> --manifest <manifest경로> --output-dir <새검수폴더>` | 해당 네이티브 호스트에서 최종 앱 실행·제출·저장·종료 검사 |

제작자 전용 브라우저 전수 검사는 별도 서버로 실행합니다.

```sh
node web/serve.mjs --port 4182 --qualification
```

`http://127.0.0.1:4182/execution/qualification.html`을 엽니다. 제작자용 정답·대표 오답 경로는 이 제작자 모드에서만 제공합니다. 학습 화면의 풀이 도움에는 별도로 공개 안내55개를 제공합니다. 검사용 명령은 신뢰하는 저장소 소스에서 실행하세요.

2026-12-01의 0.2.0 소스 검사는 **구문 391개·회귀 373 PASS/5 SKIP/실패 0**입니다. 독립 Chrome UI7그룹을 확인했고, 같은 소스의 세 네이티브 CI에서 기존 브라우저44실습361조건·Node11실습110조건과 회복JS247변형397조건을 통과했습니다. 회복 대표오답263개·대안85개, 공개 안내55개, 실제 독립 제출·초안 복원·취소·정상 종료·이동 실행도 확인했습니다. React·TypeScript100활동은 예제 입력 비교입니다. [버전별 검증 기록](docs/verification.md) · [파일과 CI 근거](docs/desktop-0.2.0-evidence.json)

## 문서와 로드맵

| 찾는 내용 | 문서 |
| --- | --- |
| 제품 목표와 학습 대상 | [기획안](docs/plan.md) |
| 수업 순서와 요청 항목 | [52강 로드맵](docs/roadmap.md) · [71항목 대조](docs/requested-topics-audit.md) |
| 손코딩 다시 시작 | [회복 과정 로드맵](docs/javascript-learning-roadmap.md) · [Lite 통합 범위](docs/lite-integration.md) |
| 화면과 코드 색상 | [UI/UX 기획](docs/ui-ux-plan.md) · [코드 테마](docs/code-theme.md) |
| 실행·자동 채점 경계 | [실행 설계](docs/runtime-design.md) · [Node 계약](docs/node-runtime-contract.md) |
| Windows·Mac 패키지 | [패키징 안내](docs/packaging.md) · [Mac 구현·검증 계약](docs/macos-packaging-implementation.md) |
| 포함 도구의 소스와 고지 | [고정 소스·패치·빌드 문맥](docs/desktop-source-provenance.md) |
| 현재 작업과 실제 검사 | [현재 상태](docs/project-state.md) · [검증 기록](docs/verification.md) |
| 소스 구조 | [학습 화면 구조](docs/frontend-structure.md) · [실행 프로필](runtime/) |

- [x] 52강 교재와 다섯 학습 단계
- [x] 55실습과 브라우저·Node.js 행동 검사 471조건
- [x] 82개 검색형 용어 사전과 상세 팝업
- [x] 코드 문법 색상·밝은/어두운 테마·초안과 진도 저장
- [x] 런타임 포함 Windows x64 포터블 ZIP 생성
- [x] macOS Intel·Apple Silicon 포터블 ZIP 생성
- [x] Windows·Mac 프리뷰 다운로드 릴리스 게시

## 기여와 문의

버그와 개선 제안은 [Issues](https://github.com/jbsim999/JS-edu/issues)에 남겨 주세요. 코드 변경은 [협업 규칙](CONTRIBUTING.md)을 따릅니다. 프로젝트 라이선스는 아직 지정하지 않았으며, 포함한 외부 도구의 라이선스와 고지는 별도로 보존합니다.

정식 표시명은 **JavaScript-edu**, 저장소·로컬 폴더명은 `JS-edu`, npm 내부 식별자는 `js-edu`입니다. 초기 디자인 시안은 `prototypes/learning-workspace/`에 보존합니다.
