# 데스크톱 패키징

## 2026-12-01 0.2.0 통합·세CPU 패키징·공개 다운로드 완료

패키징 소스는 `cc455b89a6abcd34ec6cf18ec2426ed6ce905824`이다. 기존 main 이력을 유지해 Lite 변경을 병합했고 원본 보존 브랜치를 유지했다. [0.2.0 프리뷰](https://github.com/jbsim999/JS-edu/releases/tag/v0.2.0)에 Windows x64·Mac Intel x64·Apple Silicon arm64 앱ZIP, 동일 제품 source-context·소스출처·검증JSON·체크섬 총7첨부를 게시했다. 로컬 파일은 `dist/JavaScript-edu-0.2.0-{win-x64,mac-x64,mac-arm64}.zip`에 있다.

[desktop CI46585592060](https://github.com/jbsim999/JS-edu/actions/runs/46585592060)의 세CPU 최종ZIP 해제·전체 바이트/링크 대조·실제 앱·정상 종료·저장/복원·이동 실행이 PASS다. 각 앱에서 기존 브라우저44실습361조건·Node11실습110조건과 새 회복JS247변형397조건·대표오답263개·대안85개를 통과했다. React·TypeScript100활동은 예제 입력 비교이며 실행/컴파일/렌더링 검사가 아니다. 공개 안내55개와 회복 화면의 실제 독립 제출도 검사했다. 기존 SVG 펼침아이콘100/200%와 밝은/어두운 화면 검사를 유지했고 세CPU 합성 화면을 직접 확인했다.

동일 소스의 일반CI46585592338 4작업·고정Node CI46585592155 2작업도 success다. 원격 전송artifact SHA·인증 복호화·실제 ZIP SHA를 대조했고 공개 첨부7개의 크기/digest를 확인했다. 앱3링크는 인증 없이 실제 HTTP206/1byte 다운로드로 확인했다. [파일·플랫폼·검사 증거](desktop-0.2.0-evidence.json)를 따른다. 이 후속 문서 커밋과 패키지 생성 소스는 구분한다.

전체 Electron44.9.0·Node24.22.0 배포본과 고지/서명을 보존했다. Mac ARM 원본 Electron 전체 bundle 서명은 upstream resource envelope 부재로 FAIL인 상태를 그대로 보존했으며 개별 코드 서명과 원본 바이트 대조 PASS를 구분한다. wrapper는 미서명·미공증이며 다운로드 후 Gatekeeper, 실제 모바일·OS IME·스크린리더·실제 학습 효과는 미검증이다. 이전 패키지와 사용자 학습 데이터는 변경하지 않았다. 아래 준비/미완료/이전 버전 결과는 해당 시점의 이력이다.

## 0.2.0 소스 준비 · Lite 학습 기능 통합

기존 세CPU 정식 패키지 경로를 유지한다. 회복32강·Acorn 모듈/고지와 공개 안내55개를 제품 폴더에서 복사하고 HEAD 파일/바이트 대조에 포함한다. 확장자 없는 Acorn LICENSE는 정확한 경로만 허용한다. 기존 SVG 정렬·원본 런타임 전수대조·암호화전송·재시작보존 검사를 보존하며 새 native smoke에서 공개 안내HTTP55개, 회복247변형 전수 실행과 실제 UI 제출을 검사한다. 별도Mac Lite 빌더는 보존 브랜치에만 남기고 출시에는 사용하지 않는다.

현재 이 절은 소스 준비 상태다. 0.2.0 패키지 생성·최종해제·세CPU 실제 앱 검증·게시 식별자는 완료 후 후속 기록에 적는다. 아래0.1.3은 이전에 검증·공개한 배포본이다. [통합 범위](lite-integration.md)

## 0.1.3 최종ZIP·실제 앱 검증 완료

[v0.1.3 다운로드](https://github.com/jbsim999/JS-edu/releases/tag/v0.1.3)를 제공한다. Windows x64·Mac Intel x64·Apple Silicon arm64 모두 소스9cfdc226be2c44815d8307d99299c09f01a07c96에서 생성했다. 이번 버전에는 오답 강조·자료 카드·넓은 화면 목차와 SVG 아이콘 중앙 정렬을 포함한다. 이전0.1.2의 build-only 옵션을 사용하지 않았으며 세CPU의 최종ZIP 전수대조·실제 앱 검사와 +/−100/200% 정렬18검사를 통과했다.

공급자 배포본 전체 보존과 최종ZIP→실제 앱→공개 파일 연결은 [파일·검증 증거](desktop-0.1.3-evidence.json), [검증 기록](verification.md)을 따른다. 앱ZIP3개와 source-context·소스출처·검증JSON·SHA256SUMS를 공개한다. 대응 런타임 소스와 고정 버전은 그대로 유지했다. 로컬 dist/에도 세ZIP을 보관한다. 기존0.1.1/0.1.2 파일·태그는 교체하지 않았다.

네이티브 검사는 일회용 타깃CI의 분리 프로필에서 수행했다. wrapper는 미서명·미공증이며 인터넷 다운로드 후 Gatekeeper 승인 검사는 수행하지 않았다. 아래0.1.2 생략 및 과거 미게시 안내는 해당 버전/이전 시점의 이력이다.

## 0.1.2 생성과 요청된 검수 생략

[v0.1.2 다운로드](https://github.com/jbsim999/JS-edu/releases/tag/v0.1.2)를 공개했다. Windows x64·Mac Intel·Apple Silicon 모두 소스4478e391d76c94a44a84e58db148eba826956e44에서 생성했으며, [생성/생략/전송 기록](desktop-0.1.2-evidence.json)을 제공한다. 이번 결과는 생성 성공이고 패키지 검수는 생략했다.

사용자가 이번0.1.2의 패키징 후 검수를 생략하도록 명시했다. 기본 패키징 경로는 그대로 두고 이번 생성에는 `node scripts/package-desktop.mjs --skip-final-verification`을 사용한다. 세CPU의 정확한 소스를 선택하는 수동 workflow에서는 `source_commit=<40자리SHA>`, `skip_final_verification=true`를 지정한다.

이 결과는 `BUILT_UNVERIFIED`이며 최종ZIP 재해제/내용 전수대조와 네이티브 앱 실행은 `SKIPPED_BY_REQUEST`다. 공급자 원본 checksum·필수 구조·CPU·빌드 복사 보존·소스 동일성은 패키지를 생성하는 필수 단계로 유지한다. 암호화 전송도 `--allow-unverified`를 양쪽에 명시하고 상태를 인증 데이터에 포함한다. 전송 성공은 패키지 검수 통과를 뜻하지 않는다. 이번 생성 후 다운로드/소스 식별자는 [현재 상태](project-state.md)와 [검증 기록](verification.md)에 별도로 기록한다.

## 이전0.1.1 공개 프리뷰 이력 · 2026-10-19

사용자가 README에서 앱을 바로 다운로드하도록 후속 승인해 [v0.1.1](https://github.com/jbsim999/JS-edu/releases/tag/v0.1.1)을 게시했다. Windows x64·Mac Intel·Apple Silicon의 최종 ZIP/native CI가 모두 PASS이며, [파일·소스·CPU 검증](desktop-0.1.1-evidence.json)과 [포함 도구의 고정 소스·패치·빌드 안내](desktop-source-provenance.md)를 함께 제공한다. 단독 EXE/설치 프로그램이 아닌 전체 런타임 포함 ZIP이다. 아래 미게시·로컬 범위 문장은 이 후속 승인 이전의 빌드 계약 이력이다.

2026-10-19 사용자 승인으로 `junbo-desktop-runtime-packaging`의 전체 공급자 배포본 보존·최종 ZIP 해제 대조·네이티브 실행 계약을 적용한다. 기존0.1.0은 **Windows x64 포터블 ZIP**이고, 추가 승인된0.1.1은 **Windows x64·macOS Intel x64·Apple Silicon arm64**를 대상으로 한다. Mac 실제 검증 전에는 완료로 표시하지 않는다. 설치 프로그램·공개 릴리스는 포함하지 않는다.

Mac은 전체 `JavaScript-edu.app`을 보존하는 CPU별 ZIP이며 macOS13.5 이상이 공급자 최소 조건이다([고정 Node24.22.0 지원 표](https://raw.githubusercontent.com/nodejs/node/v24.22.0/BUILDING.md)). 원본 Electron.app과 전체 Node 배포본을 수정 없이 미서명 wrapper 안에 보관하며 각 원본의 서명 유무·검증을 별도로 기록한다. 정확한 구조와 실제 네이티브 게이트는 [Mac 패키징 계약](macos-packaging-implementation.md)을 따른다. 공개 CI에 평문 ZIP을 게시하지 않으며, 지정 수신자 전송은 [전송 계약](desktop-private-transfer.md)을 따른다.

## 사용자 실행과 데이터

ZIP을 폴더 전체로 해제한 뒤 `JavaScript-edu.exe`를 연다. Node.js나 npm의 별도 설치·PATH 변경·관리자 권한 등록은 필요하지 않다. 원본 `electron.exe`도 무결성 보존을 위해 남기며, 제품 이름 EXE는 그 파일의 바이트가 동일한 추가 복사본이다. 단일 EXE 앱으로 표현하지 않는다.

사용자별 앱 데이터에 브라우저 저장소와 첫 실행의 로컬 포트를 보관한다. 다음 실행은 같은 origin을 사용한다. 포트가 다른 프로그램에 점유되면 임의로 다른 주소로 바꿔 기록이 사라진 것처럼 보이게 하지 않고, 원인을 알리고 종료한다. 앱 폴더의 이동·교체와 사용자 데이터 보존은 분리한다. 기존 웹 브라우저판 기록의 자동 이전·클라우드 동기화는 제공하지 않는다.

## 포함 도구와 경계

| 도구 | 고정 버전 / 대상 | 원본과 고지 |
| --- | --- | --- |
| Electron 앱 셸 | 44.9.0 / win32-x64, Chromium 152.0.7977.167 | 공식 전체 ZIP, LICENSE·LICENSES.chromium.html 보존 |
| 학습 서버와 Node 실습 | Node.js 24.22.0 / win32-x64 | 공식 전체 ZIP, npm·고지 등 배포본 전체 보존 |

정확한 URL·SHA256·버전은 [공급자 설정](../desktop/vendors.json)과 [Node 공급자 기록](../runtime/node-vendor.json)을 따른다. Electron 내부 Node 버전과 별도 실행하는 학습용 Node 실행 파일을 구분한다. 원본 배포본은 재서명·리소스 편집·파일 삭제 없이 복사한다. 프로젝트 앱 자체는 **미서명**이다. 공급자 파일의 보존은 프로젝트 코드 서명을 뜻하지 않는다.

렌더러에는 Node/preload/임의 파일·명령 IPC를 제공하지 않는다. 브라우저 실습은 별도 loopback origin, Node 실습은 포함 실행 파일의 기존 권한·시간·출력 제한을 사용한다. 실행 동의·제출 판정·초안/진도 계약은 웹판과 같다. 외부 자료는 허용된 HTTPS 문서만 기본 브라우저로 연다. 교재 열람과 기본 실습은 로컬 리소스를 사용하며 외부 공식 문서 열기는 인터넷이 필요하다. OS 네트워크 격리나 Windows Job Object 기반 보안 샌드박스로 표현하지 않는다.

공급자 기준 대상은 Windows 10 이상 x64의 지원되는 서비스 채널이다. Windows 11을 권장하며 실제 검사 OS/build는 최종 근거에 별도 기록한다. 최소 OS의 모든 버전을 실제 검사한 것으로 표현하지 않는다.

## 빌드와 검증 동일성

빌드 명령은 검토한 소스를 먼저 커밋하도록 요구한다. `--allow-dirty`는 소스가 미커밋인 검증 후보만 만들며 최종 패키지는 이 옵션을 사용하지 않는다. 빌드 PC에는 긴 경로를 지원하는 PowerShell 7이 필요하다. 학습자의 앱 실행에는 PowerShell 설치가 필요하지 않다. `dist/`의 ZIP·전체 manifest·SHA256 파일은 Git에서 제외한다. 기존 검증 ZIP은 덮어쓰지 않는다.

공식 아카이브 hash → 추출한 vendor 전체 inventory → 빌드 복사본 → 최종 ZIP 실제 해제본을 경로·크기·SHA256로 비교한다. 경로 탈출·링크·대소문자 충돌·누락·추가는 거부한다. 앱의 package.json 최소 엔트리·고정 상대 경로 설정 생성·제품명 EXE 추가는 BUILD-INFO에 한정해 기록한다. 제작자 qualification·기준 답안·Git·테스트·개인 개발 산출물은 학습 앱에 넣지 않는다.

정적 무결성 검사는 네이티브 기동·실제 제출 검사를 대신하지 않는다. 최종 검증은 실제 해제본에서 실행·오답/정답·취소·종료 정리·재시작 복원·한글/공백 경로·실제 Electron page zoom 200%를 구분해 기록한다. 구현 및 실제 실행 기록은 [구현 기록](desktop-packaging-implementation.md)과 [최종 검증](desktop-packaging-verification.md)에 연결한다. 공개 다운로드 링크·태그·릴리스는 게시하지 않았다.

Electron의 고지는 FFmpeg의 LGPL 등 여러 조건을 포함하며 MIT 하나로 축약하지 않는다. 전체 원문을 보존한다. 공개 바이너리 배포에 필요한 대응 소스와 조건 확인은 별도이며 아직 완료하지 않았다. 현재 산출물은 로컬 패키지다.
