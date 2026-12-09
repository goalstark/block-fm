# BFM — 먼저 읽을 것 (공통 원칙은 상위 `D:\프로그램 개발\CLAUDE.md`)
- 시작 전: `기획의도.md` → `결정기록.md` → `다음할일.md`. 엔진은 `bfm-engine-design.md`, 화면은 `fm-detail-spec.md`.
- 원본은 맨 위 `core.js ui.js engine2.js engine3.js data.js stars.js match3d.js iap.js i18n.js style.css` → `node build.js` → `www/index.html`. `src/`는 옛 사본, 고치지 않음.
- main push = APK 릴리스(goalstark/bfm-download). 서명 지문 검사 지우지 않음. 서버 없음, 저장은 IndexedDB `fsim/save`, 설정은 localStorage `bfm_*`.
- 저장 형식 `G.v`를 바꾸면 이전 저장 변환 코드 + 이전 저장 파일(`_작업/시험저장/`) 불러오기 시험을 같이 만든다.
- 실제 팀·선수 이름·로고 금지(가명). 화면 디자인·경기 연출·유니폼 색은 시안 먼저.

## 작업 규칙 (사용량 아끼며 검증)
- 큰 수정은 코드 작성 전에 계획(바꿀 파일과 방법)을 보여 주고 확인받는다.
- 기능은 작게 나눠 하나씩 진행한다.
- 수정할 때마다 `검증.bat`(= `node _작업/도구/verify.js`)만 실행한다. 전체 파일 재검토·스크린샷·서브에이전트 검증은 하지 않는다.
- verify 통과하면 git 커밋한다(커밋은 goalstark 이름, 한국어 메시지).
- 엔진 수치를 바꿨으면 `검증.bat --full`(엔진 시험 + 장기 시뮬 3종)까지 돌린다.
- 전체 검증(`CHECKLIST.md`)은 기능 묶음 완성 때나 배포 직전, 대표님이 요청할 때만 한다.
- 로그·명령 출력은 필요한 부분만 잘라 읽는다(tail, grep).
- 답변·진행 메모는 한국어, 보고는 완료/미완료로 나눈다.
