// 다국어(12/09 대표님 결정, 다국어계획.md) — 화면에 그려진 한국어 글을 사용자 언어로 바꿔 보여 준다.
// 방식: 게임 코드는 그대로 한국어로 화면을 만들고, 이 파일이 화면(글 조각·속성·캔버스 글씨)을 지켜보다가 사전으로 바꾼다.
//  - 게임 계산·저장 데이터는 손대지 않는다(세이브·밸런스 영향 없음). 한국어면 아예 꺼짐.
//  - 사전 키 = 화면 글 조각(자리표시 {0},{1}…). 키 목록은 _작업/도구/i18n-extract.js 가 코드에서 뽑는다.
//  - 사전에 없으면: 영어 사전 → 낱말 단위 → 한글 이름은 로마자 → 그래도 없으면 원문 그대로(멈추지 않음)
const I18N = (typeof I18N_DICT !== 'undefined') ? I18N_DICT : {};
const LANGS = [['ko', '한국어'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'], ['fr', 'Français'], ['it', 'Italiano'], ['tr', 'Türkçe']];
const L10N = (function () {
  const HAN = /[가-힣]/;
  function pickLang() {
    let o = null; try { o = localStorage.getItem('bfm_lang'); } catch (e) {}
    if (o && LANGS.some(l => l[0] === o)) return o;
    let ls = []; try { ls = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language]; } catch (e) {}
    for (const l of ls) { const c = String(l || '').toLowerCase().slice(0, 2); if (LANGS.some(x => x[0] === c)) return c; }
    return 'en';   // 목록에 없는 나라는 영어
  }
  const lang = pickLang(), on = lang !== 'ko';
  const D = Object.assign({}, I18N.en || {}, I18N[lang] || {});   // 그 언어에 없으면 영어
  // '{0}번 ·' 처럼 구분점이 붙은 키는 구분점 뗀 모양도 같이 등록(화면에서 ' · ' 로 나눠 찾을 때 쓰임)
  for (const k of Object.keys(D)) { const k2 = k.replace(/^·\s*|\s*·$/g, ''); if (k2 !== k && k2 && !(k2 in D) && typeof D[k] === 'string') D[k2] = D[k].replace(/^\s*·\s*|\s*·\s*$/g, ''); }
  // 12/09 '🏅 업적 달성 — {0}' 처럼 앞에 기호가 붙은 키는 기호 뗀 모양도 등록(화면에서 '⭐ ' 같은 기호가 하나 더 붙어 앞 기호를 통째로 떼고 찾을 때)
  const LSYM = /^[^\p{L}\p{N}\[(‘'"{<]+/u;
  for (const k of Object.keys(D)) { const m = LSYM.exec(k); if (!m || typeof D[k] !== 'string') continue; const k2 = k.slice(m[0].length); if (k2 && /[가-힣]/.test(k2) && !(k2 in D)) D[k2] = D[k].replace(LSYM, ''); }
  // 12/09 외국 선수를 성만 표시할 때('실바') → 사전의 두 낱말 이름('야고 실바' → 'Yago Silva')에서 끝 낱말을 짝지어 둠
  const LAST = new Map();
  for (const k in D) { const v = D[k]; if (typeof v !== 'string' || !/^[가-힣]+ [가-힣]+$/.test(k) || !/^[A-Za-zÀ-ÿ'.-]+ [A-Za-zÀ-ÿ'.-]+$/.test(v)) continue; const lk = k.split(' ')[1], lv = v.split(' ')[1]; if (lk.length >= 2 && !(lk in D) && !LAST.has(lk)) LAST.set(lk, lv); }
  const exact = new Map(), pats = [];
  for (const k in D) {
    const v = D[k]; if (v == null || v === '') continue;
    if (!/\{\d+\}/.test(k)) { exact.set(k, v); continue; }
    const parts = k.split(/(\{\d+\})/), idx = []; let re = '^', anchor = '';
    parts.forEach((p, pi) => { const m = /^\{(\d+)\}$/.exec(p); if (m) { idx.push(+m[1]); re += (pi === parts.length - 2 && !parts[pi + 1]) ? '(.*?)' : '(.+?)'; } /* 끝 자리표시는 빈 값일 수 있음('… 출전 정지' 뒤 대표팀 표시) */ else { re += p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); if (p.length > anchor.length) anchor = p; } });
    const runs = (k.match(/\{\d+\}(?: \{\d+\})+/g) || []).filter(r => v.indexOf(r) >= 0);   // 12/09 '{0} {1} {2}' 처럼 띄어쓰기로만 나뉜 빈칸들은 어디서 끊길지 모름('5일 뒤' → '5일'+'뒤') → 번역에서도 같은 순서로 붙어 있으면 한 덩어리로 번역
    pats.push({ re: new RegExp(re + '$'), idx, v, runs, anchor: anchor.trim(), len: k.length });
  }
  pats.sort((a, b) => b.anchor.length - a.anchor.length || b.len - a.len);   // 긴 고정 글을 가진 것부터(더 구체적인 것 먼저)

  // ── 한글 이름 로마자(국어의 로마자 표기법 단순판) ──
  const CHO = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const JUNG = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  const JONG = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const SUR = { '김': 'Kim', '이': 'Lee', '박': 'Park', '최': 'Choi', '정': 'Jung', '강': 'Kang', '조': 'Cho', '윤': 'Yoon', '장': 'Jang', '임': 'Lim', '한': 'Han', '오': 'Oh', '서': 'Seo', '신': 'Shin', '권': 'Kwon', '황': 'Hwang', '안': 'Ahn', '송': 'Song', '류': 'Ryu', '전': 'Jeon', '홍': 'Hong', '고': 'Ko', '문': 'Moon', '양': 'Yang', '손': 'Son', '배': 'Bae', '백': 'Baek', '허': 'Heo', '유': 'Yoo', '남': 'Nam', '심': 'Sim', '노': 'Noh', '하': 'Ha', '곽': 'Kwak', '성': 'Sung', '차': 'Cha', '주': 'Joo', '우': 'Woo', '구': 'Koo', '민': 'Min', '진': 'Jin', '지': 'Ji', '엄': 'Eom', '채': 'Chae', '원': 'Won', '천': 'Cheon', '방': 'Bang', '공': 'Kong', '현': 'Hyun', '함': 'Ham', '변': 'Byun', '염': 'Yeom', '여': 'Yeo', '추': 'Choo', '도': 'Do', '소': 'So', '석': 'Seok', '선': 'Sun', '설': 'Seol', '마': 'Ma', '길': 'Gil', '연': 'Yeon', '위': 'Wi', '표': 'Pyo', '명': 'Myung', '기': 'Ki', '반': 'Ban', '왕': 'Wang', '금': 'Geum', '옥': 'Ok', '육': 'Yuk', '인': 'In', '맹': 'Maeng', '제': 'Je', '모': 'Mo', '탁': 'Tak', '국': 'Kook', '어': 'Eo', '은': 'Eun', '편': 'Pyeon', '용': 'Yong' };
  function rom(word) {
    let s = ''; for (const ch of word) { const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) { s += ch; continue; } const cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28), jong = c % 28; s += CHO[cho] + JUNG[jung] + JONG[jong]; }
    return s;
  }
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  function romName(w) {   // 김민준 → Kim Min-jun / 외래어 이름(엘링) → Elling
    if (LAST.has(w)) return LAST.get(w);
    if (w.length >= 2 && w.length <= 4 && SUR[w[0]]) { const g = [...w.slice(1)].map(rom); return SUR[w[0]] + ' ' + cap(g.join('-')); }
    return cap(rom(w));
  }

  // ── 돈: "1.5억 원" "3,000만 원" → ₩150M / ₩30M ──
  function money(s) {
    return s.replace(/(-?[\d,]+(?:\.\d+)?)\s*(억|만)\s*원|(-?[\d,]+(?:\.\d+)?)(억)(?![가-힣])/g, (m, n1, u1, n2, u2) => {
      const n = n1 != null ? n1 : n2, u = u1 || u2;
      const v = parseFloat(n.replace(/,/g, '')) * (u === '억' ? 1e8 : 1e4), a = Math.abs(v), sg = v < 0 ? '-' : '';
      return sg + '₩' + (a >= 1e9 ? +(a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? +(a / 1e6).toFixed(1) + 'M' : a >= 1e3 ? +(a / 1e3).toFixed(0) + 'K' : a);
    }).replace(/(-?[\d,]+)\s*만$/, (m, n) => money(n + '만 원'))   // 글 끝의 'N만'(단위 칸이 따로인 돈 표시)
      .replace(/(-?)([\d,]+)\s*원(?![가-힣])/g, (m, sg, n) => sg + '₩' + n);   // 그냥 'N 원'(상점 가격 등)
  }
  const PART = /^(.+?)(이|가|을|를|은|는|과|와|의|에게|에서|으로|로)$/;   // 이름 뒤 조사
  const cache = new Map();
  function core(s) {
    if (exact.has(s)) return exact.get(s);
    for (const p of pats) {
      if (p.anchor && s.indexOf(p.anchor) < 0) continue;
      const m = p.re.exec(s); if (!m) continue;
      if (m.slice(1).some(a => /[·→]/.test(a))) continue;   // 자리표시 값에 ' · '(구분점)가 들면 여러 조각을 한꺼번에 삼킨 것 → 이 키 아님
      const args = []; p.idx.forEach((ix, j) => { args[ix] = m[j + 1]; });
      let v = p.v; const done = {};
      for (const r of p.runs) { const ids = r.match(/\d+/g); v = v.replace(r, () => { ids.forEach(i => done[i] = 1); return piece(ids.map(i => args[+i]).join(' ')); }); }
      return v.replace(/\{(\d+)\}/g, (q, d) => args[+d] != null && !done[d] ? piece(args[+d]) : q);
    }
    return null;
  }
  function piece(a) {   // 자리표시에 들어간 값(이름·팀·숫자…). 앞뒤 공백은 그대로 살림('아웃프런트 ' 같은 앞붙이)
    if (!HAN.test(a)) return a;
    const l = /^\s*/.exec(a)[0], r = /\s*$/.exec(a)[0]; if (l || r) return l + piece(a.trim()) + r;
    const t = core(a); if (t != null) return t;
    const pm = PART.exec(a); if (pm) { const t2 = core(pm[1]); if (t2 != null) return t2; }
    return words(a);
  }
  // 숫자를 자리표시로 바꿔 찾기: "종료 2-0" → "종료 {0}-{1}", "65분 투입 예정" → "{0}분 투입 예정"
  function numTpl(s) {
    const nums = []; const t = s.replace(/\d+(?:[.,]\d+)*/g, m => '{' + (nums.push(m) - 1) + '}'); if (!nums.length) return null;
    const v = D[t]; return (typeof v === 'string' && v) ? v.replace(/\{(\d+)\}/g, (q, d) => nums[+d] != null ? nums[+d] : q) : null;
  }
  // 앞뒤 기호(이모지·✓·→ 등)를 떼고 찾기: "👀 [이적설] …" → "[이적설] …"
  const SYM_L = /^([^\p{L}\p{N}\[(‘'"]+)/u, SYM_R = /([^\p{L}\p{N}\])'"’!?.…%]+)$/u;
  function core2(s) {
    let t = core(s); if (t != null) return t; t = numTpl(s); if (t != null) return t;
    const l = (SYM_L.exec(s) || [''])[0], rest = s.slice(l.length), rr = (SYM_R.exec(rest) || [''])[0], mid = rest.slice(0, rest.length - rr.length);
    if ((l || rr) && mid && HAN.test(mid)) { t = core(mid); if (t == null) t = numTpl(mid); if (t != null) return l + t + rr; }
    return null;
  }
  function words(s) {   // 낱말 단위: 사전 → 조사 뗀 사전 → 이름 로마자
    // 숫자와 붙은 조각은 숫자까지 한 덩어리로 먼저 찾음("2019년 은퇴" → "{0}년 은퇴", "종합 85" → "종합 {0}"). 'K리그2' 처럼 영문·숫자가 붙은 낱말도 한 덩어리
    return s.replace(/(-?\d[\d,.]*\s?)?([A-Za-z]*[가-힣]+\d*(?:\s[가-힣]+)*)(\s?-?\d[\d,.]*)?/g, (all, pre, run, post) => {
      pre = pre || ''; post = post || '';
      if (pre || post) { let t = core(all); if (t != null) return t; if (pre) { t = core(pre + run); if (t != null) return t + post; } if (post) { t = core(run + post); if (t != null) return pre + t; } }
      return pre + wordRun(run) + post;
    });
  }
  function wordRun(run) {
    const t = core(run); if (t != null) return t;
    const ws = run.split(' ');
    if (ws.length > 3 || ws.some(w => w.length > 5)) return run;   // 사전에 없는 긴 문장은 로마자로 읽어 봐야 뜻이 없음 → 원문 그대로(검사 도구 MISS 로 잡아 사전에 넣음)
    return run.split(' ').map(w => { const t1 = core(w); if (t1 != null) return t1; const pm = PART.exec(w); if (pm) { const t2 = core(pm[1]); if (t2 != null) return t2; if (pm[1].length >= 2) return romName(pm[1]); } return romName(w); }).join(' ');
  }
  function tr(s) {
    if (!on || s == null) return s; s = String(s); if (!HAN.test(s)) return s;
    if (cache.has(s)) return cache.get(s);
    const lead = /^\s*/.exec(s)[0], tail = /\s*$/.exec(s)[0], body = s.trim().replace(/\s+/g, ' ');
    let out = core2(body);
    if (out == null) { const b2 = money(body); out = b2 !== body ? (core(b2) != null ? core(b2) : HAN.test(b2) ? words(b2) : b2) : null; }   // 돈이 섞인 글: 먼저 ₩로 바꾼 뒤 다시 찾기
    if (out == null && body.indexOf(' · ') > 0) out = body.split(' · ').map(seg => { const c = core2(seg); return c != null ? c : HAN.test(seg) ? words(seg) : seg; }).join(' · ');   // 'a · b · c' 로 이은 글은 조각마다
    if (out == null) { const lines = body.split('\n'); out = lines.length > 1 ? lines.map(l => core2(l) || words(l)).join('\n') : words(body); if (MISS.size < 3000) MISS.add(body); }
    out = lead + money(out) + tail;
    if (cache.size > 20000) cache.clear(); cache.set(s, out); return out;
  }
  const MISS = new Set();   // 사전에 없던 글(검사 도구가 모음)

  // ── 화면 지켜보기 ──
  const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
  const done = new WeakMap();   // 글 조각 → 우리가 넣은 번역(다시 바꾸지 않게)
  function txt(n) {
    const v = n.nodeValue; if (!v || !HAN.test(v)) return; if (done.get(n) === v) return;
    const p = n.parentNode; if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA')) return;
    if (p && p.closest && p.closest('[data-noi18n]')) return;   // 언어 이름(한국어·English…)은 그 나라 말 그대로
    const t = tr(v); done.set(n, t); if (t !== v) n.nodeValue = t;
  }
  function el(e) {
    if (e.nodeType !== 1) return;
    for (const a of ATTR) { const v = e.getAttribute && e.getAttribute(a); if (v && HAN.test(v)) e.setAttribute(a, tr(v)); }
    if (e.nodeName === 'INPUT' && /^(button|submit)$/i.test(e.type) && HAN.test(e.value)) e.value = tr(e.value);
  }
  function walk(root) {
    if (root.nodeType === 3) { txt(root); return; }
    if (root.nodeType !== 1) return; el(root);
    const w = document.createTreeWalker(root, 5); let n; while ((n = w.nextNode())) n.nodeType === 3 ? txt(n) : el(n);
  }
  function start() {
    if (!on) return;
    try { document.documentElement.lang = lang; document.documentElement.classList.add('l10n'); } catch (e) {}   // 'l10n' 표시: 외국어일 때만 쓰는 화면 규칙(style.css 맨 끝)
    walk(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') txt(m.target); else if (m.type === 'attributes') el(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    // 캔버스 글씨(경기 화면 이름표·전광판 등)
    try { const P = CanvasRenderingContext2D.prototype; ['fillText', 'strokeText', 'measureText'].forEach(f => { const o = P[f]; P[f] = function (t, ...r) { return o.call(this, typeof t === 'string' ? tr(t) : t, ...r); }; }); } catch (e) {}
  }
  function setLang(c) { try { if (c) localStorage.setItem('bfm_lang', c); else localStorage.removeItem('bfm_lang'); } catch (e) {} location.reload(); }
  return { lang, on, tr, start, setLang, MISS, romName, money, LANGS };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = { L10N };
