# GitHub 학습 도구 조사 — 손코딩 재학습 설계

조사일: 2026-10-23. 대상은 AI 도움으로 개발을 시작했지만 코드 읽기·직접 작성·수정에 자신이 없는 학습자다. 공식 저장소 4개와 실행 시각화 서비스 1개를 읽기 전용으로 확인했다. 앱 코드와 사용자 학습 기록은 수정하지 않았다.

## 결론

참고할 핵심은 **짧은 개념 단위 과제, 정답보다 먼저 나오는 힌트, 실행 결과에 따른 피드백, 코드 순서 구성, 실행 과정 관찰**이다. 이 기능이 다른 제품에 존재한다는 사실은 확인했지만, 이 조합이 본 사용자의 학습 효율을 최대로 만든다는 실험 근거는 아니다. 효율은 도움 없이 새 변형 문제를 해결하는 비율과 며칠 뒤 기억하는 정도로 별도 검증해야 한다.

현재의 한 줄 따라쓰기는 첫 성공을 만드는 한 단계로 사용한다. 그다음 같은 개념의 일부를 가리고 다시 쓰기, 값이나 조건을 바꿔 적용하기, 짧은 오류 고치기를 연결하는 방향을 권한다. 이 연결 순서는 조사에서 얻은 설계 제안이며 개별 저장소가 검증한 표준 학습 순서라는 뜻은 아니다.

## 확인한 저장소와 적용 판단

| 도구 | 공식 자료에서 확인한 기능 | JS 학습기에 적용할 것 | 바로 가져오지 않을 것 |
| --- | --- | --- | --- |
| Exercism JavaScript | 과제별 힌트 파일과 Jest 테스트. Lasagna 과제는 상수·함수 반환·계산·기존 함수 호출을 나누어 설명하고 여러 입력과 경계값을 검사한다. | `개념 힌트 → 사용할 연산/API → 작은 코드 예시`를 필요할 때 열기. 제출은 특정 문자열보다 명시한 동작을 검사. | 정답을 그대로 쓴 횟수를 독립 해결 능력으로 계산하지 않기. 저장소 구조만 보고 플랫폼의 모든 멘토링·자동 분석 기능이 제공된다고 가정하지 않기. |
| freeCodeCamp | 공식 기여 가이드가 이론·단계형 workshop·독립 lab·review·quiz를 구분한다. 짧은 과제는 한 개념, 약 2분 이내에 풀 수 있는 크기를 지향하고 반복·변형을 권한다. | 한 화면의 짧은 학습 단위, 안내 있는 연습과 독립 문제 분리, 모호한 오류 대신 조건별 실패 메시지. | “2분”을 제한시간이나 속도 등급으로 사용하지 않기. 원래 가이드는 선행 과제를 완료한 영어 모국어 학습자 기준이므로 한국어 재학습자에게 그대로 강제하지 않기. |
| js-parsons | 코드 조각 선택·순서·들여쓰기 조합. 방해 조각, 여러 줄 블록, 변경 가능한 부분, 순서 또는 실행/테스트 기반 피드백을 지원한다. Python 중심이며 다른 언어는 별도 지원이 필요하다. | 타이핑 부담이 큰 초반에 3~5개 코드 조각으로 순서 구성 연습. 통과 후 해당 부분을 직접 타이핑하는 연결 문제 제공. | 블록 정렬만으로 손코딩을 배웠다고 판정하지 않기. Python 들여쓰기 채점을 JavaScript 중괄호 의미와 동일시하지 않기. 드래그만 가능한 UI는 피하고 키보드 이동 제공. |
| Runestone `rs` | 현재 모노레포에 activecode·codelens·parsons 구현이 있다. activecode 문서는 JavaScript 지원, 초기 코드, 실행 제한, CodeLens 연결 옵션을 설명한다. 옛 RunestoneComponents 저장소는 아카이브 상태다. | 편집·실행·관찰을 같은 학습 단위에서 연결. 코드 줄을 읽은 뒤 변수 값과 결과를 예상하고 관찰하는 작은 활동. | 전체 서버·Docker·다중 사용자 운영 구조를 로컬 앱에 도입하지 않기. 문서의 옵션 존재만으로 모든 언어의 추적·격리가 동일하다고 가정하지 않기. |

### 1. Exercism JavaScript

