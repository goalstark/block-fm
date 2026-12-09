// 핵심 기능 최소 시험(12/10) — 깨지면 안 되는 것만: 새 게임 3모드 시작, 진행, 저장 → 불러오기, 이전 저장 호환, 손상 저장 처리
// 로그인은 없음(서버 없는 게임). 구매 아이템 보존은 iap-test.js 가 맡음.
// 사용: node core-test.js <저장소 경로>
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = process.argv[2] || path.join(__dirname, '..', '..');
const R = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
function boot() {
  const js = ['const E=(()=>{const module={};\n' + R('engine2.js') + '\nreturn module.exports;})();', R('data.js'), R('stars.js'), R('core.js')].join('\n;\n') + '\n;__out.Core=API2;';
  const ctx = { __out: {}, console, Date, Math, JSON }; vm.createContext(ctx); vm.runInContext(js, ctx); return ctx.__out.Core;
}
let pass = 0, fail = 0; const ok = (c, t) => { if (c) pass++; else { fail++; console.log('실패: ' + t); } };
const run = (t, f) => { try { f(); } catch (e) { fail++; console.log('실패: ' + t + ' — ' + String(e && e.message).slice(0, 120)); } };
const days = (C, n) => { for (let i = 0; i < n; i++) { const pm = C.step(); if (pm || C.G.pendingMine) { C.prepareMine(); if (C.G.mm) C.autoMine(); } } };
const look = { skin: 'tan', hair: 'black', style: 'short' };
const proClub = (C) => C.G.clubs.find(c => c.kind === 'pro' && c.cc === 'KOR' && c.tier === 1);

// 1) 육성 모드: 시작 → 60일 진행 → 저장 → 새로 켠 게임에서 불러오기 → 같은 상태 → 계속 진행
run('육성 모드', () => {
  const C = boot(); C.newWorld(101, ['KOR', 'ENG']); const club = proClub(C);
  C.createMe({ name: '시험선수', h: 180, prefs: [], trait: 'grinder', pos: 'ST', club: club.id, nat: 'KOR', age: 22, look });
  ok(C.G.v === 2 && C.me(), '육성 시작');
  days(C, 60); const s1 = C.serialize(), day = C.G.day, name = C.me().name;
  const C2 = boot(); C2.load(s1);
  ok(C2.G.day === day && C2.me() && C2.me().name === name, '불러오기 뒤 날짜·내 선수 유지');
  ok(C2.serialize() === s1, '저장 → 불러오기 → 저장 결과가 같음');
  days(C2, 30); ok(C2.G.day > day, '불러온 뒤 계속 진행');
});

// 2) 감독 모드
run('감독 모드', () => {
  const C = boot(); C.newWorld(202, ['KOR', 'ENG']); const club = proClub(C);
  C.createMgr({ name: '시험감독', club: club.id, nat: 'KOR', look });
  ok(C.G.mode === 'mgr' && C.G.mgr, '감독 시작');
  days(C, 45); const s = C.serialize(); const C2 = boot(); C2.load(s);
  ok(C2.G.mode === 'mgr' && C2.G.day === C.G.day, '감독 저장·불러오기');
});

// 3) 월드컵 모드
run('월드컵 모드', () => {
  const C = boot(); C.wcStart({ seed: 303, name: '시험감독', nat: 'KOR', draw: 'real', look });
  ok(!!C.G, '월드컵 시작'); days(C, 20); const s = C.serialize(); const C2 = boot(); C2.load(s);
  ok(C2.G.day === C.G.day, '월드컵 저장·불러오기');
});

// 4) 저장 형식: 번호가 바뀌면 이전 저장 변환 코드가 필요(CLAUDE.md 규칙 1)
run('저장 형식', () => { const C = boot(); C.newWorld(404, ['KOR']); ok(C.G.v === 2, `저장 형식 번호가 2가 아님(${C.G.v}) — 이전 저장 변환 코드와 시험을 같이 만들 것`); });

// 5) 이전 버전 저장 파일(_작업/시험저장/*.json)이 있으면 모두 불러와 진행해 봄
run('이전 저장', () => {
  const dir = path.join(REPO, '_작업', '시험저장'); if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const C = boot(); let err = null; try { C.load(fs.readFileSync(path.join(dir, f), 'utf8')); days(C, 10); } catch (e) { err = e.message; }
    ok(!err, `이전 저장 ${f}: ${err}`);
  }
});

// 6) 손상된 저장: 게임이 이상한 상태로 바뀌지 않고 오류로 끝나야 함(화면은 이 오류를 받아 안내)
run('손상 저장', () => {
  const C = boot(); C.newWorld(505, ['KOR']); const d = C.G.day;
  let threw = false; try { C.load('{"v":2,"clubs":'); } catch (e) { threw = true; } ok(threw, '깨진 저장에서 오류가 나지 않음');
  ok(C.G.day === d, '깨진 저장 뒤 현재 게임이 바뀜');
});

console.log(`핵심 시험: 통과 ${pass} / 실패 ${fail}`);
process.exitCode = fail ? 1 : 0;
