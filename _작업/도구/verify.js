// 한 번에 검증: 린트(문법·주석 묻힘) → 빌드 → 자동 시험. 결과는 통과/실패와 오류 몇 줄만 출력한다.
// 사용: node _작업/도구/verify.js          (빠른 검증 — 수정할 때마다)
//       node _작업/도구/verify.js --full   (엔진 시험 + 장기 시뮬 3종까지 — 엔진 수치를 바꿨거나 배포 직전)
const { spawnSync } = require('child_process'), path = require('path'), fs = require('fs');
const REPO = path.join(__dirname, '..', '..'), T = path.join(REPO, '_작업', '도구'), FULL = process.argv.includes('--full');
const SRC = ['core.js', 'ui.js', 'engine2.js', 'engine3.js', 'data.js', 'stars.js', 'match3d.js', 'iap.js', 'i18n.js', 'build.js'];
const CC = 'D:/프로그램 개발/_공용도구/주석검사.js';

function sh(args, ms) { const r = spawnSync(process.execPath, args, { cwd: REPO, encoding: 'utf8', timeout: ms || 600000 }); return { code: r.status, out: (r.stdout || '') + (r.stderr || '') + (r.error ? '\n' + r.error.message : '') }; }
const errLines = (out, n) => out.split('\n').map(s => s.trim()).filter(s => /실패|오류|error|Error|FAIL|불일치|의심|throw/.test(s) && !/실패 0|오류 0|errCount": 0/.test(s)).slice(0, n || 4);
const res = [];
function step(name, fn) { const t0 = Date.now(); let r; try { r = fn(); } catch (e) { r = { ok: false, why: [String(e.message).slice(0, 160)] }; } res.push({ name, ...r, s: ((Date.now() - t0) / 1000).toFixed(0) }); }

// 1) 린트: 문법 검사 + 주석에 묻힌 명령 검사
step('린트', () => {
  const bad = [];
  for (const f of SRC) { const r = sh(['--check', f]); if (r.code !== 0) bad.push(`${f}: ${errLines(r.out, 1)[0] || '문법 오류'}`); }
  if (fs.existsSync(CC)) { const r = sh([CC, ...SRC]); if (!/이상 없음/.test(r.out)) bad.push(...r.out.trim().split('\n').slice(-4)); }
  return { ok: !bad.length, why: bad.slice(0, 5) };
});
// 2) 빌드
step('빌드', () => { const r = sh(['build.js']); return { ok: r.code === 0 && /built/.test(r.out), why: r.code === 0 ? [] : r.out.trim().split('\n').slice(-3) }; });
// 3) 자동 시험(핵심 · 결제 · 번역)
const TESTS = [['핵심(저장·불러오기)', 'core-test.js', [REPO]], ['결제', 'iap-test.js', []], ['번역', 'i18n-test.js', []]];
if (FULL) {
  const E = path.join(REPO, 'engine3.js');
  for (const t of ['e3auto', 'e3dead', 'e3ko', 'e3nan', 'e3pk', 'e3setp', 'e3side', 'e3sub']) TESTS.push(['엔진 ' + t, t + '-test.js', [E]]);
  TESTS.push(['육성 모드', 'pl-test.js', [REPO]]);
}
for (const [name, f, args] of TESTS) step(name, () => {
  const r = sh([path.join(T, f), ...args]); const sum = (r.out.trim().split('\n').reverse().find(s => /통과|결과/.test(s)) || '').trim();
  return { ok: r.code === 0 && !/[1-9]\d* *실패|실패 *[1-9]/.test(sum) && !/결과: *실패/.test(sum), sum, why: r.code === 0 && !/실패 *[1-9]|[1-9]\d* *실패/.test(sum) ? [] : errLines(r.out) };
});
// 4) 장기 시뮬(--full 만): 오류 0, 시즌마다 불러오기 OK
if (FULL) for (const m of [['player', '15'], ['mgr', '15'], ['wc', '30']]) step('장기 시뮬 ' + m[0], () => {
  const r = sh([path.join(T, 'bfmsim.js'), REPO, ...m], 1800000); const ec = (r.out.match(/"errCount":\s*(\d+)/) || [])[1];
  const bad = (r.out.match(/"?불러오기"?:\s*"?(?!OK)[^",\s]+/g) || []).length;
  return { ok: r.code === 0 && ec === '0' && !bad, sum: `errCount ${ec}, 불러오기 실패 ${bad}`, why: ec === '0' && !bad ? [] : errLines(r.out) };
});

const nf = res.filter(r => !r.ok).length;
console.log(`verify${FULL ? ' --full' : ''}: ${nf ? '실패' : '통과'} (${res.length - nf}/${res.length})`);
for (const r of res) { console.log(`  ${r.ok ? '통과' : '실패'}  ${r.name}${r.sum ? ' — ' + r.sum : ''} (${r.s}초)`); if (!r.ok) for (const w of (r.why || []).slice(0, 4)) console.log('        ' + String(w).slice(0, 160)); }
process.exitCode = nf ? 1 : 0;