- [공식 저장소](https://github.com/exercism/javascript)
- [Lasagna 힌트 원본](https://github.com/exercism/javascript/blob/main/exercises/concept/lasagna/.docs/hints.md)
- [Lasagna 테스트 원본](https://github.com/exercism/javascript/blob/main/exercises/concept/lasagna/lasagna.spec.js)
- [MIT 라이선스](https://github.com/exercism/javascript/blob/main/LICENSE)

힌트는 완성 함수를 먼저 제공하는 형식이 아니라 과제별로 상수 선언, 반환, 빼기·곱하기, 앞서 구현한 함수 호출을 짚는다. 실제 테스트는 `remainingMinutesInOven`에 일반 입력과 0·40 경계 입력을 준다. 따라서 학습 목적과 실행 계약을 따로 작성하는 구조를 참고할 수 있다. 이번에 확인한 README에는 커뮤니티 기여 일시 중단 안내가 있으므로 외부 유지보수에 의존하는 새 필수 의존성보다는 콘텐츠 설계 참고가 적합하다.

### 2. freeCodeCamp

- [공식 저장소](https://github.com/freeCodeCamp/freeCodeCamp)
- [공식 coding challenge 작성 가이드](https://contribute.freecodecamp.org/how-to-work-on-coding-challenges/)
- [BSD-3-Clause 라이선스](https://github.com/freeCodeCamp/freeCodeCamp/blob/main/LICENSE.md)

가이드는 짧은 문단, 즉시 풀이하는 용어, 한 단계 한 개념을 명시한다. 테스트는 요구사항을 검증하되 무관한 구현 세부를 강제하지 않도록 안내한다. 사용자가 겪은 쉼표 뒤 공백 때문에 진행이 막히는 문제는 이 원칙에 비추어 교육 목표와 무관한 마찰이다. 다만 문법 자체를 연습하는 과제에서는 필요한 구문 제약을 목표로 미리 밝히고, 동작만 맞으면 되는 과제와 구분해야 한다.

### 3. js-parsons

- [공식 저장소](https://github.com/js-parsons/js-parsons)
- [기능과 실행 예시](https://js-parsons.github.io/)
- [MIT 라이선스](https://github.com/js-parsons/js-parsons/blob/master/LICENSE)

코드 조각의 순서를 결정하게 하면 긴 영어를 동시에 입력하는 부담을 줄이면서 흐름을 묻는 활동을 만들 수 있다. 이를 본 사용자에게 유용하다고 보는 것은 설계 추론이다. 저장소 README에 연구 논문 링크가 있지만 링크의 존재만으로 본 학습기에서의 효과가 입증되었다고 쓰지 않는다. JavaScript 실제 실행 채점은 기존 앱 실행기를 재사용하는 편이 범위가 작다.

### 4. Runestone

- [현재 공식 모노레포](https://github.com/RunestoneInteractive/rs)
- [activecode 컴포넌트 문서](https://github.com/RunestoneInteractive/rs/blob/main/bases/rsptx/interactives/runestone/activecode/README.md)
- [codelens 문서](https://github.com/RunestoneInteractive/rs/blob/main/bases/rsptx/interactives/runestone/codelens/README.rst)
- [parsons 문서](https://github.com/RunestoneInteractive/rs/blob/main/bases/rsptx/interactives/runestone/parsons/README.md)
- [라이선스와 예외](https://github.com/RunestoneInteractive/rs/blob/main/LICENSE)
- [이전 저장소의 아카이브 및 이동 안내](https://github.com/RunestoneInteractive/RunestoneComponents)

컴포넌트 문서는 일부 과거 저장소 링크도 포함한다. 구현 도입 시 현재 `rs` 경로와 실제 파일을 기준으로 확인해야 한다. 서버 전체를 복제하기보다 코드 실행 전후 상태를 나란히 보여주는 작은 화면 원칙을 참고한다.

### 보조 참고: Python Tutor

[공식 서비스](https://pythontutor.com/)는 JavaScript를 포함한 여러 언어의 실행 단계, 변수·객체·스택 프레임 시각화를 소개한다. 교사용 활용으로 다음 단계 예측 활동도 제시한다. 본 학습기에는 `실행 전 예상 → 실행 → 변수와 반환값 변화 확인`을 작은 예제로 구현하는 아이디어가 적합하다.

과거에 알려진 `pgbovine/OnlinePythonTutor` 주소는 이번 조회에서 404였다. 따라서 해당 저장소를 현재 공개·재사용 가능한 프로젝트로 계산하지 않았다. 현재 서비스의 재배포 라이선스는 확인하지 않았으므로 소스·이미지·추적 엔진을 복사하는 계획을 세우지 않는다.

## 재사용 범위와 라이선스

Exercism JavaScript와 js-parsons의 확인된 최상위 라이선스는 MIT이며, 코드나 상당 부분을 재사용할 때 저작권과 허가 고지 보존이 필요하다. freeCodeCamp의 BSD-3-Clause는 고지·조건·면책 보존과 무단 보증/홍보 금지 조건을 포함한다. Runestone은 기본 MIT지만 포함된 제3자 CSS/JS, Handsontable, 일부 교재 본문에 별도 조건을 명시한다. 그러므로 저장소 전체가 같은 조건이라고 가정해 복사하면 안 된다. 이번 제안은 구조와 학습 패턴을 참고하고 과제·한국어 설명은 새로 작성하는 범위다.

## Sol에게 전달할 구현 우선순위

1. **첫 3~5개 개념만 작은 학습 사이클로 완성한다.** 선언/초기화, 재할당, 배열 접근, 조건, 함수 반환부터 시작한다. 전체 55과제를 자동으로 다른 말로 바꾸는 것으로 학습 설계 완료를 선언하지 않는다.
2. **활동별 성공 기준을 구분한다.** 따라쓰기 완료, 실행 조건 통과, 힌트 없는 변형 해결을 다른 기록으로 저장한다. 시간과 타수는 독립적인 입력 연습 자료로만 사용한다.
3. **한 개념을 안내 강도가 다른 문제로 연결한다.** 예시를 보고 한 줄 입력한 후 핵심 부분만 가려 작성하고, 다른 입력/조건에 적용하고, 짧은 잘못된 코드를 고친다. 사용자가 도움을 다시 요청할 수 있어야 한다.
4. **피드백은 다음 행동을 알려준다.** 입력 과정에서는 현재 목표·괄호/토큰 차이를, 실행 후에는 입력·예상·실제를 보여준다. 맞는 다른 풀이를 문자열 불일치만으로 거절하지 않는다.
5. **읽는 능력은 별도 문항으로 확인한다.** 실행 전 값 예측, 선언과 재할당 구분, 조건이 참일 때 실행되는 줄 선택 등으로 확인한다. 설명을 표시했다는 사실은 이해 증거가 아니다.
6. **효과는 학습자 시험으로 검증한다.** 같은 답안 재입력 속도가 아니라 다음날 힌트 없이 새로운 짧은 변형을 풀 수 있는지 측정한다. 2~3회 사용 후 막히는 위치·힌트 의존·독립 해결률을 보고 분량과 난도를 조절한다.

## 구현 보조 조사: Acorn 파서

- [공식 저장소](https://github.com/acornjs/acorn)
- [파서 API 및 지원 구문](https://github.com/acornjs/acorn/blob/master/acorn/README.md)
- [배포 진입점](https://github.com/acornjs/acorn/blob/master/acorn/package.json)
- [MIT 라이선스](https://github.com/acornjs/acorn/blob/master/acorn/LICENSE)

Acorn은 JavaScript를 ESTree 형식 AST로 읽고 문법 오류 위치를 반환한다. `ecmaVersion`으로 언어 버전을 지정하며 `latest`는 해당 라이브러리가 지원하는 최신 버전이다. 제안 단계 구문 전체를 지원한다는 뜻이 아니다. 배포 파일은 CommonJS용 `dist/acorn.js`와 ES module용 `dist/acorn.mjs`로 구분되어 있다. 브라우저 앱에는 고정 버전의 모듈을 로컬 자산으로 포함하는 방식을 검토할 수 있다. 실제 앱의 WebKit 및 실행기와 지원 구문이 일치하는지는 별도 검증해야 한다.

**적용 제안:** 작성 중에는 미완성 입력임을 전제로 진행 안내를 하고, 완성한 문장·블록은 AST로 구문 구조를 확인한다. 독립 문제의 정답 여부는 실행 결과 검사로 판단한다. AST가 같다는 것을 모든 올바른 풀이의 필요조건으로 삼지 않는다. 선언·초기화·재할당 설명 역시 AST 종류와 해당 과제의 작성된 설명을 연결하고, 변수 이름 정규식만으로 의미를 추측하지 않는다.

**제약:** 공식 README는 독립 `tokenizer`가 현대 JavaScript의 모든 구문 문맥을 정확하게 구분할 수 없다고 명시하고 `parse`와 `onToken` 조합을 권한다. 따라서 토큰 일치나 접두사 일치만으로 문법·의미 정답을 확정하지 않는다. `parseExpressionAt`은 뒤에 남은 문장을 무시할 수 있으므로 전체 입력 판정에 그대로 쓰면 안 된다. 오류 허용 파서 `acorn-loose`의 결과도 올바른 코드라는 증거가 아니다.

도입 시 버전·출처·라이선스 고지를 기록하고 기존 오프라인 배포물 안에 포함한다. 이번 조사에서는 설치하거나 의존성을 추가하지 않았다. 파서는 교육용 피드백을 정확하게 만드는 도구이며 학습 효과를 보장하는 구성요소는 아니다.

## 조사 한계

공식 저장소·문서·일부 실제 테스트와 힌트 파일을 확인한 기능 조사다. 외부 프로젝트를 설치하거나 UI를 자동 조작하지 않았고, 학습 효과 실험도 수행하지 않았다. 조회 시점의 기본 브랜치 자료이며 실제 소스 도입 시에는 사용할 커밋과 파일별 라이선스를 고정해야 한다. 일부 웹 뷰어의 cache miss는 GitHub Contents API로 원문을 읽어 보완했다.
