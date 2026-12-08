// ---------- 게임 안 결제 (구글 플레이) — 결제설계.md ----------
// 산 것 기록은 세이브와 따로 둔다: IndexedDB fsim/kv 의 'ent' 칸. 새 게임·세이브 삭제·백업 불러오기로 지워지지 않는다.
// 진짜 기록은 구글 계정에 있고, 'ent' 는 인터넷이 없을 때 쓰는 폰 안 사본이다.
// 가격은 코드에 적지 않는다(구글에서 받은 값만 보여 줌). 가짜 상점 모드의 가격은 시험용 표시일 뿐.
const IAP_PROD = {   // 상품 ID: [종류 nc=영구/c=소모(후원), 이름, 설명]  — ID는 플레이 콘솔과 같아야 하고 절대 바꾸지 않는다
  bfm_premium:     ['nc', '프리미엄', '경기 선택 비율 자동 · 강제 광고 없음 · 이름 옆 금색 테두리'],
  bfm_cos_boots:   ['nc', '축구화 색', '축구화 색 8가지 (육성: 내 선수 · 감독: 우리 팀 전체)'],
  bfm_cos_ball:    ['nc', '공 무늬', '새 공 무늬 6가지 (무지개·은하수 등, 모든 경기)'],
  bfm_cos_look:    ['nc', '헤어·얼굴', '육성 모드 내 선수: 새 머리 4가지 · 수염 4가지 · 헤어밴드 4색'],
  bfm_cos_cele:    ['nc', '골 세리머니', '새 골 세리머니 5가지 (육성: 내 선수 · 감독: 우리 팀 득점자, 3D 관전)'],
  bfm_cos_stadium: ['nc', '경기장 꾸미기', '우리 홈 경기: 잔디 무늬 4가지 · 관중석 색 5가지 · 광고판 문구 직접 쓰기'],
  bfm_cos_all:     ['nc', '꾸미기 전부', '꾸미기 5가지를 한 번에 (따로 사는 것보다 저렴)'],
  bfm_tip_s:       ['c', '후원 · 커피 한 잔', '보상 없이 만든 사람을 응원합니다'],
  bfm_tip_m:       ['c', '후원 · 점심 한 끼', '보상 없이 만든 사람을 응원합니다'],
  bfm_tip_l:       ['c', '후원 · 든든한 응원', '보상 없이 만든 사람을 응원합니다'],
};
const IAP_COS = ['bfm_cos_boots', 'bfm_cos_ball', 'bfm_cos_look', 'bfm_cos_cele', 'bfm_cos_stadium'];
// 꾸미기 고를 거리: [값, 이름]. 첫 칸('')은 기본(무료). 값은 저장(localStorage bfm_cos)에 들어가므로 바꾸지 않는다
const COS_OPT = {
  boot: [['', '기본'], ['#E8FF3A', '형광 노랑'], ['#FF3FA4', '핫핑크'], ['#4FC3FF', '하늘'], ['#F5C542', '금색'], ['#C9CED6', '은색'], ['#8A4BFF', '보라'], ['#3FE0B5', '민트'], ['#FF4A2E', '불꽃 빨강']],
  hair: [['', '기본(선수 만들 때 고른 것)'], ['afro', '아프로'], ['spike', '뾰족 머리'], ['long', '어깨 장발'], ['twoblock', '투블럭']],
  beard: [['', '없음'], ['stubble', '짧은 수염'], ['goatee', '염소 수염'], ['full', '덥수룩 수염'], ['mus', '콧수염']],
  band: [['', '없음'], ['#ffffff', '흰색'], ['#111317', '검정'], ['#E0262F', '빨강'], ['#FFD23F', '노랑']],
  cele: [['', '기본(골마다 무작위)'], ['new', '새 세리머니 무작위'], ['heart', '손 하트'], ['robot', '로봇 춤'], ['salute', '경례'], ['bow', '관중에게 인사'], ['spin', '제자리 회전']],
  grass: [['', '기본'], ['h', '가로 줄'], ['c', '체크'], ['d', '대각선'], ['w', '넓은 줄']],
  stand: [['', '기본'], ['team', '우리 팀 색'], ['#8E1B22', '빨강'], ['#1D3F8F', '파랑'], ['#B8901E', '금색'], ['#1F6B3A', '초록']],
};
const COS_PACK = { boot: 'bfm_cos_boots', ball: 'bfm_cos_ball', hair: 'bfm_cos_look', beard: 'bfm_cos_look', band: 'bfm_cos_look', cele: 'bfm_cos_cele', grass: 'bfm_cos_stadium', stand: 'bfm_cos_stadium', board: 'bfm_cos_stadium' };
const COS_NEW_CELE = ['heart', 'robot', 'salute', 'bow', 'spin'];
// 고른 꾸미기 중 '산 것'만 남김(환불되면 자동으로 기본으로 돌아감). owns: 상품 ID → 보유 여부
function cosFilter(sel, owns) {
  const o = {}; sel = sel || {};
  for (const k of Object.keys(COS_PACK)) { if (k === 'ball') continue; const v = sel[k]; if (!v || !owns(COS_PACK[k])) continue;
    if (k === 'board') { const t = String(v).replace(/[\x00-\x1f<>]/g, '').trim(); const t2 = Array.from(t).slice(0, 14).join(''); if (t2) o.board = t2; continue; }
    if (COS_OPT[k].some(x => x[0] === v)) o[k] = v; }
  return o;
}
const IAP_FAKE_PRICE = { bfm_premium: '6,600원', bfm_cos_boots: '1,200원', bfm_cos_ball: '1,200원', bfm_cos_look: '1,200원', bfm_cos_cele: '2,200원', bfm_cos_stadium: '2,200원', bfm_cos_all: '5,500원', bfm_tip_s: '1,200원', bfm_tip_m: '5,500원', bfm_tip_l: '11,000원' };
// 플레이 콘솔 > 수익 창출 설정 > 라이선스의 "공개 키"(base64). 공개용이라 비밀이 아님. 앱을 콘솔에 만든 뒤 넣는다.
// 비어 있으면 서명 확인을 건너뛴다(시험용). 플레이 스토어 출시 전에 반드시 넣는다(다음할일.md에 적어 둠).
const IAP_PUBKEY = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArrvSz4dkfzQ7UWfXfuYCgjfCTCi7JWvGzBbo+0y/qAK/XhWz97aeEGdqstSXD+IMJh08+/yAJirwZCFlNnNQFTxlvZGf0VHhOQMMdKhBCoJ5m1sElD7HZOQR5BuDgKjqw2Jc+eejsQsdFZj1VIivYqur+OyGncDXsFz4p+1sBWOZRiaYGzIV4jRorDggsuWBAPEwVNP+0zf/M1NOowFdRfiKUPG4sDid/UsuNljbg0j1dp6zEDBTfkvZKvMz6Il9hHy7DvmTtrBMrtkieItGJxzrejN3JAZCRJtBLLZH2OhC/VlNKO8Xz7054iqRjg1KlCzW89+3aCeT+lSgozMjpwIDAQAB';   // 플레이 콘솔 > 수익 창출 설정 > 라이선스(공개 키, 12/08)

