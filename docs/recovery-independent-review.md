# 회복 경로 독립 검토

> 가져온 Lite 소스의 과거 검토 기록이다. 현재 32강·0.2.0 소스 또는 패키지의 승인 근거로 재사용하지 않는다. [현재 통합 검증](lite-integration.md)을 별도로 확인한다.

검토일: 2026-10-23. 검토자: Sol의 P0 담당 에이전트. 회복 콘텐츠·상태·화면의 작성자와 별도로 읽었다. 이 검토자가 작성한 `code-analysis.mjs`와 `guided-coding.mjs`는 이 문서의 독립 승인 대상이 아니다.

## 직접 확인한 범위

- 구현 지시서, 첫 6수업의 안내 예시 전체 7개·22블록(배열의 includes와 push를 별도 예시로 분리): `sourceRange`가 가리키는 줄과 `meaning`을 직접 대조했다. const의 재할당 제한, let의 갱신, 내부 double의 반환과 바깥 solve의 반환, if의 조기 반환, includes의 대소문자 구별, push의 원본 변경, 반복 밖의 초기화와 반복 안 누적을 구별한다. 이 범위에서 의미가 뒤바뀐 설명은 발견하지 않았다.
- 예측 12개의 전체 코드와 질문·정답·42블록·observation을 직접 읽었다. 초기 Node 대조는 submission 함수를 직접 전달해 값·설명의 일치만 확인했으며 실제 runner 계약을 검증하지 못했다. 총괄의 실제 Chrome 실행에서 `submission is not a function`을 발견해 probe를 `submission.solve()` 계약으로 수정했다. 이후 이 검토자도 `submission={solve: 함수}` 방식으로 예측 12/12를 다시 대조했다. 결과는 순서대로 const `1200/name`, let `3/4`, 함수 `6/0`, 조건 `pass/other`, 배열 `true/[Mina,Jin]`, 반복 `5/0`이다. 이 검사는 실제 브라우저 worker 검증을 대신하지 않는다.
- `recovery-progress.mjs`, `recovery-session.mjs`, `recovery-analysis.mjs`, `recovery-view.mjs`의 저장·도움·제출·날짜·경로 경계를 읽었다. 기존 `validSubmission` 연결을 확인했다. 이 문서의 검토는 1인의 학습 효과나 실제 기기·IME·접근성 실행을 승인하지 않는다.

## 1차 발견과 재검토

| 발견 | 중요도 | 상태 |
| --- | --- | --- |
| 화면에서 힌트/예시를 본 뒤 다시 제출하면 새 attempt가 도움 이력을 잃을 수 있음 | 필수 | 변형별 최대 노출 승계와 재시작 회귀 PASS |
| catalog의 assessment는 객체인데 view가 배열로 읽어 진단 대신 첫수업으로 이동 | 필수 | `.tasks` 사용 수정 확인 |
| 복습 버튼이 언제나 review-a만 선택 | 필수 | due/미완료 지연 변형 선택 수정 확인. 아래 도움 노출 이후의 추가 선택 경계는 별도 |
| const/let 과제의 제한된 구조 조건이 화면 제출에 연결되지 않음 | 필수 | recovery-analysis 연결과 제한 구문/다른 올바른 식 허용 회귀 PASS |
| 반복 transfer-a가 안내 예시와 동일한 합계 문제 | 필수 | 각 원소를 두 배로 만든 값들의 합계로 변경, 참조·대표오답·대안 실행 PASS |
| snapshot에 metrics가 없어 첫시도·도움 비율 패널이 비어 있음 | 필수 | metrics 제공, 첫시도/환경실패 제외/지연 자격별 분모 회귀 PASS |
| import의 같은 concept 병합에서 외부 새 증거가 사라질 수 있음 | 필수 | 변형별 증거 합집합·중복 실행·로컬 초안 보존 회귀 PASS |
| 과거로 바뀐 기기 시각에서 nextReviewAt가 기존 lastAttemptAt보다 앞설 수 있음 | 필수 | 최신 lastAttemptAt 기준 일정, 역행/지연승격 방지 회귀 PASS |
| includes-only/push-only 시도를 모두 array.read·array.mutate 증거로 복사 | 필수 | 변형별 conceptIds 사용, 독립/복습 변형 각 개념별 추가, 분리 회귀 PASS |
| JSON 예측 답의 무해한 공백이 오답 | 필수 | predictionMatches JSON 정규화 연결·회귀 PASS |
| 명시적 recovery URL 덮어쓰기와 assessment 순서 재시작 손실 | 필수 | 명시적 경로 보존 조건과 phase/variant 순서 복원·popstate 연결을 정적으로 확인. 실제 재시작은 총괄 검사 범위 |
| 진단은 배치 추천이라고 안내하지만 실제 추천 없음 | 필수 | 작성 기준 문제 결과에서 보완할 첫 수업 추천 문구를 생성하도록 수정 확인 |
| 배열 review-a/b가 독립 문제와 동일·이름 변경에 그침 | 필수 | 포함 여부→문자열 분기, 두 번 추가→길이 반환으로 변경 확인 |
| 배열 변경 과제가 반환만 검사하여 원본 미변경도 통과 | 필수 | 호출 후 원본·반환·필요 시 동일참조 관찰, 복사배열/길이+1 대표오답 거부 확인 |
| 정답 도움을 쓴 review-a가 영구 assisted인 채 같은 복습으로 계속 추천됨 | 필수 | due concept의 미사용·정답미노출 변형 우선 추천 helper와 view 연결 확인, 도움 사용 후 다른 변형 선택 회귀 PASS |

## 직접 실행한 최종 소스 검사

- `node scripts/validate-recovery.mjs`: 6수업·76변형·144조건·223블록 observation·79대표오답·14대안 PASS. 이는 신뢰하는 교재 fixture를 Node vm에서 실행한 결과이며 실제 브라우저 실행과 별도다.
- `node --test tests/recovery-progress.test.mjs tests/recovery-integration.test.mjs`: 마지막 복습 추천 회귀까지 19/19 PASS. 한 중간 재실행에서는 sandbox의 localhost `listen EPERM`으로 서버 테스트만 실패했다. 동일 명령을 `require_escalated` 승인 검토 후 다시 실행해 PASS를 확인했다.
- P0 담당자가 작성한 코드의 독립 리뷰는 콘텐츠/상태 담당자가 별도로 수행했다. strict parse/onToken·작성 나머지 재조립·전체 AST 완료·주석/정규식/template/ASI·설명 경계를 검토하고 P0 범위의 미해결 필수 발견 없음과 당시 관련 32회귀 PASS를 보고했다.

현재 독립 코드 검토 범위에서 **미해결 필수 발견 없음**이다. 모든 76변형의 설명을 의미 검수 완료로 표시하는 근거로 사용하지 않는다. `reviewStatus`의 직접 의미 검토 범위는 7개 안내 예시·22블록과 12개 예측·42블록이다. 수정된 배열 review-a/b/c/d의 코드·요구·의미·검사도 재독했다. 실제 화면·실제 브라우저 worker 전수·네이티브 최종 설치는 총괄의 별도 검증 기록을 따른다. 사용자 1인 파일럿과 다음 날·일주일 뒤 실제 독립 수행은 아직 없으며 학습 효과를 보장하지 않는다.
