<!-- branch-work-report:start -->
# 수정본 보존 브랜치 작업 보고

- 브랜치: `codex/import-javascript-edu-lite`
- 갱신일: 2026-11-05. 사용자 공개 푸시 승인 후 보존.
- 기준: hwakyeongso/javascript-edu-lite의 main, `6e7a3c00b01f9ea17370a46703fed216a0b8353f`. 원래 JS-edu main b06ce3b와 공통 조상이 없는 별도 이력이다. 미병합 선행 작업 없음.
- 목적: 원본 저장소 삭제에 대비해 수정본의 코드와 원래 2개 커밋을 이 저장소에 보존한다.
- 누적 변경: 기존 JS-edu 대비 복습 경로, 따라쓰기·타자 연습·코드 분석·개발 영어, 교재 보완, Mac Lite 등이 포함되어 있다. 이번 보존 작업은 원본 코드 수정 없이 이 README 상단 보고서만 추가한다.
- 검증: 원본 Git 객체와 완전한 로컬 bundle 검증, bundle 단독 오프라인 복원 시 커밋/전체 tree 일치 확인. 보고서 외 파일은 원본 tree와 대조한다.
- 미실행: 앱 테스트·실제 화면·Mac/Windows 빌드. 이번 작업은 보존이며 개선판의 기능/교육 효과 검증은 아니다. 기존 main 병합·패키지 교체·원본 저장소 삭제는 수행하지 않는다.
- 확인: [원본 보존 커밋](https://github.com/jbsim999/JS-edu/commit/6e7a3c00b01f9ea17370a46703fed216a0b8353f), [기존 main](https://github.com/jbsim999/JS-edu/tree/b06ce3bb5dce5ac2aaecd79c9f7fcaa194934b01), [학습 작성 기획](docs/sol-hand-coding-implementation-brief.md). 로컬 bundle은 GitHub 첨부가 아니다.

<!-- branch-work-report:end -->

# JavaScript-edu Lite

[jbsim999/JS-edu](https://github.com/jbsim999/JS-edu)를 바탕으로 기능을 더한 버전이에요.
원본 README는 [docs/upstream-README.md](docs/upstream-README.md)에 그대로 있어요.

## 원본과 달라진 점

| 위치 | 내용 |
| --- | --- |
| `web/features/` | 타자 연습(`typing-practice`), 따라 치기(`guided-coding`), 코드 분석(`code-analysis`), 개발 영어(`developer-english`), 복습(`recovery-*`) |
| `curriculum/recovery/` | 복습 문제 추가 |
| `curriculum/lessons/` | 레슨 문장 다듬기, 코드 조각이 잘리지 않게 수정 |
| `web/vendor/acorn/` | 코드 분석에 쓰는 JavaScript 파서 |
| `desktop/macos-lite/`, `desktop/lite-service.mjs`, `scripts/package-macos-lite.mjs` | Mac 전용 가벼운 네이티브 앱 (Swift). **Windows에서는 쓰지 않아요** |
| `tests/` | 새 기능 테스트 (`typing-practice`, `guided-coding`, `code-analysis`, `recovery-*`, `macos-lite`) |

## Windows에서 실행하기

1. [nodejs.org](https://nodejs.org)에서 **Node.js 22 이상** 설치
2. 이 저장소에서 **Code → Download ZIP** → 압축 풀기
3. 압축 푼 폴더에서 PowerShell을 열고 실행

   ```powershell
   npm run dev
   ```

4. 터미널에 나온 `http://127.0.0.1:…` 주소를 브라우저로 열기

따로 설치할 패키지는 없어요.

## Windows 앱(.exe)으로 만들고 싶다면

AI 코딩 도구에 이렇게 맡기면 돼요.

> 이 저장소의 `scripts/package-desktop.mjs`로 win-x64 빌드를 만들어줘.
> `web/features/`에 새로 추가된 기능들이 빌드에 모두 들어가는지 확인하고, `npm test`가 통과하는지도 확인해줘.
> `desktop/macos-lite/`는 Mac 전용이니까 건드리지 마.

## 확인 명령

```powershell
npm test          # 단위·통합 테스트
npm run check     # 검증 + 문법 + 테스트 + 커리큘럼 + 복습 문제 전체
```