function makeIAP(env) {
  // env: { load():Promise<obj|null>, save(obj):Promise, native():store|null, fake:bool, now():ms, verify(json,sig):Promise<bool> }
  let E = { v: 1, own: {}, miss: {}, tips: {}, tipSum: 0, nick: '', showNick: false, pend: {}, trial: 3, trialDays: [] };   // trial: 비율 자동 무료 체험 남은 경기 수(사기 전에 직접 써 보게)
  const subs = [];
  let mode = 'none', st = null, prices = {}, ready = false, busy = null;
  const emit = (why) => { for (const f of subs) { try { f(why); } catch (e) {} } };
  const persist = () => env.save(JSON.parse(JSON.stringify(E))).catch(() => {});
  const owns = (id) => !!(E.own[id] || (IAP_COS.includes(id) && E.own.bfm_cos_all));
  const grant = (id, tok) => {
    const k = IAP_PROD[id]; if (!k) return false;
    if (k[0] === 'c') { if (tok && E.tips[tok]) return false; E.tips[tok || ('t' + env.now())] = id; E.tipSum = Object.keys(E.tips).length; }
    else {
      // 이미 가진 영구 상품은 조용히 넘김(구글이 앱 켤 때마다 다시 알려 줘도 '구매 완료'가 반복해서 뜨지 않게)
      if (E.own[id]) { if (E.miss[id] || E.pend[id]) { delete E.miss[id]; delete E.pend[id]; persist(); } return true; }
      E.own[id] = { at: env.now(), tok: tok || '' };
    }
    delete E.miss[id]; delete E.pend[id]; persist(); emit('grant:' + id); return true;
  };
  // 구글이 "이 계정은 이 상품을 갖고 있지 않다"고 알려 줄 때. 한 번의 오답으로 산 물건을 끄지 않도록
  // 서로 다른 날(앱 실행) 두 번 연속 확인됐을 때만 끈다 — 구글 연결 오류로 유료 상품이 꺼지는 일을 막음(환불은 이렇게 반영).
  const reconcile = (ownedNow) => {
    let ch = false;
    for (const id of Object.keys(IAP_PROD)) {
      if (IAP_PROD[id][0] !== 'nc') continue;
      if (ownedNow.has(id)) { if (!E.own[id]) { E.own[id] = { at: env.now(), tok: '' }; ch = true; } if (E.miss[id]) { delete E.miss[id]; ch = true; } continue; }
      if (!E.own[id]) continue;
      const day = Math.floor(env.now() / 864e5), m = E.miss[id];
      if (!m) { E.miss[id] = { n: 1, day }; ch = true; }
      else if (m.day !== day) { if (m.n + 1 >= 2) { delete E.own[id]; delete E.miss[id]; emit('revoke:' + id); } else E.miss[id] = { n: m.n + 1, day }; ch = true; }
    }
    if (ch) { persist(); emit('sync'); }
  };

  async function init() {
    try { const s = await env.load(); if (s && s.v === 1) E = Object.assign(E, s, { pend: {} }); } catch (e) {}
    emit('load');
    st = env.native ? env.native() : null;
    if (st) { mode = 'native'; nativeInit().catch(() => {}); }
    else if (env.fake) { mode = 'fake'; for (const id in IAP_PROD) prices[id] = IAP_FAKE_PRICE[id] + ' (시험)'; ready = true; emit('ready'); }
    return api;
  }

  async function nativeInit() {
    const CP = window.CdvPurchase, PT = CP.ProductType;
    st.register(Object.keys(IAP_PROD).map(id => ({ id, type: IAP_PROD[id][0] === 'c' ? PT.CONSUMABLE : PT.NON_CONSUMABLE, platform: CP.Platform.GOOGLE_PLAY })));
    // 구매 실패는 order() 결과로 받는다. 여기서는 사고 있는 그 상품의 취소만 처리(상품 정보 갱신 실패 같은 다른 오류로 구매 기다림을 끝내지 않음)
    st.error((e) => { if (busy && e && (!e.productId || e.productId === busy.id) && iapIsCancel(e)) { const b = busy; busy = null; b.res({ ok: false, why: 'cancel' }); } emit('error'); });
    const onPending = (t) => {
      let ch = false; for (const p of (t.products || [])) if (!E.pend[p.id] && !owns(p.id)) { E.pend[p.id] = 1; ch = true; }
      if (ch) emit('pending');
      if (busy && (t.products || []).some(p => p.id === busy.id)) { const b = busy; busy = null; b.res({ ok: false, why: 'pending' }); }
    };
    st.when()
      .productUpdated((p) => { const pr = p && p.pricing; if (pr && pr.price) prices[p.id] = pr.price; emit('price'); })
      .initiated((t) => { if (t && t.isPending) onPending(t); })   // 구글의 '결제 대기'(편의점·통신사 결제 등)는 이쪽으로 옴
      .pending((t) => onPending(t))
      .approved(async (t) => {
        const np = t.nativePurchase || {}, ok = await env.verify(np.receipt, np.signature);
        if (!ok) { emit('badsig'); if (busy) { const b = busy; busy = null; b.res({ ok: false, why: 'verify' }); } return; }   // 확인 안 되면 주지도, 완료 처리하지도 않음(구글이 3일 뒤 자동 환불)
        let got = false; for (const p of (t.products || [])) got = grant(p.id, t.purchaseId) || got || owns(p.id);
        try { await t.finish(); } catch (e) {}   // 영구 상품은 "확인 완료", 후원은 "소비" — 3일 안에 안 하면 구글이 환불함
        if (busy && t.products && t.products.some(p => p.id === busy.id)) { const b = busy; busy = null; b.res({ ok: true }); }
      })
      .receiptsReady(() => {
        const own = new Set(); for (const id in IAP_PROD) { try { if (IAP_PROD[id][0] === 'nc' && st.owned(id)) own.add(id); } catch (e) {} }
        reconcile(own); ready = true; emit('ready');
      });
    const errs = await st.initialize([CP.Platform.GOOGLE_PLAY]);
    if (errs && errs.length) emit('initerr');
  }

  async function buy(id) {
    if (!IAP_PROD[id]) return { ok: false, why: 'unknown' };
    if (IAP_PROD[id][0] === 'nc' && owns(id)) return { ok: true, already: true };
    if (mode === 'fake') { grant(id, 'fake' + env.now()); return { ok: true }; }
    if (mode !== 'native') return { ok: false, why: 'web' };
    const p = st.get(id, window.CdvPurchase.Platform.GOOGLE_PLAY), o = p && p.getOffer();
    if (!o) return { ok: false, why: 'noprod' };
    if (busy) return { ok: false, why: 'busy' };   // 앞의 결제를 기다리는 중이면 새로 열지 않음(앞 결과가 사라지지 않게)
    return new Promise((res) => { busy = { id, res }; o.order().then((err) => { if (err && busy && busy.id === id) { const b = busy; busy = null; b.res({ ok: false, why: iapIsCancel(err) ? 'cancel' : 'error', msg: err.message }); } }, () => { if (busy && busy.id === id) { busy = null; res({ ok: false, why: 'error' }); } }); setTimeout(() => { if (busy && busy.id === id) { busy = null; res({ ok: false, why: 'timeout' }); } }, 180000); });
  }
  async function restore() {
    if (mode === 'fake') { emit('sync'); return { ok: true, n: Object.keys(E.own).length }; }
    if (mode !== 'native') return { ok: false, why: 'web' };
    const before = Object.keys(E.own).length;
    try { const err = await st.restorePurchases(); if (err) return { ok: false, why: 'error' }; } catch (e) { return { ok: false, why: 'error' }; }   // 실패는 예외가 아니라 오류 값으로 옴(인터넷 없을 때 '복원 완료'로 잘못 나오지 않게)
    const own = new Set(); for (const id in IAP_PROD) { try { if (IAP_PROD[id][0] === 'nc' && st.owned(id)) own.add(id); } catch (e) {} }
    for (const id of own) if (!E.own[id]) grant(id, '');
    return { ok: true, n: Object.keys(E.own).length, added: Object.keys(E.own).length - before };
  }
  const api = {
    init, buy, restore, reconcile, owns, grant,
    premium: () => owns('bfm_premium'),
    trialLeft: () => Math.max(0, E.trial | 0),
    // 비율 자동을 쓰려는 경기 날(day)마다 한 번. 같은 날 여러 번 불려도 1경기로 셈. 프리미엄이면 체험을 쓰지 않음
    planGate: (day) => { if (owns('bfm_premium')) return true; if ((E.trialDays || []).includes(day)) return true; if ((E.trial | 0) <= 0) return false; E.trial = (E.trial | 0) - 1; E.trialDays = (E.trialDays || []).concat([day]).slice(-10); persist(); emit('trial'); return true; },
    mode: () => mode, ready: () => ready,
    price: (id) => prices[id] || '',
    pending: (id) => !!E.pend[id],
    tipCount: () => E.tipSum || 0,
    nick: () => E.nick || '', showNick: () => !!E.showNick,
    setNick: (n, show) => { E.nick = String(n || '').slice(0, 12); E.showNick = !!show; persist(); emit('nick'); },
    on: (f) => { subs.push(f); },
    _state: () => E,
    fakeReset: () => { if (mode !== 'fake') return; E.own = {}; E.miss = {}; E.tips = {}; E.tipSum = 0; E.trial = 3; E.trialDays = []; persist(); emit('sync'); },
  };
  return api;
}

// 사용자가 결제 창을 닫은 것인지: 플러그인 공통 코드(6777006) 또는 안드로이드 쪽 "USER_CANCELED"(코드 '1')
function iapIsCancel(e) {
  const C = (typeof window !== 'undefined' && window.CdvPurchase && window.CdvPurchase.ErrorCode) || {};
  return !!e && (e.code === C.PAYMENT_CANCELLED || e.code === 6777006 || String(e.code) === '1' || /USER_CANCEL|cancel/i.test(String(e.message || '')));
}

// 구글 서명 확인:구매 정보(JSON 글자)에 구글 비밀키로 만든 서명이 맞는지 공개 키로 확인(SHA1withRSA)
async function iapVerify(json, sig) {
  if (!IAP_PUBKEY) return true;   // 키를 넣기 전(시험 단계)
  try {
    if (!json || !sig) return false;
    const b = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const k = await crypto.subtle.importKey('spki', b(IAP_PUBKEY), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-1' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, b(sig), new TextEncoder().encode(json));
  } catch (e) { return false; }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { makeIAP, IAP_PROD, IAP_COS, iapVerify, iapIsCancel, COS_OPT, COS_PACK, cosFilter, COS_NEW_CELE };
