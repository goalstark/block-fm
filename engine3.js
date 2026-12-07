// ===== BFM 새 경기 엔진(시연판) — FM 방식: 결과를 미리 정하지 않고 22명의 판단·물리 시뮬레이션에서 결과가 나온다 =====
// 좌표: 미터. 경기장 105 × 68. x=0 왼쪽 골라인, y=0 위쪽 터치라인. 팀 0(홈)은 전반에 +x 방향으로 공격.
// 시간: 고정 단계 dt = 0.05초(20Hz). 경기 시계는 실제 시간과 같음(90분 = 5400초 + 추가시간).
// 공개: NE.create(home, away, opts) → 경기 객체 m. m.step() 한 단계 진행, m.runToEnd() 끝까지.
(function (root) {
  'use strict';
  const L = 105, W = 68, GH = 3.66, GTOP = 2.44, DT = 0.05;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- 포메이션: 슬롯별 기준 위치 (u: 자기 골라인에서 앞으로, v: 왼쪽→오른쪽) ----------
  // [수비 시 u, 공격 시 u, v]  (공이 가운데 있을 때 기준. 실제 목표는 공 위치로 밀고 당김)
  const SLOT_BASE = {
    GK: [4, 10, 34], CB: [24, 40, 0], FB: [26, 56, 0], DM: [36, 52, 34], CM: [42, 62, 0], AM: [52, 74, 34], W: [50, 82, 0], ST: [58, 88, 34]
  };
  function formSlots(form, xi) {                                  // 슬롯 순서(engine2 FORMATIONS와 같음) → 기준 위치. 같은 종류 여러 명이면 좌우로 펼침
    const subs = xi.map(p => p.slot), cnt = {}, idx = {}; subs.forEach(s => cnt[s] = (cnt[s] || 0) + 1);
    return subs.map((s, i) => { const k = idx[s] = (idx[s] || 0) + 1, n = cnt[s], b = SLOT_BASE[s] || SLOT_BASE.CM; let v = b[2];
      if (s === 'CB') v = n === 1 ? 34 : n === 2 ? (k === 1 ? 26 : 42) : [20, 34, 48][k - 1];
      else if (s === 'FB') v = n === 2 ? (k === 1 ? 6 : 62) : k === 1 ? 6 : 62;
      else if (s === 'W') v = k === 1 ? 8 : 60;
      else if (s === 'CM') v = n === 1 ? 34 : n === 2 ? (k === 1 ? 26 : 42) : [20, 34, 48][k - 1];
      else if (s === 'DM') v = n === 1 ? 34 : (k === 1 ? 28 : 40);
      else if (s === 'AM') v = n === 1 ? 34 : (k === 1 ? 24 : 44);
      else if (s === 'ST') v = n === 1 ? 34 : (k === 1 ? 29 : 39);
      if (form && form[0] === '5' && s === 'FB') v = k === 1 ? 5 : 63;
      return { du: b[0], au: b[1], v };
    });
  }
  // 역할별 화면 행동: au/du 공격·수비 높이(m), wide 측면 유지(+)·안쪽(−), run 침투 빈도, press 압박 참여, cross/pass/thr/shoot/drib 선택 가중, tgt 공중볼 표적, drop 내려와 받기
  const ROLE_FX = {
    gk_trad: {}, gk_sweep: { au: 6, sweep: 1 },
    cb_stop: { press: 1.3, mark: 1.3 }, cb_cover: { du: -3, mark: 0.9 }, cb_bp: { pass: 1.15, thr: 1.2, drib: 1.1 },
    fb_def: { au: -14, cross: 0.8 }, fb_att: { au: 10, cross: 1.3, run: 1.3 }, fb_inv: { au: 3, inside: 1 },
    dm_anchor: { au: -6, run: 0.3, press: 0.8 }, dm_dlp: { au: -3, pass: 1.15, thr: 1.35 }, dm_bwm: { press: 1.5, tackle: 1.3 },
    cm_b2b: { au: 7, run: 1.4, press: 1.2 }, cm_pm: { pass: 1.15, thr: 1.3 }, cm_dest: { press: 1.4, tackle: 1.3, au: -3 }, cm_mez: { wide: 0.5, run: 1.3 },
    am_tre: { press: 0.3, pass: 1.1, thr: 1.4, drib: 1.1 }, am_sh: { au: 8, run: 1.6, shoot: 1.15 }, am_hs: { wide: 0.4, thr: 1.2 },
    w_wing: { wide: 1, cross: 1.35, drib: 1.1 }, w_if: { inside: 1, shoot: 1.25, run: 1.3 }, w_iw: { inside: 0.6, pass: 1.1 }, w_wm: { au: -8, press: 1.2, cross: 1.1 },
    st_tgt: { tgt: 1, drop: 0.3 }, st_poach: { run: 1.5, shoot: 1.15, press: 0.7 }, st_comp: { drop: 0.3 }, st_f9: { drop: 1, pass: 1.15, thr: 1.2, run: 0.6 }, st_press: { press: 1.8, run: 1.2 }
  };
  const ROLE_DEF = { GK: 'gk_trad', CB: 'cb_cover', FB: 'fb_def', DM: 'dm_anchor', CM: 'cm_b2b', AM: 'am_tre', W: 'w_wing', ST: 'st_comp' };
  // 개인 선호 플레이(게임의 PREFS와 같은 12종): 포지션별 후보 중 그 선수 능력치가 가장 높은 2개가 그 선수의 습관이 됨
  const PREF_POS = { ST: ['fin', 'head', 'long', 'onetwo', 'drib', 'thru'], W: ['drib', 'onetwo', 'cross', 'fin', 'long', 'thru'], AM: ['thru', 'onetwo', 'long', 'drib', 'fin', 'build'], CM: ['build', 'thru', 'long', 'onetwo', 'tkl', 'drib'], DM: ['tkl', 'build', 'aer', 'thru', 'long'], FB: ['cross', 'tkl', 'drib', 'onetwo', 'build', 'aer'], CB: ['aer', 'tkl', 'build', 'head', 'long'], GK: ['save', 'dist', 'build', 'aer'] };
  const PREF_AT = { drib: ['DRI', 'AGI'], onetwo: ['PAS', 'OTB'], long: ['FIN', 'TEC'], fin: ['FIN', 'COM'], head: ['HEA', 'JUM'], cross: ['CRS'], thru: ['PAS', 'VIS'], build: ['PAS', 'DEC'], tkl: ['TAK', 'MAR'], aer: ['HEA', 'JUM'], save: ['REF', 'HAN'], dist: ['KIC', 'DEC'] };
  const PREF_KO = { drib: '드리블 돌파', onetwo: '2대1 패스', long: '중거리 슛', fin: '박스 안 마무리', head: '헤딩', cross: '크로스', thru: '스루패스', build: '빌드업 패스', tkl: '태클·인터셉트', aer: '공중볼 수비', save: '슈팅 선방', dist: '킥 배급' };
  // 화면에서 고른 선호 플레이(30여 가지)를 엔진의 12가지 묶음으로 맞춤(12/06: 'cutin'·'thruP'처럼 고른 플레이가 엔진 선택지에 ★로 안 붙던 문제)
  const PF_TAG = { fin: 'fin', oneT: 'fin', chip: 'fin', volley: 'fin', head: 'head', long: 'long', setD: 'long', drib: 'drib', cutin: 'drib', turn: 'drib', dribOut: 'drib', onetwo: 'onetwo', cross: 'cross', crossO: 'cross', cutback: 'cross', setCross: 'cross', thru: 'thru', thruP: 'thru', build: 'build', prog: 'build', longP: 'build', safe: 'build', setShort: 'build', holdup: 'build', tkl: 'tkl', tackle: 'tkl', intercept: 'tkl', press: 'tkl', jockey: 'tkl', block: 'tkl', cover: 'tkl', foul: 'tkl', aer: 'aer', aerial: 'aer', clear: 'aer', catchB: 'aer', punch: 'aer', save: 'save', dive: 'save', stand: 'save', narrow: 'save', wait: 'save', sweep: 'save', dist: 'dist', distL: 'dist', distS: 'dist', throwQ: 'dist' };
  function prefsOf(p, sub) { if (p.prefs && p.prefs.length) return [...new Set(p.prefs.map(k => PF_TAG[k]).filter(Boolean))]; const c = (PREF_POS[sub] || PREF_POS.CM).map(k => [k, PREF_AT[k].reduce((s, a) => s + ((p.a && p.a[a]) || 50), 0) / PREF_AT[k].length]).sort((a, b) => b[1] - a[1]); return c.slice(0, 2).map(x => x[0]); }
  const CK_KO = { near: '니어포스트로 짧게', far: '파포스트로 길게', spot: '페널티 지점으로', early: '얼리 크로스', low: '낮고 빠른 땅볼 크로스', cutback: '컷백', edge: '박스 바깥으로' };
  const FAM = { GK: { GK: 1, CB: 0.2, FB: 0.2, DM: 0.2, CM: 0.2, AM: 0.2, W: 0.2, ST: 0.2 }, CB: { GK: 0.1, CB: 1, FB: 0.85, DM: 0.85, CM: 0.6, AM: 0.4, W: 0.35, ST: 0.3 }, FB: { GK: 0.1, CB: 0.8, FB: 1, DM: 0.7, CM: 0.7, AM: 0.55, W: 0.85, ST: 0.4 }, DM: { GK: 0.1, CB: 0.85, FB: 0.7, DM: 1, CM: 0.92, AM: 0.75, W: 0.55, ST: 0.4 }, CM: { GK: 0.1, CB: 0.6, FB: 0.65, DM: 0.93, CM: 1, AM: 0.93, W: 0.8, ST: 0.55 }, AM: { GK: 0.1, CB: 0.4, FB: 0.5, DM: 0.7, CM: 0.93, AM: 1, W: 0.92, ST: 0.85 }, W: { GK: 0.1, CB: 0.35, FB: 0.8, DM: 0.5, CM: 0.8, AM: 0.93, W: 1, ST: 0.85 }, ST: { GK: 0.1, CB: 0.3, FB: 0.35, DM: 0.4, CM: 0.6, AM: 0.92, W: 0.9, ST: 1 } };
  const SHOT_ERR = 1.45;   // 12/04 보정: 슛 방향 오차 배율(1.33 → 1.45, 단계1 판단 주기·도착 시간 도입 후 다시 맞춤)
  const SAVE0 = 0.41;   // 12/04 보정: 0.31 → 0.35 → 0.39 → 0.41(v42 스로인 멈춤 버그를 고치자 멈춘 경기 2.6%가 사라져 득점이 2.95로 올라 다시 맞춤)
  let DEF_THINK = 0.6;   // 12/04 단계1: 수비 중 판단 주기 배율
  const PHYS_K = { PAC: 1, STA: 1, STR: 1, AGI: 1, JUM: 1 };
  const MENT_K = { DEC: 1, COM: 1, VIS: 1, POS: 1, MAR: 1, OTB: 1 };
  // 12/04 그록 요구 8·9: 튜닝용 파라미터 표(경기 중 피로·교체·감독이 판단에 주는 영향)
  const TUNE = {
    shotPos: { W: 1.5, AM: 1.3, CM: 1.25, DM: 1.1 }, shotGateCM: 60,   // 포지션별 슈팅 의지(12/04: 골의 66%가 스트라이커 → 실제 축구처럼 측면·중앙 미드필더도 슈팅), 미드필더 중거리 시작 위치(상대 골문 쪽 60m부터)
    runIn: { W: 0.42, AM: 0.3, CM: 0.3 }, lateRun: 0.03, cutIn: 1.7,   // 12/05 골 분산: 침투 방향 안쪽 비율(측면 공격수는 대각선으로 파고듦), 크로스 상황 미드필더 늦은 박스 침투 빈도, 측면 공격수 안쪽 드리블(컷인) 가중
    rtPos: { GK: 0, CB: 0.25, FB: 0.5, DM: 0.3, CM: 0.15, AM: 0.3, W: 0.45, ST: 0.15 },   // 평점 포지션 보정(측정 평균 → 약 6.8)
    fatT: 0.85, fatR: 0.35,   // 경기 중 체력(en)이 0.85 아래로 내려가면 피로도 0→1(0.5에서 최대)
    techFat: 5, mentFat: 9,   // 피로도 최대일 때 기술 능력치 −5, 정신(판단·침착·시야·위치·마크·침투) −9
    tiredRisk: 0.45, tiredSafe: 0.12,   // 피로도에 따라 위험한 선택(스루·드리블·중거리·칩·제치기) 점수 −45%까지, 안전한 짧은 패스·지키기 +12%까지
    noiseFat: 0.0035,         // 판단 흔들림(온도) + 피로도 × (1 − 침착성)
    mgrNoise: 0.3,            // 감독 조직력(전술 능력·숙련도) 낮을수록 판단 흔들림 증가
    freshT: 600, freshThink: 0.8, freshRun: 1.4, freshFocus: 6, freshSprint: 5,   // 교체 투입 후 10분: 판단 주기 0.8배, 침투 1.4배, 집중력 +6, 5m 넘게 떨어진 목표엔 전력 질주
    dayVar: 2.5               // 그날 팀 분위기 편차
  };
  const fatOf = (p) => p._fat || 0;
  const A = (p, k) => (((p.a && p.a[k]) || 50) * (PHYS_K[k] ? 1 : (p._fam == null ? 1 : 1 - (1 - p._fam) * 0.22))) + (p._form || 0) - (p._tired || 0) * (k === 'PAC' || k === 'STA' || k === 'AGI' || k === 'DEC' ? 1 : 0.4) - (PHYS_K[k] ? 0 : fatOf(p) * (MENT_K[k] ? TUNE.mentFat : TUNE.techFat));   // 능력치 × 포지션 숙련도(기술·정신) + 그날 컨디션 − 쌓인 피로 − 경기 중 피로(기술·정신)
  function fitErr(q, tac) {                                       // 팀 약속과 선수의 궁합: 지시가 요구하는 능력이 모자라면 실행 오차가 커짐(엇박자)
    const b = tac.build == null ? 1 : tac.build, tp = tac.tempo == null ? 1 : tac.tempo, ks = [];
    if (b === 0) ks.push('PAS', 'TEC', 'COM'); if (b === 2) ks.push('PAS', 'VIS'); if (tp === 2) ks.push('DEC', 'TEC'); if (!ks.length) return 1;
    const avg = ks.reduce((s, k) => s + A(q.p, k), 0) / ks.length; return clamp(1 + (66 - avg) / 110, 0.86, 1.3); }
  const _A_unused =(p, k) => ((p.a && p.a[k]) || 50) + (p._form || 0) - (p._tired || 0) * (k === 'PAC' || k === 'STA' || k === 'AGI' || k === 'DEC' ? 1 : 0.4);   // 능력치 + 그날 컨디션 − 피로

  function create(home, away, opts) {
    opts = opts || {};
    const rnd = mulberry32((opts.seed >>> 0) || 1), R = () => rnd(), gauss0 = () => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }, gauss = () => { let u = 0, v = 0; while (!u) u = R(); v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const m = { t: 0, half: 1, clock: 0, score: [0, 0], log: [], ev: [], stats: [mkStat(), mkStat()], over: false, pause: 0, restart: null, R, opts,
      teams: [mkTeam(home, 0), mkTeam(away, 1)], ball: { x: L / 2, y: W / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: null, lastTeam: -1, pass: null, shot: null, spin: 0 },
      stopAt: 1e9, addT: 20, ref: { name: opts.refName || '', strict: clamp(opts.refStrict || (1 + gauss0() * 0.18), 0.7, 1.4) },  choice: null, kickTeam: 0, possT: [0, 0], dbg: { ch: {}, lost: {}, sample: [] } };
    function mkStat() { return { sh: 0, sot: 0, xg: 0, pa: 0, pc: 0, cr: 0, off: 0, fo: 0, co: 0, yc: 0, tk: 0, int: 0, poss: 0, sv: 0 }; }
    function mkTeam(T, ti) {
      const slots = formSlots(T.tactic && T.tactic.formation, T.xi), tac = T.tactic || {}, day = gauss() * TUNE.dayVar;   // 그날 팀 분위기
      T.xi.concat(T.bench || []).forEach(p => { p._fat = 0; });   // 경기 중 피로는 새 경기마다 0에서
      T.xi.forEach(p => { p._form = +clamp(day + gauss() * 4, -9, 9).toFixed(1); p._tired = Math.max(0, (90 - (p.cond == null ? 95 : p.cond)) * 0.5); });   // 선수마다 그날 컨디션(±), 쌓인 피로
      const home = ti === 0 && !opts.neutral ? 1.2 : 0; T.xi.concat(T.bench || []).forEach(p => { p._form = +(p._form + home).toFixed(1); });   // 홈 이점(중립 경기장이면 없음)
      const org = clamp(((tac.coach == null ? 60 : tac.coach) + (tac.fam == null ? 80 : tac.fam)) / 2, 35, 100);   // 감독 전술 능력·전술 숙련도 → 위치 규율
      const ps = T.xi.map((p, i) => { const slotSub = p.slot || p.sub; p._fam = (FAM[p.sub] || FAM.CM)[slotSub] == null ? 1 : (FAM[p.sub] || FAM.CM)[slotSub]; const pac = A(p, 'PAC'), agi = A(p, 'AGI');
        return { ti, i, p, name: p.name, sub: p.slot || p.sub, rfx: ROLE_FX[p.role] || ROLE_FX[ROLE_DEF[p.slot || p.sub]] || {}, gk: i === 0, me: !!p.me, x: 0, y: 0, vx: 0, vy: 0, fx: 1, fy: 0, slot: slots[i],
          vmax: 5.6 + pac / 100 * 3.4, acc: 3.5 + agi / 100 * 4, sta: 1, en: 1, dec: 0, tk: 0, ctrl: 0, run: null, mark: null, yc: 0, off: false, scan: 0, foot: p.foot || 'R', pf: prefsOf(p, p.slot || p.sub) }; });
      ps.forEach(q => { q.fitE = fitErr(q, tac); });
      (T.bench || []).forEach(p => { p._form = +clamp(day + gauss() * 4, -9, 9).toFixed(1); p._tired = Math.max(0, (90 - (p.cond == null ? 95 : p.cond)) * 0.5); });
      if (tac.mark == null) tac.mark = 1;
      return { ti, T, tac, ps, dir: ti === 0 ? 1 : -1, name: T.name, col: T.col, col2: T.col2, bench: (T.bench || []).slice(), subs: 0, subWin: 0, lastWin: -9, org, style: T.style || 'balanced', atkT: 0, adaptT: 0 };
    }
    // 방향 변환
    const U = (tm, x) => tm.dir > 0 ? x : L - x, X = (tm, u) => tm.dir > 0 ? u : L - u;
    const opp = (ti) => m.teams[1 - ti]; m.pv = [0, 0]; const pvAll = () => { m.pv[0]++; m.pv[1]++; };
    const ST0 = () => ({ pa: 0, pc: 0, kp: 0, sh: 0, sot: 0, g: 0, as: 0, tk: 0, int: 0, clr: 0, blk: 0, sv: 0, ga: 0, fo: 0, fd: 0, yc: 0, rc: 0, drb: 0, drbL: 0, air: 0, lost: 0, on: 0, off: null, heat: new Array(60).fill(0) });
    const stOf = (q) => q.p._st || (q.p._st = ST0());
    const lead = (ti) => m.score[ti] - m.score[1 - ti];
    const mtC = [{}, {}]; const mentOf = (tm) => { const c = mtC[tm.ti]; if (c.k1 === m.clock && c.k2 === m.half && c.k3 === m.score[0] && c.k4 === m.score[1] && c.k5 === tm.tac.ment && c.k6 === m.addN) return c.r; c.k1 = m.clock; c.k2 = m.half; c.k3 = m.score[0]; c.k4 = m.score[1]; c.k5 = tm.tac.ment; c.k6 = m.addN; return (c.r = mentOf0(tm)); };
    const mentOf0 = (tm) => { const base = tm.tac.ment == null ? 1 : tm.tac.ment; if (opts.userTeam === tm.ti) return base; /* 사람 감독이 고른 성향은 그대로(12/05) */ const mn = m.minute ? m.minute() : 1, d = lead(tm.ti); if (d >= 3) return 0; if (mn >= 70 && d < 0) return 2; if (mn >= 80 && d > 0) return 0; return base; };   // 지고 있으면 70분부터 공격적으로, 이기고 있으면 80분부터 지키기
    const say = (txt, k) => { m.log.unshift({ min: m.minute ? m.minute() : 1, t: txt, k: k || '' }); if (m.log.length > 800) m.log.pop(); };
    const mm = () => Math.min(m.half === 1 ? 45 : 90, Math.floor(m.clock / 60) + 1) + (m.half === 2 && m.clock < 45 * 60 ? 45 : 0);
    const halfLen = () => m.half <= 2 ? 45 : 15, halfBase = () => [0, 45, 90, 105][m.half - 1];
    m.minute = () => halfBase() + Math.min(halfLen(), Math.floor(m.clock / 60) + 1);
    m.clockStr = () => { if (m.so) return '승부차기'; const base = halfBase(), hl = halfLen(), mn = Math.floor(m.clock / 60); return mn >= hl ? `${base + hl}+${mn - hl + 1}'` : `${base + mn + 1}'`; };

    // ---------- 배치 ----------
    function koSpot(tm, q, kt) {                                       // 킥오프 자리: 모두 자기 진영, 상대 팀은 센터서클(9.15m) 밖(12/05 "시작 전에 상대가 공에 달려듦" 수정)
      const s = q.slot; let u = Math.min(s.du * 0.85, 48), v = s.v; if (q.gk) u = 4;
      if (tm.ti === kt && q.sub === 'ST') { u = 49.6; v = q === firstOf(tm, 'ST') ? 33 : 37; }
      let x = X(tm, u), y = v; if (tm.ti !== kt && !q.gk) { const dx = x - L / 2, dy = y - W / 2, d = hyp(dx, dy); if (d < 10) { const k = 10 / (d || 1); x = L / 2 + dx * k; y = W / 2 + dy * k; if (U(tm, x) > 49.5) x = X(tm, 49.5); } }
      return [x, y]; }
    function kickoffPos(kt) {
      m.teams.forEach(tm => tm.ps.forEach(q => { const [x, y] = koSpot(tm, q, kt); q.x = x; q.y = y; q.vx = q.vy = 0; q.run = null; })); pvAll();
      m.restart = null; const b = m.ball; b.x = L / 2; b.y = W / 2; b.z = b.vx = b.vy = b.vz = 0; b.pass = b.shot = null;   /* 전반 끝에 남은 스로인 등 재개는 버림(후반 킥오프 때 상대가 공 옆에 와 있던 원인) */
      const kt0 = m.teams[kt], st = firstOf(kt0, 'ST') || kt0.ps[9]; st.x = L / 2 - kt0.dir * 0.6; st.y = W / 2; pvAll(); give(st, true); st.rs = 'ko'; st.dec = 0.15; m.kickTeam = kt; m.pause = 1.2;   // 휘슬 뒤 바로 첫 패스(상대가 다가올 틈 없음)
    }
    function firstOf(tm, sub) { return tm.ps.find(q => q.sub === sub && !q.red); }
    function give(q, quiet, why) { const b = m.ball, pk0 = b.pass; give0(q, quiet, why); q.oneT = false; q.pressCut = false; if (quiet || !m.teams) return;
      const tm = m.teams[q.ti], tac = tm.tac, tempo = tac.tempo == null ? 1 : tac.tempo, [, nd0] = nearestOpp(q), u = U(tm, q.x), tf = [1.2, 1, 0.82][tempo];
      let d0 = 0.9 + (1 - A(q.p, 'DEC') / 100) * 0.5 + (1 - A(q.p, 'TEC') / 100) * 0.3 + R() * 0.6;   // 첫 터치 후 판단까지: 보통 0.9~1.7초
      if (nd0 < 2.6) d0 = 0.28 + (1 - A(q.p, 'COM') / 100) * 0.3 + R() * 0.25; else if (nd0 > 9) d0 += 0.4 + R() * 0.8;   // 수비가 붙어 있으면 빨리 내줌, 앞이 비면 공을 몰며 살핌
      if (lead(q.ti) >= 3) d0 += 0.4 + R() * 0.6;
      if (pk0 && pk0.from && pk0.from.ti === q.ti && q.gotBy === 'pass') {   // 논스톱(원터치): 다이렉트·빠른 템포 팀, 2대1 리턴, 박스 안 크로스·컷백은 바로 처리
        let ot = [0.05, 0.12, 0.3][tempo] + ((tac.build === 2) ? 0.08 : 0) + (nd0 < 3 ? 0.12 : 0) + (pk0.from.run ? 0.25 : 0);
        if ((pk0.kind === 'cross' || pk0.kind === 'cutback') && u > 84) ot = 0.5; ot *= clamp(A(q.p, 'TEC') / 75, 0.5, 1.2);
        if (R() < ot) { q.oneT = true; d0 = 0.06 + R() * 0.06; } }
      q.dec = q.oneT ? d0 : d0 * tf; }
    function give0(q, quiet, why) { const b = m.ball; q.rs = null; { const lp = m.lastP; if (lp && !lp.res && lp.kind !== 'clear') { lp.res = b.pass === lp ? (q.ti === lp.from.ti ? 'ok' : 'int') : (q.ti === lp.from.ti ? 'okLoose' : 'lostLoose'); m.dbg.pr = m.dbg.pr || {}; m.dbg.pr[lp.res] = (m.dbg.pr[lp.res] || 0) + 1; if (lp.res === 'int' || lp.res === 'lostLoose') { m.dbg.mH = m.dbg.mH || [0, 0]; m.dbg.mH[m.half >= 2 ? 1 : 0]++; } const kk = lp.res + ':' + (lp.pk2 || '?'); m.dbg.pr[kk] = (m.dbg.pr[kk] || 0) + 1; } } if (m.missOff && q.ti !== m.missOff.ti) m.missOff = null; q.gotBy = why || (b.pass ? (b.pass.from && b.pass.from.ti === q.ti ? (b.pass.to === q ? 'pass' : 'pass2') : 'int') : b.shot ? 'shotReb' : 'loose'); q.gotT = m.t; b.owner = q; b.last = q; b.lastTeam = q.ti; b.pass = null; b.shot = null; b.z = 0; b.vx = b.vy = b.vz = 0; b.cv = 0; q.dec = 0.9; q.ctrl = 0; q.held = 0; q.run = null; q.qLookH = 0; q.qOp = null; q.skill = null; if (m.teams) opp(q.ti).ps.forEach(o => { o.run = null; }); }

    // ---------- 판단 도구 ----------
    const goalOf = (tm) => ({ x: X(tm, L), y: W / 2 });               // tm이 공격하는 골문
    function xgAt(tm, x, y) { const g = goalOf(tm), d = hyp(g.x - x, g.y - y); const gxd = Math.max(0.3, Math.abs(g.x - x)), a1 = Math.atan2(W / 2 - GH - y, gxd), a2 = Math.atan2(W / 2 + GH - y, gxd); const ang = Math.abs(a2 - a1);
      return clamp(0.52 * Math.pow(ang, 2.1), 0.004, 0.7); }   // 골문이 보이는 각도로 만든 간단 xG(11m 정면 ≈0.2, 25m ≈0.04)
    function threat(tm, x, y) { const u = U(tm, x), c = clamp((u - 40) / 65, 0, 1); return 0.004 + 0.05 * c * c + xgAt(tm, x, y) * 0.55; }   // 그 자리에서 공을 가지면 이 공격이 골로 이어질 가능성(간이 xT)
    const lossAt = (q, x, y) => (threat(opp(q.ti), x, y) + 0.008) * 1.6;                                                                          // 거기서 뺏기면 상대가 얻는 가치
    const noC = { q: null, v: -1, x: 0, y: 0, r: null };
    function nearestOpp(q, x, y) { if (x == null && y == null) { const v0 = m.pv[1 - q.ti]; if (noC.q === q && noC.v === v0 && noC.x === q.x && noC.y === q.y) return noC.r; const r = nearestOpp0(q); noC.q = q; noC.v = v0; noC.x = q.x; noC.y = q.y; noC.r = r; return r; } return nearestOpp0(q, x, y); }
    function nearestOpp0(q, x, y) { let best = null, bd = 1e9; const ps = opp(q.ti).ps, px = x == null ? q.x : x, py = y == null ? q.y : y; for (let i = 0; i < ps.length; i++) { const o = ps[i]; if (o.red) continue; const d = hyp(o.x - px, o.y - py); if (d < bd) { bd = d; best = o; } } return [best, bd]; }
    const freshOf = (q) => (q.freshUntil || 0) > m.t;   // 교체 투입 직후
    const focusOf = (q) => A(q.p, 'DEC') * 0.6 + A(q.p, 'COM') * 0.2 + A(q.p, 'WOR') * 0.2 + (freshOf(q) ? TUNE.freshFocus : 0);   // 집중력(판단력·침착성·활동량), 교체 직후 보정
    function thinkGap(q) {                                            // 공 없는 선수의 다음 판단까지 시간: 집중력 좋을수록 짧고, 지치면 길어짐. 가끔 집중이 끊겨 상황을 놓침
      const f = focusOf(q); let g = 0.16 + (1 - f / 100) * 0.3 + (1 - q.en) * 0.5 + R() * 0.08;
      if (R() < clamp((72 - f) / 40000, 0, 0.002) * (1 + (1 - q.en) * 3))   /* 집중력 50이면 한 경기 10번 안팎 */ { g += 0.5 + R() * 0.7; m.dbg.lapse = (m.dbg.lapse || 0) + 1; }
      return freshOf(q) ? g * TUNE.freshThink : g; }
    function reactGap(q) { const f = focusOf(q); return Math.max(0.06, 0.1 + (1 - f / 100) * 0.35 + (1 - q.en) * 0.3 + R() * 0.1 - (m.teams[q.ti].tac.trans === 2 ? 0.06 : 0)); }   // 공수 전환 반응
    function tReach(o, x, y, react) {                                 // 도착 시간: 반응 + 돌아서기(반대로 뛰던 중이면) + 가속 구간 + 최고 속도 구간(체력 반영). 실제 이동(moveTo)과 같은 가속을 씀
      const dx = x - o.x, dy = y - o.y, d0 = hyp(dx, dy), d = Math.max(0, d0 - 0.9), r0 = react || 0.25; if (d <= 0) return r0;
      const vm = o.vmax * o.sta * (0.8 + 0.2 * o.en), sp = hyp(o.vx, o.vy), v0 = sp > 0.1 ? clamp((o.vx * dx + o.vy * dy) / (d0 || 1), 0, vm) : 0;
      const turn = sp > 1.5 ? (1 - v0 / sp) * (0.16 + 0.24 * clamp(1 - (o.acc - 3.5) / 4, 0, 1)) * Math.min(1, sp / 6) : 0, a = o.acc, da = (vm * vm - v0 * v0) / (2 * a);
      return r0 + turn + (d <= da ? (Math.sqrt(v0 * v0 + 2 * a * d) - v0) / a : (vm - v0) / a + (d - da) / vm); }
    function groundTime(d, v0) { const a = 2.6; if (v0 * v0 < 2 * a * d) return 99; return (v0 - Math.sqrt(v0 * v0 - 2 * a * d)) / a; }
    // 땅볼 패스 성공 확률: 길 위 여러 지점에서 상대가 공보다 먼저 닿는지(도착 시간 비교)
    const PS_F = [0, 0, 0.2, 0.35, 0.5, 0.65, 0.8];
    function passSafety(q, tx, ty, v0, lofted, rcv) {                // 패스 안전도: 길 위 지점은 '공보다 먼저 닿나', 도착 지점은 '받는 선수보다 먼저 닿나'
      const d = hyp(tx - q.x, ty - q.y); if (d < 1) return 0; let risk = 0; const tArr = lofted ? d / 17 : groundTime(d, v0); if (tArr > 50) return 0.05;
      const tR = rcv ? tReach(rcv, tx, ty, 0.12) : 0.2, pdx = (tx - q.x) / d, pdy = (ty - q.y) / d;
      const ops0 = opp(q.ti).ps; if (!lofted) for (let i = 0; i < ops0.length; i++) { const o = ops0[i]; if (o.red) continue; const ox = o.x - q.x, oy = o.y - q.y, od = hyp(ox, oy); if (od < 3) { const along = ox * pdx + oy * pdy, side = Math.abs(ox * pdy - oy * pdx); if (along > 0 && side < 0.8) risk = Math.max(risk, 0.7); } }   // 바로 앞 압박 수비 몸에 맞는 패스
      opp(q.ti).ps.forEach(o => { if (o.red) return; const react = 0.42 - A(o.p, 'POS') / 900 - A(o.p, 'DEC') / 1400, gkf = o.gk && U(m.teams[q.ti], tx) < 88 ? 0.2 : 1;
        if (!lofted) for (let fi = 0; fi < 7; fi++) { const f = fi === 0 ? Math.min(0.5, 1.6 / d) : fi === 1 ? Math.min(0.6, 3.2 / d) : PS_F[fi]; const px = q.x + (tx - q.x) * f, py = q.y + (ty - q.y) * f, tb = groundTime(d * f, v0), to = tReach(o, px, py, react), mg = tb - to; if (mg > -0.15) risk = Math.max(risk, clamp(0.35 + mg * 1.5, 0, 0.9) * gkf); }
        const to = tReach(o, tx, ty, react); if (to < tArr + 0.4) { const mg = Math.max(tR, 0) - to + (lofted ? 0 : 0.15); risk = Math.max(risk, clamp(0.45 + mg * 1.3, 0, 0.9) * gkf); } });
      return 1 - risk;
    }
    function beatP(q, o, drib) { return clamp(0.16 + (A(q.p, 'DRI') * 1.1 + A(q.p, 'AGI') * 0.5 + A(q.p, 'STR') * 0.2 - A(o.p, 'TAK') * 0.9 - A(o.p, 'POS') * 0.5 - A(o.p, 'STR') * 0.2) / 140 + (drib ? 0.06 : -0.1), 0.06, 0.62); }   // 1대1 돌파 확률(판단과 실제가 같은 식)
    const u2C = [{ v: -1, d: 0, r: 0 }, { v: -1, d: 0, r: 0 }];
    function u2nd(tm, ti) { const c = u2C[ti], v0 = m.pv[1 - ti]; if (c.v === v0 && c.d === tm.dir && c.tm === tm) return c.r; c.v = v0; c.d = tm.dir; c.tm = tm; return (c.r = u2nd0(tm, ti)); }
    function u2nd0(tm, ti) { const ps = opp(ti).ps; let a = -Infinity, b2 = -Infinity, n = 0; for (let i = 0; i < ps.length; i++) { const o = ps[i]; if (o.red) continue; n++; const u = U(tm, o.x); if (u > a) { b2 = a; a = u; } else if (u > b2) b2 = u; } return n < 2 ? undefined : b2; }   // 오프사이드 라인(상대 뒤에서 두 번째 선수)
    function onside(q, x) { const tm = m.teams[q.ti], u = U(tm, x); if (u <= L / 2) return true; const line = Math.max(u2nd(tm, q.ti) || 0, U(tm, m.ball.x)); return u <= line + 0.3; }
    function seenOnside(q, r) { const lag = 0.08 + (1 - A(q.p, 'VIS') / 100) * 0.25 + (1 - A(q.p, 'DEC') / 100) * 0.12; return onside(r, r.x - r.vx * lag); }   // 패스하는 선수 눈에 보이는 위치(살짝 늦게 봄)
    const inOwnBox = (q) => { const tm = m.teams[q.ti], u = U(tm, q.x); return u < 16.5 && Math.abs(q.y - W / 2) < 20.16; };
    function passSpeed(d, endV) { return clamp(Math.sqrt((endV + 4) * (endV + 4) + 2 * 2.6 * d), 8, 28); }

    // ---------- 공 가진 선수의 선택지 점수제 ----------
    function options(q) {
      const tm = m.teams[q.ti], o = opp(q.ti), u = U(tm, q.x), [no, nd] = nearestOpp(q), press = clamp((5 - nd) / 4, 0, 1), opts2 = [];
      const here = threat(tm, q.x, q.y), lossCost = 0.012 + clamp((70 - u) / 70, 0, 1) * 0.05;
      const tac = tm.tac, tempo = tac.tempo == null ? 1 : tac.tempo, build = tac.build == null ? 1 : tac.build, trans = tac.trans == null ? 1 : tac.trans;
      const pf = q.pf || [], has = (k) => pf.includes(k), rf = q.rfx || {};
      const fresh = m.t - (q.gotT || 0) < 4 && ['int', 'tackle', 'duel', 'loose', 'save', 'claim'].includes(q.gotBy);   // 공 뺏은 직후(전환)
      const crowd = o.ps.filter(oo => !oo.red && hyp(oo.x - q.x, oo.y - q.y) < 14).length;                 // 공 주변에 몰린 상대 수
      const stuck = tm.atkT > 10;                                                                            // 상대 진영에서 오래 돌렸는데 안 풀림
      const ousA = o.ps.filter(oo => !oo.red).map(oo => U(tm, oo.x)).sort((a, b) => b - a), offL = Math.max(ousA[1] || 50, U(tm, m.ball.x));
      const gkO = o.ps.find(oo => oo.gk && !oo.red), g = goalOf(tm), gd = hyp(g.x - q.x, g.y - q.y);
      const leftSide = tm.dir > 0 ? q.y < W / 2 : q.y > W / 2, footIn = leftSide ? q.foot === 'R' : q.foot === 'L';   // 안쪽 발이면 먼 포스트로 감아 찰 각이 나옴
      // 슈팅: 기본(낮게 깔아)·1대1(강하게·칩슛·골키퍼 제치기)·감아차기
      const sp = TUNE.shotPos[q.sub] || 1, mid = q.sub === 'CM' || q.sub === 'AM' || q.sub === 'DM';
      if (gd < (mid || q.sub === 'W' ? 33 : 31) && u > (mid ? TUNE.shotGateCM : 64)) { let xg = xgAt(tm, q.x, q.y); let blk = 0; o.ps.forEach(oo => { if (oo.red || oo.gk) return; const t = ((oo.x - q.x) * (g.x - q.x) + (oo.y - q.y) * (g.y - q.y)) / (gd * gd); if (t > 0 && t < 1) { const px = q.x + (g.x - q.x) * t, py = q.y + (g.y - q.y) * t; if (hyp(oo.x - px, oo.y - py) < 1.4) blk++; } });
        const xg0 = xg; xg *= Math.pow(0.38, blk) * (1 - press * 0.3) * (0.85 + A(q.p, 'FIN') / 330);
        const lr = gd > 22 ? (mentOf(tm) === 2 ? 1.35 : 1.05) * (has('long') ? 1.25 : 1) * (stuck ? 1.3 : 1) : (has('fin') ? 1.08 : 1);
        const mt = mentOf(tm), bar = 0.008 * (mt === 2 ? 0.5 : mt === 0 ? 2 : 1); opts2.push({ k: 'shot', v: (xg < 0.06 ? xg * 0.8 : xg) * (1.05 + press * 0.35) * lr * sp - bar, xg, d: gd });
        const between = o.ps.filter(oo => !oo.red && !oo.gk && U(tm, oo.x) > u && Math.abs(oo.y - q.y) < 7).length;
        if (gkO && between === 0 && gd < 20 && u > 84 && !q.rs) { const out = clamp((103 - U(tm, gkO.x)) / 9, 0, 1), hg = hyp(gkO.x - q.x, gkO.y - q.y);
          opts2.push({ k: 'power', v: xg * (0.9 + A(q.p, 'FIN') / 600 + (gd < 11 ? 0.1 : 0)) * 1.05 - bar, xg, d: gd });
          if (gd > 7 && out > 0.25) { const cp = clamp(xg0 * (0.45 + out * 1.0) * (0.6 + A(q.p, 'TEC') / 220), 0.02, 0.6); opts2.push({ k: 'chip', v: cp - bar, xg: cp, d: gd }); }
          if (hg < 9 && hg > 2) { const rp = clamp(0.3 + (A(q.p, 'DRI') + A(q.p, 'AGI') - A(gkO.p, 'REF') - A(gkO.p, 'DEC')) / 220, 0.1, 0.7); opts2.push({ k: 'round', p: rp, v: rp * 0.6 - bar }); } }
        if (footIn && u > 74 && u < 93 && Math.abs(q.y - W / 2) > 5 && Math.abs(q.y - W / 2) < 18 && !q.rs) { const cx = xg0 * Math.pow(0.6, blk) * (0.78 + A(q.p, 'TEC') / 230) * (rf.inside ? 1.2 : 1) * (1 - press * 0.3);
          opts2.push({ k: 'curl', v: cx * 1.05 * lr * sp - bar, xg: cx, d: gd }); } }
      // 패스(발밑·앞 공간): 짧은 패스 팀은 짧게, 다이렉트 팀은 앞으로, 몰렸으면 반대편으로 전환, 타깃맨은 등지고 내줌
      const tgtMan = (rf.tgt || (q.sub === 'ST' && A(q.p, 'STR') > 74)) && nd < 2.8;
      tm.ps.forEach(r => { if (r === q || r.red) return; const d = hyp(r.x - q.x, r.y - q.y); if (d < 3 || d > 52) return;
        const lead = r.run ? 4 : 0.8, tx = clamp(r.x + r.vx * lead * 0.35 + (r.run ? tm.dir * 3 : 0), 2, L - 2), ty = clamp(r.y + r.vy * lead * 0.35, 3, W - 3);   // 터치라인 바로 옆이 아니라 안쪽 발밑으로
        if (!seenOnside(q, r)) return; const dd = hyp(tx - q.x, ty - q.y);
        const [, rnd2] = nearestOpp(r, tx, ty), free = clamp(rnd2 / 7, 0.35, 1), val = threat(tm, tx, ty) * (0.75 + 0.25 * free), back = U(tm, tx) < u - 3;
        const skill = clamp(0.72 + A(q.p, 'PAS') / 300 - dd / 220 - press * 0.12, 0.3, 0.99);
        for (const lofted of dd > 25 ? [false, true] : [false]) { const v0 = passSpeed(dd, lofted ? 5 : 6); if (!lofted && dd > 42) continue;
          if (lofted && u > 66 && Math.abs(q.y - W / 2) > 13 && U(tm, tx) > 84 && Math.abs(ty - W / 2) < 20) continue;   // 측면에서 박스 안으로 띄우는 공은 아래 '크로스'에서 다룸
          let ps = lofted ? clamp(0.64 - (dd - 25) / 60, 0.25, 0.62) * passSafety(q, tx, ty, v0, true, r) : passSafety(q, tx, ty, v0, false, r); ps *= skill * (lofted ? 0.92 : 1);
          const pen = (U(tm, tx) < u + 4 ? 0.0025 : 0) + (lofted ? (build === 2 ? 0.005 : build === 0 ? 0.016 : 0.01) : 0);
          let mul = 1, tag = '';
          if (!lofted && dd < 18) mul *= build === 0 ? 1.15 : build === 2 ? 0.9 : 1;
          if (lofted) mul *= build === 0 ? 0.8 : build === 2 ? 1.2 : 1;
          if (U(tm, tx) > u + 10 && (build === 2 || tempo === 2)) mul *= 1.12;
          if (crowd >= 4 && Math.abs(ty - q.y) > 22) { mul *= 1.2 + 0.08 * (crowd - 4); tag = 'sw'; }
          if (tgtMan && back && dd < 15 && !lofted) { mul *= 1.35; tag = 'lay'; }
          if (has('build') && !lofted && dd < 25) mul *= 1.06;
          opts2.push({ k: 'pass', r, tx, ty, v0, lofted, p: ps, tag, mul, v: ps * val - (1 - ps) * lossAt(q, (q.x + tx) / 2, (q.y + ty) / 2) - pen }); }
      });
      // 침투 패스: 뛰는 동료 발 앞(땅볼)·2대1 리턴·수비 뒷공간으로 한 번에 넘기는 롱패스
      tm.ps.forEach(r => { if (r === q || r.red || r.gk) return; if (!seenOnside(q, r)) return; const ru = U(tm, r.x), shoulder = !r.run && ['ST', 'W', 'AM'].includes(r.sub) && ru > offL - 5 && ru < offL + 0.5;
        if (r.run) { const tx = clamp(r.x + tm.dir * 9, 2, L - 2), ty = r.y + (W / 2 - r.y) * 0.15, dd = hyp(tx - q.x, ty - q.y);
          if (dd <= 40) { const v0 = passSpeed(dd, 6), ps0 = passSafety(q, tx, ty, v0, false, r) * clamp(0.55 + A(q.p, 'PAS') / 250 + A(q.p, 'VIS') / 400 - press * 0.2, 0.2, 0.95), two = r === q.rcvFrom && m.t - (q.rcvT || 0) < 3.5;
            opts2.push({ k: 'through', r, tx, ty, v0, p: ps0, tag: two ? 'one2' : '', mul: (two ? 1.35 * (has('onetwo') ? 1.2 : 1) : 1) * (has('thru') ? 1.2 : 1), v: ps0 * threat(tm, tx, ty) * 1.35 - (1 - ps0) * lossAt(q, (q.x + tx) / 2, (q.y + ty) / 2) * 0.8 }); } }
        if ((r.run || (shoulder && A(r.p, 'PAC') >= 70)) && u > 22 && offL < 88 && ['ST', 'W', 'AM'].includes(r.sub)) { const tu = Math.min(offL + 9, 99), tx2 = X(tm, tu), ty2 = clamp(r.y + (W / 2 - r.y) * 0.2, 4, W - 4), dd2 = hyp(tx2 - q.x, ty2 - q.y);
          if (dd2 > 20 && dd2 < 58) { const tRr = tReach(r, tx2, ty2, 0.15) - (r.run ? 0.4 : 0), fl = dd2 / 17 + 0.3; let tD = 9; o.ps.forEach(oo => { if (!oo.red) tD = Math.min(tD, tReach(oo, tx2, ty2, oo.gk ? 0.4 : 0.3)); });
            const race = clamp(0.5 + (tD - Math.max(tRr, fl)) * 0.45, 0.04, 0.92), acc = clamp(0.62 + A(q.p, 'PAS') / 300 + A(q.p, 'VIS') / 400 - (dd2 - 25) / 140 - press * 0.2, 0.25, 0.95), ps2 = race * acc; if (ps2 < 0.28) return;
            opts2.push({ k: 'through', r, tx: tx2, ty: ty2, v0: passSpeed(dd2, 5), lofted: true, tag: 'over', p: ps2, mul: (build === 2 ? 1.25 : build === 0 ? 0.75 : 1) * (fresh && trans === 2 ? 1.5 : 1) * (has('thru') ? 1.1 : 1), v: ps2 * threat(tm, tx2, ty2) * 1.05 - (1 - ps2) * lossAt(q, (q.x + tx2) / 2, (q.y + ty2) / 2) * 0.7 - 0.008 }); } } });
      // 크로스: 니어포스트로 짧게·파포스트로 길게·페널티 지점·얼리 크로스(깊이 들어가기 전)·낮고 빠른 땅볼·컷백(골라인까지 가서 뒤로)
      if (u > 66 && Math.abs(q.y - W / 2) > 13) { const side = q.y < W / 2 ? -1 : 1, zs = [['near', 98.5, W / 2 + side * 3, true], ['far', 96, W / 2 - side * 4.5, true], ['spot', 93.5, W / 2 - side * 1, true]];
        if (u < 84) zs.push(['early', 91.5, W / 2 - side * 1.5, true]); if (u > 86) zs.push(['low', 97.5, W / 2 - side * 1, false]); if (u > 92) zs.push(['cutback', 87, W / 2 + side * 4, false]);
        for (const [ck, tu, tv, lof] of zs) { const tx = X(tm, tu), ty = tv, dd = hyp(tx - q.x, ty - q.y); if (dd < 5) continue;
          const v0 = lof ? (ck === 'near' ? 19 : ck === 'early' ? 22 : 20) + (dd - 20) * 0.15 : passSpeed(dd, ck === 'cutback' ? 6 : 10), fl = lof ? dd / 17 + 0.2 : groundTime(dd, v0);
          let rcv = null, tA = 9; tm.ps.forEach(r => { if (r === q || r.red || r.gk) return; const t2 = tReach(r, tx, ty, 0.2) - (r.run ? 0.3 : 0); if (t2 < tA) { tA = t2; rcv = r; } }); if (!rcv || tA > fl + 1.2) continue;
          let tD = 9; o.ps.forEach(oo => { if (!oo.red) tD = Math.min(tD, tReach(oo, tx, ty, 0.3) + (oo.gk ? (lof && tu > 94 ? -0.35 : 0.3) : 0)); });
          const crsA = lof ? A(q.p, 'CRS') : (A(q.p, 'CRS') + A(q.p, 'PAS')) / 2, aer = lof ? (A(rcv.p, 'HEA') + A(rcv.p, 'JUM')) / 200 : 0.5;
          const pc = clamp(0.2 + crsA / 260 + (tD - Math.max(tA, fl)) * 0.3 + (lof ? (aer - 0.6) * 0.3 : 0) - press * 0.12, 0.06, 0.82);
          const fin = lof ? xgAt(tm, tx, ty) * 0.33 * (0.7 + aer * 0.6) : xgAt(tm, tx, ty) * 0.38;   // 받아도 수비·골키퍼가 있어 마무리 확률은 낮음
          opts2.push({ k: 'cross', ck, r: rcv, tx, ty, v0, lofted: lof, p: pc, mul: 0.8 * (tm.style === 'wide' ? 1.15 : 1) * (has('cross') ? 1.15 : 1) * (ck === 'early' ? 1.1 : 1), v: pc * (fin + 0.012) - (1 - pc) * lossAt(q, q.x, q.y) * 0.45 }); } }
      // 드리블: 앞·안쪽·바깥쪽 세 방향(수비가 막고 있으면 비켜 감). 앞이 비었으면 공을 몰고 전진
      { const base = Math.atan2(W / 2 - q.y, 40) * (u > 80 ? 1 : 0.4);
        for (const off of [0, 0.7, -0.7]) { const ang = base + off, dx = tm.dir * Math.cos(ang) * 6, dy = Math.sin(ang) * 6, tx = clamp(q.x + dx, 1, L - 1), ty = clamp(q.y + dy, 1, W - 1);
          let duel = 0.97; o.ps.forEach(oo => { if (oo.red || oo.gk) return; const t = clamp(((oo.x - q.x) * dx + (oo.y - q.y) * dy) / 36, 0, 1), px = q.x + dx * t, py = q.y + dy * t; if (hyp(oo.x - px, oo.y - py) < 4.2) duel = Math.min(duel, beatP(q, oo, true) * 0.95 + 0.02); });
          const cut = q.sub === 'W' && off && u > 58 && Math.abs(q.y - W / 2) > 9 && Math.sign(dy) === Math.sign(W / 2 - q.y) ? TUNE.cutIn * (footIn ? 1.15 : 1) * (rf.inside ? 1.15 : rf.wide ? 0.8 : 1) : 1;   /* 측면 공격수 컷인: 안쪽으로 파고들어 슈팅 각을 만듦 */
          opts2.push({ k: 'dribble', tx, ty, p: duel, mul: cut * (has('drib') ? 1.15 : 1) * (stuck ? 1.2 : 1) * (duel > 0.9 && ['CM', 'AM', 'DM', 'FB', 'CB'].includes(q.sub) ? 1.1 : 1), v: duel * threat(tm, tx, ty) - (1 - duel) * lossAt(q, q.x, q.y) - (off ? 0.002 : 0) }); } }
      // 지키기(타깃맨은 몸으로 버팀)
      { const risk = press * 0.45 * (tgtMan ? clamp(1.25 - A(q.p, 'STR') / 100, 0.35, 1) : 1) + 0.03; opts2.push({ k: 'hold', v: (1 - risk) * here * 0.96 - risk * lossAt(q, q.x, q.y) - Math.max(0, (q.held || 0) - 1.2) * 0.01 + (press < 0.15 ? 0.003 : 0) }); }
      // 걷어내기: 우리 진영 깊은 곳에서 압박 받으면 멀리·측면으로(안전 우선)
      if (u < 7 && press > 0.5 && !q.gk && Math.abs(q.y - W / 2) > 9) opts2.push({ k: 'clear', tx: X(tm, -3), ty: q.y + (q.y < W / 2 ? -3 : 3), v0: 14, lofted: true, p: 0.95, v: -0.028 });   // 코너킥을 내주는 값(상대 코너킥 기대 득점)
      if (u < 20 && press > 0.7 && !q.gk && !opts2.some(o2 => o2.k === 'pass' && o2.p >= 0.78)) { const ty = q.y < W / 2 ? 10 : W - 10, tx = X(tm, 60 + R() * 12); opts2.push({ k: 'clear', tx, ty, v0: 24, lofted: true, p: 0.9, v: 0.45 * threat(tm, tx, ty) - 0.55 * lossAt(q, tx, ty) - 0.01 }); }   // 멀리 걷어낸 뒤 공을 다시 따낼 확률 반반
      // 재개 규칙: 스로인·킥오프·골킥·간접 프리킥은 반드시 패스로 시작(드리블·슛 금지), 직접 프리킥은 차야 함(드리블 금지)
      let out = opts2;
      if (q.rs) { const rk = q.rs; let keep = (o2) => o2.k === 'pass' || o2.k === 'through' || o2.k === 'cross';
        if (rk === 'fk') keep = (o2) => o2.k !== 'dribble' && o2.k !== 'hold' && o2.k !== 'round';
        if (rk === 'throw') keep = (o2) => (o2.k === 'pass' || o2.k === 'through') && hyp(o2.tx - q.x, o2.ty - q.y) < 28;
        if (rk === 'gkHand') keep = (o2) => o2.k === 'pass' || o2.k === 'clear' || (o2.k === 'through' && o2.lofted);
        if (rk === 'ko') keep = (o2) => o2.k === 'pass' && U(tm, o2.tx) < 50 && o2.p > 0.75;
        let f2 = opts2.filter(keep); if (!f2.length && rk === 'ko') { f2 = opts2.filter(o2 => o2.k === 'pass' && U(tm, o2.tx) < 50); if (!f2.length) f2 = opts2.filter(o2 => o2.k === 'pass'); }   // 킥오프는 반드시 바로 패스(공을 들고 서 있지 않게)
        if (f2.length) out = f2; }
      if (q.oneT) { const f3 = out.filter(o2 => o2.k !== 'hold' && o2.k !== 'dribble' && o2.k !== 'round' && o2.k !== 'chip' && (o2.p == null || o2.p >= 0.6 || o2.k === 'shot' || o2.k === 'power' || o2.k === 'curl')); if (f3.length && f3.some(o2 => o2.v > 0)) out = f3; else q.oneT = false; }   // 논스톱은 안전한 길이 있을 때만(없으면 한 번 잡고)   // 논스톱: 받자마자 패스·슛
      // 전술·역할·선호 가중
      const sweepGk = q.gk && (rf.sweep || build === 0), fat = fatOf(q.p);
      out.forEach(op => { if (op.v <= 0) return; if (op.mul) op.v *= op.mul;
        if (fat > 0) { const risky = op.k === 'through' || op.k === 'dribble' || op.k === 'chip' || op.k === 'round' || ((op.k === 'shot' || op.k === 'curl') && op.d > 22);   // 지칠수록 위험한 선택을 줄이고 안전한 쪽으로
          if (risky) op.v *= 1 - TUNE.tiredRisk * fat; else if (op.k === 'hold' || (op.k === 'pass' && !op.lofted && op.p >= 0.8)) op.v *= 1 + TUNE.tiredSafe * fat; }
        if (op.k === 'hold') op.v *= tempo === 2 ? 0.6 : tempo === 0 ? 1.3 : 1; if (op.k === 'dribble') op.v *= (0.85 + A(q.p, 'DRI') / 300) * (rf.drib || 1);
        if (op.k === 'pass') op.v *= rf.pass || 1; if (op.k === 'through') op.v *= rf.thr || 1; if (op.k === 'cross') op.v *= rf.cross || 1; if (op.k === 'shot' || op.k === 'curl' || op.k === 'power') op.v *= rf.shoot || 1;
        if (op.k === 'pass' && op.lofted && op.r && op.r.rfx && op.r.rfx.tgt) op.v *= 1.3;   // 타깃맨에게 띄워 주기
        if (q.gk && (q.rs === 'gk' || q.rs === 'gkHand')) { if (sweepGk && op.k === 'pass' && !op.lofted) op.v *= 1.35; if (build === 2 && op.lofted) op.v *= 1.3; }   // 스위퍼 키퍼·짧은 빌드업: 발로 짧게 풀어 나감
        if (fresh && trans === 2 && (op.k === 'through' || (op.k === 'pass' && U(tm, op.tx) > u + 8))) op.v *= 1.4; if (fresh && trans === 0 && op.k === 'hold') op.v *= 1.3; });
      return out;
    }
    function choose(q, ops) {                                         // 판단력·시야·침착성 높을수록 최선 선택. 압박 받으면 판단 폭이 좁아짐
      const [, nd] = nearestOpp(q), press = clamp((5 - nd) / 4, 0, 1), skill = (A(q.p, 'DEC') * 0.5 + A(q.p, 'VIS') * 0.3 + A(q.p, 'COM') * 0.2) / 100;
      const org = m.teams[q.ti].org;   // 피로 × 침착성 부족이면 판단이 흔들리고, 감독 조직력이 높으면 덜 흔들림
      const temp = clamp((0.0042 - skill * 0.0032 + press * (1 - A(q.p, 'COM') / 100) * 0.003 + fatOf(q.p) * (1 - A(q.p, 'COM') / 100) * TUNE.noiseFat) * (1 + (70 - org) / 100 * TUNE.mgrNoise), 0.0006, 0.008);
      const mx = Math.max(...ops.map(o => o.v)); let s = 0; ops.forEach(o => { o.w = Math.exp((o.v - mx) / temp); s += o.w; }); let r = R() * s; for (const o of ops) { r -= o.w; if (r <= 0) return o; } return ops[0];
    }

    // ---------- 실행 ----------
    function flyLat(x, y, vx, vy, vz, cv, d) {                       // 휘는 공(감아차기·인스윙)이 d m 갔을 때 옆으로 벗어나는 거리(조준 보정용 미리 계산)
      let px = 0, py = 0, z = 0.1, ux = vx, uy = vy, uz = vz; const sp0 = hyp(vx, vy) || 1, hx = vx / sp0, hy = vy / sp0;
      for (let k = 0; k < 200; k++) { const s = hyp(ux, uy) || 1; if (z > 0) { const ox = ux; ux += -uy / s * cv * DT; uy += ox / s * cv * DT; } px += ux * DT; py += uy * DT; z += uz * DT; if (z > 0) { uz -= 9.8 * DT; ux *= 0.988; uy *= 0.988; } else { z = 0; uz = 0; const ns = Math.max(0, s - 2.6 * DT); ux *= ns / s; uy *= ns / s; } if (px * hx + py * hy >= d) break; }
      return -px * hy + py * hx; }
    function kick(q, tx, ty, v0, lofted, kind, rcv, ex) {
      if (!isFinite(tx) || !isFinite(ty)) { tx = clamp(q.x + m.teams[q.ti].dir * 15, 2, L - 2); ty = clamp(q.y, 3, W - 3); }   /* 목표가 잘못 들어와도 공 좌표가 깨지지 않게 앞으로 */ if (!isFinite(v0)) v0 = 15;
      ex = ex || {}; const b = m.ball, tm = m.teams[q.ti], [, nd] = nearestOpp(q), press = clamp((5 - nd) / 4, 0, 1), d = hyp(tx - q.x, ty - q.y);
      q.oneT0 = q.oneT; const foot = (q.boost ? 0.85 : 1) * (q.oneT ? 1.2 : 1) * (q.fitE || 1) * (q.gk && (q.pf || []).includes('dist') ? 0.85 : 1); q.oneT = false; q.boost = false;   // 논스톱은 조금 부정확, 팀 약속과 안 맞는 선수는 오차가 큼
      const err = (0.018 + (1 - A(q.p, 'PAS') / 100) * 0.065 + (1 - A(q.p, 'TEC') / 100) * 0.03 + press * 0.05) * foot * (ex.sk === 'rabona' ? 1.1 : ex.sk === 'outside' ? 0.92 : 1) * (kind === 'cross' ? 1 + (1 - A(q.p, 'CRS') / 100) : 1);
      let ang = Math.atan2(ty - q.y, tx - q.x) + gauss() * err * (lofted && kind !== 'cross' ? 1.5 : 1); const sp = v0 * (1 + gauss() * err * (kind === 'cross' ? 2.4 : lofted ? 1.8 : 0.8));
      const vz0 = ex.vz != null && lofted ? ex.vz : kind === 'throw' ? 2.5 + d * 0.1 : kind === 'gkThrow' ? 1 : lofted ? Math.min(14, 4 + d * 0.22) : 0, hs = sp * (lofted && kind !== 'gkThrow' ? 0.72 : 1);
      if (ex.cv) { const lat = flyLat(q.x, q.y, Math.cos(ang) * hs, Math.sin(ang) * hs, vz0, ex.cv, d); ang -= Math.atan2(lat, d); }   // 휘는 만큼 반대로 겨눔
      b.owner = null; b.x = q.x + q.fx * 0.6; b.y = q.y + q.fy * 0.6; b.z = 0.1; b.vx = Math.cos(ang) * hs; b.vy = Math.sin(ang) * hs; b.cv = ex.cv || 0;
      b.vz = vz0; b.last = q; b.lastTeam = q.ti; b.pass = { from: q, to: rcv || null, kind, t: m.t, ox: q.x, oy: q.y, tx, ty, ck: ex.ck || '', sw: ex.sw || '', offs: rcv && !onside(rcv, rcv.x), lofted: !!lofted && kind !== 'gkThrow' }; b.airDone = false;
      m.lastP = b.pass; if (m.gkWatch) m.gkWatch(q, b.pass);
      if (kind === 'pass' || kind === 'through' || kind === 'cross' || kind === 'cutback') { const db = m.dbg, hi = m.half >= 2 ? 1 : 0; db.pH = db.pH || [0, 0]; db.pH[hi]++; if (U(tm, tx) > 88.5 && Math.abs(ty - W / 2) < 20.2) db.pBox = (db.pBox || 0) + 1; db.pAll = (db.pAll || 0) + 1; }   // 튜닝 지표: 전후반 패스 수, 박스 안으로 가는 패스 비율
      // 오프사이드 위치 기록: 패스 순간 앞선 공격수
      const noOff0 = q.rsNoOff; b.offSet = new Map(); if (!(kind === 'throw' || q.rsNoOff)) { const us = opp(q.ti).ps.filter(o => !o.red).map(o => U(tm, o.x)).sort((a, c) => c - a), line = Math.max(us[1] || 0, U(tm, q.x)); tm.ps.forEach(r => { if (r === q || r.red) return; const ur = U(tm, r.x); if (ur > L / 2 && ur > line + 0.3) b.offSet.set(r, ur - line); }); } q.rsNoOff = false;   // 패스 순간 오프사이드 위치(얼마나 넘었는지)
      if (kind === 'cross' && !noOff0 && ex.sk !== 'rabona') { const blk = opp(q.ti).ps.find(o => !o.red && !o.gk && hyp(o.x - q.x, o.y - q.y) < 2.6 && ((o.x - q.x) * b.vx + (o.y - q.y) * b.vy) > 0); if (blk && R() < 0.3 + A(blk.p, 'TAK') / 500) { b.vx = tm.dir * (7 + R() * 6); b.vy = (q.y < W / 2 ? -1 : 1) * (2 + R() * 4); b.vz = 1 + R() * 2; b.pass = null; b.last = blk; b.lastTeam = blk.ti; say(`${blk.name} 크로스 차단`, 'blk'); m.stats[q.ti].pa++; m.stats[q.ti].cr++; q.dec = 0.4; return; } }   // 크로스를 앞에서 막음(골라인 밖으로 → 코너킥)
      if ((kind === 'pass' || kind === 'through') && !q.gk && !q.me && rcv && R() < clamp(0.4 + A(q.p, 'OTB') / 300 + (A(q.p, 'WOR') - 50) / 300 + (tm.tac.tempo === 2 ? 0.1 : 0), 0.35, 0.9)) {   // 패스 앤 무브(12/05 대표님 "제발"): 주고 서 있지 않음
        const uq = U(tm, q.x), ur = U(tm, rcv.x), side = q.y < rcv.y ? -1 : 1, us = opp(q.ti).ps.filter(o => !o.red).map(o => U(tm, o.x)).sort((a, c) => c - a);
        if (uq > 38 && uq < 65 && ur > uq - 4 && onside(q, q.x)) q.run = { until: m.t + 2.6, to: Math.min(Math.max(ur + 7, uq + 9, uq > 50 ? (us[1] || 50) + 4 : 0), 100), ty: clamp(rcv.y + side * (6 + R() * 5), 3, W - 3), pm: true };   // 주고 뛰기(중원~상대 진영 앞쪽): 받는 선수 옆 빈 길로 앞질러 들어가 리턴(2대1)을 받음. 마지막 3분의 1에선 골이 너무 늘어 각도 다시 만들기로
        else q.run = { until: m.t + 1.8, to: Math.min(Math.max(uq + 5, ur - 6), 95), ty: clamp(q.y + (rcv.y - q.y) * 0.35 + side * 4, 3, W - 3), jog: true, pm: true };   // 빌드업: 받는 선수 뒤·옆으로 각도를 다시 만들어 또 받을 자리로
        q.runCool = m.t + 4; q.thinkAt = m.t; }
      q.dec = 0.4; if (kind !== 'clear') { m.stats[q.ti].pa++; stOf(q).pa++; } else m.stats[q.ti].clr = (m.stats[q.ti].clr || 0) + 1; { const k2 = (lofted ? 'lob_' : 'gr_') + kind + (lofted ? (d > 40 ? '_40+' : d > 30 ? '_30-40' : '_<30') : ''); m.dbg.kick = m.dbg.kick || {}; m.dbg.kick[k2] = (m.dbg.kick[k2] || 0) + 1; } { const pk2 = kind + (lofted ? 'L' : 'G') + (ex.sw ? '_' + ex.sw : '') + (q.oneT0 ? '_1t' : ''); b.pass.pk2 = pk2; m.dbg.pt = m.dbg.pt || {}; m.dbg.pt[pk2] = (m.dbg.pt[pk2] || 0) + 1; } if (kind === 'cross') m.stats[q.ti].cr++; if (ex.ck || ex.sw) { m.dbg.play = m.dbg.play || {}; const pk = ex.ck || ex.sw; m.dbg.play[pk] = (m.dbg.play[pk] || 0) + 1; }
      // 가로채기 담당: 공 길을 공보다 먼저 막을 수 있는 상대가 실제로 그 지점으로 달려감(판단 때 계산한 위험과 화면이 같게)
      m.icpt = new Map(); const bvx = b.vx, bvy = b.vy, bsp = hyp(bvx, bvy) || 1, dist = hyp(tx - q.x, ty - q.y);
      opp(q.ti).ps.forEach(o => { if (o.red) return; const react = 0.42 - A(o.p, 'POS') / 900 - A(o.p, 'DEC') / 1400;
        if (o.holdPos > m.t) return;
        for (let k = 1; k <= 8; k++) { const f = k / 8, ddk = dist * f, px = b.x + bvx / bsp * ddk, py = b.y + bvy / bsp * ddk, tb = lofted ? (k < 8 ? 99 : ddk / 17) : groundTime(ddk, bsp); if (tb > 50) break; const to = tReach(o, px, py, react); if (to < tb + 0.1) { m.icpt.set(o, [px, py]); break; } } });
      { const meD = opp(q.ti).ps.find(o => o.me && !o.red); if (meD && m.icpt.has(meD) && kind !== 'clear' && kind !== 'throw' && !m.choice && (opts.onChoice || opts.autoMe)) { const ch = meIcptChoice(meD, bsp); if (ch) { if (opts.onChoice) { m.choice = { q: meD, list: ch }; opts.onChoice(m, ch); } else doOption(meD, opts.autoMe(ch).op); } } }
    }
    function shoot(q, mode) {                                          // 슈팅 종류: 기본(낮게 구석)·강하게(power)·감아차기(curl, 먼 포스트)·칩슛·헤딩·발리·프리킥
      const b = m.ball, tm = m.teams[q.ti], g = goalOf(tm), d = hyp(g.x - q.x, g.y - q.y), [, nd] = nearestOpp(q), press = mode === 'fk' || mode === 'fkKnu' ? 0 : clamp((5 - nd) / 4, 0, 1);
      const gk = opp(q.ti).ps[0], side = gk.y < W / 2 ? 1 : -1; let aimY = W / 2 + side * (GH - 0.4) * (d > 16 ? 0.35 + R() * 0.45 : 0.55 + R() * 0.4);
      const ot = (q.oneT ? 1.15 : 1) * (q.boost ? 0.85 : 1); q.oneT = false; q.boost = false;
      let err = (0.07 + (1 - A(q.p, 'FIN') / 100) * 0.095 + (1 - A(q.p, 'COM') / 100) * 0.035 + press * 0.06 + d / 550) * ot * SHOT_ERR, sp = 20 + A(q.p, 'FIN') / 100 * 8 + (d > 20 ? 3 : 0), z0 = 0.2, vz = null, cv = 0;
      if (!mode) vz = clamp(0.6 + d * 0.07 + gauss() * (1.0 + err * 6), 0, 7);   // 낮게 깔아 구석으로
      if (mode === 'power') { err *= 1.3; sp += 5; vz = clamp(1.5 + d * 0.1 + gauss() * (1.8 + err * 8), 0, 9); }   // 강하게: 빠르지만 덜 정확
      if (mode === 'curl') { aimY = W / 2 + (q.y < W / 2 ? 1 : -1) * (GH - 0.35); err = 0.06 + (1 - A(q.p, 'TEC') / 100) * 0.1 + (1 - A(q.p, 'FIN') / 100) * 0.04 + press * 0.05 + d / 600; sp = 21 + A(q.p, 'TEC') / 100 * 4; vz = 2.2 + d * 0.06 + gauss() * 0.8; }   // 감아차기: 먼 포스트 구석
      if (mode === 'fk') { err = 0.07 + (1 - A(q.p, 'TEC') / 100) * 0.13 + d / 600; sp = 22 + A(q.p, 'TEC') / 100 * 4; vz = 5.2 + d * 0.06 + gauss() * 0.9; }   // 프리킥: 벽 넘겨 감아 차기
      if (mode === 'fkKnu') { err = 0.08 + (1 - A(q.p, 'FIN') / 100) * 0.12 + (1 - A(q.p, 'TEC') / 100) * 0.04 + d / 600; sp = 27 + A(q.p, 'STR') / 100 * 4; vz = 3.6 + d * 0.05 + gauss() * 0.9; }   /* 12/07 무회전 프리킥: 빠르고 낮게 흔들리며(정확도는 마무리) */
      if (mode === 'knu') { err *= 1.05; sp += 7; vz = clamp(1.6 + d * 0.08 + gauss() * (1.4 + err * 6), 0, 8); }   /* 12/07 무회전 중거리 슛: 강슛보다 정확(능력치 해금) */
      if (mode === 'chip') { err = 0.05 + (1 - A(q.p, 'TEC') / 100) * 0.12; sp = 13 + A(q.p, 'TEC') / 100 * 3; vz = 6.5 + gauss() * 0.8; }   // 칩슛: 골키퍼 머리 위로
      if (mode === 'head') { err = 0.11 + (1 - A(q.p, 'HEA') / 100) * 0.26 + press * 0.05; sp = 11 + A(q.p, 'HEA') / 100 * 7; z0 = Math.max(1.6, b.z); vz = -1.5 + gauss() * 1.6 + d * 0.04; }   // 헤딩: 약하고 아래로
      if (mode === 'volley') { err = 0.085 + (1 - A(q.p, 'TEC') / 100) * 0.14 + (1 - A(q.p, 'FIN') / 100) * 0.05 + d / 500; sp = 23 + A(q.p, 'TEC') / 100 * 6; z0 = Math.max(0.5, b.z); vz = 0.5 + gauss() * 2.2 + d * 0.05; }   // 발리: 떨어지는 공을 그대로
      { const big = xgAt(tm, q.x, q.y) > 0.25 || (m.minute() >= 80 && Math.abs(lead(q.ti)) <= 1); err *= Math.exp(gauss() * (0.08 + (1 - A(q.p, 'COM') / 100) * 0.16)) * (big ? 1 + (0.62 - A(q.p, 'COM') / 100) * 0.5 : 1); }   // 그 순간의 주사위: 침착성 낮을수록 들쭉날쭉, 결정적 순간엔 침착성 차이가 더 남
      let ang = Math.atan2(aimY - q.y, g.x - q.x) + gauss() * err;
      if (mode === 'curl') { const sF = q.y < W / 2 ? 1 : -1; cv = -sF * tm.dir * (4.5 + A(q.p, 'TEC') / 100 * 3); const lat = flyLat(q.x, q.y, Math.cos(ang) * sp, Math.sin(ang) * sp, vz, cv, d); ang -= Math.atan2(lat, d) * 0.85; }   // 먼 포스트 바깥으로 차서 안으로 휘어 들어옴
      b.owner = null; b.x = q.x; b.y = q.y; b.z = z0; b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; b.vz = vz != null ? vz : clamp(1 + d * 0.11 + gauss() * (1.6 + err * 9), 0, 9); b.cv = cv;
      const xg = xgAt(tm, q.x, q.y) * (mode === 'head' ? 0.55 : mode === 'fk' || mode === 'fkKnu' ? 0.4 : mode === 'volley' ? 0.7 : 1); b.shot = { by: q, t: m.t, xg, d, mode: mode || '', chip: mode === 'chip', ox: q.x, oy: q.y }; { const g2 = goalOf(tm), tl = (g2.x - b.x) / (b.vx || 1e-3), yl = b.y + b.vy * tl; b.shot.onT = tl > 0 && Math.abs(yl - W / 2) < GH; } b.pass = null; b.last = q; b.lastTeam = q.ti; b.offSet = null;
      m.stats[q.ti].sh++; m.stats[q.ti].xg += xg; stOf(q).sh++; if (q.rcvFrom && m.t - (q.rcvT || 0) < 6 && q.rcvFrom.ti === q.ti && q.rcvFrom !== q) stOf(q.rcvFrom).kp++; { const k = (q.gotBy || '?') + (m.t - (q.gotT || 0) < 2 ? '_quick' : ''); m.dbg.shotSrc = m.dbg.shotSrc || {}; m.dbg.shotSrc[k] = (m.dbg.shotSrc[k] || 0) + 1; m.dbg.play = m.dbg.play || {}; const sk = 'shot_' + (mode || 'low'); m.dbg.play[sk] = (m.dbg.play[sk] || 0) + 1; }
      const SN = { fkKnu: '무회전 프리킥', knu: '무회전 중거리 슛', head: '헤딩슛', power: '강하게 때린 슛', curl: '먼 포스트로 감아차기', chip: '칩슛', volley: '발리슛', fk: '프리킥' }; say(`${q.name}의 ${SN[mode] || (d > 22 ? '중거리 슛' : '슈팅')}!`, 'shot'); m.ev.push({ k: 'shot', ti: q.ti, who: q.name, min: m.minute(), xg: +xg.toFixed(2) });
    }
    function doOption(q, op) {
      const tm = m.teams[q.ti];
      if (op.k === 'icpt') { if (!op.v && m.icpt) { m.icpt.delete(q); q.holdPos = m.t + 2; } return; }   // 자리 지키기: 패스를 쫓지 않음
      if (op.k === 'dcnr') { q.dcnr = op.v; q.dcnrR = op.r || null; m.dcnQ = q; m.dcnClr = null; return; }   /* 12/07 수비 세트피스 자리 */
      if (op.k === 'cnr') { q.cnr = op.v; m.cnrQ = q; m.cnrClr = null; return; }   // 연속 코너킥: 앞 코너의 해제 시계가 새 선택을 지우지 않게
      if (op.k === 'pkSide') { m.pkForce = Object.assign(m.pkForce || {}, { side: op.v, st: op.st || '', pf: !!op.pf }); return; }
      if (op.k === 'sp') { const rs = m.restart; if (rs && rs.taker === q) { rs.plan = op.v; rs.planR = op.r || null; if (rs.kind === 'corner') rs.short = op.v === 'short' ? op.r : null; if (rs.kind === 'throw') rs.longT = op.v === 'long'; } return; }   /* 12/07 내가 차는 세트피스: 고른 방법을 찰 때 그대로 */
      if (op.k === 'pkDive') { m.pkForce = Object.assign(m.pkForce || {}, { dive: op.v }); return; }
      if (op.k === 'gkPlan') { q.gkPlan = op.v; q.gkPlanT = m.t + (op.v === 'rush' || op.v === 'hold' ? 3 : 4); return; }   // 골키퍼 계획(잡기·펀칭·지키기·뛰쳐나가기)
      if (op.k === 'shot') return shoot(q);
      if (op.k === 'power' || op.k === 'curl') return shoot(q, op.k);
      if (op.k === 'knu') return shoot(q, 'knu');
      const rs0 = q.rs; q.rs = null;
      if ((rs0 === 'throw' || rs0 === 'gkHand') && (op.tx == null || op.ty == null)) { const tmT = m.teams[q.ti], r = tmT.ps.filter(r2 => r2 !== q && !r2.red).sort((a2, c2) => hyp(a2.x - q.x, a2.y - q.y) - hyp(c2.x - q.x, c2.y - q.y))[0]; if (r) { const dd = hyp(r.x - q.x, r.y - q.y); op = { k: 'pass', tx: r.x, ty: r.y, v0: passSpeed(dd, 6), r }; } }   // 스로인·골키퍼 손 배급인데 목표 없는 선택(지키기 등)이면 가장 가까운 동료에게(예전엔 목표가 없어 공 좌표가 숫자가 아니게 되어 경기가 멈춤)
      if (op.k === 'clear') { stOf(q).clr++; say(`${q.name} 걷어냄`, 'clr'); return kick(q, op.tx, op.ty, op.v0, true, 'clear', null); }
      if (rs0 === 'throw') return kick(q, op.tx, op.ty, Math.min(op.v0, 15), true, 'throw', op.r);
      if (rs0 === 'gkHand') { const dd = hyp(op.tx - q.x, op.ty - q.y); q.hands = 0; return kick(q, op.tx, op.ty, dd < 32 ? Math.min(op.v0, 17) : 24, dd >= 32, dd < 32 ? 'gkThrow' : 'punt', op.r); }
      if (op.k === 'pass' || op.k === 'through' || op.k === 'cross') { const TG = { sw: '반대편으로 방향 전환', lay: '등지고 버틴 뒤 내줌', one2: '2대1 리턴 패스', over: '수비 뒷공간으로 한 번에 넘기는 롱패스' };
        if (op.sk) say(`${q.name} ${op.sk === 'rabona' ? '라보나 크로스!' : '아웃프런트 크로스'} → ${op.r.name}`, 'cr'); else if (op.ck) say(`${q.name} ${CK_KO[op.ck]}${op.ck === 'cutback' || op.ck === 'low' ? '' : ' 크로스'} → ${op.r.name}`, 'cr'); else if (op.tag && TG[op.tag]) say(`${q.name} ${TG[op.tag]} → ${op.r.name}`, 'play');
        return kick(q, op.tx, op.ty, op.v0, op.lofted, op.ck === 'cutback' ? 'cutback' : op.k, op.r, { ck: op.ck, sw: op.tag, sk: op.sk }); }
      if (op.k === 'dribble') { q.drib = { tx: op.tx, ty: op.ty, until: m.t + 0.8 }; q.dec = 0.6; q.skill = op.sk ? { k: op.sk, b: op.skB || 0, until: m.t + 1.4 } : null; if (op.sk) say(`${q.name} ${SKN[op.sk]} 시도`, 'drib'); return; }
      if (op.k === 'chip') return shoot(q, 'chip');
      if (op.k === 'round') { const gk = opp(q.ti).ps.find(o => o.gk && !o.red); if (gk && R() < op.p) { gk.beat = m.t + 1.5; q.drib = { tx: gk.x + (q.x < gk.x ? -1 : 1) * 0 + (X(tm, L) - gk.x) * 0.6, ty: gk.y + (q.y < gk.y ? -3 : 3), until: m.t + 1 }; q.dec = 0.9; say(`${q.name} 골키퍼를 제쳤다!`, 'drib'); } else if (gk) { say(`${gk.name} 발밑으로 뛰어들어 막아냄`, 'save'); give(gk, true, 'save'); gk.hands = m.t + 8; gk.rs = 'gkHand'; gk.dec = 2 + R() * 3; } return; }
      if (op.k === 'tackle') { q.slide = !!op.slide; tackle(q, op.o, true); return; }
      if (op.k === 'jockey') { q.tk = m.t + 2; return; }
      q.rs = rs0; q.dec = 0.6 + R() * 0.4; q.drib = null;
    }

    // ---------- 내 선수(육성 모드) 선택: 포지션에 따라 메뉴가 달라짐(공격·미드필더·수비·키퍼) ----------
    const RA = (q, k) => (q.p && q.p.a && q.p.a[k]) || 50, NEED = (q, req) => req.every(([k, v]) => RA(q, k) >= v);   /* 12/07 특별 기술 해금: 원래 능력치(그날 컨디션·피로 빼고) */
    const AKN = { TEC: '테크닉', DRI: '드리블', CRS: '크로스', COM: '침착성', FIN: '마무리', AGI: '민첩성', STR: '몸싸움', PAS: '패스' }, reqTxt = (req) => ' (' + req.map(([k, v]) => AKN[k] + ' ' + v + '+').join('·') + ')';
    const SKN = { elastico: '엘라스티코', sapo: '사포(공 띄워 넘기기)', marseille: '마르세유 턴', step: '헛다리 짚기' }, SKL = [['elastico', [['DRI', 85], ['TEC', 80]], 0.2], ['sapo', [['DRI', 80], ['TEC', 75]], 0.17], ['marseille', [['DRI', 78], ['AGI', 75]], 0.13], ['step', [['DRI', 70]], 0.08]];
    function meSkill(q, ops, kind, nd) {                               // 능력치로 열리는 특별 기술(드리블 개인기·라보나·아웃프런트·무회전) — 목록 끝에 붙임(자동 진행은 첫 번째를 고르므로 결과 영향 작게)
      const out = [], tm = m.teams[q.ti], u = U(tm, q.x), it = (id, n, p, op, tg) => ({ id, n, p: clamp(p, 0.03, 0.95), op, tg });
      if (kind === '측면') { const c = ops.filter(o => o.k === 'cross').sort((a, b) => b.v - a.v)[0]; if (c) { const leftS = tm.dir > 0 ? q.y < W / 2 : q.y > W / 2, wrong = (q.p.foot || q.foot || 'R') === (leftS ? 'R' : 'L'), rr = [['TEC', 80], ['DRI', 75]], ro = [['TEC', 75], ['CRS', 70]];
        if (wrong && NEED(q, rr)) out.push(it('sk_rabona', '라보나 크로스 → ' + c.r.name + reqTxt(rr), c.p * 1.05, Object.assign({}, c, { sk: 'rabona' }), 'cross')); else if (NEED(q, ro)) out.push(it('sk_out', '아웃프런트 크로스 → ' + c.r.name + reqTxt(ro), c.p * 1.06, Object.assign({}, c, { sk: 'outside' }), 'cross')); } }
      const dr = ops.filter(o => o.k === 'dribble').sort((a, b) => b.v - a.v)[0]; if (dr && nd < 3 && u > 40 && out.length < 2) { const s2 = SKL.find(([, req]) => NEED(q, req)); if (s2) out.push(it('sk_' + s2[0], SKN[s2[0]] + ' 돌파' + reqTxt(s2[1]), (dr.p || 0.4) + s2[2], Object.assign({}, dr, { sk: s2[0], skB: s2[2] }), 'drib')); }
      const sh = ops.filter(o => o.k === 'shot').sort((a, b) => b.v - a.v)[0], rk = [['FIN', 78], ['STR', 70]]; if (sh && sh.d > 22 && (kind === '슈팅' || kind === '미드필더 · 전개') && out.length < 2 && NEED(q, rk)) out.push(it('sk_knu', '무회전 중거리 슛' + reqTxt(rk), clamp((sh.xg || 0.04) * 1.6, 0.03, 0.4), { k: 'knu' }, 'long'));
      return out;
    }
    const GRP = (s) => s === 'GK' ? 'gk' : (s === 'CB' || s === 'FB') ? 'def' : (s === 'CM' || s === 'DM') ? 'mid' : 'atk';
    const OPTAG = { shot: 'fin', power: 'fin', curl: 'long', chip: 'fin', round: 'drib', dribble: 'drib', through: 'thru', cross: 'cross', one2: 'onetwo', lay: 'build', sw: 'build', over: 'thru', tackle: 'tkl', icpt: 'tkl', jockey: 'tkl', pass: 'build', gkPlan: 'save', pkDive: 'save' };
    function meChoice(q, ops) {                                         // 공을 가진 내 선수의 장면
      if (!q.me || m.choiceCool > m.t) return null; const tm = m.teams[q.ti], u = U(tm, q.x), ms = (q.p && q.p.sub) || q.sub, [, nd] = nearestOpp(q); let grp = GRP(ms); if (grp === 'atk' && ms === 'AM' && u < 58) grp = 'mid';   /* 12/06: 교체로 들어가도 내 포지션 메뉴, 공격형 MF는 중원에선 전개 메뉴 */
      const best = (f) => ops.filter(f).sort((a, b) => b.v - a.v)[0];
      const CK_N = { near: '니어포스트 크로스', far: '파포스트 크로스', spot: '페널티 지점 크로스', early: '얼리 크로스', low: '땅볼 크로스', cutback: '컷백', edge: '박스 밖으로 내주기' };   /* 12/06 대표님 "누구나 아는 플레이 이름" */
      const pn = (o) => (o.k === 'through' ? (o.tag === 'over' ? '뒷공간 롱패스 → ' : o.tag === 'one2' ? '2대1 패스 → ' : '스루패스 → ') : o.k === 'cross' ? (CK_N[o.ck] || '크로스') + ' → ' : o.tag === 'sw' ? '사이드 체인지 → ' : o.tag === 'lay' ? '포스트 플레이 → ' : o.lofted ? '롱패스 → ' : '패스 → ') + o.r.name;
      const it = (id, n, p, op, tg) => ({ id, n, p: clamp(p, 0.02, 0.95), op, tg }), shotP = (o) => clamp((o.xg || 0.05) * 1.5, 0.03, 0.8);
      const sh = best(o => o.k === 'shot'), pw = best(o => o.k === 'power'), cu = best(o => o.k === 'curl'), ch = best(o => o.k === 'chip'), rd = best(o => o.k === 'round');
      const thr = best(o => o.k === 'through'), crs = ops.filter(o => o.k === 'cross').sort((a, b) => b.v - a.v), dr = best(o => o.k === 'dribble'), sw = best(o => o.tag === 'sw'), lay = best(o => o.tag === 'lay');
      const safe = best(o => o.k === 'pass' && !o.lofted && o.p > 0.8), longB = best(o => (o.k === 'pass' && o.lofted && U(tm, o.tx) > u + 15) || (o.k === 'through' && o.tag === 'over')), clr = best(o => o.k === 'clear');
      let list = [], kind = '';
      if (grp === 'gk') { if (q.rs !== 'gkHand' && q.rs !== 'gk' && nd > 4) return null; kind = '키퍼 · 배급';
        if (safe) list.push(it('short', '짧은 패스 빌드업 → ' + safe.r.name, safe.p, safe, 'dist')); if (longB) list.push(it('long', '롱킥 → ' + longB.r.name, longB.p, longB, 'dist'));
        const wide = best(o => o.k === 'pass' && o.r && ['FB', 'W'].includes(o.r.sub) && o !== safe); if (wide) list.push(it('wide', '측면 빠른 전개 → ' + wide.r.name, wide.p, wide, 'dist')); if (clr && list.length < 2) list.push(it('clear', '멀리 걷어내기', 0.9, clr, 'dist')); }
      else if (grp === 'def' && u < 45) { if (nd > 6 && !longB) return null; kind = '수비 · 빌드업';
        if (safe) list.push(it('safe', '안전한 패스 → ' + safe.r.name, safe.p, safe)); if (longB) list.push(it('long', pn(longB), longB.p, longB, 'build')); if (dr && dr.p > 0.6) list.push(it('carry', '드리블 전진', dr.p, dr)); if (clr) list.push(it('clear', '걷어내기', 0.9, clr, 'aer')); }
      else if (grp === 'mid' && u >= 30 && u < 72) { if (!(thr && thr.p > 0.4) && !(sw && sw.p > 0.6) && !(sh && sh.xg > 0.05)) return null; kind = '미드필더 · 전개';
        if (thr) list.push(it('through', pn(thr), thr.p, thr)); if (sw) list.push(it('switch', pn(sw), sw.p, sw)); if (dr) list.push(it('carry', '드리블 전진', dr.p, dr)); if (sh && sh.xg > 0.03) list.push(it('shot', '중거리 슛', shotP(sh), sh, 'long')); if (safe && list.length < 3) list.push(it('safe', '짧은 패스 → ' + safe.r.name, safe.p, safe)); }
      else { if (u < 58) return null; const gk = opp(q.ti).ps.find(o => o.gk && !o.red), between = opp(q.ti).ps.filter(o => !o.red && !o.gk && U(tm, o.x) > u && Math.abs(o.y - q.y) < 9).length;
        if (sh && sh.xg > 0.2 && between === 0 && gk) { kind = '1대1'; list.push(it('shot', '땅볼 슛', shotP(sh), sh)); if (pw) list.push(it('power', '강슛', shotP(pw) * 0.95, pw));
          const chipP = clamp(sh.xg * (U(tm, gk.x) < 101 ? 1.5 : 0.8), 0.05, 0.75), roundP = clamp(0.3 + (A(q.p, 'DRI') + A(q.p, 'AGI') - A(gk.p, 'REF') - A(gk.p, 'DEC')) / 220, 0.1, 0.7);
          list.push(it('chip', '칩슛', chipP, ch || { k: 'chip' })); list.push(it('round', '키퍼 제치기', roundP, rd || { k: 'round', p: roundP })); }
        else if (crs.length && Math.abs(q.y - W / 2) > 16 && u > 70) { kind = '측면'; const seen = new Set(); crs.forEach(c => { if (list.length < 3 && !seen.has(c.ck)) { seen.add(c.ck); list.push(it('cr_' + c.ck, pn(c), c.p, c)); } });
          const cut = ops.filter(o => o.k === 'dribble').sort((a, b) => Math.abs(a.ty - W / 2) - Math.abs(b.ty - W / 2))[0]; if (cut) list.push(it('cut', '컷인 드리블', cut.p, cut)); if (cu) list.push(it('curl', '감아차기', shotP(cu), cu)); }
        else if (lay && q.sub === 'ST' && u > 68 && nd < 1.8) { kind = '등지고'; list.push(it('lay', pn(lay), lay.p, lay)); if (dr) list.push(it('turn', '터닝 돌파', dr.p * 0.9, dr)); if (thr) list.push(it('through', pn(thr), thr.p, thr)); }
        else if (thr && thr.p > 0.3 && u > 60) { kind = '찬스'; list.push(it('through', pn(thr), thr.p, thr)); if (dr) list.push(it('dribble', '드리블 돌파', dr.p, dr)); if (sh && sh.xg > 0.04) list.push(it('shot', '슈팅', shotP(sh), sh)); }
        else if ((sh && sh.xg > 0.06) || cu) { kind = '슈팅'; if (sh) list.push(it('shot', sh.d > 22 ? '중거리 슛' : '슈팅', shotP(sh), sh)); if (cu) list.push(it('curl', '감아차기', shotP(cu), cu)); const bp = best(o => o.k === 'pass' || o.k === 'through'); if (bp) list.push(it('pass', pn(bp), bp.p, bp)); if (dr) list.push(it('dribble', '드리블 돌파', dr.p, dr)); } }
      const spx = list.length >= 2 ? meSkill(q, ops, kind, nd) : []; if (spx.length) list = list.slice(0, 5 - spx.length).concat(spx);   /* 12/07 능력치 특별 기술 */
      return meFinish(q, list, kind, spx.length ? 5 : 4);
    }
    function starPf(q, list) { const pf = q.pf || []; list.forEach(x => { const tg = x.tg || OPTAG[x.op.tag] || OPTAG[x.op.k]; if (tg && pf.includes(tg)) { x.pref = true; x.p = clamp(x.p + 0.04, 0.02, 0.95); x.n += ' ★'; } }); }   // 선호 플레이 ★(키퍼 크로스·페널티킥 장면도 같이)
    function meFinish(q, list, kind, max) {                                   // 선호 플레이 표시(★: 실행이 조금 더 정확), 쿨다운
      list = list.slice(0, max || 4); if (list.length < 2) return null; starPf(q, list);
      m.choiceCool = m.t + 330; m.meN = (m.meN || 0) + 1; m.meKind = kind; m.dbg.meK = m.dbg.meK || {}; m.dbg.meK[kind] = (m.dbg.meK[kind] || 0) + 1; return list; }
    function meSetChoice(q, rs, tm, fd) {                             // 12/07 내가 키커인 세트피스(코너킥·프리킥·스로인): 차기 전에 방법을 고름
      if ((m.meSpN || 0) >= 6) return null;   /* 12/07 한 경기 선택 장면이 20번 넘어 줄임(10→6) */ const b = m.ball, u = U(tm, b.x), mates = tm.ps.filter(r => !r.red && r !== q && !r.gk), it = (id, n, p, v, tg, ex) => ({ id, n, p: clamp(p, 0.03, 0.95), op: Object.assign({ k: 'sp', v }, ex || {}), tg });
      const near = (f) => mates.filter(f).sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y))[0], crsP = clamp(0.3 + (A(q.p, 'CRS') - 50) / 120, 0.2, 0.7), list = []; let kind = '';
      if (rs.kind === 'corner') { kind = '코너킥 · 내가 차기'; list.push(it('cNear', '니어포스트로 감아차기', crsP * 0.95, 'near', 'cross'), it('cFar', '파포스트로 감아차기', crsP, 'far', 'cross'), it('cSpot', '페널티 지점으로 높게', crsP * 1.05, 'spot', 'cross'));
        const ed = near(r => U(tm, r.x) > 80 && U(tm, r.x) < 90) || near(r => ['W', 'AM', 'CM'].includes(r.sub)); if (ed) list.push(it('cLow', '땅볼로 박스 앞에 내주기', clamp(0.45 + A(q.p, 'PAS') / 300, 0.3, 0.8), 'low', 'build', { r: ed }));
        const sh = near(r => ['W', 'AM', 'FB', 'CM'].includes(r.sub)); if (sh) list.push(it('cShort', '짧게 내주기', 0.9, 'short', 'build', { r: sh }));
        const ro = [['TEC', 75], ['CRS', 70]]; if (NEED(q, ro)) list.splice(3, 0, it('cOut', '아웃프런트로 휘어 차기' + reqTxt(ro), crsP * 1.08, 'outside', 'cross')); }
      else if (rs.kind === 'fk') { const direct = rs.direct && fd > 16 && fd < 30 && Math.abs(b.y - W / 2) < 17, sh = near(() => true); if (!direct && u < 45) return null; kind = '프리킥 · 내가 차기';
        if (direct) { const gp = clamp(xgAt(tm, b.x, b.y) * (0.6 + A(q.p, 'TEC') / 100), 0.03, 0.35), rk = [['FIN', 78], ['STR', 70]]; list.push(it('fCurl', '벽 넘겨 감아차기', gp, 'curl', 'fin')); if (NEED(q, rk)) list.push(it('fKnu', '무회전 강슛' + reqTxt(rk), gp * 1.05, 'knuckle', 'fin')); list.push(it('fCross', '박스 안으로 띄워 주기', crsP, 'cross', 'cross')); }
        else { if (u > 62) list.push(it('fCross', '박스 안으로 크로스', crsP, 'cross', 'cross')); const fw = mates.filter(r => U(tm, r.x) > u + 12 && onside(r, r.x)).sort((a, c) => U(tm, c.x) - U(tm, a.x))[0]; if (fw) list.push(it('fLong', '전방으로 길게', clamp(0.35 + A(q.p, 'PAS') / 250, 0.3, 0.75), 'long', 'thru', { r: fw }));
          const ro = [['TEC', 78], ['CRS', 72]]; if (u > 62 && NEED(q, ro)) list.push(it('fOut', '아웃프런트 크로스' + reqTxt(ro), crsP * 1.08, 'outside', 'cross')); }
        if (sh) list.push(it('fShort', direct ? '짧게 내주기' : '짧게 이어가기', 0.92, 'short', 'build', { r: sh })); }
      else if (rs.kind === 'throw') { if (u < 50 || (m.meThN || 0) >= 3) return null; kind = '스로인 · 내가 던지기'; const dB = (r) => hyp(r.x - b.x, r.y - b.y);
        const sh = near(r => dB(r) < 16); if (sh) list.push(it('tShort', '발 앞으로 짧게', 0.9, 'short', 'build', { r: sh }));
        const fw = mates.filter(r => r !== sh && U(tm, r.x) > u + 4 && dB(r) < 26).sort((a, c) => U(tm, c.x) - U(tm, a.x))[0]; if (fw) list.push(it('tRun', '앞쪽 공간으로', 0.62, 'run', 'thru', { r: fw }));
        const bk = mates.filter(r => r !== sh && U(tm, r.x) < u - 3 && dB(r) < 22).sort((a, c) => dB(a) - dB(c))[0]; if (bk) list.push(it('tBack', '뒤로 안전하게', 0.92, 'back', 'build', { r: bk }));
        const rl = [['STR', 72]]; if (u > 72 && NEED(q, rl)) list.push(it('tLong', '롱 스로인(박스 안으로)' + reqTxt(rl), 0.4, 'long', 'aer')); }
      else return null;
      list.splice(rs.kind === 'corner' ? 6 : 5); if (list.length < 2) return null; if (rs.kind === 'throw') m.meThN = (m.meThN || 0) + 1; starPf(q, list); m.meSpN = (m.meSpN || 0) + 1; m.meN = (m.meN || 0) + 1; m.meKind = kind; m.dbg.meK = m.dbg.meK || {}; m.dbg.meK[kind] = (m.dbg.meK[kind] || 0) + 1; return list;
    }
    function spRcv(q, tm, p) {                                         // 12/07 내가 고른 세트피스: 차는 순간 받을 선수(가까운 곳만)
      const b = m.ball, u = U(tm, b.x), dB = (r) => hyp(r.x - b.x, r.y - b.y), ms = tm.ps.filter(r => !r.red && r !== q && !r.gk), near = (f, mx) => ms.filter(r => f(r) && dB(r) < mx).sort((a, c) => dB(a) - dB(c))[0];
      if (p === 'run') return ms.filter(r => U(tm, r.x) > u + 3 && dB(r) < 24).sort((a, c) => U(tm, c.x) - U(tm, a.x))[0] || near(() => true, 22);
      if (p === 'back') return near(r => U(tm, r.x) < u - 2, 22) || near(() => true, 22);
      if (p === 'long') return ms.filter(r => U(tm, r.x) > u + 10 && onside(r, r.x)).sort((a, c) => U(tm, c.x) - U(tm, a.x))[0] || near(() => true, 40);
      if (p === 'low') { const ex = X(tm, 86.5), ey = W / 2 + (b.y < W / 2 ? -1 : 1) * 4; return ms.filter(r => U(tm, r.x) < 92).sort((a, c) => hyp(a.x - ex, a.y - ey) - hyp(c.x - ex, c.y - ey))[0] || near(() => true, 40); }
      return near(() => true, 22) || near(() => true, 60);
    }
    function meDefChoice(me, own) {                                     // 수비 장면: 드리블하는 상대가 내게 다가올 때(태클·슬라이딩·버티기)
      if (!me || !me.me || m.choiceCool > m.t || !own || !own.drib || own.ti === me.ti) return null; if (hyp(me.x - own.x, me.y - own.y) > 3.5) return null; const tm = m.teams[me.ti], defR = ['CB', 'FB', 'DM', 'GK'].includes(me.sub); if (U(tm, own.x) > (defR ? 45 : 35) || (m.meDefN || 0) >= (defR ? 6 : 2)) return null; m.meDefN = (m.meDefN || 0) + 1;
      const tk = clamp(0.32 + (A(me.p, 'TAK') * 1.2 + A(me.p, 'AGG') * 0.3 - A(own.p, 'DRI') - A(own.p, 'STR') * 0.3 - A(own.p, 'AGI') * 0.2) / 160, 0.08, 0.7);
      return meFinish(me, [{ id: 'tackle', n: '스탠딩 태클', p: tk, op: { k: 'tackle', o: own } }, { id: 'slide', n: '슬라이딩 태클(파울 위험)', p: clamp(tk + 0.1, 0.1, 0.8), op: { k: 'tackle', o: own, slide: true } }, { id: 'jockey', n: '지연 수비(버티기)', p: 0.8, op: { k: 'jockey' } }], '수비 · 1대1');
    }
    function meIcptChoice(meD, bsp) {                                   // 수비 장면: 상대 패스 길목에 내가 있을 때(끊으러 나가기·자리 지키기)
      if (!meD || meD.gk || m.choiceCool > m.t || (m.meIcN || 0) >= (GRP((meD.p && meD.p.sub) || meD.sub) === 'atk' ? 1 : 3)) return null; const tq = m.teams[meD.ti]; if (U(tq, meD.x) > 70) return null; m.meIcN = (m.meIcN || 0) + 1;
      const pI = clamp((0.62 + (A(meD.p, 'TEC') + A(meD.p, 'DEC')) / 200 * 0.3 - Math.max(0, bsp - 9) * 0.045) * 0.9 + ((meD.pf || []).includes('tkl') ? 0.04 : 0), 0.15, 0.9);
      return meFinish(meD, [{ id: 'icpt', n: '인터셉트(가로채기)', p: pI, op: { k: 'icpt', v: true } }, { id: 'stay', n: '자리 지키기', p: 0.75, op: { k: 'icpt', v: false } }], '수비 · 패스 차단');
    }
    // ---------- 공 없는 선수의 목표 위치 ----------
    function targetOf(q) {
      const tm = m.teams[q.ti], b = m.ball, att = (b.owner ? b.owner.ti : (b.pass ? b.lastTeam : -1)) === q.ti, bu = U(tm, b.x), s = q.slot;
      const line = tm.tac.line == null ? 1 : tm.tac.line, width = tm.tac.width == null ? 1 : tm.tac.width, ment = mentOf(tm);
      if (q.gk) { const gx = X(tm, 0); const t = clamp((bu - 10) / 90, 0, 1); let u = 3 + t * 12 + (att ? 6 : 0) * t + ((q.rfx && q.rfx.sweep) ? (att ? 6 : 3) * t : 0); const v = W / 2 + (b.y - W / 2) * 0.18;
        const ow = b.owner; if (ow && ow.ti !== q.ti) { const ou = U(tm, ow.x), between = tm.ps.filter(d2 => !d2.red && !d2.gk && U(tm, d2.x) < ou && Math.abs(d2.y - ow.y) < 8).length;   // 1대1: 막을 수비가 없으면 앞으로 나와 각을 좁힘
          if (ou < 24 && between === 0 && q.gkPlan !== 'stay') { const f = clamp((q.gkPlan === 'rush' ? 0.55 : 0.32) * A(q.p, 'DEC') / 75, 0.15, 0.6); return [gx + (ow.x - gx) * f, W / 2 + (ow.y - W / 2) * f, true]; } }
        return [X(tm, u), v, false]; }
      const fx = q.rfx || {}; let u = att ? s.au + (fx.au || 0) + (bu - 52) * 0.35 + (ment - 1) * 4 - (fx.drop && bu > 35 && bu < 68 ? 10 * fx.drop : 0) : s.du + (fx.du || 0) + (bu - 52) * 0.55 + (line - 1) * 6;
      let v = s.v + (b.y - W / 2) * (att ? 0.22 : 0.42); if (att) v = W / 2 + (v - W / 2) * (0.92 + width * 0.08); else v = W / 2 + (v - W / 2) * 0.78;
      if (att && fx.wide) v = W / 2 + (v - W / 2) * (1 + 0.25 * fx.wide); if (att && fx.inside) v = W / 2 + (v - W / 2) * (1 - 0.45 * fx.inside);   // 측면 유지형·안쪽으로 좁히는 역할
      { const amp = (100 - tm.org) / 22; if (!q.pe || m.t > q.pe.t) q.pe = { t: m.t + 4 + R() * 4, dx: gauss() * amp, dy: gauss() * amp }; u += q.pe.dx; v += q.pe.dy; }   // 조직력 낮으면 자리가 흐트러짐
      // 박스 채우기: 공이 상대 진영 측면 깊은 곳이면 스트라이커는 니어포스트, 반대편 윙·공격형 MF는 파포스트, 중앙 MF는 박스 앞
      if (att && bu > 66 && Math.abs(b.y - W / 2) > 13 && b.owner && b.owner !== q) { const side = b.y < W / 2 ? -1 : 1, far = Math.sign(s.v - W / 2) === -side;
        if (q.sub === 'ST') { u = 94 - (q.i % 2) * 3; v = W / 2 + side * (q.i % 2 ? -2 : 3); }
        else if ((q.sub === 'W' || q.sub === 'AM') && far) { u = 92; v = W / 2 - side * 5; }
        else if (q.sub === 'AM' || (q.sub === 'CM' && (q.i % 2))) { u = 84; v = W / 2 - side * 2; } }
      // 오프사이드 라인: 공격 시 상대 마지막 수비 줄 앞에서 대기
      const offL = Math.max(u2nd(tm, q.ti) || 50, bu);
      if (att && u > offL - 1 && !q.run) u = offL - 1;
      // 수비 시 블록: 수비 줄이 너무 내려가거나 올라가지 않게
      if (!att) { u = clamp(u, 6, Math.max(20, bu + 8)); if (bu < 26 && ['CB', 'FB', 'DM'].includes(q.sub)) { u = Math.min(u, 4 + bu * 0.45); v = W / 2 + (v - W / 2) * 0.55; } }   // 공이 우리 박스 근처면 수비가 박스 안으로 좁혀 섬
      u = clamp(u, 2, 103); v = clamp(v, 2, W - 2); return [X(tm, u), v, false];
    }
    function supportSpot(q, own) {                                     // 공 가진 동료 근처에서 패스 받을 빈 곳(각도) 찾기
      const tm = m.teams[q.ti]; let best = null, bv = -1e9;
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r = 9 + (k % 2) * 5, x = clamp(own.x + Math.cos(a) * r, 2, L - 2), y = clamp(own.y + Math.sin(a) * r, 2, W - 2); if (!onside(q, x)) continue;
        const [, nd] = nearestOpp(q, x, y), v = Math.min(nd, 8) * 0.04 + threat(tm, x, y) * 3 - hyp(x - q.x, y - q.y) * 0.02; if (v > bv) { bv = v; best = [x, y]; } }
      return best;
    }

    function freeSpot(q, bx0, by0, own) {                             // 빈 공간 찾기: 기준 자리 주변 5.5m 안에서 상대와 멀고, 공 가진 동료에게서 패스 길이 열린 곳
      const tm = m.teams[q.ti]; let best = [bx0, by0], bv = -1e9;
      for (let k = 0; k < 9; k++) { const a = k / 8 * Math.PI * 2, r = k === 8 ? 0 : 5.5, x = clamp(bx0 + Math.cos(a) * r, 2, L - 2), y = clamp(by0 + Math.sin(a) * r, 2, W - 2); if (!onside(q, x)) continue;
        const [, nd] = nearestOpp(q, x, y), dx = x - own.x, dy = y - own.y, dl2 = dx * dx + dy * dy || 1; let lane = 9;
        { const ps = opp(q.ti).ps; for (let i = 0; i < ps.length; i++) { const o = ps[i]; if (o.red) continue; const t = ((o.x - own.x) * dx + (o.y - own.y) * dy) / dl2; if (t <= 0.05 || t >= 0.95) continue; lane = Math.min(lane, hyp(o.x - own.x - dx * t, o.y - own.y - dy * t)); } }
        const v = Math.min(nd, 7) * 0.05 + Math.min(lane, 4) * 0.045 + threat(tm, x, y) * 1.5 - (k === 8 ? 0 : 0.025); if (v > bv) { bv = v; best = [x, y]; } }
      return best; }
    m.gkWatch = (kq, pass) => {                                         // 상대 크로스·코너킥이 우리 골문 앞으로 오면 골키퍼가 나갈지(잡기·펀칭)·골라인을 지킬지 정함
      if (!pass.lofted || pass.kind === 'clear' || pass.kind === 'gkThrow' || pass.kind === 'punt') return; const dt = opp(kq.ti), gk = dt.ps.find(o => o.gk && !o.red); if (!gk) return;
      const tu = U(dt, pass.tx); if (tu > 13 || Math.abs(pass.ty - W / 2) > 13) return; gk.gkPlanT = m.t + 4;
      if (gk.me && opts.onChoice && !m.choice && m.choiceCool <= m.t && (m.meGkC || 0) < 5) { m.meGkC = (m.meGkC || 0) + 1; m.choiceCool = m.t + 330; const reach = hyp(gk.x - pass.tx, gk.y - pass.ty), cp = clamp(0.62 + A(gk.p, 'AER') / 300 + A(gk.p, 'HAN') / 400 - reach * 0.05, 0.2, 0.92);
        const list = [{ id: 'claim', n: '나와서 캐칭', p: cp, op: { k: 'gkPlan', v: 'claim' }, tg: 'aer' }, { id: 'punch', n: '나와서 펀칭', p: clamp(cp + 0.06, 0.2, 0.95), op: { k: 'gkPlan', v: 'punch' }, tg: 'aer' }, { id: 'stay', n: '골문 지키기', p: 0.7, op: { k: 'gkPlan', v: 'stay' } }];
        starPf(gk, list); m.meKind = '키퍼 · 크로스'; m.meN = (m.meN || 0) + 1; m.choice = { q: gk, list }; opts.onChoice(m, list); return; }
      if (gk.me && opts.autoMe && m.choiceCool <= m.t && (m.meGkC || 0) < 5) { m.meGkC = (m.meGkC || 0) + 1; m.choiceCool = m.t + 330; gk.gkPlan = opts.autoMe([{ id: 'claim', p: 0.6, op: { v: 'claim' } }, { id: 'stay', p: 0.6, op: { v: 'stay' } }]).op.v; return; }
      const reach = hyp(gk.x - pass.tx, gk.y - pass.ty); gk.gkPlan = reach < 3.5 + A(gk.p, 'AER') / 25 && R() < 0.35 + A(gk.p, 'AER') / 200 ? (A(gk.p, 'HAN') < 58 && R() < 0.45 ? 'punch' : 'claim') : 'stay'; };

    // ---------- 한 단계 ----------
    function moveTo(q, tx, ty, sprint) {
      const aSTA = A(q.p, 'STA'); { const tc = m.teams[q.ti].tac; q.en = Math.max(0.45, q.en - DT * (0.000042 + (sprint ? 0.00011 : 0)) * (1.55 - aSTA / 100) * (1 + 0.12 * ((tc.press == null ? 1 : tc.press) - 1) + 0.08 * ((tc.tempo == null ? 1 : tc.tempo) - 1))); }   // 90분 체력: 지구력 낮을수록 빨리 지침
      q.p._fat = clamp((TUNE.fatT - q.en) / TUNE.fatR, 0, 1);   // 경기 중 피로도(기술·정신 능력치와 판단에 반영)
      const dx = tx - q.x, dy = ty - q.y, d = hyp(dx, dy); const vm = (q.beat > m.t ? 0.35 : 1) * q.vmax * q.sta * (0.8 + 0.2 * q.en) * (sprint ? 1 : d > 8 ? 0.78 : 0.55) * (m.ball.owner === q ? 0.86 : 1);
      const desx = d > 0.3 ? dx / d * Math.min(vm, d * 1.6) : 0, desy = d > 0.3 ? dy / d * Math.min(vm, d * 1.6) : 0;
      const ax = desx - q.vx, ay = desy - q.vy, am = hyp(ax, ay), lim = q.acc * DT; if (am > lim) { q.vx += ax / am * lim; q.vy += ay / am * lim; } else { q.vx = desx; q.vy = desy; }
      q.x = clamp(q.x + q.vx * DT, -2, L + 2); q.y = clamp(q.y + q.vy * DT, -2, W + 2); m.pv[q.ti]++; const sp = hyp(q.vx, q.vy); if (sp > 0.4) { q.fx = q.vx / sp; q.fy = q.vy / sp; }
      if (sprint) q.sta = Math.max(0.78, q.sta - DT * 0.0009 * (1.4 - aSTA / 100)); else q.sta = Math.min(1, q.sta + DT * 0.0003);
      if (m.half === 2 && !q.gk) { const db = m.dbg, mv = sp * DT; if (freshOf(q)) { db.dS = (db.dS || 0) + mv; db.tS = (db.tS || 0) + DT; } else if (m.clock > 15 * 60) { db.dO = (db.dO || 0) + mv; db.tO = (db.tO || 0) + DT; } }   // 튜닝 지표: 교체 직후 선수와 나머지의 활동량(후반 60분 이후)
    }
    function swapIn(tm, q, np, why) { const out = q.name; stOf(q).off = m.minute(); q.p._out = true; np._st = np._st || ST0(); np._st.on = m.minute(); np._fam = (FAM[np.sub] || FAM.CM)[q.sub] == null ? 1 : (FAM[np.sub] || FAM.CM)[q.sub]; if (!np.role) np.role = ROLE_DEF[q.sub]; q.rfx = ROLE_FX[np.role] || {}; q.p = np; q.name = np.name; q.vmax = 5.6 + A(np, 'PAC') / 100 * 3.4; q.acc = 3.5 + A(np, 'AGI') / 100 * 4; q.en = 1; q.sta = 1; q.yc = 0; q.inj = 0; q.me = !!np.me; if (np.me) q.pf = prefsOf(np, q.sub);   /* 내 선수만 선호 플레이를 새로(다른 교체 선수는 예전대로 — AI 경기 결과 그대로) */ q.freshUntil = m.t + TUNE.freshT; np._fat = 0; tm.subs++; m.stats[tm.ti].subs = tm.subs; say(`교체 — ${np.name} IN / ${out} OUT${why ? ' (' + why + ')' : ''}`, 'sub'); m.ev.push({ k: 'sub', ti: tm.ti, inn: np.name, out, min: m.minute() }); }
    function pickBench(tm, q) { const g = (s2) => s2 === 'GK' ? 0 : ['CB', 'FB'].includes(s2) ? 1 : ['DM', 'CM', 'AM'].includes(s2) ? 2 : 3; const bn = tm.bench.filter(p2 => !p2.me); let c = bn.filter(p2 => p2.slot === q.sub); if (!c.length) c = bn.filter(p2 => g(p2.slot) === g(q.sub) && p2.slot !== 'GK'); if (!c.length && q.sub !== 'GK') c = bn.filter(p2 => p2.slot !== 'GK'); const np = c.sort((a, b2) => b2.ovr - a.ovr)[0]; if (np) tm.bench.splice(tm.bench.indexOf(np), 1); return np; }
    function trySubs(tm) {                                              // 감독 교체: 58분 이후 경기가 멈췄을 때, 지친 선수부터(최대 5명·3번)
      const keep = m.meIn && !m.meIn.done && tm.bench.some(p2 => p2.me) ? 1 : 0;   /* 육성 모드: 내 선수가 들어갈 교체 한 자리는 남겨 둠(12/06) */
      if (tm.subs >= (m.half > 2 ? 6 : 5) - keep || tm.subWin >= (m.half > 2 ? 4 : 3) || m.minute() < 58 || m.t - tm.lastWin < 360) return; const tired = tm.ps.filter(q => !q.red && !q.gk && !q.me && (q.en < 0.74 || (q.yc && ['CB', 'FB', 'DM'].includes(q.sub) && m.minute() > 65))).sort((a, b2) => a.en - b2.en);
      if (tm.wantSub && tm.subs < 5 && opts.userTeam !== tm.ti) { const want = tm.wantSub; tm.wantSub = null; const outQ = tm.ps.filter(q => !q.red && !q.gk && !q.me && (want === 'att' ? ['DM', 'CB', 'FB'].includes(q.sub) : ['ST', 'W', 'AM'].includes(q.sub))).sort((a, c) => a.en - c.en)[0], np = tm.bench.filter(p2 => !p2.me && (want === 'att' ? ['ST', 'W', 'AM'].includes(p2.sub) : ['CB', 'DM', 'FB'].includes(p2.sub))).sort((a, c) => c.ovr - a.ovr)[0]; if (outQ && np) { tm.bench.splice(tm.bench.indexOf(np), 1); swapIn(tm, outQ, np, want === 'att' ? '공격수 투입' : '수비 강화'); tm.subWin++; tm.lastWin = m.t; m.addT += 25; return; } }   // 전술 교체
      if (opts.userTeam === tm.ti) return;   // 사람이 지휘하는 팀은 자동 교체 안 함
      const n = Math.min(tired.length, (m.half > 2 ? 6 : 5) - keep - tm.subs, m.minute() > 75 ? 3 : 2); if (!n || R() > 0.4) return; let did = 0; for (const q of tired.slice(0, n)) { const np = pickBench(tm, q); if (np) { swapIn(tm, q, np, q.en < 0.8 ? '체력' : '경고 관리'); did++; } } if (did) { tm.subWin++; tm.lastWin = m.t; m.addT += 25; m.injWait = Math.max(m.injWait || 0, m.t + 20 + R() * 15); } }
    m.setTactic = (ti, patch) => { const tm = m.teams[ti]; Object.assign(tm.tac, patch); say(`${tm.name} 전술 변경`, 'tac'); };                // 감독: 경기 중 지시 7개 변경
    m.substitute = (ti, outIdx, benchIdx) => { const tm = m.teams[ti], q = tm.ps[outIdx], np = tm.bench[benchIdx]; if (!q || q.red || !np || tm.subs >= (m.half > 2 ? 6 : 5) || (q.gk !== (np.sub === 'GK'))) return false; tm.bench.splice(benchIdx, 1); swapIn(tm, q, np, '감독 교체'); m.addT += 20; return true; };
    m.halftimeTalk = (ti, val) => { m.teams[ti].ps.forEach(q => { q.p._form = +((q.p._form || 0) + val * 25).toFixed(1); }); m.teams[ti].bench.forEach(p2 => { p2._form = +((p2._form || 0) + val * 25).toFixed(1); }); };   // 하프타임 지시(-0.05~0.08) → 후반 컨디션
    m.resume = () => { m.htWait = false; };
    if (opts.meFrom != null) m.meIn = { from: opts.meFrom, done: false };
    function meEnter() { const tm = m.teams.find(t2 => t2.bench.some(p2 => p2.me)) || m.teams[0], np = tm.bench.find(p2 => p2.me);   /* 원정 경기도 내 팀 쪽에서 찾음 */ m.meIn.done = true; if (!np) return; const g = (s2) => ['CB', 'FB'].includes(s2) ? 1 : ['DM', 'CM', 'AM'].includes(s2) ? 2 : 3; const q = np.sub === 'GK' ? tm.ps[0] : (tm.ps.filter(r => !r.red && !r.gk && !r.me && g(r.sub) === g(np.sub)).sort((a, c) => a.en - c.en)[0] || tm.ps.filter(r => !r.red && !r.gk)[0]); tm.bench.splice(tm.bench.indexOf(np), 1); swapIn(tm, q, np, '교체 투입'); q.me = true; m.addT += 15; }   // 육성 모드: 정해진 분에 교체 투입
    function aiCoach() {                                                // AI 감독(사람이 지휘하지 않는 팀): 60·70·78분에 점수에 맞춰 지시·교체
      for (const tm of m.teams) { if (opts.userTeam === tm.ti) continue; const mn = m.minute(), d = lead(tm.ti); for (const at of [60, 70, 78]) { if (mn >= at && !(tm.aiDone || (tm.aiDone = {}))[at] && m.half === 2) { tm.aiDone[at] = 1; if (R() > clamp(((tm.tac.coach || 60) - 30) / 70, 0.15, 0.9)) continue;
        if (d < 0) { tm.tac.press = Math.min(2, (tm.tac.press == null ? 1 : tm.tac.press) + 1); tm.tac.line = Math.min(2, (tm.tac.line == null ? 1 : tm.tac.line) + 1); tm.tac.tempo = 2; tm.wantSub = 'att'; say(`${tm.name} 감독, 공격적으로 전환`, 'tac'); }
        else if (d > 0 && mn >= 70) { tm.tac.line = 0; tm.tac.trans = 2; tm.tac.tempo = 0; tm.wantSub = 'def'; say(`${tm.name} 감독, 지키기로 전환`, 'tac'); } } } }
    }
    function deadBall(kind, ti, x, y, msg, direct) {                         // 세트피스: 잠깐 멈추고 가까운 선수가 차고 재개
      { const lp = m.lastP; if (lp && !lp.res && lp.kind !== 'clear') { lp.res = 'out'; m.dbg.pr = m.dbg.pr || {}; m.dbg.pr.out = (m.dbg.pr.out || 0) + 1; const kk = 'out:' + (lp.pk2 || '?'); m.dbg.pr[kk] = (m.dbg.pr[kk] || 0) + 1; } }
      if (kind !== 'corner') m.teams.forEach(trySubs);
      m.dbg.lost['dead_' + kind] = (m.dbg.lost['dead_' + kind] || 0) + 1; const tm = m.teams[ti], b = m.ball; b.owner = null; b.pass = b.shot = null; b.vx = b.vy = b.vz = 0; b.z = 0; b.x = clamp(x, 0.5, L - 0.5); b.y = clamp(y, 0.5, W - 0.5);
      let taker = null; const onP = tm.ps.filter(q => !q.red && !q.gk); const best = (f) => onP.slice().sort((a, c) => f(c) - f(a))[0];
      if (kind === 'corner') taker = best(q => A(q.p, 'CRS') * 0.7 + A(q.p, 'TEC') * 0.3); else if (kind === 'fk' && direct && hyp(goalOf(tm).x - x, goalOf(tm).y - y) < 32) taker = best(q => A(q.p, 'TEC') * 0.45 + A(q.p, 'FIN') * 0.35 + A(q.p, 'PAS') * 0.2);   // 전담 키커
      if (taker) {} else if (kind === 'gk') taker = tm.ps[0]; else { let bd = 1e9; tm.ps.forEach(q => { if (q.red || q.gk) return; const d = hyp(q.x - b.x, q.y - b.y); if (d < bd) { bd = d; taker = q; } }); }
      let longT = false; if (kind === 'throw') { const fb = tm.ps.filter(q => !q.red && !q.gk && (q.sub === 'FB' || q.sub === 'W') && hyp(q.x - b.x, q.y - b.y) < 18).sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y))[0]; if (fb) taker = fb; const lt = best(q => A(q.p, 'STR') * 0.7 + A(q.p, 'TEC') * 0.3); if (U(tm, x) > 76 && lt && A(lt.p, 'STR') >= 74 && R() < 0.55) { taker = lt; longT = true; } }   // 힘 좋은 선수의 롱 스로인
      { const meQ = (opts.onChoice || opts.autoMe) ? onP.find(q => q.me) : null; if (meQ && taker && meQ !== taker && kind !== 'gk' && kind !== 'ko') { const fkD = kind === 'fk' && direct && hyp(goalOf(tm).x - x, goalOf(tm).y - y) < 32, sc = kind === 'corner' ? (q => A(q.p, 'CRS') * 0.7 + A(q.p, 'TEC') * 0.3) : fkD ? (q => A(q.p, 'TEC') * 0.45 + A(q.p, 'FIN') * 0.35 + A(q.p, 'PAS') * 0.2) : null;
        if (sc ? sc(meQ) >= sc(taker) - 6 : hyp(meQ.x - b.x, meQ.y - b.y) <= hyp(taker.x - b.x, taker.y - b.y) + (kind !== 'throw' || ['FB', 'W'].includes(meQ.sub) ? 4 : -2)) { taker = meQ; longT = false; } } }   /* 12/07 육성 모드: 내 선수가 전담 키커와 비슷하거나 공에 가까우면 내가 참 */
      if (!taker) taker = tm.ps.find(q => !q.red); const waste = m.minute() >= 80 && lead(ti) > 0 ? 2 + R() * 4 : 0; if (waste) m.addT += waste * 0.8; m.restart = { kind, ti, taker, longT, direct: !!direct, until: m.t + waste + (kind === 'corner' ? 20 + R() * 14 : kind === 'fk' ? (direct ? 20 + R() * 18 : 10 + R() * 8) : kind === 'gk' ? 14 + R() * 14 : 10 + R() * 10) };   // 이기는 팀은 막판에 시간을 끔(추가시간에 반영)
      if (m.injWait > m.t) { m.restart.until += m.injWait - m.t; m.injWait = 0; }
      if (kind === 'corner' && R() < 0.16) { const sh = tm.ps.filter(q => !q.red && !q.gk && q !== taker && ['W', 'AM', 'FB', 'CM'].includes(q.sub)).sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y))[0]; if (sh) m.restart.short = sh; } m.stats[ti].co += kind === 'corner' ? 1 : 0; if (msg) say(msg, kind);
    }
    function doRestart() {
      const rs = m.restart, b = m.ball, q = rs.taker, tm = m.teams[rs.ti], dt0 = opp(rs.ti), g = goalOf(tm), fd = hyp(g.x - b.x, g.y - b.y);
      // 직접 프리킥 수비벽: 골문 쪽 9.15m에 2~4명(거리 가까울수록 많이)
      if (rs.kind === 'fk' && rs.direct && fd < 32 && !rs.wall) { const n = fd < 20 ? 4 : fd < 26 ? 3 : 2, ux = (g.x - b.x) / fd, uy = (g.y - b.y) / fd, px = -uy, py = ux;
        rs.wall = dt0.ps.filter(o => !o.red && !o.gk).sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y)).slice(0, n).map((o, k) => [o, b.x + ux * 9.15 + px * (k - (n - 1) / 2) * 0.62, b.y + uy * 9.15 + py * (k - (n - 1) / 2) * 0.62]); }
      if (rs.kind === 'corner' && !rs.meAsk) { rs.meAsk = 1; const mq = tm.ps.find(r => r.me && !r.red && !r.gk && r !== q && r !== rs.short);   // 육성 모드: 우리 팀 코너킥에 내 선수가 어디로 갈지(12/06 대표님 "감독 전술에 따라 수비수가 공격 코너킥에 가담")
        if (mq && (opts.onChoice || opts.autoMe) && (m.meCnN || 0) < 4) { const upD = ['CB', 'ST', 'AM', 'CM'].includes((mq.p && mq.p.sub) || mq.sub), atkOrd = mentOf(tm) === 2 || (lead(tm.ti) < 0 && m.minute() >= 75);   // 센터백·공격수·중앙 MF는 늘 박스로, 풀백·수비형 MF·윙어는 감독이 공격 지시(공격적 운영)이거나 75분 뒤 지고 있을 때만
          if (upD || atkOrd) { m.meCnN = (m.meCnN || 0) + 1; const hp = clamp(0.12 + (A(mq.p, 'HEA') + A(mq.p, 'JUM')) / 400, 0.12, 0.5), it2 = (id, n, p, v, tg) => ({ id, n, p, op: { k: 'cnr', v }, tg });
            const list = upD ? [it2('cNear', '니어포스트로 뛰어들기', hp * 0.9, 'near', 'head'), it2('cFar', '파포스트에서 기다리기', hp, 'far', 'head'), it2('cSpot', '페널티 지점에서 헤딩 노리기', hp, 'spot', 'head'), it2('cBack', '뒤에 남아 역습 대비', 0.8, 'back', 'tkl')]
              : [it2('cFar', '파포스트로 공격 가담', hp, 'far', 'head'), it2('cSpot', '페널티 지점으로 공격 가담', hp, 'spot', 'head'), it2('cEdge', '박스 밖 세컨드볼 대기', 0.45, 'edge', 'long'), it2('cBack', '뒤에 남아 역습 대비', 0.8, 'back', 'tkl')];
            starPf(mq, list); m.meKind = upD ? '코너킥 · 공격 가담' : '코너킥 · 감독 지시로 공격 가담'; m.meN = (m.meN || 0) + 1;
            if (opts.onChoice) { m.choice = { q: mq, list }; opts.onChoice(m, list); return; } doOption(mq, opts.autoMe(list).op); } } }
      if ((rs.kind === 'corner' || (rs.kind === 'throw' && rs.longT)) && !rs.meDAsk) { rs.meDAsk = 1; if (m.dcnQ) { m.dcnQ.dcnr = null; m.dcnQ.dcnrR = null; m.dcnQ = null; m.dcnClr = null; } const dq = dt0.ps.find(r => r.me && !r.red && !r.gk);   /* 12/07 상대 코너킥·롱 스로인 때 내 선수 수비 방법 */
        if (dq && (opts.onChoice || opts.autoMe) && (m.meDcN || 0) < 3) { m.meDcN = (m.meDcN || 0) + 1; const big = tm.ps.filter(r => !r.red && !r.gk && r !== q).sort((a, c) => A(c.p, 'HEA') + A(c.p, 'JUM') - A(a.p, 'HEA') - A(a.p, 'JUM'))[0], ap = clamp(0.2 + (A(dq.p, 'HEA') + A(dq.p, 'JUM') + A(dq.p, 'MAR')) / 600, 0.2, 0.75), it3 = (id, n, p, v, tg) => ({ id, n, p, op: { k: 'dcnr', v, r: v === 'man' ? big : null }, tg });
          const list = [it3('dSpot', '골문 앞 지역 지키기', ap, 'spot', 'aer'), it3('dNear', '니어포스트 지키기', ap * 0.95, 'near', 'aer')];
          if (big) list.splice(1, 0, it3('dMan', big.name + ' 대인 마크(헤딩 제일 센 선수)', clamp(ap * (A(dq.p, 'MAR') + 20) / (A(big.p, 'HEA') + 20), 0.15, 0.8), 'man', 'tkl'));
          list.push(it3('dEdge', '박스 밖 세컨드볼 대기', 0.5, 'edge', 'tkl')); if (!['CB', 'FB'].includes(dq.sub)) list.push(it3('dUp', '앞에 남아 역습 대비', 0.6, 'up', 'long'));
          starPf(dq, list); m.meKind = rs.kind === 'corner' ? '상대 코너킥 · 수비' : '상대 롱 스로인 · 수비'; m.meN = (m.meN || 0) + 1;
          if (opts.onChoice) { m.choice = { q: dq, list }; opts.onChoice(m, list); return; } doOption(dq, opts.autoMe(list).op); } }
      if (q.me && !rs.meTk && (opts.onChoice || opts.autoMe) && !m.choice) { rs.meTk = 1; const list = meSetChoice(q, rs, tm, fd); if (list) { if (opts.onChoice) { m.choice = { q, list }; opts.onChoice(m, list); return; } doOption(q, opts.autoMe(list).op); } }   /* 12/07 내가 차는 세트피스 */
      if (!rs.wallOf || rs.wallOfN !== (rs.wall ? rs.wall.length : 0)) { rs.wallOf = new Map((rs.wall || []).map(w => [w[0], w])); rs.wallOfN = rs.wall ? rs.wall.length : 0; } const wallOf = rs.wallOf;
      if ((rs.kind === 'corner' || (rs.kind === 'throw' && rs.longT)) && !rs.cmark) { const mk = dt0.tac.mark == null ? 1 : dt0.tac.mark; rs.cmark = new Map(); if (mk > 0) { const atk = tm.ps.filter(r => !r.red && !r.gk && r !== q && ['CB', 'ST', 'AM', 'CM'].includes(r.sub)).sort((a, c) => A(c.p, 'HEA') - A(a.p, 'HEA')), dfs = dt0.ps.filter(o => !o.red && !o.gk).sort((a, c) => A(c.p, 'HEA') + A(c.p, 'MAR') - A(a.p, 'HEA') - A(a.p, 'MAR'));
          const nMan = mk === 2 ? atk.length : Math.max(0, atk.length - 2); atk.slice(0, nMan).forEach((a, k) => { const d2 = dfs[k + (mk === 1 ? 3 : 0)]; if (d2) rs.cmark.set(d2, a); }); } }   // 세트피스 수비: 지역(자리)·혼합(3명 지역+나머지 대인)·대인
      const minD = rs.kind === 'throw' ? 2 : 9.15, runK = rs.kind === 'corner' || rs.kind === 'fk' || rs.kind === 'gk';   // 코너킥·프리킥·골킥은 도움닫기(12/06 대표님 "다른 데드볼도 비슷한 경우 없는지")
      if (runK && rs.ux == null) { const ax = rs.kind === 'corner' ? X(tm, 94) : rs.kind === 'fk' && rs.direct ? g.x : X(tm, clamp(U(tm, b.x) + 30, 0, L)), ay = rs.kind === 'fk' && rs.direct ? g.y : W / 2, ad = hyp(ax - b.x, ay - b.y) || 1, sd = q.foot === 'L' ? -1 : 1;
        rs.ux = (ax - b.x) / ad; rs.uy = (ay - b.y) / ad; rs.sx = clamp(b.x - rs.ux * 2.6 + rs.uy * 0.9 * sd, -1.8, L + 1.8); rs.sy = clamp(b.y - rs.uy * 2.6 - rs.ux * 0.9 * sd, -1.8, W + 1.8); }   // 차는 쪽 반대편 뒤로 2.6m, 발 쪽으로 0.9m
      m.teams.forEach(t2 => t2.ps.forEach(p2 => { if (p2.red) return; if (p2 === q) { if (!rs.runAt) moveTo(p2, runK ? rs.sx : b.x - tm.dir * 0.6, runK ? rs.sy : b.y, true); return; }
        let [tx, ty] = targetOf(p2);
        const setP = rs.kind === 'corner' || (rs.kind === 'throw' && rs.longT);
        if (setP && !p2.gk && t2 === tm && ['CB', 'ST', 'AM', 'CM'].includes(p2.sub) && p2 !== rs.short) { tx = X(tm, 95 - (p2.i % 3) * 3); ty = 28 + (p2.i % 5) * 3; }
        if (rs.kind === 'corner' && t2 === tm && p2 !== q && p2 !== rs.short && ['W', 'FB'].includes(p2.sub) && (p2.i % 2)) { tx = X(tm, 84); ty = W / 2 + (b.y < W / 2 ? 3 : -3); }   // 박스 바깥 세컨드 볼 대기
        if (setP && t2 !== tm && !p2.gk) { const cm = rs.cmark && rs.cmark.get(p2); if (cm) { const gxx = X(tm, L); tx = cm.x + (gxx - cm.x) * 0.12; ty = cm.y + (W / 2 - cm.y) * 0.12; } else if (U(tm, p2.x) > 66 || ['CB', 'FB'].includes(p2.sub)) { tx = X(tm, 98 - (p2.i % 4) * 2.4); ty = 27 + (p2.i % 6) * 2.6; } }   // 대인 방어면 상대를 붙어 막고, 지역 방어면 정해진 자리
        if (rs.kind === 'gk' && t2 === tm && ((tm.ps[0].rfx && tm.ps[0].rfx.sweep) || tm.tac.build === 0)) { if (p2.sub === 'CB') { tx = X(tm, 7); ty = W / 2 + (p2.slot.v < W / 2 ? -15 : 15); } else if (p2.sub === 'FB') { tx = X(tm, 24); ty = p2.slot.v < W / 2 ? 4 : W - 4; } else if (p2.sub === 'DM') { tx = X(tm, 21); ty = W / 2; } }   // 골킥 짧은 빌드업: 센터백이 박스 양쪽으로 벌림
        if (rs.kind === 'corner' && t2 === tm && p2.cnr && p2 !== q) { const sS = b.y < W / 2 ? -1 : 1, z = p2.cnr;   // 내 선수가 고른 코너킥 자리
          if (z === 'near') { tx = X(tm, 98.5); ty = W / 2 + sS * 2.6; } else if (z === 'far') { tx = X(tm, 96); ty = W / 2 - sS * 4.2; } else if (z === 'spot') { tx = X(tm, 94); ty = W / 2 - sS * 0.4; } else if (z === 'edge') { tx = X(tm, 84); ty = W / 2 + sS * 1.5; } else { tx = X(tm, 52); ty = p2.slot.v; } }
        if (t2 !== tm && p2.dcnr && m.dcnQ === p2) { const z = p2.dcnr, sS = b.y < W / 2 ? -1 : 1, mr = p2.dcnrR;   /* 내 선수가 고른 수비 자리 */
          if (z === 'man' && mr && !mr.red) { tx = mr.x + (X(tm, L) - mr.x) * 0.12; ty = mr.y + (W / 2 - mr.y) * 0.12; } else if (z === 'near') { tx = X(tm, 99); ty = W / 2 + sS * 3; } else if (z === 'spot') { tx = X(tm, 95.5); ty = W / 2; } else if (z === 'edge') { tx = X(tm, 84); ty = W / 2 - sS * 2; } else if (z === 'up') { tx = X(tm, 48); ty = W / 2 + (p2.slot.v < W / 2 ? -8 : 8); } }
        if (rs.short === p2) { tx = b.x - tm.dir * 5; ty = b.y < W / 2 ? 6 : W - 6; }
        if (rs.kind === 'gk' && t2 !== tm) { const u2 = U(t2, tx); if (u2 < 17.5 && Math.abs(ty - W / 2) < 21) tx = X(t2, 18.5); }   // 골킥: 상대는 페널티 박스 밖에서
        if (wallOf.has(p2)) { const w = wallOf.get(p2); tx = w[1]; ty = w[2]; }
        if (t2 !== tm && !wallOf.has(p2)) { const dd = hyp(tx - b.x, ty - b.y); if (dd < minD) { tx = b.x + (tx - b.x) / (dd || 1) * minD; ty = b.y + (ty - b.y) / (dd || 1) * minD; } }   // 상대는 9.15m(스로인 2m) 밖
        moveTo(p2, tx, ty, hyp(tx - p2.x, ty - p2.y) > 2 || wallOf.has(p2)); }));
      if (!rs.runAt) rs.stand = runK ? hyp(q.x - rs.sx, q.y - rs.sy) < 1.0 : hyp(q.x - b.x, q.y - b.y) < 1.6;   // 키커가 자리에 섬(화면은 이때부터 기다리는 시간을 빨리 감음)
      if (!rs.runAt && (m.t < rs.until || !rs.stand)) return;
      if (!rs.runAt && m.t < rs.until + 6) { if (rs.wall && rs.wall.some(w => hyp(w[0].x - w[1], w[0].y - w[2]) > 0.8)) return; if (rs.kind !== 'gk' && dt0.ps.some(o => !o.red && !wallOf.has(o) && hyp(o.x - b.x, o.y - b.y) < minD - 0.5)) return; }   // 벽이 서고 상대가 거리를 둘 때까지 기다림
      if (runK) { if (!rs.runAt) { rs.runAt = m.t + 0.7; rs.rx = q.x; rs.ry = q.y; } if (m.t < rs.runAt) { runUp(q, rs.rx, rs.ry, b.x - rs.ux * 0.5, b.y - rs.uy * 0.5, rs.runAt, 0.7); return; } q.fx = rs.ux; q.fy = rs.uy; q.vx = q.vy = 0; }   // 0.7초 도움닫기 뒤 참
      m.restart = null; give(q, true, 'restart_' + rs.kind); q.dec = 0.1; q.rs = rs.kind === 'fk' && !rs.direct ? 'ifk' : rs.kind === 'gk' ? 'gk' : rs.kind === 'ko' ? 'ko' : rs.kind; q.rsNoOff = rs.kind === 'gk' || rs.kind === 'corner';
      if (m.dcnQ && !m.dcnClr) m.dcnClr = { t: m.t + 3 };
      if (rs.kind === 'corner') { q.rsNoOff = true; if (m.cnrQ) m.cnrClr = { t: m.t + 3 }; if (rs.short) { q.rs = null; const sd = hyp(rs.short.x - q.x, rs.short.y - q.y); say(`${q.name} 짧은 코너킥 → ${rs.short.name}`, 'corner'); kick(q, rs.short.x, rs.short.y, passSpeed(sd, 4), false, 'pass', rs.short); return; }   // 짧게 내주고 다른 선수가 크로스
        if (rs.plan === 'low') { const r = spRcv(q, tm, 'low'); if (r) { const sd = hyp(r.x - q.x, r.y - q.y); q.rs = null; say(`${q.name} 땅볼 코너킥 → ${r.name}`, 'corner'); kick(q, r.x, r.y, passSpeed(sd, 5), false, 'pass', r); return; } }   /* 12/07 내가 고른 땅볼 코너킥 */
        const leftC = tm.dir > 0 ? b.y < W / 2 : b.y > W / 2, swing = q.foot === (leftC ? 'R' : 'L') ? 'in' : 'out', typ0 = R() < 0.12 ? 'flat' : swing, typ = rs.plan === 'outside' ? (swing === 'in' ? 'out' : 'in') : rs.plan ? swing : typ0, sS = b.y < W / 2 ? -1 : 1;
        const zs = [['near', 99.2, W / 2 + sS * 2.8, typ === 'in' ? 0.34 : 0.26], ['far', 96.5, W / 2 - sS * 4, 0.27], ['spot', 94, W / 2 - sS * 0.5, typ === 'out' ? 0.3 : 0.25], ['edge', 86.5, W / 2 + sS * 1.5, typ === 'out' ? 0.16 : 0.05]];
        { const mz = m.cnrQ && m.cnrQ.ti === tm.ti ? m.cnrQ : null; if (mz) zs.forEach(z => { if (z[0] === mz.cnr) z[3] *= 1.7; }); }   // 키커가 공격 가담한 내 선수 쪽을 조금 더 노림
        let rr = R() * zs.reduce((a, z) => a + z[3], 0), zc = zs[0]; for (const z of zs) { rr -= z[3]; if (rr <= 0) { zc = z; break; } } { const pz = zs.find(z => z[0] === (rs.plan === 'outside' ? 'spot' : rs.plan)); if (pz) zc = pz; }   /* 내가 고른 자리 */
        const tx = X(tm, zc[1]), ty = zc[2], tgt = tm.ps.filter(r => !r.red && r !== q && !r.gk).sort((a, c) => hyp(a.x - tx, a.y - ty) - A(a.p, 'HEA') / 30 - hyp(c.x - tx, c.y - ty) + A(c.p, 'HEA') / 30)[0];
        const dd = hyp(tx - b.x, ty - b.y), ux = (tx - b.x) / dd, uy = (ty - b.y) / dd, sg = Math.sign(-uy * tm.dir) || 1, mag = 3.5 + A(q.p, 'TEC') / 100 * 2.5, cv = typ === 'in' ? sg * mag : typ === 'out' ? -sg * mag : 0;   // 휘는 방향: 인스윙은 골문 쪽, 아웃스윙은 바깥쪽
        kick(q, tx, ty, 20 + dd * 0.12, true, 'cross', tgt, { ck: zc[0], cv, vz: typ === 'flat' ? 5.5 : zc[0] === 'near' ? 7.5 : Math.min(13, 5 + dd * 0.2) }); if (m.ball.pass) m.ball.pass.cs = typ;
        say(`${q.name} ${q.foot === 'L' ? '왼발' : '오른발'} ${rs.plan === 'outside' ? '아웃프런트 ' : ''}${typ === 'in' ? '인스윙' : typ === 'out' ? '아웃스윙' : '직선으로 낮게'} 코너킥 — ${CK_KO[zc[0]]}`, 'corner'); return; }
      if (rs.kind === 'throw' && rs.longT) { const sS = b.y < W / 2 ? -1 : 1, tx = X(tm, 95), ty = W / 2 + sS * 7.5, tgt = tm.ps.filter(r => !r.red && r !== q && !r.gk).sort((a, c) => hyp(a.x - tx, a.y - ty) - hyp(c.x - tx, c.y - ty))[0]; q.rs = null;
        say(`${q.name} 롱 스로인 — 박스 안으로`, 'corner'); kick(q, tx, ty, 25, true, 'throw', tgt, { vz: 7 }); return; }
      if (rs.plan && (rs.kind === 'throw' || rs.kind === 'fk')) { const p = rs.plan, r = ['short', 'run', 'back', 'long'].includes(p) ? (spRcv(q, tm, p) || (rs.kind === 'throw' && p !== 'long' ? spRcv(q, tm, 'short') : null)) : null;   /* 고른 방향에 동료가 없으면 가까운 동료에게(검토 12/07) */   /* 12/07 내가 고른 스로인·프리킥(받을 선수는 차는 순간에) */
        if (rs.kind === 'throw' && r) { const tx = p === 'run' ? clamp(r.x + tm.dir * 4, 1, L - 1) : r.x; say(`${q.name} 스로인 ${p === 'run' ? '앞쪽 공간으로' : p === 'back' ? '뒤로' : '짧게'} → ${r.name}`, 'play'); return doOption(q, { k: 'pass', tx, ty: r.y, v0: passSpeed(hyp(tx - q.x, r.y - q.y), 4), r }); }
        if (p === 'curl') { q.rs = null; say(`${q.name} 직접 프리킥!`, 'fk'); return shoot(q, 'fk'); }
        if (p === 'knuckle') { q.rs = null; say(`${q.name} 무회전 프리킥!`, 'fk'); return shoot(q, 'fkKnu'); }
        if (p === 'cross' || p === 'outside') { q.rs = null; const sS = R() < 0.5 ? -1 : 1, tx = X(tm, 94), ty = W / 2 + sS * 3, tgt = tm.ps.filter(r2 => !r2.red && r2 !== q && !r2.gk).sort((a, c) => hyp(a.x - tx, a.y - ty) - A(a.p, 'HEA') / 30 - hyp(c.x - tx, c.y - ty) + A(c.p, 'HEA') / 30)[0], dd = hyp(tx - q.x, ty - q.y);
          say(`${q.name} ${p === 'outside' ? '아웃프런트 ' : ''}프리킥 크로스 — 박스 안으로`, 'fk'); return kick(q, tx, ty, 20 + dd * 0.12, true, 'cross', tgt, { ck: 'spot', vz: Math.min(13, 5 + dd * 0.2), sk: p === 'outside' ? 'outside' : '' }); }
        if (r && (p === 'long' || p === 'short')) { q.rs = null; const tx = p === 'long' ? clamp(r.x + tm.dir * 3, 1, L - 1) : r.x, dd = hyp(tx - q.x, r.y - q.y); say(`${q.name} 프리킥 ${p === 'long' ? '전방으로 길게' : '짧게'} → ${r.name}`, 'fk'); return kick(q, tx, r.y, p === 'long' ? Math.min(26, 12 + dd * 0.35) : passSpeed(dd, 4), p === 'long', 'pass', r); } }
      if (rs.kind === 'fk' && rs.direct && fd > 16 && fd < 30 && Math.abs(b.y - W / 2) < 17 && R() < 0.55 + A(q.p, 'TEC') / 400) { say(`${q.name} 직접 프리킥!`, 'fk'); shoot(q, 'fk'); }
    }
    function tryControl(q, b, intended) {                             // 공을 받거나 가로챔: 공 속도·높이·기술로 성공
      const sp = hyp(b.vx, b.vy), tech = (A(q.p, 'TEC') + (q.gk ? A(q.p, 'HAN') : A(q.p, 'DEC'))) / 200;
      let p = intended ? clamp(0.97 - Math.max(0, sp - 14) * 0.03 + tech * 0.05, 0.6, 0.99) : clamp(0.62 + tech * 0.3 - Math.max(0, sp - 9) * 0.045, 0.18, 0.92);
      if (b.z > 1.6) p *= q.gk ? 1 : 0.6;
      if (!intended && b.pass && hyp(q.x - b.pass.ox, q.y - b.pass.oy) < 3.5) p *= 0.35;   // 패스한 선수 바로 앞 수비: 깨끗이 끊기보다 대부분 몸에 맞고 굴절
      const okC = R() < p; if (okC && !q.gk && b.pass && b.pass.from && b.pass.from.ti === q.ti) {   // 첫 터치: 공 속도·높이·압박·피로·기술에 따라 공이 발에서 튀어 나감
        const [, ndF] = nearestOpp(q), pres = ndF < 2 ? 1 : ndF < 4 ? 0.5 : 0, pBad = clamp(0.015 + (75 - A(q.p, 'TEC')) / 420 + Math.max(0, sp - 12) * 0.012 + (b.z > 0.5 ? 0.05 : 0) + pres * 0.035 + (1 - q.en) * 0.08, 0.005, 0.3);
        if (R() < pBad) { const a = Math.atan2(b.vy, b.vx) + gauss() * 0.9, v = 3.5 + R() * 3 + sp * 0.08; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.vz = 0; b.z = 0; b.last = q; b.lastTeam = q.ti; b.pass = null; b.lt = m.t; b.offSet = null; q.dec = 0.3;
          m.dbg.ft = (m.dbg.ft || 0) + 1; m.dbg.mH = m.dbg.mH || [0, 0]; m.dbg.mH[m.half >= 2 ? 1 : 0]++; say(`${q.name} 첫 터치가 길었다`, 'ft'); return false; } }
      if (okC) { const wasPass = b.pass, ti0 = b.lastTeam; give(q, false);
        if (q.gk && inOwnBox(q)) { const back = wasPass && wasPass.from && wasPass.from.ti === q.ti && wasPass.kind !== 'head' && wasPass.kind !== 'clear'; if (!back) { q.hands = m.t + 8; q.rs = 'gkHand'; q.dec = 3 + R() * 4; } else { q.hands = 0; } }   // 골키퍼: 박스 안에선 손(동료의 의도적 백패스는 손 금지)
        if (wasPass && wasPass.from && wasPass.from.ti === q.ti) { m.stats[q.ti].pc++; stOf(wasPass.from).pc++; q.rcvFrom = wasPass.from; q.rcvT = m.t; if (b.offSet && b.offSet.has(q) && hyp(q.x - wasPass.ox, q.y - wasPass.oy) > 4) { const mg = b.offSet.get(q); if (mg < 0.8 && R() < 0.4) { m.missOff = { ti: q.ti, t: m.t, who: q.name, mg }; } else { m.stats[q.ti].off++; deadBall('fk', 1 - q.ti, q.x, q.y, `오프사이드 — ${q.name} (간접 프리킥)`); return true; } } }
        else if (wasPass && ti0 !== q.ti) { m.dbg.lost.int = (m.dbg.lost.int || 0) + 1; { const tot = wasPass.to ? hyp(wasPass.to.x - wasPass.ox, wasPass.to.y - wasPass.oy) : 1, fr = hyp(q.x - wasPass.ox, q.y - wasPass.oy) / (tot || 1), key = 'icp_' + (fr < 0.25 ? 'early' : fr < 0.8 ? 'mid' : fr < 1.2 ? 'atRcv' : 'past') + (m.icpt && m.icpt.has(q) ? '_pred' : '_unpred') + (wasPass.est != null ? '' : ''); m.dbg.lost[key] = (m.dbg.lost[key] || 0) + 1; } m.stats[q.ti].int++; stOf(q).int++; if (wasPass.from) stOf(wasPass.from).lost++; if (wasPass.pk2) { m.dbg.pf = m.dbg.pf || {}; m.dbg.pf[wasPass.pk2] = (m.dbg.pf[wasPass.pk2] || 0) + 1; } say(`${q.name} 패스 차단`, 'int'); }
        b.offSet = null; return true; }
      // 튕김(수비가 자기 박스에서 맞으면 골라인 밖으로 나가는 일이 잦음 → 코너킥)
      { const tq = m.teams[q.ti]; if (U(tq, q.x) < 16.5 && Math.abs(q.y - W / 2) < 20.16 && b.lastTeam !== q.ti && b.z > 0.8 && R() < 0.02) { handball(q, null); return false; } if (U(tq, q.x) < 24 && b.lastTeam !== q.ti && R() < 0.6) { b.vx = -tq.dir * (7 + R() * 7); b.vy = gauss() * 4; } else { b.vx *= -0.3 + R() * 0.4; b.vy = b.vy * 0.4 + gauss() * 3; } }
      b.last = q; b.lastTeam = q.ti; b.pass = null; return false;
    }
    function ballStep() {
      const b = m.ball;
      if (b.owner) { const q = b.owner; b.x = q.x + q.fx * 0.7; b.y = q.y + q.fy * 0.7; b.z = 0; return; }
      if (b.cv && b.z > 0) { const s = hyp(b.vx, b.vy) || 1, vx0 = b.vx; b.vx += -b.vy / s * b.cv * DT; b.vy += vx0 / s * b.cv * DT; } else if (b.z <= 0) b.cv = 0;   // 회전 걸린 공은 공중에서 휨
      b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
      if (b.z > 0) { b.vz -= 9.8 * DT; const drag = 1 - 0.012; b.vx *= drag; b.vy *= drag; } if (b.z <= 0) { b.z = 0; if (b.vz < -2.5) b.vz = -b.vz * 0.45; else b.vz = 0; const sp = hyp(b.vx, b.vy); if (sp > 0) { const ns = Math.max(0, sp - 2.6 * DT); b.vx *= ns / sp; b.vy *= ns / sp; } }
      // 골·아웃
      if (b.x <= 0 || b.x >= L) { const atk = b.x >= L ? m.teams.find(t => t.dir > 0) : m.teams.find(t => t.dir < 0);
        const lx = b.x >= L ? L : 0, fr = b.vx ? Math.min(1, Math.max(0, (b.x - lx) / (b.vx * DT))) : 0, yc = b.y - b.vy * DT * fr, zc = Math.max(0, b.z - b.vz * DT * fr);   /* 12/07: 골라인을 지나는 순간의 위치로 판정(빠른 공이 한 걸음 사이 골대 안쪽으로 들어가 옆그물이 골이 되던 문제) */
        if (Math.abs(yc - W / 2) < GH && zc < GTOP && !(b.pass && b.pass.kind === 'throw' && b.last === b.pass.from)) return goal(atk.ti);   // 스로인이 아무도 안 닿고 들어가면 골 아님
        if (b.shot) say(Math.abs(Math.abs(yc - W / 2) - GH) < 0.14 || (Math.abs(yc - W / 2) < GH && Math.abs(zc - GTOP) < 0.14) ? '골대 강타!' : Math.abs(yc - W / 2) < GH + 1.2 && zc < GTOP ? '옆그물!' : '골대를 벗어남', 'miss');
        { const k = 'outGoalLine_' + (b.lastTeam === atk.ti ? 'att' : 'def') + '_' + (b.shot ? 'shot' : b.pass ? b.pass.kind : (b.last && b.last.gk ? 'gk' : 'loose')); m.dbg.out = m.dbg.out || {}; m.dbg.out[k] = (m.dbg.out[k] || 0) + 1; }
        const defT = 1 - atk.ti; if (b.lastTeam === atk.ti) deadBall('gk', defT, X(m.teams[defT], 5.5), W / 2 + (b.y < W / 2 ? -6 : 6), null);
        else deadBall('corner', atk.ti, b.x >= L ? L - 0.5 : 0.5, b.y < W / 2 ? 0.5 : W - 0.5, `코너킥 — ${atk.name}`); return; }
      if (b.y <= 0 || b.y >= W) { const ti = 1 - b.lastTeam; deadBall('throw', ti, b.x, b.y <= 0 ? 0.3 : W - 0.3, null); return; }
      if (!b.shot && b.pass && b.pass.lofted && b.pass.from) { const tA = m.teams[b.pass.from.ti], gxA = X(tA, L), dxl = (gxA - b.x) / (b.vx || 1e-3); if (dxl > 0 && dxl < 0.3 && U(tA, b.x) > 96) { const yl = b.y + b.vy * dxl, zl = b.z + b.vz * dxl - 4.9 * dxl * dxl; if (Math.abs(yl - W / 2) < GH + 0.3 && zl < GTOP + 0.2) { const dT = opp(b.pass.from.ti), gk = dT.ps.find(o => o.gk && !o.red), dg = gk ? hyp(gk.x - gxA, gk.y - yl) : 99;
          const reachG = gk ? gk.vmax * 0.8 * (dxl + 0.7) + 1.8 + A(gk.p, 'AER') / 100 : 0;   /* 날아오는 걸 보고 움직일 시간 */ if (gk && R() < (dg < reachG ? 0.93 : 0.15)) { say(`${gk.name} 골문으로 휘어 들어오는 공을 잡아냄`, 'save'); give(gk, true, 'claim'); gk.hands = m.t + 6; gk.rs = 'gkHand'; gk.dec = 1 + R() * 2; return; }
          if (m.dbg.cg && m.dbg.cg.length < 12) m.dbg.cg.push({ gk: gk ? [+(U(dT, gk.x)).toFixed(1), +gk.y.toFixed(1)] : null, plan: gk && gk.gkPlan, dg: +dg.toFixed(1), reach: +reachG.toFixed(1), kind: b.pass.kind, ck: b.pass.ck, cs: b.pass.cs, ball: [+U(tA, b.x).toFixed(1), +b.y.toFixed(1), +b.z.toFixed(1)], v: [+(b.vx).toFixed(1), +b.vy.toFixed(1), +b.vz.toFixed(1)], yl: +yl.toFixed(1), from: [+U(tA, b.pass.ox).toFixed(0), +b.pass.oy.toFixed(0)] });
          b.shot = { by: b.pass.from, t: m.t, xg: 0.02, d: hyp(gxA - b.pass.ox, W / 2 - b.pass.oy), mode: 'cross', ox: b.x, oy: b.y, nostat: true, gkDone: 1 }; } } }   // 크로스가 골문으로 날아오면 키퍼가 처리(자리를 비웠으면 들어감)
      // 슈팅: 수비 블록·골키퍼 선방
      if (b.shot) { const sh = b.shot, def = opp(sh.by.ti), gk = def.ps[0], gx = goalOf(m.teams[sh.by.ti]).x;
        def.ps.forEach(o => { if (o.red || o.gk || sh.blk) return; if (hyp(o.x - b.x, o.y - b.y) < 0.7 && b.z < 1.9 && m.t - sh.t > 0.06) { sh.blk = 1; b.vx *= -0.25; b.vy = gauss() * 4; b.vz = R() * 2; if (R() < 0.5) { b.vx = (goalOf(m.teams[sh.by.ti]).x > L / 2 ? 8 : -8); b.vy = (b.y < W / 2 ? -1 : 1) * 3; } b.shot = null; b.last = o; b.lastTeam = o.ti; stOf(o).blk++; say(`${o.name} 몸으로 막아냄`, 'blk'); if (R() < 0.04) handball(o, sh); } });
        if (b.shot && !sh.gkDone && Math.abs(b.x - gk.x) < 1.2 + Math.abs(b.vx) * DT) { sh.gkDone = 1; const tl = Math.abs(b.vx) > 0.5 ? (gx - b.x) / b.vx : 9, yl = b.y + b.vy * tl, zl = b.z + b.vz * tl - 4.9 * tl * tl, ty = yl, onT = tl > 0 && tl < 3 && Math.abs(yl - W / 2) < GH && zl < GTOP;   // 골라인에서의 위치로 유효슈팅 판정
          if (onT) { if (!sh.nostat) { m.stats[sh.by.ti].sot++; stOf(sh.by).sot++; } const lat = hyp(gk.y - b.y, Math.max(0, b.z - 1.6)), sp = hyp(b.vx, b.vy), tAv = clamp(hyp(b.x - (sh.ox == null ? b.x : sh.ox), b.y - (sh.oy == null ? b.y : sh.oy)) / Math.max(10, sp), 0.12, 1.6), reachMax = 0.9 + A(gk.p, 'REF') / 100 * 1.5 + tAv * 2.2 + ((gk.pf || []).includes('save') ? 0.15 : 0); const ps = (sh.chip && b.z > 2.1) ? 0.05 : clamp(SAVE0 + (reachMax - lat) * 0.3 - (sp - 24) * 0.015 - (tAv < 0.35 ? 0.12 : 0) - (sh.mode === 'curl' ? 0.06 : 0), 0.1, 0.96);
            if (R() < ps) { m.stats[1 - sh.by.ti].sv++; stOf(gk).sv++; const catchP = clamp(0.6 + A(gk.p, 'HAN') / 200 - (sp - 20) * 0.02 - lat * 0.07, 0.25, 0.93); if (R() < catchP) { say(`${gk.name} 선방 — 잡아냄`, 'save'); give(gk, true, 'save'); gk.hands = m.t + 8; gk.rs = 'gkHand'; gk.dec = 3 + R() * 4; }
              else { say(`${gk.name} 선방! 쳐냄`, 'save'); b.vx = -b.vx * (0.25 + R() * 0.2); b.vy = gauss() * 7; b.vz = 2 + R() * 3; b.shot = null; b.last = gk; b.lastTeam = gk.ti; if (R() < 0.55) { b.vx = Math.sign(gx - gk.x) * 6; b.vy = (ty < W / 2 ? -1 : 1) * 8; b.vz = 1 + R() * 3; } } } } } }
      // 공중볼 경합: 띄운 공이 머리 높이로 내려올 때 근처 선수들이 헤딩·점프·몸싸움(골키퍼는 자기 박스 안에서 손)으로 다툼
      if (!b.shot && b.pass && b.pass.lofted && !b.airDone && b.vz < 0 && b.z > 0.9 && b.z < 2.8) {
        const cs = []; m.teams.forEach(t2 => t2.ps.forEach(q => { if (q.red || q === b.pass.from) return; const d = hyp(q.x - b.x, q.y - b.y), gkH = q.gk && inOwnBox(q), gr = gkH ? (q.gkPlan === 'claim' || q.gkPlan === 'punch' ? 3.0 : q.gkPlan === 'stay' ? 0.9 : 2.4) : 1.7; if (d < gr) cs.push([q, d, gkH]); }));
        if (cs.length) { b.airDone = true;
          const sw0 = b.pass.cs, fromT0 = b.pass.from.ti, sc = ([q, d, gkH]) => (gkH ? A(q.p, 'AER') * 0.8 + A(q.p, 'HAN') * 0.2 + 18 + (sw0 === 'in' ? 4 : sw0 === 'out' ? -4 : 0) : A(q.p, 'HEA') * 0.45 + A(q.p, 'JUM') * 0.35 + A(q.p, 'STR') * 0.2 + (q.ti === fromT0 && sw0 === 'out' ? 5 : 0) + ((q.pf || []).includes(q.ti === fromT0 ? 'head' : 'aer') ? 4 : 0)) - d * 8 + gauss() * 9;   // 아웃스윙은 공격수가 달려들며 받기 좋고, 인스윙은 골키퍼 쪽으로 휨
          const sorted = cs.map(c => [c, sc(c)]).sort((a, c) => c[1] - a[1]), w = sorted[0][0][0], wGk = sorted[0][0][2], fromT = b.pass.from.ti, kind = b.pass.kind, tmW = m.teams[w.ti];
          if (cs.length > 1 && R() < 0.06) { const f = sorted[1][0][0]; if (f.ti !== w.ti) { m.stats[f.ti].fo++; const inBox = U(m.teams[w.ti], w.x) > 88.5 && Math.abs(w.y - W / 2) < 20.16; if (inBox) { say(`페널티킥! ${f.name} 공중볼 경합 중 반칙`, 'pk'); penalty(w.ti); } else deadBall('fk', w.ti, w.x, w.y, `공중볼 반칙 ${f.name}`, true); return; } }
          if (wGk) { const pl = w.gkPlan; w.gkPlan = null; if (pl !== 'punch' && R() < clamp(0.55 + A(w.p, 'HAN') / 250, 0.5, 0.9)) { say(`${w.name} 크로스를 잡아냄`, 'save'); give(w, true, 'claim'); w.hands = m.t + 6; w.rs = 'gkHand'; w.dec = 1 + R() * 2; } else { say(`${w.name} 펀칭`, 'save'); const a = Math.atan2(W / 2 - w.y, 0) * 0 + (U(tmW, b.x) < 50 ? 0 : Math.PI) ; b.vx = tmW.dir * (9 + R() * 6); b.vy = gauss() * 6; b.vz = 4 + R() * 3; b.pass = null; b.last = w; b.lastTeam = w.ti; } return; }
          const uW = U(tmW, w.x);
          if (w.ti === fromT && uW > 79 && uW <= 87 && Math.abs(w.y - W / 2) < 16 && (kind === 'cross' || kind === 'corner') && R() < 0.55) { stOf(w).air++; w.rcvFrom = b.pass.from; w.rcvT = m.t; give(w, true, 'header'); shoot(w, 'volley'); return; }   // 박스 바깥으로 떨어진 공을 발리로
          if (w.ti === fromT && uW > 87 && Math.abs(w.y - W / 2) < 13 && ['cross', 'corner', 'fk', 'pass', 'through', 'throw'].includes(kind)) { stOf(w).air++; w.rcvFrom = b.pass.from; w.rcvT = m.t; give(w, true, 'header'); shoot(w, 'head'); return; }   // 공격수 헤딩슛
          if (w.ti !== fromT && uW < 36) { const contested = cs.some(c => c[0].ti === fromT && c[1] < 2.2), ang = (uW < 14 && R() < (contested ? 0.45 : 0.22)) ? (tmW.dir > 0 ? Math.PI : 0) + gauss() * 0.5 : (tmW.dir > 0 ? 0 : Math.PI) + gauss() * 0.75; const sp = 11 + A(w.p, 'HEA') / 100 * 6; b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; b.vz = 4 + R() * 3; b.pass = null; b.last = w; b.lastTeam = w.ti; b.airDone = true; stOf(w).clr++; stOf(w).air++; say(`${w.name} 헤딩으로 걷어냄`, 'clr'); return; }   // 수비 헤딩 클리어링
          // 그 밖: 머리로 떨궈 동료에게
          const mates = tmW.ps.filter(r => !r.red && r !== w && hyp(r.x - w.x, r.y - w.y) < 14); const t = mates.sort((a, c) => U(tmW, c.x) - U(tmW, a.x))[0];
          const ang2 = t ? Math.atan2(t.y - w.y, t.x - w.x) : (tmW.dir > 0 ? 0 : Math.PI); b.vx = Math.cos(ang2) * 7; b.vy = Math.sin(ang2) * 7; b.vz = 1.5; b.pass = t ? { from: w, to: t, kind: 'head', t: m.t, ox: w.x, oy: w.y, lofted: false } : null; b.last = w; b.lastTeam = w.ti; return; } }
      // 받기·가로채기
      if (b.z < 2.6) { let cand = null, cd = 1e9; m.teams.forEach(t2 => t2.ps.forEach(q => { if (q.red || (b.last === q && m.t - (b.pass ? b.pass.t : (b.shot ? b.shot.t : (b.lt || 0))) < 0.3)) return; const early = b.pass && m.t - b.pass.t < 0.22 && q.ti !== b.lastTeam, reachR = early ? 0.45 : q.gk && U(t2, q.x) < 17 ? 1.9 : (b.pass && b.pass.to === q ? 1.2 : 0.85); const d = hyp(q.x - b.x, q.y - b.y); if (d < reachR && d < cd) { cd = d; cand = q; } }));
        if (cand && b.pass && b.pass.to && cand !== b.pass.to && cand.ti !== b.pass.from.ti) { const rv = b.pass.to, rd = hyp(rv.x - b.x, rv.y - b.y); if (rd < 1.6 && R() > 0.3) cand = rv.red ? cand : (rd < 1.25 ? rv : null); }   // 받는 선수가 바로 옆이면 대부분 받는 선수가 먼저(몸으로 지킴)
        if (cand && !(b.shot && !cand.gk && cand.ti === b.shot.by.ti)) { if (b.shot && cand.gk) { /* 선방 처리에서 다룸 */ } else tryControl(cand, b, b.pass && b.pass.to === cand); } }
    }
    function goal(ti) {
      { const b0 = m.ball, k = b0.shot ? 'shot_' + (b0.shot.mode || 'low') + (b0.shot.gkDone ? '' : '_noGk') : m.pkGoal ? 'pk' : 'noshot_' + (b0.pass ? b0.pass.kind : 'loose'); m.dbg.gsrc = m.dbg.gsrc || {}; m.dbg.gsrc[k] = (m.dbg.gsrc[k] || 0) + 1; }
      const b = m.ball, tm = m.teams[ti], sc = b.shot ? b.shot.by : (b.last && b.last.ti === ti ? b.last : null), own = !sc || sc.ti !== ti;
      if (!m.pkGoal) { const mo = m.missOff; let why = ''; if (mo && mo.ti === ti && m.t - mo.t < 25) why = `오프사이드 — ${mo.who} (${mo.mg.toFixed(2)}m)`; else if (sc && !own && R() < 0.012) why = `핸드볼 — ${sc.name}`;   // VAR: 골 장면 다시 보기
        if (why) { m.missOff = null; m.stats[ti].varNo = (m.stats[ti].varNo || 0) + 1; say(`골인? — VAR 판독 중…`, 'var'); say(`VAR: ${why} · 골 취소`, 'var'); m.ev.push({ k: 'varNo', ti, why, min: m.minute() }); m.addT += 70; m.injWait = m.t + 50 + R() * 40; b.shot = null; deadBall('fk', 1 - ti, X(m.teams[1 - ti], 16), W / 2, null); return; }
        if (R() < 0.12) { say('VAR 확인 — 골 인정', 'var'); m.addT += 30; } }
      const pkG = !!m.pkGoal; m.pkGoal = false; m.missOff = null;
      m.score[ti]++; const who = own ? (b.last ? b.last.name + ' (자책골)' : '자책골') : sc.name; let as = null; if (!own) { stOf(sc).g++; if (sc.rcvFrom && sc.rcvFrom.ti === ti && sc.rcvFrom !== sc && m.t - (sc.rcvT || 0) < 12 && !m.pkGoal2) { as = sc.rcvFrom; stOf(as).as++; } } opp(ti).ps.forEach(q => { if (!q.red) stOf(q).ga++; });   // 득점·도움(12초 안의 마지막 패스)·실점
      say(`골! ${who} — ${m.teams[0].name} ${m.score[0]} : ${m.score[1]} ${m.teams[1].name}`, 'goal'); m.ev.push({ k: 'goal', ti, who, as: as ? as.name : null, min: m.minute(), xg: b.shot ? +b.shot.xg.toFixed(2) : 0, me: !!(sc && sc.me), pid: !own && sc ? sc.p.id : null, aid: as ? as.p.id : null, og: own, ogid: own && b.last ? b.last.p.id : null, pen: pkG });   // 기록 연결용 선수 id
      m.goalPause = m.t + 55 + R() * 30; m.addT += 45; b.owner = null; b.vx = b.vy = b.vz = 0; b.shot = null; b.pass = null; m.nextKick = 1 - ti;
    }
    function tackle(def, att, forced) {                                       // 태클: 태클·적극성 vs 드리블·몸싸움·민첩
      const p = clamp(0.32 + (A(def.p, 'TAK') * 1.2 + A(def.p, 'AGG') * 0.3 - A(att.p, 'DRI') - A(att.p, 'STR') * 0.3 - A(att.p, 'AGI') * 0.2) / 160, 0.08, 0.7);
      const inOwnBoxDef = U(m.teams[def.ti], att.x) < 16.5 && Math.abs(att.y - W / 2) < 20.16, foulP = clamp(0.15 + (A(def.p, 'AGG') - A(def.p, 'TAK')) / 400 + (att.drib ? 0.05 : 0) + (forced ? 0.03 : 0), 0.03, 0.22) * (inOwnBoxDef ? 0.35 : 1) * (def.yc ? 0.45 : 1) * (opts.derby ? 1.2 : 1);   // 더비는 거칠게   // 자기 박스 안에선 조심(페널티킥 위험)
      const sl = def.slide; def.slide = false; const p2 = p + (sl ? 0.1 : 0), foulP2 = foulP * (sl ? 1.9 : 1);   // 슬라이딩: 성공률↑, 파울·카드 위험↑
      const r = R(); def.tk = m.t + (sl ? 2.2 : 1.2) + R();
      if (r < foulP2) { foul(def, att, sl); return; }
      if (r < foulP2 + p2 || (forced && !sl && r < foulP2 + 0.85)) { m.dbg.lost[forced ? 'duel' : 'tackle'] = (m.dbg.lost[forced ? 'duel' : 'tackle'] || 0) + 1; m.stats[def.ti].tk++; stOf(def).tk++; stOf(att).lost++; if (forced && att.drib) stOf(att).drbL++; att.tk = m.t + 1.6; if (R() < 0.4) { const b = m.ball, a = Math.atan2(att.y - def.y, att.x - def.x) + gauss() * 1.1, sp = 4 + R() * 6; b.owner = null; b.x = att.x; b.y = att.y; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.vz = R() < 0.3 ? 1.5 : 0; b.pass = null; b.shot = null; b.last = def; b.lastTeam = def.ti; } else { give(def, false, forced ? 'duel' : 'tackle'); def.dec = 0.45; def.ctrl = m.t + 0.8; } }   // 태클은 공을 빼앗기보다 쳐내는 경우가 많음(터치라인 근처면 스로인)
      else { att.ctrl = m.t + 0.3; }
    }
    function card(def, kind, why) {                                    // 경고·퇴장: 두 번째 경고는 퇴장, 퇴장 선수는 경기장 밖으로
      m.addT += 15; m.stats[def.ti].yc += kind === 'y' ? 1 : 0; if (kind === 'y') { def.yc++; stOf(def).yc++; } if (kind === 'r' || def.yc >= 2) stOf(def).rc++;
      const red = kind === 'r' || def.yc >= 2; if (red) { def.red = true; def.x = -50; def.y = -50; pvAll(); m.stats[def.ti].rc = (m.stats[def.ti].rc || 0) + 1; if (m.ball.owner === def) m.ball.owner = null; }
      m.ev.push({ k: red ? 'red' : 'yc', ti: def.ti, who: def.name, pid: def.p.id, min: m.minute(), why, second: !!(red && def.yc >= 2) });
      return red ? (kind === 'r' ? ` — 퇴장! (${why})` : ' — 경고 누적 퇴장!') : ` — 경고 (${why})`;
    }
    function handball(o, sh) {                                         // 핸드볼: 막는 팔에 맞음 → 박스 안이면 페널티킥(VAR 확인), 슛을 막았으면 경고, 골문 안으로 가던 공이면 퇴장
      const tmA = opp(o.ti), u = U(tmA, o.x), inBox = u > 88.5 && Math.abs(o.y - W / 2) < 20.16; m.stats[o.ti].fo++; m.addT += 40;
      let c = ''; if (sh && sh.onT && R() < 0.6) c = card(o, 'r', '골이 될 공을 손으로 막음'); else if (sh) c = card(o, 'y', '핸드볼로 슈팅 저지');
      if (inBox) { say(`VAR 확인 — ${o.name} 핸드볼${c} · 페널티킥`, 'pk'); m.injWait = m.t + 40 + R() * 40; penalty(tmA.ti); } else deadBall('fk', tmA.ti, o.x, o.y, `핸드볼 ${o.name}${c}`, true);
    }
    function foul(def, att, sl) {                                          // 파울: 위치·상황으로 카드 판정(무모함·전술적 반칙·명백한 득점 기회 저지) + 어드밴티지
      m.stats[def.ti].fo++; stOf(def).fo++; stOf(att).fd++; const tmA = m.teams[att.ti], u = U(tmA, att.x), inBox = u > 88.5 && Math.abs(att.y - W / 2) < 20.16;
      if (R() < 0.045) { m.addT += 60; m.injWait = m.t + 40 + R() * 50; const np = tmA.subs < 5 ? pickBench(tmA, att) : null; if (np && !att.me) { say(`부상 — ${att.name} 치료 후 교체`, 'inj'); swapIn(tmA, att, np, '부상'); if (tmA.subWin < 3) tmA.subWin++; } else { say(`부상 — ${att.name} 치료 후 복귀`, 'inj'); att.en = Math.max(0.5, att.en - 0.15); } }
      const between = opp(att.ti).ps.filter(o => !o.red && !o.gk && o !== def && U(tmA, o.x) > u && Math.abs(o.y - att.y) < 14).length, central = Math.abs(att.y - W / 2) < 16;
      const gkx = opp(att.ti).ps[0], gkU = U(tmA, gkx.x), dogso = u > 76 && Math.abs(att.y - W / 2) < 12 && between === 0 && att.drib && hyp(att.vx, att.vy) > 4.5 && U(tmA, def.x) < u && gkU - u > 4;   // 명백한 득점 기회: 골문 쪽 정면, 남은 수비 없음, 공을 몰고 골문으로 달리는 중, 수비는 뒤에서
      const tactical = !dogso && u > 45 && u < 80 && hyp(att.vx, att.vy) > 4 && between <= 2;
      const reckless = A(def.p, 'AGG') - A(def.p, 'TAK') > 15 && R() < 0.35;
      let c = '';
      if (dogso && !inBox) c = card(def, 'r', '명백한 득점 기회 저지');
      else if (dogso && inBox) c = card(def, 'y', '득점 기회 저지(공 다툼)');
      else if (tactical && R() < (def.yc ? 0.25 : 0.55) * m.ref.strict) c = card(def, 'y', '전술적 반칙');
      else if (sl && R() < 0.4 * m.ref.strict) c = card(def, 'y', '거친 슬라이딩 태클');
      else if ((reckless && R() < (def.yc ? 0.4 : 1) * m.ref.strict) || R() < 0.06 * m.ref.strict * (opts.derby ? 1.3 : 1)) c = card(def, 'y', '무모한 태클');   // 주심 성향(엄격할수록 카드)
      if (inBox) { if (!dogso && R() < 0.15) { m.addT += 60; say(`페널티킥 선언 → VAR 확인: 접촉 미미 · 페널티킥 취소`, 'var'); m.ev.push({ k: 'varPk', ti: att.ti, min: m.minute() }); if (R() < 0.35) card(att, 'y', '시뮬레이션'); m.injWait = m.t + 40 + R() * 40; deadBall('fk', def.ti, def.x, def.y, null); return; }   // VAR: 약한 접촉은 취소, 다이빙이면 경고
        say(`페널티킥! ${def.name}의 반칙${c}`, 'pk'); penalty(att.ti); return; }
      // 어드밴티지: 반칙당한 팀이 상대 진영에서 공을 지켰고 앞이 열려 있으면 경기 계속
      if (!c.includes('퇴장') && u > 50 && R() < 0.3 && tmA.ps.some(r => !r.red && r !== att && hyp(r.x - att.x, r.y - att.y) < 12)) { say(`어드밴티지 — ${def.name} 반칙${c}`, 'fk'); give(att, false, 'adv'); def.tk = m.t + 2; return; }
      deadBall('fk', att.ti, att.x, att.y, `파울 ${def.name}${c}`, true);
    }
    function penalty(ti) { m.addT += 60; const tm = m.teams[ti]; let k = tm.ps.filter(q => !q.red && !q.gk).sort((a, b) => A(b.p, 'FIN') + A(b.p, 'COM') - A(a.p, 'FIN') - A(a.p, 'COM'))[0]; { const mq = (opts.onChoice || opts.autoMe) ? tm.ps.find(q => q.me && !q.red && !q.gk) : null; if (mq && A(mq.p, 'FIN') + A(mq.p, 'COM') >= A(k.p, 'FIN') + A(k.p, 'COM') - 8) k = mq; }   /* 12/07 육성 모드: 내 선수가 전담 키커와 비슷하면 내가 참 */ const b = m.ball; b.x = X(tm, L - 11); b.y = W / 2; b.z = 0; b.vx = b.vy = b.vz = 0; k.x = b.x - tm.dir * 4.2; k.y = W / 2 - 1.4; k.vx = k.vy = 0; k.fx = tm.dir; k.fy = 0; pvAll(); give(k, true); b.owner = null; b.last = k; b.lastTeam = k.ti; b.x = X(tm, L - 11); b.y = W / 2; m.pen = { k, ti, until: Math.max(m.t + 3, m.injWait || 0), sx: k.x, sy: k.y }; m.injWait = 0;   /* 키커는 공 뒤 4.2m에서 기다렸다가 도움닫기(12/06) */ m.stats[ti].pk = (m.stats[ti].pk || 0) + 1; }
    function runUp(k, sx, sy, ex, ey, kickAt, dur) {                  // 도움닫기: 차기 dur초 전부터 (sx,sy)에서 공 바로 뒤(ex,ey)로 달려듦(그 전엔 제자리 대기)
      const f = clamp(1 - (kickAt - m.t) / dur, 0, 1), e = 0.35 * f + 0.65 * f * f, x0 = k.x, y0 = k.y;
      k.x = sx + (ex - sx) * e; k.y = sy + (ey - sy) * e; k.vx = (k.x - x0) / DT; k.vy = (k.y - y0) / DT; const dd = hyp(ex - sx, ey - sy) || 1; k.fx = (ex - sx) / dd; k.fy = (ey - sy) / dd; m.pv[k.ti]++;
    }
    function pkRun(k, sx, sy, kickAt, dk) { const b = m.ball; runUp(k, sx, sy, b.x - dk * 0.55, b.y - 0.3, kickAt, 0.9); }   // 페널티킥 도움닫기(0.9초)
    function pkLaunch(k, gk, dk, res, side, dive, done) {              // 공을 실제로 골문까지 날림(결과는 penOutcome 그대로, 도착하면 done)
      const b = m.ball, gx = b.x + dk * (res === 'save' ? 10.4 : 11), z1 = ((m.t * 7.31) % 1), ty = res === 'post' && side ? W / 2 + side * 3.6 : W / 2 + side * 2.6 + (res === 'miss' && side ? side * 2.2 : 0);   /* 선방은 키퍼 앞, 골대는 기둥(가운데면 크로스바)에서 멈춤 */
      const pst = m.pkSt || ''; m.pkSt = ''; const tz = res === 'post' ? (side ? 1.0 : 2.44) : res === 'miss' ? (side ? 0.7 : 3.3) : res === 'save' ? 0.5 + z1 * 0.6 : pst === 'top' ? 1.9 + z1 * 0.4 : pst === 'pan' ? 1.5 : side ? 0.3 + z1 * 1.5 : 1.1, d = hyp(gx - b.x, ty - b.y), T = d / (pst === 'pan' ? 11 : pst === 'top' ? 29 : 25);   /* 파넨카는 느리게 띄움 */
      b.owner = null; b.pass = null; b.last = k; b.lastTeam = k.ti; b.z = 0; b.vx = (gx - b.x) / T; b.vy = (ty - b.y) / T; b.vz = (tz + 4.9 * T * T) / T; b.cv = 0;
      b.shot = { by: k, t: m.t, xg: 0.76, d: 11, mode: 'pk', pk: 1, pkDive: dive }; m.pkA = { k, gk, t0: m.t, T, el: 0, E: { x: gx, y: ty, z: tz }, done };
    }
    function pkTick() {                                                // 페널티킥 공이 날아가는 동안(다른 선수는 멈춤)
      const a = m.pkA, b = m.ball, dt = Math.min(DT, a.T - a.el); a.el += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt - 4.9 * dt * dt); b.vz -= 9.8 * dt;   /* 도착 지점에서 정확히 멈춤(지나쳐 그물 뒤로 가지 않게) */
      const k = a.k; k.vx *= 0.85; k.vy *= 0.85; k.x += k.vx * DT; k.y += k.vy * DT; m.pv[k.ti]++;
      if (a.el >= a.T - 1e-6) { m.pkA = null; b.x = a.E.x; b.y = a.E.y; b.z = a.E.z; b.vz = 0; a.done(a); }
    }
    function penOutcome(k, gk) {                                       // 페널티킥 한 번의 결과(차는 방향 vs 골키퍼가 고른 방향)
      const fz = (!m.so && m.pkForce) || {}; m.pkForce = null; const st = fz.st || '', sides = [-1, 0, 1]; let side = fz.side != null ? fz.side : st === 'top' ? (R() < 0.5 ? -1 : 1) : st === 'wait' ? 0 : R() < 0.42 ? -1 : R() < 0.73 ? 1 : 0; const read = (A(gk.p, 'REF') + A(gk.p, 'DEC') - A(k.p, 'COM') - A(k.p, 'FIN') / 2) / 600, nerve = m.so ? (1 - A(k.p, 'COM') / 100) * 0.06 : 0;
      let dive = fz.dive != null ? fz.dive : R() < 0.33 + read ? side : sides.filter(x => x !== side)[R() < 0.85 ? 0 : 1];
      if (st === 'pan' && fz.dive == null) dive = R() < 0.2 + read ? 0 : (R() < 0.5 ? -1 : 1);   /* 파넨카: 키퍼는 대개 먼저 몸을 날림 */
      if (st === 'wait') { if (fz.dive == null) dive = R() < 0.42 ? -1 : R() < 0.73 ? 1 : 0; side = R() < clamp(0.45 + (A(k.p, 'COM') - 60) / 100, 0.4, 0.85) ? (dive === 0 ? (R() < 0.5 ? -1 : 1) : -dive) : (R() < 0.5 ? -1 : 1); }   /* 키퍼 보고 차기: 키퍼가 움직인 반대쪽으로 */
      const miss = 0.04 + (1 - A(k.p, 'FIN') / 100) * 0.08 + (1 - A(k.p, 'COM') / 100) * 0.08 + nerve + (st === 'top' ? 0.07 : st === 'pan' ? (1 - A(k.p, 'COM') / 100) * 0.12 : st === 'wait' ? 0.03 : 0), pfK = fz.pf ? 0.88 : 1; let res;   /* 선호 플레이 ★: 실축·선방이 조금 줄어듦 */
      if (R() < miss * pfK) res = R() < 0.3 ? 'post' : 'miss'; else if (dive === side) res = R() < (side === 0 ? (st === 'pan' ? 0.92 : 0.85) : st === 'top' ? 0.22 : 0.5 + A(gk.p, 'REF') / 400) * pfK ? 'save' : 'goal'; else res = 'goal';
      const sideT = (x) => x < 0 ? '왼쪽' : x > 0 ? '오른쪽' : '가운데'; return { res, side, dive, st, txt: `${sideT(side)}, 골키퍼는 ${sideT(dive)}` };
    }
    function startShootout() {                                         // 승부차기: 5명씩 번갈아, 이후 서든데스(지친 정도·침착성 반영)
      const order = m.teams.map(t2 => t2.ps.filter(q => !q.red && !q.gk).sort((a, c) => A(c.p, 'FIN') + A(c.p, 'COM') * 1.2 - A(a.p, 'FIN') - A(a.p, 'COM') * 1.2).concat(t2.ps.filter(q => q.gk && !q.red)));
      const first = R() < 0.5 ? 0 : 1; m.so = { order, n: [0, 0], g: [0, 0], turn: first, first, next: m.t + 4, hist: [[], []] }; m.ball.owner = null; m.ball.shot = m.ball.pass = null; m.ball.x = L / 2; m.ball.y = W / 2; m.ball.z = 0; m.ball.vx = m.ball.vy = m.ball.vz = 0;
      say(`연장 종료 ${m.score[0]} : ${m.score[1]} — 승부차기 (${m.teams[first].name} 먼저)`, 'ht');
      m.teams.forEach(t2 => t2.ps.forEach((q, i) => { if (q.red) return; q.x = q.soX = L / 2 + (t2.ti ? 3 : -3) + (i % 3); q.y = q.soY = W / 2 - 6 + (i % 6) * 2; q.vx = q.vy = 0; })); pvAll();
    }
    function soStep() {
      const so = m.so; if (m.t < so.next) return; const ti = so.turn, tm = m.teams[ti], gk = opp(ti).ps.find(q => q.gk && !q.red) || opp(ti).ps.find(q => !q.red), ord = so.order[ti], k = ord[so.n[ti] % ord.length];
      const b = m.ball, gx = X(m.teams[0], L), dk = gx > L / 2 ? 1 : -1;   // 골문 쪽 방향(연장 뒤엔 진영이 바뀌어 있어 예전엔 공이 경기장 밖 -11m에 놓였음)
      if (!so.set) { so.set = 1; m.teams.forEach(t2 => t2.ps.forEach(q => { if (q !== k && q !== gk && !q.red && q.soX != null) { q.x = q.soX; q.y = q.soY; q.vx = q.vy = 0; } })); b.owner = null; b.shot = b.pass = null; b.x = gx - dk * 11; b.y = W / 2; b.z = 0; b.vx = b.vy = b.vz = 0; k.x = b.x - dk * 4.2; k.y = W / 2 - 1.4; k.vx = k.vy = 0; k.fx = dk; k.fy = 0; gk.x = gx - dk * 0.5; gk.y = W / 2; gk.vx = gk.vy = 0; pvAll(); so.sx = k.x; so.sy = k.y; so.kickAt = m.t + 1.8; return; }
      if (m.t < so.kickAt) { pkRun(k, so.sx, so.sy, so.kickAt, dk); return; } so.set = 0;
      const o = penOutcome(k, gk); so.n[ti]++; if (o.res === 'goal') so.g[ti]++; so.hist[ti].push(o.res === 'goal' ? 'O' : 'X');
      say(`승부차기 ${so.n[ti]}번째 — ${k.name}: ${o.res === 'goal' ? '성공' : o.res === 'save' ? gk.name + ' 선방' : o.res === 'post' ? '골대' : '실축'} (${o.txt}) · ${m.teams[0].name} ${so.g[0]} : ${so.g[1]} ${m.teams[1].name}`, o.res === 'goal' ? 'goal' : 'save');
      const a = so.n[0], c = so.n[1], left = (x) => Math.max(0, 5 - so.n[x]); let done = false;
      if (a <= 5 && c <= 5) { if (so.g[0] + left(0) < so.g[1] || so.g[1] + left(1) < so.g[0]) done = true; if (a === 5 && c === 5 && so.g[0] !== so.g[1]) done = true; }
      else if (a === c && so.g[0] !== so.g[1]) done = true;
      pkLaunch(k, gk, dk, o.res, o.side, o.dive, () => { b.shot = null; b.vx = b.vy = 0; b.z = 0; b.x = gx + dk * (o.res === 'goal' ? 1.2 : o.res === 'save' ? -1.8 : 2.5); if (o.res === 'save') b.y = W / 2 + o.dive * 1.5;
        if (done) { const w = so.g[0] > so.g[1] ? 0 : 1; m.over = true; m.soWin = w; say(`승부차기 ${so.g[0]} : ${so.g[1]} — ${m.teams[w].name} 승리 (${m.teams[0].name} ${m.score[0]} : ${m.score[1]} ${m.teams[1].name})`, 'ft'); return; }
        so.turn = 1 - ti; so.next = m.t + 2.6; });
    }
    function penKick(k) {                                              // 페널티킥: 차는 방향(왼·가운데·오른) vs 골키퍼가 미리 고른 쪽
      const tm = m.teams[k.ti], gk = opp(k.ti).ps[0], b = m.ball, g = goalOf(tm), o = penOutcome(k, gk), res = o.res, side = o.side, dive = o.dive;
      m.stats[k.ti].sh++; m.stats[k.ti].xg += 0.76; m.stats[k.ti].sot += res === 'goal' || res === 'save' ? 1 : 0;
      const ty = W / 2 + side * 2.6; m.pkSt = o.st; say(`${k.name} ${o.st === 'pan' ? '파넨카 ' : o.st === 'top' ? '윗구석 강슛 ' : o.st === 'wait' ? '키퍼를 보고 찬 ' : ''}페널티킥 — ${side < 0 ? '왼쪽' : side > 0 ? '오른쪽' : '가운데'}, 골키퍼는 ${dive < 0 ? '왼쪽' : dive > 0 ? '오른쪽' : '가운데'}`, 'pk');
      pkLaunch(k, gk, tm.dir, res, side, dive, (a) => penDone(k, gk, tm, g, res, res === 'post' ? a.E.y : ty)); }
    function penDone(k, gk, tm, g, res, ty) { const b = m.ball;
      if (res === 'goal') { b.x = g.x; b.y = ty; b.shot = { by: k, t: m.t, xg: 0.76, d: 11 }; m.pkGoal = true; goal(k.ti); return; }
      if (res === 'save') { m.stats[gk.ti].sv++; say(`${gk.name} 페널티킥 선방!`, 'save'); if (R() < 0.45) { b.shot = null; give(gk, true, 'save'); gk.hands = m.t + 6; gk.rs = 'gkHand'; gk.dec = 1.5; } else { b.owner = null; b.x = gk.x; b.y = ty; b.vx = -tm.dir * (4 + R() * 6); b.vy = gauss() * 6; b.vz = 1; b.last = gk; b.lastTeam = gk.ti; b.pass = null; b.shot = null; } return; }
      say(res === 'post' ? `${k.name} 실축 — 골대!` : `${k.name} 실축 — 골대를 벗어남`, 'miss'); b.owner = null; b.shot = null; b.pass = null; b.last = k; b.lastTeam = k.ti; if (res === 'post') { b.x = X(tm, L - 0.5); b.y = ty; b.z = 2.2; b.vx = -tm.dir * 8; b.vy = gauss() * 5; b.vz = 1; } else deadBall('gk', gk.ti, X(opp(k.ti), 5.5), W / 2, null); }

    // ---------- 메인 루프 ----------
    m.step = function () {
      if (m.over) return; if (m.choice || m.htWait) return; m.t += DT;
      if (m.cnrQ && (m.cnrClr ? m.t > m.cnrClr.t : !(m.restart && m.restart.kind === 'corner'))) { m.cnrQ.cnr = null; m.cnrQ = null; m.cnrClr = null; }   // 코너킥 자리 선택은 찬 뒤 3초까지만(전반 종료 등으로 코너킥이 없어져도 풀림)
      if (m.dcnQ && (m.dcnClr ? m.t > m.dcnClr.t : !(m.restart && (m.restart.kind === 'corner' || m.restart.longT)))) { m.dcnQ.dcnr = null; m.dcnQ.dcnrR = null; m.dcnQ = null; m.dcnClr = null; }   /* 수비 자리 선택도 찬 뒤 3초까지만 */
      aiCoach(); if (m.meIn && !m.meIn.done && m.minute() >= m.meIn.from && (m.restart || m.goalPause)) meEnter();
      if (m.so) { if (m.pkA) pkTick(); else soStep(); return; }
      const b = m.ball;
      if (m.goalPause) { m.clock += DT; if (m.t < m.goalPause) { m.teams.forEach(t2 => t2.ps.forEach(q => { if (!q.red) { const [tx, ty] = m.goalPause - m.t < 40 ? koSpot(t2, q, m.nextKick) : targetOf(q); moveTo(q, tx, ty, false); } })); return; } m.goalPause = 0; kickoffPos(m.nextKick); return; }   // 골 뒤: 남은 40초는 킥오프 자리로 걸어가서 섬(갑자기 순간 정렬하지 않게)
      m.clock += DT;
      if (m.clock >= halfLen() * 60 && !m.addN) { m.addN = clamp(Math.round((m.addT * 0.75 + (m.half === 2 ? 30 + R() * 45 : R() * 25)) / 60), m.half > 2 ? 0 : 1, m.half === 2 ? 10 : m.half > 2 ? 3 : 6); m.stopAt = halfLen() * 60 + m.addN * 60 + R() * 25; if (m.addN) say(`추가시간 ${m.addN}분`, 'add'); }   // 추가시간: 골·교체·부상·카드로 쌓인 시간
      if (m.half === 1 && m.clock >= m.stopAt && !b.shot && !m.pen && !m.pkA) { m.addN = 0; m.addT = 20; m.half = 2; m.clock = 0; say(`전반 종료 ${m.score[0]} : ${m.score[1]}`, 'ht'); if (opts.onHalfTime) { m.htWait = true; opts.onHalfTime(m); } m.teams.forEach(t2 => t2.dir *= -1); m.stopAt = 1e9; kickoffPos(1); m.pause = 2; return; }
      if (m.half >= 2 && m.clock >= m.stopAt && !b.shot && !m.pen && !m.pkA) { const ag = opts.agg || [0, 0], draw = m.score[0] + ag[0] === m.score[1] + ag[1];   // 2차전이면 1차전 포함 합계로 판단(원정 다득점 없음)
        if (opts.ko && draw && m.half === 2) { say(`정규시간 종료 ${m.score[0]} : ${m.score[1]} — 연장전`, 'ht'); m.half = 3; m.clock = 0; m.addN = 0; m.addT = 10; m.stopAt = 1e9; m.teams.forEach(t2 => t2.dir *= -1); kickoffPos(R() < 0.5 ? 0 : 1); m.pause = 4; return; }
        if (opts.ko && m.half === 3) { say('연장 전반 종료', 'ht'); m.half = 4; m.clock = 0; m.addN = 0; m.addT = 10; m.stopAt = 1e9; m.teams.forEach(t2 => t2.dir *= -1); kickoffPos(1 - m.kickTeam); m.pause = 3; return; }
        if (opts.ko && draw && m.half === 4) { startShootout(); return; }
        m.over = true; say(`경기 종료 — ${m.teams[0].name} ${m.score[0]} : ${m.score[1]} ${m.teams[1].name}${m.half > 2 ? ' (연장)' : ''}`, 'ft'); return; }
      if (m.pause > 0) { m.pause -= DT; return; }
      if (b.owner) m.possT[b.owner.ti] += DT;
      m.teams.forEach(t2 => { if (b.owner && b.owner.ti === t2.ti) { if (U(t2, b.owner.x) > 62) t2.atkT += DT; } else if (b.owner || b.shot) t2.atkT = 0; });   // 상대 진영에서 공을 돌린 시간(안 풀리면 드리블·중거리 슛이 늘어남)
      if (((m.t * 20) | 0) % 20 === 0) m.teams.forEach(t2 => t2.ps.forEach(q => { if (q.red) return; const u = clamp(U(t2, q.x) / L, 0, 0.999), v = clamp(q.y / W, 0, 0.999); stOf(q).heat[((v * 6) | 0) * 10 + ((u * 10) | 0)]++; }));   // 히트맵(1초마다, 공격 방향 기준 10×6)
      if (m.pkA) { pkTick(); return; }
      if (m.restart) { doRestart(); return; }
      if (m.pen) { const pk = m.pen; m.teams.forEach(t2 => t2.ps.forEach(q => { if (q.red || q === pk.k || q.gk) return; const tm2 = m.teams[pk.ti]; const ux = U(tm2, q.x); let tx = q.x; if (ux > 86) tx = X(tm2, 84.5); moveTo(q, tx, q.y, false); })); if (!pk.asked && (opts.onChoice || opts.autoMe)) { pk.asked = true; const gk0 = opp(pk.ti).ps.find(o => o.gk && !o.red), dirs = [[-1, '왼쪽'], [0, '가운데'], [1, '오른쪽']]; let ch = null, who = null;
          if (pk.k.me) { who = pk.k; const kq = pk.k, base = clamp(0.62 + (A(kq.p, 'FIN') + A(kq.p, 'COM') - 120) / 400, 0.5, 0.86), rp = [['COM', 72], ['TEC', 70]], rw = [['COM', 80]];   /* 12/07 페널티킥 방법(파넨카·키퍼 보고 차기는 능력치로 해금) */
            ch = [{ id: 'pL', n: '왼쪽 구석 낮게', p: base, op: { k: 'pkSide', v: -1 }, tg: 'fin' }, { id: 'pR', n: '오른쪽 구석 낮게', p: base, op: { k: 'pkSide', v: 1 }, tg: 'fin' }, { id: 'pTop', n: '윗구석으로 강하게', p: base - 0.03, op: { k: 'pkSide', v: null, st: 'top' }, tg: 'fin' }, NEED(kq, rp) ? { id: 'pPan', n: '파넨카(가운데로 살짝 띄우기)' + reqTxt(rp), p: clamp(base - 0.06 + (RA(kq, 'COM') - 72) / 200, 0.4, 0.85), op: { k: 'pkSide', v: 0, st: 'pan' }, tg: 'fin' } : { id: 'pMid', n: '가운데로 강하게', p: base - 0.1, op: { k: 'pkSide', v: 0 }, tg: 'fin' }];
            if (NEED(kq, rw)) ch.push({ id: 'pWait', n: '키퍼 보고 차기(타이밍 뺏기)' + reqTxt(rw), p: clamp(base + 0.04, 0.5, 0.9), op: { k: 'pkSide', v: null, st: 'wait' }, tg: 'fin' }); starPf(kq, ch); m.meKind = '페널티킥'; }
          else if (gk0 && gk0.me) { who = gk0; ch = dirs.map(([v, n]) => ({ id: 'd' + v, n: v ? `${n}으로 몸 날리기` : '가운데 버티기', p: 0.3, op: { k: 'pkDive', v } })); starPf(gk0, ch); m.meKind = '키퍼 · 페널티킥'; }
          if (ch) { m.meN = (m.meN || 0) + 1; if (opts.onChoice) { m.choice = { q: who, list: ch }; opts.onChoice(m, ch); return; } { const it = opts.autoMe(ch); doOption(who, it.pref && it.op.k === 'pkSide' ? Object.assign({}, it.op, { pf: 1 }) : it.op); }; } }
        { const gk1 = opp(pk.ti).ps.find(o => o.gk && !o.red), tmK = m.teams[pk.ti]; if (gk1) moveTo(gk1, X(tmK, L - 0.4), W / 2, false); if (m.t <= pk.until) pkRun(pk.k, pk.sx, pk.sy, pk.until, tmK.dir); }   // 키퍼는 골라인, 키커는 도움닫기
        if (m.t > pk.until) { m.pen = null; penKick(pk.k); } return; }
      const own = b.owner;
      // 공 없는 선수: 목표 위치 + 역할(압박·지원·침투)
      m.teams.forEach(tm => { const att = own ? own.ti === tm.ti : (b.pass ? b.lastTeam === tm.ti : false);
        // 압박: 가장 가까운 1명(+높은 압박이면 2명)이 공으로
        let chasers = [];
        if (!att) { const pr = tm.tac.press == null ? 1 : tm.tac.press, bu0 = U(tm, b.x), pressOK = !own || pr > 0 || bu0 < 58 || U(tm, own.x) < 30; const np = own ? ((tm.tac.press === 2 && lead(tm.ti) < 3) || U(tm, own.x) < 32 ? 2 : 1) : 2; if (pressOK) { let q1 = null, k1 = Infinity, q2 = null, k2 = Infinity; const ps = tm.ps; for (let i = 0; i < ps.length; i++) { const q = ps[i]; if (q.red || q.gk) continue; const kk = (own ? hyp(q.x - own.x, q.y - own.y) : tReach(q, b.x, b.y)) / (((q.rfx && q.rfx.press) || 1) * 0.3 + 0.7); if (kk < k1) { q2 = q1; k2 = k1; q1 = q; k1 = kk; } else if (kk < k2) { q2 = q; k2 = kk; } } if (q1) chasers.push(q1); if (q2 && np > 1) chasers.push(q2); } }
        if (!own && !b.pass && !b.shot) { const pool = tm.ps.filter(q => !q.red).map(q => [q, tReach(q, b.x, b.y)]).sort((a, c) => a[1] - c[1]); chasers = pool.slice(0, 1).map(a => a[0]); }
        const markOf = new Map();
        if (!att) { const mk = tm.tac.mark == null ? 1 : tm.tac.mark, zoneU = mk === 2 ? 58 : mk === 0 ? 26 : 40, used = new Set(chasers), taken = new Set();   // 마킹: 지역 방어(자기 구역에 들어온 상대만)·혼합·대인 방어(정해진 상대를 끝까지)
          if (mk >= 1) { const dm = tm.ps.find(d2 => d2.sub === 'DM' && !d2.red && !used.has(d2)), am = opp(tm.ti).ps.filter(o => !o.red && o !== own && (o.sub === 'AM' || (o.sub === 'ST' && o.rfx && o.rfx.drop)) && U(tm, o.x) > 16 && U(tm, o.x) < 60).sort((a, c) => hyp(a.x - (dm ? dm.x : 0), a.y - (dm ? dm.y : 0)) - hyp(c.x - (dm ? dm.x : 0), c.y - (dm ? dm.y : 0)))[0];
            if (dm && am && hyp(dm.x - am.x, dm.y - am.y) < 20) { used.add(dm); taken.add(am); markOf.set(dm, am); } }   // 수비형 미드필더가 공격형 미드필더(내려오는 공격수)를 1대1로
          if (mk === 2) tm.ps.forEach(d2 => { const o = d2.mk; if (!o || d2.red || used.has(d2) || o.red || taken.has(o) || o === own || U(tm, o.x) > zoneU + 8) { d2.mk = null; return; } used.add(d2); taken.add(o); markOf.set(d2, o); });
          const foes = opp(tm.ti).ps.filter(o => !o.red && !o.gk && o !== own && !taken.has(o) && U(tm, o.x) < zoneU).sort((a, c) => U(tm, a.x) - U(tm, c.x));
          foes.forEach(o => { let best = null, bd = mk === 0 ? 9 : mk === 2 ? 30 : 22; tm.ps.forEach(d2 => { if (d2.red || d2.gk || used.has(d2)) return; const sb = d2.sub, dd = hyp(d2.x - o.x, d2.y - o.y) + (sb === 'CB' || sb === 'FB' || sb === 'DM' ? 0 : mk === 2 ? 3 : 6); if (dd < bd) { bd = dd; best = d2; } }); if (best) { used.add(best); markOf.set(best, o); if (mk === 2) best.mk = o; } }); }
        tm.ps.forEach(q => { if (q.red || q === own) return;
          if (b.pass && m.icpt && m.icpt.has(q)) { const ip = m.icpt.get(q); moveTo(q, ip[0], ip[1], true); return; }
          if (b.pass && b.pass.to === q) { const lead = Math.min(2.5, hyp(b.vx, b.vy) * 0.12); moveTo(q, b.x + b.vx * lead * 0.3, b.y + b.vy * lead * 0.3, true); return; }
          if (chasers.includes(q) && !(q.gk && U(tm, b.x) > ((q.rfx && q.rfx.sweep && !own) ? 32 : 18))) { const gx = X(tm, 0); let tx = b.x, ty = b.y; if (own) { const dgx = gx - own.x, dgy = W / 2 - own.y, dd = hyp(dgx, dgy) || 1, gap = chasers[0] === q ? (own.drib || U(tm, own.x) < 24 ? 0.5 : 2.1) : 4.5; tx = own.x + dgx / dd * gap; ty = own.y + dgy / dd * gap; } else if (b.pass || b.shot) { tx = b.x + b.vx * 0.4; ty = b.y + b.vy * 0.4; }
            if (own && q.me && opts.onChoice && !m.choice) { const ch = meDefChoice(q, own); if (ch) { m.choice = { q, list: ch }; opts.onChoice(m, ch); return; } }
            if (own && q.me && opts.autoMe && !m.choice) { const ch = meDefChoice(q, own); if (ch) { doOption(q, opts.autoMe(ch).op); } }
            if (own && own.hands > m.t) { const dd2 = hyp(q.x - own.x, q.y - own.y) || 1; if (dd2 < 8) { tx = own.x + (q.x - own.x) / dd2 * 8; ty = own.y + (q.y - own.y) / dd2 * 8; } moveTo(q, tx, ty, false); return; }   // 골키퍼가 손에 쥔 공은 건드릴 수 없음
            moveTo(q, tx, ty, true); if (own && hyp(q.x - own.x, q.y - own.y) < 2.1 && m.t > q.tk && m.t > (own.ctrl || 0)) { q.tk = m.t + 0.8 + R() * 0.6; if (R() < 0.015 + A(q.p, 'AGG') / 3500 + (own.drib ? 0.08 : 0) + ((own.held || 0) > 1.8 ? 0.08 : 0)) tackle(q, own); } return; }
          if (q.gk && q.gkPlan && m.t > (q.gkPlanT || 0)) q.gkPlan = null;
          if (q.gk && q.me && own && own.ti !== q.ti && !q.gkPlan && !m.choice && m.choiceCool <= m.t && (opts.onChoice || opts.autoMe)) { const ou = U(tm, own.x), btw = tm.ps.filter(d2 => !d2.red && !d2.gk && U(tm, d2.x) < ou && Math.abs(d2.y - own.y) < 8).length;
            if (ou < 24 && btw === 0) { const ch = meFinish(q, [{ id: 'rush', n: '전진해서 각 좁히기', p: clamp(0.45 + A(q.p, 'DEC') / 300, 0.3, 0.8), op: { k: 'gkPlan', v: 'rush' } }, { id: 'stay', n: '끝까지 기다리기', p: clamp(0.35 + A(q.p, 'REF') / 300, 0.3, 0.75), op: { k: 'gkPlan', v: 'stay' } }], '키퍼 · 1대1'); if (ch) { if (opts.onChoice) { m.choice = { q, list: ch }; opts.onChoice(m, ch); return; } doOption(q, opts.autoMe(ch).op); } } }
          if (q.gk && (q.gkPlan === 'claim' || q.gkPlan === 'punch') && b.pass && b.pass.lofted && b.lastTeam !== q.ti) {   // 공이 손 높이(2.4m)로 내려오는 지점을 보며 나감. 닿을 수 없으면 골라인으로 돌아감
            const B0 = b.vz, C0 = b.z - 2.4, disc = B0 * B0 + 19.6 * C0, t = disc > 0 ? Math.max(0, (B0 + Math.sqrt(disc)) / 9.8) : 0, px = b.x + b.vx * t, py = b.y + b.vy * t, pu = U(tm, px);
            if (pu < 0.5 || pu > 16 || Math.abs(py - W / 2) > 20 || hyp(px - q.x, py - q.y) > q.vmax * (t + 0.3) + 1.5) q.gkPlan = 'stay'; else { moveTo(q, px, py, true); return; } }
          if (!q.gk && q.tg && q.tgA !== att) { q.tgA = att; q.thinkAt = Math.min(q.thinkAt, m.t + reactGap(q)); }   // 공격·수비가 바뀌면 반응 시간 뒤에 새로 판단(그 전엔 하던 움직임을 이어감)
          let tx, ty, sprint, spotSet = false;
          if (!q.gk && q.tg && m.t < q.thinkAt) { tx = q.tg[0]; ty = q.tg[1]; sprint = q.tg[2]; }   // 다음 판단 시각 전에는 정해 둔 목표로 계속 움직임
          else { let spr0; q.thK = q.lastTh == null ? 1 : Math.max(1, (m.t - q.lastTh) / DT); q.lastTh = m.t; [tx, ty, spr0] = targetOf(q); sprint = !!spr0;
          if (!own && q.run && q.run.pm && b.pass && b.pass.from === q && m.t <= q.run.until) { tx = X(tm, q.run.to); ty = q.run.ty; sprint = !q.run.jog; }   // 패스가 날아가는 동안에도 준 선수는 바로 움직임
          if (att && own && !q.gk) { const u = U(tm, q.x), ou = U(tm, own.x), d = hyp(q.x - own.x, q.y - own.y);
            // 침투: 앞을 보는 동료가 공을 가졌고 압박이 없을 때, 오프 더 볼이 좋은 공격수가 뒷공간으로
            const offL2 = Math.max(u2nd(tm, q.ti) || 50, U(tm, b.x)), [, ndo] = nearestOpp(own);
            if (['ST', 'W', 'AM', 'CM', 'FB'].includes(q.sub) && ou > 40 && !q.run && m.t > (q.runCool || 0) && onside(q, q.x) && u > offL2 - 9 && ndo > 2.5 && R() < q.thK * (0.004 + A(q.p, 'OTB') / 6000) * (q.sub === 'ST' || q.sub === 'W' ? 2 : 0.6) * ((q.rfx && q.rfx.run) || 1) * (m.t - (own.gotT || 0) < 4 && (tm.tac.trans === 2) ? 1.8 : 1) * (freshOf(q) ? TUNE.freshRun : 1)) { q.run = { until: m.t + 2.6, to: Math.min(offL2 + 16, 101) }; q.runCool = m.t + 5 + R() * 4; }
            if (!q.run && ['CM', 'AM'].includes(q.sub) && U(tm, b.x) > 72 && Math.abs(b.y - W / 2) > 12 && u < U(tm, b.x) - 2 && u > 55 && m.t > (q.runCool || 0) && R() < q.thK * TUNE.lateRun * (0.6 + A(q.p, 'OTB') / 125) * ((q.rfx && q.rfx.run) || 1)) { q.run = { until: m.t + 3.2, to: 91, ty: W / 2 + (R() - 0.5) * 8, late: true }; q.runCool = m.t + 6 + R() * 4; }   /* 늦은 박스 침투: 공이 측면 깊은 곳(크로스 직전)이면 중앙·공격형 미드필더가 뒤에서 페널티 지점 쪽으로 */
            if (q.run) { if (m.t > q.run.until || (q.run.jog ? hyp(X(tm, q.run.to) - q.x, q.run.ty - q.y) < 1.5 : u >= q.run.to - 1)) q.run = null; else { tx = X(tm, q.run.to); if (q.run.jog) ty = q.run.ty; else ty = q.run.ty != null ? q.run.ty : q.y + (W / 2 - q.y) * ((TUNE.runIn[q.sub] || 0.12) * (q.rfx && q.rfx.inside ? 1.3 : q.rfx && q.rfx.wide ? 0.5 : 1)); sprint = !q.run.jog; } }
            else if (d < 22 && d > 3 && (q.sub === 'CM' || q.sub === 'DM' || q.sub === 'AM' || q.sub === 'FB' || (q.sub === 'W' && ou > 55)) && R() < 1) { if (!q.spC || m.t > q.spC.t) q.spC = { t: m.t + 0.4, v: supportSpot(q, own) }; const sp = q.spC.v; if (sp && hyp(sp[0] - tx, sp[1] - ty) < 18) { tx = sp[0]; ty = sp[1]; spotSet = true; } }
            if (!q.run && !spotSet && !(U(tm, b.x) > 66 && Math.abs(b.y - W / 2) > 13)) { if (!q.fsC || m.t > q.fsC.t) q.fsC = { t: m.t + 0.4 + (1 - A(q.p, 'OTB') / 100) * 1.4 + R() * 0.3, v: freeSpot(q, tx, ty, own) }; tx = q.fsC.v[0]; ty = q.fsC.v[1]; } }   // 오프 더 볼: 빈 공간을 찾아 움직임(오프 더 볼이 좋을수록 자주 다시 봄)
          if (!att && markOf.has(q)) { const o = markOf.get(q), gx = X(tm, 0), gdx = gx - o.x, gdy = W / 2 - o.y, gd = hyp(gdx, gdy) || 1, tight = clamp(1.6 + (100 - A(q.p, 'MAR')) / 25 - (tm.tac.mark === 2 ? 0.5 : 0), 1.2, 4.2);   // 맨마크: 상대 공격수와 우리 골문 사이, 공 쪽으로 약간
            tx = o.x + gdx / gd * tight + (b.x - o.x) * 0.06; ty = o.y + gdy / gd * tight + (b.y - o.y) * 0.06; sprint = hyp(tx - q.x, ty - q.y) > 3; }
          if (att && !q.run && !q.gk && !onside(q, q.x)) { tx = X(tm, Math.max(u2nd(tm, q.ti) || 50, U(tm, b.x)) - 1.5); sprint = true; }   // 오프사이드 위치면 서둘러 돌아옴
          q.tg = [tx, ty, sprint]; q.tgA = att; q.thinkAt = m.t + thinkGap(q) * (att ? 1 : DEF_THINK); }   /* 수비할 때는 공·상대를 더 자주 확인 */
          moveTo(q, tx, ty, sprint || (!att && hyp(tx - q.x, ty - q.y) > 10) || (freshOf(q) && hyp(tx - q.x, ty - q.y) > TUNE.freshSprint));   // 교체 직후엔 더 자주 전력으로 움직임
        });
      });
      // 공 가진 선수
      if (own) { const q = own, tm = m.teams[q.ti];
        if (q.drib && m.t < q.drib.until) moveTo(q, q.drib.tx, q.drib.ty, !q.drib.slow); else { q.drib = null; const sp = hyp(q.vx, q.vy); moveTo(q, q.x + q.vx * 0.05, q.y + q.vy * 0.05, false); if (sp < 0.5) { q.fx = tm.dir; q.fy = 0; } }   // 드리블이 아니면 속도를 줄이고 공을 지킴
        // 1대1 경합: 공 가진 선수 앞(진행 방향)에 수비가 붙으면 돌파·뺏김·파울 중 하나로 결정(몸이 서로 통과하지 않게)
        { const sp0 = hyp(q.vx, q.vy) || 1, hx = q.vx / sp0, hy = q.vy / sp0;
          for (const o of opp(q.ti).ps) { if (o.red || o.gk || m.t < (o.duelT || 0) || b.owner !== q || q.hands > m.t) continue; const dx = o.x - q.x, dy = o.y - q.y, d = hyp(dx, dy); if (d > 1.15) continue; const front = (dx * hx + dy * hy) / (d || 1);
            if (!q.drib && !((q.held || 0) > 1.9 && front > 0.3)) continue; o.duelT = m.t + 1.4;
            let beat = beatP(q, o, !!q.drib); const skl = q.skill && m.t < q.skill.until ? q.skill : null; if (skl) { beat = Math.min(0.88, beat + skl.b); q.skill = null; }   /* 12/07 개인기 */
            const r = R(); if (r < beat) { if (q.drib) stOf(q).drb++; o.beat = m.t + 0.9; o.vx *= 0.2; o.vy *= 0.2; if (skl) say(`${q.name} ${SKN[skl.k]} 성공! ${o.name}을 제쳤다`, 'drib'); else if (q.drib) say(`${q.name} 드리블 돌파`, 'drib'); }
            else if (skl) { say(`${q.name} ${SKN[skl.k]} — ${o.name}에게 막힘`, 'drib'); tackle(o, q, true); }
            else { tackle(o, q, true); } break; } }
        if (b.owner === q && !q.rs && !q.me && !q.oneT && !q.drib && q.dec > 0.3 && q.held >= (q.qLookH || 0.12 + (1 - A(q.p, 'DEC') / 100) * 0.25)) { q.qLookH = q.held + 0.3 + (1 - A(q.p, 'DEC') / 100) * 0.25; const op = choose(q, options(q)), [, ndq] = nearestOpp(q);   // 공을 잡고 한 번 살핌: 열린 동료·슈팅이 보이면 바로 처리, 아니면 몰고 가며 기다림(12/05 "줄 때와 기다릴 때 구분")
          if ((op.k === 'pass' && !op.lofted && op.p > (q.held > 0.6 ? 0.66 : 0.72)) || (op.k === 'dribble' && ndq > 4)) { q.qOp = op; q.dec = 0; m.dbg.quick = (m.dbg.quick || 0) + 1; }
          else if (op.k === 'hold' && ndq > 5 && !q.gk && U(tm, q.x) < 60) { q.drib = { tx: clamp(q.x + tm.dir * 6, 2, L - 2), ty: clamp(q.y + (W / 2 - q.y) * 0.15, 3, W - 3), until: m.t + 0.7, slow: true }; m.dbg.carry = (m.dbg.carry || 0) + 1; }   /* 줄 곳이 없고 앞이 비면 서 있지 않고 공을 몰고 전진(수비를 끌어냄) */ }   /* 여러 번 살핌(0.35~0.65초마다): 열린 동료면 바로 패스, 앞이 비면 바로 몰고 나감 — 수비가 올 때까지 서 있지 않음(12/05) */
        if (!q.pressCut && !q.rs && q.dec > 0.35) { const [, ndp] = nearestOpp(q); if (ndp < 1.8) { q.pressCut = true; q.dec = 0.12 + R() * 0.35 * (1.3 - A(q.p, 'COM') / 100); } }   // 수비가 붙으면 오래 끌지 않고 바로 처리
        q.dec -= DT; q.held = (q.held || 0) + DT; if (q.hands && q.hands < m.t + 0.3 && q.rs === 'gkHand') q.dec = Math.min(q.dec, 0);   // 6초 안에 손에서 놓기
        if (q.dec <= 0 && b.owner === q) { const ops = options(q);
          if (q.me && opts.onChoice) { const ch = meChoice(q, ops); if (ch) { m.choice = { q, list: ch }; opts.onChoice(m, ch); return; } }
          if (q.me && opts.autoMe) { const ch = meChoice(q, ops); if (ch) { const pick = opts.autoMe(ch); doOption(q, pick.op); return; } }
          const op = q.qOp || choose(q, ops); q.qOp = null; const D0 = m.dbg.ch; D0[op.k] = (D0[op.k] || 0) + 1; if (m.dbg.sample.length < 40 && (opts.dbgPick ? opts.dbgPick.includes(op.k) : R() < 0.02)) m.dbg.sample.push({ u: Math.round(U(tm, q.x)), y: Math.round(q.y), sub: q.sub, nd: +nearestOpp(q)[1].toFixed(1), rs: q.rs || '', pick: op.k + (op.ck ? ':' + op.ck : ''), ops: ops.slice().sort((a, c) => c.v - a.v).slice(0, 5).map(o => o.k + (o.ck ? '.' + o.ck : '') + ':' + o.v.toFixed(3) + (o.p != null ? '/' + o.p.toFixed(2) : '')).join(' ') }); doOption(q, op); }
      }
      ballStep();
    };
    m.pick = function (id) { const c = m.choice; if (!c) return; const it = c.list.find(x => x.id === id) || c.list[0]; m.choice = null; c.q.boost = !!it.pref && !['pkSide', 'pkDive', 'cnr', 'dcnr', 'gkPlan', 'icpt'].includes(it.op && it.op.k); if (it.pref && it.op && it.op.k === 'pkSide') it.op = Object.assign({}, it.op, { pf: 1 }); m.lastPick = { kind: m.meKind, n: it.n }; doOption(c.q, it.op); if (c.after) c.after(); };
    m.runToEnd = function () { let g = 0; while (!m.over && g++ < 400000) { if (m.choice) m.pick(m.choice.list[0].id); m.step(); } return m; };
    m.ratings = () => {                                                // 평점: 득점·도움·키패스·패스·수비 기여·선방·실점·카드·결과로 계산(4~10)
      const res = []; const endMin = m.minute();
      m.teams.forEach(t2 => { const d = m.score[t2.ti] - m.score[1 - t2.ti], players = t2.ps.map(q => q.p).concat(t2.T.xi.filter(p2 => p2._out && !t2.ps.some(q => q.p === p2))).concat((t2.T.bench || []).filter(p2 => p2._st && p2._out));
        const seen = new Set(); players.forEach(p2 => { if (seen.has(p2) || !p2._st) return; seen.add(p2); const st = p2._st, mins = Math.max(1, (st.off == null ? endMin : st.off) - (st.on || 0)), share = Math.min(1, mins / 90), gk = (p2.slot || p2.sub) === 'GK', def = ['CB', 'FB', 'DM'].includes(p2.slot || p2.sub);
          const acc = st.pa ? st.pc / st.pa : 0.8; let r = 6.05 + st.g * 1.0 + st.as * 0.6 + st.kp * 0.18 + st.sot * 0.08 + (acc - 0.8) * 2 * Math.min(1, st.pa / 25) + Math.min(st.pc, 70) * 0.002 + st.tk * 0.1 + st.int * 0.06 + st.clr * 0.04 + st.blk * 0.12 + st.air * 0.04 + st.drb * 0.07 - st.drbL * 0.04 - st.lost * 0.035 - st.fo * 0.05 + st.fd * 0.03 - st.yc * 0.3 - st.rc * 1.3;
          if (gk) r += st.sv * 0.3 - st.ga * 0.28 + (st.ga === 0 && share > 0.6 ? 0.6 : 0); else if (def) r += -st.ga * 0.1 + (st.ga === 0 && share > 0.6 ? 0.35 : 0);
          r += (TUNE.rtPos[p2.slot || p2.sub] || 0) + clamp(d, -3, 3) * 0.12 * share; r = 6.0 + (r - 6.0) * (0.55 + 0.45 * share);
          res.push({ ti: t2.ti, id: p2.id, start: (st.on || 0) === 0, name: p2.name, pos: p2.slot || p2.sub, me: !!p2.me, mins, rating: +clamp(r, 4, 10).toFixed(1), st: Object.assign({}, st, { heat: undefined }), heat: st.heat }); }); });
      return res;
    };
    m.mvp = () => { const rs = m.ratings(); const w = m.score[0] === m.score[1] ? -1 : (m.score[0] > m.score[1] ? 0 : 1); return rs.slice().sort((a, c) => (c.rating + (c.ti === w ? 0.3 : 0)) - (a.rating + (a.ti === w ? 0.3 : 0)))[0]; };
    m.poss = () => { const s = m.possT[0] + m.possT[1]; return s ? [Math.round(m.possT[0] / s * 100), 100 - Math.round(m.possT[0] / s * 100)] : [50, 50]; };
    m.teams.forEach(t2 => t2.ps.forEach(q => { q.p._st = ST0(); q.p._out = false; })); (home.bench || []).concat(away.bench || []).forEach(p2 => { p2._st = null; p2._out = false; });
    m._ps = passSafety; m._tr = tReach; m.L = L; m.W = W; kickoffPos(0); say(`킥오프 — ${m.teams[0].name} vs ${m.teams[1].name}`, 'ko');
    return m;
  }
  // 12/07 육성 모드 자동 선택: 대표님이 정한 비율(분류별 0~100)과 성공 확률을 섞어 고름. plan 없으면 성공 확률 가장 높은 것
  const PLAN_CAT = { fin: 'fin', head: 'fin', drib: 'drib', build: 'pass', onetwo: 'pass', thru: 'thru', cross: 'cross', long: 'long', tkl: 'def', aer: 'def', save: 'def', dist: 'pass' };
  const PLAN_KEYS = ['fin', 'drib', 'pass', 'thru', 'cross', 'long', 'def', 'sk', 'safe'];
  function planCat(x) { if (/[+][)]$/.test((x.n || '').replace(/ ★$/, '')) || /파넨카|라보나|사포|엘라스티코|마르세유|헛다리|무회전|키퍼 보고/.test(x.n || '')) return 'sk'; const ok0 = x.op && x.op.k; if (ok0 === 'dcnr' || ok0 === 'icpt' || ok0 === 'gkPlan' || ok0 === 'pkDive') return 'def'; if (ok0 === 'pkSide' || ok0 === 'cnr') return 'fin'; const t = x.tg || (x.op && ({ shot: 'fin', power: 'fin', curl: 'long', chip: 'fin', round: 'drib', dribble: 'drib', through: 'thru', cross: 'cross', one2: 'onetwo', lay: 'build', sw: 'build', over: 'thru', tackle: 'tkl', icpt: 'tkl', jockey: 'tkl', pass: 'build', gkPlan: 'save', pkDive: 'save' })[x.op.tag || x.op.k]); return PLAN_CAT[t] || 'pass'; }
  function planPick(list, plan, rnd) {
    const pv = x => (typeof x.p === 'number' && isFinite(x.p) ? x.p : 0.5);
    if (!list || !list.length) return null; if (!plan) return list[0];   /* 비율 없음 = 기본 선택(맨 앞). 확률 뜻이 선택마다 달라 최대값 비교는 늘 짧은 패스만 고름(검토 12/07) */
    const sf0 = +plan.safe, sf = clamp((isFinite(sf0) && plan.safe != null ? sf0 : 50) / 50, 0, 2), ws = list.map(x => { const w0 = +plan[planCat(x)], w = isFinite(w0) ? w0 : 50; return (Math.max(0, w) / 100 + 0.01) * Math.pow(Math.max(0.03, pv(x)), sf) * (x.pref ? 1.15 : 1); });
    let r = (rnd ? rnd() : Math.random()) * ws.reduce((a, w) => a + w, 0); for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; } return list[list.length - 1];
  }
  // 내 경기 결과만 계산(웹 워커·장기 시뮬 공용): 내 선택 장면은 엔진이 가장 좋게 보는 선택으로. 기록에 필요한 것만 돌려줌
  function runMine(home, away, o) {
    o = o || {}; let pr = null; const auto = (list) => planPick(list, o.plan || null, o.plan ? (pr || (pr = mulberry32((o.seed >>> 0) ^ 0x5bd1e995))) : null);   /* 12/07 예전엔 문자(op.v)를 숫자로 빼서 순서가 엉망이었음 */
    let m = create(home, away, { seed: o.seed, neutral: o.neutral, meFrom: o.meFrom, autoMe: o.meIn ? auto : null, ko: o.ko, agg: o.agg }); m.runToEnd();
    if (o.fav === 0 || o.fav === 1) { const up = o.fav === 0 ? m.score[1] > m.score[0] : m.score[0] > m.score[1], h = (Math.imul(o.seed >>> 0, 2654435761) >>> 0) % 1000;   /* 국가대항전 토너먼트 강팀 보정(core koFav와 같은 규칙): 약팀이 이기면 30% 확률로 한 번 더 */
      if (up && h < 300) { m = create(home, away, { seed: (o.seed + 7919) >>> 0, neutral: o.neutral, meFrom: o.meFrom, autoMe: o.meIn ? auto : null, ko: o.ko, agg: o.agg }); m.runToEnd(); } }
    return resultOf(m);
  }
  function resultOf(m) {                                               // 끝난 경기 → 기록용 결과(결과만 보기·실시간 관전 공용)
    const rt = m.ratings().map(x => ({ ti: x.ti, id: x.id, start: x.start, me: x.me, mins: x.mins, rating: x.rating, g: x.st.g, as: x.st.as, sh: x.st.sh, kp: x.st.kp })), mv = m.mvp();
    return { score: m.score.slice(), ev: m.ev.filter(e => e.k === 'goal' || e.k === 'yc' || e.k === 'red' || e.k === 'sub'), rt, mvp: mv ? { id: mv.id, ti: mv.ti, me: mv.me } : null, poss: m.poss(), stats: m.stats.map(st => ({ sh: st.sh, sot: st.sot, xg: +st.xg.toFixed(2), co: st.co, fo: st.fo, yc: st.yc })),
      et: m.half > 2, so: m.so ? { g: m.so.g.slice(), n: m.so.n.slice(), w: m.soWin, first: m.so.first, hist: m.so.hist.map(h => h.slice()) } : null };   // 토너먼트: 연장전 여부·승부차기 결과(12/05)
  }
  const NE = { create, runMine, resultOf, planPick, planCat, PLAN_KEYS, L, W, PREF_KO };
  if (typeof module !== 'undefined') module.exports = NE; else root.NE = NE;
})(typeof globalThis !== 'undefined' ? globalThis : this);
