# 회복 경로 2단계 콘텐츠·독립 검토

> 가져온 Lite 소스의 과거 검토 기록이다. 아래 검토 당시의 스킬 가용 여부·수업 수·성공 결과를 현재 세션에 적용하지 않는다. [현재 통합 검증](lite-integration.md)을 별도로 확인한다.

작성일: 2026-10-24. 담당 범위는 기존 6수업의 표시 문구와 호출 메타데이터, 이후 신규 7–12수업 및 총괄 구현의 독립 검토다. 이번 문서 작성자는 기존 6수업의 새 문구 작성자이므로 그 문구의 독립 승인자로 표시하지 않는다. 프로젝트가 지정한 junbo 교육·GitHub·패키징 스킬은 현재 제공 목록과 `~/.codex/skills`에 없다. 설치·적용했다고 주장하지 않고 AGENTS와 이번 사용자 승인 범위를 따른다.

## 기존 6수업의 표시 정리

76변형·223블록을 다뤘다. 과제 문장을 그대로 복제한 why를 줄별 역할과 필요한 이유로 바꾸고, 범용 오해 문구를 선언/재할당·함수 정의/호출·비교 경계·배열 변경·누적 위치에 맞게 구체화했다. 예측은 주제 제목과 실제 답할 질문을 구별한다. 힌트 1단계는 한 원인, 2단계는 필요한 구문 모양을 가리키고 기존 3단계 답안은 유지한다.

블록의 prediction은 기존 전체 코드 observation과 정답을 보존한다. 질문도 현재 줄만의 중간값을 묻는 것으로 바꾸지 않았다. 해당 줄을 포함한 전체 코드의 최종 반환값을 묻는 형태다. UI에서는 예측 카드의 variant 질문만 한 번 노출하고, 블록별 prediction 문구를 안내마다 반복하지 않는 정책을 총괄에게 제안했다. 의미 설명은 기본 표시, why·오해는 현재 블록의 펼침에서만 볼 수 있게 총괄이 연결한다.

각 변형의 invocation은 다음 역할을 갖는다.

- signature: 학습자가 구현하거나 실행 틀에서 제공받는 함수와 매개변수.
- inputsDescription: 실제 호출에 쓰이는 입력의 자료형과 역할. 숫자를 임의로 가정하지 않는다.
- call: 첫 행동 검사 probe에서 뽑은 실제 호출과 필요한 배열 선언.
- expected: 호출의 실제 반환값. 첫 probe가 `{result,after,same}`를 관찰한다면 result만 반환값이다.
- afterCall: 배열 원본·같은 참조 등 반환 이외의 관찰값. observation에는 첫 probe·expected 원본을 그대로 남긴다.

예측 카드에서 expected를 답변 전에 노출하면 정답을 알려주는 문제가 되므로 호출과 입력만 먼저 표시하도록 총괄에게 전달했다. 함수 repair-b는 solve의 외부 입력은 없지만, 안쪽 `addOne(value)`가 숫자를 받고 `addOne(2)`에서 value=2가 되어 3을 반환한다는 관계를 명시한다.

## 보존·실행 확인

수정 전 6개 JSON을 작업용 임시 경로에 보존하고, 허용한 표시 필드와 새 invocation을 제외한 객체를 깊은 대조했다. 아래 항목은 모두 동일했다.

- 수업/변형/과제 ID, 단계·순서·선수 연결, conceptIds와 sourceRange.
- lesson revision, exercise contentRevision, graderRevision 및 grader 내용.
- source/initialSource/referenceSource, 편집 범위, 오답·대안, 기존 observation/정답, 3단계 답안 힌트.
- 기존 혼합 개정: 함수 수업 lesson revision=2, repair-b exercise contentRevision=2, 나머지 같은 수업 과제 contentRevision=1. 나머지 5수업의 기존 개정도 유지했다.

표시 필드만 제거한 6개 계약 객체의 SHA-256:

| 수업 | SHA-256 |
| --- | --- |
| 배열 | `81067e4468d86c87005c22ea0f080f4002dedf8032cd328527a7f10aebe9b9d5` |
| 반복 | `18c5758d91b92510de56ab36f4edc3a0890450a340fccb483835d97e9cdfaf44` |
| 함수 | `b9d635d23526e1b1ede3abfbd76e0a8dd3e8a8f296934f540de1ea70de76ea06` |
| 조건 | `b34f311cd13097da3bf7a63e115df22ebaacee28211b57cd666d719fd563e1cb` |
| let | `f285e4dded4b4b971d7fda6be8679515ae4897cf10f9893a9987229bfad02de1` |
| const | `a852bc3b3fa0727568d8779162800551b12fee7b7bb94cc98c44216b1c116aa9` |

invocation.call 76개를 신뢰하는 로컬 참조 코드와 함께 Node vm에서 실행해 직접 반환값 76/76을 대조했다. 별도 observation 실행과 afterCall도 원본 첫 검사 기대값과 대조 PASS다. why와 prediction.question이 variant prompt와 동일한 복제는 0개다. 이 수치는 문구 정확성 전체나 학습 효과를 증명하지 않는다.

현재 신규 수업·목차·검사·화면은 다른 담당자가 작성 중이다. 신규 콘텐츠의 독립 의미/오답 검토와 UI/loader/개정 회귀 판정은 아래에 후속 기록한다. 실제 브라우저·설치본·사용자 학습 효과를 이 Node 검사로 대신하지 않는다.
