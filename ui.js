// ===== UI =====
// 화면 호출 묶음(단계 A-0): 경기 로직은 이것만 불러 화면을 바꾼다. 화면 없는 측정 도구(node)는 이 함수들을 빈 함수로 바꿔 쓴다.
const PX = { ui: {
  render: () => renderMatch(), move: () => movePitch(), sfx: (k) => sfx(k), toast: (t, ms) => toast(t, ms),
  banner: (html, cls, ms) => { const el = $('#fx'); if (!el) return false; el.innerHTML = `<div class="fxb ${cls}">${html}</div>`; clearTimeout(PX.fxT); PX.fxT = setTimeout(() => { const e = $('#fx'); if (e) e.innerHTML = ''; }, ms); return true; } } };
const Core = API2;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const SKIN_C = { fair:'F6D2B4', tan:'E0A67A', olive:'C58C5E', brown:'8F5B3A', deep:'5E3A26' };
const HAIR_C = { black:'1E1A1D', dark:'3A2A22', brown:'6B4429', blond:'D9B45A', red:'A9432A', gray:'B0B5BA', navy:'27325A' };
const STYLE_N = { short:'짧은 머리', sidepart:'가르마', buzz:'삭발풍', curly:'곱슬', mohawk:'모히칸', long:'긴 머리', bun:'올림머리' };
const POS_ORDER = ['GK','CB','FB','DM','CM','AM','W','ST'];
const AT_KO = { FIN:'마무리',PAS:'패스',CRS:'크로스',DRI:'드리블',TEC:'테크닉',HEA:'헤딩',TAK:'태클',MAR:'마크',VIS:'시야',OTB:'오프더볼',POS:'위치선정',DEC:'판단력',COM:'침착성',WOR:'활동량',AGG:'적극성',PAC:'스피드',STA:'스태미나',STR:'몸싸움',AGI:'민첩성',JUM:'점프',REF:'반사신경',HAN:'캐칭',KIC:'킥',AER:'공중볼' };
const spriteCache = {};
const footOf = (p) => (p && p.foot) || (((((p && p.id) | 0) * 2654435761) >>> 0) % 100 < 23 ? 'L' : 'R');
function sprite(look, kit, num) {
  try { if (typeof V3D !== 'undefined' && V3D.portrait) { const u = V3D.portrait(look, kit); if (u) return u; } } catch (e) {}   // 선수 그림: 3D 블록 캐릭터(경기 화면과 같은 모습). 3D를 못 쓰면 아래 픽셀 그림
  const key = JSON.stringify([look, kit]); if (spriteCache[key]) return spriteCache[key];
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 34; const g = cv.getContext('2d');
  let seed = 7; const rn = () => { seed = (seed*1664525 + 1013904223) % 4294967296; return seed/4294967296; };
  const rgb = (h) => [0,2,4].map(i => parseInt(h.substr(i,2),16)); const sh = (h,f) => 'rgb(' + rgb(h).map(v => Math.max(0,Math.min(255,Math.round(v*f)))).join(',') + ')';
  const S = SKIN_C[look.skin], Hc = HAIR_C[look.hair], main = (kit && kit[0] || '#1E8F4E').slice(1), sec = (kit && kit[1] || '#F3F3F3').slice(1);
  const rect = (x0,y0,x1,y1,c) => { g.fillStyle = c; g.fillRect(x0,y0,x1-x0+1,y1-y0+1); };
  const noisy = (x0,y0,x1,y1,h,amt=0.06) => { for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) { g.fillStyle = sh(h,1+(rn()*2-1)*amt); g.fillRect(x,y,1,1); } };
  for (const x0 of [4,8]) { noisy(x0,22,x0+3,33,S); noisy(x0,28,x0+3,31,sec); noisy(x0,32,x0+3,33,'2B2E38'); }
  noisy(4,10,11,21,main); rect(4,19,11,21,sec); rect(6,10,9,10,S);
  for (const x0 of [0,12]) { noisy(x0,10,x0+3,15,main); noisy(x0,16,x0+3,21,S); }
  noisy(4,2,11,9,S,0.035);
  const st = look.style; noisy(4,1,11,3,Hc,0.08); rect(4,4,4,5,Hc); rect(11,4,11,5,Hc);
  if (st==='sidepart') rect(4,4,7,4,Hc);
  if (st==='curly') { noisy(3,1,12,3,Hc,0.1); rect(3,4,3,6,Hc); rect(12,4,12,6,Hc); }
  if (st==='mohawk'||st==='bun') rect(7,0,8,1,Hc);
  if (st==='long') { rect(3,2,3,13,Hc); rect(12,2,12,13,sh(Hc,0.85)); rect(4,4,4,9,Hc); rect(11,4,11,9,sh(Hc,0.85)); }
  if (st==='buzz') { rect(4,1,11,1,sh(S,0.7)); rect(4,2,11,2,sh(Hc,0.9)); rect(4,3,11,3,sh(S,0.9)); }
  rect(5,6,6,6,'#FFFFFF'); rect(6,6,6,6,'#2A2A44'); rect(9,6,10,6,'#FFFFFF'); rect(9,6,9,6,'#2A2A44'); rect(7,8,8,8,'#8A3B3B');
  const id = g.getImageData(0,0,16,34), d = id.data;
  for (const [x0,y0,x1,y1] of [[4,2,11,9],[4,10,11,21],[0,10,3,21],[12,10,15,21],[4,22,7,33],[8,22,11,33]]) for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) { const i=(y*16+x)*4; if (!d[i+3]) continue; let f=1; if (x===x1) f*=0.82; if (y===y1) f*=0.85; if (x===x0||y===y0) f*=1.06; d[i]=Math.min(255,d[i]*f); d[i+1]=Math.min(255,d[i+1]*f); d[i+2]=Math.min(255,d[i+2]*f); }
  g.putImageData(id,0,0);
  return spriteCache[key] = cv.toDataURL();
}
const LK_S = ['fair','tan','olive','brown','deep'], LK_H = ['black','dark','brown','blond','red','gray','navy'], LK_ST = ['short','sidepart','buzz','curly','long','mohawk'];
// 국적별 외모: 동아시아(한·일·중 등)는 황색계 피부·검은 머리, 아프리카·카리브는 어두운 피부, 유럽은 밝은 피부 위주(이민 2세대 일부 포함).
// p.mix === 'W'(백인 혼혈) / 'B'(흑인 혼혈)이면 국적과 상관없이 해당 외모로 표시(예: 독일계 한국 선수).
const LOOK_R = {
  EA: { sk: ['tan', 'fair', 'tan', 'fair', 'tan', 'fair', 'tan'], hr: ['black', 'black', 'dark', 'black', 'black', 'dark'], st: ['short', 'sidepart', 'buzz', 'short', 'sidepart', 'mohawk'] },
  CA: { sk: ['tan', 'fair', 'tan', 'olive', 'fair'], hr: ['black', 'black', 'dark', 'brown'], st: ['short', 'sidepart', 'buzz', 'curly'] },
  ME: { sk: ['olive', 'tan', 'olive', 'tan', 'fair', 'brown'], hr: ['black', 'dark', 'black', 'dark', 'brown'], st: ['short', 'sidepart', 'buzz', 'curly', 'short'] },
  AF: { sk: ['deep', 'brown', 'deep', 'brown', 'deep', 'brown', 'deep'], hr: ['black', 'black', 'dark', 'black', 'black'], st: ['buzz', 'short', 'curly', 'mohawk', 'buzz', 'short'] },
  LA: { sk: ['tan', 'olive', 'fair', 'tan', 'olive', 'brown', 'fair'], hr: ['black', 'dark', 'brown', 'black', 'dark', 'blond'], st: ['short', 'sidepart', 'curly', 'long', 'buzz', 'short'] },
  BR: { sk: ['fair', 'tan', 'olive', 'brown', 'deep', 'tan', 'brown', 'olive'], hr: ['black', 'dark', 'brown', 'black', 'blond', 'dark'], st: ['short', 'curly', 'buzz', 'sidepart', 'mohawk', 'curly'] },
  EU: { sk: ['fair', 'fair', 'tan', 'fair', 'olive', 'fair', 'fair', 'tan'], hr: ['brown', 'blond', 'dark', 'black', 'brown', 'red', 'blond', 'dark'], st: ['short', 'sidepart', 'buzz', 'curly', 'long', 'sidepart', 'short'] },
  EM: { sk: ['fair', 'fair', 'tan', 'brown', 'fair', 'deep', 'olive', 'fair'], hr: ['brown', 'blond', 'dark', 'black', 'brown', 'black', 'dark', 'red'], st: ['short', 'sidepart', 'buzz', 'curly', 'mohawk', 'short', 'sidepart'] },
  WE: { sk: ['fair', 'tan', 'fair', 'brown', 'olive', 'fair', 'deep', 'tan'], hr: ['brown', 'blond', 'dark', 'black', 'red', 'black', 'dark', 'brown'], st: ['short', 'sidepart', 'buzz', 'curly', 'long', 'short', 'mohawk'] }
};
const LOOK_REG = {};
[['EA', 'KOR JPN CHN PRK TWN HKG VNM THA SGP IDN MYS PHI'], ['CA', 'UZB KAZ KGZ TJK'], ['ME', 'SAU IRN IRQ QAT JOR TUR UAE KUW OMN BHR SYR LBN MAR ALG TUN EGY LBY'], ['AF', 'SEN GHA CIV COD CPV RSA NGA CMR HAI CUW MLI GUI GAB GNB ANG ZAM ZIM KEN UGA TAN'], ['LA', 'ARG URU PAR COL ECU MEX CHI PER VEN BOL CRC PAN HON SLV'], ['BR', 'BRA'], ['EU', 'CRO SRB BIH CZE POL SVK SVN HUN ROU BUL ALB MNE GEO UKR RUS NOR SWE DEN FIN ISL SCO IRL WAL NIR AUT NZL AUS CAN GRE MKD KOS'], ['EM', 'ENG USA FRA BEL NED SUI'], ['WE', 'GER ESP POR ITA']].forEach(([r, cs]) => cs.split(' ').forEach(c => LOOK_REG[c] = r));
function lookOf(p) {
  if (p.me && p.look) { const c = cosLookNow(); return c ? Object.assign({}, p.look, { cos: c }) : p.look; }   // 꾸미기(머리·수염·밴드·축구화)는 산 것만
  const id = p.id, hs = (id * 2654435761 >>> 0);
  if (p.mix === 'W') return { skin: 'fair', hair: ['brown', 'blond', 'dark'][id % 3], style: ['sidepart', 'short', 'sidepart'][id % 3] };
  if (p.mix === 'B') return { skin: ['brown', 'deep'][id % 2], hair: 'black', style: ['curly', 'buzz', 'short'][id % 3] };
  const R = LOOK_R[LOOK_REG[p.nat]] ;
  if (!R) return { skin: LK_S[id % 5], hair: LK_H[id % 7], style: LK_ST[id % 6] };
  const pk = (a, k) => a[(hs >>> k) % a.length];
  if (LOOK_REG[p.nat] === 'EA' && (hs >>> 9) % 25 === 0) return { skin: 'fair', hair: ['brown', 'blond', 'dark'][id % 3], style: 'sidepart' };   // 소수는 혼혈 외모
  return { skin: pk(R.sk, 3), hair: pk(R.hr, 7), style: pk(R.st, 11) };
}
function sprH(p, club, w, cls) { const c = club || (p.club !== null && p.club !== undefined ? Core.clubOf(p.club) : null); return `<span class="spr ${cls||''}" style="width:${w}px;height:${Math.round(w*34/16)}px;background-image:url(${sprite(lookOf(p), c ? (p.sub === 'GK' ? gkKitFor(c) : [c.col, c.col2]) : null)})"></span>`; }
function regionOf(c) { const G = G0(); if (c.region) return c.region; if (c.parent !== undefined && c.parent !== null && G.clubs[c.parent]) return regionOf(G.clubs[c.parent]); return String(c.name).replace(/ U18$/, '').split(' ')[0]; }
const mySprite = (w) => { const m = Core.me(); const c = Core.clubOf(m.club); return `<span class="spr" style="width:${w}px;height:${w*34/16}px;background-image:url(${sprite(lookOf(m),m.sub==='GK'?gkKitFor(c):[c.col,c.col2])})"></span>`; };
// 12/09 외국어 화면에선 기본 이름 '양메시'(한국어 말장난·실존 선수 연상) 대신 영문 이름, 이름 칸도 라틴 글자 길이에 맞게 16자
const L10N_ON = typeof L10N !== 'undefined' && L10N.on, DEF_NM = L10N_ON ? 'Alex Kim' : '양메시', NM_MAX = L10N_ON ? 16 : 8;
const S = { step:'boot', tab:'home', lc:null, ld:null, lt:'table', cv:null, modal:null, nf:'all', sel:['KOR','ENG','ESP','ITA','GER'], cr:{ h:178, prefs:[], trait:'grinder', name:DEF_NM, skin:'tan', hair:'brown', style:'sidepart', pos:'ST', nat:'KOR', stage:'youth', cc:'KOR', club:null }, resetArm:false, busy:false, mt:'prof', ct:'offer' };
const G0 = () => Core.G;
const f1 = (x) => (Math.round(x*10)/10).toFixed(1);
const CO = Core.COUNTRIES;
// 12/08 폰 지역으로 시작 리그 추천 — 시간대(우선)와 언어 지역을 보고 우리 게임에 있는 나라면 그 나라 리그·국적·월드컵 팀을 기본으로. 못 찾으면 예전처럼 한국.
const HOME_TZ = { 'Asia/Seoul':'KOR', 'Asia/Tokyo':'JPN', 'Asia/Shanghai':'CHN', 'Asia/Chongqing':'CHN', 'Asia/Harbin':'CHN', 'Asia/Urumqi':'CHN', 'Asia/Riyadh':'SAU', 'Asia/Qatar':'QAT', 'Asia/Ho_Chi_Minh':'VNM', 'Asia/Saigon':'VNM', 'Asia/Tehran':'IRN',
  'Europe/London':'ENG', 'Europe/Madrid':'ESP', 'Atlantic/Canary':'ESP', 'Europe/Rome':'ITA', 'Europe/Berlin':'GER', 'Europe/Paris':'FRA', 'Europe/Amsterdam':'NED', 'Europe/Lisbon':'POR', 'Europe/Copenhagen':'DEN', 'Europe/Brussels':'BEL', 'Europe/Istanbul':'TUR', 'Europe/Vienna':'AUT', 'Europe/Zurich':'SUI',
  'America/Bogota':'COL', 'America/Montevideo':'URU', 'America/Mexico_City':'MEX', 'America/Monterrey':'MEX', 'America/Tijuana':'MEX', 'America/Cancun':'MEX', 'Africa/Cairo':'EGY', 'Africa/Casablanca':'MAR', 'Africa/Lagos':'NGA', 'Africa/Johannesburg':'RSA' };
const HOME_ISO = { KR:'KOR', JP:'JPN', CN:'CHN', SA:'SAU', QA:'QAT', VN:'VNM', IR:'IRN', GB:'ENG', ES:'ESP', IT:'ITA', DE:'GER', FR:'FRA', NL:'NED', PT:'POR', DK:'DEN', BE:'BEL', TR:'TUR', AT:'AUT', CH:'SUI', AU:'AUS', BR:'BRA', US:'USA', AR:'ARG', CO:'COL', UY:'URU', MX:'MEX', EG:'EGY', MA:'MAR', NG:'NGA', ZA:'RSA' };
function homeCc(tz, langs) {                                              // 시간대 → 언어 지역 순. 게임에 없는 나라면 null
  let cc = HOME_TZ[tz] || null;
  if (!cc && tz) { if (/^Australia\//.test(tz)) cc = 'AUS'; else if (/^America\/(Sao_Paulo|Fortaleza|Recife|Bahia|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Maceio|Araguaina|Santarem|Noronha)$/.test(tz)) cc = 'BRA'; else if (/^America\/Argentina\//.test(tz) || tz === 'America/Buenos_Aires') cc = 'ARG'; else if (/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana\/.*|Kentucky\/.*)|Pacific\/Honolulu)$/.test(tz)) cc = 'USA'; }
  if (!cc) for (const l of (langs || [])) { const m = /^[a-z]{2,3}[-_]([A-Za-z]{2})\b/.exec(String(l)); if (m && HOME_ISO[m[1].toUpperCase()]) { cc = HOME_ISO[m[1].toUpperCase()]; break; } }
  return cc && CO[cc] ? cc : null;
}
const HOME_CC = (() => { try { return homeCc(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages || [navigator.language]); } catch (e) { return null; } })();
if (HOME_CC && HOME_CC !== 'KOR') {                                       // 첫 화면 기본값만 바꿈(대표님·한국 사용자는 그대로). 고른 나라 맨 앞 + 나머지 4개 유지
  S.sel = [HOME_CC].concat(S.sel.filter(x => x !== HOME_CC)).slice(0, 5);
  S.cr.cc = HOME_CC; if ((Core.NAT_CODES || []).includes(HOME_CC)) S.cr.nat = HOME_CC;
}

const SV = (w, h, vb, body) => `<svg class="ic" width="${w}" height="${h}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const IC = {
  ball: SV(16,16,'0 0 24 24','<circle cx="12" cy="12" r="10.5" fill="#fff" stroke="#16221B" stroke-width="1.6"/><path d="M12 7.2l3.6 2.6-1.4 4.2H9.8L8.4 9.8z" fill="#16221B"/><path d="M12 7.2V2.5M15.6 9.8l4.4-1.4M14.2 14l2.7 3.6M9.8 14l-2.7 3.6M8.4 9.8L4 8.4" stroke="#16221B" stroke-width="1.4" fill="none"/>'),
  boot: SV(20,16,'0 0 28 24','<path d="M2 3h8l1.6 6.2 8.2 1.9c3.5.8 6 3 6.2 6V19H2z" fill="#F29B3C" stroke="#16221B" stroke-width="1.5" stroke-linejoin="round"/><path d="M2 19h24v2.4H2z" fill="#16221B"/><path d="M6 21.4v2.2M12 21.4v2.2M18 21.4v2.2M23 21.4v2.2" stroke="#16221B" stroke-width="2"/><path d="M10 11.5l2.2-1M12.8 13l2.2-1" stroke="#fff" stroke-width="1.2"/>'),
  yc: SV(12,16,'0 0 12 16','<rect x=".8" y=".8" width="10.4" height="14.4" rx="1.6" fill="#F7D117" stroke="#16221B" stroke-width="1.2"/>'),
  rc: SV(12,16,'0 0 12 16','<rect x=".8" y=".8" width="10.4" height="14.4" rx="1.6" fill="#E5322D" stroke="#16221B" stroke-width="1.2"/>'),
  glove: '🧤', post: '🥅', crown: '👑', star: '⭐', target: '🎯', swap: '🔁'
};
const NEWS_IC = { match: IC.ball, nat: '🛡️', cup: '🏆', league: '📊', season: '📅', transfer: '🔁', rumor: '👀', injury: '🩹', youth: '🌱', retire: '👋', me: '⭐', table: '📊', world: '🌍' };
const hs = (str) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
const ART = {
  match: ['이날 경기는 초반부터 양 팀이 팽팽하게 맞서며 긴장감 있게 전개됐다. 전반의 흐름을 가져간 쪽이 후반에도 압박의 강도를 유지하며 결과를 만들어 냈다.', '경기를 지켜본 현지 관계자들은 "세트피스 집중력과 마지막 10분의 체력 관리가 승부를 갈랐다"고 평가했다.', '패한 쪽 벤치는 경기 후 "찬스를 살리지 못한 것이 아쉽다. 다음 경기에서 바로 잡겠다"고 밝혔다.', '이 결과로 리그 순위 경쟁에도 작은 변화가 생겼다. 다음 라운드 결과에 따라 판도가 다시 흔들릴 수 있다.'],
  cup: ['토너먼트 특유의 한 경기 승부 속에서 두 팀은 연장 가능성까지 염두에 둔 신중한 운영을 보였다.', '우승팀 관계자는 "선수단 전원이 한 경기 한 경기에 집중한 결과"라며 팬들에게 감사를 전했다.', '이번 대회 성적은 다음 시즌 대륙 대회 출전권과 구단 재정에도 영향을 줄 전망이다.'],
  league: ['리그 사무국은 이번 결정이 시즌 운영 규정에 따라 확정됐다고 밝혔다.', '해당 구단들은 곧바로 다음 시즌 준비 체제에 들어간다. 코칭스태프 개편과 선수단 보강 소식이 이어질 것으로 보인다.', '팬 커뮤니티에서는 환영과 우려가 엇갈리는 반응이 나왔다.'],
  season: ['한 시즌 동안 이어진 긴 레이스가 마무리됐다. 우승 구단은 꾸준한 경기력으로 시즌 내내 상위권을 지켰다.', '개인 타이틀 경쟁도 끝까지 치열했다. 득점왕과 MVP 모두 마지막 라운드에서야 윤곽이 드러났다.', '각 구단은 이제 재계약과 이적 시장을 통해 다음 시즌 전력을 구상한다.'],
  transfer: ['이번 영입은 구단의 전력 보강 계획에 따른 것으로, 협상은 비교적 빠르게 마무리된 것으로 알려졌다.', '구단 관계자는 "포지션 경쟁을 자극하고 선수단 깊이를 더하는 영입"이라고 설명했다.', '선수는 곧 메디컬 테스트와 입단식을 거쳐 새 팀 훈련에 합류한다. 등번호와 데뷔 시점은 추후 공개될 예정이다.'],
  rumor: ['현지 매체들은 협상이 초기 단계라고 전했지만, 구단 간 접촉이 이미 있었다는 보도도 나왔다.', '다만 양 구단 모두 공식 입장은 내놓지 않았다. 이적 시장이 열리는 시점에 맞춰 상황이 급진전될 수 있다.', '이적설의 당사자는 "지금은 소속팀 경기에 집중하고 있다"고 말을 아꼈다.'],
  injury: ['구단 의료진은 정밀 검진 결과를 바탕으로 재활 일정을 확정했다고 밝혔다.', '감독은 "중요한 선수의 공백이지만 다른 선수들에게 기회가 될 것"이라며 대체 자원 가동을 예고했다.', '복귀 시점은 회복 속도에 따라 달라질 수 있으며, 무리한 조기 복귀는 없을 것이라고 구단은 덧붙였다.'],
  youth: ['유소년 지도자들은 "기본기와 경기 이해도가 또래보다 뛰어나다"고 평가했다.', '여러 스카우트가 이미 경기장을 찾아 선수의 움직임을 기록한 것으로 전해졌다.', '성장 속도에 따라 1군 합류 시점이 앞당겨질 수도 있다는 전망이 나온다.'],
  retire: ['선수는 기자회견에서 "축구와 함께한 시간은 가장 큰 행운이었다"며 동료와 팬들에게 감사를 전했다.', '구단은 은퇴 기념 행사를 준비 중이며, 지도자 과정 참여 가능성도 열려 있다고 밝혔다.'],
  nat: ['대표팀 소집 명단에는 새 얼굴과 베테랑이 고르게 포함됐다. 감독은 "조직력을 끌어올릴 시간이 충분하지 않다"며 빠른 적응을 주문했다.', '이번 A매치 기간은 다음 대회 예선을 앞두고 전력을 점검할 중요한 무대로 평가된다.', '선수들은 소속팀 일정과 병행하며 컨디션 관리에 신경 쓰고 있다.'],
  me: ['소식을 전해 들은 구단 관계자는 "성실하게 훈련에 임해 온 결과"라며 앞으로의 성장을 기대한다고 말했다.', '동료 선수들도 SNS를 통해 축하 메시지를 전했다. 팬들 사이에서는 다음 경기에서의 활약을 기대하는 목소리가 높다.', '코칭스태프는 현재의 흐름을 유지하되 체력 관리에도 신경 쓸 계획이다.'],
  table: ['선두권 팀들 사이의 간격은 아직 크지 않다. 남은 일정에서 상대 전적과 부상자 관리가 변수가 될 전망이다.', '득점 경쟁에서도 상위권 선수들이 근소한 차이로 이어지고 있어 타이틀 향방을 가늠하기 어렵다.'],
  world: ['새 시즌은 많은 이야기와 함께 시작된다. 신인과 베테랑, 새로운 도전자가 함께 그라운드에 선다.', '각 리그와 대회는 일정에 맞춰 차례로 개막하며, 이적 시장도 분주하게 움직이고 있다.']
};
function articleOf(n) {
  const pool = ART[n.type] || ART.me, h = hs(n.text);
  const picks = []; for (let i = 0; i < pool.length && picks.length < 3; i++) { const k = (h + i * 7) % pool.length; if (!picks.includes(pool[k])) picks.push(pool[k]); }
  for (const x of pool) if (picks.length < 3 && !picks.includes(x)) picks.push(x);
  const face = n.me ? `<div class="artface">${sprH(Core.me(), null, 36, 'idle')}</div>` : '';
  return `<div class="art">${face}<div class="dim">${Core.fmtDate(n.d)} · 블록 풋볼 뉴스</div><h3>${NEWS_IC[n.type] || ''} ${esc(n.text)}</h3><p class="lede">${esc(n.text)}${/[.!?)]$/.test(n.text) ? '' : '.'} 자세한 내용은 다음과 같다.</p>${picks.map(x => `<p>${esc(x)}</p>`).join('')}</div>`;
}
const crestCache = {};
function DD_FLAG(n) { try { return (Core.NATFLAG && Core.NATFLAG(n)) || ''; } catch (e) { return ''; } }
function crest(c, w) {
  w = w || 16;
  if (c.kind === 'nat') { const fl = (DD_FLAG(c.nat)); if (fl) return `<span class="flagc" style="font-size:${Math.round(w*0.82)}px;width:${w}px;height:${w}px">${fl}</span>`; }
  const key = c.id + ':' + c.col + c.col2 + ':' + w;
  if (crestCache[key]) return crestCache[key];
  let h = 7; const s = c.name + c.id; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const shapeI = h % 3, patI = (h >> 3) % 6, symI = (h >> 6) % 3;
  const A = c.col, B = c.col2;
  const shapes = ['M2 2H22V16C22 22 17 26 12 28C7 26 2 22 2 16Z', 'M12 1A11 11 0 1 1 12 23A11 11 0 1 1 12 1Z', 'M3 2H21Q22 2 22 3V19Q22 22 19 23L12 27L5 23Q2 22 2 19V3Q2 2 3 2Z'];
  const sh = shapes[shapeI], vh = shapeI === 1 ? 24 : 28;
  const pats = ['', '<rect x="8" y="0" width="8" height="30" fill="' + B + '"/>', '<rect x="0" y="9" width="30" height="7" fill="' + B + '"/>', '<path d="M0 0H30V30Z" fill="' + B + '"/>', '<path d="M0 6L12 16L24 6V13L12 23L0 13Z" fill="' + B + '"/>', '<rect x="0" y="0" width="12" height="30" fill="' + B + '"/>'];
  const ink = patI === 0 ? B : '#FFFFFF';
  const ch = [...c.name.replace(/\s/g, '')][0] || '?';
  const sym = symI === 0 ? '<path d="M12 7L13.8 11.2L18.4 11.6L14.9 14.6L16 19L12 16.6L8 19L9.1 14.6L5.6 11.6L10.2 11.2Z" fill="' + ink + '" stroke="#000" stroke-opacity=".35" stroke-width=".6"/>' : symI === 1 ? '<circle cx="12" cy="13" r="4" fill="' + ink + '" stroke="#000" stroke-opacity=".35" stroke-width=".6"/>' : '<text x="12" y="17.5" text-anchor="middle" font-size="12" font-weight="700" font-family="sans-serif" fill="' + ink + '" stroke="#000" stroke-opacity=".4" stroke-width=".5">' + esc(ch) + '</text>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 ' + vh + '"><defs><clipPath id="k"><path d="' + sh + '"/></clipPath></defs><g clip-path="url(#k)"><rect width="30" height="30" fill="' + A + '"/>' + pats[patI] + '</g><path d="' + sh + '" fill="none" stroke="#111" stroke-opacity=".7" stroke-width="1.4"/>' + sym + '</svg>';
  const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  return (crestCache[key] = `<img class="crest" src="${url}" width="${w}" height="${Math.round(w * vh / 24)}" alt="">`);
}
const clubLink = (id) => { const c = Core.clubOf(id); return c ? `${crest(c, 14)}<a data-act="club" data-id="${id}">${esc(c.name)}</a>` : '-'; };
const pLink = (p) => `<a data-act="pl" data-id="${p.id}" class="${p.me?'me':''}">${esc(p.name)}</a>`;
const lgName = (id) => { const l = Core.leagueOf(id); return l ? l.name : '-'; };
// ---------- 저장 (IndexedDB, 실패하면 무시) ----------
function idb() { return new Promise((res, rej) => { try { const r = indexedDB.open('fsim', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); }
async function idbSet(k, v) { try { const d = await idb(); await new Promise((res, rej) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = rej; }); } catch (e) {} }
async function idbGet(k) { try { const d = await idb(); return await new Promise((res, rej) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = rej; }); } catch (e) { return null; } }
async function idbDel(k) { try { const d = await idb(); await new Promise((res) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = res; t.onerror = res; }); } catch (e) {} }
function save() { try { idbSet('save', Core.serialize()); } catch (e) {} }
async function loadSave() { try { const s = await idbGet('save'); if (s) { Core.load(s); return true; } } catch (e) {} return false; }
// ---------- 다음 경기 ----------
function compLabel(ctx) { if (ctx.t==='lg') return lgName(ctx.id); if (ctx.t==='fr') return '🤝 ' + (ctx.name || '친선경기'); if (ctx.t==='nt') return ctx.cat && ctx.cat !== 'A' ? `${ctx.cat} 대표팀 친선경기` : 'A매치 친선경기'; const c = Core.compById(ctx.id); return c ? c.name + (ctx.g!==undefined ? ' 조별리그' : ctx.third ? ' 3·4위전' : c.rl ? ' '+c.rl : '') : '대회'; }
function nextFixture(clubId) {
  const G = G0(), m = Core.me(); const c = Core.clubOf(clubId), lg = Core.leagueOf(c.lg); let best = null;
  const lr = G.lastRes && G.lastRes[clubId], d0 = (!G.pendingMine && lr && lr.day === G.day) ? G.day + 1 : G.day;   // 오늘 경기를 이미 치렀으면 내일부터
  if (lg) for (let i=lg.ptr;i<lg.rd.length && !best;i++) { const r = lg.rd[i]; for (let k=0;k<r.ms.length;k++) { const [h,a] = r.ms[k]; if ((h===clubId||a===clubId) && (r.day + (k%2)) >= d0) { best = { day: r.day + (k%2), h, a, label: `${lg.name} ${i+1}R` }; break; } } }
  const lim = best ? best.day : G.day + 90, cu = m.callup ? m.callup.id : -1;
  for (let d=d0; d<=lim; d++) { const fl = G.fx[d]; if (!fl) continue; for (const f of fl) if (f.h===clubId || f.a===clubId || f.h===cu || f.a===cu) { if (!best || d < best.day) best = { day:d, h:f.h, a:f.a, label: compLabel(f.ctx), nt: f.ctx.t==='nt' }; } }
  return best;
}
// ---------- 공통 ----------
function topbar() {
  const G = G0(), m = Core.me(), c = Core.clubOf(m.club);
  return `<div class="top"><div><div class="dim">${Core.fmtDate(G.day)}</div><div class="ttl">${pmName(esc(m.name))} <span class="dim">${Core.POS_KO[m.sub]} · ${m.age}세 · ${Core.NATK(m.nat)}</span></div></div><div class="row g8"><div class="pill" data-act="club" data-id="${m.club}">${crest(c,18)}${esc(c.name)} ›</div><button class="btn sm sec shopb" data-act="shop0">상점</button><button class="gear" data-act="settings" aria-label="설정">⚙</button></div></div>`;
}
function mtile(k, v, s) {                                                           // 금액 타일: 숫자는 한 줄(자릿수에 따라 크기 자동), 단위는 아래 작게
  const t = String(v), m = t.match(/^(-?[\d.,]+)\s*(억|만)?\s*원?$/);
  if (m && typeof L10N !== 'undefined' && L10N.on) return tile(k, L10N.money(/원$/.test(t) ? t : t + ' 원'), s);   // 12/09 다국어: 숫자와 '만 원' 단위를 나눠 그리면 ₩ 로 못 바꿈 → 한 덩어리로
  if (!m) return tile(k, v, s);
  const num = m[1], unit = (m[2] || '') + ' 원', n = num.length, fs = n <= 5 ? 20 : n <= 6 ? 17 : n <= 7 ? 14.5 : 12.5;
  return `<div class="tile"><div class="dim">${k}</div><div class="big mny" style="font-size:${fs}px">${num}</div><div class="mu">${unit}</div><div class="s" style="color:#9DB0A4">${s}</div></div>`;
}
function cols3(a, b, c) { return `<div class="hcols c3"><div class="hcol">${a}</div><div class="hcol">${b}</div><div class="hcol">${c}</div></div>`; }
function cols(l, r) { return `<div class="hcols"><div class="hcol">${l}</div><div class="hcol">${r}</div></div>`; }
function tile(k,v,s,c) { return `<div class="tile"><div class="dim">${k}</div><div class="big">${v}</div><div class="s" style="color:${c||'#9DB0A4'}">${s}</div></div>`; }
const won = (v) => { v = Math.round(v); const a = Math.abs(v); return (v<0?'-':'') + (a >= 10000 ? (a/10000).toFixed(a>=100000?0:1)+'억' : a.toLocaleString()+'만') + ' 원'; };
function offerModal(i) {
  const m = Core.me(), o = m.offers[i]; if (!o) return '';
  const c = Core.clubOf(o.club), lg = Core.leagueOf(c.lg), pt = Core.pitchOf(o), pro = c.kind==='pro';
  const rows = pro ? `<div class="li"><span class="dim">주급</span> <b>${won(o.wage)}</b> <span class="dim">(연봉 약 ${won(o.wage*52)} · 현재 주급 ${won(m.ct.wage)})</span></div><div class="li"><span class="dim">계약 기간</span> ${o.years}년</div>${o.bonus?`<div class="li"><span class="dim">계약 보너스</span> ${won(o.bonus)}</div>`:''}${o.fee?`<div class="li"><span class="dim">이적료</span> 약 ${o.fee}억 원</div>`:''}${o.clause?`<div class="li"><span class="dim">바이아웃</span> 약 ${o.clause}억 원</div>`:''}` : `<div class="li"><span class="dim">기간</span> ${o.years}년 과정</div>`;
  const sq = pro ? `<div class="li"><span class="dim">내 포지션 팀 내 순위</span> ${pt.rank}위 / ${pt.n}명 <span class="dim">(주전 ${pt.need}자리 · 주전 하한 ${pt.stOvr} · 최고 ${pt.best})</span></div><div class="li"><span class="dim">전술</span> ${pt.styleKo} · 예상 역할 <b>${pt.role.n}</b></div>` : '';
  const stage = o.kind ? `<div class="card"><div class="dim">진행 단계</div><div class="li">${o.kind==='pre'?'① 계약 만료 선수와 사전 협상 (소속팀 이적료 없음)':'① 구단 간 이적료 합의 완료'}</div><div class="li"><b>② 개인 협상 (지금)</b> ${o.negd?'· 이미 한 번 협상했습니다':''}</div><div class="li dim">③ ${o.kind==='pre'?Core.fmtDate(Math.max(Core.G.day+1, Core.dayOf(m.ct.until,1,1)))+' 계약 만료 후 자유계약으로 합류':(Core.inWindow(Core.dateOf(Core.G.day))?'이적 시장이 열려 있어 며칠 뒤 합류':'이적 시장이 열리는 '+Core.fmtDate(Core.nextWindowDay())+'에 합류')}</div><div class="dim">제안 유효 ${Core.fmtDate(o.until)}까지 · 소속팀이 보내주지 않을 수도 있습니다.</div></div>` : '';
  return `<div class="ttl">${crest(c,28)} ${esc(c.name)}</div><div class="dim">${lg?lg.name:''} · ${Core.stageOf(c)||''} · 전력 ${Math.round(c.strength)}</div><div class="card gl"><div class="row"><span class="tag">${esc(pt.tag)}</span><span class="dim">예상 출전 비중 ${pt.pt}%</span></div><div class="pbar"><i style="width:${pt.pt}%"></i></div><div class="dim" style="margin-top:6px">${pt.desc}</div></div><div class="card">${rows}${sq}</div>${stage}<div class="row g8" style="flex-wrap:wrap"><button class="btn" data-act="acc" data-id="${i}">${o.kind?'이 조건으로 개인 합의':'수락'}</button>${o.kind&&!o.negd?`<button class="btn sec" data-act="ngk" data-id="${i}">주급 인상 요구</button><button class="btn sec" data-act="ngp" data-id="${i}">출전 보장 요구</button>`:''}<button class="btn sec" data-act="dec" data-id="${i}">거절</button></div>`;
}
function offerCard(o, i) {
  const c = Core.clubOf(o.club), lg = Core.leagueOf(c.lg), tag = o.grad ? '입단 제안 (3월 1일까지)' : o.early ? '조기 프로 콜업' : o.kind==='pre' ? '자유계약 사전 협상 제안' : '영입 제안 · 구단 합의 완료';
  return `<div class="card gl"><div class="dim">${tag}</div><b>${esc(c.name)}</b> <span class="dim">${lg?lg.name:''} · ${Core.stageOf(c)||''}</span><div class="dim">${c.kind==='pro'?`주급 ${won(o.wage)} · ${o.years}년${o.fee?` · 이적료 약 ${o.fee}억 원`:''}`:`${o.years}년 과정 · 전력 ${Math.round(c.strength)}`}</div>${c.kind==='pro'?`<div class="dim">${esc(Core.pitchOf(o).tag)} 제안</div>`:''}${(() => { const a = c.kind==='pro' ? Core.agentNote(o) : null; return a ? `<div class="agn"><b>🕴️ 에이전트: ${a.verdict}</b>${a.lines.map(l => `<div class="dim">· ${esc(l)}</div>`).join('')}</div>` : ''; })()}<div class="row g8"><button class="btn" data-act="ofd" data-id="${i}">상세 보기</button><button class="btn sec" data-act="dec" data-id="${i}">거절</button></div></div>`;
}
function pendCard(m) {
  const pd = m.pending; if (!pd) return '';
  const c = Core.clubOf(pd.club);
  return `<div class="card gl"><b>${esc(c.name)} 이적 합의</b><div class="dim">${Core.fmtDate(pd.eff)} 합류 예정 · ${pd.kind==='pre'?'자유계약':'이적료 '+pd.fee+'억 원'} · 주급 ${won(pd.wage)} · ${pd.years}년${pd.promise?' · 출전 약속':''}</div><div class="dim">그때까지는 현재 팀 소속으로 뜁니다.</div><button class="btn sec" data-act="npd">합의 파기</button></div>`;
}
function trainCard(m) {
  Core.normPlan(m); const pl0 = Core.plansOf(m)[m.plan]; const pl = m.plan==='custom' ? { n:'개인 특훈', k:(m.cust&&m.cust.length?m.cust:[m.sub==='GK'?'REF':'FIN']) } : pl0; const fx = S.trfx; S.trfx = null;
  if (!pl || !pl.k.length) { const d = fx && fx.fat0 !== undefined ? Math.round(fx.fat0 - m.fat) : 0; return `<div class="card trn"><b>😴 휴식 중</b><div class="dim">피로 회복${d>0?` <span class="up">-${d}</span>`:''}</div><div class="pbar"><i data-to="${100-m.fat}" style="width:${fx?100-fx.fat0:100-m.fat}%"></i></div></div>`; }
  const bars = pl.k.map(k => { const cur = Math.min(1, (m.acc && m.acc[k]) || 0), prev = fx && fx.acc0 && fx.acc0[k] !== undefined ? fx.acc0[k] : cur, lv = fx && fx.a0 && m.a[k] > fx.a0[k]; const dlt = lv ? null : Math.round((cur - prev) * 100);
    return `<div class="trow ${lv?'lvup':''}"><span class="tn">${AT_KO[k]||k}</span><span class="tv">${m.a[k]}</span><div class="pbar"><i data-to="${Math.round(cur*100)}" style="width:${lv?100:Math.round(prev*100)}%"></i></div><span class="td">${lv?'<b class="up">▲ 상승!</b>':(dlt>0?`<span class="up">+${dlt}%</span>`:'')}</span></div>`; }).join('');
  return `<div class="card trn ${fx?'live':''}"><b>💪 ${pl.n} 진행</b> <span class="dim">${fx?'오늘 훈련 완료':'다음 날을 누르면 진행돼요'}</span>${bars}</div>`;
}
function animBars() { requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.pbar i[data-to]').forEach(e => { e.style.width = e.dataset.to + '%'; }))); }
function roleCard(m) {
  const c = Core.clubOf(m.club); if (c.kind==='nt') return '';
  const r = Core.roleOf(m), fit = Math.round(r.fit), lab = fit >= 2 ? '잘 맞음' : fit >= -3 ? '보통' : '부족', col = fit >= 2 ? '#C6F36B' : fit >= -3 ? '#9DB0A4' : '#FFB27A';
  return `<div class="card"><div class="row"><b>감독이 원하는 역할</b><span class="tag">${Core.STYLE_KO[r.style]||''}</span></div><div class="dim">${esc(c.name)}은(는) ${Core.STYLE_DESC[r.style]||''}</div><div class="row" style="margin-top:6px"><span><b>${r.n}</b> <span class="dim">(${r.k.map(k=>AT_KO[k]).join('·')})</span></span><span style="color:${col}">적합도 ${lab}</span></div><div class="dim">역할에 맞을수록 경기 후 신뢰가 더 오르고, 어긋나면 덜 오릅니다.</div><button class="btn sec wide" data-act="roletrain">맞춤 특훈</button></div>`;
}
function custPick(m) {
  const keys = m.sub==='GK' ? ['REF','HAN','KIC','AER','DEC'] : ['FIN','PAS','CRS','DRI','TEC','HEA','TAK','MAR','VIS','OTB','POS','DEC','COM','WOR','AGG','PAC','STA','STR','AGI','JUM'];
  const sel = m.cust || [];
  return `<div class="card"><div class="dim">집중할 능력치를 최대 2개 고르세요 (1개면 더 빠름)</div><div class="chips w">${keys.map(k=>`<button class="chip ${sel.includes(k)?'on':''}" data-act="cust" data-id="${k}">${AT_KO[k]} ${m.a[k]}</button>`).join('')}</div></div>`;
}
function mentorCard(m) {
  const t = Core.mentorOf(m), tr = Core.TRAITS[m.trait] || Core.TRAITS.grinder;
  const adv = (m.tutorLog||[]).map(x=>`<div class="li"><span class="dim">${Core.fmtDate(x.d).slice(5,10)}</span> ${esc(x.t)}</div>`).join('');
  return `<div class="card"><div class="row"><b>팀 내 멘토</b><span class="tag">${tr.n}</span></div>${t?`<div>${pLink(t)} <span class="dim">${Core.POS_KO[t.sub]} · ${t.age}세 · 종합 ${t.ovr}</span></div><div class="dim">같은 계열 선배의 조언으로 훈련 성장이 빨라집니다.</div>${adv}`:'<div class="dim">아직 멘토가 없습니다. 같은 포지션 계열의 3살 이상 선배가 있으면 자동으로 배정됩니다.</div>'}</div>`;
}
function renCard(m, c) {                                                                      // 재계약: 수락 · 인상 요구(2번까지) · 거절하고 자유계약
  const r = m.renewal; if (!r) return m.renewBack ? `<div class="card"><b>자유계약 시장</b><div class="dim">${esc(c.name)}의 재계약을 거절했습니다. 다른 구단 제안을 기다리는 중 — ${Math.max(0, m.renewBack.until - G0().day)}일 안에 새 팀이 없으면 원소속팀이 다시 제안합니다.</div></div>` : '';
  const left = 2 - (r.ask || 0);
  return `<div class="card gl"><b>${esc(c.name)} 재계약 제안</b><div class="dim">주급 ${won(r.wage)} (지금 ${won(m.ct.wage)}) · ${r.years}년</div><div class="dim s11">인상 요구는 감독 신뢰·최근 활약·인지도가 높을수록 잘 통합니다. 실패하면 신뢰가 조금 떨어집니다. 거절하면 자유계약 시장에서 다른 팀 제안을 받습니다.</div><div class="row g8"><button class="btn" data-act="ren">수락</button><button class="btn sec ${left ? '' : 'dis'}" data-act="renask">인상 요구 (${left}번 남음)</button><button class="btn sec" data-act="renno">거절 · 자유계약</button></div></div>`;
}
function lifeCard(m) {                                                                        // 생활·투자: 게임 속 수입으로만
  const L = Core.lifeOf(m), LI = Core.LIFE, NM = { gym: '개인 훈련장', house: '집', car: '차' };
  const fx = (k, x) => k === 'gym' ? `성장 +${Math.round((x.g - 1) * 100)}% · 휴식 회복 +${x.rec}` : `평소 사기 +${x.mor}`;
  const row = (k) => `<div class="dim">${NM[k]} (현재: ${LI[k][L[k]].n})</div><div class="opts">${LI[k].map((x, i) => i ? `<button class="opt ${L[k] >= i ? 'on' : ''}" data-act="life" data-id="${k}:${i}"><b>${x.n}</b><span class="dim">${won(x.p)} · ${fx(k, x)}</span></button>` : '').join('')}</div>`;
  const ac = m.acad ? `<button class="opt on" data-act="acad"><b>고향 유소년 팀 후원 중</b><span class="dim">매달 ${won(Core.ACAD_M)} · ${m.acad.n || 0}개월째 · 누르면 중단</span></button>` : `<button class="opt" data-act="acad"><b>고향 유소년 팀 후원</b><span class="dim">매달 ${won(Core.ACAD_M)} · 인지도·사기 조금씩 상승 · 1년 넘게 하면 은퇴 뒤 감독 시작 때 이사회 신임 +5</span></button>`;
  return `<div class="card shop">${row('gym')}${row('house')}${row('car')}<div class="dim">후원</div><div class="opts">${ac}</div><div class="dim s11">은퇴해 감독이 되면 모은 잔고의 일부(최대 30억)를 구단 운영 자금으로 가져갑니다.</div></div>`;
}
function sgoalCard() {                                                                        // 시즌 개인 목표 진행
  const I = Core.sgoalInfo(); if (!I) return '';
  return `<div class="card"><div class="row"><b>시즌 개인 목표 · ${esc(I.n)}</b><span class="tag">보너스 ${won(I.bonus)}</span></div>${I.list.map(x => `<div class="li">${x.ok ? '<b style="color:#C6F36B">달성</b>' : '<span class="dim">진행</span>'} ${esc(x.t)} <span class="dim">(지금 ${x.cur})</span></div>`).join('')}</div>`;
}
function shopCard(m) {
  const sh = Core.shopOf(m), now = Core.G.day, B = Core.BOOTS.map((x,i)=>i? `<button class="opt ${sh.boots===i&&now<=sh.bUntil?'on':''}" data-act="shop" data-id="boots:${i}"><b>${x.n}</b><span class="dim">${won(x.p)} · 평점 +${x.r} · 1년</span></button>`:'').join(''),
  G = Core.GEAR.map((x,i)=>i? `<button class="opt ${sh.gear===i?'on':''}" data-act="shop" data-id="gear:${i}"><b>${x.n}</b><span class="dim">${won(x.p)} · 부상 -${Math.round(x.inj*100)}% · 회복 +${x.rec}</span></button>`:'').join(''),
  A = Core.AGENTS.map((x,i)=>`<button class="opt ${sh.ag===i?'on':''}" data-act="shop" data-id="agent:${i}"><b>${x.n}</b><span class="dim">수수료 ${Math.round(x.fee*100)}% · 이적제안 ×${x.o} · 광고 ×${x.ad}${x.fame?' · 인지도 '+x.fame+'↑':''}</span></button>`).join('');
  return `<div class="card shop"><div class="dim">축구화 (현재: ${Core.BOOTS[now<=sh.bUntil?sh.boots:0].n})</div><div class="opts">${B}</div><div class="dim">회복 장비</div><div class="opts">${G}</div><div class="dim">에이전트</div><div class="opts">${A}</div></div>`;
}
function finCard(m) {
  const f = Core.finOf(m), c = Core.clubOf(m.club), pro = c.kind==='pro';
  const spOn = f.sps.map(x=>`<div class="li"><b>${esc(x.b)}</b> <span class="dim">월 ${won(x.m)} · ${Core.fmtDate(x.until).slice(0,7)}까지</span></div>`).join('') || '<div class="dim">진행 중인 스폰서가 없습니다. 인지도가 오르면 제안이 옵니다.</div>';
  const spOf = f.spOff.map((o,i)=>`<div class="card gl"><b>${esc(o.b)}</b> <span class="dim">월 ${won(o.m)} · ${o.years}년</span><div class="row g8"><button class="btn" data-act="spa" data-id="${i}">수락</button><button class="btn sec" data-act="spd" data-id="${i}">거절</button></div></div>`).join('');
  const out = f.tax + f.cost + f.inv, inv = Core.INV.map((x,i)=>`<button class="opt ${(m.inv||0)===i?'on':''}" data-act="inv" data-id="${i}"><b>${x.n}</b><span class="dim">${x.c?'월 '+won(x.c)+' · 성장 +'+Math.round((x.g-1)*100)+'%':'비용 없음'}</span></button>`).join('');
  const led = f.log.slice(0,6).map(l=>`<tr><td>${l.y%100}.${String(l.m).padStart(2,'0')}</td><td>${l.wage}</td><td>${l.sp+l.bonus}</td><td>${l.tax+l.live+l.inv}</td><td><b style="color:${l.net>=0?'#C6F36B':'#FFB27A'}">${l.net}</b></td></tr>`).join('');
  return `<div class="hcols c3"><div class="hcol"><div class="sec">재정</div><div class="tiles">${tile('주급', pro?won(m.ct.wage):'—', pro?'연봉 약 '+won(m.ct.wage*52):'프로 계약 전')}${mtile('잔고', won(f.bal), '누적 순이익')}${mtile('누적 수입', won(f.earn+f.sp+f.bonus), '급여 '+won(f.earn))}${mtile('누적 지출', won(out+(f.shopCost||0)), '세금 '+won(f.tax))}</div><div class="card"><div class="dim">수입 내역 — 급여 ${won(f.earn)} · 스폰서 ${won(f.sp)} · 보너스(골·도움·MVP·계약·광고) ${won(f.bonus)}</div><div class="dim">지출 내역 — 세금 ${won(f.tax)} · 생활·에이전트 ${won(f.cost)} · 자기 투자 ${won(f.inv)} · 장비 ${won(f.shopCost||0)}</div></div><div class="sec">스폰서</div>${spOf}<div class="card">${spOn}</div><div class="sec">광고 <span class="dim">월 1회 · 누적 ${won(f.ad)} (${f.adN}회)</span></div>${f.adOff.map((o,i)=>`<div class="card gl"><b>${esc(o.b)}</b> <span class="tag">${o.k}</span> <span class="dim">출연료 ${won(o.fee)} · 피로 +${o.fat} · ${o.d}일</span><div class="row g8"><button class="btn" data-act="ada" data-id="${i}">촬영</button><button class="btn sec" data-act="add" data-id="${i}">거절</button></div></div>`).join('') || '<div class="card dim">들어온 광고 제안이 없습니다. 인지도 20 이상이면 제안이 옵니다. 부진할 때 찍으면 감독 신뢰가 깎입니다.</div>'}</div><div class="hcol"><div class="sec">장비·에이전트 <span class="dim">게임 내 수입으로 구매</span></div>${shopCard(m)}<div class="sec">생활·투자 <span class="dim">게임 내 수입으로 구매</span></div>${lifeCard(m)}</div><div class="hcol"><div class="sec">자기 투자 <span class="dim">매달 비용</span></div><div class="opts">${inv}</div>${led?`<div class="sec">월별 수지 <span class="dim">(만 원)</span></div><div class="card"><table class="tb"><tr><th>월</th><th>급여</th><th>스폰·보너스</th><th>지출</th><th>순이익</th></tr>${led}</table></div>`:''}</div></div>`;
}
function potCard(m) {
  const l = (m.potLog||[]).slice().reverse().map(x=>`<div class="li"><span class="dim">${x[0]}</span> 잠재 ${x[1]} → <b style="color:${x[2]>x[1]?'#C6F36B':x[2]<x[1]?'#FFB27A':'#9DB0A4'}">${x[2]}</b></div>`).join('');
  return `<div class="sec">잠재력 <span class="dim">매년 재평가</span></div><div class="card"><div class="row"><b>현재 ${m.ovr} / 잠재 ${m.pot}</b></div><div class="dim">성장 속도·경기 평점·인지도·나이에 따라 매년 1월 조정됩니다. 29세 이후에는 현재 능력에 가까워져요.</div>${l}</div>`;
}
function achCard(m) {
  const got = Object.keys(m.ach||{}); const all = Object.keys(Core.ACH);
  return `<div class="sec">업적 <span class="dim">${got.length}/${all.length}</span></div><div class="card">${all.map(id=>`<div class="li" style="opacity:${m.ach&&m.ach[id]?1:0.4}">${m.ach&&m.ach[id]?'🏅':'🔒'} <b>${Core.ACH[id][0]}</b> <span class="dim">${Core.ACH[id][1]}</span></div>`).join('')}</div>`;
}
function evtCard() {                                                                          // 개인 선택 이벤트
  const e = Core.evtInfo(); if (!e) return '';
  return `<div class="card gl"><b>${esc(e.t)}</b><div class="dim">${esc(e.q)}</div><div class="optsn">${e.o.map((o, i) => `<button class="opt" data-act="evt" data-id="${i}"><b>${esc(o[0])}</b></button>`).join('')}</div></div>`;
}
function snsCard(m) {
  const L = (m.sns || []).slice(0, 4); if (!L.length) return '';
  return `<div class="sec">💬 팬 반응 (SNS)</div><div class="card">${L.map(x => `<div class="li"><span class="dim">${Core.fmtDate(x.d).slice(5, 10)}</span> ${x.ok ? '👍' : '👎'} ${esc(x.t)}${x.r ? ` <span class="dim">(평점 ${x.r})</span>` : ''}</div>`).join('')}</div>`;
}
function rivalCard(m) {                                                                       // 동기 라이벌 비교
  const I = Core.rivalInfo(); if (!I) return ''; const r = I.r, rc = Core.clubOf(r.club), mc = Core.clubOf(m.club), h = (m.rivalT && m.rivalT.h2h) || { w: 0, d: 0, l: 0 };
  const row = (k, a, b, hi) => `<tr><td class="dim">${k}</td><td><b style="color:${hi === 1 ? '#C6F36B' : 'inherit'}">${a}</b></td><td><b style="color:${hi === -1 ? '#C6F36B' : 'inherit'}">${b}</b></td></tr>`, cmp = (a, b) => a > b ? 1 : a < b ? -1 : 0;
  const ma = (m.awards || []).length;
  return `<div class="sec">🆚 동기 라이벌</div><div class="card"><div class="row g8">${sprH(r, rc || mc, 28)}<div class="grow"><b>${esc(r.name)}</b> <span class="dim">${r.age}세 · ${Core.POS_KO[r.sub]} · ${rc ? esc(rc.name) : '-'}</span></div></div><table class="tb rvt"><tr><th></th><th>나</th><th>라이벌</th></tr>${row('종합', m.ovr, r.ovr, cmp(m.ovr, r.ovr))}${row('잠재력', m.pot, r.pot, cmp(m.pot, r.pot))}${row('이번 시즌', `${m.st.a}경기 ${m.st.g}골 ${m.st.as}도움`, `${r.st.a}경기 ${r.st.g}골 ${r.st.as}도움`, cmp(m.st.g + m.st.as, r.st.g + r.st.as))}${row('통산', `${I.cm.a}경기 ${I.cm.g}골`, `${I.cr.a}경기 ${I.cr.g}골`, cmp(I.cm.g, I.cr.g))}${row('수상', ma + '회', I.rAw + '회', cmp(ma, I.rAw))}</table><div class="dim">맞대결 ${h.w}승 ${h.d}무 ${h.l}패 · 라이벌 팀과 경기하면 특별 연출이 나옵니다</div></div>`;
}
function offCard(m) {                                                                         // 비시즌 개인 일정
  const I = Core.offInfo(); if (!I) return '';
  if (I.act) { const A = Core.OFF_ACTS[I.act.id], left = Math.max(0, I.act.until - G0().day); return `<div class="card gl"><b>${A.ic} ${A.n} 중</b><div class="dim">${left ? left + '일 남음 — 진행하면 끝납니다' : '오늘 마무리됩니다'}</div></div>`; }
  const btn = (id) => { const A = Core.OFF_ACTS[id], n = I.used[id] || 0, off = n >= A.max || (A.fame && m.fame < A.fame) || I.days < A.days; return `<button class="opt ${off ? 'dis' : ''}" data-act="offact" data-id="${id}"><b>${A.ic} ${A.n}</b><span class="dim s11">${A.d} · ${A.days}일 · ${n}/${A.max}</span></button>`; };
  const last = m.lastAct && G0().day - m.lastAct.d < 6 ? `<div class="dim">최근: ${esc(m.lastAct.txt)}</div>` : '';
  return `<div class="card"><div class="row"><b>🌴 비시즌 개인 일정</b><span class="tag">프리시즌까지 ${I.days}일</span></div><div class="dim">시즌이 끝났습니다. 남은 기간을 어떻게 보낼지 고르세요. 고르지 않으면 평소처럼 훈련합니다.</div>${last}<div class="optsn">${Object.keys(Core.OFF_ACTS).map(btn).join('')}</div></div>`;
}
function tourCard() {                                                                         // 감독 모드: 프리시즌 투어 선택
  const P = G0().pre, m = Core.me(); if (!P || P.done || P.cid !== m.club) return '';
  return `<div class="card gl"><b>✈️ 프리시즌 투어 선택</b><div class="dim">스폰서가 친선경기 3경기를 주최합니다. 일주일 안에 고르지 않으면 국내 친선전으로 정해집니다.</div><div class="optsn">${P.opts.map(o => `<button class="opt ${P.pick === o.id ? 'fav' : ''}" data-act="tour" data-id="${o.id}"><b>${esc(o.n)}</b><span class="dim s11">${esc(o.d)}${o.fee ? ` · 수익 약 ${(o.fee * 3).toFixed(1)}억` : ''}</span></button>`).join('')}</div>${P.pick ? `<div class="dim">선택: ${esc(P.opts.find(o => o.id === P.pick).n)} — 곧 일정이 확정됩니다.</div>` : ''}</div>`;
}
function homeView() {
  const G = G0(), m = Core.me(), c = Core.clubOf(m.club);
  const nf = nextFixture(m.club); let nx = '';
  if (nf) { const h = Core.clubOf(nf.h), a = Core.clubOf(nf.a); const d = nf.day - G.day; nx = `<div class="card"><div class="row nxr"><span class="dim">다음 경기 · ${Core.fmtDate(nf.day)} ${d===0?'· 오늘':'· D-'+d}</span><span class="tag">${esc(nf.label)}</span></div><div class="vs"><div><i class="dot" style="background:${h.col}"></i>${esc(h.name)}</div><b>VS</b><div><i class="dot" style="background:${a.col}"></i>${esc(a.name)}</div></div><div class="dim">전력 ${Math.round(h.strength)} : ${Math.round(a.strength)}</div></div>`; }
  const PSN = { '골 결정력': '결정력', '헤딩·점프': '헤딩', '침투·오프더볼': '침투', '몸싸움·키핑': '몸싸움', '연계 패스': '패스', '개인 특훈': '특훈' };
  const plans = (Core.normPlan(m), Object.entries(Core.plansOf(m))).map(([id,p]) => `<button class="opt ${m.plan===id?'on':''}" data-act="plan" data-id="${id}" title="${esc(p.n)}"><b>${PSN[p.n] || p.n}</b><span class="dim">${id==='custom'?(m.cust&&m.cust.length?m.cust.map(k=>AT_KO[k]).join('·'):'직접 선택'):(p.k.map(k=>AT_KO[k]).join('·')||'피로 회복')}</span></button>`).join('');
  const offers = m.offers.map(offerCard).join('');
  const ren = renCard(m, c);
  const logs = m.log.slice(0,3).map(l => `<div class="li"><span class="dim">${Core.fmtDate(l[0]).slice(5,10)}</span> ${esc(l[1])}</div>`).join('') || '<div class="dim">아직 기록이 없습니다.</div>';
  const inj = (m.inj>0 ? `<div class="card warn">부상 중 · ${m.inj}일 남음</div>` : '') + (m.sus && (m.sus.c > 0 || m.sus.n > 0) ? `<div class="card warn">🟥 출전 정지 · ${m.sus.c > 0 ? `클럽 경기 ${m.sus.c}경기` : ''}${m.sus.c > 0 && m.sus.n > 0 ? ' · ' : ''}${m.sus.n > 0 ? `대표팀 ${m.sus.n}경기` : ''} 남음</div>` : '') + (m.yc && m.yc.c >= 3 ? `<div class="card">🟨 경고 ${m.yc.c}회 누적 — 5회가 되면 1경기 출전 정지</div>` : '');
  const cu = m.callup ? `<div class="card gl">${esc(m.callup.name)} 소집 중 — 대표팀 경기를 앞두고 있습니다.</div>` : '';
  const stage = Core.stageOf(c);
  const feel = m.inj>0 ? '😣 부상 중이에요' : m.fat>75 ? '😮‍💨 많이 지쳤어요' : m.mor>=75 ? '😄 컨디션 최고!' : m.mor<45 ? '😟 사기가 낮아요' : '🙂 준비됐어요';
  const hero = `<div class="card hero"><div class="herochar">${sprH(m, c, 46, m.plan==='rest'?'sleepy':m.inj>0?'':'train')}</div><div><div class="dim">${feel}</div><div><b>${esc(m.name)}</b> <span class="dim">${m.num ? m.num + '번 · ' : ''}종합 ${m.ovr} · ${m.plan==='rest'?'휴식 중':'훈련 중'}</span></div></div></div>`;
  const meet = m.meet ? `<div class="card gl"><div class="row"><b>감독 면담 요청</b><span class="tag">${esc(m.meet.coach)}</span></div><div class="dim">${esc(m.meet.title)} — 감독이 불렀습니다.</div><button class="btn wide" data-act="meet">면담하기</button></div>` : '';
  const fw = m.fat >= 75 && m.plan !== 'rest' ? `<div class="card warn"><b>😮‍💨 피로 ${Math.round(m.fat)} — 부상 위험</b><div class="dim">피로가 75를 넘으면 성장이 절반으로 줄고 선발 확률이 떨어집니다.${m.autoRest !== false ? ' 자동 관리가 켜져 있어 80부터 알아서 쉽니다.' : ''}</div><button class="btn sec wide" data-act="plan" data-id="rest">휴식으로 변경</button></div>` : '';
  const L1 = `${hero}${meet}${fw}${evtCard()}${sgoalCard()}${offCard(m)}${inj}${cu}${pendCard(m)}${offers}${ren}${nx}
  <div class="tiles">${tile('종합',m.ovr,'잠재 '+m.pot)}${tile('피로',Math.round(m.fat),m.fat>70?'위험':'양호',m.fat>70?'#FFB27A':'#C6F36B')}${tile('사기',Math.round(m.mor),(k => `성장 ${k >= 1 ? '+' : ''}${Math.round((k - 1) * 100)}%`)(Core.moraleK(m)), m.mor < 45 ? '#FFB27A' : m.mor >= 75 ? '#C6F36B' : '')}${tile('신뢰',Math.round(m.trust),m.trust<45?'부족':'보통')}</div>
  <div class="dim">현재 단계: ${stage==='프로' ? '프로 · '+lgName(c.lg) : lgName(c.lg)}</div>
${snsCard(m)}`;
  const T1 = `<div class="sec">오늘 훈련</div><div class="opts hplan">${plans}</div>${m.plan==='custom'?custPick(m):''}${trainCard(m)}<div class="card lnk pon" data-act="gogrow"><b>역할·멘토·잠재력 보기</b><span class="dim">내 선수 › 성장 ›</span></div><div class="sec">최근 기록</div><div class="card">${logs}</div>${worldCards(m.club, 'news')}`;
  return topbar() + `<div class="body">${cols3(L1, T1, worldCards(m.club, 'rt'))}</div>`;
}
function lgResults(lg, maxDay) {                                                      // 그 리그의 가장 최근 경기일 결과(같은 날 두 번에 나눠 치르면 둘 다)
  const G = G0(); let last = -1; const rs = []; lg.clubs.forEach(id => { const r = G.lastRes[id]; if (r && !r.fr && r.h === id && lg.clubs.includes(r.a) && (maxDay == null || r.day <= maxDay)) rs.push(r); });
  rs.sort((a, b) => b.day - a.day); if (!rs.length) return rs; last = rs[0].day;
  const k = Math.max(1, Math.floor(lg.clubs.length / 2)), cut = Math.min(last - 1, rs[Math.min(k, rs.length) - 1].day);   // 한 라운드만큼은 보여 줌(연기 경기가 따로 있어도)
  return rs.filter(r => r.day >= cut);
}
function worldCards(clubId, part) {                                                    // part: 'rt' = 결과·순위만, 'news' = 뉴스만                                                          // 홈 화면: 우리 리그 다른 경기 결과 · 순위표 · 뉴스
  const G = G0(), c = Core.clubOf(clubId), lg = c && Core.leagueOf(c.lg); if (!lg) return '';
  const nm = (id) => { const x = Core.clubOf(id); return x ? x.name : '-'; };
  const res = lgResults(lg).slice(0, 8).map(r => `<div class="wres ${r.h === clubId || r.a === clubId ? 'me' : ''}"><span class="wt">${esc(nm(r.h))}</span><b>${r.gh} : ${r.ga}</b><span class="wt r">${esc(nm(r.a))}</span></div>`).join('');
  const tb = Core.sortedTable(lg), myR = tb.indexOf(clubId), show = tb.map((id, i) => [id, i]).filter(([id, i]) => i < 5 || Math.abs(i - myR) <= 1);
  let prev = -1; const rows = show.map(([id, i]) => { const t = lg.table[id] || {}, gap = prev >= 0 && i > prev + 1 ? '<div class="wtb gap">⋯</div>' : ''; prev = i;
    return gap + `<div class="wtb ${id === clubId ? 'me' : ''}"><span>${i + 1}</span><span class="wt">${esc(nm(id))}</span><span>${(t.w || 0) + (t.d || 0) + (t.l || 0)}</span><span>${(t.gf || 0) - (t.ga || 0)}</span><b>${t.pts || 0}</b></div>`; }).join('');
  const news = G.news.filter(n => !n.me).slice(0, part ? 3 : 5).map(n => `<div class="li"><span class="dim">${Core.fmtDate(n.d).slice(5, 10)}</span> ${NEWS_IC[n.type] || '📰'} ${esc(n.text)}</div>`).join('');
  const A = (res ? `<div class="sec">최근 결과 <span class="dim">${esc(lg.name)}</span></div><div class="card wcard">${res}</div>` : '')
    + `<div class="sec">순위 <span class="dim" data-act="tab" data-id="league" style="float:right">전체 ›</span></div><div class="card wcard"><div class="wtb hd"><span>#</span><span class="wt">팀</span><span>경기</span><span>득실</span><b>승점</b></div>${rows}</div>`;
  const B = news ? `<div class="sec">뉴스 <span class="dim" data-act="tab" data-id="news" style="float:right">전체 ›</span></div><div class="card">${news}</div>` : '';
  return part === 'rt' ? A : part === 'news' ? B : A + B;
}
const NCHIPS = [['all','전체'],['me','내 소식'],['transfer','이적'],['rumor','이적설'],['match','경기'],['cup','대회'],['nat','대표팀'],['youth','유망주'],['season','시즌']];
function newsView() {
  const G = G0();
  const list = G.news.filter(n => S.nf==='all' || (S.nf==='me' ? n.me : n.type===S.nf));
  let html = '', last = -1;
  for (const n of list.slice(0,70)) { if (n.d!==last) { html += `<div class="dh">${Core.fmtDate(n.d)}</div>`; last = n.d; } html += `<div class="news ${n.big?'big':''} ${n.me?'mine':''}" data-act="news" data-id="${G.news.indexOf(n)}"><span class="nic">${NEWS_IC[n.type]||''}</span><span>${esc(n.text)}</span><span class="chev">›</span></div>`; }
  return `<div class="top"><div class="ttl">뉴스</div></div><div class="chips">${NCHIPS.map(([i,n])=>`<button class="chip ${S.nf===i?'on':''}" data-act="nf" data-id="${i}">${n}</button>`).join('')}</div><div class="body">${html||'<div class="dim">뉴스가 없습니다.</div>'}</div>`;
}
function tableView(lg) {
  const tb = Core.sortedTable(lg), m = Core.me();
  const rows = tb.map((id,i) => { const t = lg.table[id]; const sep = lg.spl && i===lg.spl.top.length ? `<tr><td colspan=6 class="sepr">하위 스플릿</td></tr>` : ''; return `${sep}<tr class="${id===m.club?'hl':''}"><td>${i+1}</td><td>${clubLink(id)}</td><td>${t.p}</td><td>${t.w}-${t.d}-${t.l}</td><td>${t.gf-t.ga>0?'+':''}${t.gf-t.ga}</td><td><b>${t.pts}</b></td></tr>`; }).join('');
  return `${lg.spl?'<div class="dim">상위 스플릿 진행 중 — 점수 승계</div>':''}<table class="tb"><tr><th>#</th><th>팀</th><th>경기</th><th>승무패</th><th>득실</th><th>승점</th></tr>${rows}</table>`;
}
function pastView(lg, h, key) {
  const m = Core.me();
  if (key==='table' || key==='team') {
    const rows = h.table.map((r,i) => `<tr class="${r[0]===m.club?'hl':''}"><td>${i+1}</td><td>${clubLink(r[0])}</td>${r.length>2?`<td>${r[2]+r[3]+r[4]}</td><td>${r[2]}-${r[3]}-${r[4]}</td><td>${r[5]-r[6]>0?'+':''}${r[5]-r[6]}</td>`:'<td></td><td></td><td></td>'}<td><b>${r[1]}</b></td></tr>`).join('');
    return `<table class="tb"><tr><th>#</th><th>팀</th><th>경기</th><th>승무패</th><th>득실</th><th>승점</th></tr>${rows}</table>`;
  }
  const arr = h[key==='g'?'sc':key] || [], lab = {g:IC.ball+' 골',as:IC.boot+' 도움',rt:IC.star+' 평점'}[key];
  const rows = arr.map((r,i) => `<tr><td>${i+1}</td><td>${esc(r[0])}</td><td>${clubLink(r[1])}</td><td><b>${key==='rt'?f1(r[2]):r[2]}</b></td></tr>`).join('');
  return `<table class="tb"><tr><th>#</th><th>선수</th><th>팀</th><th>${lab}</th></tr>${rows || '<tr><td colspan=4 class="dim">기록 없음 (이전 버전 저장분)</td></tr>'}</table>`;
}
function listView(lg, key) {
  const arr = key==='rt' ? Core.ratingList(lg,20,Math.max(3,Math.floor(lg.ptr/3))) : Core.topList(lg,key,20);
  const rows = arr.map((p,i) => `<tr><td>${i+1}</td><td>${pLink(p)}</td><td>${clubLink(p.club)}</td><td><b>${key==='rt'?f1(p.st.rs/p.st.a):p.st[key]}</b></td></tr>`).join('');
  return `<table class="tb"><tr><th>#</th><th>선수</th><th>팀</th><th>${{g:IC.ball+' 골',as:IC.boot+' 도움',rt:IC.star+' 평점'}[key]}</th></tr>${rows || '<tr><td colspan=4 class="dim">기록 없음</td></tr>'}</table>`;
}
const DIVN = (l) => l.tier===1 ? '1부' : l.tier===2 ? '2부' : l.tier==='Y' ? (l.cc==='KOR'?'고교·유스':'유스') : '대학';
function tieRow(t) {
  const legs = t.legs.map(L => L ? (L.h===t.a ? `${L.gh}-${L.ga}` : `${L.ga}-${L.gh}`) : '-').join(', ');
  const st = t.w===null ? (t.legs.length ? legs : '예정') : `${t.sa}-${t.sb}${t.n>1?` (${legs})`:''}${t.pen?' 승부차기':''}`;
  return `<div class="tie"><div class="${t.w===t.a?'w':''}">${clubLink(t.a)}</div><div class="dim">${st}</div><div class="${t.w===t.b?'w':''}" style="text-align:right">${clubLink(t.b)}</div></div>`;
}
function compView() {
  const G = G0(); const list = G.comps.filter(c => c.kind!=='po' || c.stage!=='END');
  if (!list.length) return '<div class="dim">진행 중인 대회가 없습니다.</div>';
  if (!S.cv || !list.some(c=>c.id===S.cv)) S.cv = list[0].id;
  const comp = list.find(c=>c.id===S.cv);
  let h = `<div class="chips">${list.map(c=>`<button class="chip s ${S.cv===c.id?'on':''}" data-act="cv" data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div>`;
  h += `<div class="card"><div class="row"><b>${esc(comp.name)}</b><span class="tag">${esc(comp.season)}</span></div>${comp.win!==null?`<div>우승 ${clubLink(comp.win)}</div>`:`<div class="dim">현재: ${esc(comp.rl||'')}</div>`}</div>`;
  if ((comp.kind==='cont' || comp.kind==='nc') && comp.groups.length) h += comp.groups.map((g,i) => { const tb = g.teams.slice().sort((x,y)=>{ const a=g.table[x], b=g.table[y]; return (b.pts-a.pts)||((b.gf-b.ga)-(a.gf-a.ga))||(b.gf-a.gf); }); return `<div class="sec">${String.fromCharCode(65+i)}조</div><table class="tb"><tr><th></th><th>팀</th><th>경기</th><th>득실</th><th>승점</th></tr>${tb.map((id,k)=>`<tr class="${id===Core.me().club?'hl':''}"><td>${k+1}</td><td>${clubLink(id)}</td><td>${g.table[id].p}</td><td>${g.table[id].gf-g.table[id].ga}</td><td><b>${g.table[id].pts}</b></td></tr>`).join('')}</table>`; }).join('');
  if (comp.ties.length) h += `<div class="sec">${esc(comp.rl)}</div>` + comp.ties.map(tieRow).join('');
  const sc = Object.keys(comp.sc).map(id => [G.players[id], comp.sc[id]]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1]).slice(0,8);
  if (sc.length) h += `<div class="sec">득점 순위</div><table class="tb">${sc.map(([p,g],i)=>`<tr><td>${i+1}</td><td>${pLink(p)}</td><td>${clubLink(p.club)}</td><td><b>${g}</b></td></tr>`).join('')}</table>`;
  const hist = G.compHist.filter(x=>x.id===comp.id).slice(-6).reverse();
  if (hist.length) h += `<div class="sec">역대 우승</div>` + hist.map(x=>`<div class="li"><span class="dim">${esc(x.season)}</span> ${clubLink(x.champ)}</div>`).join('');
  return h;
}
function natView() {
  const G = G0(), m = Core.me(), nat = m.nat;
  const pl = Object.values(G.players).filter(p => p.nat===nat && !p.retired && p.club!==null && p.age>=17).sort((a,b)=>b.ovr-a.ovr).slice(0,16);
  const now = G.day, y = Core.dateOf(now).y; let next = null;
  for (const yy of [y, y+1]) for (const [mo,d] of Core.NT_WIN) { const dd = Core.dayOf(yy,mo,d); if (dd > now && (next===null || dd < next)) next = dd; }
  const log = G.ntLog.slice(0,8).map(x=>`<div class="li">${esc(x)}</div>`).join('') || '<div class="dim">아직 A매치가 없습니다.</div>';
  const rec = m.nst.a>0 ? `대표팀 ${m.nst.a}경기 ${m.nst.g}골` : '대표팀 경기 기록 없음';
  return `<div class="card"><div class="row"><b>${Core.NATK(nat)} 대표팀</b><span class="tag">${m.callup?m.callup.name+' 소집':'소집 대기'}</span></div><div class="dim">${rec}${next?` · 다음 소집 ${Core.fmtDate(next)}`:''}</div><div class="dim">U15·U17·U20·U23·A대표 — 활약과 종합 능력치가 상위권이면 자동으로 소집됩니다.</div></div>
  <div class="sec">${Core.NATK(nat)} 선수 상위 16 (A대표 후보)</div><table class="tb"><tr><th>선수</th><th>팀</th><th>나이</th><th>종합</th></tr>${pl.map(p=>`<tr><td>${pLink(p)}</td><td>${clubLink(p.club)}</td><td>${p.age}</td><td>${p.ovr}</td></tr>`).join('')}</table>
  ${ntQView(nat)}<div class="sec">최근 대표팀 결과</div><div class="card">${log}</div>`;
}
function ntQView(nat) {                                                                        // 국가대항전: 다음 본선 · 예선 순위 · 대표팀 커리어
  const nx = Core.ntNext(), cf = Core.confOf(nat), m = Core.me(), T = G0().ntTour;
  const title = nx.wc ? `${nx.y} 월드컵` : `${nx.y} ${Core.NC_NAME[cf] || '대륙컵'}`;
  const tb = Core.qTable(cf), rows = tb.slice(0, 10).map((r, i) => `<tr class="${r.nat === nat ? 'hl' : ''}"><td>${i + 1}</td><td>${esc(Core.NATK(r.nat))}</td><td>${r.p}</td><td>${r.w}-${r.d}-${r.l}</td><td><b>${r.pts}</b></td></tr>`).join('');
  const now = T ? `<div class="card gl"><b>🏆 ${T.y} ${T.wc ? '월드컵' : '대륙컵'} 진행 중</b><div class="dim">'대회' 탭에서 조별리그·토너먼트를 볼 수 있습니다.</div></div>` : '';
  const hist = (m.ntHist || []).slice(-5).reverse().map(h => `<div class="li dim">${h[0]} ${esc(h[1])} — <b>${esc(h[2])}</b></div>`).join('');
  return `${now}<div class="sec">${esc(title)} ${T ? '' : '예선'} <span class="dim">(${nx.y}년 6월 본선 · A매치 기간 같은 대륙끼리 예선)</span></div>${rows ? `<table class="tb"><tr><th>#</th><th>나라</th><th>경기</th><th>승무패</th><th>승점</th></tr>${rows}</table>` : '<div class="dim">아직 예선 경기가 없습니다.</div>'}${hist ? `<div class="sec">내 국가대항전 기록</div><div class="card">${hist}</div>` : ''}`;
}
function leagueView() {
  if (G0().wc) return wcView();   /* 월드컵 모드엔 리그가 없음: 대진 화면으로 */
  const G = G0(), me = Core.me(), mc = Core.clubOf(me.club);
  if (!S.lc) S.lc = mc.cc || G.sel[0];
  const ctop = G.sel.map(c=>`<button class="chip ${S.lc===c?'on':''}" data-act="lc" data-id="${c}">${CO[c].name}</button>`).join('') + `<button class="chip ${S.lc==='_C'?'on':''}" data-act="lc" data-id="_C">대회</button><button class="chip ${S.lc==='_N'?'on':''}" data-act="lc" data-id="_N">대표팀</button><button class="chip ${S.lc==='_H'?'on':''}" data-act="lc" data-id="_H">🏛 명예의 전당</button>`;
  let inner = '', sub = '', head = '';
  if (S.lc==='_C') inner = compView();
  else if (S.lc==='_N') inner = natView();
  else if (S.lc==='_H') inner = hallView();
  else {
    const TO = { 1:0, 2:1, U:2, Y:3 };
    const lgs = G.leagues.filter(l=>l.cc===S.lc).slice().sort((a,b) => (TO[a.tier] ?? 9) - (TO[b.tier] ?? 9));
    if (!lgs.length) S.lc = G.sel[0];
    if (!S.ld || !lgs.some(l=>l.id===S.ld)) S.ld = (lgs.find(l=>l.tier===1)||lgs[0]).id;
    const lg = Core.leagueOf(S.ld); const lts = [['table','순위'],['team','팀 기록'],['g',IC.ball+' 득점'],['as',IC.boot+' 도움'],['rt',IC.star+' 평점'],['hist','역대']];
    sub = `<div class="chips">${lgs.map(l=>`<button class="chip s ${S.ld===l.id?'on':''}" data-act="ld" data-id="${l.id}">${DIVN(l)}</button>`).join('')}</div><div class="chips">${lts.map(([i,n])=>`<button class="chip s ${S.lt===i?'on':''}" data-act="lt" data-id="${i}">${n}</button>`).join('')}</div>`;
    if (S.sea != null && !lg.hist[S.sea]) S.sea = null;
    const hs = lg.hist.length && S.lt!=='hist' ? `<div class="chips">${['이번 시즌'].concat(lg.hist.map(h=>h.season)).map((n,i)=>`<button class="chip s ${(S.sea==null?(!S.seaUser && S.lt!=='hist' && Object.values(lg.table||{}).every(t=>!t.p) ? lg.hist.length : 0):S.sea+1)===i?'on':''}" data-act="lsea" data-id="${i-1}">${n}</button>`).join('')}</div>` : '';
    sub += hs;
    const fresh = lg.hist.length && Object.values(lg.table || {}).every(t => !t.p), autoPast = S.sea == null && !S.seaUser && fresh && S.lt!=='hist';
    const past = S.sea != null && S.lt!=='hist' ? lg.hist[S.sea] : autoPast ? lg.hist[lg.hist.length - 1] : null;
    inner = past ? pastView(lg, past, S.lt) : S.lt==='table' ? cols(tableView(lg), lgSide(lg)) : S.lt==='team' ? teamView(lg) : S.lt==='hist' ? (lg.hist.length ? lg.hist.map((h,i)=>[h,i]).reverse().map(([h,i]) => `<div class="card" data-act="lsea" data-id="${i}" style="cursor:pointer"><b>${h.season}</b> 우승 ${clubLink(h.champ)} <span class="dim" style="float:right">상세 ›</span><div class="dim">${h.top?`득점왕 ${esc(h.top[0])} ${h.top[1]}골`:''}${h.mvp?` · ${IC.crown} MVP ${esc(h.mvp[0])}`:''}${h.aw && h.aw.young?` · 🌱 영플레이어 ${esc(h.aw.young[0])}`:''}${h.aw && h.aw.ast?` · 🅰 도움왕 ${esc(h.aw.ast[0])}`:''}</div>${h.aw && h.aw.b11 && h.aw.b11.length ? `<div class="dim s11">베스트11: ${h.aw.b11.map(r => esc(r[0])).join(', ')}</div>` : ''}</div>`).join('') : '<div class="dim">아직 끝난 시즌이 없습니다.</div>') : listView(lg, S.lt);
    head = past ? `<div class="dim">${autoPast ? '새 시즌 개막 전 · ' : ''}${CO[lg.cc] ? CO[lg.cc].name + ' ' + DIVN(lg) : lg.name} · ${past.season} 시즌 최종${past.n?` · ${past.n}경기`:''}</div>` : `<div class="dim">${CO[lg.cc] ? CO[lg.cc].name + ' ' + DIVN(lg) : lg.name} · ${Math.min(lg.ptr,lg.rd.length)}/${lg.rd.length}라운드</div>`;
  }
  return `<div class="top"><div class="ttl">순위·대회</div>${head}</div><div class="chips">${ctop}</div>${sub}<div class="body">${inner}</div>`;
}
function lgSide(lg) {                                                                     // 순위표 옆: 최근 결과 · 다음 라운드
  const G = G0(), my = Core.me() ? Core.me().club : -1, nm = (id) => { const x = Core.clubOf(id); return x ? x.name : '-'; };
  const row = (h, a, mid) => `<div class="wres ${h === my || a === my ? 'me' : ''}"><span class="wt">${clubLink(h)}</span><b>${mid}</b><span class="wt r">${clubLink(a)}</span></div>`;
  const rs = lgResults(lg).slice(0, 12), played = (x) => { const q = G.lastRes[x[0]]; return q && q.day === x[2]; };
  let nx = []; for (let p = lg.ptr; p < lg.rd.length && !nx.length; p++) { const r = lg.rd[p]; nx = r.ms.map(([h, a], i) => [h, a, r.day + (i % 2)]).filter(x => x[2] >= G.day && !played(x)); }
  return (rs.length ? `<div class="sec">최근 결과 <span class="dim">${Core.fmtDate(rs[0].day).slice(5, 10)}</span></div><div class="card wcard">${rs.map(x => row(x.h, x.a, x.gh + ' : ' + x.ga)).join('')}</div>` : '')
    + (nx.length ? `<div class="sec">다음 라운드 <span class="dim">${Core.fmtDate(nx[0][2]).slice(5, 10)}</span></div><div class="card wcard">${nx.map(x => row(x[0], x[1], 'vs')).join('')}</div>` : '');
}
function attrBars(p) { const keys = p.sub==='GK' ? ['REF','HAN','KIC','AER','DEC'] : Object.keys(p.a); return `<div class="attrs">${keys.map(k => `<div class="at"><span>${AT_KO[k]||k}</span><i><b style="width:${p.a[k]}%;background:${p.a[k]>=75?'#C6F36B':p.a[k]>=55?'#6FBF8A':'#7A8F82'}"></b></i><em>${p.a[k]}</em></div>`).join('')}</div>`; }
function histTable(p) {
  const rows = p.hist.slice(p.me?0:-15).slice().reverse();
  const cup = (a,g) => a ? `${a}-${g}` : '';
  const cur = (p.st.a>0||p.cst.a>0) ? `<tr class="hl"><td>진행중</td><td>${clubLink(p.club)}</td><td>${p.st.a}</td><td>${p.st.g}</td><td>${p.st.as}</td><td>${p.st.a?f1(p.st.rs/p.st.a):'-'}</td><td>${cup(p.cst.a,p.cst.g)}</td></tr>` : '';
  const tot = p.hist.reduce((a,h)=>[a[0]+h[3],a[1]+h[5],a[2]+h[6]],[p.st.a,p.st.g,p.st.as]);
  return `<table class="tb"><tr><th>시즌</th><th>팀</th><th>출전</th><th>${IC.ball}</th><th>${IC.boot}</th><th>${IC.star}</th><th>컵</th></tr>${cur}${rows.map(h=>`<tr><td>${h[0]}</td><td>${clubLink(h[1])}<div class="dim s9">${esc(lgName(h[2]))}</div></td><td>${h[3]}</td><td>${h[5]}</td><td>${h[6]}</td><td>${h[7]?f1(h[7]):'-'}</td><td>${cup(h[11]||0,h[12]||0)}</td></tr>`).join('')}<tr class="sum"><td colspan=2>통산${p.me?'':' (표시 구간)'}</td><td>${tot[0]}</td><td>${tot[1]}</td><td>${tot[2]}</td><td></td><td></td></tr></table>${(!p.me && p.hist.length>15)?'<div class="dim">최근 15시즌만 표시됩니다.</div>':''}<div class="dim">컵 = 컵·대륙대회 출전-골</div>`;
}
function xferList(p) { if (!p.xfers||!p.xfers.length) return ''; return `<div class="sec">이적 이력</div><div class="card">${p.xfers.slice().reverse().map(x=>`<div class="li"><span class="dim">${Core.fmtDate(x[0]).slice(0,10)}</span> ${x[1]!==null?esc(Core.clubOf(x[1]).name):'자유계약'} → ${esc(Core.clubOf(x[2]).name)} ${x[3]>0?`<span class="dim">(${x[3]}억)</span>`:''}</div>`).join('')}</div>`; }
function profileHTML(p, extra) {                                                     // extra가 있으면(내 선수) 세 칸: 프로필·추가 정보 / 기록 / 능력치
  const c = p.club!==null ? Core.clubOf(p.club) : null;
  const head = p.me ? mySprite(56) : `<span class="spr" style="width:56px;height:119px;background-image:url(${sprite(lookOf(p),c?(p.sub==='GK'?gkKitFor(c):[c.col,c.col2]):null)})"></span>`;
  const nt = p.nst && p.nst.a>0 ? `<span class="tag">대표 ${p.nst.a}경기 ${p.nst.g}골</span>` : '';
  const ph = `<div class="prof">${head}<div><div class="ttl">${esc(p.name)} <button class="btn sm sec" data-act="rnopen" data-id="p:${p.id}" aria-label="이름 변경">✏</button></div><div class="dim">${Core.POS_KO[p.sub]} · ${p.age}세 · ${Core.NATK(p.nat)} · ${c?esc(c.name):'무소속'}</div><div class="row g8" style="flex-wrap:wrap"><span class="tag">종합 ${p.ovr}</span>${p.me?`<span class="tag">잠재 ${p.pot}</span>`:''}<span class="tag">계약 ${p.ct.until}</span>${nt}</div>${p.inj>0?`<div class="dim" style="color:#FFB27A">부상 ${p.inj}일</div>`:''}</div></div>`, hs = `<div class="sec">시즌별 기록</div><div class="tbw">${histTable(p)}</div>${xferList(p)}`, at = `<div class="sec">능력치</div>${attrBars(p)}`;
  return extra != null ? cols3(ph + extra, hs, at) : ph + cols(hs, at);
}
const ME_TABS = [['prof','프로필'],['grow','성장'],['auto','경기 자동'],['fin','재정'],['ach','업적·면담']];
/* 12/07 시안 A: 경기 선택 자동(정해 둔 비율대로). 기기 안 localStorage bfm_mePlan 에만 저장 */
const PLAN_SL = [['fin','슈팅'],['drib','드리블'],['pass','짧은 패스'],['thru','침투 패스'],['cross','크로스'],['long','롱패스·중거리'],['def','수비 가담'],['sk','특별 기술']];
const PLAN_PRE = { gs: ['골잡이', { fin: 90, drib: 45, pass: 30, thru: 60, cross: 20, long: 35, def: 15, sk: 40, safe: 50 }], wg: ['윙어', { fin: 55, drib: 80, pass: 40, thru: 45, cross: 85, long: 25, def: 30, sk: 70, safe: 50 }], pm: ['플레이메이커', { fin: 35, drib: 45, pass: 85, thru: 80, cross: 40, long: 55, def: 40, sk: 40, safe: 50 }], df: ['수비형', { fin: 15, drib: 20, pass: 70, thru: 25, cross: 20, long: 45, def: 90, sk: 10, safe: 60 }], sf: ['안전하게', { fin: 50, drib: 50, pass: 50, thru: 50, cross: 50, long: 50, def: 50, sk: 30, safe: 90 }] };
function planGet() { let p = null; try { p = JSON.parse(localStorage.getItem('bfm_mePlan') || 'null'); } catch (e) {} const d = { on: false, live: false, pre: '', safe: 50 }; PLAN_SL.forEach(([k]) => d[k] = 50); if (!p || typeof p !== 'object') return d; Object.keys(d).forEach(k => { if (p[k] != null) d[k] = typeof d[k] === 'number' ? Math.max(0, Math.min(100, Math.round(+p[k]) || 0)) : p[k]; }); d.on = !!p.on; d.live = !!p.live; return d; }
function planSet(p) { try { localStorage.setItem('bfm_mePlan', JSON.stringify(p)); } catch (e) {} }
function planCan() { return IAPX.premium() || IAPX.trialLeft() > 0; }
function planLock() {                                                                       // 12/08 프리미엄 안내줄(무료판). 산 사람에겐 안 보임
  if (IAPX.premium()) return '';
  const tl = IAPX.trialLeft();
  return `<div class="card gl"><div class="row"><b>프리미엄 기능</b><button class="btn sm" data-act="shop0" data-id="pm">프리미엄 보기</button></div><div class="dim">${tl > 0 ? `무료 체험 ${tl}경기 남음 — 켜고 경기를 하면 한 경기씩 줄어요.` : '무료 체험이 끝났습니다. 막대는 그대로 저장되어 있어요. 꺼 두면 기본 자동(가장 안전한 선택)으로 계속 무료입니다.'}</div></div>`;
}
function planCard() {
  { const p0 = planGet(); if (p0.on && !planCan() && !S.matchOpen) { p0.on = false; p0.live = false; planSet(p0); } }   // 체험 끝: 스위치만 끔(막대 값은 남김)
  const p = planGet(), sw = (act, on) => `<button class="plsw ${on ? 'on' : ''}" data-act="${act}" aria-pressed="${on}"><i></i></button>`;
  const pre = Object.keys(PLAN_PRE).map(k => `<button class="chip ${p.pre === k ? 'on' : ''}" data-act="plpre" data-id="${k}">${PLAN_PRE[k][0]}</button>`).join('');
  const sl = PLAN_SL.map(([k, n]) => `<label class="plsl"><span>${n}</span><input type="range" class="plr" data-k="${k}" min="0" max="100" step="5" value="${p[k]}"${p.on ? '' : ' disabled'}><b>${p[k]}</b></label>`).join('');
  return `<div class="sec">경기 선택 자동</div>${planLock()}<div class="card"><div class="row"><b>경기 선택 자동</b>${sw('plon', p.on)}</div><div class="dim">결과만 보기·빨리 넘기기에서 선택 장면이 오면 아래 비율대로 알아서 골라요.</div><div class="row" style="margin-top:8px"><span>경기를 볼 때도 창 없이 자동으로</span>${sw('pllive', p.on && p.live)}</div><div class="chips w" style="margin-top:8px">${pre}</div></div>
<div class="card ${p.on ? '' : 'pldim'}"><div class="dim">선택 장면이 뜨면 아래 비율대로 골라요(0이면 거의 안 고름)</div>${sl}<div class="dim" style="margin-top:6px">비율이 높을수록 그 플레이를 자주 골라요. 같은 플레이라도 잘 될 것 같은 장면에서 더 자주 써요. 특별 기술은 능력치로 열린 것만 써요.</div></div>`;
}
function subChips(cur, tabs, act) { return `<div class="chips">${tabs.map(([i,n])=>`<button class="chip ${cur===i?'on':''}" data-act="${act}" data-id="${i}">${n}</button>`).join('')}</div>`; }
function meView() {
  const m = Core.me(), tr = Core.TRAITS[m.trait] || Core.TRAITS.grinder; let body = '';
  const pf = (m.prefs||[]).map(x => (Core.PREFS[x]||{}).n).filter(Boolean);
  if (S.mt==='prof') body = profileHTML(m, `${m.age >= 32 ? `<div class="card"><div class="row"><b>현역 은퇴</b><button class="btn sm sec" data-act="retire">은퇴하기</button></div><div class="dim">은퇴하면 명예의 전당에 오르고, 같은 세계에서 감독으로 이어서 할 수 있습니다.</div></div>` : ''}${(m.b11n || 0) ? `<div class="card"><b>⭐ 시즌 베스트11 ${m.b11n}회</b></div>` : ''}${(m.awards || []).length ? `<div class="card"><b>🏆 수상 경력</b>${m.awards.slice().reverse().map(a => `<div class="li dim">${esc(a[0])} ${esc(a[1])} — <b>${esc(a[2])}</b></div>`).join('')}</div>` : ''}<div class="card"><div class="row"><b>신체·성향</b><span class="tag">${tr.n}</span></div><div class="dim">키 ${m.h||178}cm · 선호 플레이: ${pf.length?pf.join(', '):'없음'}</div><div class="dim">${tr.d}</div></div>`);
  else if (S.mt==='grow') body = cols3(`${growCard(m)}${potCard(m)}`, `${roleCard(m)}${mentorCard(m)}`, rivalCard(m));
  else if (S.mt==='auto') body = planCard();
  else if (S.mt==='fin') body = finCard(m);
  else body = cols(achCard(m), meetLogCard(m));
  return `<div class="top"><div class="ttl">내 선수</div></div>${subChips(S.mt, ME_TABS, 'mt')}<div class="body">${body}</div>`;
}
function growCard(m) {                                                                      // 성장 그래프: 월별 종합 능력치 + 처음 대비 많이 오른 능력치
  try { Core.ovrSnap(m); } catch (e) {}
  const h = (m.ovrH || []).slice(); if (h.length < 2) return `<div class="sec">성장 그래프</div><div class="card dim">한 달이 지나면 성장 기록이 쌓이기 시작합니다. (현재 종합 ${m.ovr})</div>`;
  const d0 = h[0][0], d1 = Math.max(d0 + 1, h[h.length - 1][0]), vmin = Math.min(...h.map(x => x[1])), vmax = Math.max(...h.map(x => x[1])), span = Math.max(8, vmax - vmin), lo = Math.max(0, vmin - Math.ceil(span * 0.25)), hi = Math.min(99, Math.max(vmax + Math.ceil(span * 0.25), (m.pot || 0) <= vmax + span ? (m.pot || 0) + 1 : 0));
  const X = d => 8 + (d - d0) / (d1 - d0) * 88, Y = v => 56 - (v - lo) / Math.max(1, hi - lo) * 50;
  const pts = h.map(x => `${X(x[0]).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(' ');
  const yrs = []; { let py = null; h.forEach(x => { const y = Core.dateOf ? Core.dateOf(x[0]).y : null; if (y != null && y !== py) { yrs.push([x[0], y]); py = y; } }); }
  const potY = m.pot && m.pot <= hi ? Y(m.pot) : null;
  const svg = `<svg viewBox="0 0 100 64" class="gchart" preserveAspectRatio="none" style="width:100%;height:150px;background:var(--c2,#14241a);border-radius:10px"><g stroke="#ffffff" stroke-opacity=".12" stroke-width=".3">${[0, 1, 2, 3].map(i => `<line x1="8" x2="98" y1="${6 + i * 16.67}" y2="${6 + i * 16.67}"/>`).join('')}</g>${potY == null && m.pot ? `<text x="97" y="9" font-size="3.2" fill="#FFB27A" text-anchor="end">잠재력 ${m.pot} ↑</text>` : ''}${potY != null ? `<line x1="8" x2="98" y1="${potY.toFixed(1)}" y2="${potY.toFixed(1)}" stroke="#FFB27A" stroke-width=".4" stroke-dasharray="1.5 1.2"/><text x="97" y="${(potY - 1.2).toFixed(1)}" font-size="3.2" fill="#FFB27A" text-anchor="end">잠재력 ${m.pot}</text>` : ''}<polyline points="${pts}" fill="none" stroke="#C6F36B" stroke-width=".9" stroke-linejoin="round"/>${h.length < 40 ? h.map(x => `<circle cx="${X(x[0]).toFixed(1)}" cy="${Y(x[1]).toFixed(1)}" r=".9" fill="#C6F36B"/>`).join('') : ''}<text x="1" y="${(Y(hi) + 3).toFixed(1)}" font-size="3.2" fill="#9fb3a6">${hi}</text><text x="1" y="${Y(lo).toFixed(1)}" font-size="3.2" fill="#9fb3a6">${lo}</text>${yrs.map(([d, y]) => `<text x="${X(d).toFixed(1)}" y="63" font-size="3" fill="#9fb3a6">${y}</text>`).join('')}</svg>`;
  const a0 = m.a0 || {}, ups = Object.keys(m.a || {}).map(k => [k, (m.a[k] || 0) - (a0[k] == null ? m.a[k] : a0[k])]).filter(x => x[1] !== 0).sort((a, b) => b[1] - a[1]);
  const chip = ([k, v]) => `<span class="tag ${v < 0 ? 'warn' : ''}">${AT_KO[k] || k} ${v > 0 ? '+' : ''}${v}</span>`;
  return `<div class="sec">성장 그래프</div><div class="card">${svg}<div class="dim" style="margin-top:6px">시작 ${h[0][1]} → 현재 ${m.ovr} (${m.ovr - h[0][1] >= 0 ? '+' : ''}${m.ovr - h[0][1]})</div>${ups.length ? `<div class="dim" style="margin-top:6px">가장 많이 오른 능력치</div><div class="row g8 wrapx">${ups.slice(0, 5).map(chip).join('')}</div>${ups.filter(x => x[1] < 0).length ? `<div class="dim" style="margin-top:6px">떨어진 능력치</div><div class="row g8 wrapx">${ups.filter(x => x[1] < 0).slice(-3).map(chip).join('')}</div>` : ''}` : ''}</div>`;
}
function meetLogCard(m) {
  const l = (m.meetLog||[]).map(x=>`<div class="li"><span class="dim">${Core.fmtDate(x.d).slice(5,10)}</span> <b>${esc(x.title)}</b><div class="dim">나: ${esc(x.pick)}</div><div class="dim">감독: ${esc(x.resp)} (${x.fx})</div></div>`).join('') || '<div class="dim">아직 면담 기록이 없습니다.</div>';
  return `<div class="sec">감독 면담 기록</div><div class="card">${l}</div>`;
}
function meetModal() {
  const m = Core.me(), mt = m.meet; if (!mt) return '';
  const d = Core.MEET[mt.type];
  return `<div class="ttl">${esc(mt.title)}</div><div class="dim">${esc(Core.clubOf(m.club).name)} 감독 · ${esc(mt.coach)}</div><div class="card gl"><div>“${esc(mt.q)}”</div></div><div class="sec">어떻게 답할까?</div><div class="optsn">${d.opts.map((o,i)=>`<button class="opt" data-act="ma" data-id="${i}"><b>${esc(o.t)}</b></button>`).join('')}</div><div class="dim">감독의 성향에 따라 같은 답도 반응이 달라집니다.</div>`;
}
const CT_TABS = [['offer','제안·계약'],['market','이적시장'],['scout','스카우트 평가']];
function scoutView(m) {
  const sc = Core.scoutOf(m), stars = '★'.repeat(Math.floor(sc.stars)) + (sc.stars%1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(sc.stars));
  const fk = (k) => `${AT_KO[k]||k} ${m.a[k]}`;
  const gc = { S:'#FFE45C', A:'#C6F36B', 'B+':'#8EDB8A', B:'#9DB0A4', C:'#FFB27A', D:'#FF8A7A' }[sc.grade];
  const ints = sc.interest.map(x => `<div class="li">${clubLink(x.id)} <span class="tag">${x.lv}</span> <span class="dim">${lgName(Core.clubOf(x.id).lg)}</span></div>`).join('') || '<div class="dim">아직 관심을 보이는 구단이 없습니다.</div>';
  return `<div class="hcols"><div class="hcol"><div class="card gl"><div class="row"><b>스카우트 종합 평가</b><span class="dim">정확도 ${sc.unc<=2?'높음':sc.unc<=4?'보통':'낮음'} (인지도 ${Math.round(sc.fame)})</span></div><div class="tiles t3"><div class="tile"><div class="dim">현재 능력</div><div class="big" style="color:${gc}">${sc.grade}</div><div class="s">종합 ${m.ovr}</div></div><div class="tile"><div class="dim">성장 잠재력</div><div class="big">${stars}</div><div class="s">추정 ${sc.lo}~${sc.hi}</div></div><div class="tile"><div class="dim">시장 가치</div><div class="big">${sc.value}억</div><div class="s">원</div></div></div></div>
  <div class="sec">강점 · 약점</div><div class="card"><div class="dim">강점</div><div class="chips w">${sc.strong.map(k=>`<span class="tag">${fk(k)}</span>`).join('')}</div><div class="dim">약점</div><div class="chips w">${sc.weak.map(k=>`<span class="tag warn">${fk(k)}</span>`).join('')}</div></div>
  </div><div class="hcol"><div class="sec">스카우트 코멘트</div><div class="card">${sc.tips.map(t=>`<div class="li">• ${esc(t)}</div>`).join('')}</div>
  <div class="sec">관심을 보이는 구단</div><div class="card">${ints}<div class="dim">실제 제안은 이적 시장 기간에 구단 합의 후 도착합니다.</div></div></div></div>`;
}
function marketView(m) {
  const G = G0(), mi = Core.marketInfo(), c = Core.clubOf(m.club);
  const mt = G.news.filter(n=>n.type==='transfer').slice(0,12).map(n=>`<div class="news">${esc(n.text)}</div>`).join('');
  const fa = mi.fa.map(p => `<div class="li">${pLink(p)} <span class="dim">${Core.POS_KO[p.sub]} · ${p.age}세</span> <span class="tag">종합 ${p.ovr}</span></div>`).join('') || '<div class="dim">자유계약 선수가 없습니다.</div>';
  const contract = c.kind==='pro' ? (m.ct.until <= Core.dateOf(G.day).y + (Core.dateOf(G.day).m>=7?1:0) ? '계약 만료 임박 — 사전 협상(자유계약) 제안이 올 수 있습니다.' : `계약 ${m.ct.until}년까지 — 이적하려면 구단 합의 후 이적 시장에 합류합니다.`) : '프로 계약 전입니다.';
  return `<div class="hcols"><div class="hcol"><div class="card ${mi.open?'gl':''}"><div class="row"><b>이적 시장</b><span class="tag ${mi.open?'on':''}">${mi.open?'열려 있음':'마감'}</span></div><div class="dim">${mi.open?'지금은 이적이 가능한 기간입니다.':`다음 이적 시장까지 ${mi.days}일 (${Core.fmtDate(mi.next).slice(0,10)})`}</div><div class="dim">이적 기간: 1월~2월 중순, 7월~9월 초</div><div class="dim">${contract}</div></div>
  <div class="sec">자유계약(FA) 선수 <span class="dim">상위 10명</span></div><div class="card">${fa}</div>
  </div><div class="hcol"><div class="sec">최근 이적 소식</div>${mt||'<div class="dim">아직 소식이 없습니다.</div>'}</div></div>`;
}
function contractView() {
  const m = Core.me(), c = Core.clubOf(m.club), G = G0(); let body = '';
  const pro = c.kind==='pro';
  if (S.ct==='offer') {
    const msgs = G.inbox.slice(0,6).map(x=>`<div class="li"><span class="dim">${Core.fmtDate(x.d).slice(5,10)}</span> ${esc(x.text)}</div>`).join('') || '<div class="dim">받은 메시지가 없습니다.</div>';
    const ren = renCard(m, c);
    body = `<div class="card"><div class="row"><b>${crest(c,22)} ${esc(c.name)}</b><span class="dim">${lgName(c.lg)}</span></div><div class="dim">${pro?`계약 ${m.ct.until}년까지 · 주급 ${won(m.ct.wage)} (연봉 약 ${won(m.ct.wage*52)})`:`${Core.stageOf(c)} 과정 · 18세 졸업 시즌에 프로·대학 제안이 옵니다`}</div></div>${pendCard(m)}${ren}${m.offers.map(offerCard).join('') || '<div class="dim">받은 제안이 없습니다.</div>'}<div class="sec">받은 메시지</div><div class="card">${msgs}</div>`;
  } else if (S.ct==='market') body = marketView(m);
  else body = scoutView(m);
  return `<div class="top"><div class="ttl">이적</div></div>${subChips(S.ct, CT_TABS, 'ct')}<div class="body">${body}</div>`;
}
async function gzEnc(str) { const cs = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip')); const u = new Uint8Array(await new Response(cs).arrayBuffer()); let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return 'BFM1:' + btoa(b); }
async function gzDec(code) { if (!code.startsWith('BFM1:')) throw new Error('bad'); const bin = atob(code.slice(5)), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
const FS_OPT = [[0.9,'작게'],[1,'보통'],[1.15,'크게'],[1.3,'아주 크게']];
function engGet() { try { return localStorage.getItem('bfm_eng') === 'old' ? 'old' : 'ne'; } catch (e) { return 'ne'; } }   // 내 경기 결과 엔진(12/04 시험): 피치 엔진이 기본
function fsGet() { try { const v = +localStorage.getItem('bfm_fs'); if (FS_OPT.some(o => o[0] === v)) return v; } catch (e) {} return 1; }
function fsApply() { document.documentElement.style.setProperty('--fs', String(fsGet())); }
fsApply();

// ================= 소리 (WebAudio 합성 · 외부 파일 없음) =================
const SND = { ctx: null, master: null, fx: null, rev: null, sfx: true, bgm: true, tm: null, nx: 0, st: 0, nb: {}, amb: null };
(function () { try { SND.sfx = localStorage.getItem('bfm_sfx') !== '0'; SND.bgm = localStorage.getItem('bfm_bgm') !== '0'; } catch (e) {} })();
// ===== 소리: 파일 없이 기기에서 직접 합성(오프라인). 경기장 잔향 + 리미터 + 관중(웅성임·함성·탄식·박수·야유) + 실제 같은 휘슬·킥·골대·골망 =====
function sndCtx() {
  if (SND.ctx) return SND.ctx;
  try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; const c = SND.ctx = new AC();
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.25; lim.connect(c.destination);
    SND.master = c.createGain(); SND.master.gain.value = 0.6; SND.master.connect(lim);
    SND.fx = c.createGain(); SND.fx.gain.value = 1; SND.fx.connect(SND.master);
    try { const rv = c.createConvolver(), rg = c.createGain(); rv.buffer = sndIR(c, 1.9); rg.gain.value = 0.5; rv.connect(rg); rg.connect(SND.master); SND.rev = rv; } catch (e) { SND.rev = null; }
  } catch (e) { SND.ctx = null; }
  return SND.ctx;
}
function sndIR(c, dur) {                                                                    // 경기장 잔향(지붕·관중석에 부딪혀 퍼지는 울림)
  const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) { const x = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 2.4) * (i < c.sampleRate * 0.012 ? i / (c.sampleRate * 0.012) : 1); }
    for (const [ms, g] of [[23, 0.5], [41, 0.35], [67, 0.28], [97, 0.2]]) { const k = Math.floor(c.sampleRate * ms / 1000) + ch * 37; if (k < n) d[k] += g * (ch ? -1 : 1); } }
  return b;
}
function sndNoise(kind) {                                                                   // 잡음 버퍼(한 번 만들어 재사용): white / pink / babble(웅성임) / clap(박수)
  if (SND.nb[kind]) return SND.nb[kind];
  const c = SND.ctx, sr = c.sampleRate, len = kind === 'babble' ? 7 : kind === 'clap' ? 3 : 2.5, n = Math.floor(sr * len), b = c.createBuffer(kind === 'babble' || kind === 'clap' ? 2 : 1, n, sr);
  for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch);
    if (kind === 'white') for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    else if (kind === 'pink' || kind === 'babble') { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + w * 0.5362) * 0.11; }
      if (kind === 'babble') { const V = 26, env = new Float32Array(n); for (let v = 0; v < V; v++) { let t = Math.floor(Math.random() * sr * 0.3); const gv = 0.4 + Math.random() * 0.6;   // 여러 사람이 말하는 음절 리듬(초당 3~6음절)
          while (t < n) { const sl = Math.floor(sr * (0.09 + Math.random() * 0.16)), gap = Math.floor(sr * (Math.random() < 0.2 ? 0.4 + Math.random() * 0.8 : 0.03 + Math.random() * 0.08)); for (let k = 0; k < sl && t + k < n; k++) env[t + k] += gv * Math.sin(Math.PI * k / sl); t += sl + gap; } }
        let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, env[i]); for (let i = 0; i < n; i++) d[i] *= 0.35 + 0.65 * env[i] / (mx || 1);
        const fd = Math.floor(sr * 0.2); for (let i = 0; i < fd; i++) { const g = i / fd; d[i] = d[i] * g + d[n - fd + i] * (1 - g); } } }   // 이음매 없이 반복되게
    else if (kind === 'clap') { for (let i = 0; i < n; i++) d[i] = 0; const N = Math.floor(len * 90);   // 수십 명이 치는 박수
      for (let k = 0; k < N; k++) { const t0 = Math.floor(Math.random() * (n - sr * 0.03)), L = Math.floor(sr * (0.006 + Math.random() * 0.012)), g = 0.25 + Math.random() * 0.75; for (let j = 0; j < L; j++) d[t0 + j] += g * (Math.random() * 2 - 1) * Math.exp(-j / (L * 0.3)); }
      let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] /= (mx || 1) * 1.3; } }
  return (SND.nb[kind] = b);
}
function sndOut(node, dry, wet) { const c = SND.ctx; if (dry !== 0) { const g = c.createGain(); g.gain.value = dry == null ? 1 : dry; node.connect(g); g.connect(SND.fx); } if (wet && SND.rev) { const g = c.createGain(); g.gain.value = wet; node.connect(g); g.connect(SND.rev); } }
function sndNz(kind, t0, d, o) {                                                               // 걸러 낸 잡음 한 덩어리: o = { f, f2, q, type, vol, a(어택), r(잔향 보냄), pan, off(버퍼 시작) }
  const c = SND.ctx, src = c.createBufferSource(); src.buffer = sndNoise(kind); src.loop = true;
  const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t0); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + d); f.Q.value = o.q == null ? 0.8 : o.q;
  const g = c.createGain(), a = o.a == null ? 0.005 : o.a, v = o.vol || 0.2; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + a); if (o.hold) g.gain.setValueAtTime(v, t0 + a + o.hold); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  src.connect(f); f.connect(g); let out = g; if (o.pan != null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); out = p; }
  sndOut(out, o.dry, o.r); src.start(t0, o.off != null ? o.off : Math.random() * 2); src.stop(t0 + d + 0.05); return g;
}
function sndOsc(f, t0, d, o) {                                                                  // 짧은 음: o = { type, vol, f2, a, r }
  const c = SND.ctx, x = c.createOscillator(), g = c.createGain(); x.type = o.type || 'sine'; x.frequency.setValueAtTime(f, t0); if (o.f2) x.frequency.exponentialRampToValueAtTime(o.f2, t0 + d);
  const a = o.a == null ? 0.003 : o.a; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(o.vol || 0.1, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  x.connect(g); sndOut(g, o.dry, o.r); x.start(t0); x.stop(t0 + d + 0.05); return x;
}
function tone(f, t0, d, type, vol, fEnd, dest) {                                            // 메뉴 배경음악용(그대로)
  const c = SND.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
  if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, t0 + d);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g); g.connect(dest || SND.master); o.start(t0); o.stop(t0 + d + 0.03);
}
function sndWhistle(t0, segs) {                                                             // 주심 호루라기: 굴러가는 구슬 떨림(FM) + 숨소리
  const c = SND.ctx; let t = t0;
  for (const [d, gap] of segs) { const x = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(); x.type = 'sine'; x.frequency.value = 3050 + Math.random() * 120;
    m.type = 'sine'; m.frequency.value = 38 + Math.random() * 14; mg.gain.value = 210; m.connect(mg); mg.connect(x.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.018); g.gain.setValueAtTime(0.1, t + d - 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    x.connect(g); sndOut(g, 1, 0.35); x.start(t); m.start(t); x.stop(t + d + 0.05); m.stop(t + d + 0.05);
    sndNz('white', t, d, { type: 'highpass', f: 2600, q: 0.5, vol: 0.025, a: 0.01, hold: Math.max(0, d - 0.06) }); t += d + gap; }
}
function sndCrowdVowel(t0, d, v, o) {                                                       // 관중 목소리 덩어리: 모음 포먼트(오/아/에)로 걸러 낸 잡음 — 함성·탄식·야유의 재료
  const F = { oo: [320, 800], ah: [760, 1220], eh: [520, 1750], boo: [260, 620] }[v] || [600, 1100], k = o.shift || 1, V = (o.vol || 0.2) * 3.5;   // 좁은 대역이라 에너지가 작아 크게 키움
  sndNz('pink', t0, d, Object.assign({ f: F[0], f2: F[0] * k, q: 2.2, a: o.a || 0.25 }, o, { vol: V }));
  sndNz('pink', t0, d, Object.assign({ f: F[1], f2: F[1] * k, q: 2.6, a: o.a || 0.25 }, o, { vol: V * 0.6 }));
  sndNz('babble', t0, d, { f: (F[0] + F[1]) / 2, q: 0.6, vol: V * 0.45, a: o.a || 0.25, hold: o.hold, r: o.r, pan: o.pan });
}
function sndRoar(t0, d, vol, pan) {                                                         // 골 함성: 확 터졌다가 길게 이어지는 환호 + 박수
  sndCrowdVowel(t0, d, 'ah', { vol, a: 0.18, hold: d * 0.45, r: 0.5, pan, shift: 1.25 });
  sndCrowdVowel(t0 + 0.05, d * 0.9, 'eh', { vol: vol * 0.7, a: 0.25, hold: d * 0.35, r: 0.5, pan: pan == null ? null : -pan * 0.5 });
  sndNz('pink', t0, d, { f: 2400, q: 0.7, vol: vol * 1.2, a: 0.2, hold: d * 0.4, r: 0.4 });
  sndNz('clap', t0 + d * 0.35, d * 0.9, { type: 'highpass', f: 900, q: 0.4, vol: vol * 1.1, a: 0.4, hold: d * 0.3, r: 0.4 });
}
function sndKick(t0, p) {                                                                   // 킥: 공을 찬 둔탁한 소리(세기에 따라 패스·슛·롱볼)
  sndOsc(150 - p * 40, t0, 0.07 + p * 0.08, { f2: 48, vol: 0.18 + p * 0.32, r: 0.08 + p * 0.15 });
  sndNz('white', t0, 0.03 + p * 0.03, { f: 1800 - p * 500, q: 0.9, vol: 0.06 + p * 0.14, a: 0.001, r: 0.05 + p * 0.1 });
}
function sfx(n, x) {
  if (!SND.sfx) return; if (MV && (MV.skipping || MV.fast) && n !== 'whistleEnd' && n !== 'click') return; const c = sndCtx(); if (!c) return; try { if (c.state === 'suspended') c.resume(); const t = c.currentTime + 0.01;
    if (n === 'click') { sndOsc(880, t, 0.05, { f2: 640, vol: 0.05, dry: 1 }); sndNz('white', t, 0.015, { f: 3000, vol: 0.015, a: 0.001 }); }
    else if (n === 'kick') sndKick(t, x == null ? 0.3 : x);
    else if (n === 'shot') sndKick(t, 1);
    else if (n === 'head') { sndOsc(210, t, 0.07, { f2: 95, vol: 0.2, r: 0.08 }); sndNz('white', t, 0.03, { f: 700, vol: 0.08, a: 0.001 }); }
    else if (n === 'whistle') sndWhistle(t, [[0.32, 0]]);
    else if (n === 'whistleFoul') sndWhistle(t, [[0.42, 0]]);
    else if (n === 'whistleHalf') sndWhistle(t, [[0.32, 0.12], [0.75, 0]]);
    else if (n === 'whistleEnd') { sndWhistle(t, [[0.33, 0.12], [0.33, 0.12], [1.05, 0]]); sndRoar(t + 1.9, 3.2, 0.12); }
    else if (n === 'post') { for (const [f, d, v] of [[412, 1.1, 0.07], [1068, 0.9, 0.06], [1842, 0.7, 0.045], [2961, 0.5, 0.03], [4120, 0.35, 0.02]]) sndOsc(f, t, d, { vol: v, r: 0.3 }); sndKick(t, 0.4); sndCrowdVowel(t + 0.15, 1.7, 'oo', { vol: 0.16, a: 0.3, shift: 0.8, r: 0.4 }); }
    else if (n === 'miss') sndCrowdVowel(t, 1.6, 'oo', { vol: 0.15, a: 0.25, shift: 0.78, r: 0.4 });
    else if (n === 'save') { sndNz('white', t, 0.07, { f: 1300, q: 0.7, vol: 0.22, a: 0.001, r: 0.15 }); sndOsc(120, t, 0.09, { f2: 60, vol: 0.2 }); sndCrowdVowel(t + 0.1, 1.5, 'ah', { vol: 0.12, a: 0.2, shift: 0.85, r: 0.4 }); sndNz('clap', t + 0.5, 1.6, { type: 'highpass', f: 900, vol: 0.08, a: 0.3, r: 0.3 }); }
    else if (n === 'block') { sndOsc(130, t, 0.08, { f2: 70, vol: 0.2 }); sndNz('white', t, 0.04, { f: 900, vol: 0.1, a: 0.001 }); sndCrowdVowel(t + 0.1, 1.0, 'oo', { vol: 0.08, a: 0.2, shift: 0.85, r: 0.3 }); }
    else if (n === 'goalH') { sndNz('white', t, 0.45, { f: 3200, f2: 1400, q: 0.6, vol: 0.12, a: 0.01, r: 0.2 }); sndRoar(t + 0.05, 5.5, (x && x.big) ? 0.34 : 0.28, -0.1); }   // 홈 팀 골: 골망 + 경기장 전체 함성
    else if (n === 'goalA') { sndNz('white', t, 0.45, { f: 3200, f2: 1400, q: 0.6, vol: 0.12, a: 0.01, r: 0.2 }); sndRoar(t + 0.05, 3.6, 0.12, 0.7); sndCrowdVowel(t + 0.1, 2.0, 'oo', { vol: 0.12, a: 0.2, shift: 0.7, r: 0.4, pan: -0.3 }); }   // 원정 팀 골: 원정석만 환호 + 홈 관중 탄식
    else if (n === 'goal') sfx('goalH', x); else if (n === 'goalopp') sfx('goalA', x);
    else if (n === 'boo') { sndCrowdVowel(t, 2.2, 'boo', { vol: 0.13, a: 0.3, hold: 0.8, shift: 0.95, r: 0.4 }); }
    else if (n === 'card') { sndWhistle(t, [[0.42, 0]]); sndCrowdVowel(t + 0.4, 2.0, 'boo', { vol: x === 'r' ? 0.18 : 0.1, a: 0.3, hold: 0.6, r: 0.4 }); }
    else if (n === 'varNo') { sndCrowdVowel(t, 2.4, 'boo', { vol: 0.16, a: 0.2, hold: 0.8, r: 0.4 }); }
    else if (n === 'coin') { sndOsc(1319, t, 0.25, { vol: 0.05, r: 0.1 }); sndOsc(2637, t, 0.18, { vol: 0.02 }); sndOsc(1760, t + 0.08, 0.35, { vol: 0.05, r: 0.15 }); sndOsc(3520, t + 0.08, 0.25, { vol: 0.018 }); }
    else if (n === 'crowd') sndRoar(t, 3.2, 0.16);
    else if (n === 'trophy') { [[262, 0], [330, 0.14], [392, 0.28], [523, 0.42], [392, 0.7], [523, 0.84]].forEach(([f, dt]) => { for (const m of [1, 1.004, 2]) sndOsc(f * m, t + dt, 0.55, { type: 'sawtooth', vol: m === 2 ? 0.012 : 0.03, a: 0.03, r: 0.3 }); }); sndRoar(t + 0.4, 4, 0.2); }
  } catch (e) {}
}
// ---- 경기 내내 깔리는 관중 소리: 웅성임(반복 버퍼) + 공이 위험 지역에 가까울수록 커짐 + 가끔 박수 응원 ----
function sndAmb(M, dt) {
  if (!SND.sfx || !MV) return; const c = sndCtx(); if (!c || c.state !== 'running') { if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} } return; }
  let A = SND.amb;
  if (!A) { A = SND.amb = { lv: 0, t: 0, nxChant: c.currentTime + 25 + Math.random() * 20, last: 0 };
    A.g = c.createGain(); A.g.gain.value = 0.0001; sndOut(A.g, 1, 0.35);
    const s1 = c.createBufferSource(); s1.buffer = sndNoise('babble'); s1.loop = true; const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 650; f1.Q.value = 0.5; s1.connect(f1); f1.connect(A.g);
    const s2 = c.createBufferSource(); s2.buffer = sndNoise('pink'); s2.loop = true; const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 900; const g2 = c.createGain(); g2.gain.value = 0.5; s2.connect(f2); f2.connect(g2); g2.connect(A.g);
    A.f1 = f1; A.src = [s1, s2]; s1.start(); s2.start(c.currentTime, 1.1);
    A.wd = setInterval(() => { const B = SND.amb; if (!B) return; if (!SND.sfx || !MV || !S.matchOpen || document.visibilityState !== 'visible' || performance.now() - B.last > 700) sndAmbStop(); }, 300); }
  A.last = performance.now();
  let lv = (MV.big ? 0.15 : 0.11);                                                           // 기본 웅성임(빅매치는 더 큼)
  if (MV.min > 0 && !MV.over && !MV.htWait) { const p = MV.poss, b = MV.ball; if (p && b) { const d = p === 'm' ? dM_(M) : -dM_(M), u = d > 0 ? b.x : 100 - b.x; lv += clampN((u - 62) / 30, 0, 1) * 0.1; } if (MV.pg) lv += 0.06; if (MV.pen) lv *= 0.55; }   // 공격이 상대 박스로 갈수록 커지고, PK 순간엔 숨죽임
  if (MV.over || MV.htWait) lv *= 0.7; if (MV.setOpen || MV.exitAsk) lv *= 0.4;
  if (Math.abs(lv - A.lv) > 0.004) { A.lv = lv; A.g.gain.setTargetAtTime(lv, c.currentTime, 0.6); A.f1.frequency.setTargetAtTime(560 + lv * 1600, c.currentTime, 0.8); }
  if (!MV.over && !MV.pen && !MV.pg && !MV.htWait && MV.min > 0 && c.currentTime > A.nxChant) { A.nxChant = c.currentTime + 35 + Math.random() * 40; sndChant(c.currentTime + 0.05, MV.big ? 0.12 : 0.09); }
}
function sndChant(t0, v) {                                                                  // 홈 관중 박수 응원: 짝 짝 — 짝짝짝 — 헤이!
  const pat = [0, 0.5, 1.25, 1.5, 1.75], bar = 2.3;
  for (let r = 0; r < 3; r++) { for (const b of pat) sndNz('clap', t0 + r * bar + b, 0.16, { type: 'highpass', f: 1100, q: 0.5, vol: v, a: 0.004, r: 0.35, off: Math.random() * 2.5 });
    sndCrowdVowel(t0 + r * bar + 2.05, 0.32, 'eh', { vol: v * 0.9, a: 0.03, r: 0.4 }); }
}
function sndAmbStop() { const A = SND.amb; if (!A) return; SND.amb = null; clearInterval(A.wd); try { const c = SND.ctx; A.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.4); A.src.forEach(s => s.stop(c.currentTime + 2)); } catch (e) {} }
function sndMatch(M, dt) {                                                                  // 매 프레임: 관중 소리 + 킥·슛 결과에 맞춘 소리(장면과 같은 순간에)
  sndAmb(M, dt); if (!SND.sfx || !SND.ctx) return;
  const a = MV.act, la = SND.la;
  if (a !== la) { SND.la = a;
    if (la && la.k === 'shot') { const o = la.out; if (o === 'post') sfx('post'); else if (o === 'wide') sfx('miss'); else if (o === 'save') sfx('save'); else if (o === 'block') sfx('block'); }   // 슛이 도착한 순간의 결과음
    if (a && (a.k === 'pass' || a.k === 'shot') && a.from !== null) { if ((MV.bz || 0) > 1.1 || (a.h0 || 0) > 1) sfx('head'); else sfx(a.k === 'shot' ? 'shot' : 'kick', a.k === 'shot' ? 1 : clampN((a.sp || 40) / 70, 0.15, 0.75)); } }
  const rc = MV.refCard; if (rc && rc !== SND.lc) { SND.lc = rc; sfx('card', rc.c); }
}
// 메뉴 배경음악: 게임보이 같은 사각파 대신 부드러운 패드·일렉트릭 피아노·베이스(경기장 밖 라운지 느낌, 템포 92)
const BGM = { bpm: 92, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17]], root: 220 * Math.pow(2, 3 / 12),   // C장조: Cmaj7 · Am7 · Fmaj7 · G7
  mel: [[7, 2], null, [9, 1], [12, 1], null, [11, 2], null, [7, 1], [4, 2], null, [5, 1], [7, 1], null, [9, 2], null, null] };
const bgmHz = (st) => BGM.root * Math.pow(2, st / 12);
function bgmVoice(f, t, d, opt) {                                                         // 부드러운 소리 하나: 천천히 커졌다 줄어듦 + 저역 필터
  const c = SND.ctx, o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = opt.type || 'sine'; o.frequency.setValueAtTime(f, t); if (opt.det) o.detune.setValueAtTime(opt.det, t);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(opt.lp || 1800, t); const a = opt.a || 0.02, v = opt.vol || 0.02;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0.0001, t + a, (d - a) / (opt.k || 3));
  o.connect(lp); lp.connect(g); g.connect(SND.master); o.start(t); o.stop(t + d + 0.2); }
function bgmTick() {
  const c = SND.ctx; if (!c || !SND.bgm) return;
  if (S.matchOpen || document.visibilityState !== 'visible') { SND.nx = c.currentTime + 0.2; return; }
  if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
  const sp = 60 / BGM.bpm / 2;                                                            // 8분음표
  while (SND.nx < c.currentTime + 0.6) {
    const k = SND.st % 64, bar = Math.floor(k / 16) % 4, step = k % 16, ch = BGM.prog[bar], t = Math.max(SND.nx, c.currentTime + 0.02);
    if (step === 0) ch.forEach((n, z) => { bgmVoice(bgmHz(n), t, sp * 16, { type: 'sawtooth', vol: 0.0045, a: 0.9, lp: 900, det: z % 2 ? 7 : -7, k: 2 }); });   // 패드(코드)
    if (step === 0 || step === 10) bgmVoice(bgmHz(ch[0] - 24), t, sp * (step ? 6 : 10), { type: 'sine', vol: 0.05, a: 0.02, lp: 400, k: 3 });   // 베이스
    if (step % 4 === 2) bgmVoice(bgmHz(ch[1 + (step >> 2) % 3] + 12), t, sp * 3, { type: 'triangle', vol: 0.012, a: 0.01, lp: 2400, k: 4 });   // 피아노 화음 찍기
    const m = BGM.mel[step]; if (m && (SND.st >> 6) % 2 === 1) bgmVoice(bgmHz(m[0] + 12 + (bar === 2 ? 2 : 0)), t, sp * m[1] * 1.6, { type: 'sine', vol: 0.018, a: 0.01, lp: 3000, k: 4 });   // 멜로디(두 번째 바퀴부터)
    SND.nx += sp; SND.st++;
  }
}
function bgmApply() {
  if (SND.bgm) { const c = sndCtx(); if (!c) return; if (!SND.tm) { SND.nx = c.currentTime + 0.1; SND.tm = setInterval(bgmTick, 120); } }
  else if (SND.tm) { clearInterval(SND.tm); SND.tm = null; }
}
function sndSet(k, on) { SND[k] = on; try { localStorage.setItem('bfm_' + k, on ? '1' : '0'); } catch (e) {} if (k === 'bgm') bgmApply(); }
function settingsModal() {
  return `<div class="ttl">설정</div><div class="hcols c3"><div class="hcol"><div class="sec">언어</div><div class="row g8" data-noi18n style="flex-wrap:wrap">${(typeof L10N !== 'undefined' ? L10N.LANGS : [['ko', '한국어']]).map(([k, n]) => `<button class="chip ${typeof L10N !== 'undefined' && L10N.lang === k ? 'on' : ''}" data-act="langset" data-id="${k}">${n}</button>`).join('')}</div><div class="dim">처음에는 폰 언어를 따라갑니다. 바꾸면 앱이 다시 열립니다. 저장한 게임은 그대로입니다.</div><div class="sec" style="margin-top:10px">저장·불러오기</div><div class="dim">자동 저장은 매 진행마다 이뤄집니다. 칸에 따로 저장해 두면 되돌릴 수 있어요.</div>${slotRows(true)}</div><div class="hcol"><div class="sec">백업 코드</div><div class="dim">앱을 지우고 다시 설치할 때를 대비해 코드를 복사해 두세요(메모 앱 등에 붙여넣기). 새로 설치한 뒤 아래 칸에 붙여넣고 복원하면 이어서 할 수 있습니다.</div><textarea id="bkbox" rows="3" style="width:100%;background:#101814;color:#EAF1EC;border:1px solid #2A3A30;border-radius:10px;padding:8px;font-size:11px" placeholder="백업 코드"></textarea><div class="row g8"><button class="btn sec" data-act="bkcopy" style="flex:1">코드 복사</button><button class="btn sec" data-act="bkrestore" style="flex:1">코드로 복원</button></div><div class="sec">글자·버튼 크기</div><div class="row g8">${FS_OPT.map(([v,n])=>`<button class="btn ${fsGet()===v?'':'sec'}" data-act="fs" data-id="${v}" style="flex:1">${n}</button>`).join('')}</div><div class="dim">경기 화면 필드는 그대로, 메뉴·목록·버튼 크기만 바뀝니다.</div><div class="sec">소리</div><div class="row g8"><button class="btn ${SND.sfx?'':'sec'}" data-act="snd" data-id="sfx" style="flex:1">효과음 ${SND.sfx?'ON':'OFF'}</button><button class="btn ${SND.bgm?'':'sec'}" data-act="snd" data-id="bgm" style="flex:1">배경음악 ${SND.bgm?'ON':'OFF'}</button></div><div class="dim">경기 중에는 배경음악이 잠시 멈추고 경기 소리만 나옵니다.</div><div class="sec">경기 화면</div><div class="row g8">${['hy', 'lp'].map(k => `<button class="btn ${viewNow() === k ? '' : 'sec'}" data-act="mview" data-id="${k}" style="flex:1;white-space:nowrap">${VIEW_S[k]}</button>`).join('')}</div><div class="dim">로우폴리는 가볍고, 하이브리드는 조명·재질이 화려합니다. 하이브리드가 느린 폰에서는 자동으로 로우폴리로 바뀝니다. 그림만 바뀌고 경기 결과는 똑같습니다.</div><div class="sec" style="margin-top:10px">내 경기 결과 엔진(시험)</div><div class="row g8">${[['ne', '피치 엔진'], ['old', '예전 방식']].map(([k, n]) => `<button class="btn ${engGet() === k ? '' : 'sec'}" data-act="engset" data-id="${k}" style="flex:1;white-space:nowrap">${n}</button>`).join('')}</div><div class="dim">피치 엔진: 22명이 실제로 판단하고 움직인 결과로 내 경기가 정해집니다(득점자·도움·카드·평점까지). 관전 화면도 피치 엔진을 그대로 그립니다. 예전 방식을 고르면 예전 관전 화면으로 돌아갑니다.${(() => { try { const t = +localStorage.getItem('bfm_netime'); return t ? ` 마지막 결과 계산 시간 ${(t / 1000).toFixed(1)}초.` : ''; } catch (e) { return ''; } })()}</div></div><div class="hcol"><div class="sec">업데이트</div><div class="row g8" style="align-items:center"><div class="grow">현재 버전 <b>v${APP_VER}</b>${updNewer() ? ` <span class="tag">새 버전 v${esc(String(UPD.info.ver || ''))}</span>` : ''}</div><button class="btn sec" data-act="updchk">${IS_PLAY ? '스토어에서 보기' : '업데이트 확인'}</button></div><div class="dim">${IS_PLAY ? '업데이트는 구글 플레이 스토어에서 받습니다. 버튼을 누르면 스토어의 딱볼BFM 화면이 열립니다.' : '게임을 켤 때 새 버전이 있는지 자동으로 확인하고 알려드려요. 인터넷이 없으면 조용히 넘어갑니다.'}</div>${(() => { try { const g = G0(); if (!g || g.mode === 'mgr' || g.me == null) return ''; const m = Core.me(); const on = m.autoRest !== false; return `<div class="sec">선수 관리</div><div class="row g8" style="align-items:center"><div class="grow"><b>피로 자동 관리</b><div class="dim">피로가 80을 넘으면 55까지 자동으로 쉬어 갑니다.</div></div><button class="btn ${on ? '' : 'sec'}" data-act="autorest">${on ? 'ON' : 'OFF'}</button></div>`; } catch (e) { return ''; } })()}<div class="sec">게임</div><button class="btn sec wide" data-act="reset">새 게임 시작</button><div class="sec">상점·구매</div><div class="row g8" style="flex-wrap:wrap"><button class="btn sm" data-act="shop0">상점</button><button class="btn sm sec" data-act="cosopen">꾸미기</button><button class="btn sm sec" data-act="shoprestore">구매 복원</button><button class="btn sm sec" data-act="credits">만든 사람들</button></div><div class="sec">사업자 정보</div><div class="card bizinfo"><div class="ddak l">${ddakLogo(34)}<b>딱알 솔루션</b></div><div class="dim">상호: 딱알 솔루션 | 대표: 양문희</div><div class="dim">사업자등록번호: 798-17-02137</div><div class="dim">통신판매업 신고: 제2024-광주동구-0120호</div><div class="dim">주소: 광주광역시 동구 선교로 38-33</div><div class="dim">문의: huraimuni@naver.com</div></div></div></div>`;
}
function teamView(lg) {
  const G = G0(), me = Core.me();
  const rows = lg.clubs.map(id => { const c = Core.clubOf(id), t = lg.table[id], pl = c.pl.map(x => G.players[x]).filter(Boolean);
    const tg = pl.slice().sort((a,b) => b.st.g - a.st.g)[0], ta = pl.slice().sort((a,b) => b.st.as - a.st.as)[0];
    return { id, gf: t.gf, ga: t.ga, p: t.p, tg, ta }; }).sort((a,b) => b.gf - a.gf);
  return `<table class="tb"><tr><th>팀</th><th>${IC.ball}득점</th><th>실점</th><th>${IC.ball}팀내 1위</th><th>${IC.boot}팀내 1위</th></tr>${rows.map(r => `<tr class="${r.id===me.club?'hl':''}"><td>${clubLink(r.id)}</td><td><b>${r.gf}</b></td><td>${r.ga}</td><td>${r.tg && r.tg.st.g ? pLink(r.tg)+' '+r.tg.st.g : '-'}</td><td>${r.ta && r.ta.st.as ? pLink(r.ta)+' '+r.ta.st.as : '-'}</td></tr>`).join('')}</table>`;
}
function clubModal(id) {
  const c = Core.clubOf(id), G = G0(), lg = Core.leagueOf(c.lg), me = Core.me();
  if (S.cmid !== id) { S.cmid = id; S.cmt = 'sq'; }
  const tab = S.cmt || 'sq';
  const pl = c.pl.map(x => G.players[x]).filter(p => p && !p.mgr).sort((a, b) => POS_ORDER.indexOf(a.sub) - POS_ORDER.indexOf(b.sub) || b.ovr - a.ovr);
  const isMine = c.id === me.club;
  let tm = '', pos = 0;
  if (lg && lg.table[id]) { const tb = Core.sortedTable(lg), t = lg.table[id]; pos = tb.indexOf(id) + 1; tm = `<div class="tiles"><div class="tile"><div class="dim">순위</div><div class="big">${pos}</div><div class="s">/ ${tb.length}팀</div></div><div class="tile"><div class="dim">승점</div><div class="big">${t.pts}</div><div class="s">${t.p}경기</div></div><div class="tile"><div class="dim">승무패</div><div class="big s14">${t.w}-${t.d}-${t.l}</div></div><div class="tile"><div class="dim">득실</div><div class="big s14">${t.gf}:${t.ga}</div><div class="s">${t.gf - t.ga >= 0 ? '+' : ''}${t.gf - t.ga}</div></div></div>`; }
  const frm = (c.form5 || []).map(x => `<i class="fd ${x}">${x === 'W' ? '승' : x === 'D' ? '무' : '패'}</i>`).join('') || '<span class="dim">경기 전</span>';
  const hist = lg ? (lg.hist || []).filter(h => h.table.some(r => r[0] === id)) : [];
  const titles = hist.filter(h => h.champ === id).length;
  const hero = `<div class="chero" style="background:linear-gradient(135deg,${c.col},${c.col2})"><div class="cshade"></div><div class="crow">${crest(c, 56)}<div><div class="ctn">${esc(c.name)}${isMine ? ' <span class="tag">마이팀</span>' : ''} <button class="btn sm sec" data-act="rnopen" data-id="c:${c.id}" aria-label="이름 변경">✏</button></div><div class="cdn">${lg ? esc(lg.name) : '대표팀'} · ${Core.stageOf(c)}${regionOf(c) ? ' · ' + esc(regionOf(c)) : ''}</div></div></div><div class="cmeta"><span>전력 <b>${Math.round(c.strength)}</b></span><span>선수 <b>${pl.length}명</b></span><span>우승 <b>${titles ? '🏆'.repeat(Math.min(titles, 5)) + (titles > 5 ? '×' + titles : '') : '0'}</b></span></div></div>`;
  const TABS = [['sq', '선수단'], ['rec', '기록'], ['his', '역사']];
  const tabs = `<div class="chips">${TABS.map(([k, n]) => `<button class="chip ${tab === k ? 'on' : ''}" data-act="cmt" data-id="${k}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'sq') {
    const mgrN = (G.mode === 'mgr' && isMine) ? 1 : 0;
    body = `<div class="pgrid">${pl.map(p => `<div class="pcard ${p.me ? 'me' : ''}" data-act="pl" data-id="${p.id}"><div class="pov ${p.ovr >= 80 ? 'g' : p.ovr >= 70 ? 's' : ''}">${p.ovr}</div>${sprH(p, c, 30)}<div class="pnm">${esc(p.name)}</div><div class="psb"><span class="tag pos">${p.sub}</span> ${p.age}세</div>${p.inj > 0 ? '<i class="pinj">🩹</i>' : ''}</div>`).join('')}</div>`;
  } else if (tab === 'rec') {
    const top = (k, n) => pl.slice().sort((a, b) => b.st[k] - a.st[k]).filter(p => p.st[k] > 0).slice(0, n);
    const board = (title, ic, arr, f) => `<div class="sec">${ic} ${title}</div><div class="card">${arr.map((p, i) => `<div class="sqr mini" data-act="pl" data-id="${p.id}"><b style="width:18px">${i + 1}</b>${sprH(p, c, 18)}<div class="grow">${esc(p.name)} <span class="dim">${p.sub}</span></div><b>${f(p)}</b></div>`).join('') || '<div class="dim">아직 기록이 없습니다.</div>'}</div>`;
    const rated = pl.filter(p => p.st.a >= 3).sort((a, b) => b.st.rs / b.st.a - a.st.rs / a.st.a).slice(0, 5);
    body = board('득점 순위', IC.ball, top('g', 5), p => p.st.g + '골') + board('도움 순위', IC.boot, top('as', 5), p => p.st.as + '도움') + board('평균 평점', IC.star, rated, p => f1(p.st.rs / p.st.a)) + board('출전 경기', '👟', top('a', 5), p => p.st.a + '경기');
  } else {
    const rows = hist.slice().reverse().map(h => { const rk = h.table.findIndex(r => r[0] === id) + 1; return `<tr><td>${esc(h.season)}</td><td><b>${rk}위</b>${rk === 1 ? ' 🏆' : ''}</td><td>${h.table[rk - 1][1]}점</td><td>${clubLink(h.champ)}</td></tr>`; }).join('');
    body = `<div class="sec">시즌별 성적</div>${rows ? `<table class="tb"><tr><th>시즌</th><th>순위</th><th>승점</th><th>우승팀</th></tr>${rows}</table>` : '<div class="dim">아직 지난 시즌 기록이 없습니다. 시즌이 끝나면 쌓입니다.</div>'}`;
    if ((c.legends || []).length) body = `<div class="sec">🏛️ 구단 레전드 · 영구결번</div><div class="card">${c.legends.slice().reverse().map(l => `<div class="li"><span class="tag">#${l.no}</span> <b>${esc(l.name)}</b>${l.me ? ' <span class="tag">나</span>' : ''} <span class="dim">${l.s}시즌 ${l.a}경기 ${l.g}골 · ${l.y}년 은퇴</span></div>`).join('')}</div>` + body;
    if (isMine && G.mode === 'mgr' && G.mgr.seasons.length) body += `<div class="sec">감독 기록</div><div class="card">${G.mgr.seasons.slice().reverse().map(s => `<div class="li">${esc(s.season)} · ${esc(s.club)} ${s.rank}위 (목표 ${s.target}위) <span class="tag ${s.ok ? '' : 'warn'}">${s.ok ? '달성' : '미달'}</span></div>`).join('')}</div>`;
  }
  return hero + tm + `<div class="crow2"><span class="dim">최근 5경기</span><span class="fds">${frm}</span></div>` + tabs + body;
}
function setupView() {
  const n = S.sel.length, est = S.sel.reduce((s,c)=>s+(c==='KOR'?1560:c==='USA'?1250:1380),0) + (S.sel.some(c=>CO[c].slots>0)?300:0);
  const order = HOME_CC && HOME_CC !== 'KOR' ? [HOME_CC].concat(Core.CODES.filter(x => x !== HOME_CC)) : Core.CODES;   /* 12/08 폰 지역 나라를 맨 앞에 */
  const cards = order.map(c => { const C = CO[c], on = S.sel.includes(c); return `<button class="opt ${on?'on':''}" data-act="sel" data-id="${c}"><b>${on?'✓ ':''}${Core.FLAG[c]||''} ${C.name}${c===HOME_CC && c!=='KOR' ? ' <span class="dim">내 지역 추천</span>' : ''}</b><span class="dim">${C.l1.name}${C.l2?' · '+C.l2.name:''}</span></button>`; }).join('');
  return `<div class="top"><div class="ttl">월드 설정 <span class="dim">${S.mode==='mgr'?'· 감독 모드':'· 선수 육성'}</span></div><div class="dim">${n}/10개국</div></div><div class="body"><div class="dim">진행할 나라를 최대 10개까지 고르세요. 고른 나라의 1부·2부·유스 리그, 컵대회, 승강제가 전부 정밀 시뮬레이션되고, 선택하지 않은 나라는 만들어지지 않습니다.</div><div class="opts o3">${cards}</div><div class="card"><div class="dim">예상 선수 수 약 ${est.toLocaleString()}명 · 대륙대회(유럽·아시아·아프리카·남미·북중미)는 선택한 나라 팀과 외부 초청팀이 함께 참가합니다. 월드 생성에 몇 초가 걸립니다.</div></div><button class="btn wide" data-act="world" ${n<1?'disabled':''}>월드 시작</button><button class="btn sec wide" data-act="modeback">← 모드 선택</button>${Object.keys(S.slots||{}).length?`<div class="sec">저장된 게임 불러오기</div>${slotRows(false)}`:''}</div>`;
}
const NAT_CONT = { EU: 'ENG ESP ITA GER FRA NED POR BEL CRO SRB DEN SUI SCO AUT TUR POL SWE NOR CZE GRE UKR RUS ROU HUN IRL WAL NIR FIN SVK SVN BIH ALB MKD MNE BUL ISL', AS: 'KOR JPN CHN AUS IRN SAU QAT VNM THA UZB IRQ UAE KSA IND IDN MAS', AF: 'EGY MAR RSA SEN NGA GHA CIV ALG TUN CMR MLI', SA: 'BRA ARG COL URU CHI PAR ECU PER VEN BOL', NA: 'USA MEX CAN CRC JAM HON PAN' };
function natToCc(nat) {                                                   // 국적 → 가장 가까운 선택 리그(같은 나라 > 같은 대륙에서 가장 강한 리그)
  if (S.sel.includes(nat)) return nat;
  let cont = CO[nat] && CO[nat].cont; if (!cont) for (const k in NAT_CONT) if (NAT_CONT[k].split(' ').includes(nat)) cont = k;
  const same = S.sel.filter(x => CO[x] && CO[x].cont === cont).sort((a, b) => (CO[b].l1.mean || 0) - (CO[a].l1.mean || 0));
  return same[0] || null;
}
function creatorClubs() {
  const G = G0(), c = S.cr; const C = CO[c.cc];
  if (c.stage==='youth') return G.clubs.filter(x=>x.kind==='youth' && x.cc===c.cc).sort((a,b)=>b.strength-a.strength);
  const tier = C.l2 ? 2 : 1; return G.clubs.filter(x=>x.kind==='pro' && x.cc===c.cc && x.tier===tier).sort((a,b)=>b.strength-a.strength);
}
function creatorRegions() { const m = {}; for (const x of creatorClubs()) { const r = regionOf(x); if (r) m[r] = (m[r]||0) + 1; } return Object.entries(m).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])); }
function rollHome() { const c = S.cr; if (!c.home) return; const l = creatorClubs().filter(x => regionOf(x) === c.home); if (l.length) c.club = l[Math.floor(Math.random()*l.length)].id; }
function fixCreator() { const c = S.cr; if (!S.sel.includes(c.cc)) c.cc = S.sel[0]; const l = creatorClubs(); if (!l.some(x=>x.id===c.club)) c.club = l.length ? l[Math.floor(l.length/2)].id : null; }
function creatorView() {
  fixCreator(); const c = S.cr, G = G0(); const clubs = creatorClubs();
  const ch = (key,arr,map) => `<div class="chips w">${arr.map(v=>`<button class="chip ${c[key]===v?'on':''}" data-act="cr" data-k="${key}" data-id="${v}">${map?map[v]:v}</button>`).join('')}</div>`;
  const sw = (key,map) => `<div class="chips">${Object.keys(map).map(v=>`<button class="sw ${c[key]===v?'on':''}" data-act="cr" data-k="${key}" data-id="${v}" style="background:#${map[v]}" aria-label="${v}"></button>`).join('')}</div>`;
  const age = c.stage==='youth' ? 15 : 19;
  const natOpts = ['KOR'].concat(Core.NAT_CODES.filter(x=>x!=='KOR')).map(n=>`<option value="${n}" ${c.nat===n?'selected':''}>${Core.NATK(n)}</option>`).join('');
  return `<div class="top"><div class="ttl">캐릭터 만들기</div><div class="dim">${Core.fmtDate(G.day)} 시작</div></div><div class="body"><div class="hcols"><div class="hcol"><div class="card row g8"><span class="spr" style="width:96px;height:204px;background-image:url(${sprite({skin:c.skin,hair:c.hair,style:c.style},['#1E8F4E','#F3F3F3'])})"></span><div class="grow"><div class="dim">이름</div><input id="nm" value="${esc(c.name)}" maxlength="${NM_MAX}"><div class="dim" style="margin-top:8px">${age}세 · ${c.stage==='youth'?'유스·학생 단계에서 시작':'프로 신인'}</div></div></div>
  <div class="sec">국적 <span class="dim">대표팀 선발에 영향</span></div><select id="natsel">${natOpts}</select>
  <div class="sec">피부색</div>${sw('skin',SKIN_C)}<div class="sec">머리 모양</div>${ch('style',Object.keys(STYLE_N),STYLE_N)}<div class="sec">머리 색</div>${sw('hair',HAIR_C)}
  <div class="sec">키 <span class="dim">${c.h}cm · 크면 헤딩·몸싸움↑ 작으면 스피드·민첩↑</span></div><input type="range" id="hrange" min="160" max="200" value="${c.h}" style="width:100%"></div><div class="hcol"><div class="sec">포지션</div>${ch('pos',['ST','W','AM','CM','DM','FB','CB','GK'],Core.POS_KO)}
  <div class="sec">선호 플레이 <span class="dim">최대 3개 · ${(c.prefs||[]).length}/3</span></div><div class="chips w">${(Core.PREF_POS[c.pos]||[]).map(k=>`<button class="chip ${(c.prefs||[]).includes(k)?'on':''}" data-act="pref" data-id="${k}">${Core.PREFS[k].n}</button>`).join('')}</div><div class="dim">선호 플레이는 경기 중 해당 선택지의 성공률이 오르고 관련 능력치가 조금 높게 시작합니다.</div>
  <div class="sec">플레이 성향 <span class="dim">성장 방식에 영향</span></div><div class="opts">${Object.entries(Core.TRAITS).map(([id,t])=>`<button class="opt ${c.trait===id?'on':''}" data-act="cr" data-k="trait" data-id="${id}"><b>${t.n}</b><span class="dim">${t.d}</span></button>`).join('')}</div>
  <div class="sec">시작 단계</div>${ch('stage',['youth','pro'],{youth:'유스·학교 (15세)',pro:'프로 신인 (19세)'})}
  <div class="sec">리그 국가</div><div class="chips w">${S.sel.map(x=>`<button class="chip ${c.cc===x?'on':''}" data-act="cr" data-k="cc" data-id="${x}">${Core.FLAG[x]||''} ${CO[x].name}</button>`).join('')}</div>
  <div class="sec">고향 <span class="dim">고향 지역 팀에서 랜덤 시작</span></div><div class="row g8"><select id="homesel" style="flex:1"><option value="">전체 지역</option>${creatorRegions().map(([r,n])=>`<option value="${esc(r)}" ${c.home===r?'selected':''}>${esc(r)} (${n}팀)</option>`).join('')}</select><button class="btn sec" data-act="rehome">🎲 다시 뽑기</button></div>
  <div class="sec">입단 팀</div><select id="clubsel">${clubs.map(x=>`<option value="${x.id}" ${c.club===x.id?'selected':''}>${esc(x.name)} (${lgName(x.lg)} · 전력 ${Math.round(x.strength)})</option>`).join('')}</select>
  <button class="btn wide" data-act="start">선수 시작</button></div></div></div>`;
}
// ---------- 경기 ----------
let MV = null;
const FORM = [[5,50],[22,12],[20,37],[20,63],[22,88],[44,12],[42,37],[42,63],[44,88],[66,36],[66,64]];
const c01 = (v, a, b) => Math.max(a, Math.min(b, v));
// 포메이션별 선수 배치(x: 자기 골문 0 → 상대 골문 100, y: 0~100)
const FXY_CACHE = {};
function formXY(id) {
  if (FXY_CACHE[id]) return FXY_CACHE[id];
  const lines = id.split('-').map(Number), L = lines.length, slots = E.FORMATIONS[id] || E.FORMATIONS['4-4-2'];
  const xs = L === 3 ? [21, 44, 66] : L === 4 ? [21, 38, 52, 67] : [21, 36, 48, 58, 68];
  const ys = { 1: [50], 2: [36, 64], 3: [22, 50, 78], 4: [12, 37, 63, 88], 5: [10, 30, 50, 70, 90] };
  const out = [{ sub: 'GK', x: 5, y: 50 }]; let k = 1;
  lines.forEach((n, li) => { for (let j = 0; j < n; j++, k++) out.push({ sub: slots[k], x: xs[li], y: (ys[n] || ys[4])[j] }); });
  return (FXY_CACHE[id] = out);
}
// 현재 선수들의 포지션(sub)에 맞춰 포메이션 좌표를 배정
function fpos(st, formId) {
  const pool = formXY(formId).slice(), res = [];
  st.forEach((p, i) => {
    let ix = pool.findIndex(q => q && q.sub === p.sub);
    if (ix < 0) ix = pool.findIndex(q => q && q.sub !== 'GK' && p.sub !== 'GK');
    if (ix < 0) { res[i] = FORM[Math.min(i, FORM.length - 1)]; return; }
    res[i] = [pool[ix].x, pool[ix].y]; pool[ix] = null;
  });
  return res;
}
function fxy(pre, i) { const a = MV && MV.fxy && MV.fxy[pre]; return (a && a[i]) || FORM[Math.min(i, FORM.length - 1)]; }
const sortSt = (l) => (l||[]).slice().sort((a,b) => POS_ORDER.indexOf(a.sub) - POS_ORDER.indexOf(b.sub));
// ---- 경기장 잔디/바닥: 홈 구장에 따라 색과 무늬가 다름 ----
const PITCHES = [
  { n: '천연잔디', base: '#2E8B4A', a: '#319550', b: '#2A8445', pat: 'v' },
  { n: '짙은 잔디', base: '#26763F', a: '#2A7F44', b: '#226B39', pat: 'v' },
  { n: '연두 잔디', base: '#4FA85A', a: '#55B060', b: '#469A50', pat: 'h' },
  { n: '건조한 잔디', base: '#7E9A44', a: '#869F4A', b: '#748E3C', pat: 'v' },
  { n: '인조잔디', base: '#2F9C7A', a: '#33A481', b: '#2B9172', pat: 'c' },
  { n: '흙 운동장', base: '#B08658', a: '#B58B5C', b: '#A77D50', pat: 'n' },
  { n: '야간 구장', base: '#1F6B3C', a: '#226F40', b: '#1B6036', pat: 'v' },
  { n: '푸른 인조잔디', base: '#2C7F8F', a: '#308896', b: '#287686', pat: 'h' }];
function pickPitch(M) { const h = M.h; let x = ((h.id | 0) * 2654435761) >>> 0, hs = (x >>> 7) % 8; if (h.lg === 'KHS' || h.kind === 'youth') hs = [0, 3, 5, 4, 1, 3][(x >>> 5) % 6]; return PITCHES[hs] || PITCHES[0]; }
function pitchBg(pt) { const st = pt.pat, rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`; let o = '';
  if (st === 'v') for (let i = 0; i < 8; i++) o += rect(i * 12.5, 0, 12.5, 64, i % 2 ? pt.b : pt.a);
  else if (st === 'h') for (let i = 0; i < 8; i++) o += rect(0, i * 8, 100, 8, i % 2 ? pt.b : pt.a);
  else if (st === 'c') for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) o += rect(i * 12.5, j * 16, 12.5, 16, (i + j) % 2 ? pt.b : pt.a);
  else o = rect(0, 0, 100, 64, pt.a) + `<g fill="${pt.b}" fill-opacity=".5">${[[12, 10], [40, 50], [70, 20], [85, 48], [25, 36], [58, 8]].map(q => `<ellipse cx="${q[0]}" cy="${q[1]}" rx="7" ry="3"/>`).join('')}</g>`;
  return `<rect width="100" height="64" fill="${pt.base}"/>` + o + (viewHy() ? hyPitchFx() : ''); }
// ---- 경기 화면 보기 방식(그림만 바뀜, 결과·엔진과 무관): 기존 2D / 하이브리드 2D / 3D ----
function skinGet() { try { const v = localStorage.getItem('bfm_skin'); if (v === 'old' || v === 'hy') return v; } catch (e) {} return 'hy'; }
function gfxGet() { try { const v = localStorage.getItem('bfm_gfx'); if (v === 'lp' || v === 'hy') return v; } catch (e) {} return 'hy'; }   // 3D 그림 방식: 하이브리드(기본)·로우폴리
function viewHy() { return true; }                                             // 비상용 2D(3D가 멈춘 경기)는 하이브리드 2D 그림
function viewNow() { return S.gfx || (S.gfx = gfxGet()); }
const VIEW_N = { hy: '하이브리드 3D', lp: '로우폴리 3D' };
const VIEW_S = { hy: '하이브리드', lp: '로우폴리' };                       // 버튼용 짧은 이름(폰에서 두 줄로 쌓이지 않게)
function viewSet(id) {
  if (id === 'hy' || id === 'lp') S.gfx = id;
  try { localStorage.setItem('bfm_gfx', viewNow()); } catch (e) {}
  viewApply();
}
function viewApply() { viewNow(); const mt = $('#match'); if (mt) mt.classList.add('hy'); try { if (typeof V3D !== 'undefined') V3D.sync(); } catch (e) {} }
function hyPitchFx() {                                                                     // 하이브리드: 야간 조명·비네팅·잔디 결 (경기장 크기·좌표는 그대로)
  return `<defs><radialGradient id="hyV" cx="50%" cy="50%" r="72%"><stop offset="58%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".5"/></radialGradient><radialGradient id="hyL"><stop offset="0" stop-color="#FFF4D6" stop-opacity=".26"/><stop offset="1" stop-color="#FFF4D6" stop-opacity="0"/></radialGradient><linearGradient id="hyS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs>`
    + `<rect width="100" height="64" fill="#06120B" fill-opacity=".22"/><rect width="100" height="64" fill="url(#hyS)"/>${[[0, 0], [100, 0], [0, 64], [100, 64]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="34" fill="url(#hyL)"/>`).join('')}<rect width="100" height="64" fill="url(#hyV)"/>`;
}
function hyPitchLines() {                                                                  // 하이브리드: 페널티 지점·아크·골대
  return `<g fill="none" stroke="#fff" stroke-opacity=".9" stroke-width=".35"><path d="M15 26.2A6 6 0 0 1 15 37.8"/><path d="M85 26.2A6 6 0 0 0 85 37.8"/><rect x="-.2" y="28.4" width="1.2" height="7.2" stroke-width=".3" fill="#fff" fill-opacity=".18"/><rect x="99" y="28.4" width="1.2" height="7.2" stroke-width=".3" fill="#fff" fill-opacity=".18"/></g><g fill="#fff" fill-opacity=".9"><circle cx="11" cy="32" r=".35"/><circle cx="89" cy="32" r=".35"/><circle cx="50" cy="32" r=".35"/></g>`;
}
function blockFig(col, sk, hr, ol, legs) {                                                 // 블록 선수 그림(기존/하이브리드)
  if (!viewHy()) return `<rect x="-1.4" y="-1.4" width="2.8" height="2.9" fill="${col}" stroke="${ol}" stroke-width="0.28"/><rect x="-1.1" y="-4" width="2.2" height="2.3" fill="${sk}" stroke="${ol}" stroke-width="0.22"/><rect x="-1.1" y="-4" width="2.2" height="0.8" fill="${hr}"/><rect x="-1.2" y="1.5" width="1" height="1.5" fill="${legs}"/><rect x="0.2" y="1.5" width="1" height="1.5" fill="${legs}"/>`;
  return `<ellipse cy="3.1" rx="2" ry=".6" fill="#000" fill-opacity=".38"/><rect x="-1.2" y="1.5" width="1" height="1.5" rx=".15" fill="${legs}"/><rect x="0.2" y="1.5" width="1" height="1.5" rx=".15" fill="${legs}"/><rect x="-1.4" y="-1.4" width="2.8" height="2.9" rx=".25" fill="${col}" stroke="${ol}" stroke-width="0.2"/><rect x="-1.3" y=".35" width="2.6" height="1.05" fill="#000" fill-opacity=".22"/><rect x="-1.3" y="-1.3" width=".5" height="1.6" fill="#fff" fill-opacity=".2"/><rect x="-1.1" y="-4" width="2.2" height="2.3" rx=".2" fill="${sk}" stroke="${ol}" stroke-width="0.16"/><rect x=".35" y="-3.25" width=".7" height="1.5" fill="#000" fill-opacity=".14"/><rect x="-1.1" y="-4" width="2.2" height="0.8" rx=".15" fill="${hr}"/>`;
}
// 명단·카드용 골키퍼 유니폼: 구단 색과 겹치지 않는 색을 고정 선택
function gkKitFor(c) {
  const GKC = ['#F2C230', '#2BD9C5', '#C77DFF', '#FF8A3D', '#E94F9E', '#1A1A1A'];
  const av = [c.col, c.col2].filter(Boolean); const pick = GKC.slice().sort((x, y) => Math.min(...av.map(a => cdist(y, a))) - Math.min(...av.map(a => cdist(x, a))))[0];
  return [pick, '#1A1A1A'];
}
// ---- 유니폼: 홈/원정 색이 비슷하면 원정팀이 대체 유니폼을 입고, 골키퍼는 별도 색 ----
const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function cdist(a, b) { const [r1, g1, b1] = rgbOf(a), [r2, g2, b2] = rgbOf(b), rm = (r1 + r2) / 2; return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2); }
function pickKits(M, pt) {
  const h = M.h, a = M.a, hk = [h.col, h.col2], T = 160; let ak = [a.col, a.col2], away = false;
  const okC = (c) => cdist(hk[0], c[0]) >= T && cdist(c[0], pt.base) > 90;
  if (cdist(hk[0], ak[0]) < T) { away = true;
    const cands = [[a.col2, a.col], ['#F2F2F2', a.col], ['#1A1A1A', a.col], ['#F2C230', '#1A1A1A'], ['#5BB2E6', '#1A1A1A'], ['#E8741A', '#1A1A1A'], ['#C8202F', '#F2F2F2']];
    ak = cands.find(okC) || cands.slice().sort((x, y) => cdist(hk[0], y[0]) - cdist(hk[0], x[0]))[0]; }
  const GKC = ['#F2C230', '#2BD9C5', '#C77DFF', '#FF8A3D', '#E94F9E', '#1A1A1A'];
  const gkPick = (avoid) => GKC.slice().sort((x, y) => Math.min(...avoid.map(c => cdist(y, c))) - Math.min(...avoid.map(c => cdist(x, c))))[0];
  const hg = gkPick([hk[0], ak[0], pt.base]), ag = gkPick([hk[0], ak[0], hg, pt.base]);
  const mh = M.mineHome; return { m: mh ? hk : ak, o: mh ? ak : hk, gk: { m: mh ? hg : ag, o: mh ? ag : hg }, away: away ? (mh ? 'o' : 'm') : null };
}
const kitClub = (club, kit) => ({ id: 'k' + club.id + kit[0], name: club.name, col: kit[0], col2: kit[1] });
// ---- 심판: 주심 1명(공을 따라 대각선으로 이동) + 부심 2명(터치라인, 각자 반쪽 담당) ----
function susTag(p) { const s = p && p.sus; if (!s) return ''; const n = (G.wc ? s.n : s.c) || 0; return n > 0 ? ` <span class="tag warn">🟥 징계 ${n}경기</span>` : (p.yc && (G.wc ? p.yc.n : p.yc.c) >= (G.wc ? 1 : 4) ? ` <span class="tag">🟨${G.wc ? p.yc.n : p.yc.c}</span>` : ''); }
function refCol() { const K = MV.kit, av = [K.m[0], K.o[0], K.gk.m, K.gk.o, MV.pitch.base]; return ['#1A1A1A', '#F2E14C', '#E94F9E', '#2BD9C5', '#FF8A3D'].sort((x, y) => Math.min(...av.map(c => cdist(y, c))) - Math.min(...av.map(c => cdist(x, c))))[0]; }
function refHTML() { const c = refCol(), ol = c === '#1A1A1A' ? '#fff' : '#000';
  const fig = (id, s, flag) => `<g id="${id}" transform="translate(50 32)"><g transform="scale(${s})">${blockFig(c, '#E8B98C', '#2B2420', ol, '#111')}${flag ? '<path d="M1.6 -3.2 V0.4" stroke="#333" stroke-width=".3"/><rect x="1.6" y="-3.2" width="1.6" height="1.1" fill="#FF5A2E"/>' : ''}</g>${id === 'refM' ? '<rect id="refC" x="-0.9" y="-8.4" width="1.8" height="2.5" rx=".2" fill="#F2D21B" stroke="#000" stroke-width=".25" opacity="0"/>' : ''}</g>`;
  return fig('refA1', .62, 1) + fig('refA2', .62, 1) + fig('refM', .7, 0); }
function refStep(M, dt) {                                                                  // 심판 위치 갱신(매 프레임)
  const b = MV.ball; if (!MV.ref) MV.ref = { x: 44, y: 40, a1: 50, a2: 50 }; const R = MV.ref; if (MV.intro && MV.introRef) return;
  const d = MV.poss === 'o' ? -dM_(M) : dM_(M);
  if (R.sd == null) R.sd = 1; if (b.y < 20) R.sd = 1; else if (b.y > 44) R.sd = -1;   // 공이 가운데 가로선을 오갈 때마다 심판이 위↔아래로 건너뛰지 않게: 공이 한쪽 측면 깊이 갈 때만 서는 쪽을 바꿈
  let tx = b.x - d * 9, ty = clampN(b.y + R.sd * 10, 8, 56);
  if (MV.sp) { if (MV.sp.sy < 20) R.sd = 1; else if (MV.sp.sy > 44) R.sd = -1; tx = MV.sp.sx - MV.sp.d * 7; ty = clampN(MV.sp.sy + R.sd * 8, 6, 58); }
  const rc = MV.refCard; if (rc && rc.until > MV.t) { const st = rc.ms ? MV.mst : MV.ost, i = st.indexOf(rc.p), q = i >= 0 && MV.pos[rc.ms ? 'm' : 'o'][i]; if (q) { tx = q.x + 3; ty = q.y + 1; } }
  if (MV.over || MV.goalRes || MV.cele) { tx = 50 - dM_(M) * 4; ty = 32 + R.sd * 8; }
  tx = clampN(tx, 4, 96); ty = clampN(ty, 4, 60); const dx = tx - R.x, dy = ty - R.y, dd = Math.hypot(dx, dy), v = Math.min(dd, (dd > 10 ? 13 : 8) * dt); if (dd > 0.05) { R.x += dx / dd * v; R.y += dy / dd * v; }
  const tA1 = clampN(b.x, 50, 98), tA2 = clampN(b.x, 2, 50); R.a1 += clampN(tA1 - R.a1, -10 * dt, 10 * dt); R.a2 += clampN(tA2 - R.a2, -10 * dt, 10 * dt);
  const E = MV.refEl || (MV.refEl = { m: document.getElementById('refM'), a1: document.getElementById('refA1'), a2: document.getElementById('refA2'), c: document.getElementById('refC') });
  if (E.m) E.m.setAttribute('transform', `translate(${R.x.toFixed(2)} ${R.y.toFixed(2)})`); if (E.a1) E.a1.setAttribute('transform', `translate(${R.a1.toFixed(2)} 63.2)`); if (E.a2) E.a2.setAttribute('transform', `translate(${R.a2.toFixed(2)} 1.6)`);
  if (E.c) { const on = rc && rc.until > MV.t; E.c.setAttribute('opacity', on ? '1' : '0'); if (on) E.c.setAttribute('fill', rc.c === 'r' ? '#E0262F' : '#F2D21B'); }
}
function pitchHTML(M) {
  const dots = (st, col0, pre) => st.map((p,i) => { const col = p.sub === 'GK' ? MV.kit.gk[pre] : col0; const lk = lookOf(p), sk = '#' + SKIN_C[lk.skin], hr = '#' + HAIR_C[lk.hair], ol = pre==='o' ? '#fff' : '#000';
    const fig = blockFig(col, sk, hr, ol, '#232A26');
    return p.me ? `<g class="dot me" id="${pre}${i}" transform="translate(50 32)"><g transform="scale(.76)">${fig}</g><path d="M0 -6.6 L-1.5 -8.6 L1.5 -8.6 Z" fill="#FFE45C"/><text y="-9.4" text-anchor="middle" font-size="3.4" font-weight="800" fill="#FFE45C" stroke="#000" stroke-width="0.5" paint-order="stroke">나</text></g>` : `<g class="dot" id="${pre}${i}" transform="translate(50 32)"><g transform="scale(.76)">${fig}</g></g>`; }).join('');
  return `<div class="pwrap"><svg id="pitch" viewBox="0 0 100 64" preserveAspectRatio="xMidYMid meet">${pitchBg(MV.pitch)}<g fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".4"><rect x="1" y="1" width="98" height="62"/><path d="M50 1V63"/><circle cx="50" cy="32" r="8"/><rect x="1" y="17" width="14" height="30"/><rect x="85" y="17" width="14" height="30"/><rect x="1" y="25" width="5" height="14"/><rect x="94" y="25" width="5" height="14"/></g>${viewHy() ? hyPitchLines() : ''}<line id="pline" x1="0" y1="0" x2="0" y2="0" stroke="#fff" stroke-opacity="0" stroke-width=".4" stroke-dasharray="1.2 1"/><ellipse id="bsh" rx=".85" ry=".4" fill="#000" fill-opacity=".28" transform="translate(50 32)"/>${dots(MV.ost, MV.kit.o[0], 'o')}${dots(MV.mst, MV.kit.m[0], 'm')}${refHTML()}<g id="ball" transform="translate(50 32)"><circle r=".85" fill="#fff" stroke="#000" stroke-width="${viewHy() ? '.2' : '.28'}"/>${viewHy() ? '<circle r=".3" fill="#1d232b"/><circle cx="-.3" cy="-.32" r=".22" fill="#fff" fill-opacity=".9"/>' : ''}</g><line id="ofl" x1="50" x2="50" y1="0.6" y2="63.4" stroke="#FF3355" stroke-width=".45" stroke-dasharray="1.6 .8" opacity="0"/><text id="rpl" x="50" y="7" text-anchor="middle" font-size="4" font-weight="900" fill="#FFE45C" stroke="#000" stroke-width=".6" paint-order="stroke" opacity="0">⏪ 리플레이 · 탭해서 넘기기</text><text id="blbl" text-anchor="middle" font-size="3" font-weight="800" fill="#fff" stroke="#000" stroke-width=".55" paint-order="stroke" opacity="0" transform="translate(50 28)"></text></svg><div id="fx"></div></div>`;
}
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// ---- 연속 이동 엔진: 포메이션 기준점 + 공 영향 + 역할 + 스티어링(속도/가속), 매 프레임 갱신 ----
const ROLE_U = { GK: [2, 18], CB: [10, 60], FB: [10, 82], DM: [18, 70], CM: [20, 84], AM: [28, 90], W: [25, 96], ST: [38, 97] };
const SUBX = { ST: 9, W: 5, AM: 4, CM: 0, DM: -5, FB: -2, CB: -6, GK: 0 };
const FTS = { ST: [89, 7], W: [85, 0], AM: [77, 11], CM: [63, 0], FB: [70, 0], DM: [54, 0], CB: [44, 10] };   // 공격 3분의 1 지역에서의 팀 구조(자기 편 기준 좌표)
const PA = (p, k) => (p && p.a && p.a[k]) || 50;
const uOf = (x, d) => d > 0 ? x : 100 - x;
const dM_ = (M) => (M.mineHome ? 1 : -1) * (MV && MV.flip ? -1 : 1);                       // 후반·연장 후반에는 진영이 바뀜
const tsOf = () => (MV && (MV.fast || MV.hlFast)) ? 4 : (S.spd || 1);
const TK_DEF = { width: 1, build: 1, line: 1, press: 1, tempo: 1, ment: 1, trans: 1 }, DEPTHW = { GK: 0, CB: 1, FB: .9, DM: .8, CM: .6, AM: .4, W: .35, ST: .3 };
const tkOf = c => Object.assign({}, TK_DEF, (c && c.tactic) || {});                         // 전술 지시(폭·빌드업·라인·압박·템포·멘탈리티·전환)를 경기 화면 움직임에 반영
const TK = pre => (MV && MV.tk && MV.tk[pre]) || TK_DEF;
function initPos(M) {
  MV.tk = { m: tkOf(M.mine), o: tkOf(M.opp) };
  MV.tacR = { m: Core.mgrAbil(M.mine).tac, o: Core.mgrAbil(M.opp).tac };
  const dM = dM_(M); MV.pos = { m: [], o: [] }; MV.tgt = { m: [], o: [] }; MV.run = {};
  { const fm = (M.mine && M.mine.tactic && M.mine.tactic.formation) || '4-4-2', fo = (M.opp && M.opp.tactic && M.opp.tactic.formation) || '4-4-2'; MV.fxy = { m: fpos(MV.mst, fm), o: fpos(MV.ost, fo) }; }
  const f = (st, pre, d) => st.forEach((p, i) => { const b = fxy(pre, i); MV.pos[pre][i] = { x: d > 0 ? b[0] : 100 - b[0], y: b[1] * 0.64, vx: 0, vy: 0 }; });
  f(MV.mst, 'm', dM); f(MV.ost, 'o', -dM);
  const k = Math.min(6, MV.mst.length - 1); MV.holder = null; MV.act = { k: 'pass', to: { s: 'm', i: k }, sp: 40 }; MV.poss = 'm'; MV.dec = 0.6;
}
function runOf(key, p, d, atk, sub) {
  let r = MV.run[key]; if (r && r.until > MV.t) return r;
  const amp = sub === 'CB' ? 3 : sub === 'FB' ? 5 : sub === 'DM' ? 5 : sub === 'CM' ? 7 : 9, fw = atk ? (PA(p, 'OTB') - 40) / 60 : -0.25;
  return MV.run[key] = { dx: d * amp * (rnd2() * 1.2 - 0.4 + fw * 0.8) * 0.7, dy: (rnd2() * 2 - 1) * amp * (0.5 + PA(p, 'WOR') / 140), until: MV.t + 1.6 + rnd2() * 2.6 };
}
// ===== 수비 블록(공 없는 팀): 라인 높이 → 포백·미드·공격 세 줄 간격 → 공 쪽으로 이동·좁힘 → 구역 마크 → 압박(1명)·커버(1명) =====
const DEF_CFG = { gapM: 11, gapF: 22, shiftY: 0.35, widthD: 0.78, widthM: 0.72, markCB: 11, markFB: 15, markK: 0.8, goalSide: 2.4, pressBackDist: 9 };
function defShape(M, pre) {
  const C = DEF_CFG, op = pre === 'm' ? 'o' : 'm', d = pre === 'm' ? dM_(M) : -dM_(M), st = sideOf(pre), b = MV.ball, bu = uOf(b.x, d), T = TK(pre), Lh = T.line - 1, Pr = T.press - 1, Tr = T.trans - 1;
  const X = (u) => d > 0 ? u : 100 - u, out = [], taken = new Set(), soft = !!(MV.pg && MV.pg.s !== pre), hold = MV.holder;
  const foes = sideOf(op).map((p, j) => { const q0 = MV.pos[op][j]; return { j, p, q: q0 && { x: c01(q0.x + (q0.vx || 0) * 0.35, 1, 99), y: c01(q0.y + (q0.vy || 0) * 0.35, 1, 63) } }; }).filter(o => o.j && o.q && !MV.red[op + o.j]).map(o => Object.assign(o, { au: uOf(o.q.x, d) }));   // 0.35초 뒤 예상 위치로 판단
  const fw = foes.filter(o => o.p.sub === 'ST' || o.p.sub === 'W' || o.p.sub === 'AM');
  // 라인 높이: 공 위치·라인 지시로 기본 → 가장 앞선 상대 공격수 바로 골문 쪽까지(범위 안) → 우리 진영에선 공보다 골문 쪽
  const lm = T.line == null ? 1 : T.line, base = lm === 0 ? c01(bu * 0.5 - 7, 6, 44) : lm === 2 ? c01(bu * 0.78, 14, 64) : c01(bu * 0.62 - 6, 7, 58); let mn = 99; fw.forEach(o => { mn = Math.min(mn, o.au); });
  let L = lm === 2 ? base : mn < 90 ? (lm === 0 ? Math.min(base, mn - 3.5) : c01(mn - 2.0, base - 8, base + 10)) : base; if (bu < 40) L = Math.min(L, bu - 3); L = c01(L, 5, 64);   // 라인 지시: 낮음 깊게·높음 트랩
  const sy = (b.y - 32) * C.shiftY, slotY = (i) => fxy(pre, i)[1] * 0.64;
  const mark = (y0, R, kinds, uMax) => { let best = null, bd = R; foes.forEach(o => { if (taken.has(o.j) || !kinds.includes(o.p.sub) || o.au > uMax) return; const dy = Math.abs(o.q.y - y0); if (dy < bd) { bd = dy; best = o; } }); if (best) taken.add(best.j); return best; };
  st.forEach((p, i) => { if (i === 0 || MV.red[pre + i]) return; const sub = p.sub || 'CM', A = (k) => PA(p, k), y0 = slotY(i); let u, y, spr = false, mkd = false;
    if (sub === 'CB' || sub === 'FB') { y = 32 + (y0 - 32) * C.widthD + sy; u = L + (sub === 'FB' ? 0.8 : 0);
      const mk = mark(y, sub === 'FB' ? C.markFB : C.markCB, ['ST', 'W', 'AM'], L + 14); if (mk) { mkd = true; const own = bu < 40, k = clampN(C.markK + (own ? 0.1 : 0) + (A('MAR') - 60) / 150, 0.5, own ? 0.96 : 0.9); y += (mk.q.y - y) * k; u = Math.min(u, mk.au - C.goalSide);
        if (mk.au > L && mk.au - L < (own ? 14 : 8) && (sub === 'CB' || own)) u = own ? mk.au - 1.8 : L + (mk.au - C.goalSide - L) * 0.45;   /* 공격수가 라인 앞으로 내려와 받으려 하면 센터백이 따라 올라가 붙음(우리 진영일수록 더) */
        spr = bu < 62 && mk.au < L + 10; } }
    else if (sub === 'DM' || sub === 'CM' || sub === 'AM') { y = 32 + (y0 - 32) * C.widthM + sy * 1.1; u = L + (sub === 'DM' ? C.gapM - 3 : sub === 'CM' ? C.gapM : C.gapM + 5);
      const mk = mark(y, 12, ['CM', 'AM', 'DM', 'ST'], u + 8); if (mk && Math.abs(mk.au - u) < 10) { const k = clampN(0.5 + (A('MAR') - 60) / 200, 0.35, 0.75); y += (mk.q.y - y) * k; u = Math.min(u + (mk.au - 1.5 - u) * k, mk.au - 1.2); spr = Math.hypot(mk.q.x - b.x, mk.q.y - b.y) < 18; mkd = true; } }
    else { const back = A('WOR') > 60 ? 4 : 0; y = sub === 'W' ? 32 + (y0 - 32) * 0.85 + sy * 0.8 : 32 + sy * 0.5; u = L + C.gapF - back + (Tr < 0 ? -Tr * 4 : 0) + (sub === 'ST' ? 3 : 0); }
    if (sub !== 'CB' && sub !== 'FB') { if (Pr > 0 && bu > L + 6) u = Math.max(u, bu - (sub === 'ST' || sub === 'W' ? 1 : sub === 'AM' ? 5 : 8)); else if (Pr < 0) u = Math.min(u, Math.max(L + 6, bu - (sub === 'ST' || sub === 'W' ? 6 : 13))); }   /* 압박 높음: 미드·공격 줄을 공 쪽으로 끌어올림 / 낮음: 물러서 블록 */
    out[i] = { x: X(c01(u, 3, 97)), y: c01(y, 3, 61), sprint: spr, back: sub === 'CB' || sub === 'FB', mk: mkd }; });
  out.forEach((o, i) => { const c = o && MV.pos[pre][i]; if (c && Math.hypot(o.x - c.x, o.y - c.y) > 5) o.sprint = true; });   // 자리에서 많이 벗어났으면 전력으로 복귀
  // 압박: 공 가진 상대에게 1명(포백은 공이 아주 가까울 때만), 커버 1명(공과 가장 위험한 패스길 사이)
  const trig = !soft && hold && hold.s === op && ((MV.trig && MV.trig.s === pre && MV.trig.until > MV.t) || ((b.y < 7 || b.y > 57) && bu > 25 && Pr >= 0));   // 4단계 압박 신호: 상대 백패스·터치라인에 몰린 공
  if (hold && hold.s === op && !(MV.kick > 0)) { const pressOn = Pr > 0 || trig ? true : Pr < 0 ? bu < 45 : bu < 72, cand = st.map((p, i) => ({ i, q: MV.pos[pre][i], back: out[i] && out[i].back })).filter(o => o.i && o.q && out[o.i]).map(o => Object.assign(o, { dd: Math.hypot(o.q.x - b.x, o.q.y - b.y) })).sort((a, c) => a.dd - c.dd);
    let p1 = cand.find(o => !o.back || o.dd < (bu < 34 ? 14 : C.pressBackDist)); { const pk = (MV.prs || (MV.prs = {}))[pre], keep = pk && pk.until > MV.t && cand.find(o => o.i === pk.i); if (keep && p1 && keep.dd < p1.dd + 4) p1 = keep; }   /* 압박하던 선수가 계속(조금 더 멀어도) */ { const tk = cand.find(o => prefOf(st[o.i], 'tkl') && p1 && o.dd < p1.dd * 1.5 + 2); if (tk) p1 = tk; }   // 태클 선호: 조금 멀어도 먼저 달려듦
    if (p1 && (!MV.prs[pre] || MV.prs[pre].i !== p1.i || MV.prs[pre].until < MV.t)) MV.prs[pre] = { i: p1.i, until: MV.t + 1.4 };
    const p2 = cand.find(o => o !== p1 && !o.back);
    const wk = (i) => (PA(st[i], 'WOR') + PA(st[i], 'AGG') + PA(st[i], 'STA')) / 3 - (1 - efOf(pre, i)) * 14;   // 지치면 압박도 덜 함   /* 압박 수행력(활동량·적극성·체력): 낮으면 덜 붙고 덜 뛰어듦 */
    if (p1 && pressOn && Pr > 0 && !soft && wk(p1.i) < 54 && p1.dd > PX_CFG.jockey.dist) { const o = out[p1.i]; o.x = b.x - d * 3.6; o.y = b.y + (32 - b.y) * 0.2; o.sprint = p1.dd > 12; o.press = 1; }
    else if (p1 && pressOn) { const o = out[p1.i], J = PX_CFG.jockey; if (soft) { o.x = b.x - d * 4.2; o.y = b.y + (32 - b.y) * 0.15; o.sprint = true; } else if (Pr < 0) { o.x = b.x - d * 4.5; o.y = b.y + (32 - b.y) * 0.25; o.sprint = p1.dd > 8; } else if (p1.dd <= J.dist) { o.x = b.x - d * (Pr > 0 ? 1.4 : J.gap); o.y = b.y + (32 - b.y > 0 ? 1 : -1) * J.inside; (MV.jk || (MV.jk = {}))[pre + p1.i] = MV.t + 0.3; } else { o.x = b.x - d * 1.2; o.y = b.y; o.sprint = true; } o.press = 1; }   // 압박 낮음: 간격 두고 지연만
    const hw = sideOf(op)[hold.i], dbl = !soft && hw && hw.sub === 'W' && (b.y < 14 || b.y > 50) && bu < 55 && Pr >= 0;   // 윙어 협공: 측면의 상대 윙어를 우리 진영에서 2명이 같이 막음
    if (dbl) { let w2 = null, wd = 1e9; st.forEach((p, i) => { if (!i || !out[i] || (p1 && i === p1.i) || MV.red[pre + i] || !['W', 'FB'].includes(p.sub)) return; const q = MV.pos[pre][i]; if (!q) return; const dd = Math.hypot(q.x - b.x, q.y - b.y); if (dd < wd && dd < 22) { wd = dd; w2 = i; } }); if (w2 != null && efOf(pre, w2) > 0.2) { const o = out[w2]; o.x = b.x - d * 2.2; o.y = b.y + (32 - b.y) * 0.25; o.sprint = true; sitN('윙어 협공', 'db' + pre, 4); } }
    if (trig && p1) sitN('압박 신호 ' + (MV.trig && MV.trig.s === pre && MV.trig.until > MV.t ? MV.trig.k : '터치라인'), 'tg' + pre, 3);
    if (!dbl && p2 && (Pr > 0 || trig) && !soft && pressOn && wk(p2.i) >= 50) { const o = out[p2.i]; o.x = b.x - d * 2.6; o.y = b.y + (b.y < 32 ? 3 : -3); o.sprint = true; }   // 압박 높음: 두 번째 선수도 달려듦
    else if (p2 && (pressOn || bu < 45)) { const o = out[p2.i]; let tg = null, td = 1e9; foes.forEach(f => { if (f.j === hold.i) return; const dd = Math.hypot(f.q.x - b.x, f.q.y - b.y); if (dd < 24 && f.au < bu + 6 && dd < td) { td = dd; tg = f; } });   // 커버: 공 가진 선수와 가장 가까운 앞쪽 동료 사이 패스길 차단
      if (tg) { const k = soft ? 0.3 : clampN(0.5 + (PA(st[p2.i], 'AGG') + PA(st[p2.i], 'WOR') - 110) / 200, 0.35, 0.7); o.x = o.x + ((b.x + tg.q.x) / 2 - o.x) * k; o.y = o.y + ((b.y + tg.q.y) / 2 - o.y) * k; o.sprint = !soft; } } }
  if (!soft && hold && hold.s === op && MV.tOverS === op && MV.t - (MV.tOver || -99) < 6) { const cpT = Pr > 0 || Tr > 0 ? 5 : Pr < 0 ? 0 : 2.5, dt0 = MV.t - MV.tOver;   // 5단계 공을 뺏긴 직후: 압박 지시면 가까운 3명이 5초 되뺏기, 압박 낮음이면 전원 빠른 복귀
    if (dt0 < cpT) { const nb = st.map((p, i) => ({ i, q: MV.pos[pre][i] })).filter(o => o.i && o.q && out[o.i] && !out[o.i].back && !MV.red[pre + o.i] && efOf(pre, o.i) > 0.25).map(o => Object.assign(o, { dd: Math.hypot(o.q.x - b.x, o.q.y - b.y) })).filter(o => o.dd < 18).sort((a, c) => a.dd - c.dd).slice(0, 3);
      nb.forEach((o, k) => { const O = out[o.i]; const ang = [0, 1.1, -1.1][k]; O.x = b.x - d * (1.6 + k) * Math.cos(ang); O.y = c01(b.y + 3 * Math.sin(ang) * (k ? 1 : 0), 3, 61); O.sprint = true; }); if (nb.length >= 2) sitN('공 뺏긴 직후 되뺏기 압박', 'gp' + pre, 6); }
    else if (cpT === 0 && dt0 < 3) { out.forEach(o => { if (o) o.sprint = true; }); sitN('공 뺏긴 직후 빠른 복귀', 'rt' + pre, 6); } }
  const rdN = (pp) => Object.keys(MV.red).filter(k => k[0] === pp && MV.red[k]).length;
  if (rdN(pre) > rdN(op)) { let n = 0; st.forEach((p, i) => { if (out[i] && !out[i].sprint && (p.sub === 'W' || p.sub === 'AM') && !MV.red[pre + i]) { const uu = uOf(out[i].x, d) - 6; out[i].x = X(c01(uu, 3, 97)); n++; } }); if (n) sitN('퇴장 후 대형 정비', 'rd' + pre, 30); }   // 9단계: 한 명 적으면 측면·공격형 미드가 내려와 촘촘하게
  return out; }
// 9단계 역습을 끊는 전술적 반칙: 엔진이 정한 경고(곧 나올 것·미뤄진 것)를 받을 선수가, 상대 역습 중 공 가진 선수 가까이 있으면 그 자리에서 끊는 장면으로(카드 수·시각은 엔진 그대로)
function tacFoul(M) { const h = MV.holder; if (!h || h.i === 0 || !M.evx || MV.pg || MV.sp || MV.pen || MV.so || MV.lead || MV.momentOpen || MV.rp || MV.cele || MV.over || MV.skipping || MV.fast || MV.hlFast || MV.intro || !canStage()) return;
  if (MV.tOverS !== h.s || MV.t - (MV.tOver || -99) > 10 || MV.min - (MV.tfMin == null ? -99 : MV.tfMin) < 5) return; /* 전술적 반칙은 5분에 한 번까지 */ const d = h.s === 'm' ? dM_(M) : -dM_(M), hq = MV.pos[h.s][h.i]; if (!hq) return; const hu = uOf(hq.x, d); if (hu < 28 || hu > 80) return;
  const ds = h.s === 'm' ? 'o' : 'm';
  for (const x of M.evx) { if (x.t !== 'yc' || x.shown || x.dead || cardWait(M, x) || (x.ms ? 'm' : 'o') !== ds || x.min > MV.min + 15) continue; const ix = sideOf(ds).indexOf(x.p); if (ix <= 0 || MV.red[ds + ix]) continue; const q = MV.pos[ds][ix]; if (!q) continue; const dq = Math.hypot(q.x - hq.x, q.y - hq.y);
    if (dq > 6) { if (dq < 30 && MV.tgt && MV.tgt[ds] && MV.tgt[ds][ix]) MV.tgt[ds][ix] = { x: hq.x - d * 1.2, y: hq.y, sprint: true }; continue; }   // 경고 예정 선수가 역습하는 상대에게 달려듦(따라잡으면 끊음)
    let back = 0; MV.pos[ds].forEach((c, j) => { if (j && c && !MV.red[ds + j] && uOf(c.x, d) > hu + 2) back++; }); if (back > 5) continue;   // 뒤에 수비가 충분하면 굳이 끊지 않음
    x.shown = true; x.why2 = '역습 저지'; const r = engineFoul(M, x, 'y', false); if (!r) { x.shown = false; delete x.why2; continue; } cardFx(M, x); MV.log.unshift(cardLine(M, x, MV.min)); lbl('역습을 끊는 전술적 반칙'); sitN('역습 끊는 전술적 반칙'); cntRaw('cdStage'); MV.tOver = -99; MV.tfMin = MV.min; PX.ui.render(); return; } }
// ===== 3단계 공격 구조(공 가진 팀): 3-2 빌드업, 다섯 개 세로 길(같은 길에 둘이 겹치지 않게) =====
function shapeAtk(M, pre) { const h = MV.holder; if (!h || h.s !== pre || MV.pg || MV.sp || MV.kick > 0 || MV.lead || MV.pen) return;
  const d = pre === 'm' ? dM_(M) : -dM_(M), op = pre === 'm' ? 'o' : 'm', st = sideOf(pre), T = MV.tgt[pre], hq = MV.pos[pre][h.i]; if (!hq || !T) return; const bu = uOf(hq.x, d), Tk = TK(pre), X = (uu) => d > 0 ? uu : 100 - uu;
  const free = (i) => i && i !== h.i && T[i] && !MV.red[pre + i] && !(MV.pm && MV.pm[pre + i] && MV.pm[pre + i].until > MV.t) && !(MV.runs && MV.runs[pre + i] && MV.runs[pre + i].until > MV.t) && !(MV.act && MV.act.k === 'pass' && MV.act.to.s === pre && MV.act.to.i === i);
  if (bu < 36 && Tk.build <= 1) { const hiP = MV.pos[op].filter((q, j) => j && q && !MV.red[op + j] && uOf(q.x, d) < 38).length, dm = st.findIndex((p, i) => p.sub === 'DM' && free(i)), cbs = st.map((p, i) => i).filter(i => st[i].sub === 'CB' && free(i));   // 상대 공격수 2명 이상이 높이 압박: 수비형 미드가 센터백 사이로 내려오고 센터백은 벌리고 풀백은 올라감
    if (hiP >= 2 && dm > 0 && cbs.length === 2) { const cbU = cbs.reduce((a, i) => a + uOf(T[i].x, d), 0) / 2; T[dm] = { x: X(cbU + 1), y: 32, sprint: true }; cbs.forEach(i => { T[i] = { x: T[i].x, y: T[i].y < 32 ? 14 : 50, sprint: T[i].sprint }; }); st.forEach((p, i) => { if (p.sub === 'FB' && free(i)) T[i] = { x: X(Math.max(uOf(T[i].x, d), cbU + 14)), y: T[i].y, sprint: T[i].sprint }; }); sitN('3-2 빌드업', '32' + pre, 6); } }
  if (bu > 40) { const LN = [6, 19, 32, 45, 58], laneOf = (y) => LN.reduce((bi, c, k) => Math.abs(y - c) < Math.abs(y - LN[bi]) ? k : bi, 0), used = [];
    const cand = st.map((p, i) => i).filter(i => free(i) && uOf(T[i].x, d) > bu - 8).sort((a, b) => uOf(T[b].x, d) - uOf(T[a].x, d));
    for (const i of cand) { const t = T[i], tu = uOf(t.x, d); let L = laneOf(t.y); if (used.some(v => v.L === L && Math.abs(v.u - tu) < 12)) { let best = -1, bd = 99; for (let k = 0; k < 5; k++) { if (used.some(v => v.L === k && Math.abs(v.u - tu) < 12)) continue; if (Math.abs(k - L) < bd) { bd = Math.abs(k - L); best = k; } }
        if (best >= 0 && bd <= 2) { T[i] = { x: t.x, y: LN[best] + (t.y - LN[L]) * 0.3, sprint: t.sprint }; L = best; sitN('세로 길 나눔', 'ln' + pre, 3); } } used.push({ L, u: tu }); } } }
// ===== 공격 지원(공 가진 팀): 폭 유지 → 막힌 패스길 비켜서기 → 가까운 받침(삼각형) =====
const ATK_CFG = { wideY: 4.5, laneMin: 2.8, laneStep: 4.2, laneR: 30, supMin: 7, supMax: 13 };
function atkSupport(M, pre) {
  const C = ATK_CFG, h = MV.holder; if (!h || h.s !== pre || MV.pg || MV.sp || MV.kick > 0 || MV.lead) return; const op = pre === 'm' ? 'o' : 'm', d = pre === 'm' ? dM_(M) : -dM_(M), st = sideOf(pre), hq = MV.pos[pre][h.i]; if (!hq) return;
  const bu = uOf(hq.x, d), T = MV.tgt[pre], opp = MV.pos[op].map((q, j) => q && !MV.red[op + j] ? q : null).filter(Boolean);
  const blocked = (tx, ty) => { const vx = tx - hq.x, vy = ty - hq.y, L2 = vx * vx + vy * vy || 1; let bq = null, md = 1e9; opp.forEach(q => { const t = ((q.x - hq.x) * vx + (q.y - hq.y) * vy) / L2; if (t < 0.08 || t > 0.92) return; const lat = Math.hypot(hq.x + vx * t - q.x, hq.y + vy * t - q.y); if (lat < md) { md = lat; bq = q; } }); return md < C.laneMin ? bq : null; };
  st.forEach((p, i) => { const t = T[i]; if (!i || i === h.i || !t || MV.red[pre + i] || (MV.frz && MV.frz[pre + i] > MV.t)) return; const sub = p.sub, rn = MV.runs && MV.runs[pre + i], recv = MV.act && MV.act.k === 'pass' && MV.act.to.s === pre && MV.act.to.i === i; if (recv || (rn && rn.until > MV.t)) return;
    if (bu > 34 && (sub === 'W' || (sub === 'FB' && (t.y < 32) !== (hq.y < 32)))) { const side = fxy(pre, i)[1] * 0.64 < 32 ? -1 : 1, cutIn = sub === 'W' && uOf(t.x, d) > 76 && (PA(p, 'FIN') + PA(p, 'DRI')) / 2 - PA(p, 'CRS') > 10; if (!cutIn) t.y = side < 0 ? Math.min(t.y, C.wideY + 2) : Math.max(t.y, 64 - C.wideY - 2); }   // 폭: 윙어·반대쪽 풀백은 터치라인 쪽
    if (Math.hypot(t.x - hq.x, t.y - hq.y) < C.laneR) { const bq = blocked(t.x, t.y); if (bq) { const vx = t.x - hq.x, vy = t.y - hq.y, L = Math.hypot(vx, vy) || 1, nx = -vy / L, ny = vx / L, sg = ((bq.x - hq.x) * nx + (bq.y - hq.y) * ny) > 0 ? -1 : 1; t.x = c01(t.x + nx * sg * C.laneStep, 2.5, 97.5); t.y = c01(t.y + ny * sg * C.laneStep, 3, 61); } } });   // 패스길이 막히면 옆으로 비켜섬
  { const openN = st.filter((p, i) => i && i !== h.i && T[i] && Math.hypot(T[i].x - hq.x, T[i].y - hq.y) < 16 && !blocked(T[i].x, T[i].y)).length;   // 패스 삼각형: 16칸 안에 열린 동료가 2명 미만이면 미드·공격 1~2명이 열린 각도로
    if (openN < 2) { const used = new Set(), cand = st.map((p, i) => ({ p, i })).filter(o => o.i && o.i !== h.i && T[o.i] && ['DM', 'CM', 'AM', 'W', 'ST'].includes(o.p.sub) && !(MV.runs && MV.runs[pre + o.i] && MV.runs[pre + o.i].until > MV.t)).sort((a, c) => Math.hypot(T[a.i].x - hq.x, T[a.i].y - hq.y) - Math.hypot(T[c.i].x - hq.x, T[c.i].y - hq.y));
      const angs = [50, -50, 100, -100, 20, -20].map(a => a * Math.PI / 180);   // 공격 방향 기준 각도(앞쪽 대각선 우선)
      for (let k = 0; k < 2 - openN && k < cand.length; k++) { const o = cand[k]; let best = null;
        for (const a of angs) { const r = 10, px = hq.x + d * Math.cos(a) * r, py = hq.y + Math.sin(a) * r; if (px < 3 || px > 97 || py < 4 || py > 60 || used.has(a)) continue; if (!blocked(px, py)) { best = { a, px, py }; break; } }
        if (best) { used.add(best.a); T[o.i] = { x: best.px, y: best.py, sprint: true }; } } } }

}
function retarget(M) {
  if (MV.pen) { penTargets(M); return; }
  { const C = PX_CFG.en; MV.efv = { m: [], o: [] }; for (const pre of ['m', 'o']) sideOf(pre).forEach((p, i) => { MV.efv[pre][i] = clampN((energy(pre, i) - C.lo) / (C.hi - C.lo), 0, 1); }); }   // 개인 체력 → 지침 계수
  try { runsUpdate(M); scanUpdate(M); } catch (e) {}
  const b = MV.ball, pos = MV.pos, act = MV.act, kick = MV.kick > 0, hold = MV.holder, D = { m: dM_(M), o: -dM_(M) }, SS = { m: MV.mst, o: MV.ost };
  const line = {};                                       // 오프사이드 라인: 상대 최종 수비수 위치
  for (const pre of ['m', 'o']) { const op = pre === 'm' ? 'o' : 'm'; let mx = 55; SS[op].forEach((p, i) => { const q = pos[op][i]; if (i === 0 || !q || MV.red[op + i]) return; mx = Math.max(mx, uOf(q.x, D[pre])); }); line[pre] = Math.max(mx, uOf(b.x, D[pre])); }
  const place = (pre) => {
    const st = SS[pre], d = D[pre], atk = MV.poss === pre, op = pre === 'm' ? 'o' : 'm', ball = uOf(b.x, d), fin = atk && ball > 64 && !kick;
    const hp = hold && hold.s === pre && pos[pre][hold.i] ? pos[pre][hold.i] : null;
    const near = st.map((p, i) => ({ i, d2: pos[pre][i] ? (pos[pre][i].x - b.x) ** 2 + (pos[pre][i].y - b.y) ** 2 : 1e9 })).filter(o => st[o.i].sub !== 'GK' && !MV.red[pre + o.i]).sort((a, c) => a.d2 - c.d2).map(o => o.i);
    const taken = new Set(), foes = SS[op].map((p, j) => ({ j, q: pos[op][j] })).filter(o => o.j !== 0 && o.q && !MV.red[op + o.j]);
    const DS = !atk && !kick ? defShape(M, pre) : null;   // 공 없는 팀: 수비 블록(새로 짠 한 곳에서 계산)
    st.forEach((p, i) => { const f = fxy(pre, i);
      const A = (k) => PA(p, k), sub = p.sub || 'CM', gk = sub === 'GK', isH = hold && hold.s === pre && hold.i === i, wideY = (f[1] * 0.64 < 32) ? 1 : -1;
      let u = f[0] + (SUBX[sub] || 0), y = f[1] * 0.64, sprint = false, chase = null, mkO = false, dsO = false;
      const T = TK(pre), Lh = T.line - 1, Pr = T.press - 1, Wd = T.width - 1, Mn = T.ment - 1, Tr = T.trans - 1;
      if (sub === 'W' || sub === 'FB') y = wideY > 0 ? 8 + (sub === 'FB' ? 3 : 0) - Wd * 2.5 : 56 - (sub === 'FB' ? 3 : 0) + Wd * 2.5;
      if (!kick) {
        const lineK = gk ? 0.1 : 0.2 + (70 - A('POS')) / 260 + (sub === 'CB' ? -0.06 : sub === 'ST' ? 0.05 : 0);
        u += (ball - 50) * (0.18 + lineK); y += (b.y - y) * (gk ? 0.3 : 0.18);
        if (gk) u = Math.min(Math.max(u, u + sweepK(pre) * clampN((ball - 30) / 35, 0, 1) * 15), 18);   // 스위퍼 골키퍼: 공이 멀고 라인이 높으면 박스 끝 근처까지 올라와 수비 뒤 공간을 지킴
        if (!gk) { const dw = DEPTHW[sub] || 0.5; u += atk ? Mn * ({ CB: 3, FB: 8, DM: 4, CM: 7, AM: 5, W: 4, ST: 3 }[sub] || 4) + Lh * 2 * (sub === 'CB' || sub === 'FB' ? 1 : 0.3) : Lh * 7 * dw + Mn * 2.2 * dw; /* 멘탈리티: 공격적이면 풀백·미드가 크게 올라감 */ y = 32 + (y - 32) * (1 + Wd * (atk ? 0.14 : 0.07)); }   // 라인 높이·멘탈리티·폭
        if (!gk) {
          const r = runOf(pre + i, p, d, atk, sub); u += r.dx * d; y += r.dy;
          if (atk) {
            if (sub === 'ST' || sub === 'W') u += 4 + (A('OTB') - 50) / 6 + (A('PAC') - 50) / 12; else if (sub === 'AM' || sub === 'CM') u += 2 + (A('OTB') - 50) / 14;
            if (sub === 'FB' && (A('PAC') + A('STA')) / 2 > 58) u += 8 + (A('PAC') - 55) / 8;
            const tm = (A('STR') + A('HEA')) / 2 - (A('PAC') + A('OTB')) / 2, b2b = (A('STA') + A('WOR')) / 2 - (A('PAS') + A('VIS')) / 2, cutIn = (A('FIN') + A('DRI')) / 2 - A('CRS');
            if (sub === 'ST') { if (tm > 8) u -= 6; else if (tm < -8) u += 3; y += (32 - y) * 0.1; if ((A('PAS') + A('VIS')) / 2 - A('FIN') > -6 && A('PAC') < 78 && ball < 72 && st.filter(q => q.sub === 'ST').length === 1) { u -= 9; y += (32 - y) * 0.5; sitN('가짜 9번 내려와 연계', 'f9' + pre, 20); } }   // 가짜 9번: 패스·시야가 마무리보다 좋은 최전방은 내려와 수비수를 끌어냄                 // 타깃맨은 내려와 연계, 침투형은 수비 라인에 붙음
            else if (sub === 'AM') { u -= 3; y += ((b.y > 32 ? 24 : 40) - y) * 0.2; }                               // 라인 사이 공간(하프스페이스)
            else if (sub === 'CM') { if (b2b > 8) u += 6; else if (b2b < -8) u -= 5; }                               // 박스 투 박스 vs 딥라잉 플레이메이커
            else if (sub === 'DM') u = Math.min(u, ball - 14);                                                    // 수비 앞 스크린 유지
            else if (sub === 'FB' && (A('PAC') + A('STA')) / 2 < 50) u -= 6;                                       // 체력/스피드 낮으면 오버래핑 안 함
            else if (sub === 'CB') { u = Math.min(u, Math.max(ball - (24 - Lh * 5), 8)); if (MV.min >= 85 && ball > 60 && gdOf(pre) < 0 && st.reduce((bi, q, k) => q.sub === 'CB' && !MV.red[pre + k] && (bi < 0 || A2k(q, 'HEA') > A2k(st[bi], 'HEA')) ? k : bi, -1) === i) { u = 86; y = 32 + (i % 2 ? 4 : -4); sprint = true; sitN('뒤진 막판 센터백 공격 가담', 'cb' + pre, 30); } }   // 지고 있는 막판: 헤딩 좋은 센터백 한 명이 최전방으로
            if (ball > 42 && !isH) { const SH = PX_CFG.shape, Lg = SH.len - Lh * SH.lineK - Mn * SH.mentK, R0 = ball - Lg, fl = { CB: 0, FB: 4, DM: 9, CM: 14 }[sub];   // 2단계 팀 대형: 공을 가지고 올라가면 수비 라인까지 통째로 따라 올라감(라인·성향 지시에 따라 팀 길이 약 30~50칸). 높은 라인+공격 성향이면 10명 모두 상대 진영
              if (fl != null) { const lim = sub === 'CB' ? ball - SH.rest : sub === 'DM' ? ball - 8 : 99, fu = Math.min(R0 + fl, lim), cq = pos[pre][i]; if (fu > u) { u = fu; if (cq && fu - uOf(cq.x, d) > SH.push) sprint = true; } } }   // 많이 뒤처졌으면 빠르게 따라 올라감   // 레스트 디펜스: 센터백은 공보다 최소 몇 칸 뒤에 남음
            if (fin && FTS[sub] && !isH) { const t = FTS[sub]; const ty = t[1] === 0 ? (sub === 'W' ? (cutIn > 10 ? (wideY > 0 ? 17 : 47) : (wideY > 0 ? 9 : 55)) : sub === 'FB' ? (wideY > 0 ? 10 : 54) : f[1] * 0.64) : 32 + (i % 2 ? 1 : -1) * t[1]; u = u * 0.3 + t[0] * 0.7; y = y * 0.3 + ty * 0.7; }
            if (hp && !isH) { const hu = uOf(hp.x, d), dx = hu - u, dy = hp.y - y, dist = Math.hypot(dx, dy);
              if (dist > 9 && (sub === 'AM' || sub === 'CM' || sub === 'DM' || sub === 'W')) { const k = clampN((A('VIS') + A('PAS') - 80) / 260, 0.05, 0.4); u += dx * k; y += dy * k; } }
            if (isH && (!MV.paused || MV.pg) && !btgOf(pre, i) && !(MV.dbL && MV.dbL.s === pre && MV.dbL.i === i)) { if (MV.pg && hp) { u = Math.max(u + 16, uOf(hp.x, d) + 15); if (!(MV.pg.pp && MV.pg.pp.as)) y = hp.y + (32 - hp.y) * 0.35; else y = hp.y; sprint = true; } else { u += MV.pg ? 16 : 7; const cr = MV.carry; if (!MV.pg && cr && cr.s === pre && cr.i === i && cr.until > MV.t) { u += PX_CFG.carry.push; if (ball > 50) y += ((Math.abs(y - 32) > 18 ? (y < 32 ? 21 : 43) : 32) - y) * PX_CFG.carry.inward; } } }                                                     // 공 가진 선수는 드리블로 전진
            if (!isH) { const pmv = MV.pm && MV.pm[pre + i], rn = MV.runs && MV.runs[pre + i];                       // 패스 앤 무브 / 미리 뛰는 침투
              if (rn && rn.t0 <= MV.t && rn.until > MV.t) { u = rn.tu; y = rn.ty; sprint = true; } else if (pmv && pmv.until > MV.t) { u = pmv.u; y = pmv.y; sprint = true; } }
            if (!isH) { const rn2 = MV.runs && MV.runs[pre + i]; u = Math.min(u, line[pre] + (rn2 && rn2.early && rn2.t0 <= MV.t && rn2.until > MV.t ? PX_CFG.run.earlyAhead : 0.5)); }                                                  // 오프사이드 라인 지킴(공이 나에게 나가면 아래 '받으러 감'에서 풀림)
          }
          if (atk && Tr > 0 && MV.tOverS === pre && MV.t - (MV.tOver || -99) < 5 && (sub === 'ST' || sub === 'W' || sub === 'AM') && !isH) { u += 7 * Tr; sprint = true; }   // 공 탈취 직후 빠른 역습 침투
          if (act && act.k === 'pass' && act.to.s === pre && act.to.i === i) { if (act.px != null) { const au = uOf(act.px, d), mt = (act.lead || act.thrC) ? 0 : PX_CFG.aim.meet; u = au + (ball - au) * mt; y = act.py + (b.y - act.py) * mt; } else { u += (ball - u) * 0.2; y += (b.y - y) * 0.2; } sprint = true; }   // 도착 지점으로 달려감(공간 패스는 마중 안 함, 발밑 패스는 1~3걸음)
        }
        const tired = clampN((60 - A('STA')) / 120 * (MV.min / 90), 0, 0.35); u = f[0] + (u - f[0]) * (1 - tired);
      } else sprint = true;
      let x = d > 0 ? u : 100 - u;
      if (DS && !gk && DS[i] && !(act && act.k === 'pass' && act.to.s === pre && act.to.i === i)) { x = DS[i].x; y = DS[i].y; sprint = DS[i].sprint; mkO = !!DS[i].mk; dsO = true; }   // 패스를 받으러 가는 선수는 블록 위치 대신 공으로
      if (!gk && MV.chase && MV.chase[pre + i] && hold && hold.s !== pre && !MV.pg && !MV.sp && !act) { const me1 = pos[pre][i]; if (me1 && Math.hypot(me1.x - b.x, me1.y - b.y) < 30) { x = b.x - d * 1.0; y = b.y; sprint = true; } }   // 카드가 예정된 선수: 공 가진 상대에게 달려들어 실제 반칙 장면이 나오게
      if (gk && act && act.k === 'shot' && act.s !== pre) { y = act.out === 'goal' ? act.ty + (act.ty > 32 ? -3 : 3) : act.ty; sprint = true; }   // 슛 막으러 몸을 던짐
      const rcv = act && act.k === 'pass' && act.to.s === pre && act.to.i === i, rg = rcv || dsO || (isH && gk) ? [2, 98] : (ROLE_U[sub] || [3, 97]); let uu = uOf(x, d); uu = c01(uu, rg[0], rg[1]); x = d > 0 ? uu : 100 - uu;   // 받으러 가는 선수는 범위 제한 없음
      { let nx = c01(x, 2.5, 97.5), ny = c01(y, 3, 61);
        if (!gk && !sprint && !kick && !isH) {                                                                                  // 개인 능력치: 포지셔닝(POS)·판단(DEC)이 낮으면 위치가 흔들리고 반응이 늦음
          const tacR = MV.tacR ? MV.tacR[pre] : 60, amp = clampN((68 - A('POS')) / 10, 0, 3) * clampN(1.3 - (tacR - 40) / 100, 0.5, 1.2) * (mkO ? 0.15 : 1), ph = (MV.t || 0);
          nx += amp * Math.sin(ph * 0.37 + i * 1.7); ny += amp * Math.cos(ph * 0.29 + i * 2.3);
          const pv = MV.tgt[pre][i], kk = mkO ? clampN(0.9 + (A('MAR') - 60) / 300, 0.8, 1) : clampN(0.42 + (A('DEC') - 50) / 130 + (tacR - 60) / 400, 0.25, 0.95); if (pv) { nx = pv.x + (nx - pv.x) * kk; ny = pv.y + (ny - pv.y) * kk; } }
        MV.tgt[pre][i] = { x: c01(nx, 2.5, 97.5), y: c01(ny, 3, 61), sprint }; }
    });
  };
  place('m'); place('o');
  try { if (MV.poss) atkSupport(M, MV.poss); } catch (e) {}
  try { if (MV.poss) shapeAtk(M, MV.poss); } catch (e) {}
  try { tacFoul(M); } catch (e) {}
  { const L = MV.dbL; if (L && L.k === 'th' && MV.tgt && MV.tgt[L.s] && MV.tgt[L.s][L.i] && MV.holder && MV.holder.s === L.s && MV.holder.i === L.i) MV.tgt[L.s][L.i] = { x: L.x, y: L.y < 32 ? -0.4 : 64.4, sprint: true }; }   /* 스로인: 공 옆 터치라인 밖으로 가서 던짐 */
  { const L = MV.dbL; if (L && L.k !== 'th' && MV.tgt && MV.tgt[L.s] && MV.tgt[L.s][L.i] && MV.holder && MV.holder.s === L.s && MV.holder.i === L.i) { const dk = L.s === 'm' ? dM_(M) : -dM_(M); MV.tgt[L.s][L.i] = { x: L.x - dk * 1.1, y: L.y, sprint: Math.hypot((MV.pos[L.s][L.i] || { x: L.x }).x - L.x, (MV.pos[L.s][L.i] || { y: L.y }).y - L.y) > 4 }; } }   /* 멀면 뛰어서 공 앞으로 */   // 세트피스 키커: 공 바로 뒤에 서서 참
  if (MV.cele || MV.regroup > 0 || (MV.goalRes && !MV.intro && !MV.pg)) applyCele(M); else if (MV.sp) applySp(M);   // 킥오프 대기 중엔 모두 자기 진영 킥오프 자리로
  if (MV.pg) pgTargets(M);
  if (MV.force) for (const k in MV.force) { const F = MV.force[k], tg = MV.tgt[k[0]]; if (tg && tg[+k.slice(1)]) tg[+k.slice(1)] = { x: F.x, y: F.y, sprint: !MV.introWalk }; }   // 장면 진입: 목표 위치로 전력 질주
  if (MV.offRun) { const R = MV.offRun, q = MV.pos[R.s][R.i], tg = MV.tgt[R.s]; if (MV.t - R.t > 5 || !q || MV.poss !== R.s || MV.sp || MV.pg) MV.offRun = null; else if (tg && tg[R.i]) { const d = R.s === 'm' ? dM_(M) : -dM_(M); tg[R.i] = { x: d > 0 ? R.u : 100 - R.u, y: q.y, sprint: true }; } }   // 엔진 오프사이드용 이른 침투
  if (MV.goalRes && !MV.intro) for (const pre of ['m', 'o']) sideOf(pre).forEach((p, i) => { const k = koSpot(M, pre, i); if (k && MV.tgt[pre][i]) MV.tgt[pre][i] = { x: k.x, y: k.y, sprint: true }; });   // 킥오프 대기: 차는 선수가 공 뒤로
}
function applyCele(M) {                                   // 골 세레머니·재정렬: 순간이동 없이 달려서 이동
  const C = MV.cele, D = { m: dM_(M), o: -dM_(M) };
  for (const pre of ['m', 'o']) sideOf(pre).forEach((p, i) => {
    if (!MV.tgt[pre][i]) return;
    const f = fxy(pre, i), fx = D[pre] > 0 ? f[0] : 100 - f[0], fy = f[1] * 0.64;
    if (!C) { const k = koXY(M, pre, i); MV.tgt[pre][i] = { x: k.x, y: k.y, sprint: true }; return; }
    if (pre === C.s && i === C.si) MV.tgt[pre][i] = { x: C.cx, y: C.cy, sprint: true };
    else if (pre === C.s && i > 0) { const sc = MV.pos[pre][C.si] || { x: C.cx, y: C.cy }, a = i * 0.85, r = 2.6 + (i % 3) * 0.9; MV.tgt[pre][i] = { x: c01(sc.x + Math.cos(a) * r, 2.5, 97.5), y: c01(sc.y + Math.sin(a) * r, 3, 61), sprint: true }; }
    else MV.tgt[pre][i] = { x: fx, y: fy, sprint: false };
  });
}
function movePitch() { const M = G0().mm; if (!M || !MV || !MV.pos) return; retarget(M); if (!MV.raf) MV.raf = requestAnimationFrame(frame); }
function lbl(t) { if (MV) MV.lbl = { t, l: 1 }; }
function koXY(M, pre, i) {                                                                // 킥오프 대형: 모두 자기 진영, 킥오프 안 하는 팀은 센터서클 밖
  const d = pre === 'm' ? dM_(M) : -dM_(M), b = fxy(pre, i), y = b[1] * 0.64, kick = MV && MV.goalRes ? MV.goalRes === pre : true; let u = Math.min(b[0], 47.5);
  if (!kick && Math.abs(y - 32) < 9.6) u = Math.min(u, 50 - Math.sqrt(9.6 * 9.6 - (y - 32) * (y - 32)));
  return { x: d > 0 ? u : 100 - u, y }; }
function resetPos(M, soft) { const f = (st, pre) => st.forEach((p, i) => { const c = MV.pos[pre][i], ko = koSpot(M, pre, i) || koXY(M, pre, i); if (c && !(soft && Math.hypot(c.x - ko.x, c.y - ko.y) > 2.4)) { c.x = ko.x; c.y = ko.y; c.vx = c.vy = 0; } }); f(MV.mst, 'm'); f(MV.ost, 'o'); MV.run = {}; }
function koSpot(M, pre, i) { if (!MV || MV.goalRes !== pre || MV.pg || i !== Math.min(6, sideOf(pre).length - 1)) return null; const d = pre === 'm' ? dM_(M) : -dM_(M); return { x: 50 - d * 0.9, y: 32 }; }   // 킥오프 차는 선수는 공 바로 뒤
function kickoffTargets(M) { if (MV && MV.ne && MV.ne.ko) return Object.assign({}, MV.ne.ko); const F = {}; for (const pre of ['m', 'o']) sideOf(pre).forEach((p, i) => { F[pre + i] = koSpot(M, pre, i) || koXY(M, pre, i); }); return F; }
function walkToKickoff(M, done, maxMs) {                                                  // 선수들이 실제로 걸어서 킥오프 위치로 이동 → 다 도착하면 시작
  MV.force = kickoffTargets(M); MV.introWalk = false; MV.paused = true; MV.regWalk = true; const t0 = nowR(), F0 = MV.force;
  const chk = () => { if (!MV || MV.over || MV.force !== F0) { if (MV) MV.regWalk = false; return; } let ok = true;
    for (const k in F0) { const c = MV.pos[k[0]][+k.slice(1)], F = F0[k]; if (c && !MV.red[k] && Math.hypot(c.x - F.x, c.y - F.y) > 1.6) { ok = false; break; } }
    if (ok || nowR() - t0 > (maxMs || 8000)) { MV.force = null; MV.regWalk = false; if (MV.ne) { for (const k in F0) { const c = MV.pos[k[0]][+k.slice(1)]; if (c) { c.x = F0[k].x; c.y = F0[k].y; c.vx = c.vy = 0; } } } else resetPos(G0().mm || M, true); if (done) done(); else if (!MV.htWait && !MV.talk && !MV.momentOpen && !MV.pg && !MV.lead && !MV.sp && !MV.pen && !MV.so && !MV.mgrPanel && !MV.intro) MV.paused = false; } else later(chk, 200); };
  later(chk, 400); }
function swapEnds(M, walk) {                                                              // 진영 교체: 공격 방향을 뒤집고 킥오프 대형으로(walk면 걸어서 이동)
  if (!MV || !MV.pos) return; if (MV.act && MV.act.cnEv) cnUndo(MV.act.cnEv); MV.flip = !MV.flip; MV.act = null; MV.rs = null; MV.sp = null; MV.ln = null; MV.holder = null; MV.lbl = null;
  if (walk && !MV.fast && !MV.hlFast && !MV.skipping) walkToKickoff(M); else { resetPos(M); MV.ball.x = 50; MV.ball.y = 32; if (MV.ref) { MV.ref.x = 50 - dM_(M) * 6; MV.ref.y = 40; } } }   // 걸어서 돌아갈 땐 심판도 걸어감(순간이동 없이)
function sideOf(s) { return s === 'm' ? MV.mst : MV.ost; }
// ===== 경기 화면 측정 카운터(MV.cnt, 판단에는 쓰지 않음) =====
function pstatOn() { return MV && !MV.pg && !MV.sp && !MV.pen && !MV.so && !MV.lead && !MV.over; }
function pstatPass(h0, s, i) { if (!h0 || h0.s !== s || !pstatOn()) return; const M = G0().mm, p0 = MV.pos[s][h0.i], p1 = MV.pos[s][i]; if (!M || !p0 || !p1) return;
  const d = s === 'm' ? dM_(M) : -dM_(M), u0 = uOf(p0.x, d), fw = uOf(p1.x, d) - u0, c = MV.cnt || (MV.cnt = {});
  c.passN = (c.passN || 0) + 1; if (fw > 4) c.fwd = (c.fwd || 0) + 1; else if (fw < -4) c.bwd = (c.bwd || 0) + 1;
  if (u0 > 66) { c.pa3 = (c.pa3 || 0) + 1; if (fw < -4) { c.back3 = (c.back3 || 0) + 1; if (u0 >= 84 && uOf(p1.x, d) > 83 && Math.abs(p1.y - 32) < 20) c.cut3 = (c.cut3 || 0) + 1; else if (u0 >= 80 && Math.abs(p0.y - 32) < 18) { const os = s === 'm' ? 'o' : 'm'; let nd = 1e9; MV.pos[os].forEach((q, j) => { if (j && q && !MV.red[os + j]) nd = Math.min(nd, Math.hypot(q.x - p0.x, q.y - p0.y)); }); c.backDz = (c.backDz || 0) + 1; if (nd > 4) c.backFree = (c.backFree || 0) + 1; } } } }
function pstatFrame(M) { const h = MV.holder; if (!h || !pstatOn()) return; const q = MV.pos[h.s][h.i]; if (!q) return; const d = h.s === 'm' ? dM_(M) : -dM_(M), u = uOf(q.x, d), c = MV.cnt || (MV.cnt = {});
  const P = MV.pst; if (P && P.s === h.s) { if (u > P.max) P.max = u; if (!P.f3 && u > 66) { P.f3 = 1; c.f3 = (c.f3 || 0) + 1; } }
  else { if (P) { c.prog = (c.prog || 0) + Math.max(0, P.max - P.u0); c.possN = (c.possN || 0) + 1; } MV.pst = { s: h.s, u0: u, max: u, f3: u > 66 ? 1 : 0 }; }
  const key = h.s + h.i; if (MV.pstH !== key) { MV.pstH = key; if (u > 83 && Math.abs(q.y - 32) < 20) c.box = (c.box || 0) + 1; } }
function pmChoose(s, pi, ri) { const M = G0().mm; if (!M || !MV.pos) return; const C = PX_CFG.pm, d = s === 'm' ? dM_(M) : -dM_(M), P0 = MV.pos[s][pi], R0 = MV.pos[s][ri], who = sideOf(s)[pi], sub = who.sub, os = s === 'm' ? 'o' : 'm'; if (!P0 || !R0) return;
  const ru = uOf(R0.x, d), X = (uu) => d > 0 ? uu : 100 - uu, foes = (MV.pos[os] || []).map((q, j) => ({ q, j })).filter(o => o.j && o.q && !MV.red[os + o.j]);
  const near = (x, y) => foes.reduce((a, o) => Math.min(a, Math.hypot(o.q.x - x, o.q.y - y)), 99), half = sub === 'DM' || sub === 'CB' ? C.defHalf : 1, opts = [];
  { let fj = null, fd = 3.5; foes.forEach(o => { const dd = Math.hypot(o.q.x - R0.x, o.q.y - R0.y); if (dd < fd) { fd = dd; fj = o; } });
    if (fj) { const tu = c01(uOf(fj.q.x, d) + 6, 5, 96), ty = c01(fj.q.y + (fj.q.y < 32 ? 2 : -2), 4, 60); opts.push({ k: 'onetwo', u: tu, y: ty, S: (C.onetwo[0] + C.onetwo[1] * nA(who, 'OTB')) * half }); } }
  const wide = R0.y < 16 || R0.y > 48;
  if (wide && (sub === 'FB' || sub === 'CM')) opts.push({ k: 'overlap', u: c01(ru + 12, 5, 96), y: R0.y < 32 ? 5 : 59, S: (C.overlap[0] + C.overlap[1] * nA(who, 'WOR') + .08 * (TK(s).ment - 1)) * half });
  if (wide) opts.push({ k: 'underlap', u: c01(ru + 10, 5, 96), y: R0.y < 32 ? 21 : 43, S: C.underlap[0] + C.underlap[1] * nA(who, 'OTB') });
  { const a1 = { u: c01(ru + 9, 5, 96), y: c01(R0.y + 10, 4, 60) }, a2 = { u: c01(ru + 9, 5, 96), y: c01(R0.y - 10, 4, 60) }, b = near(X(a1.u), a1.y) >= near(X(a2.u), a2.y) ? a1 : a2; opts.push({ k: 'support', u: b.u, y: b.y, S: C.support }); }
  opts.push({ k: 'home', u: null, S: C.home - C.homeWOR * nA(who, 'WOR') });
  opts.forEach(o => { if (o.u != null) o.S += C.free * Math.min(8, near(X(o.u), o.y)); });
  { const q = (nA(who, 'WOR') + nA(who, 'OTB') + nA(who, 'DEC') + 0.5 * nA(who, 'TEC')) / 3.5, mv = clampN(0.55 + 0.6 * q, 0.05, 1.15) * (0.15 + 0.85 * efOf(s, pi)); opts.forEach(o => { if (o.k === 'home') o.S += (1 - Math.min(1, mv)) * C.lazy; else o.S *= mv; }); }   // 8단계: 능력치(활동량·오프더볼·판단·기술)가 낮거나 지치면 패스하고 제자리, 좋으면 패스하고 공간으로
  const pick = softPick(opts, C.tau); if (!pick) return; cntAdd('pm_' + pick.k); if (pick.k === 'home') return;
  const dur = C.durMin + rnd2() * (C.durMax - C.durMin); (MV.pm || (MV.pm = {}))[s + pi] = { u: pick.u, y: pick.y, until: MV.t + dur, k: pick.k };
  if (pick.k === 'onetwo') (MV.pmw || (MV.pmw = {}))[s + pi] = MV.t + dur; }
function stealTo(s, i, sp) { MV.nps = 1; try { passTo(s, i, sp); } finally { MV.nps = 0; } }   // 태클·몸싸움·골키퍼가 덮친 공: 공은 넘어가지만 패스 기록(시도·실패)에는 넣지 않음
function passTo(s, i, sp) { const h0 = MV.holder; MV.dbL = null; pstatPass(h0, s, i); MV.rt = 0;   // 패스 순간 바로 목표 다시 계산(받는 선수 즉시 출발)
  if (h0 && MV.st && !MV.pg && !MV.nps) { const t0 = MV.st[h0.s]; t0.pa++; if (h0.s !== s) t0.pm++; if (h0.s === 'm' && MV.mst[h0.i] && MV.mst[h0.i].me) { MV.my.pa++; if (s !== 'm') MV.my.pm++; } }
  if (h0 && h0.s === s && MV.pg && MV.pg.s === s && MV.pg.si === i) MV.pg.kN = MV.rbN || 0;
  try { const M0 = G0().mm, q0 = h0 && MV.pos[s][h0.i], q1 = MV.pos[s][i]; if (M0 && q0 && q1 && h0.s === s && i !== 0) { const dd = s === 'm' ? dM_(M0) : -dM_(M0); if (uOf(q1.x, dd) < uOf(q0.x, dd) - 6) MV.trig = { s: s === 'm' ? 'o' : 'm', until: MV.t + 1.8, k: '백패스' }; } } catch (e) {}   // 4단계 압박 신호: 뒤로 돌리는 패스가 나가면 상대가 같이 조여 옴   // VAR 판독: 득점자에게 패스가 나간 순간(리플레이 기록 번호)
  const ps = h0 && sideOf(h0.s)[h0.i]; MV.act = { k: 'pass', to: { s, i }, sp: sp * 0.78, pas: ps ? PA(ps, 'PAS') : 55, from: h0 ? h0.s : null }; MV.holder = null;
  if (h0 && h0.s === s && h0.i !== 0 && !MV.pg) { try { pmChoose(s, h0.i, i); } catch (e) {} }   // 패스 앤 무브: 원투·오버랩·언더랩·지원 각도 중 빈 곳으로
}
function passAim(A2, q) {                                                                     // 3-1 도착 지점: 받는 선수가 달리는 방향 × 속도 × 공 도착 시간(3번 반복) + 리드
  const T = PX_CFG.aim, b = MV.ball, sp = Math.max(10, A2.sp || 30), M = G0().mm, d = A2.to.s === 'm' ? dM_(M) : -dM_(M), run = MV.runs && MV.runs[A2.to.s + A2.to.i], thr = !!(A2.lead || A2.thrC);
  let vx = q.vx || 0, vy = q.vy || 0;
  if (thr) { const p = sideOf(A2.to.s)[A2.to.i], vm = (8 + PA(p, 'PAC') / 9) * T.runFrac; let dx = d, dy = 0; if (run && run.t0 <= MV.t) { dx = (d > 0 ? run.tu : 100 - run.tu) - q.x; dy = run.ty - q.y; } const L = Math.hypot(dx, dy) || 1; vx = dx / L * vm; vy = dy / L * vm; }
  else { vx *= .6; vy *= .6; }
  let px = q.x, py = q.y; for (let k = 0; k < T.iters; k++) { const t = Math.hypot(px - b.x, py - b.y) / sp; px = q.x + vx * t; py = q.y + vy * t; }
  if (thr) { const L = Math.hypot(vx, vy) || 1, ld = T.leadMin + rnd2() * (T.leadMax - T.leadMin); px += vx / L * ld; py += vy / L * ld; }
  { const p = sideOf(A2.to.s)[A2.to.i], vr = (8 + PA(p, 'PAC') / 9) * T.reach, dR = Math.hypot(px - q.x, py - q.y), tB = Math.hypot(px - b.x, py - b.y) / sp;   // 받는 선수가 공보다 늦게 닿는 지점이면 닿을 수 있는 곳으로
    if (dR > 0.5 && dR / vr > tB + T.slack) { const k = Math.max(0, (tB + T.slack) * vr / dR); px = q.x + (px - q.x) * k; py = q.y + (py - q.y) * k; } }
  A2.px = c01(px, 1.5, 98.5); A2.py = c01(py, 1, 63); }
function passWait(A2, tx, ty, dt) {                                                            // 공이 먼저 도착하면 받는 선수가 올 때까지 그 자리(최대 1.6초)
  if (A2.k !== 'pass' || A2.px == null) return false; const q = MV.pos[A2.to.s] && MV.pos[A2.to.s][A2.to.i]; if (!q || Math.hypot(q.x - tx, q.y - ty) <= PX_CFG.aim.waitR) return false;
  if (A2.re) return false; A2.re = 1; cntAdd('reaim'); const v = Math.hypot(q.vx || 0, q.vy || 0), lead = Math.min(1.2, v * 0.08); A2.px = c01(q.x + (v > 0.5 ? (q.vx / v) * lead : 0), 1.5, 98.5); A2.py = c01(q.y + (v > 0.5 ? (q.vy / v) * lead : 0), 1, 63); A2.sp *= PX_CFG.aim.slow; return true; }   // 멈추지 않고 받는 선수 쪽으로 감속하며 굴러감
function airK(p) { return p ? clampN(((PA(p, 'HEA') + PA(p, 'STR') + PA(p, 'JUM')) / 3 - 60) / 15, 0, 1) : 0; }   // 공중볼에 강한 정도(0~1)
const LOFT = { '로빙 스루패스': 2.6, '수비 뒷공간 롱볼': 3.4, '반대 전환 롱킥': 3.0, '대지를 가르는 대각선 롱패스': 3.2, '반대쪽으로 띄운 전환 패스': 2.2 };   // 띄워 차는 패스 종류와 높이
function sweepK(os) { const g = sideOf(os)[0]; if (!g) return 0; return clampN(0.35 + (TK(os).line - 1) * 0.25 + ((PA(g, 'REF') + PA(g, 'AER') + PA(g, 'KIC')) / 3 - 60) / 40, 0, 1); }   // 골키퍼가 수비 뒤 공간을 쓸어 주는 정도
function gkSweep(M, A2, d) {                                                                    // 땅볼 스루패스: 받을 선수보다 골키퍼가 먼저 닿으면 박스 밖까지 나와 걷어냄
  if (A2.px == null || MV.pg || MV.pen || MV.so || MV.sp || MV.lead || MV.momentOpen || MV.talk) return; const os = A2.from === 'm' ? 'o' : 'm', g = MV.pos[os][0], gp = sideOf(os)[0], rq = MV.pos[A2.to.s][A2.to.i], rp = sideOf(A2.to.s)[A2.to.i]; if (!g || !gp || !rq || !rp || MV.red[os + '0']) return;
  const lu = uOf(A2.px, d); if (lu < 70 || Math.abs(A2.py - 32) > 26) return; { const us = MV.pos[os].map((q, j) => j && q && !MV.red[os + j] ? uOf(q.x, d) : null).filter(v => v != null).sort((a, b) => b - a); if (us.length && lu < us[0] - 1) return; } /* 수비 라인 뒤로 떨어지는 공만 */ const sk = sweepK(os), inBox = lu > 83 && Math.abs(A2.py - 32) < 20; if (!inBox && sk < 0.25) return;
  const tR = Math.hypot(A2.px - rq.x, A2.py - rq.y) / (8 + PA(rp, 'PAC') / 9), tG = Math.hypot(A2.px - g.x, A2.py - g.y) / (8 + 4 * sk + ((PA(gp, 'REF') || 60) - 50) / 20);
  if (tG > tR + (inBox ? 0.1 + 0.5 * sk : 0.25 + 0.8 * sk) || rnd2() > 0.65 + sk * 0.3) return; { const t0 = MV.st && MV.st[A2.from]; if (t0) t0.pm++; } /* 골키퍼가 조금 늦어도 미리 읽고 뛰어나옴(스위퍼 성향일수록) */ A2.to = { s: os, i: 0 }; A2.lane = 1; A2.aer = inBox ? '골키퍼가 먼저 나와 잡아냄' : '골키퍼가 박스 밖까지 나와 걷어냄'; if (!inBox) sitN('골키퍼 스위퍼', 'sw' + os, 4); cntRaw('aerGK'); }
function aerialDuel(M, A2, d) {                                                               // 띄운 패스: 떨어지는 지점에 상대가 먼저 닿으면 헤딩 걷어내기·골키퍼 처리(머리 위 패스가 늘 연결되지 않게)
  if (A2.px == null || MV.pg || MV.pen || MV.so || MV.sp || MV.lead || MV.momentOpen || MV.talk) return; const os = A2.from === 'm' ? 'o' : 'm', rq = MV.pos[A2.to.s][A2.to.i], rp = sideOf(A2.to.s)[A2.to.i]; if (!rq || !rp) return;
  const spd = (p) => 8 + PA(p, 'PAC') / 9, tR = Math.hypot(A2.px - rq.x, A2.py - rq.y) / spd(rp);
  const lu = uOf(A2.px, d), inBox = lu > 83 && Math.abs(A2.py - 32) < 20, swp = !inBox && lu > 72 && Math.abs(A2.py - 32) < 26 && sweepK(os) > 0.3; let best = null;   // 스위퍼 골키퍼: 라인이 높거나 판단 좋은 골키퍼는 박스 밖까지 나옴
  MV.pos[os].forEach((q, j) => { if (!q || MV.red[os + j]) return; if (j === 0 && !inBox && !swp) return; const p = sideOf(os)[j], tj = Math.hypot(A2.px - q.x, A2.py - q.y) / spd(p) * (j === 0 ? 0.8 : 1); if (!best || tj < best.t) best = { j, t: tj, p }; });
  if (!best) return; const gap = tR - best.t, aer = (p) => (PA(p, 'HEA') + PA(p, 'JUM') + PA(p, 'STR')) / 3;
  let pW = gap > 0.35 ? 0.85 : gap > -0.15 ? clampN(0.5 + (aer(best.p) - aer(rp)) / 120 + gap * 0.5, 0.2, 0.8) : 0.08; if (best.j === 0) pW = Math.min(0.92, pW + 0.1);
  if (rnd2() >= pW) { cntRaw('aerOK'); return; } const t0 = MV.st && MV.st[A2.from]; if (t0) t0.pm++;
  A2.to = { s: os, i: best.j }; A2.lane = 1; if (best.j !== 0 && lu < 78 && rnd2() < 0.55) A2.sb = 1;   // 하프라인 쪽 헤딩 경합은 대개 세컨드볼 다툼으로
  if (best.j === 0 && !inBox) sitN('골키퍼 스위퍼', 'sw' + os, 4); A2.aer = best.j === 0 ? (inBox ? '골키퍼가 먼저 나와 잡아냄' : '골키퍼가 박스 밖까지 나와 걷어냄') : A2.sb ? '헤딩 경합' : rnd2() < 0.6 ? '수비가 공중볼을 먼저 따냄' : '수비가 먼저 끊어냄'; cntRaw(best.j === 0 ? 'aerGK' : 'aerDF'); }
function laneCheck(M, A2, tx, ty) {                                                         // 패스 길목 차단: 상대 수비수가 패스 라인 근처에 있으면 인터셉트 가능
  if (!A2.from || A2.to.s !== A2.from || A2.hi || A2.cross || MV.pg || MV.pen || MV.so || MV.sp || MV.lead || MV.momentOpen || MV.talk) return;
  const os = A2.from === 'm' ? 'o' : 'm', x0 = A2.x0, y0 = A2.y0, vx = tx - x0, vy = ty - y0, L2 = vx * vx + vy * vy; if (L2 < 36) return;
  let best = null;
  MV.pos[os].forEach((q, j) => { if (j === 0 || !q || MV.red[os + j]) return; const t = ((q.x - x0) * vx + (q.y - y0) * vy) / L2; if (t < 0.12 || t > 0.92) return; const dist = Math.hypot(x0 + vx * t - q.x, y0 + vy * t - q.y); if (dist > 2.6) return;
    const p = sideOf(os)[j], boxIn = (() => { const dA = A2.from === 'm' ? dM_(M) : -dM_(M), uu = uOf(tx, dA); return uu > 82 && Math.abs(ty - 32) < 22; })(), pr = (boxIn ? 1.1 : 1) * (1 - dist / 2.6) * 0.26 * (0.5 + (PA(p, 'POS') + PA(p, 'AGI') + PA(p, 'TAK')) / 300) * clampN(44 / A2.sp, 0.7, 1.4) * (1 + (TK(os).press - 1) * 0.12);
    if (rnd2() < pr && (!best || dist < best.dist)) best = { j, dist }; });
  if (best && rnd2() < 0.05 && canStage()) { const q = MV.pos[os][best.j], dA = A2.from === 'm' ? dM_(M) : -dM_(M); if (q && uOf(q.x, dA) < 78) { MV.handReq = { s: os, i: best.j, t: MV.t }; MV.act = null; lbl('핸드볼!'); MV.ball.x = q.x; MV.ball.y = q.y; foulScene(M, { s: A2.from, p: sideOf(os)[best.j], at: { x: q.x, y: q.y } }); return; } }
  if (best) { const t0 = MV.st && MV.st[A2.from]; if (t0) t0.pm++; A2.to = { s: os, i: best.j }; A2.lane = 1; { const iq = MV.pos[os][best.j]; if (iq) { A2.px = iq.x; A2.py = iq.y; } } (MV.cnt || (MV.cnt = {})).lane = ((MV.cnt || {}).lane || 0) + 1; lbl('인터셉트!'); }
}
function missOut(gd, nd, ay, fin) {   // 골이 아닌 슛의 결과: 가까우면 골키퍼가 막거나 수비가 몸으로 막음(빈 골문 옆으로 빗나가는 장면 X), 멀수록 빗나감도 섞임
  const r = rnd2(); if (gd < 12) return nd < 3 ? (r < 0.6 ? 'block' : 'save') : (r < 0.86 ? 'save' : ay > 10 && r < 0.96 ? 'wide' : 'post');
  if (gd < 18) return r < 0.5 - fin ? 'save' : r < 0.72 ? (nd < 3 ? 'block' : 'wide') : r < 0.97 ? 'block' : 'post';
  return r < 0.42 - fin ? 'save' : r < 0.7 - fin ? 'wide' : r < 0.97 ? 'block' : 'post'; }
function shoot(M, out, sty, fix) { MV.dbL = null;                                                    // fix: 결과 문구가 이미 정해진 슛(내 선택 장면) → 화면 결과를 바꾸지 않음
  const fix0 = out;
  const h = MV.holder, s = h.s, d = s === 'm' ? dM_(M) : -dM_(M), os = s === 'm' ? 'o' : 'm', cur = MV.pos[s][h.i], gx = d > 0 ? 99 : 1;
  let t = { x: gx, y: 32 }, to = null;
  if (out === 'goal') { const kq = MV.pos[os][0], sg = kq && Math.abs(kq.y - 32) > 0.4 ? (kq.y > 32 ? -1 : 1) : (rnd2() < 0.5 ? -1 : 1); t = { x: gx, y: 32 + sg * (1.3 + rnd2() * 1.6) }; }   // 골문 안쪽(기둥 ±3.34칸 안), 골키퍼 반대쪽
  else if (out === 'wide') { const g0 = Math.hypot(100 - uOf(cur.x, d), cur.y - 32); t = { x: gx, y: 32 + (rnd2() < 0.5 ? -1 : 1) * (4 + rnd2() * clampN(g0 * 0.22, 1.5, 7)) }; }   // 빗나감: 가까울수록 골대 바로 옆(가까이서 코너 쪽으로 차는 일 없게)
  else if (out === 'post') t = { x: gx, y: 32 + (rnd2() < 0.5 ? -1 : 1) * 3.3 };   // 기둥
  else if (out === 'save') t = { x: MV.pos[os][0].x, y: MV.pos[os][0].y, dv: 32 + (rnd2() < 0.5 ? -1 : 1) * (0.9 + rnd2() * 2.1) };   // 선방할 공도 구석 쪽으로(키퍼가 몸을 날림)
  else { let bi = -1, bd = 1e9; const u0 = uOf(cur.x, d), vx = gx - cur.x, vy = 32 - cur.y, L2 = vx * vx + vy * vy || 1;
    MV.pos[os].forEach((q, i) => { if (i === 0 || !q || MV.red[os + i]) return; const tt = ((q.x - cur.x) * vx + (q.y - cur.y) * vy) / L2; if (tt < 0.02 || tt > 0.8 || uOf(q.x, d) < u0) return; const lat = Math.hypot(cur.x + vx * tt - q.x, cur.y + vy * tt - q.y), dd = Math.hypot(q.x - cur.x, q.y - cur.y); if (lat < 3.2 && dd < 14 && dd < bd) { bd = dd; bi = i; } });   // 슛 길목의 수비
    if (bi < 0 && fix) MV.pos[os].forEach((q, i) => { if (i === 0 || !q || MV.red[os + i] || uOf(q.x, d) < u0 - 2) return; const dd = Math.hypot(q.x - cur.x, q.y - cur.y); if (dd < 18 && dd < bd) { bd = dd; bi = i; } });   // 문구가 '수비에 막힘'이면 조금 떨어진 수비라도 막게
    if (bi < 0) { out = !fix && rnd2() < 0.5 ? 'wide' : 'save'; if (out === 'save') t = { x: MV.pos[os][0].x, y: MV.pos[os][0].y, dv: 32 + (rnd2() < 0.5 ? -1 : 1) * (0.9 + rnd2() * 2.1) }; else { const g0 = Math.hypot(100 - u0, cur.y - 32); t = { x: gx, y: 32 + (rnd2() < 0.5 ? -1 : 1) * (4 + rnd2() * clampN(g0 * 0.22, 1.5, 7)) }; } } else to = { s: os, i: bi }; }
  { const u3 = uOf(cur.x, d), g3 = Math.hypot(100 - u3, cur.y - 32); let nd3 = 1e9; MV.pos[os].forEach((q, i) => { if (i && q && !MV.red[os + i]) nd3 = Math.min(nd3, Math.hypot(q.x - cur.x, q.y - cur.y)); });   /* 골문 앞 노마크에서 골대 옆으로 빗나가는 장면은 일부러 안 넣는 것처럼 보임: 골키퍼 정면(선방)으로 */
    if (!fix && out === 'wide' && g3 < 13 && nd3 > 3.5 && Math.abs(cur.y - 32) < 14) { out = 'save'; t = { x: MV.pos[os][0].x, y: MV.pos[os][0].y, dv: 32 + (rnd2() < 0.5 ? -1 : 1) * (0.9 + rnd2() * 2.1) }; } }
  if (fix) cntRaw('fix_' + (out === fix0 ? 'ok' : 'bad'));                             // 측정용: 정해진 결과대로 연출됐는지
  let eh = 0.4 + rnd2() * 1.4;                                                   // 슛이 골문에 도착하는 높이(화면용)
  if (!sty && !MV.pg) { const u1 = uOf(cur.x, d), g1 = Math.hypot(100 - u1, cur.y - 32), hiB = MV.rcvHi > 0 && MV.t - MV.rcvHi < 0.5; const r = rnd2();
    sty = hiB ? (r < 0.6 ? 'header' : 'volley') : g1 > 22 ? (r < 0.4 ? 'knuckle' : r < 0.75 ? 'curve' : 'drive') : g1 < 9 ? (r < 0.5 ? 'tap' : 'first') : (r < 0.25 ? 'chip' : r < 0.5 ? 'curve' : r < 0.75 ? 'low' : null); }
  if (out === 'wide' && rnd2() < 0.45) { eh = 3.1 + rnd2() * 1.6; t.y = 32 + (rnd2() * 2 - 1) * 3; }               // 골대 위로 날아감
  else if (out === 'wide') eh = 0.3 + rnd2() * 1.4;
  if (out === 'post') { if (rnd2() < 0.45) { eh = 2.44; t.y = 32 + (rnd2() * 2 - 1) * 3; } else eh = 0.4 + rnd2() * 1.8; }   // 크로스바 / 좌우 기둥
  if (out === 'save') eh = 0.25 + rnd2() * 2.0; if (out === 'block') eh = 0.6;
  if (out === 'goal') eh = sty === 'chip' ? 1.9 : sty === 'low' || sty === 'tap' ? 0.25 : 0.3 + rnd2() * 1.9;
  if (MV.st) { const u0 = uOf(cur.x, d), gd0 = Math.hypot(100 - u0, cur.y - 32) * 1.05, xg0 = clampN(0.85 * Math.exp(-gd0 / 11) * (1 - 0.35 * Math.min(1, Math.abs(cur.y - 32) / 30)), 0.02, 0.8), S0 = MV.st[s]; S0.sh++; S0.xg += out === 'goal' ? Math.max(xg0, 0.08) : xg0; if (out === 'goal' || out === 'save') S0.sot++; }
  { const u2 = uOf(cur.x, d), g2 = Math.hypot(100 - u2, cur.y - 32); let nd2 = 1e9; MV.pos[os].forEach((q, i) => { if (i && q && !MV.red[os + i]) nd2 = Math.min(nd2, Math.hypot(q.x - cur.x, q.y - cur.y)); }); cntRaw('sh_' + out); if (g2 < 16 && nd2 > 4) { const src = MV.pg ? (MV.pg.ng ? 'ch' : 'pg') : (MV.shSrc || 'etc'); cntRaw('v1_' + (out === 'goal' ? 'g' : out)); cntRaw('v1s_' + src + '_' + (out === 'goal' ? 'g' : out)); } MV.shSrc = null; }   // 측정용 카운터(화면에 영향 없음)
  MV.act = { k: 'shot', tx: t.x, ty: t.y, sp: 56, out, s, to, eh, sty: sty || 'drive' }; if (t.dv != null) { MV.act.dvY = t.dv; MV.act.ty = t.dv; }   /* 선방: 공이 가는 구석(키퍼가 그쪽으로 몸을 날림) */ MV.holder = null; MV.gkHold = false; lbl('슛!');
  const SY = SHOT_STY[sty]; if (SY) { MV.act.h0 = SY.h; MV.act.sp = SY.sp; if (SY.dev) MV.act.dev = SY.dev * (footOf(sideOf(s)[h.i]) === 'L' ? 1 : -1) * d; if (SY.cy != null && out === 'goal') MV.act.ty = 32 + (t.y > 32 ? 1 : -1) * SY.cy; lbl(SY.t); }
  if (MV.pg && MV.pg.ng) { chanceEnd(M, s, h.i, os); return; }
  if (out !== 'goal') { const nm = esc(sideOf(s)[h.i].name); resLater({ min: MV.min, ic: IC.target, cls: '', t: `${nm}의 슛 — ${({ save: '골키퍼 선방', wide: '골대를 벗어남', block: '수비가 막아냄', post: '골대를 때림' })[out]}` }); }
}
// 슛 결과 문구·배너는 공이 도착한 순간(슛 동작이 끝날 때)에: 차는 순간 '선방!'이 먼저 뜨던 문제
function resLater(lg, fx) { const a = MV.act; if (!a || a.k !== 'shot' || MV.skipping) { if (lg) MV.log.unshift(lg); if (fx) fxShow(fx[0], fx[1], fx[2], false); return; } const r = a.res || (a.res = { lg: [], fx: [] }); if (lg) r.lg.push(lg); if (fx) r.fx.push(fx); MV.resA = a; }
function resFlush(force) { const a = MV && MV.resA; if (!a || (!force && MV.act === a)) return; MV.resA = null; const r = a.res; if (!r) return; r.lg.forEach(o => { o.min = Math.max(o.min, MV.min); MV.log.unshift(o); }); r.fx.forEach(f => fxShow(f[0], f[1], f[2], false)); }
const SHOT_STY = { header: { h: 1.0, sp: 60, t: '헤딩슛!' }, volley: { h: 2.0, sp: 68, t: '발리슛!' }, chip: { h: 3.4, sp: 36, t: '칩슛!', cy: 1.6 }, curve: { h: 1.6, sp: 54, t: '감아차기!', dev: 2.8 }, drive: { h: 1.3, sp: 82, t: '중거리 슛!' }, low: { h: 0.5, sp: 58, t: '땅볼 슛!' }, tap: { h: 0.4, sp: 34, t: '밀어 넣기!' }, overhead: { h: 2.6, sp: 56, t: '바이시클 킥!' }, first: { h: 0.7, sp: 66, t: '논스톱 슛!' }, knuckle: { h: 1.0, sp: 92, t: '무회전 슛!', dev: 0.9 } };
// ===== 공격 전진·개인 행동 설정값(fm-detail-spec.md 출발값). 조정은 이 표의 숫자만 =====
const PX_CFG = {
  V: { side: [0, .01, .01, .02, .03, .04, .06, .09, .13, .16], half: [0, .01, .02, .03, .04, .06, .09, .15, .26, .38], mid: [0, .01, .02, .03, .05, .07, .11, .19, .36, .60] },   // 1장 구역 가치표(u 10칸 × 측면·하프스페이스·중앙)
  press: [[3, 1], [6, .6], [10, .25]],                                                     // 0-2 압박 정도: 가장 가까운 상대 거리 → pr
  tau: { base: .35, DEC: .12, VIS: .08, pr: .15, COM: .08, min: .08, max: .6, scale: .2 },   // scale: 사양 점수 폭(약 0.1)에 맞춘 온도 배율 — pitch-sim으로 조정            // 0-3 판단 온도(softmax)
  pass: { gainW: 2.4, riskBase: .25, lossW: .8, recvW: .12, recvR: 6, offside: .4, cutback: .15, midBackPen: .3, f3BackMaxDist: 14, openBackPr: 1, longBuild: .55, oneTwo: .3, backLongMax: 28 },   // 2-1·2-2
  cut: { react0: .35, POS: .10, DEC: .05, margin: .05, slope: .08, scale: .6, ballSp: 36 },  // 2-3 가로채기(시간 비교, 예측용)
  carry: { gainW: 2.4, step: 6, Lw: .05, Lcap: 15, prW: .5, DRI: .10, Lmin: 6, prMax: .25, cone: 25, tempo: .04, push: 6, inward: .15, dur: 1.2 },   // 2-4 운반
  aim: { iters: 3, runFrac: .9, leadMin: .6, leadMax: 1.2, meet: .12, wait: 1.6, waitR: 2.2, reach: .85, slack: .15, slow: .55 },   // 3-1 도착 지점
  run: { ST: [.30, .25], W: [.20, .20], AM: [.10, .15], FB: [.05, .10], CM: [.05, .10], every: .5, max: 2, angMin: 20, angMax: 35, len: 12, delay0: .4, delayOTB: .3, dur: 1.6, behindMax: 5, spaceMin: 10, faceMax: 60, seeDelay0: .6, seeVIS: .3, thr: .32, thrVIS: .10, thrPAS: .10, thrBase: .08, thrMax: .55, prMax: .25, transMul: 1.5, offBase: .07, offOTB: .05, offDEC: .02, offMin: .02, early: .2, earlyAhead: 2.5, offMargin: 1.0 },   // 오프사이드 실수: 일찍 출발(0.2초)하면 라인을 넘어가 있을 수 있음   // 3-3 미리 뛰는 침투
  thrOld: { base: .04, VIS: 150, PAS: 200, max: .25 },                                     // 침투가 없을 때 일반 스루패스(시야 좋은 선수)
  shape: { len: 31, lineK: 7, mentK: 4, rest: 14, push: 5 },   // 2단계 팀 대형(공격 시): 공에서 최후방까지 기본 31칸, 라인·성향 지시 한 칸에 7·4칸씩
  en: { rate: .38, sprint: .04, hi: 92, lo: 45, warn: 65 },   // 8단계 개인 체력: 분당 기본 소모, 전력 질주 1초당 추가 소모, 지침 계수 구간
  look: { d2: 0.25, d3: 0.68, w2: 0.8, w3: 0.9, tired: 0.35 },   // 7단계 몇 수 앞: 판단력·시야·침착성 지수가 d2 넘으면 2수, d3 넘으면 3수. 지치면 한 수 덜 봄
  longB: { tight: 18, open: 24, penTight: 2.2, penMid: 0.6 },   // 장거리 전진 패스: 상대 라인 뒤 공간(칸) 기준
  pm: { lazy: .55, onetwo: [.30, .15], overlap: [.25, .15], underlap: [.22, .10], support: .15, home: .10, homeWOR: .15, durMin: 1.5, durMax: 3.0, defHalf: .5, free: .02, tau: .25 },   // 4장 패스 앤 무브
  scan: { base: .4, VIS: 2.0, DEC: .6, win: 2, dur: .25, reach: 30, mem: 2.2, every: .25, loseBase: .35, loseCOM: .2, loseScale: .3, backR: 4.5 },   // 5-2 스캔
  align: { base: .12, k: .10, max: .3, prHalf: .6, weakDeg: 45, weakTEC: .3, weakAdd: .08, weakDev: 1.35 },   // 5-3 차기 전 몸 정렬
  touch: { base: 1.2, TEC: .8, dur: .35 },                                                 // 5-4 첫 터치
  ask: { free: 6, dur: .6, cd: 3, point: .4 },                                             // 5-5 공 요구·가리키기
  jockey: { dist: 4, gap: 2.2, inside: .8 },                                               // 5-6 수비 1:1 지연
  turn: { decel: .5 }                                                                      // 5-7 90° 넘게 꺾을 때 감속
};
function prefOf(p, k) { return !!(p && p.me && p.prefs && p.prefs.includes(k)); }   // 내 선수의 선호 플레이(육성 모드 캐릭터 만들 때 고름)
// 8단계 경기 중 개인 체력(화면 연출): 분당 기본 소모(포지션·스태미나·지시·맞상대 스피드) + 화면 속 전력 질주. 교체로 들어온 선수는 들어온 때부터
const EN_POS = { GK: .25, CB: .78, FB: 1.1, DM: 1.0, CM: 1.15, AM: 1.0, W: 1.1, ST: .95 };
function enRec(pre, i) { const p = sideOf(pre)[i]; if (!p) return null; const E = MV.en || (MV.en = {}), k = pre + i + ':' + (p.id || p.name); let e = E[k];
  if (!e) { let ok = 1; if (p.sub === 'CB' || p.sub === 'FB') { const op = pre === 'm' ? 'o' : 'm', pc = sideOf(op).filter(q => q && (q.sub === 'ST' || q.sub === 'W')).map(q => PA(q, 'PAC')).sort((a, b) => b - a).slice(0, 2); if (pc.length) ok = clampN(1 + (pc.reduce((a, b) => a + b, 0) / pc.length - 60) / 220, 0.9, 1.15); }   // 빠른 공격수를 막는 수비수는 더 지침
    e = E[k] = { t0: MV.min || 0, w: 0, c: clampN(p.cond == null ? 100 : p.cond, 60, 100), ok }; } return e; }
function energy(pre, i) { if (MV && MV.ne) { const N = MV.ne, q = N.m.teams[pre === 'm' ? N.mi : 1 - N.mi].ps[i]; return q ? clampN((q.en == null ? 1 : q.en) * 100, 0, 100) : 100; } const e = enRec(pre, i); if (!e) return 100; const p = sideOf(pre)[i], T = TK(pre), mins = Math.max(0, (MV.min || 0) - e.t0);
  const rate = PX_CFG.en.rate * (EN_POS[p.sub] || 1) * clampN(1 - 0.32 * nA(p, 'STA'), 0.6, 1.35) * (1 + 0.1 * (T.press - 1) + 0.06 * (T.tempo - 1)) * e.ok; return clampN(e.c - mins * rate - e.w, 15, 100); }
function A2k(p, k) { return PA(p, k); }
function gdOf(pre) { try { const M = G0().mm; if (!M || !MV) return 0; const ok = e => e.shown && e.min <= MV.min; const g = M.evMine.filter(ok).length - M.evOpp.filter(ok).length; return pre === 'm' ? g : -g; } catch (e) { return 0; } }   // 화면 기준 점수 차(그 팀 입장)
function sitN(k, key, gap) { const L = MV.sitL || (MV.sitL = {}), kk = key || k; if (gap != null && (L[kk] || -99) > MV.t - gap) return; L[kk] = MV.t; cntRaw('sit_' + k); }   // 전술 상황 횟수(검증용)
function btgOf(s, i) { const B = MV && MV.btg; return !!(B && !MV.pg && !MV.momentOpen && B.s === s && B.i === i && MV.t - B.t < 4); }   /* 골·기회·내 차례 장면에선 무시 */   // 골대를 등지고 공을 받은 상태(돌아서거나 내줄 때까지)
function efOf(pre, i) { const v = MV.efv && MV.efv[pre] && MV.efv[pre][i]; return v == null ? 1 : v; }   // 지친 정도 반영 계수(0~1): 체력 92 이상 1, 45 이하 0
function nA(p, k) { return clampN((PA(p, k) - 50) / 30, -1, 1); }                            // 능력치 정규화(-1~1)
function prOf(dist) { for (const [dd, v] of PX_CFG.press) if (dist < dd) return v; return 0; }
function zoneV(u, y) { const C = PX_CFG.V, fu = c01(u, 0, 99.99) / 10 - .5, i0 = Math.max(0, Math.min(9, Math.floor(fu))), i1 = Math.min(9, i0 + 1), tu = clampN(fu - i0, 0, 1), dy = Math.abs(y - 32);
  const row = (k) => C[k][i0] + (C[k][i1] - C[k][i0]) * tu, cm = row('mid'), ch = row('half'), cs = row('side');
  return dy <= 3.5 ? cm : dy <= 13 ? cm + (ch - cm) * (dy - 3.5) / 9.5 : dy <= 25.5 ? ch + (cs - ch) * (dy - 13) / 12.5 : cs; }
function pCut(x0, y0, x1, y1, os) { const C = PX_CFG.cut, L = Math.hypot(x1 - x0, y1 - y0), k = Math.max(2, Math.min(8, Math.ceil(L / 5))); let keep = 1;   // 패스 길 가로채기 확률(받는 지점 마지막 칸은 받기 경합이라 제외)
  (MV.pos[os] || []).forEach((q, j) => { if (j === 0 || !q || MV.red[os + j]) return; const p = sideOf(os)[j], re = C.react0 - C.POS * nA(p, 'POS') - C.DEC * nA(p, 'DEC'), vs = 8 + PA(p, 'PAC') / 9; let mx = 0;
    for (let t = 1; t < k; t++) { const r = t / k, px = x0 + (x1 - x0) * r, py = y0 + (y1 - y0) * r, m = L * r / C.ballSp - (re + Math.hypot(px - q.x, py - q.y) / vs), P = 1 / (1 + Math.exp(-(m + C.margin) / C.slope)); if (P > mx) mx = P; }
    keep *= 1 - mx * C.scale; }); return 1 - keep; }
function softPick(opts, tau) { if (!opts.length) return null; const mx = Math.max(...opts.map(o => o.S)), w = opts.map(o => Math.exp((o.S - mx) / tau)); let r = rnd2() * w.reduce((a, b) => a + b, 0); for (let k = 0; k < opts.length; k++) { r -= w[k]; if (r <= 0) return opts[k]; } return opts[opts.length - 1]; }
function cntAdd(k, v) { if (!pstatOn()) return; const c = MV.cnt || (MV.cnt = {}); c[k] = (c[k] || 0) + (v == null ? 1 : v); }
function cntRaw(k) { if (!MV) return; const c = MV.cnt || (MV.cnt = {}); c[k] = (c[k] || 0) + 1; }   // 연출 시작 순간(장면 중이라 cntAdd가 안 세는 경우)
// 3-3 미리 뛰는 침투: 0.5초마다 공격 팀에서 조건을 보고 출발(최대 2명). 화면 오프사이드는 만들지 않음(공이 그 선수에게 나가기 전엔 라인을 넘지 않음)
function runsUpdate(M) { const C = PX_CFG.run, h = MV.holder; if (MV.runsS !== MV.poss) { MV.runs = {}; MV.runsS = MV.poss; }                                 // 공격 팀이 바뀌면 침투 기록 초기화(패스가 날아가는 동안은 유지)
  if (!h || MV.pg || MV.sp || MV.pen || MV.so || MV.lead || MV.cele || MV.paused) return;
  if ((MV.runsT || -9) > MV.t - C.every) return; MV.runsT = MV.t; const R = MV.runs || (MV.runs = {});
  for (const k in R) if (R[k].until < MV.t) delete R[k];
  const s = h.s, os = s === 'm' ? 'o' : 'm', d = s === 'm' ? dM_(M) : -dM_(M), hp = MV.pos[s][h.i]; if (!hp) return;
  let nd = 99; (MV.pos[os] || []).forEach((q, j) => { if (j && q && !MV.red[os + j]) nd = Math.min(nd, Math.hypot(q.x - hp.x, q.y - hp.y)); });
  const T = TK(s), trans = (T.trans - 1) > 0 && MV.tOverS === s && MV.t - (MV.tOver || -99) < 5;
  if (prOf(nd) > C.prMax && !trans) return;
  const sp = Math.hypot(hp.vx || 0, hp.vy || 0); if (sp > 1 && Math.acos(clampN(((hp.vx || 0) * d) / sp, -1, 1)) * 180 / Math.PI > C.faceMax) return;   // 공 가진 선수가 앞을 봄
  let line = 55; (MV.pos[os] || []).forEach((q, j) => { if (j && q && !MV.red[os + j]) line = Math.max(line, uOf(q.x, d)); });
  if (100 - line < C.spaceMin) return; let active = Object.values(R).filter(r => r.until > MV.t).length;
  sideOf(s).forEach((p, i) => { if (active >= C.max || i === 0 || i === h.i || MV.red[s + i] || R[s + i]) return; const q = MV.pos[s][i]; if (!q) return; const sub = p.sub, tb = C[sub]; if (!tb) return;
    if (sub === 'FB' && ((T.ment - 1) < 1 || (q.y < 32) !== (MV.ball.y < 32))) return;            // 풀백은 공격적 멘탈리티 + 공 쪽만
    const cu = uOf(q.x, d), gap = line - cu; if (gap < 0 || gap > C.behindMax) return;
    const pr = (tb[0] + tb[1] * nA(p, 'OTB')) * (.8 + .2 * T.tempo) * (trans ? C.transMul : 1) * (0.3 + 0.7 * efOf(s, i)); if (rnd2() >= pr) return;   // 지치면 침투가 줄어듦
    const a = (C.angMin + rnd2() * (C.angMax - C.angMin)) * Math.PI / 180, inward = q.y < 32 ? 1 : -1, sg = sub === 'W' && Math.abs(q.y - 32) < 14 ? -inward : inward;
    const tu = c01(cu + C.len * Math.cos(a), 5, 97), ty = c01(q.y + sg * C.len * Math.sin(a), 4, 60), t0 = MV.t + Math.max(0, C.delay0 - C.delayOTB * nA(p, 'OTB'));
    const early = rnd2() < Math.max(C.offMin, C.offBase - C.offOTB * nA(p, 'OTB') - C.offDEC * nA(p, 'DEC'));
    R[s + i] = { t0: early ? t0 - C.early : t0, until: t0 + C.dur, tu, ty, early }; active++; cntAdd('runN'); (MV.point || (MV.point = {}))[s + i] = t0 + PX_CFG.ask.point; }); }
// 5-2 받기 전 스캔: 공 가진 동료 30 안에서 2초당 1~3회 고개를 돌려 주변 확인(시야·판단력). 스캔한 선수만 몸을 열고 받음
function scanUpdate(M) { const C = PX_CFG.scan, h = MV.holder; if (!h || MV.pg || MV.sp || MV.pen || MV.so) return; if ((MV.scanT0 || -9) > MV.t - C.every) return; const dtS = MV.t - (MV.scanT0 || MV.t); MV.scanT0 = MV.t;
  const s = h.s, hp = MV.pos[s][h.i]; if (!hp) return; const L = MV.scanL || (MV.scanL = {}), V = MV.scanV || (MV.scanV = {});
  sideOf(s).forEach((p, i) => { if (i === 0 || i === h.i || MV.red[s + i]) return; const q = MV.pos[s][i]; if (!q || Math.hypot(q.x - hp.x, q.y - hp.y) > C.reach) return; const key = s + i;
    const cnt = Math.round(C.base + C.VIS * (nA(p, 'VIS') + 1) / 2 + C.DEC * (nA(p, 'DEC') + 1) / 2), iv = C.win / Math.max(1, cnt), vis = PA(p, 'VIS');
    if (vis >= 62) cntAdd('scanTHi', dtS); else if (vis <= 42) cntAdd('scanTLo', dtS);
    if (MV.t - (L[key] || -9) >= iv) { L[key] = MV.t; V[key] = MV.t + C.dur; cntAdd('scanN'); if (vis >= 62) cntAdd('scanHi'); else if (vis <= 42) cntAdd('scanLo'); } }); }
function scanned(s, i) { return MV.t - ((MV.scanL || {})[s + i] || -99) <= PX_CFG.scan.mem; }
function decide(M) {
  const h = MV.holder; if (!h) return; if (MV.pg && MV.pg.varDone && MV.pg.off) { MV.dec = 0.3; return; }   /* 골 취소 VAR 판독 중: 공을 다시 잡아 또 차지 않음 */
  const s = h.s, d = s === 'm' ? dM_(M) : -dM_(M), st = sideOf(s), arr = MV.pos[s], cur = arr[h.i], who = st[h.i], os = s === 'm' ? 'o' : 'm', oarr = MV.pos[os]; if (!cur) return;
  const u = uOf(cur.x, d), gd = Math.hypot(100 - u, cur.y - 32), pg = MV.pg && MV.pg.s === s ? MV.pg : null;
  let nd = 1e9, ni = -1; oarr.forEach((q, i) => { if (i === 0 || !q || MV.red[os + i]) return; const dd = Math.hypot(q.x - cur.x, q.y - cur.y); if (dd < nd) { nd = dd; ni = i; } });
  const line = (() => { let mx = 55; oarr.forEach((q, i) => { if (i && q && !MV.red[os + i]) mx = Math.max(mx, uOf(q.x, d)); }); return mx; })();
  const mates = []; arr.forEach((q, i) => { if (!q || i === h.i || MV.red[s + i]) return; const pu = uOf(q.x, d); let od = 1e9; oarr.forEach((o, j) => { if (j && o && !MV.red[os + j]) od = Math.min(od, Math.hypot(o.x - q.x, o.y - q.y)); });
    mates.push({ i, q, pu, dist: Math.hypot(q.x - cur.x, q.y - cur.y), open: clampN(od / 10, 0.3, 1.6), sub: st[i].sub, who: st[i] }); });
  const pickBy = (arr2, wf) => { const c = arr2.map(m => ({ m, w: wf(m) })).filter(o => o.w > 0); if (!c.length) return null; let r = rnd2() * c.reduce((a, o) => a + o.w, 0); for (const o of c) { r -= o.w; if (r <= 0) return o.m; } return c[0].m; };
  // 득점 연출: 골 패턴(PAT)에 따라 다양한 방식으로 마무리 — 크로스·스루패스·컷백·원투·세트피스·중거리·리바운드 등
  if (pg) {
    if (pg.pen) { MV.dec = 0.5; return; }
    let P = pg.pp || PAT.solo; const sci = pg.si, asi = pg.as;
    const ngOut = () => { if (!pg.ng || pg.ngK === 'pt' || pg.ngK === 'x' || pg.ngK === 'sv') return pg.ng; let nd0 = 99; oarr.forEach((q, j) => { if (j && q && !MV.red[os + j]) nd0 = Math.min(nd0, Math.hypot(q.x - cur.x, q.y - cur.y)); }); const o = gd < 12 ? (nd0 < 3 ? 'block' : 'save') : pg.ng === 'wide' && gd < 18 ? 'save' : pg.ng; pg.ng = o; return o; };   /* 바꾼 결과를 장면 기록 문구에도 반영 */   // 골이 아닌 기회 장면: 가까운 거리에선 빗나감 대신 선방·블록
    const fin = (st) => { MV.fin = 0; shoot(M, pg.ng ? ngOut() : 'goal', st || P.fin); };
    if (pg.ng && h.i === sci && ['long', 'curve', 'powerLow', 'edgeVolley'].includes(pg.pat) && gd < 26 && gd > 14 && Math.abs(cur.y - 32) < 20) { fin(); return; }   /* 골이 아닌 중거리 기회: 박스 밖에서 바로 슛(골문 앞까지 몰고 들어가 놓치는 장면 X) */
    const scU = sci > 0 && MV.pos[s][sci] ? uOf(MV.pos[s][sci].x, d) : 100;
    const fwdPass = (wide) => { const t = pickBy(mates.filter(m => m.i && m.pu > u - 6), m => Math.exp(-m.dist / 22) * (m.pu > u ? 2 : 0.6) * m.open * (wide && Math.abs(m.q.y - 32) > 18 ? 2.2 : 1) * (m.i === sci || m.i === asi ? 2.5 : m.pu > Math.max(66, scU + 6) ? 0.08 : 1)); if (t) passTo(s, t.i, 44); else MV.dec = 0.4; };   // 득점자보다 한참 앞선 무관한 선수에게는 거의 안 줌(받고 나서 뒤로 돌리는 장면 방지)
    const zoneOK = (c, Z) => { if (!Z) return true; const uu = uOf(c.x, d); if (uu < Z[1] - 7) return false; if (Z[0] === 'w') return c.y < 17 || c.y > 47; if (Z[0] === 'w2') return uu > 88 && (c.y < 20 || c.y > 44); return true; };
    if (P.special === 'gk') { if (h.i === 0) { if (pg.t > 0.8) fin('knuckle'); else MV.dec = 0.2; } else if (u > 42 && pg.t < 5) { const t = pickBy(mates.filter(m => m.i && m.pu < u - 8 && m.dist < 32), m => m.open * Math.exp(-m.dist / 18)); if (t) passTo(s, t.i, 40); else passTo(s, 0, 44); } else { passTo(s, 0, 44); } return; }   // 골키퍼 득점: 수비 진영까지 차례로 돌린 뒤: 공을 골키퍼에게 → 자기 진영에서 한 번에 차서 골
    if (pg.t > 22 && h.i !== 0) { if (u > 62 || pg.t > 45 || MV.paused) { fin('drive'); return; }   // 시간 초과 마무리는 상대 진영에서만(자기 진영 슛 골 방지)
      if (pg.t > 30 && !pg.lb && sci > 0 && h.i !== sci && MV.pos[s][sci]) { pg.lb = 1; passTo(s, sci, 58); MV.act.hi = true; lbl('최전방으로 롱패스'); return; } }   // 막혔으면 득점자에게 길게
    if (pg.t > (P.dead ? 12 : pg.off === 'off' && !pg.deliv ? 10 : 7) && !pg.fb) { pg.fb = 1; pg.dd = 1; pg.pp = PAT.solo; P = pg.pp; }                   // 패턴이 안 풀리면 단독 돌파로 마무리
    if (h.i === 0) { const inv = (m) => m.i === sci || m.i === asi, t = pickBy(mates.filter(m => m.i), m => inv(m) && m.pu < 66 ? 3 * m.open : m.pu < 55 ? Math.exp(-m.dist / 22) * m.open : 0.01); if (t) passTo(s, t.i, t.dist > 30 ? 50 : 40); else MV.dec = 0.5; return; }   // 골 장면 골키퍼: 득점·도움 선수나 수비·미드필더에게 — 득점과 무관한 전방 공격수에게 한 번에 차서 1대1 만들지 않게
    { const sq = sci > 0 && MV.pos[s][sci];
      if (pg.ng && h.i !== sci && h.i !== 0 && u > 74 && gd > 13 && Math.abs(cur.y - 32) < 18) { shoot(M, ngOut()); return; }   // 기회 장면: 골문 앞에서 공을 잡은 선수가 그대로 슛(뒤로 돌리지 않음)
      if (sq && h.i !== sci && !pg.ng && ['long', 'curve', 'powerLow', 'edgeVolley'].includes(pg.pat) && !pg.rbk && u > 76 && Math.abs(cur.y - 32) < 16) { const vx = (d > 0 ? 99 : 1) - cur.x, vy = 32 - cur.y, L2 = vx * vx + vy * vy || 1, inLane = oarr.some((q, j) => { if (!j || !q || MV.red[os + j]) return false; const tt = ((q.x - cur.x) * vx + (q.y - cur.y) * vy) / L2; return tt > 0.02 && tt < 0.8 && Math.hypot(cur.x + vx * tt - q.x, cur.y + vy * tt - q.y) < 3.2 && Math.hypot(q.x - cur.x, q.y - cur.y) < 14; });
        if (inLane) { pg.rbk = 1; shoot(M, 'block'); return; } }   // 슛 길목에 수비가 있을 때만(막힌 공이 득점자에게)   // 중거리 골 장면인데 다른 선수가 골문 앞이면: 뒤로 돌리지 않고 슛 → 수비 맞고 득점자에게
      // 득점자가 아닌 선수가 골문 앞 1대1(중앙·노마크)이면 뒤로 돌리지 않고 직접 슛 → 선방 → 튀어나온 공을 득점자가 마무리
      if (sq && h.i !== sci && !(h.i === asi && (pg.pat === 'layoff' || pg.pat === 'cutback')) && !(P.dead && !pg.dd) && P.special !== 'onetwo' && P.special !== 'rebound' && !pg.rb1 && u > 80 && Math.abs(cur.y - 32) < 14 && nd > 5.5 && Math.hypot(sq.x - cur.x, sq.y - cur.y) < 30) { pg.rb1 = 1; pg.pp = PAT.rebound; shoot(M, 'save'); return; } }
    const okAs = P.as && asi > 0 && sci > 0 && asi !== sci;
    const lnk = (j, sp) => { const q = j > 0 && MV.pos[s][j]; if (q && uOf(q.x, d) < u - 22) { if (pg.lw == null) pg.lw = pg.t; if (pg.t - pg.lw < 5) { MV.dec = 0.2; return; } }
      if (q && pg.t < 8 && u < 60 && 100 - line < 24 && Math.hypot(q.x - cur.x, q.y - cur.y) > 30 && uOf(q.x, d) - u > 16) { const mid = pickBy(mates.filter(m => m.i && m.i !== j && m.pu > u + 4 && m.pu < uOf(q.x, d) - 4 && m.dist < 26), m => m.open * Math.exp(-m.dist / 16)); if (mid) { passTo(s, mid.i, 40); return; } }   // 골 장면도 상대가 내려앉아 있으면 바로 길게 주지 않고 중간 선수를 거침
      passTo(s, j, sp); };   // 받을 선수가 한참 뒤면 다가올 때까지 잠깐 기다림
    if (P.dead && !pg.dd) {                                                                   // 세트피스 패턴: 구역까지 전개한 뒤 데드볼로 재개
      const wideNow = cur.y < 13 || cur.y > 51; let trig;
      if ((P.dead === 'cn' || P.dead === 'th') && asi > 0 && h.i !== asi) { lnk(asi, 46); return; }                 // 킥을 찰 어시스트 선수에게 먼저 연결
      if (P.dead === 'cn') trig = u > 82 && wideNow; else if (P.dead === 'th') trig = u > 66 && wideNow; else if (P.direct) trig = gd >= P.gdz[0] && gd <= P.gdz[1]; else trig = u > 60 && gd > 24;
      if (trig || (pg.t > 5 && P.dead === 'fk')) { pg.dd = 1; startPgDead(M, P, pg, h.i); return; }
      if (pg.t > 9) { pg.dd = 1; pg.pp = PAT.solo; MV.dec = 0.1; return; }                  // 코너/스로인 구역에 못 가면 다른 방식으로 마무리(공 순간이동 방지)
      if ((P.dead === 'cn' || P.dead === 'th') && asi > 0) { MV.dec = 0.2; return; }
      fwdPass(P.dead === 'cn' || P.dead === 'th'); return; }
    if (P.dead && pg.dd) {
      if (P.direct) { if (h.i === sci) fin(); else if (sci > 0) lnk(sci, 40); else fin(); return; }
      if (h.i === asi && !pg.deliv) { pg.deliv = 1; passTo(s, sci, P.dead === 'th' ? 40 : 52); MV.act.hi = true; lbl(P.dead === 'cn' ? '코너킥 크로스' : P.dead === 'th' ? '롱스로인' : '프리킥 크로스'); return; }
      if (h.i === sci && pg.deliv) { fin(); return; }
      if (sci > 0 && h.i !== sci) { lnk(sci, 46); return; } fin(); return; }
    if (P.special === 'onetwo' && okAs) {
      if (h.i === sci) { if (pg.ret === 2) { fin(); return; } if (u >= 60 || pg.t > 4) { pg.ret = 1; passTo(s, asi, 40); lbl('원투 패스'); return; } MV.dec = 0.2; return; }
      if (h.i === asi) { if (pg.ret === 1) { pg.ret = 2; pg.deliv = 1; passTo(s, sci, 46); MV.act.lead = d * 6; lbl('원투 리턴'); return; } passTo(s, sci, 44); return; }
      lnk(sci, 48); return; }
    if (P.special === 'rebound' && sci > 0) {
      if (h.i === sci) { if (pg.rb2) { fin(); return; } if (!pg.rb1 && gd < 21) { pg.rb1 = 1; shoot(M, 'save'); return; } MV.dec = 0.2; return; }
      if (u > 45 || pg.t > 2.5) lnk(sci, 52); else fwdPass(false); return; }
    if (okAs && P.A) {
      if (h.i === sci) { if (pg.deliv) { fin(); return; } passTo(s, asi, 46); return; }
      if (h.i === asi) { const offW = pg.off === 'off' && pg.t < 9.5 && (() => { const q = MV.pos[s][sci]; if (!q) return false; const us = oarr.map((o, j) => o && !MV.red[os + j] ? uOf(o.x, d) : null).filter(v => v != null).sort((a, b) => b - a); return us.length > 1 && uOf(q.x, d) < us[1] + 0.3; })();   // 취소될 오프사이드 골: 득점자가 라인을 넘어설 때까지 패스를 기다림
        if (!offW && (zoneOK(cur, P.A) || pg.t > 5)) { pg.deliv = 1; const ps = P.pass; passTo(s, sci, ps.sp); if (ps.lead) MV.act.lead = d * ps.lead; if (ps.hi) MV.act.hi = true; MV.act.tag = ps.tag; lbl(ps.tag); return; } MV.dec = 0.2; return; }
      lnk(asi, 46); return; }
    if (sci > 0) {                                                                            // 득점자 단독 마무리형(중거리·드리블·감아차기·역습·쇄도)
      if (h.i === sci) { if (gd <= (P.win ? P.win[1] : 24)) { fin(); return; } MV.dec = 0.2; return; }
      if (u > 45 || pg.t > 2.5) { lnk(sci, 52); return; }
      fwdPass(false); return; }
    if (gd < 26 && h.i !== 0) { fin('low'); return; } if (gd >= 26) { MV.dec = 0.2; return; }
    fwdPass(false); return;
  }
  // 데드볼 재개(코너킥·프리킥·스로인): 킥 종류에 맞게 연결
  if (MV.dbL && MV.dbL.s === s && h.i === MV.dbL.i && Math.hypot(cur.x - MV.dbL.x, cur.y - MV.dbL.y) > 1.9) { if (MV.t - MV.dbL.t < 6) { MV.dec = 0.15; return; } MV.dbL = null; MV.dec = 0.5; return; }   /* 6초 안에 못 오면 공을 키커 발로 굴려 준 뒤 참(떨어진 곳에서 차지 않게) */   // 키커가 공 앞에 설 때까지 기다림(최대 약 3초)
  if (MV.rk) { const rk = MV.rk; MV.rk = null;
    if (rk.s === s && h.i === rk.tk && h.i !== 0) {
      const box = mates.filter(m => m.i && m.pu > 82 && Math.abs(m.q.y - 32) < 20), hd = (m) => (1 + (PA(m.who, 'HEA') - 50) / 60 + m.open) * (prefOf(m.who, 'head') ? 1.8 : 1);
      if (rk.kind === 'cn') { const top = cur.y < 32, rr = rnd2(), ck = rr < 0.3 ? 'near' : rr < 0.58 ? 'far' : rr < 0.76 ? 'spot' : rr < 0.88 ? 'short' : 'edge';   // 코너킥 종류
        if (ck === 'short') { const t2 = pickBy(mates.filter(m => m.i && m.dist < 16), m => m.open); if (t2) { passTo(s, t2.i, 30); lbl('짧은 코너킥 — 짧게 내주고 다시 크로스를 노림'); return; } }
        if (ck === 'spot' || ck === 'edge') { const P0 = ck === 'spot' ? [89, 32 + (rnd2() * 2 - 1) * 3] : [80, 32 + (rnd2() * 2 - 1) * 6], px0 = d > 0 ? P0[0] : 100 - P0[0], pool2 = mates.filter(m => m.i && m.pu > 70), t2 = pickBy(pool2, m => (ck === 'spot' ? hd(m) : 1 + (PA(m.who, 'FIN') - 50) / 60) * Math.exp(-Math.hypot(m.q.x - px0, m.q.y - P0[1]) / 7));
          if (t2) { passTo(s, t2.i, ck === 'spot' ? 50 : 46); MV.act.px = px0; MV.act.py = P0[1]; if (ck === 'spot') MV.act.hi = true; else MV.act.h0 = 1.6; lbl(ck === 'spot' ? '페널티 지점으로 높이 올린 코너킥' : '박스 밖으로 빼 준 코너킥 — 발리 노림'); return; } }
        const nearP = ck === 'near', low = rnd2() < 0.3, pool = box.length ? box : mates.filter(m => m.i && m.pu > 70);
        const t = pickBy(pool, m => hd(m) * (((m.q.y < 32) === top) === nearP ? 2.6 : 0.5)); const ft = footOf(who), inS = (ft === 'L') === ((d > 0) === top);
        if (t) { passTo(s, t.i, low ? 58 : 50); if (low) MV.act.h0 = 1.0; else MV.act.hi = true; MV.act.dev = (inS ? -1 : 1) * 1.4 * (top ? 1 : -1); lbl((nearP ? '니어포스트' : '파포스트') + ' 겨냥 ' + (low ? '낮게 깔아 찬' : '높이 띄운') + ' ' + (inS ? '인스윙' : '아웃스윙') + ' 코너킥'); } else MV.dec = 0.4; return; }
      if (rk.kind === 'th') { const lt = PA(who, 'STR') >= 62 && u > 66 && gd < 46;
        if (lt) { const t = pickBy(box.length ? box : mates.filter(m => m.i && m.pu > 70), hd); if (t) { passTo(s, t.i, 38); MV.act.hi = true; lbl('롱스로인!'); (MV.cnt || (MV.cnt = {})).longth = ((MV.cnt || {}).longth || 0) + 1; return; } }
        const t = pickBy(mates.filter(m => m.i && m.dist < 15), m => m.open * (m.pu > u ? 1.4 : 1) * Math.exp(-m.dist / 12)); if (t) { passTo(s, t.i, 24); MV.act.h0 = 1.3 + Math.min(1.2, t.dist / 12); MV.act.pas = 95; lbl(t.pu > u + 2 ? '스로인 — 라인 따라 앞으로' : '스로인 — 발밑으로 짧게'); } else MV.dec = 0.4; return; }
      if (rk.kind === 'fk' || rk.kind === 'ifk') {
        if (rk.kind === 'ifk') { const t = pickBy(mates.filter(m => m.i && m.dist < 14), m => m.open); if (t) { passTo(s, t.i, 36); lbl('간접 프리킥 — 터치 후 슛'); return; } }
        else if (gd <= 33 && u > 62 && Math.abs(cur.y - 32) < 26) { const fn = (PA(who, 'FIN') - 50) / 400, r = rnd2(), out = r < 0.32 ? 'block' : r < 0.55 - fn ? 'wide' : r < 0.96 ? 'save' : 'post'; shoot(M, out, gd > 26 ? 'drive' : 'curve'); lbl(gd > 26 ? '원거리 프리킥!' : '직접 프리킥!'); return; }
        else if (u > 60 || (u > 44 && rnd2() < 0.12 + (TK(s).build - 1) * 0.25)) { const t = pickBy(box.length ? box : mates.filter(m => m.i && m.pu > 60), hd); if (t) { passTo(s, t.i, 50); MV.act.hi = true; lbl('프리킥 크로스'); return; } } } } }   // 하프라인 근처 프리킥은 대개 짧게 재개(롱볼 지시면 가끔 박스로)
  // 골키퍼: 잡은 뒤 배급 (짧게 풀어 나가거나 길게 전방으로)
  if (h.i === 0 && MV.lastPassFrom === s && !MV.pg) { MV.lastPassFrom = null;
    if (rnd2() < 0.006 && canStage()) { lbl('백패스를 손으로 잡았다! 간접 프리킥'); deadBall(M, { type: 'ifk', s: os, sx: c01(cur.x + d * 4, 4, 96), sy: c01(cur.y, 24, 40) }); return; }
    const t = pickBy(mates.filter(m => m.i && (m.sub === 'CB' || m.sub === 'FB' || m.sub === 'DM')), m => Math.exp(-m.dist / 18) * m.open); if (t) { passTo(s, t.i, 36); lbl('골키퍼가 발로 받아 빌드업'); return; } }
  if (h.i === 0 && gdOf(s) > 0 && MV.min >= 82 && !MV.pg && !(MV.gkW > MV.t - 6)) { MV.gkW = MV.t; MV.dec = 1.6; sitN('리드 중 골키퍼 시간 끌기', 'gw' + s, 10); return; }   // 9단계: 리드 막판 골키퍼가 공을 오래 쥠
  if (h.i === 0) { const hiP = oarr.filter((q, j) => j && q && !MV.red[os + j] && uOf(q.x, d) < 36).length, gB = TK(s).build - 1;   // 골키퍼 배급: 상대가 높이 압박하면 길게, 내려앉아 있으면 짧게(뒷공간 없는 전방으로 길게 차지 않음)
    const long = rnd2() < clampN(0.12 + (PA(who, 'KIC') - 50) / 250 + gB * 0.2 + hiP * 0.09 - (100 - line < 18 && gB <= 0 ? 0.1 : 0), 0.04, 0.8), hand = !!MV.gkHold; MV.gkHold = false;
    const t = pickBy(mates.filter(m => m.i), m => long ? (m.sub === 'ST' || m.sub === 'W' || m.sub === 'AM' ? 1 + m.open : 0.2) : (m.sub === 'CB' || m.sub === 'FB' || m.sub === 'DM' ? Math.exp(-m.dist / 20) * m.open : 0.15));
    if (t) { passTo(s, t.i, long ? 55 : (hand ? 32 : 38)); if (long) { MV.act.hi = true; lbl(hand ? '골키퍼 펀트킥' : '롱킥'); } else if (hand) { MV.act.h0 = 1.1; lbl('골키퍼가 손으로 던져 연결'); } } else MV.dec = 0.5; return; }
  const Bd = TK(s).build - 1, R = who.sub, pm = c01(0.5 + (M.mine.strength - M.opp.strength) / 160, 0.3, 0.7), press = nd < 6 ? 1 : nd < 12 ? 0.5 : 0.15, foe = ni >= 0 ? sideOf(os)[ni] : null;
  const lose = clampN(0.032 + press * 0.115 + (s === 'm' ? -(pm - 0.5) * 0.2 : (pm - 0.5) * 0.2) - (PA(who, 'DRI') - 50) / 700 + (PA(foe, 'TAK') - 50) / 500 + (PA(foe, 'AGG') - 50) / 900 + (TK(os).press - 1) * 0.035 + (prefOf(foe, 'tkl') ? 0.06 : 0), 0.03, 0.42);
  const pass = (t, sp, lead, tag) => aimThen(t, () => pass0(t, sp, lead, tag));            // B3: 차기 전 몸 정렬 시간 뒤에 찬다
  const aimThen = (t, fn) => { const A = PX_CFG.align, fx = Math.hypot(cur.vx || 0, cur.vy || 0) > 1 ? Math.atan2(cur.vy, cur.vx) : (d > 0 ? 0 : Math.PI), tx2 = Math.atan2(t.q.y - cur.y, t.q.x - cur.x);
    let da = tx2 - fx; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; let at = Math.min(A.max, A.base + A.k * Math.abs(da) / Math.PI); if (prOf(nd) >= A.prHalf) at *= .5;
    const ft = footOf(who), weakSide = (ft === 'L' ? da < 0 : da > 0) && Math.abs(da) * 180 / Math.PI >= A.weakDeg; let weak = false; if (weakSide) { if (nA(who, 'TEC') >= A.weakTEC) at += A.weakAdd; else weak = true; }
    MV.aim = { s, i: h.i, x: t.q.x, y: t.q.y, at: MV.t + at, fn: () => { fn(); if (weak && MV.act) MV.act.weak = 1; } }; MV.dec = at + 0.05; cntAdd('aimN'); };
  const pass0 = (t, sp, lead, tag) => { const err = clampN((55 - PA(who, 'PAS')) / 220 + press * 0.08 + (t.dist > 30 ? 0.05 : 0) + (lead ? 0.04 : 0) - (prefOf(who, 'build') && !lead ? 0.04 : 0), 0, 0.3);   // 패스 정확도: 능력치/압박/거리
    if (rnd2() < err && ni >= 0) { let bi = -1, bd = 1e9; oarr.forEach((q, i) => { if (i && q && !MV.red[os + i]) { const dd = Math.hypot(q.x - t.q.x, q.y - t.q.y); if (dd < bd) { bd = dd; bi = i; } } }); if (bi >= 0) { passTo(os, bi, sp); return; } }
    if ((Math.abs(t.q.y - 32) > 19 && rnd2() < 0.2 + err * 0.6 + press * 0.08 || (tag === '걷어내기' || tag === '헤딩 걷어내기') && rnd2() < 0.3) && canStage() && !MV.pg) { const ty = t.q.y < 32 ? -1.8 : 65.8; MV.act = { k: 'out', tx: t.q.x + d * 2, ty, sp: sp * 0.78, s: os, kind: 'th' }; lbl(tag === '걷어내기' || tag === '헤딩 걷어내기' ? '걷어낸 공이 터치라인 밖으로' : '패스가 길어 터치라인 밖으로'); MV.holder = null; return; }
    if (s === h.s && t.i && !MV.pg && !MV.sp && !MV.pen && !MV.so) { let ln = 0, cnt2 = 0; const us = []; oarr.forEach((q, j) => { if (q && !MV.red[os + j]) us.push(uOf(q.x, d)); }); us.sort((a, b2) => b2 - a); ln = Math.max(us[1] != null ? us[1] : 50, 50, uOf(MV.ball.x, d));   // 두 번째로 깊은 수비(골키퍼 포함)·공·하프라인 중 앞선 것
      const engOf = (M.evx || []).some(x => x.t === 'of' && x.defer && !x.shown && (x.ms ? 'm' : 'o') === s), offCool = MV.lastOff != null && MV.min - MV.lastOff < 6 && !engOf;   // 화면 자체 오프사이드는 6분에 한 번까지(연달아 깃발이 오르지 않게)
      if (uOf(t.q.x, d) > ln + PX_CFG.run.offMargin && canStage() && !offCool) { offScreen(M, s, t.i); return; }
      { const R = MV.offRun, rq = R && R.s === s && R.i !== h.i && MV.pos[s][R.i]; if (rq && !MV.red[s + R.i] && uOf(rq.x, d) > ln + 0.4 && canStage() && (M.evx || []).some(x => x.t === 'of' && x.defer && !x.shown && (x.ms ? 'm' : 'o') === s)) { offScreen(M, s, R.i); return; } } }   // 엔진 오프사이드: 일찍 뛰어 든 선수에게 패스 → 깃발
    passTo(s, t.i, sp); if (lead) MV.act.lead = d * lead; if (tag) { MV.act.tag = tag; lbl(tag); if (/스루패스/.test(tag) && pstatOn()) { const c = MV.cnt || (MV.cnt = {}); c.thr = (c.thr || 0) + 1; MV.act.thrC = 1; } } if (tag === '크로스' || tag === '얼리 크로스' || tag === '롱패스' || tag === '걷어내기' || tag === '대지를 가르는 롱패스' || tag === '사이드 체인지' || tag === '헤딩 걷어내기') MV.act.hi = true; if (LOFT[tag]) { MV.act.hi = true; MV.act.h0 = LOFT[tag]; } if (tag) { const z0 = u < 33 ? '자기' : u < 66 ? '중앙' : '상대'; cntRaw('pk_' + tag); cntRaw('pz_' + tag + '|' + z0 + '|' + R); }
    if (MV.act && MV.act.k === 'pass' && MV.act.px == null) { const q0 = MV.pos[MV.act.to.s][MV.act.to.i]; if (q0) { passAim(MV.act, q0); MV.rt = 0; } }
    if (MV.act && MV.act.k === 'pass' && MV.act.from === MV.act.to.s && (LOFT[tag] || tag === '롱패스')) aerialDuel(M, MV.act, d); else if (MV.act && MV.act.k === 'pass' && MV.act.from === MV.act.to.s && MV.act.px != null && !MV.act.cross && !/크로스/.test(tag || '') && uOf(MV.act.px, d) > u + 8) gkSweep(M, MV.act, d); };   // 수비 뒤로 넘어가는 앞쪽 패스는 골키퍼가 먼저 나올 수 있음   // 찬 순간 도착 지점 확정 → 받는 선수 즉시 그 지점으로
  if (ni >= 0 && nd < 2.4 && rnd2() < 0.22 && !(MV.duelT && MV.t - MV.duelT < 2)) {        // 몸싸움: 바짝 붙었을 때 힘 대결
    MV.duelT = MV.t; MV.duel = { a: { s, i: h.i }, b: { s: os, i: ni }, t: MV.t };
    if (PA(foe, 'STR') + rnd2() * 30 > PA(who, 'STR') + PA(who, 'BAL') * 0.2 + rnd2() * 30) { lbl(pick3(['어깨로 밀어 중심을 무너뜨렸다!', '몸싸움으로 밀어내고 공을 빼앗았다', '어깨 싸움에서 이겨 공을 따냈다'])); MV.frz = MV.frz || {}; MV.frz[s + h.i] = MV.t + 0.9; MV.duel.win = 'b'; stealTo(os, ni, 30); return; }
    lbl(pick3(['어깨로 버텨내며 공을 지켰다', '몸으로 막아서며 공을 지킨다', '등지고 버텨낸다'])); MV.duel.win = 'a'; MV.dec = 0.35; return; }
  const boxD = !MV.pg && u > 78 && Math.abs(cur.y - 32) < 24;   /* 우리 박스 앞·안에서는 수비가 더 적극적으로 발을 뻗음(골대 앞까지 쉽게 못 가게) */
  if (ni >= 0 && nd < (boxD ? 3.8 : 3.2) && rnd2() < Math.min(boxD ? 0.75 : 0.6, lose * 1.7 * (boxD ? 1.6 : 1))) { if (u > 28 && !(u > 82 && Math.abs(cur.y - 32) < 22) && rnd2() < 0.2 && canStage()) { (MV.cnt || (MV.cnt = {})).foul = ((MV.cnt || {}).foul || 0) + 1; MV.frz = MV.frz || {}; MV.frz[s + h.i] = MV.t + 1.2; MV.slideReq = { s: os, i: ni, t: MV.t }; foulScene(M, { s, p: sideOf(os)[ni] }); return; } if (u > 82 && Math.abs(cur.y - 32) < 22 && rnd2() < 0.18 && canStage() && !MV.skipping) fxShow(`<div class="gb">✅</div><div class="gs">정당한 태클 — 페널티 아님</div>`, 'save', 1100, false);
    if (Math.abs(cur.y - 32) > 22 && rnd2() < 0.4 && canStage() && !MV.pg) { MV.slideReq = { s: os, i: ni, t: MV.t }; lbl('태클! 공이 터치라인 밖으로'); MV.act = { k: 'out', tx: c01(cur.x + (rnd2() - 0.5) * 6, 2, 98), ty: cur.y < 32 ? -1.8 : 65.8, sp: 30, s, kind: 'th' }; MV.holder = null; MV.dec = 99; cntRaw('thTk'); return; }   // 측면 태클로 밖으로 → 공격 팀 스로인
    MV.slideReq = { s: os, i: ni, t: MV.t }; stealTo(os, ni, 30); lbl('태클!'); (MV.cnt || (MV.cnt = {})).tackle = ((MV.cnt || {}).tackle || 0) + 1; return; }                                          // 태클/인터셉트
  if (MV.finS !== s) { MV.finS = s; MV.fin = 0; } if (u < 60) MV.fin = 0;
  const wide = cur.y < 16 || cur.y > 48;
  const spaceAhead = (() => { let ok = true; oarr.forEach((q, j) => { if (!j || !q || MV.red[os + j]) return; const qu = uOf(q.x, d); if (qu > u + 1 && qu < u + 15 && Math.abs(q.y - cur.y) < 9) ok = false; }); return ok; })();   // 앞에 공간이 있는가
  const spaceAhead2 = (() => { let ok = true; oarr.forEach((q, j) => { if (!j || !q || MV.red[os + j]) return; const qu = uOf(q.x, d); if (qu > u + 1 && qu < u + 20 && Math.abs(q.y - cur.y) < 12) ok = false; }); return ok; })();   // P1 넓힌 '앞이 비었나'
  const laneF = (m) => { let md = 1e9; const vx = m.q.x - cur.x, vy = m.q.y - cur.y, L2 = vx * vx + vy * vy || 1; oarr.forEach((q, j) => { if (!j || !q || MV.red[os + j]) return; const t = ((q.x - cur.x) * vx + (q.y - cur.y) * vy) / L2; if (t < 0.1 || t > 0.95) return; md = Math.min(md, Math.hypot(cur.x + vx * t - q.x, cur.y + vy * t - q.y)); }); return md < 1.6 ? 0.05 : md < 3 ? 0.35 : 1; };   // 패스 길목에 수비가 있으면 피함
  const backF = (fw) => fw < -4 ? (spaceAhead ? 0.05 : u > 66 ? (press >= 1 ? 0.55 : 0.25) : press >= 1 ? 1.2 : 0.85) : 1;   // 공격 3분의 1 지역에선 막혀도 뒤로는 덜(옆·컷백 우선)   // 앞이 비면 백패스 거의 안 함, 막혔고 압박받으면 뒤로 돌려 볼 소유
  const behind = (m) => { let ok = 1; oarr.forEach((q, j) => { if (!j || !q || MV.red[os + j]) return; const qu = uOf(q.x, d) - m.pu; if (qu > 0 && qu < 10 && Math.abs(q.y - m.q.y) < 6) ok = 0; }); return ok; };   // 받을 선수 앞(골문 쪽)이 비었나 → 공간으로 찔러 줌
  const thrKind = (t) => { const deep = u < 35, far = t.dist > 32, ln = laneF(t), sk = (PA(who, 'PAS') + PA(who, 'TEC') + PA(who, 'VIS')) / 3;   // 상황별 침투 패스 종류
    if (!deep && !far && ln > 0.3) return behind(t) ? '공간 스루패스' : '스루패스';                                     // 중앙·상대 진영, 30m 안, 길목 열림: 땅볼
    if (!deep && t.dist <= 44 && rnd2() < 0.35 + (sk - 55) / 90 + (prefOf(who, 'thru') ? 0.15 : 0)) return '로빙 스루패스';   // 길목이 막혔거나 멀면 수비 머리 위로 띄움(기술 좋을수록 자주)
    if (deep && R !== 'GK' && t.dist <= 58 && 100 - line > 22 && t.pu >= line - 8 && rnd2() < 0.22 + (PA(who, 'PAS') - 50) / 160 + Bd * 0.15) return '수비 뒷공간 롱볼';   // 자기 진영: 띄워서 수비 뒤로(땅볼 스루패스는 안 함)
    return null; };
  const doThr = (t, k) => { const ps = PA(who, 'PAS') / 10; if (k === '공간 스루패스') pass(t, 44 + ps, 9, k); else if (k === '스루패스') pass(t, 46 + ps, 6, k); else if (k === '로빙 스루패스') pass(t, 44 + ps * 0.6, 7, k); else pass(t, 52 + ps * 0.4, 6, k); };
  if (MV.sbH && MV.sbH.s === s && MV.sbH.i === h.i && !MV.pg) { const SB = MV.sbH; MV.sbH = null; if (SB.until > MV.t) {   // 세컨드볼 다툼: 헤딩으로 떨군 공(앞쪽 10~14칸)에 양 팀 가까운 선수가 달려듦. 위치 선정·판단·속도가 좋은 쪽이 먼저
      const P = { x: c01(cur.x + d * (10 + rnd2() * 4), 4, 96), y: c01(cur.y + (rnd2() * 2 - 1) * 8, 6, 58) }, arr2 = (sd, j) => { const q = MV.pos[sd][j], pp = sideOf(sd)[j]; return !q || !pp || MV.red[sd + j] || j === 0 ? 1e9 : Math.hypot(q.x - P.x, q.y - P.y) / (8 + PA(pp, 'PAC') / 9) - 0.12 * (nA(pp, 'POS') + nA(pp, 'DEC')) - 0.1 * efOf(sd, j); };
      let ob = -1, ot = 1e9, xb = -1, xt = 1e9; MV.pos[s].forEach((q, j) => { if (j === h.i) return; const t = arr2(s, j); if (t < ot) { ot = t; ob = j; } }); MV.pos[os].forEach((q, j) => { const t = arr2(os, j); if (t < xt) { xt = t; xb = j; } });
      if (ob > 0) { passTo(s, ob, 30); MV.act.hi = true; MV.act.px = P.x; MV.act.py = P.y; if (xb > 0 && xt < ot) { MV.act.to = { s: os, i: xb }; MV.act.lane = 1; { const t0 = MV.st && MV.st[s]; if (t0) t0.pm++; if (s === 'm' && MV.mst[h.i] && MV.mst[h.i].me && MV.my) MV.my.pm++; } lbl('세컨드볼 — 상대가 먼저 따냄'); } else lbl('헤딩으로 떨군 세컨드볼을 따냄'); sitN('롱볼 뒤 세컨드볼 다툼', 'sb', 2); return; } } }
  if (btgOf(s, h.i) && !MV.pg && !MV.sp) { const B = MV.btg, el = MV.t - B.t; let mk = null, md = 99; oarr.forEach((q, j) => { if (!j || !q || MV.red[os + j]) return; const dd = Math.hypot(q.x - cur.x, q.y - cur.y); if (uOf(q.x, d) > u - 0.5 && dd < md) { md = dd; mk = q; } });   // 골대를 등지고 공을 가진 선수
    const sup = mates.filter(m => m.i && m.pu < u - 2 && m.dist < 20 && m.dist > 4 && m.open > 0.55), tmn = (PA(who, 'STR') + PA(who, 'HEA')) / 2, turnK = nA(who, 'DRI') + nA(who, 'AGI') + 0.5 * nA(who, 'TEC');
    if ((md > 5 && el > 0.35) || (md > 2.4 && el > 0.3 && turnK > 0.6 && rnd2() < 0.25 + turnK * 0.2)) { MV.btg = null; MV.carry = { s, i: h.i, until: MV.t + PX_CFG.carry.dur }; lbl(md > 5 ? '돌아서서 앞을 봄' : '수비를 등지고 돌아섬'); cntRaw('btgTurn'); MV.dec = 0.4; return; }   // 수비가 떨어졌거나 기술이 좋으면 돌아섬
    if (sup.length && (el > 0.5 || md < 1.8)) { const t = pickBy(sup, m => m.open * Math.exp(-m.dist / 12) * (m.sub === 'CM' || m.sub === 'AM' || m.sub === 'DM' ? 1.5 : 1)); if (t) { MV.btg = null; cntRaw('btgLay'); pass(t, 30 + PA(who, 'PAS') / 6, 0, '등지고 뒤로 내주는 패스'); return; } }   // 받쳐 주는 미드에게 등진 채로 내줌
    if (el < 1.6 + Math.max(0, tmn - 60) / 25) { MV.dec = 0.3; return; }   // 받쳐 줄 동료가 올 때까지 등으로 버팀(몸싸움·헤딩 좋은 타깃형은 더 오래)
    MV.btg = null; cntRaw('btgEnd'); }
  if (MV.tm && MV.tm.s === s && MV.tm.i === h.i && !MV.pg) { const T3 = MV.tm; MV.tm = null; const t3 = T3.until > MV.t && mates.find(x => x.i === T3.k);   // 3자 연결: 미리 본 세 번째 선수에게 원터치로
    if (t3 && t3.pu > u + 2 && laneF(t3) > 0.1 && nd > 1.8) { cntRaw('la3'); pass(t3, 44 + PA(who, 'PAS') / 8, 7, '3자 연결 원터치 패스'); return; } }
  if (MV.reb && MV.t - MV.reb.t < 3 && h.i !== 0 && !MV.pg) {                                                   // 튕긴 공을 받은 직후
    const rb = MV.reb; MV.reb = Object.assign({}, rb, { t: -99 });
    if (s === rb.s && gd < 24) { const r = rnd2(), fn = (PA(who, 'FIN') - 50) / 300, tec = (PA(who, 'TEC') - 50) / 300;
      if (r < 0.13 - tec) { lbl('헛발질!'); let bi = -1, bd = 1e9; oarr.forEach((q, i) => { if (i && q && !MV.red[os + i]) { const dd = Math.hypot(q.x - cur.x, q.y - cur.y); if (dd < bd) { bd = dd; bi = i; } } }); if (bi >= 0) stealTo(os, bi, 26); return; }
      if (r < 0.21 - tec && ni >= 0 && nd < 4) { lbl('엉켜 넘어졌다!'); MV.frz = MV.frz || {}; MV.frz[s + h.i] = MV.t + 1.3; MV.frz[os + ni] = MV.t + 1.1; stealTo(os, 0, 22); return; }
      const r2 = rnd2(), out = r2 < 0.44 - fn ? 'save' : r2 < 0.68 - fn ? 'wide' : r2 < 0.97 ? 'block' : 'post'; lbl(gd < 9 ? '밀어 넣으려는데—' : '재차 슈팅!'); MV.shSrc = 'reb'; shoot(M, out); MV.fin = 0; return; }
    if (s !== rb.s && u < 24) { const t = pickBy(mates.filter(m => m.i && m.pu > 45), m => 1 + m.open); if (t) { pass(t, 56, 0, '걷어내기'); return; } }
  }
  const lane = h.i !== 0 && u > 60 ? shotLane(s, cur, u, d) : 9, clearC = gd < 15 && lane === 0;                // 완벽한 찬스: 가깝고 슛 길목이 비어 있음
  if ((R === 'CM' || R === 'DM' || R === 'AM') && nd < 3 && u < 75 && !(MV.escT && MV.t - MV.escT < 2.5) && rnd2() < 0.22 + (PA(who, 'DRI') + PA(who, 'AGI') - 100) / 250) { MV.escT = MV.t; lbl('탈압박!'); MV.dec = 0.35; return; }   // 미드필더: 압박을 벗겨냄
  if ((R === 'W' || prefOf(who, 'drib')) && u > 50 && nd > 1.2 && nd < 6 && !(MV.toT && MV.t - MV.toT < 2.5) && rnd2() < 0.25 + (PA(who, 'DRI') - 50) / 120 + (prefOf(who, 'drib') ? 0.25 : 0)) { MV.toT = MV.t; lbl('드리블 돌파!'); MV.dec = 0.45; if (prefOf(who, 'drib')) cntRaw('pref:drib'); return; }   // 윙어·드리블 선호: 1대1 돌파
  const roleShot = R === 'ST' ? 0.15 : R === 'W' || R === 'AM' ? 0.05 : R === 'CB' || R === 'FB' || R === 'DM' ? -0.25 : 0, range = 19 + (PA(who, 'FIN') - 50) / 6 + (R === 'ST' ? 4 : 0) - (R === 'CB' || R === 'DM' ? 7 : 0) + (prefOf(who, 'long') ? 7 : 0);
  if (h.i !== 0 && !MV.pg && gd < 16 && nd > 4 && Math.abs(cur.y - 32) < 18) {                                  // 노마크 찬스(골 장면 아님): 뒤로 돌리지 않음. 실축은 한 팀 경기당 1번까지, 그 뒤엔 골키퍼가 먼저 달려 나와 잡음
    const vc = MV.v1c || (MV.v1c = { m: 0, o: 0 }), gk = MV.pos[os][0], gkd = gk ? Math.hypot(gk.x - cur.x, gk.y - cur.y) : 99;
    if ((vc[s] >= 1 || rnd2() < 0.6) && gkd < 13) { lbl('골키퍼가 먼저 달려 나와 잡았다!'); cntRaw('v1_gk'); stealTo(os, 0, 28); MV.gkHoldNext = true; return; }
    if (gd > 11 && vc[s] >= 1) { MV.dec = 0.3; return; }                                                         // 더 몰고 들어감(골키퍼가 나올 틈)
    vc[s]++; const r = rnd2(), fin = (PA(who, 'FIN') - 50) / 400, out = r < 0.78 - fin ? 'save' : r < 0.93 ? 'wide' : r < 0.97 ? 'block' : 'post';   /* 1대1: 골키퍼가 각을 좁혀 막는 장면 위주 */ MV.shSrc = 'v1'; shoot(M, out); MV.fin = 0; return; }
  if (u > 62 && gd < range) {                                                                                    // 슈팅 / 크로스 / 컷백 (포지션·결정력에 따라 슈팅 거리와 빈도가 다름)
    const shotP = clampN(0.26 + (PA(who, 'FIN') - 50) / 150 + roleShot + (gd < 18 ? 0.25 : 0) + (prefOf(who, 'long') && gd >= 18 ? 0.15 : 0) + (prefOf(who, 'fin') && gd < 16 ? 0.15 : 0) - press * 0.08 + MV.fin * 0.22 - (wide ? 0.22 : 0) + (clearC ? 0.6 : 0) - Math.min(lane, 3) * 0.1, 0.04, 0.97);
    if (h.i !== 0 && !MV.pg && gd > 7) { const bt = mates.filter(m => m.i && m.open > 1.15 && Math.hypot(100 - m.pu, m.q.y - 32) < gd - 6 && Math.abs(m.q.y - 32) < 15 && m.pu <= line + 0.5 && (m.pu >= u - 3 || (u > 84 && m.pu > 82)) && laneF(m) > 0.9);   // 옆에 더 좋은 자리(골문에 가깝고 비어 있음)의 동료
      if (bt.length && rnd2() < (clearC ? 0.15 : 0.25)) {   /* 노마크 동료에게 옆으로 내주기는 가끔만(골대 앞이 너무 쉽지 않게) */ const t = pickBy(bt, m => m.open * (1 + (PA(m.who, 'FIN') - 50) / 60)); if (t) { pass(t, 40, 0, u > 84 ? '컷백' : '옆으로 내준다'); cntRaw('square'); return; } } }
    if (rnd2() < shotP) { const out = missOut(gd, nd, Math.abs(cur.y - 32), (PA(who, 'FIN') - 50) / 400); MV.shSrc = 'gen'; shoot(M, out); MV.fin = 0; return; }
    MV.fin++;
    if (!clearC && gd < 22 && h.i !== 0) {                                                                       // 슛 대신: 더 좋은 자리의 동료에게 컷백·내주기
      const better = mates.filter(m => m.i && m.pu > u - 8 && Math.hypot(100 - m.pu, m.q.y - 32) < gd - 3 && m.open > 0.8);
      const t = better.length && rnd2() < 0.7 ? pickBy(better, m => m.open * (1 + (PA(m.who, 'FIN') - 50) / 60)) : null; if (t) { pass(t, 42, 0, u > 84 ? '컷백' : null); return; } }
    if (wide && rnd2() < 0.55 + (PA(who, 'CRS') - 50) / 200 + (prefOf(who, 'cross') ? 0.25 : 0)) { const t = pickBy(mates.filter(m => m.pu > 78), m => (1 + (PA(m.who, 'HEA') - 50) / 80 + m.open) * (prefOf(m.who, 'head') ? 1.8 : 1)); if (t) { { const r = rnd2(), tg = r < 0.3 ? '땅볼 크로스' : (u < 80 && r < 0.55) ? '얼리 크로스' : '크로스'; pass(t, (tg === '땅볼 크로스' ? 44 : 48) + (PA(who, 'CRS') - 50) / 8, 0, tg); } return; } }
  }
  if (u > 72 && h.i !== 0 && nd > 3 && gd > 9 && rnd2() < 0.45 + (PA(who, 'DRI') - 50) / 200) { MV.dec = 0.3 + rnd2() * 0.3; return; }   // 문전: 뒤로 돌리지 않고 골문 쪽으로 몰고 들어감
  if (u < 26 && MV.rcvHi > 0 && MV.t - MV.rcvHi < 0.6 && R !== 'GK') { MV.rcvHi = -9; const t = pickBy(mates.filter(m => m.i && m.pu > 40), m => 1 + m.open); if (t) { pass(t, 50, 0, '헤딩 걷어내기'); return; } }
  if (u < 30 && press > 0.5 && rnd2() < (u < 18 ? 0.7 : 0.35)) { const t = pickBy(mates.filter(m => m.i), m => m.sub === 'ST' || m.sub === 'W' || m.sub === 'AM' ? 1 + m.open : 0.15); if (t) { pass(t, 54 + (R === 'CB' ? (PA(who, 'STR') - 50) / 10 : 0), 0, '걷어내기'); return; } }   // 위험 지역 걷어내기
  { const RC = PX_CFG.run, TO = PX_CFG.thrOld, runners = mates.filter(m => m.i && MV.runs && MV.runs[s + m.i] && MV.runs[s + m.i].t0 <= MV.t && MV.t - MV.runs[s + m.i].t0 >= RC.seeDelay0 - RC.seeVIS * nA(who, 'VIS') && MV.runs[s + m.i].until > MV.t);   // 스루패스(3-3)
    const pool = runners.length ? runners : mates.filter(m => m.i && m.pu > u + 8 && m.pu <= line + 4 && (m.sub === 'ST' || m.sub === 'W' || m.sub === 'AM'));
    const pThr = runners.length ? clampN(RC.thrBase + RC.thr + RC.thrVIS * nA(who, 'VIS') + RC.thrPAS * nA(who, 'PAS'), 0, RC.thrMax) : (R !== 'GK' && R !== 'CB' ? clampN(TO.base + (PA(who, 'VIS') - 50) / TO.VIS + (PA(who, 'PAS') - 50) / TO.PAS, 0.02, TO.max) : 0);
    if (pool.length && prOf(nd) < 0.6 && rnd2() < pThr + (prefOf(who, 'thru') ? 0.2 : 0)) {
      const t = pickBy(pool, m => m.open * Math.max(laneF(m), u >= 35 ? 0.5 : 0.3) * (1 + (PA(m.who, 'OTB') - 50) / 60)); const k = t && thrKind(t); if (k) { doThr(t, k); return; } } }   // 구역·거리·길목에 맞는 침투 패스 종류(자기 진영 땅볼 스루패스 없음)
  if (R === 'ST' && (PA(who, 'STR') + PA(who, 'HEA')) / 2 > PA(who, 'PAC') + 4 && gd > 16 && (u < 66 || nd < 3.5) && rnd2() < 0.35) {   // 상대 진영 3분의1에선 압박받을 때만 내려줌(2-2)          // 타깃맨: 등지고 받아 내려주기
    const t = pickBy(mates.filter(m => m.i && m.pu < u && m.pu > u - 14 && m.dist < 16 && (m.sub === 'AM' || m.sub === 'CM' || m.sub === 'W')), m => m.open); if (t) { pass(t, 38); return; } }
  if ((R === 'CM' || R === 'DM' || R === 'AM' || R === 'CB' || R === 'FB') && u > 12 && u < 82 && !(MV.swT && MV.t - MV.swT < 4)) {   // 반대 전환: 공 쪽에 상대가 몰렸고 반대편 동료가 비었을 때(시야 좋을수록 자주)
    let near = 0; oarr.forEach((q, j) => { if (j && q && !MV.red[os + j] && Math.hypot(q.x - cur.x, q.y - cur.y) < 15) near++; });
    const far = mates.filter(m => m.i && Math.abs(m.q.y - cur.y) > 22 && m.pu >= u - 6 && m.open > 0.9), over = near >= 3 || ((cur.y < 20 || cur.y > 44) && near >= 2);
    const pS = (over ? 0.28 : 0.05) + (PA(who, 'VIS') - 50) / 220 + (TK(s).width - 1) * 0.08 + (R === 'CB' || R === 'FB' ? -0.06 : 0);
    if (far.length && rnd2() < pS) { const t = pickBy(far, m => m.open * (m.pu > u ? 1.4 : 1)); if (t) { MV.swT = MV.t; cntRaw(over ? 'swOver' : 'swFree');
      if (t.dist >= 30) pass(t, 50, 0, PA(who, 'PAS') > 62 && t.dist > 40 ? '대지를 가르는 대각선 롱패스' : '반대 전환 롱킥'); else if (laneF(t) > 0.3) pass(t, 44, 0, '반대 전환 패스'); else pass(t, 46, 0, '반대쪽으로 띄운 전환 패스'); return; } } }
  // (P5) 드리블 전진은 아래 선택지 점수제의 '운반'으로 옮김
  if (Bd > 0 && u < 56 && R !== 'ST' && rnd2() < 0.1 * Bd) { const t = pickBy(mates.filter(m => m.i && m.pu > u + 18 && (m.sub === 'ST' || m.sub === 'W') && (100 - line >= 20 || airK(m.who) > 0)), m => m.open * (1 + airK(m.who))); if (t) { pass(t, 52, 0, '롱패스'); return; } }   // 직선 빌드업: 전방으로 길게
  const pr = prOf(nd), Pc = PX_CFG.pass, V0 = zoneV(u, cur.y), Tk = TK(s), sc = [];
  const gdS = gdOf(s), lead = gdS > 0 && MV.min >= 80, chase = gdS < 0 && MV.min >= 84, won = MV.tOverS === s && MV.t - (MV.tOver || -99) < 3;   // 경기 흐름: 리드 막판·뒤진 막판·공을 뺏은 직후
  const LA = PX_CFG.look, brain = (nA(who, 'DEC') + nA(who, 'VIS') + 0.5 * nA(who, 'COM')) / 2.5; let DP = brain > LA.d3 ? 3 : brain > LA.d2 ? 2 : 1; if (efOf(s, h.i) < LA.tired) DP = Math.max(1, DP - 1);   // 7단계: 몇 수 앞을 보는지(뇌지컬·체력)
  const RN = DP >= 3 && MV.runs ? Object.keys(MV.runs).filter(k => k[0] === s && MV.runs[k].t0 <= MV.t + 0.3 && MV.runs[k].until > MV.t + 0.6).map(k => ({ i: +k.slice(1), r: MV.runs[k] })) : [];   // 3수: 지금 침투를 시작한(곧 시작할) 동료
  const longPen = (m, run) => { const sp = 100 - line, LB = PX_CFG.longB; let pen = sp < LB.tight ? LB.penTight : sp < LB.open ? LB.penMid : 0;   // 상대 블록 읽기: 라인 뒤 공간(약 19m 미만이면 강하게, 26m 미만이면 조금 덜)
    if (!pen) return 0; if (run && sp >= LB.tight) pen *= 0.4; if (Bd > 0 && airK(m.who) > 0) pen *= 0.45; if (pr >= 1) pen *= 0.5; return pen; };   // 침투 중·롱볼 지시+공중볼 강한 선수·강한 압박이면 덜 막음                                    // P1: 패스 점수 = 전진 가치 − 뺏길 위험 + 받는 여유
  for (const m of mates) { if (m.i === 0 && (u > 25 || rnd2() < 0.85)) continue; if (m.dist < 5) continue;
    const fw = m.pu - u, cutb = u >= 84 && m.pu > 83 && Math.abs(m.q.y - 32) < 20 && fw < -4, back = fw < -4 && !cutb; if (back && m.dist > Pc.backLongMax) continue;
    const gain = zoneV(m.pu, m.q.y) - V0, risk = pCut(cur.x, cur.y, m.q.x, m.q.y, os), loss = zoneV(100 - m.pu, m.q.y) * Pc.lossW, recv = Math.min(1, m.open * 10 / Pc.recvR);
    let S2 = Pc.gainW * gain - risk * (Pc.riskBase + loss) + Pc.recvW * recv + (m.pu > line + 1 ? -Pc.offside : 0) + (cutb ? Pc.cutback : 0) + (m.dist > 30 ? Pc.longBuild * (Tk.build - 1) : 0) + (MV.pmw && MV.pmw[s + m.i] > MV.t ? Pc.oneTwo : 0);
    const RC = PX_CFG.run, rn = MV.runs && MV.runs[s + m.i], seen = rn && rn.t0 <= MV.t && rn.until > MV.t && MV.t - rn.t0 >= RC.seeDelay0 - RC.seeVIS * nA(who, 'VIS') && prOf(nd) < 0.6;   // 3-3 침투 중인 동료: 스루패스 가산
    if (seen) S2 += RC.thr + RC.thrVIS * nA(who, 'VIS') + RC.thrPAS * nA(who, 'PAS');
    if (m.dist > 24 && fw > 14 && u < 60) S2 -= longPen(m, !!seen) * clampN((m.dist - 22) / 10, 0.3, 1) * (chase ? 0.3 : 1);
    if (won) { if (Tk.trans > 1 && 100 - line >= 20 && fw > 8) S2 += 0.35; else if (Tk.trans < 1 && (back || Math.abs(fw) < 6)) S2 += 0.2; }   // 5단계 공을 뺏은 직후: 역습 지시+뒷공간이면 첫 패스를 앞으로, 안정 지시면 옆·뒤로 소유
    if (lead) S2 -= risk * 0.6 + (fw > 10 ? 0.15 : 0);   // 9단계 리드 중 막판: 위험한 패스를 피하고 소유
    m.v2 = 0; m.k3 = null; if (DP >= 2 && !back) { let v2 = 0; for (const k of mates) { if (!k.i || k.i === m.i || k.pu - m.pu < 2) continue; const dd = Math.hypot(k.q.x - m.q.x, k.q.y - m.q.y); if (dd < 5 || dd > 32) continue; const g = (zoneV(k.pu, k.q.y) - zoneV(m.pu, m.q.y)) * (1 - pCut(m.q.x, m.q.y, k.q.x, k.q.y, os)) * Math.min(1, k.open); if (g > v2) v2 = g; }   // 2수: 받은 동료가 그다음 앞으로 줄 곳까지 봄
      m.v2 = v2; S2 += LA.w2 * v2 * Math.min(1, m.open); }
    if (DP >= 3 && !back && m.dist < 22 && RN.length) { let b3 = 0; for (const o of RN) { if (o.i === m.i) continue; const tx = d > 0 ? o.r.tu : 100 - o.r.tu, ty = o.r.ty, g = (zoneV(o.r.tu, ty) - V0) * (1 - pCut(m.q.x, m.q.y, tx, ty, os)); if (g > b3) { b3 = g; m.k3 = o.i; } } S2 += LA.w3 * b3 * Math.min(1, m.open); }   // 3수: 이 동료가 원터치로 침투하는 세 번째 선수에게 연결(3자 연결)                         // 장거리 전진 패스: 상대 블록이 내려앉아 뒷공간이 없으면 거의 안 함(미드를 거쳐 전진)
    sc.push({ m, S: S2, back, fw, run: !!seen }); }
  const bestF = sc.filter(o => !o.back).reduce((a, o) => Math.max(a, o.S), -9), zone = u >= 66 ? 3 : u >= 33 ? 2 : 1;      // 2-2 백패스 규칙(구역별)
  const opts = sc.filter(o => { if (!o.back) return true; if ((spaceAhead || spaceAhead2) && pr < Pc.openBackPr) return false; if (zone === 3) return pr >= 0.6 && bestF < 0 && o.m.dist <= Pc.f3BackMaxDist; if (zone === 2) { if (!(pr >= 0.25 || bestF < 0.02)) return false; if (spaceAhead2) o.S -= Pc.midBackPen * (1 - 0.25 * (1 - Tk.build)); } return true; });
  { const Cc = PX_CFG.carry; let L = 99; oarr.forEach((q, j) => { if (!j || !q || MV.red[os + j]) return; const du = uOf(q.x, d) - u; if (du <= 0) return; if (Math.atan2(Math.abs(q.y - cur.y), du) * 180 / Math.PI <= Cc.cone) L = Math.min(L, Math.hypot(du, q.y - cur.y)); });   // P5 운반(2-4)
    const cyN = MV.cyK === s + h.i && MV.t - MV.cyT < 1.6 ? MV.cyN : 0, cyMax = R === 'CB' || R === 'FB' || R === 'DM' ? 1 : 2;   // 같은 선수가 몰고 가기만 계속(수비수 4~6초 공 잡기)하지 않게: 수비수 1번, 그 외 2번까지
    if (L >= Cc.Lmin && pr <= Cc.prMax && u < 92 && cyN < cyMax && nd > 4 && !MV.dbL) { const y2 = cur.y + (32 - cur.y) * Cc.inward; opts.push({ carry: true, S: Cc.gainW * (zoneV(u + Cc.step, y2) - V0) + Cc.Lw * Math.min(L, Cc.Lcap) - Cc.prW * pr + Cc.DRI * nA(who, 'DRI') - Cc.tempo * (1 - Tk.tempo) }); } }
  const Tc = PX_CFG.tau, tau = clampN(Tc.base - Tc.DEC * nA(who, 'DEC') - Tc.VIS * nA(who, 'VIS') + Tc.pr * pr - Tc.COM * nA(who, 'COM') * pr, Tc.min, Tc.max) * Tc.scale;
  { const A = PX_CFG.ask, top = sc.filter(o => o.m.open * 10 >= A.free).sort((a, c) => c.S - a.S).slice(0, 2); top.forEach(o => { const k = s + o.m.i, AK = MV.ask || (MV.ask = {}), CD = MV.askCd || (MV.askCd = {}); if ((CD[k] || -9) <= MV.t) { AK[k] = MV.t + A.dur; CD[k] = MV.t + A.cd; } }); }   // B5 공 요구
  const ch = softPick(opts, tau);
  if (ch && ch.carry) { { const k0 = s + h.i; MV.cyN = MV.cyK === k0 && MV.t - MV.cyT < 1.6 ? (MV.cyN || 0) + 1 : 1; MV.cyK = k0; MV.cyT = MV.t + 1.2; } MV.carry = { s, i: h.i, until: MV.t + PX_CFG.carry.dur }; cntAdd('carryN'); MV.dec = 0.5 + rnd2() * 0.4; return; }
  if (ch && ch.run) { const k = thrKind(ch.m); if (k) { doThr(ch.m, k); return; } pass(ch.m, 34 + PA(who, 'PAS') / 4); return; }   // 침투 중인 동료: 상황에 맞는 침투 패스, 안 되면 발밑으로
  const t = ch ? ch.m : null;
  if (t && t.pu < u - 4) { const c = MV.cnt || (MV.cnt = {}); c.back = (c.back || 0) + 1; if (t.dist > 20) c.backLong = (c.backLong || 0) + 1; if (spaceAhead) c.backOpen = (c.backOpen || 0) + 1; }   // 화면 통계(백패스·앞이 빈데 백패스)
  if (t && pstatOn()) { if (DP >= 2 && t.v2 > 0.05) cntRaw('la2'); cntRaw('laD' + DP); }
  if (t && DP >= 3 && t.k3 == null && t.dist < 22 && t.pu > u - 3 && 100 - line >= 10 && rnd2() < 0.3 + 0.3 * brain) { let kb = null, ks = 0; for (const k of mates) { if (!k.i || k.i === t.i || !['ST', 'W', 'AM', 'CM'].includes(k.sub) || (MV.runs && MV.runs[s + k.i]) || k.pu < t.pu + 4 || line - k.pu > 8) continue; const dd = Math.hypot(k.q.x - t.q.x, k.q.y - t.q.y); if (dd > 30) continue; const sc0 = (1 + nA(k.who, 'OTB')) * Math.exp(-dd / 20); if (sc0 > ks) { ks = sc0; kb = k; } }   // 3수: 짧게 주는 순간 앞쪽 동료가 같이 침투(약속된 움직임) → 받은 동료가 원터치로 연결
    if (kb) { (MV.runs || (MV.runs = {}))[s + kb.i] = { t0: MV.t + 0.2, until: MV.t + 2.6, tu: Math.min(line + 7, 95), ty: c01(kb.q.y + (32 - kb.q.y) * 0.3, 6, 58), early: false }; t.k3 = kb.i; cntRaw('la3run'); } }
  if (t && lead && t.pu <= u + 4) sitN('리드 중 막판 볼 소유', 'ld' + s, 8); if (t && won && Tk.trans > 1 && t.pu > u + 8) sitN('공 뺏은 직후 역습 첫 패스', 'cw' + s, 5); if (t && chase && t.dist > 24 && t.pu > u + 14) sitN('뒤진 막판 직선 공격', 'ch' + s, 8);
  if (t && DP >= 3 && t.k3 != null) { MV.tm = { s, i: t.i, k: t.k3, until: MV.t + 3.2 }; cntRaw('la3set'); }   // 3자 연결 예약: 받는 동료가 침투하는 선수에게 바로 내줌
  if (t) pass(t, 34 + PA(who, 'PAS') / 4); else MV.dec = 0.5;
}
// ---- 문전 상황(화면 연출): 튕긴 공은 공격수·동료·수비 중 가까운 쪽으로. 결과(골)는 엔진 이벤트에서만 정해짐 ----
function spillOK(A2) { return !MV.pg && canStage() && !(MV.reb && MV.t - MV.reb.t < 4 && MV.reb.n >= 2) && A2 && A2.s; }
function spill(M, A2, label, atkBias) {
  const as = A2.s, ds = as === 'm' ? 'o' : 'm', d = as === 'm' ? dM_(M) : -dM_(M), gx = d > 0 ? 99 : 1;
  const lx = c01(gx - d * (5 + rnd2() * 7), 3, 97), ly = c01((A2.ty || 32) + (rnd2() * 2 - 1) * 9, 12, 52);
  let best = null, bd = 1e9;
  for (const sd of [as, ds]) (MV.pos[sd] || []).forEach((q, i) => { if (!i || !q || MV.red[sd + i]) return; const dd = Math.hypot(q.x - lx, q.y - ly) * (sd === as ? 1 - (atkBias - 0.5) * 0.6 : 1 + (atkBias - 0.5) * 0.6) * (0.85 + rnd2() * 0.3); if (dd < bd) { bd = dd; best = { s: sd, i }; } });
  if (!best) { lbl(label); return; }
  const n = MV.reb && MV.t - MV.reb.t < 4 ? MV.reb.n + 1 : 1; MV.reb = { t: MV.t, s: as, n };
  MV.holder = null; MV.act = { k: 'pass', to: best, sp: 30, pas: 70, from: null, h0: 0.9 }; MV.poss = best.s; lbl(label); (MV.cnt || (MV.cnt = {})).spill = ((MV.cnt || {}).spill || 0) + 1;
}
function shotLane(s, cur, u, d) {                                           // 슛 길목에 있는 상대 수비 수(골키퍼 제외)
  const os = s === 'm' ? 'o' : 'm'; let n = 0;
  (MV.pos[os] || []).forEach((q, j) => { if (!j || !q || MV.red[os + j]) return; const qu = uOf(q.x, d); if (qu <= u) return; const t = (qu - u) / Math.max(1, 100 - u), ly = cur.y + (32 - cur.y) * t; if (Math.abs(q.y - ly) < 3.2) n++; });
  return n;
}
function stepBall() { if (MV) MV.dec = Math.min(MV.dec == null ? 0.2 : MV.dec, 0.2); }
function varSeq(steps) { let t = 0; steps.forEach(([html, cls, ms]) => { later(() => { if (MV && !MV.over && !MV.skipping) fxShow(html, cls, ms, true); }, t); t += ms; }); return t; }
const pick3 = a => a[Math.floor(rnd2() * a.length)];
const VAR_WHY = { off: '오프사이드', foul: '공격자 반칙', hand: '핸드볼' };
function varOverturn(M, e, ms, out, min) { if (MV && !MV.skipping && !MV.fast) PX.ui.sfx('varNo');                                                  // 이미 기록된 골을 VAR로 실제 번복: 점수·득점/도움 기록에서 제거
  const arr = ms ? M.evMine : M.evOpp, ix = arr.indexOf(e); if (ix >= 0) arr.splice(ix, 1);
  const team = ms ? M.mine : M.opp;
  out.push({ min, ic: '📺', cls: '', t: '<b>VAR 판독</b> — 골 취소' });
  out.push({ min, ic: '🚫', cls: 'c', t: `<b>골 취소</b> ${esc(e.sc.name)} <span class="dim">${esc(team.name)} · ${VAR_WHY[e.varOff]}</span>` });
}
function goalFx(M) {
  const pg = MV.pg; if (!pg) return;
  if (pg.off && !MV.skipping) {                                                      // 번복될 골: 일단 골 세리머니 없이 VAR 판독 → 취소
    if (pg.varDone) return;                                                          // 판독 연출 중 다시 불려도 골로 처리하지 않음
    pg.varDone = true; MV.paused = true; fxShow(`<div class="gb">⚽</div><div class="gs">골인?!</div>`, 'save', 900, true);
    const rbF = !MV.fast && !MV.hlFast && MV.rb && MV.rb.length > 20 ? MV.rb.slice(-36) : null, why = pg.ev && pg.ev.varOff;
    later(() => { if (!MV || MV.pg !== pg) return; fxShow('<div class="gb">📺</div><div class="gs">VAR 판독 중…</div>', 'save', 1600, true);
      const verdict = () => later(() => { if (!MV || MV.pg !== pg) return; const lg = []; varOverturn(M, pg.ev, pg.ms, lg, MV.min); MV.pg = null; lg.slice().reverse().forEach(o => MV.log.unshift(o));
        const os = pg.s === 'm' ? 'o' : 'm'; MV.act = null; MV.rs = null; MV.holder = { s: os, i: 0 }; MV.poss = os; MV.dec = 1.0; MV.cele = null; MV.regroup = 0.6;
        fxShow(`<div class="gb">🚫</div><div class="gs">골 취소 · ${VAR_WHY[pg.ev.varOff]}${pg.varTxt ? ' ' + pg.varTxt : ''}</div>`, 'card', 1800, true); PX.ui.render(); }, rbF ? 300 : 1600);
      if (rbF) later(() => { if (!MV || MV.pg !== pg) return; const V = why === 'off' ? varSetup(M, MV.rb.slice(-90), pg.s, pg.si, 'off', pg.kN) : null; if (V) pg.varTxt = V.txt; MV.rp = { f: V ? V.f : rbF, t: V ? V.t0 : 0, sp: 0.45, var: 1, ofx: V ? V.ofx : null, vx: V, done: verdict }; }, 1200); else verdict(); }, 900); return; }
  if (!pg.varDone) { pg.varDone = true; if (rnd2() < 0.22 && !MV.skipping) { MV.paused = true; fxShow('<div class="gb">📺</div><div class="gs">VAR 판독 중…</div>', 'save', 1500, true); pg.logs.unshift({ min: MV.min, ic: '📺', cls: '', t: '<b>VAR 판독</b> — 득점 인정' });
      const rbF = !MV.fast && !MV.hlFast && MV.rb && MV.rb.length > 20 ? MV.rb.slice(-36) : null, go = () => { if (MV && MV.pg === pg) { fxShow('<div class="gb">✅</div><div class="gs">VAR · 득점 인정</div>', 'save', 1100, true); later(() => { if (MV && MV.pg === pg) goalFx(M); }, 900); } };
      if (rbF) { pg.varRp = 1; later(() => { if (!MV || MV.pg !== pg) return; const V = varSetup(M, MV.rb.slice(-90), pg.s, pg.si, 'on', pg.kN); if (V) { pg.varTxt = V.txt; pg.logs[0].t = '<b>VAR 판독</b> — 득점 인정 · 온사이드 ' + V.txt; } MV.rp = { f: V ? V.f : rbF, t: V ? V.t0 : 0, sp: 0.45, var: 1, ofx: V ? V.ofx : null, vx: V, done: go }; }, 1300); } else later(() => { if (MV && MV.pg === pg) goalFx(M); }, 1500); return; } }
  if (pg.off && MV.skipping) { const lg = pg.logs.slice(); varOverturn(M, pg.ev, pg.ms, lg, MV.min); MV.pg = null; lg.slice().reverse().forEach(o => MV.log.unshift(o)); return; }
  MV.pg = null;
  pg.logs.forEach(o => { if (MV.min > o.min) o.min = MV.min; }); pg.logs.slice().reverse().forEach(o => MV.log.unshift(o)); MV.goalRes = pg.ms ? 'o' : 'm';
  { const stt = sideOf(pg.s), outf = stt.map((_, i) => i).filter(i => i > 0 && MV.pos[pg.s][i]); const si = pg.si >= 0 && MV.pos[pg.s][pg.si] ? pg.si : outf[outf.length - 1], c = MV.pos[pg.s][si], dd = pg.s === 'm' ? dM_(M) : -dM_(M);
    MV.cele = { s: pg.s, si, t: 0, cx: dd > 0 ? 91 : 9, cy: c && c.y < 32 ? 6 : 58 }; { const ct = cosCeleFor(pg.s, si); if (ct) MV.cele.typ = ct; } MV.regroup = 0; }   // 예전 방식 경기도 꾸미기 세리머니
  PX.ui.sfx(pg.ms === !!M.mineHome ? 'goalH' : 'goalA', { big: !!MV.big });   // 홈 팀 골이면 경기장 전체 함성, 원정 팀 골이면 원정석 환호 + 홈 탄식
  fxShow(pg.html, pg.ms ? 'goal' : 'goal opp', 3100, true);
  if (MV.big && MV.big.k === 'derby') MV.log.unshift({ min: MV.min, ic: '🔥', cls: '', t: pg.ms ? pick3(['라이벌을 상대로 한 골! 홈 관중석이 폭발합니다!', '더비의 주인공이 나왔습니다! 서포터즈가 열광합니다!', '라이벌의 골문을 열었습니다! 관중석이 들썩입니다!']) : pick3(['라이벌에게 실점… 원정석만 환호합니다.', '더비에서 뼈아픈 실점입니다. 경기장이 조용해집니다.', '라이벌 서포터즈의 함성이 경기장을 뒤덮습니다.']) });
  if (!pg.varRp && !MV.skipping && !MV.fast && !MV.hlFast && MV.rb && MV.rb.length > 20) MV.rpWant = { f: MV.rb.slice(-42), ms: pg.ms, nm: pg.ev && pg.ev.sc ? pg.ev.sc.name : '' };
  PX.ui.render();
}
function rpTag(R) {                                                                        // 리플레이 중 글자(3D 화면에도 보이게 HTML로)
  let el = document.getElementById('rpl3'); if (!R) { if (el) el.remove(); return; }
  if (!el) { const host = document.querySelector('#match .pwrap') || document.querySelector('#match'); if (!host) return; el = document.createElement('div'); el.id = 'rpl3'; el.className = 'rpl3'; host.appendChild(el); }
  const tx = R.var ? `📺 VAR 리플레이${R.ofx != null ? ' · 오프사이드 라인' : ''}` : 'REPLAY · 누르면 넘김'; if (el.textContent !== tx) el.textContent = tx; }
function varSetup(M, F0, s, si, want, kN) {                                                   // VAR 오프사이드 판독: 패스 순간 프레임·수비 선·공격수 선·차이(cm). want: 'off'(취소) / 'on'(인정). 화면 연출만(결과는 엔진)
  if (!F0 || F0.length < 8 || !(si > 0)) return null; const F = F0.map(f => ({ b: f.b.slice(), m: f.m.map(c => c ? c.slice() : null), o: f.o.map(c => c ? c.slice() : null) }));
  const d = s === 'm' ? dM_(M) : -dM_(M), os = s === 'm' ? 'o' : 'm', near = (c, f) => c && Math.hypot(c[0] - f.b[0], c[1] - f.b[1]) < 1.7;
  let r = -1; for (let k = F.length - 1; k >= 0; k--) { if (near(F[k][s][si], F[k])) { r = k; while (r > 0 && near(F[r - 1][s][si], F[r - 1])) r--; break; } }   // 득점자가 공을 처음 받은 프레임
  let kI = -1; const kH = kN > 0 ? F.length - 1 - ((MV.rbN || 0) - kN) : -1;
  if (kH >= 0 && kH < F.length - 2) kI = kH;                                                 // 득점자에게 패스가 나간 순간(기록해 둔 것)
  else if (r > 0) for (let k = r - 1; k >= 0; k--) { if (F[k][s].some((c, j) => j !== si && near(c, F[k]))) { kI = k; break; } }       // 없으면: 득점자가 받기 직전 동료가 공을 찬 순간
  const ev = (k) => { const f = F[k], at = f && f[s][si]; if (!at) return null; const ds = f[os].map((c, j) => c ? { j, u: uOf(c[0], d) } : null).filter(Boolean).sort((a, b) => b.u - a.u); if (ds.length < 2) return null;
    const lnU = ds[1].u + 0.25, atU = uOf(at[0], d) + 0.35; return { k, dj: ds[1].j, lnU, atU, gap: atU - lnU, aty: at[1] }; };   // 몸의 가장 앞선 부분: 수비(골문 쪽 발) +0.25칸, 공격수(앞발) +0.35칸
  const need = (e) => !e ? 1e9 : (want === 'off') === (e.gap > 0) ? 0 : Math.abs(e.gap) + 0.3;
  let E = kI >= 0 ? ev(kI) : null;
  if (need(E) > 3) { let best = null, bs = -1e9; for (let k = 0; k < (r > 0 ? r : Math.floor(F.length * 0.75)); k++) { const e = ev(k); if (!e) continue; const sc = want === 'off' ? e.gap : -e.gap; if (sc > bs) { bs = sc; best = e; } } if (need(best) < need(E)) E = best; }   // 패스 순간이 판정과 크게 어긋나면 공격수가 가장 앞선(뒤진) 순간으로
  if (!E || need(E) > 3) return null;                                                      // 그래도 3m 넘게 어긋나면 선 없이 일반 VAR 리플레이
  const pass = kI >= 0 && kI === E.k; kI = E.k; const dj = E.dj, lnU = E.lnU, aty = E.aty; let atU = E.atU, gap = E.gap;
  if (want === 'on' && gap < -1.4) return null;                                             // 명백한 온사이드(1.5m 넘게 뒤)는 선을 긋지 않음(실제 중계도 재지 않음)
  if ((want === 'off') !== (gap > 0)) { const ng = (want === 'off' ? 1 : -1) * (0.05 + rnd2() * 0.45); const sh = ng - gap; for (let k = Math.max(0, kI - 6); k <= Math.min(F.length - 1, kI + 6); k++) { const c = F[k][s][si]; if (c) c[0] += (d > 0 ? 1 : -1) * sh * (1 - Math.abs(k - kI) / 7); } atU += sh; gap = ng; F.sh = sh; }   // 화면 위치가 엔진 판정과 조금 어긋나면 그 순간 앞뒤 0.6초에 걸쳐 공격수 위치만 맞춤(최대 3m)
  const f = F[kI];
  const m = Math.abs(gap) * 1.071, txt = m < 1 ? Math.max(1, Math.round(m * 100)) + 'cm' : m.toFixed(1) + 'm', gx = (u) => d > 0 ? u : 100 - u;
  return { sh: F.sh || 0, f: F, kI, t0: Math.max(0, kI - 12), ofx: gx(lnU), atx: gx(atU), aty, s, si, os, dj, pass, off: want === 'off', m, txt, bx: f.b[0], by: f.b[1] }; }
function varOv(R) {                                                                         // VAR 판독 글자·판정 패널(2D·3D 공통, HTML)
  let el = document.getElementById('varov'); if (!R) { if (el) el.remove(); return; }
  if (!el) { const host = document.querySelector('#match .pwrap') || document.querySelector('#match'); if (!host) return; el = document.createElement('div'); el.id = 'varov'; host.appendChild(el); }
  const V = R.vx, ph = R.ph || 'play', key = ph + '|' + V.txt + '|' + (typeof V3D !== 'undefined' && V3D.active() ? 3 : 2);   // 3D/2D가 바뀌면 다시 그림 if (el.dataset.k === key) return; el.dataset.k = key;
  const bar = (t) => `<div class="vbar"><b>VAR</b><span>${t}</span></div>`;
  if (ph === 'play') el.innerHTML = bar('오프사이드 확인 중');
  else if (ph === 'freeze') el.innerHTML = bar((V.pass ? '패스 순간 정지' : '판독 순간 정지') + ' · 수비 선과 공격수 선') + '<div class="vkey"><i class="vd"></i>수비 <i class="va"></i>공격</div>';
  else if (ph === '3d') el.innerHTML = bar('3D 판독 · 몸의 가장 앞선 부분 확인');
  else if (typeof V3D !== 'undefined' && V3D.active()) el.innerHTML = bar('판정') + `<div class="v3v"><em>${V.txt}${V.m < 0.1 ? ' · 아주 근소한 차이' : ''}</em><div class="vpill ${V.off ? 'off' : 'on'}"><b>${V.off ? '오프사이드' : '온사이드'}</b><span>${V.off ? '골 취소' : '골 인정'}</span></div></div>`;   // 3D: 실제 선수 화면 위에 글자만
  else { const near = V.m < 0.1 ? '<div class="vnear">아주 근소한 차이</div>' : '', w = Math.round(clampN(V.m * 40, 14, 120)), Lp = `left:calc(50% - ${Math.round(w / 2) + 18}px)`, Rp = `left:calc(50% + ${Math.round(w / 2)}px)`;   // 오프사이드: 수비 왼쪽·공격 오른쪽, 온사이드: 반대
    el.innerHTML = bar('판정') + `<div class="vzoom"><div class="vz"><i class="vd" style="${V.off ? Lp : Rp}"></i><i class="va" style="${V.off ? Rp : Lp}"></i><s style="width:${w}px"></s><em>${V.txt}</em>${near}</div><div class="vpill ${V.off ? 'off' : 'on'}"><b>${V.off ? '오프사이드' : '온사이드'}</b><span>${V.off ? '골 취소' : '골 인정'}</span></div></div>`; } }
function ofLine(M, F, s, si, want) {                                                      // 리플레이 프레임에서 오프사이드 라인(수비 두 번째로 깊은 선수) x 위치. want: 'off'면 공격수가 가장 앞선 순간, 'on'이면 가장 뒤진 순간
  const d = s === 'm' ? dM_(M) : -dM_(M), os = s === 'm' ? 'o' : 'm'; let best = null;
  for (let k = 0; k < Math.floor(F.length * 0.75); k++) { const f = F[k], at = f[s] && f[s][si]; if (!at) continue; const us = (f[os] || []).filter(Boolean).map(q => uOf(q[0], d)).sort((a, b) => b - a); if (us.length < 2) continue;
    const ln = us[1], gap = uOf(at[0], d) - ln, sc = want === 'off' ? gap : -gap; if (!best || sc > best.sc) best = { sc, ln }; }
  return best ? (d > 0 ? best.ln : 100 - best.ln) : null; }
function rpStep(M, realDt) {                                                                  // 골 리플레이: 직전 약 7초를 슬로모션으로 다시 보여 줌(탭하면 건너뜀)
  const R = MV.rp, V = R.vx; MV.paused = true;
  if (V) { if (!R.ph) R.ph = 'play';                                                         // VAR 판독: 재생 → 패스 순간 정지 → 3D 판독(3D 화면일 때) → 차이·판정 → 끝
    if (R.ph === 'play') { R.t += realDt * (R.sp || 0.5) * 10; if (R.t >= V.kI) { R.t = V.kI; R.ph = 'freeze'; R.pt = 0; } }
    else { if (R.ph === '3d' && !(typeof V3D !== 'undefined' && V3D.active())) { R.ph = 'verdict'; R.pt = 0; }   // 3D 판독 중 2D 비상 화면으로 바뀌면 바로 판정으로
      R.pt = (R.pt || 0) + realDt; const dur = R.ph === 'freeze' ? 1.4 : R.ph === '3d' ? 2.4 : 2.2; if (R.pt >= dur) { R.pt = 0; R.ph = R.ph === 'freeze' ? (typeof V3D !== 'undefined' && V3D.active() ? '3d' : 'verdict') : R.ph === '3d' ? 'verdict' : 'end'; } } }
  else R.t += realDt * (R.sp || 0.5) * 10;
  const i = Math.floor(R.t), F = R.f;
  const lab = document.getElementById('rpl'), ofl = document.getElementById('ofl'); if (V) { rpTag(null); varOv(R); } else rpTag(R);
  let ofl2 = document.getElementById('ofl2'); if (!ofl2 && V && ofl && ofl.parentNode) { ofl2 = ofl.cloneNode(); ofl2.id = 'ofl2'; ofl.parentNode.insertBefore(ofl2, ofl.nextSibling); }
  if (ofl) { if (R.ofx != null) { ofl.setAttribute('x1', R.ofx.toFixed(2)); ofl.setAttribute('x2', R.ofx.toFixed(2)); ofl.setAttribute('opacity', '1'); ofl.setAttribute('stroke', V ? '#3FD0FF' : '#FF3355'); } else ofl.setAttribute('opacity', '0'); }
  if (ofl2) { if (V && R.ph !== 'play') { ofl2.setAttribute('x1', V.atx.toFixed(2)); ofl2.setAttribute('x2', V.atx.toFixed(2)); ofl2.setAttribute('stroke', '#FF3B4E'); ofl2.setAttribute('opacity', '1'); } else ofl2.setAttribute('opacity', '0'); }   // 공격수 선(2D)
  if (i >= F.length - 1 || R.skip || MV.over || R.ph === 'end') { MV.rp = null; rpTag(null); varOv(null); if (ofl) ofl.setAttribute('opacity', '0'); if (ofl2) ofl2.setAttribute('opacity', '0'); if (lab) lab.setAttribute('opacity', '0'); if (R.done) { R.done(); return false; } if (!MV.talk && !MV.momentOpen && !MV.mgrPanel && !MV.pg && !MV.lead && !MV.sp) MV.paused = false; MV.rb = []; return false; }
  const a = F[i], b2 = F[i + 1], k = R.t - i, L = (p, q) => p + (q - p) * k; if (lab) lab.setAttribute('opacity', typeof V3D !== 'undefined' && V3D.active() ? '0' : (0.75 + 0.25 * Math.sin(R.t)).toFixed(2));   // 3D 화면에선 2D 글자를 숨김(위 HTML 표시와 겹침, 12/06)
  const els = MV.els || (MV.els = { m: MV.mst.map((_, j) => document.getElementById('m' + j)), o: MV.ost.map((_, j) => document.getElementById('o' + j)) });
  for (const pre of ['m', 'o']) els[pre].forEach((el, j) => { const p = a[pre][j], q = b2[pre][j] || p; if (!el || !p) return; el.setAttribute('transform', `translate(${L(p[0], q[0]).toFixed(2)} ${L(p[1], q[1]).toFixed(2)})`); });
  const be = document.getElementById('ball'), sh = document.getElementById('bsh'), bx = L(a.b[0], b2.b[0]), by = L(a.b[1], b2.b[1]), bz = L(a.b[2], b2.b[2]);
  if (be) be.setAttribute('transform', `translate(${bx.toFixed(2)} ${(by - bz).toFixed(2)}) scale(${(1 + bz * 0.1).toFixed(2)})`); if (sh) sh.setAttribute('transform', `translate(${bx.toFixed(2)} ${(by + 0.9).toFixed(2)})`);
  const ln = document.getElementById('pline'); if (ln) ln.setAttribute('stroke-opacity', '0');
  return true;
}
function flushPg() { const pg = MV && MV.pg; if (!pg) return; MV.pg = null; const lg = pg.logs.slice(); if (pg.off) { try { varOverturn(G0().mm, pg.ev, pg.ms, lg, MV.min); } catch (e) {} } lg.slice().reverse().forEach(o => MV.log.unshift(o)); }
// ===== 경기 화면 결정성(단계 A-0): 판단 난수는 경기마다 시드 고정, 장면 타이머는 '경기 실제 시간'(배속 무시, 설정·나가기 창 열린 동안 멈춤) =====
function mb32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function rnd2() { return MV && MV.rng ? MV.rng() : Math.random(); }                       // 판단용 난수(그림용은 Math.random 그대로)
function nowR() { return MV ? (MV.clk || 0) * 1000 : performance.now(); }                // 경기 실제 시간(ms)
function later(fn, ms) { if (!MV) return 0; const q = MV.tq || (MV.tq = []); MV.tqId = (MV.tqId || 0) + 1; q.push({ id: MV.tqId, at: (MV.clk || 0) + (ms || 0) / 1000, fn }); return MV.tqId; }
function laterClear(id) { const q = MV && MV.tq; if (!q || !id) return; const i = q.findIndex(t => t.id === id); if (i >= 0) q.splice(i, 1); }
function laterRun(sec) { if (!MV) return; MV.clk = (MV.clk || 0) + sec; const q = MV.tq; if (!q) return; const mv0 = MV;
  for (let g = 0; g < 400; g++) { let bi = -1; for (let i = 0; i < q.length; i++) if (q[i].at <= MV.clk && (bi < 0 || q[i].at < q[bi].at || (q[i].at === q[bi].at && q[i].id < q[bi].id))) bi = i; if (bi < 0) break;
    const t = q.splice(bi, 1)[0]; try { t.fn(); } catch (e) { try { console.error(e); } catch (e2) {} } if (MV !== mv0) break; } }
function newMatchSeed(M) { return (Math.random() * 4294967296) >>> 0; }   // 경기 시작 때 무작위 시드(다시 불러오면 VAR·시간 초과 선택·승부차기가 달라질 수 있음). 검증 도구만 이 함수를 바꿔 고정
function mvPick(id) { if (!MV || !G0().mm || !MV.momentOpen) return; if (MV.momentOpen.ne) { nePick(id); return; } const M = G0().mm, mo = MV.momentOpen; const r = Core.resolveMoment(id); if (r.goal || r.assist) { MV.ballFree = false; } MV.log.unshift({ min: MV.min, ic: IC.target, cls: '', t: esc(r.text) }); MV.momentOpen = null; MV.paused = false; try { playOutcome(M, mo, r); } catch (e) { MV.holder = MV.holder || null; } stepBall(M); emitAt(M, mo ? mo.min : MV.min, true); PX.ui.move(); PX.ui.render(); }   // 선수 모드 골 장면 선택 처리(버튼·시간 초과 공통)
function frame(ts) {
  if (!MV) return; MV.raf = requestAnimationFrame(frame);
  if (MV.exitAsk || MV.setOpen) { MV.last = 0; MV.lastL = 0; return; }
  { const raw = MV.lastL ? Math.max(0, (ts - MV.lastL) / 1000) : 0; MV.lastL = ts; MV.rawE = raw; laterRun(Math.min(1, raw)); if (!MV) return; }   // 실제 경과 시간을 한 번만 구함: 장면 타이머(배속 무시, 상한 1초)                                                          // 나가기 확인 창이 떠 있는 동안은 경기 완전 정지
  const M = G0().mm; if (!M || !MV.pos) return;
  if (MV.pzUntil && MV.paused && !MV.intro && !MV.regWalk && !MV.over && !MV.talk && !MV.momentOpen && !MV.pen && !MV.so && !MV.lead && !MV.pg && !MV.sp && !MV.mgrPanel && !MV.wantPanel && MV.min > 0) {       // 창을 닫은 직후 12초 동안: 이유 없이 멈춘 경기를 자동으로 재개(안전장치)
    const nw = nowR(); if (nw > (MV.fxUntil || 0) + 1200) { MV.paused = false; MV.pzUntil = 0; } else if (nw > MV.pzUntil) MV.pzUntil = 0; }
  if (MV.wantPanel && !MV.rp && !MV.over && !MV.pg && !MV.lead && !MV.sp && !MV.momentOpen && !MV.pen && !MV.so && !MV.cele && !MV.mgrPanel) { MV.wantPanel = false; mgrPanelOpen(); }
  if (MV.ne && MV.ne.live && !MV.over) { neFrame(M); return; }   // 피치 엔진 경기: 선수·공·점수·기록은 엔진에서(화면 연출·판단 코드는 쓰지 않음)
  if (MV.over && MV.rp) { MV.rp = null; rpTag(null); varOv(null); ['ofl', 'ofl2'].forEach(k => { const e = document.getElementById(k); if (e) e.setAttribute('opacity', '0'); }); }   // 리플레이 중 경기가 끝나면(자동 진행) VAR 판독 화면 정리
  if (MV.over) {                                                                          // 경기 종료: 선수·공 정지 + 가운데 종료 표시
    if (!MV.endShown) { MV.endShown = true; MV.lbl = null; { const lb0 = document.getElementById('blbl'); if (lb0) lb0.textContent = ''; } MV.act = null; MV.rs = null; MV.pg = null; MV.ln = null; MV.bz = 0; for (const pre of ['m', 'o']) (MV.pos[pre] || []).forEach(c => { if (c) c.vx = c.vy = 0; });
      const [eh, ea] = scoreAt(MV.etOn ? 120 : 90), pks = MV.so ? `<div class="endt" style="font-size:14px">승부차기 ${M.mineHome ? MV.so.sm : MV.so.so} : ${M.mineHome ? MV.so.so : MV.so.sm}</div>` : ''; fxShow(`<div class="endt">경기 종료</div><div class="ends">${eh} : ${ea}</div>${pks}`, 'end', 3600000, false); PX.ui.move(); }
    return; }
  let dt = MV.last ? Math.min(0.05, MV.rawE || 0) : 0.016; MV.last = ts; const realDt = dt; dt *= tsOf();   // 연출 시간(같은 시계, 상한 0.05초) → 경기 시간은 배속 적용
  try { if (!MV.skipping && !MV.fast && !MV.hlFast) sndMatch(M, realDt); } catch (e) {}
  resFlush(false);
  try { cardDead(M); } catch (e) {}
  if (MV.ftWait && !(MV.act && MV.act.k === 'shot') && !MV.pg) { MV.ftWait = false; fullTime(M, false); if (MV.over) return; }
  if (MV.rp) { if (rpStep(M, realDt)) return; }
  if (MV.momentOpen && MV.settle > 0) MV.settle -= realDt; const hold = !!MV.momentOpen && !(MV.settle > 0), pdt = hold ? 0 : dt;
  if (MV.momentOpen && !MV.over) {                                                                  // 내 선택 장면: 선택하기 전에는 상대도 절대 진행하지 않는다 + 10초 제한(초과 시 무작위 선택)
    MV.paused = true; MV.sp = null;
    if (MV.moFor !== MV.momentOpen) { MV.moFor = MV.momentOpen; MV.moT = 10; }
    if (!(MV.settle > 0) && !MV.skipping) { MV.moT -= realDt; const te = document.getElementById('mvt'); if (te) { const v = String(Math.max(0, Math.ceil(MV.moT))); if (te.textContent !== v) te.textContent = v; } { const t2 = document.getElementById('mvt2'); if (t2) { const v = String(Math.max(0, Math.ceil(MV.moT))); if (t2.textContent !== v) t2.textContent = v; } }
      if (MV.moT <= 0) { MV.moT = 10; const os = Core.momentOptions(MV.momentOpen); const pk = os[Math.floor(rnd2() * os.length)]; if (pk) { PX.ui.toast('시간 초과 — 무작위 선택'); mvPick(pk.id); } } } } else MV.moFor = null;
  if (MV.cele) { MV.cele.t += realDt; if (MV.cele.t > 2.0) { MV.cele = null; MV.regroup = 1.0; MV.rt = 0; } }
  if (MV.rpWant && !MV.cele) { if (MV.over || MV.skipping || MV.fast || MV.hlFast) MV.rpWant = null; else if (nowR() > (MV.fxUntil || 0) + 80 && !MV.momentOpen && !MV.lead && !MV.pg && !MV.talk && !MV.mgrPanel && !(MV.act && MV.act.k === 'out')) { MV.rp = { f: MV.rpWant.f, t: 0 }; MV.rpWant = null; } } else if (MV.regroup > 0) MV.regroup -= realDt;   // 3D 화면에선 2D 리플레이가 안 보여 멈춘 것처럼 보이므로 건너뜀
  if (!MV.over && MV.min > 0 && !hold) { if (MV.poss && MV.st[MV.poss]) MV.st[MV.poss].pt += dt; const mi0 = MV.myI == null ? (MV.myI = MV.mst.findIndex(p => p.me)) : MV.myI, mc = mi0 >= 0 && MV.pos.m[mi0]; if (mc) { const uu = uOf(mc.x, dM_(M)); MV.heat[Math.min(5, Math.floor(mc.y / 64 * 6)) * 10 + Math.min(9, Math.max(0, Math.floor(uu / 10)))] += dt; } }
  if (MV.pen && !MV.pen.shot && !MV.act && MV.pen.sx != null) { const bb = MV.ball, gx = MV.pen.sx - bb.x, gy = 32 - bb.y, gd = Math.hypot(gx, gy); if (gd > 0.05) { const st = Math.min(gd, Math.max(14, gd * 1.5) * realDt); bb.x += gx / gd * st; bb.y += gy / gd * st; } }   // PK 지점까지 공이 굴러감
  if (MV.sp && !MV.act) { const P0 = MV.sp, bb = MV.ball, gx = P0.sx - bb.x, gy = P0.sy - bb.y, gd = Math.hypot(gx, gy); if (gd > 0.05) { const v = Math.min(42, Math.max(16, gd / Math.max(0.25, (P0.dur || 1.9) * 0.6 - P0.t))), st = Math.min(gd, v * realDt); bb.x += gx / gd * st; bb.y += gy / gd * st; } }   // 세트피스 지점까지 공이 굴러감
  if (MV.sp) { MV.sp.t += realDt; if (!MV.sp.wh && MV.sp.kind !== 'th' && MV.sp.t > (MV.sp.dur || 1.9) - 0.6) { MV.sp.wh = 1; if (MV.sp.kind !== 'cn') PX.ui.sfx('whistle'); lbl('휘슬'); retarget(M); } if (MV.sp && MV.sp.t > (MV.sp.dur || 1.9) && ((Math.hypot(MV.ball.x - MV.sp.sx, MV.ball.y - MV.sp.sy) < 0.6 && spTkNear()) || MV.sp.t > (MV.sp.dur || 1.9) + 6)) endSp(M); }   // 공이 지점에 있고 키커가 공 앞에 선 뒤 시작(키커 없이 시작돼 공이 오래 서 있던 것)   // 공이 지점에 도착하면 시작(다른 공 움직임 때문에 늦어도 순간이동 없이)
  MV.t += dt; MV.rt -= dt; if (MV.kick > 0) MV.kick -= dt; if (MV.pg) MV.pg.t += dt; if (MV.rt <= 0) { retarget(M); MV.rt = 0.22; }
  const all = [];
  for (const pre of ['m', 'o']) sideOf(pre).forEach((p, i) => {
    const c = MV.pos[pre][i], g = MV.tgt[pre][i]; if (!c || !g) return;
    if (MV.red[pre + i] || (MV.frz && MV.frz[pre + i] > MV.t)) { c.vx = c.vy = 0; return; }
    const dx = g.x - c.x, dy = g.y - c.y, dist = Math.hypot(dx, dy) || 1e-6, tired = clampN((60 - PA(p, 'STA')) / 200 * (MV.min / 90), 0, 0.2);
    const carry = MV.holder && MV.holder.s === pre && MV.holder.i === i ? 0.7 + PA(p, 'DRI') / 650 + PA(p, 'AGI') / 1400 : 1 /* 공을 몰고 갈 땐 맨몸보다 느림(드리블 좋으면 덜 느림) */, vmax = carry * (8 + PA(p, 'PAC') / 9) * (g.sprint || dist > 12 ? 1 : 0.72) * (MV.intro ? introSpd(pre, i) : 1) * (1 - tired) * (0.86 + 0.14 * efOf(pre, i)) * (MV.kick > 0 ? 1.15 : 1) * (MV.lead || MV.regroup > 0 ? 2.3 : MV.cele || MV.sp ? 1.5 : 1), want = Math.min(vmax, dist * 3.2) * ((Math.hypot(c.vx, c.vy) > vmax * 0.5 && (c.vx * dx + c.vy * dy) < 0) ? PX_CFG.turn.decel : 1), acc = (30 + PA(p, 'AGI') / 2) * pdt;
    c.vx += clampN(dx / dist * want - c.vx, -acc, acc); c.vy += clampN(dy / dist * want - c.vy, -acc, acc);
    if (hold) { c.vx = c.vy = 0; if (!MV.over) { const ph = MV.t * 0.0 + (nowR() / 1000) * (1.1 + (i % 5) * 0.13) + i * 1.9 + (pre === 'o' ? 1.3 : 0); c.x += Math.cos(ph) * 0.55 * realDt; c.y += Math.sin(ph * 0.87) * 0.55 * realDt; } } c.x += c.vx * pdt; c.y += c.vy * pdt; all.push(c); if (!hold && pdt > 0 && !MV.intro && !MV.cele && !MV.lead && !MV.paused && Math.hypot(c.vx, c.vy) > 9.5) { const e = enRec(pre, i); if (e) e.w += pdt * PX_CFG.en.sprint; }   // 실제로 전력으로 뛴 시간만 체력을 더 씀(멈춘 동안은 안 깎임)   // 선택 대기 중에도 선수들이 제자리에서 살짝 움직여 멈춘 것처럼 보이지 않게
  });
  if (!MV.intro) for (let a = 0; a < all.length; a++) for (let b2 = a + 1; b2 < all.length; b2++) {
    const p = all[a], q = all[b2], dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy; if (d2 < 5.5 && d2 > 1e-4) { const d = Math.sqrt(d2), push = (2.35 - d) * 0.5; p.x -= dx / d * push; p.y -= dy / d * push; q.x += dx / d * push; q.y += dy / d * push; } }
  if (MV.lead) { const L = MV.lead; L.t += realDt; let ok = true, far = 0; for (const k in MV.force) { const c = MV.pos[k[0]][+k.slice(1)], F = MV.force[k]; if (c) { const dd = Math.hypot(c.x - F.x, c.y - F.y); if (dd > 1.8) ok = false; if (dd > far) far = dd; } } if ((ok && L.t > 1.1 && !MV.act) || (L.t > L.max && ((far < 5 && !MV.act) || L.t > L.max + 1.8))) { endLead(M); return; } }   // 멀리 남은 선수가 있으면 조금 더 달려가게(끝날 때 순간이동 줄임)
  // 안전장치: 공이 주인 없이(또는 퇴장 선수에게) 멈춰 있으면 가장 가까운 선수에게 공을 줌
  { const idle = !MV.paused && !MV.act && !MV.rs && !MV.goalRes && !MV.sp && !MV.pen && !MV.so && !MV.lead && !MV.momentOpen && !MV.cele && !MV.talk && !MV.pg && !MV.over && MV.min > 0;
    const hd = MV.holder, bad = hd && (MV.red[hd.s + hd.i] || !MV.pos[hd.s][hd.i]);
    if (idle && (!hd || bad)) { MV.stillT = (MV.stillT || 0) + realDt; } else MV.stillT = 0;
    if (MV.stillT > 1.2 || (bad && MV.stillT > 0.3)) { MV.stillT = 0; const pref = (hd && hd.s) || MV.poss || 'm'; let bs = null, bi = -1, bd = 1e9;
      for (const sd of [pref, pref === 'm' ? 'o' : 'm']) { MV.pos[sd].forEach((q, i) => { if (!q || i === 0 || MV.red[sd + i]) return; const dd = Math.hypot(q.x - MV.ball.x, q.y - MV.ball.y) + (sd === pref ? 0 : 6); if (dd < bd) { bd = dd; bi = i; bs = sd; } }); }
      if (bi >= 0) { MV.holder = { s: bs, i: bi }; MV.poss = bs; MV.dec = 0.5; MV.act = null; MV.cnt = MV.cnt || {}; MV.cnt.rescue = (MV.cnt.rescue || 0) + 1; retarget(M); } } }
  if (!hold && !MV.paused && !MV.over && MV.min > 0) { MV.sdT = (MV.sdT || 0) + realDt; if (MV.sdT >= 0.2) { MV.sdT = 0; try { stageDeferred(M); } catch (e) {} } }
  const b = MV.ball, act = MV.act;
  if (MV.pg && !MV.act && MV.holder && MV.holder.s !== MV.pg.s) {                                // 득점 연출 중에는 득점 팀이 공을 가져옴
    const s = MV.pg.s, arr = MV.pos[s]; let bi = -1, bd = 1e9; arr.forEach((q, i) => { if (!q || i === 0 || MV.red[s + i]) return; const dd = Math.hypot(q.x - b.x, q.y - b.y); if (dd < bd) { bd = dd; bi = i; } }); if (bi >= 0) passTo(s, bi, 52); }
  if (MV.act) {
    const A2 = MV.act; let tx, ty;
    if (A2.k === 'shot' && A2.out === 'save' && A2.dvY != null) { const gk = MV.pos[A2.s === 'm' ? 'o' : 'm'][0]; if (gk) gk.y += clampN(A2.dvY - gk.y, -9 * dt, 9 * dt); }   // 골키퍼가 공 쪽으로 몸을 날림
    if (A2.k === 'pass') { const q = MV.pos[A2.to.s][A2.to.i]; if (!q) { MV.act = null; return; } if (A2.px == null) { passAim(A2, q); MV.rt = 0; } tx = A2.px; ty = A2.py; }
    else if (A2.k === 'shot' && (A2.out === 'save' || A2.out === 'block')) { const tt = A2.out === 'save' ? { s: A2.s === 'm' ? 'o' : 'm', i: 0 } : A2.to, q = tt && MV.pos[tt.s][tt.i]; tx = q ? q.x : A2.tx; ty = q ? q.y : A2.ty; }
    else { tx = A2.tx; ty = A2.ty; }
    let dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy), step = A2.sp * dt;
    if (A2.d0 == null) { A2.d0 = Math.max(d, 1); A2.x0 = b.x; A2.y0 = b.y; A2.h = A2.h0 != null ? A2.h0 : A2.k === 'shot' ? 1.4 : A2.hi ? (A2.tag === '얼리 크로스' ? 3.0 : 3.8) : A2.tag === '땅볼 크로스' ? 0.05 : A2.d0 > 34 ? 2.4 : A2.d0 > 24 ? 0.45 : 0.05;
      if (A2.k === 'pass') { A2.dev = (rnd2() + rnd2() - 1) * clampN((62 - (A2.pas || 55)) / 14 + 0.7, 0.35, 3.4) * clampN(A2.d0 / 30, 0.3, 1.4) * (A2.weak ? PX_CFG.align.weakDev : 1); if (!MV.lead) { laneCheck(M, A2, tx, ty); if (MV.act !== A2) return; } } }
    if (A2.k === 'pass' && !A2.hi && !A2.cross) step *= 1.2 - 0.4 * clampN(1 - d / A2.d0, 0, 1);                       // 땅볼 패스: 처음엔 빠르고 굴러가며 감속(마찰)
    { const pr = clampN(1 - d / A2.d0, 0, 1); MV.bz = A2.h * Math.sin(Math.PI * pr) + (A2.eh || 0) * pr; } MV.ln = { x0: A2.x0, y0: A2.y0, x1: tx, y1: ty };
    if (d <= step + 0.9 && passWait(A2, tx, ty, dt)) { /* 받는 선수 기다림 */ }
    else if (d <= step + 0.9) { b.x = tx; b.y = ty; MV.act = null; if (A2.k === 'pass' && A2.from === A2.to.s && MV.runs && MV.runs[A2.to.s + A2.to.i]) cntAdd('runRecv');
      if (A2.k === 'pass' && !A2.lane && A2.to.i !== 0 && !MV.pg && !MV.pen && !MV.so && !MV.sp && !MV.lead && !MV.momentOpen && !MV.talk) {            // 퍼스트터치: 기술이 낮고 압박받으면 공을 흘림
        const rs = A2.to.s, ro = rs === 'm' ? 'o' : 'm', rq = MV.pos[rs][A2.to.i], rp = sideOf(rs)[A2.to.i]; let nj = -1, nd2 = 6; MV.pos[ro].forEach((q, j) => { if (j && q && !MV.red[ro + j] && rq) { const dd = Math.hypot(q.x - rq.x, q.y - rq.y); if (dd < nd2) { nd2 = dd; nj = j; } } });
        const Sc = PX_CFG.scan, blind = !scanned(rs, A2.to.i) && nj >= 0 && nd2 < Sc.backR; if (blind) cntAdd('blindRecv');
        if (nj >= 0 && rp && rnd2() < clampN((58 - PA(rp, 'TEC')) / 600, 0, 0.07) + (nd2 < 3.5 ? 0.015 : 0) + (blind ? clampN(Sc.loseBase - Sc.loseCOM * nA(rp, 'COM'), 0.05, 0.6) * Sc.loseScale : 0)) { MV.holder = { s: ro, i: nj }; MV.poss = ro; MV.tOver = MV.t; MV.tOverS = ro; MV.dec = 0.5; lbl('퍼스트터치 실수'); (MV.cnt || (MV.cnt = {})).touch = ((MV.cnt || {}).touch || 0) + 1; const t1 = MV.st && MV.st[rs]; if (t1) t1.pm++; retarget(M); return; } }
      if (A2.k === 'pass' && A2.thrC && A2.from === A2.to.s) { const c = MV.cnt || (MV.cnt = {}); c.thrOK = (c.thrOK || 0) + 1; }
      if (A2.k === 'pass' && A2.from === A2.to.s && A2.x0 != null) { const dd2 = A2.to.s === 'm' ? dM_(M) : -dM_(M), u0 = uOf(A2.x0, dd2), u1 = uOf(tx, dd2), os2 = A2.to.s === 'm' ? 'o' : 'm'; let nd2 = 1e9; MV.pos[os2].forEach((q, j) => { if (j && q && !MV.red[os2 + j]) nd2 = Math.min(nd2, Math.hypot(q.x - tx, q.y - ty)); }); if (u0 < 45 && u1 > 70 && nd2 > 4.5) cntRaw('lb1v1:' + (MV.pg ? 'pg-' + MV.pg.pat + (MV.pg.ng ? '-ch' : '-goal') : 'free-' + (A2.tag || (A2.hi ? 'hi' : 'gnd')))); }   // 측정: 자기 진영에서 한 번에 받은 노마크 찬스
      if (A2.k === 'pass' && A2.from === A2.to.s && A2.to.i !== 0) { const rq = MV.pos[A2.to.s][A2.to.i], rp2 = sideOf(A2.to.s)[A2.to.i], dd2 = A2.to.s === 'm' ? dM_(M) : -dM_(M); if (rq && rp2) { const T = PX_CFG.touch, op = scanned(A2.to.s, A2.to.i), len = T.base + T.TEC * (1 - nA(rp2, 'TEC')) / 2; MV.ft = { s: A2.to.s, i: A2.to.i, until: MV.t + T.dur, dx: op ? dd2 : 0, dy: op ? (32 - rq.y) * 0.02 : (rq.y < 32 ? -1 : 1), len: op ? len : 0.6 }; } }
      if (A2.k === 'pass') { MV.btg = null; if (A2.from === A2.to.s && A2.to.i !== 0 && !MV.pg && A2.x0 != null) { const ts = A2.to.s, os3 = ts === 'm' ? 'o' : 'm', dd3 = ts === 'm' ? dM_(M) : -dM_(M), rq3 = MV.pos[ts][A2.to.i], rp3 = sideOf(ts)[A2.to.i];   // 등지고 받기: 뒤에서 온 패스를 수비가 등 뒤에 붙은 채 받는 공격수·미드
        if (rq3 && rp3 && ['ST', 'AM', 'CM', 'W'].includes(rp3.sub) && uOf(A2.x0, dd3) < uOf(rq3.x, dd3) - 3 && !(rp3.sub === 'W' && (rq3.y < 14 || rq3.y > 50))) { let tight = 0; MV.pos[os3].forEach((q, j) => { if (j && q && !MV.red[os3 + j] && Math.hypot(q.x - rq3.x, q.y - rq3.y) < 7 && uOf(q.x, dd3) > uOf(rq3.x, dd3) - 0.5) tight = 1; }); if ((tight || (!scanned(ts, A2.to.i) && rnd2() < 0.3)) && !(scanned(ts, A2.to.i) && nA(rp3, 'AGI') + nA(rp3, 'DEC') > 1.4)) MV.btg = { s: ts, i: A2.to.i, t: MV.t }; } } }   // 주변을 미리 보고 민첩한 선수는 몸을 열고 받음
      if (A2.k === 'pass' && A2.aer) lbl(A2.aer); if (A2.k === 'pass' && A2.sb) MV.sbH = { s: A2.to.s, i: A2.to.i, until: MV.t + 1.2 };
      if (A2.k === 'pass') { MV.lastPassFrom = A2.from === A2.to.s ? A2.from : null; MV.rcvHi = (A2.hi || A2.cross || (A2.h || 0) > 2) ? MV.t : -9; if (MV.poss !== A2.to.s) { MV.tOver = MV.t; MV.tOverS = A2.to.s; } if (MV.holder === null && MV.poss !== A2.to.s) MV.fin = 0; MV.holder = A2.to; MV.poss = A2.to.s; MV.dec = A2.to.i === 0 ? 1.1 + rnd2() * 0.5 : (MV.pg && MV.pg.deliv && A2.to.i === MV.pg.si) ? 0.06 : 0.45 + rnd2() * 0.7; if (MV.lead) MV.dec = 99; retarget(M); }
      else if (A2.k === 'out') outDone(M, A2);
      else if (A2.k === 'shot') { const os = A2.s === 'm' ? 'o' : 'm';
        if (A2.out === 'goal') { if (MV.pg && MV.pg.so) { MV.pg = null; lbl('골!'); } else { MV.pen = null; goalFx(M); } }
        else if (A2.out === 'save') { const px = MV.pg;
          if (px && px.rb1 && !px.rb2 && px.pp && px.pp.special === 'rebound' && MV.pos[px.s][px.si]) { px.rb2 = px.deliv = 1; lbl('선방! 튕겨 나온 공!'); MV.act = { k: 'pass', to: { s: px.s, i: px.si }, sp: 52, pas: 70, from: px.s, h0: 1.2 }; }
          else if (!MV.pg && rnd2() < 0.2 && canStage()) { const ov = (A2.eh || 0) > 1.5; MV.gkAct = { s: os, k: ov ? 'tip' : 'parry', t: MV.t }; lbl(ov ? '손끝으로 크로스바 위로 넘겼다! 코너킥' : '몸을 날려 골대 옆으로 쳐냈다! 코너킥'); deflectOut(M, A2, ov); }
          else if (!MV.pg && (A2.eh || 0) > 1.9 && rnd2() < 0.55 && canStage()) { MV.gkAct = { s: os, k: 'tip', t: MV.t }; lbl('손끝으로 쳐냈다! 코너킥'); deflectOut(M, A2, true); }
          else if (spillOK(A2) && rnd2() < 0.4) { const hi = (A2.eh || 0) > 1.4; MV.gkAct = { s: os, k: hi ? 'punch' : 'parry', t: MV.t }; spill(M, A2, hi ? '펀칭으로 쳐냈다!' : '선방! 튕겨 나온 공', 0.55); }
          else { MV.gkAct = { s: os, k: 'catch', t: MV.t }; lbl((A2.eh || 0) > 1.6 ? '높은 공을 잡아냈다' : '두 손으로 잡았다'); MV.holder = { s: os, i: 0 }; MV.poss = os; MV.dec = 2.2 + rnd2() * 1.0; MV.gkHold = true; retarget(M); } }
        else if (A2.out === 'block' && MV.pg && MV.pg.rbk === 1 && MV.pos[MV.pg.s][MV.pg.si]) { const px = MV.pg; px.rbk = 2; px.deliv = 1; lbl('수비 맞고 흘러나온 공!'); MV.act = { k: 'pass', to: { s: px.s, i: px.si }, sp: 44, pas: 70, from: px.s, h0: 0.8 }; }   // 골 장면: 막힌 공이 박스 밖 득점자에게 → 중거리 마무리
        else if (A2.out === 'block') { if (!MV.pg && rnd2() < 0.3 && canStage()) { lbl('수비 맞고 굴절, 코너킥'); deflectOut(M, A2, rnd2() < 0.3); } else if (spillOK(A2) && rnd2() < 0.45) spill(M, A2, '맞고 굴절!', 0.5); else { lbl('막았다!'); MV.holder = A2.to; MV.poss = os; MV.dec = 0.4; retarget(M); } }
        else if (A2.out === 'post' && spillOK(A2) && rnd2() < 0.55) spill(M, A2, (A2.eh || 0) > 2.2 ? '크로스바 맞고 튕겼다!' : '골대 맞고 튕겼다!', 0.6);
        else if (A2.out === 'post') { lbl((A2.eh || 0) > 2.2 ? '크로스바!' : '골대!'); let bi = -1, bd = 1e9; MV.pos[os].forEach((q, i) => { if (i === 0 || !q || MV.red[os + i]) return; const dd = Math.hypot(q.x - b.x, q.y - b.y); if (dd < bd) { bd = dd; bi = i; } }); if (bi >= 0) passTo(os, bi, 40); }
        else { lbl((A2.eh || 0) > 2.6 ? '골대 위로 날아갔다' : '빗나감'); MV.rs = { t: 2.2, s: os, i: 0 }; MV.holder = null; MV.poss = os; } }            // 골킥 준비
    } else { b.x += dx / d * step; b.y += dy / d * step; }
  } else if (MV.rs) {
    MV.bz = 0; MV.ln = null;
    { const q0 = MV.pos[MV.rs.s][MV.rs.i]; if (q0) { const gx = q0.x - b.x, gy = q0.y - b.y, gd = Math.hypot(gx, gy); if (gd > 0.05) { const st = Math.min(gd, Math.max(9, gd / Math.max(0.6, MV.rs.t)) * dt); b.x += gx / gd * st; b.y += gy / gd * st; } } }   // 골킥 준비: 공이 골키퍼에게 굴러감
    MV.rs.t -= dt; if (MV.rs.t <= 0) { const q = MV.pos[MV.rs.s][MV.rs.i]; b.x = q.x; b.y = q.y; MV.holder = { s: MV.rs.s, i: MV.rs.i }; MV.poss = MV.rs.s; MV.dec = 1.0; MV.rs = null; retarget(M); }
  } else if (MV.holder && MV.pos[MV.holder.s][MV.holder.i]) {
    MV.bz = 0; MV.ln = null;
    if (MV.holder.i !== 0) { MV.gkHold = false; MV.gkHoldNext = false; } else if (MV.gkHoldNext) { MV.gkHold = true; MV.gkHoldNext = false; MV.dec = Math.max(MV.dec, 2.0); }
    if (MV.gkHold && MV.holder.i === 0 && !MV.paused) { const gq = MV.pos[MV.holder.s][0], dd0 = MV.holder.s === 'm' ? dM_(M) : -dM_(M), tx0 = dd0 > 0 ? 15 : 85; if (Math.abs(tx0 - gq.x) > 0.3) gq.x += Math.sign(tx0 - gq.x) * Math.min(Math.abs(tx0 - gq.x), 3.2 * dt); if (MV.tgt && MV.tgt[MV.holder.s]) MV.tgt[MV.holder.s][0] = { x: tx0, y: gq.y }; }   // 공을 손에 들고 박스 끝으로 걸어 나옴
    const hp = MV.pos[MV.holder.s][MV.holder.i], dd = MV.holder.s === 'm' ? dM_(M) : -dM_(M), k = Math.min(1, dt * 16);
    if (MV.dbL && (MV.dbL.s !== MV.holder.s || MV.dbL.i !== MV.holder.i || MV.t - MV.dbL.t > 8 || (MV.pg && !(MV.pg.pp && MV.pg.pp.dead)) || MV.momentOpen || MV.sp || MV.pen || MV.so || MV.lead || MV.goalRes || MV.rs || (MV.carry && MV.carry.s === MV.holder.s && MV.carry.i === MV.holder.i && MV.carry.until > MV.t))) MV.dbL = null;   /* 몰고 나가기로 재개하면 그때부터 공이 따라감 */ const rkW = !!MV.dbL;   // 데드볼(프리킥·코너킥·스로인 등): 차기 전까지 공은 제자리(키커만 공 쪽으로 다가감)
    if (rkW) { b.x = MV.dbL.x; b.y = MV.dbL.y; }
    const hv = Math.hypot(hp.vx || 0, hp.vy || 0), bt = btgOf(MV.holder.s, MV.holder.i), fx0 = hv > 2.5 ? (hp.vx || 0) / hv : bt ? -dd : dd, fy0 = hv > 2.5 ? (hp.vy || 0) / hv : 0;   // 공은 몸 방향 발 앞: 움직이면 진행 방향, 등지고 섰으면 우리 골문 쪽
    if (!rkW) { const gx = c01(hp.x + fx0 * 1.7, 1.5, 98.5) - b.x, gy = c01(hp.y + fy0 * 1.7, 1, 63) - b.y, gl = Math.hypot(gx, gy), mv = Math.min(gl * k, Math.max(0.6, 22 * dt)); if (gl > 1e-6) { b.x += gx / gl * mv; b.y += gy / gl * mv; } }   // 공이 선수에게 끌려가듯 붙지 않게 속도 상한(굴러서 발 앞으로)
    if (MV.aim) { const A = MV.aim; if (!MV.holder || MV.holder.s !== A.s || MV.holder.i !== A.i || MV.act || MV.sp || MV.pen || MV.so || MV.over) MV.aim = null; else if (MV.t >= A.at && (!MV.paused || MV.pg)) { MV.aim = null; try { A.fn(); } catch (e) {} } }   // B3 차기 전 몸 정렬 → 그 뒤 패스
    if ((!MV.paused || MV.pg) && !MV.over && !MV.momentOpen && !MV.aim && !MV.intro) { MV.dec -= dt * (1 + 0.4 * (TK((MV.holder && MV.holder.s) || MV.poss).tempo - 1)); /* 템포: 빠름이면 판단·패스가 빨라짐 */ if (MV.dec <= 0) decide(M); }
  }
  if ((MV.goalRes || MV.regWalk || MV.htWait) && !MV.act && !MV.sp && !MV.pen && !MV.so && !MV.pg) { if (MV.goalRes && !MV.momentOpen) { MV.holder = null; MV.rs = null; } const gx = 50 - b.x, gy = 32 - b.y, gd = Math.hypot(gx, gy); if (gd > 0.05) { const st = Math.min(gd, Math.max(20, gd * 1.6) * realDt); b.x += gx / gd * st; b.y += gy / gd * st; } }   // 킥오프 대기: 공이 가운데로 돌아감
  if (MV.goalRes && !MV.paused && !MV.act && !MV.momentOpen && (() => { const ki = Math.min(6, sideOf(MV.goalRes).length - 1), kq = MV.pos[MV.goalRes][ki], qk = MV.fast || MV.skipping || MV.hlFast; if (!qk && (MV.cele || MV.regroup > 0)) return false; MV.koW = (MV.koW || 0) + realDt;   // 세레머니 끝난 뒤부터 잼
      const home = qk || ['m', 'o'].every(pre => { const d = pre === 'm' ? dM_(M) : -dM_(M); return MV.pos[pre].every((c, i) => !c || MV.red[pre + i] || (d > 0 ? c.x : 100 - c.x) <= 50.6); });   // 모두 자기 진영으로 돌아온 뒤 킥오프
      const ok = Math.hypot(b.x - 50, b.y - 32) < 1 && kq && Math.hypot(kq.x - 50, kq.y - 32) < 2.2 && home; if (!ok && MV.koW > (qk ? 3 : 8)) { cntAdd('koFb'); return true; } if (ok && !qk) { if (MV.koOk == null) MV.koOk = MV.koW; return MV.koW - MV.koOk >= 1.4; } return ok; })()) {
    const s = MV.goalRes, st = sideOf(s); MV.goalRes = null; MV.koW = 0; MV.koOk = null; MV.cele = null; MV.regroup = 0; b.x = 50; b.y = 32; MV.holder = { s, i: Math.min(6, st.length - 1) }; MV.poss = s; MV.dec = 0.45; MV.kick = 0.7; MV.fin = 0; retarget(M); }
  const els = MV.els || (MV.els = { m: MV.mst.map((_, i) => document.getElementById('m' + i)), o: MV.ost.map((_, i) => document.getElementById('o' + i)) });
  for (const pre of ['m', 'o']) els[pre].forEach((el, i) => { const c = MV.pos[pre][i]; if (!el || !c) return; const sp = Math.hypot(c.vx, c.vy), bob = Math.abs(Math.sin(MV.t * 11 + i * 1.3)) * Math.min(0.6, sp / 25);
    const jmp = MV.cele && pre === MV.cele.s && i > 0 && sp < 4 ? Math.abs(Math.sin(MV.t * 9 + i * 0.7)) * (i === MV.cele.si ? 2.4 : 1.5) : 0;
    el.setAttribute('transform', `translate(${c.x.toFixed(2)} ${(c.y - bob - jmp).toFixed(2)})${MV.frz && MV.frz[pre + i] > MV.t ? ' rotate(86)' : ''}`); if (MV.red[pre + i]) el.style.opacity = 0.12; });
  try { refStep(M, realDt); } catch (e) {}
  try { pstatFrame(M); } catch (e) {}
  if (MV.intro) { try { introTick(M, realDt); } catch (e) {} }
  if (MV.pg && !MV.holder && !MV.act && !MV.sp && !MV.pen && !MV.so && !MV.lead && !MV.goalRes && !MV.cele) { MV.pgIdle = (MV.pgIdle || 0) + realDt;   // 안전장치: 골 연출 중 공 주인이 1초 넘게 없으면 득점 팀 가장 가까운 선수에게
    if (MV.pgIdle > 1) { MV.pgIdle = 0; const s2 = MV.pg.s; let bi = -1, bd = 1e9; (MV.pos[s2] || []).forEach((q, j) => { if (j && q && !MV.red[s2 + j]) { const dd = Math.hypot(q.x - MV.ball.x, q.y - MV.ball.y); if (dd < bd) { bd = dd; bi = j; } } }); if (bi > 0) { MV.holder = { s: s2, i: bi }; MV.poss = s2; MV.dec = 0.3; (MV.cnt || (MV.cnt = {})).pgRescue = ((MV.cnt || {}).pgRescue || 0) + 1; } } } else MV.pgIdle = 0;
  if (!hold && !MV.rp) { MV.rbT = (MV.rbT || 0) + dt; if (MV.rbT >= 0.1) { MV.rbT = 0; const rb = MV.rb || (MV.rb = []); MV.rbN = (MV.rbN || 0) + 1; rb.push({ b: [MV.ball.x, MV.ball.y, MV.act ? (MV.bz || 0) : 0], m: MV.pos.m.map(c => c ? [c.x, c.y] : null), o: MV.pos.o.map(c => c ? [c.x, c.y] : null) }); if (rb.length > 90) rb.shift(); } }
  const bz = MV.act ? (MV.bz || 0) : 0, be = document.getElementById('ball'); let cvx = 0, cvy = 0;
  if (MV.act && (MV.act.k === 'pass' || MV.act.k === 'shot') && MV.act.dev && MV.ln) { const A3 = MV.act, ex = MV.ln.x1 - A3.x0, ey = MV.ln.y1 - A3.y0, el2 = Math.hypot(ex, ey) || 1, pr = clampN(1 - Math.hypot(MV.ln.x1 - b.x, MV.ln.y1 - b.y) / A3.d0, 0, 1), o2 = A3.dev * Math.sin(Math.PI * pr); cvx = -ey / el2 * o2; cvy = ex / el2 * o2; }   // 부정확한 패스는 휘어서 날아감
  if (be) be.setAttribute('transform', `translate(${(b.x + cvx).toFixed(2)} ${(b.y + cvy - bz).toFixed(2)}) scale(${(1 + bz * 0.1).toFixed(2)})`);
  const sh = document.getElementById('bsh'); if (sh) sh.setAttribute('transform', `translate(${(b.x + cvx).toFixed(2)} ${(b.y + cvy + 0.9).toFixed(2)})`);
  const ln = document.getElementById('pline'); if (ln) { if (MV.act && MV.ln && !MV.act.cross) { ln.setAttribute('x1', MV.ln.x0.toFixed(1)); ln.setAttribute('y1', MV.ln.y0.toFixed(1)); ln.setAttribute('x2', MV.ln.x1.toFixed(1)); ln.setAttribute('y2', MV.ln.y1.toFixed(1)); ln.setAttribute('stroke-opacity', '0.4'); } else ln.setAttribute('stroke-opacity', '0'); }
  const lb = document.getElementById('blbl'); if (lb) { if (MV.lbl && MV.lbl.l > 0) { if (lb.textContent !== MV.lbl.t) lb.textContent = MV.lbl.t; lb.setAttribute('transform', `translate(${c01(b.x, 8, 92).toFixed(1)} ${c01(b.y - 4, 5, 60).toFixed(1)})`); lb.setAttribute('opacity', Math.min(1, MV.lbl.l * 2).toFixed(2)); MV.lbl.l -= realDt; } else lb.setAttribute('opacity', '0'); }
}
// ---- 장면 연출: 선택 장면이 열리면 상황에 맞게 공·선수를 세팅하고, 선택 결과대로 이어 간다 ----
// t: att(내가 공격 중) / def(상대가 공격, 내가 수비) / gk(내가 골키퍼)  ·  me: 내 위치 [u, y]('w'=측면)  ·  opp: 공을 가진 상대 위치  ·  cross: 크로스를 올리는 위치
const SCN = {
  box: { t: 'att', me: [88, 32] }, through: { t: 'att', me: [72, 32] }, crossIn: { t: 'att', me: [90, 30], cross: [79, 'w'] }, link: { t: 'att', me: [66, 32] }, counter: { t: 'att', me: [60, 32], few: 1 },
  wing: { t: 'att', me: [78, 'w'] }, cutinM: { t: 'att', me: [76, 'w'] }, counterW: { t: 'att', me: [66, 'w'], few: 1 }, far: { t: 'att', me: [90, 36], cross: [80, 'w'] },
  setp: { t: 'att', me: [80, 32] }, zone14: { t: 'att', me: [72, 32] }, second: { t: 'att', me: [82, 38] },
  pressA: { t: 'att', me: [52, 32] }, longC: { t: 'att', me: [74, 32] }, thruM: { t: 'att', me: [60, 32] }, overlap: { t: 'att', me: [66, 'w'] }, cornerH: { t: 'att', me: [93, 30], cross: [100, 'c'] },
  buildD: { t: 'att', me: [38, 32] }, buildFB: { t: 'att', me: [38, 'w'] }, buildCB: { t: 'att', me: [24, 30] },
  tackleM: { t: 'def', opp: [52, 32] }, interceptD: { t: 'def', opp: [46, 32] }, secondD: { t: 'def', opp: [46, 36] }, duelD: { t: 'def', opp: [36, 'w'] }, duelCB: { t: 'def', opp: [27, 32] },
  aerialM: { t: 'def', opp: [10, 30], cross: [24, 'w'], oppSt: 1 },
  shotG: { t: 'gk', me: [4, 32], opp: [17, 32] }, oneone: { t: 'gk', me: [6, 32], opp: [12, 32] }, crossG: { t: 'gk', me: [4, 32], opp: [9, 30], cross: [20, 'w'], oppSt: 1 }, penG: { t: 'gk', me: [4, 32], opp: [11, 32] },
  distG: { t: 'att', me: [4, 32] },
  pressS: { t: 'att', me: [62, 32], few: 1 }, pressW: { t: 'att', me: [66, 'w'], few: 1 }, winBall: { t: 'att', me: [46, 32] },
  cutbackD: { t: 'def', opp: [16, 'w'] }, blockCB: { t: 'def', opp: [30, 32] },
};
function stageMoment(M, mo, soft) {
  const mi = MV.mst.findIndex(p => p.me); if (mi < 0) return; const me = MV.pos.m[mi]; if (!me) return;
  const sc = SCN[mo.kind] || SCN.box, d = dM_(M), ab = (u) => d > 0 ? u : 100 - u, curU = d > 0 ? me.x : 100 - me.x, side = rnd2() < 0.75 ? (me.y < 32 ? 12 : 52) : (me.y < 32 ? 52 : 12);   // 지금 서 있는 쪽 측면을 우선
  const KEEP = new Set(['buildD', 'buildFB', 'buildCB', 'distG', 'setp', 'cornerH']), mu0 = (sc.t === 'att' && !sc.cross && !KEEP.has(mo.kind)) ? Math.min(92, Math.max(sc.me[0], curU - 1)) : (sc.me ? sc.me[0] : 50);   // 탈취 후 뒤로 물러나지 않게: 이미 올라가 있으면 그 자리에서 시작
  const Y = (v) => v === 'w' ? side : v === 'c' ? (side < 32 ? 1.5 : 62.5) : v, C = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const put = (c, u, y) => { if (!c) return; c.x = C(ab(u), 2, 98); c.y = C(y, 2, 62); c.vx = c.vy = 0; };
  const mates = MV.mst.map((p, i) => ({ p, i })).filter(o => o.i !== mi && o.i !== 0 && !MV.red['m' + o.i]);
  const opps = MV.ost.map((p, i) => ({ p, i })).filter(o => o.i !== 0 && !MV.red['o' + o.i]);
  const takeNear = (list, x, y, used) => { let b = null, bd = 1e9; list.forEach(o => { if (used.has(o.i)) return; const c = MV.pos[list === mates ? 'm' : 'o'][o.i]; if (!c) return; const dd = Math.hypot(c.x - x, c.y - y); if (dd < bd) { bd = dd; b = o; } }); if (b) used.add(b.i); return b; };
  const um = new Set(), uo = new Set(); MV.act = null; MV.rs = null; MV.holder = null; MV.run = {}; MV.settle = sc.cross ? 1.0 : 0.05; MV.stage = sc.t;
  const setBall = (c) => { MV.ball.x = c.x; MV.ball.y = c.y; };
  if (sc.t === 'att') {
    put(me, mu0, Y(sc.me[1])); const mu = mu0, my = me.y, up = my < 32 ? 1 : -1;
    const o1 = takeNear(opps, me.x, me.y, uo); if (o1) put(MV.pos.o[o1.i], mu + 4, my + up * 5);
    if (!sc.few) { const o2 = takeNear(opps, me.x, me.y, uo); if (o2) put(MV.pos.o[o2.i], mu + 8, my - up * 6); }
    const m1 = takeNear(mates, me.x, me.y, um); if (m1) put(MV.pos.m[m1.i], mu + 2, 64 - my);
    const m2 = takeNear(mates, me.x, me.y, um); if (m2) put(MV.pos.m[m2.i], mu - 7, my + up * 12);
    if (sc.cross) { const cm = takeNear(mates, ab(sc.cross[0]), Y(sc.cross[1]), um); if (cm) { const cc = MV.pos.m[cm.i]; put(cc, sc.cross[0], Y(sc.cross[1])); setBall(cc); MV.holder = null; MV.act = { k: 'pass', to: { s: 'm', i: mi }, sp: 40, hi: true }; MV.poss = 'm'; } else { setBall(me); MV.holder = { s: 'm', i: mi }; } }
    else { setBall(me); MV.holder = { s: 'm', i: mi }; }
    MV.poss = 'm';
  } else {
    let oi = null;
    if (sc.t === 'gk') put(me, sc.me[0], Y(sc.me[1])); 
    const want = sc.opp; const pickAtk = () => { const pool = opps.filter(o => ['ST', 'W', 'AM'].includes(o.p.sub)); const src = pool.length ? pool : opps; return takeNear(src, ab(want[0]), Y(want[1]), uo); };
    const o1 = pickAtk(); if (!o1) return; oi = o1.i; const oc = MV.pos.o[oi];
    if (sc.cross) {                                                                    // 측면에서 올라오는 크로스 → 박스 안 상대 공격수
      put(oc, sc.cross[0], Y(sc.cross[1])); const st = takeNear(opps.filter(o => o.i !== oi), ab(want[0]), Y(want[1]), uo); setBall(oc);
      if (st) { put(MV.pos.o[st.i], want[0], Y(want[1])); MV.holder = null; MV.act = { k: 'pass', to: { s: 'o', i: st.i }, sp: 40, hi: true }; oi = st.i; } else { MV.holder = { s: 'o', i: oi }; }
      if (sc.t === 'def') put(me, want[0] - 4, Y(want[1]) + (Y(want[1]) < 32 ? 3 : -3));
    } else { put(oc, want[0], Y(want[1])); setBall(oc); MV.holder = { s: 'o', i: oi }; if (sc.t === 'def') put(me, want[0] - 5, oc.y + (oc.y < 32 ? 2.5 : -2.5)); }
    MV.poss = 'o'; MV.stageOpp = oi;
    const m1 = takeNear(mates, me.x, me.y, um); if (m1) put(MV.pos.m[m1.i], (sc.t === 'gk' ? 8 : want[0] - 7), 64 - me.y);
    const o2 = takeNear(opps, me.x, me.y, uo); if (o2) put(MV.pos.o[o2.i], want[0] + 8, 64 - Y(want[1]));
  }
  if (soft) return;
  MV.dec = 99; retarget(M); fxShow(`<div class="gs">⚡ 내 차례!</div>`, 'save', 900, false);
}
// ---- 장면 연결: 지금 흐름(공 소유)에 맞는 장면을 고르고, 선수들이 달려가며 자연스럽게 장면에 진입한다 ----
const FLOWK = new Set(['counter', 'counterW', 'winBall', 'pressS', 'pressW', 'pressA', 'thruM']);
function chooseKind(M) {
  const kinds = Core.posKinds(Core.me().sub), prevK = (M.moments[M.mi - 1] || {}).kind, poss = MV.poss;
  const w = kinds.map(k => { const t = (SCN[k] || {}).t || 'att'; let x;
    if (poss === 'm') x = t === 'att' ? 2.6 : 0.6; else x = t === 'att' ? (FLOWK.has(k) ? 1.8 : 0.55) : 2.6;
    if (k === 'setp' || k === 'cornerH') x *= 0.7; if (k === prevK) x *= 0.25; return x; });
  let r = rnd2() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < kinds.length; i++) { r -= w[i]; if (r <= 0) return kinds[i]; } return kinds[0];
}
function leadText(kind, prev) {
  const t = (SCN[kind] || {}).t || 'att';
  if (t === 'att') return prev === 'o' ? (FLOWK.has(kind) ? '압박·인터셉트로 공 탈취!' : '공을 되찾았습니다!') + ' 역습 기회' : kind === 'setp' ? '프리킥 기회를 얻었습니다' : kind === 'cornerH' ? '코너킥 — 공격에 가담합니다' : '공격을 전개합니다 · 기회가 열립니다';
  if (t === 'gk') return prev === 'm' ? '공을 빼앗겼습니다! 위기입니다' : '상대 공격이 골문을 위협합니다';
  return prev === 'm' ? '공을 빼앗겼습니다! 상대 역습' : '상대의 공격이 이어집니다';
}
function beginLead(M, mo) {
  const mi = MV.mst.findIndex(p => p.me);
  if (mi < 0 || !MV.pos.m[mi]) { MV.momentOpen = mo; stageMoment(M, mo); return; }
  const prev = MV.poss; mo.kind = chooseKind(M);
  const cp = (a) => a.map(c => c && { x: c.x, y: c.y }), old = { m: cp(MV.pos.m), o: cp(MV.pos.o), ball: { x: MV.ball.x, y: MV.ball.y } };
  stageMoment(M, mo, true);                                                              // 도착 상태를 한 번 계산해 두고
  const fin = { m: cp(MV.pos.m), o: cp(MV.pos.o), ball: { x: MV.ball.x, y: MV.ball.y }, holder: MV.holder, act: MV.act, poss: MV.poss, stage: MV.stage, stageOpp: MV.stageOpp, settle: MV.settle, rs: MV.rs, run: MV.run };
  const force = {};                                                                      // 원래 자리로 되돌린 뒤, 바뀐 선수만 목표로 달려가게 한다
  for (const pre of ['m', 'o']) MV.pos[pre].forEach((c, i) => { const o = old[pre][i], f = fin[pre][i]; if (!c || !o || !f) return; c.x = o.x; c.y = o.y; if (Math.hypot(f.x - o.x, f.y - o.y) > 0.8) force[pre + i] = { x: f.x, y: f.y }; });
  MV.ball.x = old.ball.x; MV.ball.y = old.ball.y;
  let h = fin.holder; if (!h) { const sd = fin.poss; let bi = -1, bd = 1e9; fin[sd].forEach((f, i) => { if (!f) return; const dd = Math.hypot(f.x - fin.ball.x, f.y - fin.ball.y); if (dd < bd) { bd = dd; bi = i; } }); h = bi >= 0 ? { s: sd, i: bi } : null; }
  MV.act = null; MV.rs = null; MV.holder = h; MV.poss = fin.poss; MV.stage = fin.stage; MV.force = force; MV.lead = { mo, fin, force, t: 0, max: 2.8 }; MV.dec = 99;
  { const hq = h && MV.pos[h.s][h.i]; if (hq && Math.hypot(hq.x - MV.ball.x, hq.y - MV.ball.y) > 3) { MV.holder = null; const fq = force[h.s + h.i] || hq; MV.act = { k: 'pass', to: { s: h.s, i: h.i }, sp: 44, pas: 99, from: h.s, h0: 0.3, px: fq.x, py: fq.y }; } }   // 공 가질 선수가 멀면 공이 그 선수에게 굴러감(순간이동 없음)
  const txt = leadText(mo.kind, prev); lbl(prev !== fin.poss ? (fin.poss === 'm' ? '공 탈취!' : '빼앗김!') : '전개'); fxShow(`<div class="gs">${txt}</div>`, 'save', 1500, false); PX.ui.move();
}
function endLead(M) {
  const L = MV.lead; if (!L) return; MV.lead = null; MV.force = null;
  for (const k in L.force) { const c = MV.pos[k[0]][+k.slice(1)], f = L.fin[k[0]][+k.slice(1)]; if (c && f) { c.x = f.x; c.y = f.y; c.vx = c.vy = 0; } }   // 도착 못 한 선수만 남은 거리를 맞춘다
  Object.assign(MV, { holder: L.fin.holder, act: L.fin.act, poss: L.fin.poss, stage: L.fin.stage, stageOpp: L.fin.stageOpp, settle: L.fin.settle, rs: L.fin.rs, run: L.fin.run });
  { const fb = L.fin.ball, bd = Math.hypot(MV.ball.x - fb.x, MV.ball.y - fb.y);
    if (bd > 1.5 && MV.holder) { MV.act = { k: 'pass', to: { s: MV.holder.s, i: MV.holder.i }, sp: 60, pas: 99, from: MV.holder.s, h0: 0.2 }; MV.holder = null; } else if (!(MV.act && bd > 1.5)) { MV.ball.x = fb.x; MV.ball.y = fb.y; } }   // 패스가 날아가는 중이면 공을 옮기지 않고 지금 자리에서 이어 감
  MV.paused = true; MV.momentOpen = L.mo; MV.dec = 99;
  retarget(M); fxShow(`<div class="gs">⚡ 내 차례!</div>`, 'save', 900, false); bringMeTop(); PX.ui.render();
}
function nearestOf(s, x, y, skipGK) { const arr = MV.pos[s]; let bi = -1, bd = 1e9; arr.forEach((c, i) => { if (!c || (skipGK && i === 0) || MV.red[s + i]) return; const dd = Math.hypot(c.x - x, c.y - y); if (dd < bd) { bd = dd; bi = i; } }); return bi; }
function playOutcome(M, mo, r) {                                                      // 내 선택 결과대로 장면을 이어 간다
  const mi = MV.mst.findIndex(p => p.me); const me = mi >= 0 && MV.pos.m[mi]; if (!me) return;
  const info = Core.optInfo(r.choice), sc = SCN[mo.kind] || SCN.box, d = dM_(M), ru = (a) => a[Math.floor(rnd2() * a.length)];
  MV.act = null; MV.rs = null; MV.settle = 0;
  const give = (s, i) => { const c = MV.pos[s][i]; MV.holder = { s, i }; MV.poss = s; if (Math.hypot(c.x - MV.ball.x, c.y - MV.ball.y) < 2.5) { MV.ball.x = c.x; MV.ball.y = c.y; } };   // 멀면 frame에서 공이 굴러감
  if (r.goal || r.assist) { give('m', mi); MV.dec = 0.35; return; }                    // 득점 연출(pg)이 이어받아 마무리
  if (sc.t !== 'att') {                                                                // 수비·골키퍼 장면
    const oi = MV.stageOpp != null ? MV.stageOpp : nearestOf('o', me.x, me.y, true);
    if (r.conc) { if (oi != null && oi >= 0) give('o', oi); MV.dec = 0.35; return; }  // 실점 → 상대 골 연출
    if (r.ok) { if (info.gk && oi >= 0) { give('o', oi); shoot(M, 'save'); } else { give('m', mi); MV.dec = 0.5; } return; }
    if (oi >= 0) { give('o', oi); shoot(M, info.gk ? ru(['wide', 'wide', 'post']) : ru(['wide', 'wide', 'save', 'save', 'block']), null, info.gk); }   // 골키퍼 선택 실패("손이 닿지 않습니다")에 키퍼 선방 장면이 나오지 않게
    return;
  }
  if (info.t === 'shoot') { const tx = r.text || '', o2 = /키퍼/.test(tx) ? 'save' : /막힙|수비수|벽에|차단/.test(tx) ? 'block' : /빗나|벗어|위로|넘어|뜹니다/.test(tx) ? 'wide' : ru(['save', 'block', 'wide']);   // 결과 문구와 같은 장면(문구가 '빗나감'인데 선방이 나오던 문제)
    give('m', mi); shoot(M, o2, null, true); return; }
  if (r.ok) {
    if (info.t === 'drib') { give('m', mi); MV.dec = 0.4; return; }
    let bi = -1, bu = -1; MV.pos.m.forEach((c, i) => { if (!c || i === mi || i === 0 || MV.red['m' + i]) return; const u = d > 0 ? c.x : 100 - c.x; if (u > bu) { bu = u; bi = i; } });
    give('m', mi); if (bi >= 0 && mo.kind !== 'distG') { passTo('m', bi, 55); } else { MV.dec = 0.4; } return;
  }
  const lo = nearestOf('o', me.x, me.y, true); if (lo >= 0) { give('o', lo); MV.dec = 0.5; lbl('빼앗김'); }   // 실패 → 공 빼앗김
}
function bringMeTop() { const e = document.querySelector('#pitch .dot.me'); if (e && e.parentNode) { e.parentNode.appendChild(e); const b = document.getElementById('ball'); if (b) e.parentNode.appendChild(b); } }
function fxShow(html, cls, ms, pause) {
  if (!PX.ui.banner(html, cls, ms)) return;                                               // 화면이 있으면 배너 표시(node에선 표시 없이 true)
  if (pause) { MV.paused = true; MV.fxUntil = nowR() + ms; }
  if (pause) { laterClear(MV.fxP); MV.fxP = later(() => { if (MV && !MV.intro && !MV.regWalk && !MV.momentOpen && !MV.pg && !MV.lead && !MV.talk && !MV.mgrPanel && !MV.pen && !MV.so) MV.paused = false; }, ms); }   // 일시정지 해제는 배너가 덮어써져도 반드시 실행
}
// ===== 데드볼(코너킥·프리킥·간접프리킥·스로인) + 파울 장면 =====
function canStage() { return !!MV && !(MV.sp || MV.pg || MV.momentOpen || MV.lead || MV.goalRes || MV.talk || MV.cele || MV.over || MV.skipping || MV.fast || MV.hlFast || MV.pen || MV.so); }
const DB_NM = { cn: '코너킥', fk: '프리킥', ifk: '간접 프리킥', th: '스로인' };
function takerFor(s, type, sx, sy, direct) {
  const st = sideOf(s); let tk = -1, bs = -1e9;
  st.forEach((p, i) => { const q = MV.pos[s][i]; if (i === 0 || MV.red[s + i] || !q || (MV.frz && MV.frz[s + i] > MV.t)) return; const dd = Math.hypot(q.x - sx, q.y - sy);
    let sc; if (type === 'th') sc = -dd + (p.sub === 'FB' || p.sub === 'W' ? 4 : 0); else if (direct) sc = PA(p, 'FIN') * 0.5 + PA(p, 'KIC') * 0.3 + PA(p, 'TEC') * 0.2 - dd * 0.35; else sc = PA(p, 'CRS') * 0.6 + PA(p, 'PAS') * 0.4 - dd * 0.45;
    if (sc > bs) { bs = sc; tk = i; } });
  return tk;
}
// 세트피스 연출: 공이 있던 자리에서(순간이동 없이) 재개 → 수비 벽·박스 안 배치 → 킥
function deadBall(M, o) {
  const s = o.s, d = s === 'm' ? dM_(M) : -dM_(M), gx = d > 0 ? 99 : 1, type = o.type, sx = o.sx, sy = o.sy, u = uOf(sx, d), gd = Math.hypot(100 - u, sy - 32), direct = type === 'fk' && gd < 34;
  let tk = o.tk; if (tk == null || tk <= 0 || MV.red[s + tk] || !MV.pos[s][tk]) tk = takerFor(s, type, sx, sy, direct && rnd2() < 0.8);
  if (tk < 0) { lbl(DB_NM[type]); return; }
  const wall = (type === 'fk' && gd < 34) ? (gd < 22 ? 5 : gd < 28 ? 4 : 3) : 0;   // 골문 앞 프리킥: 수비벽
  MV.act = null; MV.rs = null; MV.holder = null; MV.dec = 99; MV.paused = true; MV.poss = s;   // 공은 frame에서 지점까지 굴러감(순간이동 없음)
  MV.sp = { s, tk, sx, sy, type: type === 'ifk' ? 'fk' : type, kind: type, gx, d, t: 0, wall, pgd: !!o.pgd, dur: type === 'th' ? 1.5 : wall ? 4.2 : 2.5, foot: footOf(sideOf(s)[tk]) };
  MV.nsp = (MV.nsp || 0) + 1; (MV.cnt || (MV.cnt = {}))[type] = ((MV.cnt || {})[type] || 0) + 1; if (type === 'fk' || type === 'ifk') PX.ui.sfx('whistleFoul'); lbl(DB_NM[type]); retarget(M);
}
function applySp(M) {
  const P = MV.sp, os = P.s === 'm' ? 'o' : 'm', u0 = uOf(P.sx, P.d), box = P.kind === 'cn' || (P.kind !== 'th' && u0 > 58); let k = 0;
  const near = sideOf(P.s).map((p, i) => ({ i, dd: MV.pos[P.s][i] ? Math.hypot(MV.pos[P.s][i].x - P.sx, MV.pos[P.s][i].y - P.sy) : 1e9 })).filter(o => o.i > 0 && o.i !== P.tk && !MV.red[P.s + o.i]).sort((a, b) => a.dd - b.dd);
  sideOf(P.s).forEach((p, i) => { const tg = MV.tgt[P.s][i]; if (!tg || MV.red[P.s + i] || i === 0) return;
    if (i === P.tk) { MV.tgt[P.s][i] = P.kind === 'th' ? { x: P.sx, y: P.sy < 32 ? -0.4 : 64.4, sprint: true } : P.wh ? { x: P.sx, y: P.sy, sprint: true } : { x: c01(P.sx - P.d * 2.4, 0.5, 99.5), y: c01(P.sy + (P.foot === 'L' ? -1 : 1) * 0.9, 0.5, 63.5), sprint: true }; return; }
    if (P.kind === 'th') { const r = near.findIndex(o => o.i === i), inw = P.sy < 32 ? 1 : -1, off = [[6, 3.5], [-4, 6], [1.5, 11]][r]; if (off) MV.tgt[P.s][i] = { x: c01(P.sx + P.d * off[0], 2.5, 97.5), y: c01(P.sy + inw * off[1], 3, 61), sprint: true }; return; }   // 앞쪽 라인 따라·뒤쪽·안쪽으로 받으러 옴
    if (box && (p.sub !== 'CB' || i % 2)) { MV.tgt[P.s][i] = { x: P.gx - P.d * (5 + (k % 3) * 3.5), y: 22 + (k % 4) * 6.5, sprint: true }; k++; } });
  if (P.kind === 'th') { const os2 = P.s === 'm' ? 'o' : 'm', rc = near.slice(0, 3); const used = new Set();   // 상대: 받으러 온 선수를 골문 쪽에서 마크
    rc.forEach(o => { const t = MV.tgt[P.s][o.i]; if (!t) return; let bj = -1, bd = 1e9; sideOf(os2).forEach((p, j) => { const q = MV.pos[os2][j]; if (!j || !q || MV.red[os2 + j] || used.has(j)) return; const dd = Math.hypot(q.x - t.x, q.y - t.y); if (dd < bd) { bd = dd; bj = j; } }); if (bj >= 0 && bd < 22) { used.add(bj); MV.tgt[os2][bj] = { x: c01(t.x - P.d * 1.8, 2.5, 97.5), y: c01(t.y + (32 - t.y) * 0.08, 3, 61), sprint: true }; } });
    return; }
  let wl = [];
  if (P.wall) { const dx = P.gx - P.sx, dy = 32 - P.sy, L = Math.hypot(dx, dy) || 1, wx = P.sx + dx / L * 9.3, wy = P.sy + dy / L * 9.3, nx = -dy / L, ny = dx / L;
    wl = sideOf(os).map((p, i) => ({ i, dd: MV.pos[os][i] ? Math.hypot(MV.pos[os][i].x - wx, MV.pos[os][i].y - wy) : 1e9 })).filter(o => o.i > 0 && !MV.red[os + o.i]).sort((a, b) => a.dd - b.dd).slice(0, P.wall);
    wl.forEach((o, r) => { const t = (r - (wl.length - 1) / 2) * 0.85; /* 어깨를 붙여 선 벽 */ MV.tgt[os][o.i] = { x: c01(wx + nx * t, 2.5, 97.5), y: c01(wy + ny * t, 3, 61), sprint: true }; }); }
  if (box) { let j = 0; sideOf(os).forEach((p, i) => { const tg = MV.tgt[os][i]; if (!tg || MV.red[os + i] || i === 0 || wl.some(o => o.i === i)) return; MV.tgt[os][i] = { x: P.gx - P.d * (3.5 + (j % 3) * 3), y: 20 + (j % 5) * 6, sprint: true }; j++; }); }
}
function spTkNear() { const P = MV.sp; if (!P || !(P.tk > 0)) return true; const q = MV.pos[P.s][P.tk]; return !q || MV.red[P.s + P.tk] || Math.hypot(q.x - P.sx, q.y - P.sy) < (P.kind === 'th' ? 3 : 3.2); }   // 세트피스 키커가 공 가까이 왔는지
function endSp(M) { const P = MV.sp; MV.sp = null; if (!P) return; const b = MV.ball; b.x = P.sx; b.y = P.sy; MV.holder = { s: P.s, i: P.tk }; MV.dbL = { s: P.s, i: P.tk, x: P.sx, y: P.sy, t: MV.t, k: P.kind }; MV.poss = P.s; MV.dec = 0.4; MV.kick = 0.6; MV.rk = { kind: P.kind, s: P.s, tk: P.tk }; if (!MV.momentOpen && !MV.lead && !MV.pg && !MV.regWalk) MV.paused = false; retarget(M); }
// 공이 라인 밖으로 나가는 연출(볼 이동 → 스로인/코너킥 재개). 공 위치에서 이어지므로 순간이동이 없다.
function deflectOut(M, A2, over) {                                                         // 선방·굴절로 골라인 밖: 골대 옆(또는 위)으로 튕겨 나감 → 코너킥
  const s = A2.s, d = s === 'm' ? dM_(M) : -dM_(M), b = MV.ball, sg = (A2.ty != null ? A2.ty : b.y) >= 32 ? 1 : -1;
  const tx = d > 0 ? 100.6 : -0.6, ty = c01(32 + sg * (over ? 1.5 + rnd2() * 3 : 4.6 + rnd2() * 6), 1, 63);
  MV.act = { k: 'out', tx, ty, sp: over ? 26 : 30, s, kind: 'cn', defl: 1, h0: over ? 3.2 : 0.9, hi: !!over }; MV.holder = null; MV.rs = null; MV.dec = 99; MV.gkHold = false; }
function sendOut(M, s, kind) {
  const d = s === 'm' ? dM_(M) : -dM_(M), b = MV.ball; let tx, ty;
  if (kind === 'cn') { const sg = b.y < 32 ? -1 : 1; tx = d > 0 ? 101.4 : -1.4; ty = 32 + sg * (6 + rnd2() * 12); MV.act = { k: 'out', tx, ty, sp: 44, s, kind, defl: 1, h0: 1.4 }; lbl(pick3(['수비가 걷어낸 공이 골라인 밖으로', '수비 맞고 골라인을 넘어갔다'])); }   // 코너 깃발로 곧장 날아가지 않게: 골라인을 넘어간 뒤 깃발에서 재개
  else { tx = c01(b.x + (rnd2() - 0.5) * 8, 2, 98); ty = b.y < 32 ? -1.8 : 65.8; MV.act = { k: 'out', tx, ty, sp: 40, s, kind }; lbl('터치라인 밖으로'); }   // 스로인: 터치라인 밖(관중석 쪽)까지 나감
  MV.holder = null; MV.rs = null; MV.dec = 99;
}
function outDone(M, A2) {
  const s = A2.s; MV.act = null;
  if (!canStage() && A2.cnEv) cnUndo(A2.cnEv);
  if (canStage()) { const dfx = A2.defl ? (A2.tx > 50 ? 98.5 : 1.5) : c01(A2.tx, 1.5, 98.5), dfy = A2.defl ? (A2.ty < 32 ? 1.5 : 62.5) : A2.kind === 'th' ? (A2.ty < 32 ? 0.6 : 63.4) : A2.ty; deadBall(M, { type: A2.kind, s, sx: dfx, sy: dfy }); return; }   // 굴절 코너킥은 코너 깃발에서
  const arr = MV.pos[s]; let bi = -1, bd = 1e9; arr.forEach((q, i) => { if (!q || i === 0 || MV.red[s + i]) return; const dd = Math.hypot(q.x - MV.ball.x, q.y - MV.ball.y); if (dd < bd) { bd = dd; bi = i; } });
  if (bi >= 0) { if (Math.hypot(arr[bi].x - MV.ball.x, arr[bi].y - MV.ball.y) > 3) { MV.act = { k: 'pass', to: { s, i: bi }, sp: 40, pas: 90, from: null, h0: 0.6 }; MV.poss = s; } else { MV.holder = { s, i: bi }; MV.poss = s; MV.dec = 0.5; } }   // 멀면 던져/굴려 줌
}
// 파울: 호루라기 → (경고/퇴장 카드) → 반칙 위치에서 프리킥. 박스 안 파울은 PK 이벤트로만 처리하므로 박스 앞으로 조정.
function foulScene(M, o) {
  if (!canStage()) { lbl('파울'); return; }
  const s = o.s, d = s === 'm' ? dM_(M) : -dM_(M), b = o.at || MV.ball; let u = uOf(b.x, d), sy = clampN(b.y, 3, 61), sx = b.x;   // at: 실제 파울이 난 곳
  if (u > 83 && Math.abs(sy - 32) < 22) { u = 80; sx = d > 0 ? u : 100 - u; }
  const type = (u >= 74 && Math.abs(sy - 32) < 20 && rnd2() < 0.2) ? 'ifk' : 'fk';
  if (!o.card && o.p) fxShow(`<div class="gb">📣</div><div class="gs">파울 · ${esc(o.p.name)}</div>`, 'save', 900, false);
  deadBall(M, { type, s, sx: clampN(sx, 2, 98), sy });
}
// 엔진 파울·카드의 실제 위치: 파울당한 팀이 공을 가졌으면 공 가진 선수 자리, 아니면 파울한 선수가 상대와 붙어 있는 자리. 없으면 null(미룸)
function foulSpot(M, x, loose, strict) { const r = foulSpot0(M, x, loose, strict); if (!r) return null; const s = x.ms ? 'o' : 'm', d = s === 'm' ? dM_(M) : -dM_(M); if (uOf(r.at.x, d) > 83 && Math.abs(r.at.y - 32) < 22) return null; return r; }   // 박스 안이면 미룸(엉뚱하게 박스 밖으로 옮기지 않게)
function foulSpot0(M, x, loose, strict) { const s = x.ms ? 'o' : 'm', fs = x.ms ? 'm' : 'o', fi = sideOf(fs).indexOf(x.p), h = MV.holder;
  const near = (pre, q, R) => { let bi = -1, bd = R; (MV.pos[pre] || []).forEach((p2, j) => { if (j && p2 && !MV.red[pre + j]) { const dd = Math.hypot(p2.x - q.x, p2.y - q.y); if (dd < bd) { bd = dd; bi = j; } } }); return bi; };
  if (h && h.s === s && !MV.act) { const q = MV.pos[s][h.i]; if (q) { const vi = fi > 0 && MV.pos[fs][fi] && Math.hypot(MV.pos[fs][fi].x - q.x, MV.pos[fs][fi].y - q.y) < 7 ? fi : strict ? -1 : near(fs, q, loose ? 11 : 7); if (vi > 0) return { at: { x: q.x, y: q.y }, vi, vs: fs }; } }   // strict(카드): 기록된 그 선수가 붙어 있을 때만
  const fq = fi > 0 && MV.pos[fs][fi]; if (fq) { const j = near(s, fq, 5); if (j > 0) { const q = MV.pos[s][j], at = { x: (fq.x + q.x) / 2, y: (fq.y + q.y) / 2 }; if (Math.hypot(at.x - MV.ball.x, at.y - MV.ball.y) <= 5) return { at, vi: fi, vs: fs }; } }   // 공 근처에서 붙어 있을 때만(공이 순간이동하지 않게)
  return null; }
function engineFoul(M, x, card, loose) { if (!canStage()) return false; const sp = foulSpot(M, x, loose, !!card && !loose); if (!sp) return false; { const hh = MV.holder, c = MV.cnt || (MV.cnt = {}), k = hh && hh.s === (x.ms ? 'o' : 'm') ? 'flHolder' : 'flFouler'; c[k] = (c[k] || 0) + 1; c.flJump = (c.flJump || 0) + Math.hypot(MV.ball.x - sp.at.x, MV.ball.y - sp.at.y); }
  if (sp.vi > 0) MV.slideReq = { s: sp.vs, i: sp.vi, t: MV.t }; MV.act = null; MV.holder = null;
  const vp = sp.vi > 0 ? sideOf(sp.vs)[sp.vi] : x.p;   // 화면에서 실제로 태클한 선수(중계 문구도 이 선수로)
  foulScene(M, { s: x.ms ? 'o' : 'm', p: vp, card, at: sp.at }); if (!MV.sp) cntAdd('flNoSp'); return { p: vp }; }
// 엔진이 교체 선수(벤치)를 득점자로 정했는데 화면 선발에 없으면: 골 몇 분 전에 같은 포지션 계열 선수와 화면 교체(기록·점수는 엔진 그대로)
function benchSub(M) { if (!MV || !MV.pos || !MV.pos.m.length) return;
  const need = M.evMine.concat(M.evOpp).map(e => ({ e, p: e.sc, ms: M.evMine.includes(e), min: e.min })).concat((M.evx || []).filter(x => (x.t === 'yc' || x.t === 'rc') && !x.shown).map(x => ({ e: x, p: x.p, ms: !!x.ms, min: x.min })));   // 골 득점자 + 카드 받을 선수
  for (const o of need) { const e = o.e; if (e.shown || !o.p || o.min > MV.min + 4) continue; const ms = o.ms, sd = ms ? 'm' : 'o', st = sideOf(sd); if (st.includes(o.p) || o.p.me) continue;
    if (o.min > MV.min && (MV.pg || MV.sp || MV.act || MV.goalRes)) continue;   // 여유가 있으면 공이 멈춰 있을 때·동작이 없을 때
    const grp = (q) => ['ST', 'W', 'AM'].includes(q) ? 0 : ['CM', 'DM'].includes(q) ? 1 : 2, g = grp(o.p.sub || 'ST'), busy = new Set();
    M.evMine.concat(M.evOpp).forEach(o => { if (!o.shown) { busy.add(o.sc); busy.add(o.as); } }); (M.evx || []).forEach(o => { if (!o.shown) busy.add(o.p); });
    const ok = (j, strictG) => j > 0 && st[j] && !st[j].me && !MV.red[sd + j] && MV.pos[sd][j] && !busy.has(st[j]) && (!strictG || grp(st[j].sub) === g);
    let c = st.map((_, j) => j).filter(j => ok(j, true)); if (!c.length) c = st.map((_, j) => j).filter(j => ok(j, false) && st[j].sub !== 'GK'); if (!c.length) continue;
    const j = c[Math.floor(rnd2() * c.length)], outP = st[j]; st[j] = o.p; cntAdd('vSub');
    MV.log.unshift({ min: MV.min, ic: IC.swap, cls: '', t: `교체 — ${esc(o.p.name)} IN / ${esc(outP.name)} OUT <span class="dim">${esc((ms ? M.mine : M.opp).name)}</span>` });
    pitchRedraw(M); if (!MV.hlFast) lbl('선수 교체'); } }
// 교체로 경기 화면을 다시 그릴 때: 전체화면(서랍 안의 경기 흐름·버튼)이 같이 날아가지 않게 상태를 살려 둠
function pitchRedraw(M) { const pb = typeof $ === 'function' && $('#pitchbox'); if (!pb) return; const ow = pb.querySelector('.pwrap'), fs = !!(ow && ow.classList.contains('vfull')), rot = !!(ow && ow.classList.contains('rot')), dr = document.getElementById('vdrawer'), op = !!(dr && dr.classList.contains('open')), au = dr ? dr.dataset.auto || '' : '';
  if (fs) vfullDrawer(false); pb.innerHTML = pitchHTML(M); MV.els = null; MV.refEl = null; try { if (typeof V3D !== 'undefined') V3D.sync(); } catch (e) {}   /* 교체로 경기장을 다시 그린 즉시 3D 화면을 다시 붙임(자동 진행 때 예전 2D 화면이 깜빡이던 문제, 12/05) */
  if (fs) { const w = pb.querySelector('.pwrap'); if (w) { w.classList.add('vfull'); if (rot) w.classList.add('rot'); } vfullDrawer(true); const d2 = document.getElementById('vdrawer'), tb = document.getElementById('vmtab'); if (op && d2) { d2.classList.add('open'); d2.dataset.auto = au; if (tb) { tb.textContent = '▶ 닫기'; tb.classList.add('open'); } } } }
function offPlan(pg, st, sd) {                                                             // VAR 오프사이드로 취소될 골: 오프사이드가 될 수 있는 장면(미드필더의 스루패스 → 득점자 침투)으로
  const si = pg.si; let as = pg.as; if (!(as > 0) || as === si || MV.red[sd + as] || !MV.pos[sd][as]) { let b = -1, bs = -1e9; st.forEach((p, j) => { if (j === 0 || j === si || MV.red[sd + j] || !MV.pos[sd][j]) return; const sc = PA(p, 'PAS') + PA(p, 'VIS') + (['CM', 'AM', 'DM'].includes(p.sub) ? 20 : 0); if (sc > bs) { bs = sc; b = j; } }); as = b; }
  if (!(as > 0)) return; const pid = rnd2() < 0.7 ? 'through' : 'throughChip'; pg.as = as; pg.pat = pid; pg.pp = PAT[pid]; }
function dgStage(M, x) { if (!MV.pos || !MV.pos.m.length || !canStage() || MV.regWalk || MV.htWait || MV.intro || MV.rp || MV.aim || (MV.act && MV.act.k === 'out')) return false;
  const ms = !!x.ms, sd = ms ? 'm' : 'o', st = sideOf(sd); let si = vizIdx(st, sd, x.p); if (!(si > 0) || MV.red[sd + si] || !MV.pos[sd][si]) return false;
  const ev = { min: MV.min, side: (ms ? M.mine : M.opp).id, sc: st[si], as: null, pen: false, varOff: x.why || 'off', fake: true };   // 기록에 없는 골(점수 불변): 번복 처리에서 지울 것이 없음
  let pid = 'solo'; try { pid = pgPlan(st[si], null, false); } catch (e) {} if (!PAT[pid] || PAT[pid].special || PAT[pid].dead || pid === 'pk') pid = 'solo';
  MV.pg = { s: sd, ms, si, html: '', logs: [], t: 0, pen: false, ev, off: ev.varOff, ms2: ms, as: -1, pat: pid, pp: PAT[pid], sj: (rnd2() * 2 - 1) * 4 }; if (ev.varOff === 'off') offPlan(MV.pg, st, sd); MV.paused = true; MV.dec = Math.min(MV.dec, 0.3); return true; }
function cardLine(M, x, min) { const team = x.ms ? M.mine : M.opp, nmx = esc(x.p.name), why = x.why2 ? ` · ${x.why2}` : ''; return x.t === 'yc' ? { min, ic: IC.yc, cls: 'c', t: `경고 ${nmx} <span class="dim">${esc(team.name)}${why}</span>` } : { min, ic: IC.rc, cls: 'c r', t: x.second ? `<b>경고 누적 퇴장!</b> ${nmx} <span class="dim">${esc(team.name)} · 두 번째 경고${why}</span>` : `<b>퇴장!</b> ${nmx} <span class="dim">${esc(team.name)}${x.var ? ' · VAR 확인' : ''}${why}</span>` }; }
// 경기가 멈춘 순간(세트피스 준비·골킥·킥오프 대기)에 주는 카드: 골키퍼는 시간 지연, 그 밖은 항의·비신사적 행위. 반칙 장면을 못 만든 카드가 장면 없이 뜨지 않게
function cardDead(M) { if (!M.evx || MV.pg || MV.pen || MV.so || MV.momentOpen || MV.over || MV.skipping || MV.fast || MV.hlFast || MV.intro || MV.rp || MV.cele || MV.htWait || MV.regWalk) return; if (!(MV.sp || MV.rs || MV.goalRes)) return;
  for (const x of M.evx) { if (!x.defer || x.shown || !x.dead || (x.t !== 'yc' && x.t !== 'rc') || cardWait(M, x)) continue; const s0 = x.ms ? 'm' : 'o', ix = sideOf(s0).indexOf(x.p); if (ix < 0 || MV.red[s0 + ix]) continue;
    if (ix === 0 && !(MV.rs || (MV.holder && MV.holder.s === s0 && MV.holder.i === 0) || MV.sp)) continue; x.shown = true; x.why2 = ix === 0 ? '시간 지연' : x.t === 'rc' ? '비신사적 행위' : '항의'; cardFx(M, x); MV.log.unshift(cardLine(M, x, MV.min)); PX.ui.sfx('whistleFoul'); lbl(x.t === 'rc' ? '퇴장' : '경고 · ' + x.why2); cntRaw('cdDead'); PX.ui.render(); return; } }
function cardFx(M, x, quiet) { const r = x.t === 'rc', nmx = esc(x.p.name); if (MV.chase) { const s0 = x.ms ? 'm' : 'o'; delete MV.chase[s0 + sideOf(s0).indexOf(x.p)]; } if (!quiet) MV.refCard = { c: r ? 'r' : 'y', p: x.p, ms: x.ms, until: MV.t + (r ? 2.8 : 2.6) };
  if (r) { const idx = (x.ms ? MV.mst : MV.ost).indexOf(x.p); if (idx >= 0) MV.red[(x.ms ? 'm' : 'o') + idx] = true; }
  if (!quiet) fxShow(`${(r ? IC.rc : IC.yc).replace('width="12" height="16"','width="30" height="40"')}<div class="gs">${nmx}</div>`, r ? 'card red' : 'card', r ? 1300 : 1000, false); }
function cardWait(M, x) { return x.t === 'rc' && (M.evx || []).some(y => y !== x && y.t === 'yc' && y.p === x.p && !y.shown); }   // 경고 누적 퇴장은 첫 경고가 화면에 나온 뒤에
function cnUndo(ce) { if (!ce || !MV) return; const k = MV.log.indexOf(ce.entry); if (k >= 0) MV.log.splice(k, 1); ce.x.shown = false; ce.x.defer = true; cntAdd('cnRetry'); }   // 코너킥 장면이 끊기면 기록 취소 → 다시 미룸
function cnStart(M, x, entry) { MV.log.unshift(entry); startSp(M, 'cn', x.ms); if (MV.act && MV.act.k === 'out') MV.act.cnEv = { x, entry }; }
function startSp(M, type, ms) {                                                         // 엔진 이벤트(코너킥·파울)용 진입점
  if (!canStage()) { lbl(type === 'cn' ? '코너킥' : '프리킥'); return; }
  const s = ms ? 'm' : 'o';
  if (type === 'cn') { sendOut(M, s, 'cn'); lbl('코너킥'); } else foulScene(M, { s });
}
// ===== 골 패턴: 어시스트·득점자 능력에 맞춰 다양한 방식으로 득점 =====
const PAT = {
  cross: { n: '크로스 → 헤딩골', as: 1, A: ['w', 80], S: [91, 31], pass: { tag: '크로스', hi: 1, sp: 50 }, fin: 'header' },
  crossV: { n: '크로스 → 발리슛', as: 1, A: ['w', 78], S: [86, 38], pass: { tag: '크로스', hi: 1, sp: 50 }, fin: 'volley' },
  overhead: { n: '크로스 → 바이시클킥', as: 1, A: ['w', 80], S: [89, 32], pass: { tag: '크로스', hi: 1, sp: 50 }, fin: 'overhead' },
  through: { n: '스루패스 → 1대1 마무리', as: 1, A: ['c', 66], S: [82, 32], pass: { tag: '스루패스', lead: 7, sp: 48 }, fin: 'low' },
  throughChip: { n: '스루패스 → 칩슛', as: 1, A: ['c', 66], S: [84, 32], pass: { tag: '스루패스', lead: 7, sp: 48 }, fin: 'chip' },
  cutback: { n: '컷백 → 논스톱 슛', as: 1, A: ['w2', 94], S: [86, 32], pass: { tag: '컷백', sp: 40 }, fin: 'first' },
  lob: { n: '로빙 패스 → 침투 발리', as: 1, A: ['c', 56], S: [84, 34], pass: { tag: '롱패스', hi: 1, lead: 5, sp: 54 }, fin: 'volley' },
  layoff: { n: '레이오프 → 중거리 슛', as: 1, A: ['c', 80], S: [68, 32], pass: { tag: '레이오프', sp: 36 }, fin: 'drive', win: [30, 30] },
  oneTwo: { n: '원투 패스 돌파', as: 1, special: 'onetwo', A: ['c', 76], S: [70, 36], fin: 'low' },
  corner: { n: '코너킥 → 헤딩골', as: 1, dead: 'cn', A: ['w', 86], S: [91, 31], fin: 'header' },
  fkCross: { n: '프리킥 크로스 → 헤딩골', as: 1, dead: 'fk', S: [90, 30], fin: 'header' },
  longThrow: { n: '롱스로인 → 헤딩골', as: 1, dead: 'th', A: ['w', 72], S: [91, 31], fin: 'header' },
  long: { n: '중거리 슛', S: [72, 32], fin: 'drive', win: [23, 31] },
  solo: { n: '단독 드리블 돌파', fin: 'low', win: [0, 20] },
  curve: { n: '컷인 감아차기', fin: 'curve', win: [14, 22] },
  counter: { n: '빠른 역습 마무리', fin: 'low', win: [0, 21] },
  fkDirect: { n: '직접 프리킥', dead: 'fk', direct: 1, gdz: [17, 26], fin: 'curve' },
  fkLong: { n: '원거리 프리킥', dead: 'fk', direct: 1, gdz: [27, 33], fin: 'drive' },
  rebound: { n: '리바운드 골', special: 'rebound', fin: 'first' },
  poacher: { n: '골문 앞 쇄도 — 밀어 넣기', fin: 'tap', win: [0, 9], S: [93, 32] },
  soloChip: { n: '1대1 칩슛', fin: 'chip', win: [0, 17] },
  edgeVolley: { n: '박스 앞 세컨볼 발리', fin: 'volley', win: [15, 22] },
  powerLow: { n: '낮고 강한 땅볼 슛', fin: 'drive', win: [18, 24] },
  pk: { n: '페널티킥', fin: 'low' },
  gkLong: { n: '골키퍼 초장거리 킥', special: 'gk', fin: 'knuckle' }
};
function pgPlan(p, asP, hasAs) {
  const sub = p ? p.sub : 'ST', H = PA(p, 'HEA'), F = PA(p, 'FIN'), PC = PA(p, 'PAC'), DR = PA(p, 'DRI'), mid = sub === 'CM' || sub === 'DM' || sub === 'AM', cb = sub === 'CB' || sub === 'FB';
  const w = []; const add = (id, x) => { if (x > 0) w.push([id, x]); };
  if (hasAs) {
    add('cross', 3 + (sub === 'ST' ? 1.5 : 0) + (cb ? 1 : 0) + (H - 50) / 18); add('crossV', 1.2); add('overhead', 0.35); add('through', 1.5 + (PC - 50) / 30 + (sub === 'ST' || sub === 'W' ? 0.6 : 0)); add('throughChip', 0.5);
    add('cutback', 2.0 + (sub === 'W' ? 0 : 0.3)); add('lob', 0.5); add('layoff', mid ? 1.8 : 0.5); add('oneTwo', 1.5); add('corner', 2.2 + (cb ? 2.5 : 0) + (H - 50) / 25); add('fkCross', 1.2 + (cb ? 1 : 0)); add('longThrow', Math.max(0.2, (PA(asP, 'STR') - 42) / 18));
  } else {
    add('long', 1.4 + (mid ? 1.6 : 0) + (F - 50) / 30 - (cb ? 0.8 : 0)); add('solo', 1.2 + (DR - 50) / 30); add('curve', 1.5 + (sub === 'W' || sub === 'AM' ? 1.4 : 0)); add('counter', 1.5); add('fkDirect', 1.2 + (F - 50) / 40); add('fkLong', 0.5); add('rebound', 1.8); add('poacher', 1.4 + (sub === 'ST' ? 1 : 0)); add('soloChip', 1.1 + (PA(p, 'TEC') - 50) / 40); add('edgeVolley', 1.2 + (mid ? 0.8 : 0)); add('powerLow', 1.3 + (F - 50) / 40);
  }
  const cnt = MV.patCnt || (MV.patCnt = {}); w.forEach(o => { o[1] /= 1 + 1.6 * (cnt[o[0]] || 0); });                       // 한 경기에서 같은 패턴이 반복되지 않도록
  let r = rnd2() * w.reduce((a, o) => a + o[1], 0), pick = w[0][0]; for (const o of w) { r -= o[1]; if (r <= 0) { pick = o[0]; break; } } cnt[pick] = (cnt[pick] || 0) + 1; return pick;
}
function pgTargets(M) {
  const pg = MV.pg; if (!pg || !pg.pp || MV.pen || !MV.tgt || !MV.tgt[pg.s]) return; const P = pg.pp, s = pg.s, d = s === 'm' ? dM_(M) : -dM_(M), T = MV.tgt[s], h = MV.holder, X = (uu) => d > 0 ? uu : 100 - uu;
  const yw = (i) => { const c = MV.pos[s][i]; return c && c.y > 32 ? 57 : 7; };
  if (P.A && pg.as > 0 && T[pg.as] && !pg.deliv && !MV.sp && !(P.dead && pg.dd)) { const c = MV.pos[s][pg.as]; T[pg.as] = { x: X(P.A[1]), y: P.A[0] === 'w' ? yw(pg.as) : P.A[0] === 'w2' ? (yw(pg.as) < 32 ? 13 : 51) : clampN(c ? c.y : 32, 22, 42), sprint: true }; }
  const S = P.S; if (S && pg.si > 0 && T[pg.si] && !(h && h.s === s && h.i === pg.si) && P.special !== 'rebound') T[pg.si] = { x: X(S[0]), y: S[1] + (pg.sj || 0), sprint: true };
  if (pg.off === 'off' && !pg.deliv && pg.si > 0 && T[pg.si] && !(h && h.s === s && h.i === pg.si)) { const os = s === 'm' ? 'o' : 'm', us = MV.pos[os].map((q, j) => q && !MV.red[os + j] ? uOf(q.x, d) : null).filter(v => v != null).sort((a, b) => b - a); if (us.length > 1) T[pg.si] = { x: X(Math.min(us[1] + 1.0, 97)), y: T[pg.si].y, sprint: true }; }   // 취소될 오프사이드 골: 패스가 나오기 전 득점자는 끝에서 두 번째 수비보다 약 1m 앞(실제 오프사이드 위치)
  if (pg.off === 'off' && !pg.deliv && !MV.sp && !(P.dead && !pg.dd)) { const os = s === 'm' ? 'o' : 'm', Td = MV.tgt[os];   // 취소될 오프사이드 골: 수비가 라인을 지킴(오프사이드 트랩). 라인이 골라인까지 물러나 오프사이드 자체가 불가능해지는 것 방지
    if (pg.hl == null) { const us = MV.pos[os].map((q, j) => q && !MV.red[os + j] ? uOf(q.x, d) : null).filter(v => v != null).sort((a, b) => b - a); pg.hl = clampN(us.length > 1 ? us[1] : 75, 64, 82); }
    if (Td) { let mx = -1e9; Td.forEach((t, j) => { if (j && t && !MV.red[os + j]) mx = Math.max(mx, uOf(t.x, d)); }); const sh = mx - pg.hl;   // 가장 깊은 수비가 라인에 오도록 수비 대형 전체를 끌어올림(모양 유지)
      if (sh > 0) Td.forEach((t, j) => { if (j && t && !MV.red[os + j]) Td[j] = { x: X(uOf(t.x, d) - sh), y: t.y, sprint: t.sprint }; }); } }
  const hq = h && h.s === s && h.i > 0 && MV.pos[s][h.i]; if (hq && !pg.rb1) { const hu = uOf(hq.x, d); [pg.deliv ? -1 : pg.as, pg.si].forEach(j => { if (j > 0 && j !== h.i && T[j] && uOf(T[j].x, d) < hu - 8) T[j] = { x: X(hu - 7), y: T[j].y, sprint: true }; });   // 공이 골라인 근처면 받을 선수가 다가오고
    if (pg.lw != null && hu > 88 && T[h.i]) T[h.i] = { x: X(86), y: hq.y + (32 - hq.y) * 0.5, sprint: false }; }   // 공 가진 선수도 박스 안쪽으로 파고들어 짧게 연결
}
function startPgDead(M, P, pg, hi) {
  const s = pg.s, d = s === 'm' ? dM_(M) : -dM_(M), c = MV.pos[s][hi]; if (!c) return; let type, sx, sy;
  if (P.dead === 'cn') { type = 'cn'; sx = d > 0 ? 98.5 : 1.5; sy = c.y < 32 ? 2 : 62; }
  else if (P.dead === 'th') { type = 'th'; sx = c.x; sy = c.y < 32 ? 0.6 : 63.4; }
  else { type = 'fk'; sx = c.x; sy = c.y; if (uOf(sx, d) > 83 && Math.abs(sy - 32) < 22) { pg.dd = 1; pg.pp = PAT.solo; return; } }   // 박스 안이면 프리킥 대신 단독 마무리
  if (type === 'fk') fxShow(`<div class="gb">📣</div><div class="gs">파울 · 프리킥 찬스</div>`, 'save', 900, false);
  const tk = P.direct ? pg.si : (pg.as > 0 ? pg.as : -1);
  deadBall(M, { type, s, sx, sy, tk, pgd: true });
  if (!MV.sp) { pg.dd = 1; pg.pp = PAT.solo; }                                     // 데드볼을 못 만들면 단독 마무리로 대체
}

// ---------- 페널티킥 장면 · 승부차기 · 연장전 ----------
function penSpot(M, s) { const d = s === 'm' ? dM_(M) : -dM_(M), gx = d > 0 ? 99 : 1; return { d, gx, sx: gx - d * 10.5, sy: 32 }; }
function penTargets(M) {
  const P = MV.pen; if (!P || !MV.tgt) return; const os = P.s === 'm' ? 'o' : 'm';
  for (const pre of ['m', 'o']) sideOf(pre).forEach((p, i) => {
    if (!MV.tgt[pre] || !MV.tgt[pre][i]) return;
    if (pre === P.s && i === P.ki) { MV.tgt[pre][i] = { x: P.sx - P.d * (P.run ? 0.3 : 3), y: P.sy, sprint: true }; return; }
    if (pre === os && i === 0) { MV.tgt[pre][i] = { x: P.gx - P.d * 0.8, y: 32 + (P.dive || 0), sprint: true }; return; }
    if (P.so) { MV.tgt[pre][i] = { x: 46 + (pre === 'm' ? 0 : 8) + (i % 3) * 1.6, y: 12 + i * 3.7, sprint: false }; return; }
    MV.tgt[pre][i] = { x: P.gx - P.d * (19 + (i % 3) * 1.8), y: 6 + ((i * 5.3 + (pre === 'm' ? 0 : 2.6)) % 52), sprint: true };
  });
}
function bestKicker(st, avoid) { let bi = -1, bf = -1; st.forEach((p, i) => { if (!p || p.sub === 'GK' || i === avoid) return; const f = PA(p, 'FIN') + rnd2() * 6; if (f > bf) { bf = f; bi = i; } }); return bi < 0 ? 1 : bi; }
// 한 번의 페널티킥: res = goal | save | wide | post
// 박스 안 반칙 → 페널티킥: 공격수가 박스로 침투 → 수비 반칙(쓰러짐) → 호루라기 → 페널티킥 (순간이동 없이 이어짐)
function pkBuild(M, s, ki, go) {
  const os = s === 'm' ? 'o' : 'm', d = s === 'm' ? dM_(M) : -dM_(M), st = sideOf(s);
  let fi = -1, fb = -1e9;                                                                  // 침투해 파울당하는 선수: 가장 앞선 공격수(키커 본인은 제외하고 고르면 자연스러움)
  st.forEach((p, i) => { const q = MV.pos[s][i]; if (i === 0 || !q || MV.red[s + i] || i === ki) return; const sc = uOf(q.x, d) + (p.sub === 'ST' || p.sub === 'W' || p.sub === 'AM' ? 20 : 0); if (sc > fb) { fb = sc; fi = i; } });
  if (fi < 0 || !MV.pos[s][fi] || !canStageLoose()) { go(); return; }
  const X = (uu) => d > 0 ? uu : 100 - uu, Q = MV.pos[s][fi];
  let di = -1, bd = 1e9; MV.pos[os].forEach((q, j) => { if (j === 0 || !q || MV.red[os + j]) return; const dd = Math.hypot(q.x - X(88), q.y - 30); if (dd < bd) { bd = dd; di = j; } });
  const gy = Q.y < 32 ? 24 : 40;
  MV.force = {}; MV.force[s + fi] = { x: X(88), y: gy }; if (di >= 0) MV.force[os + di] = { x: X(90), y: gy + (Q.y < 32 ? 1.6 : -1.6) };
  MV.act = { k: 'pass', to: { s, i: fi }, sp: 66, pas: 80, from: s, lead: d * 5 }; MV.holder = null; MV.rs = null; MV.dec = 99; MV.paused = true; MV.pkb = { s, fi };
  fxShow(`<div class="gb">⚠️</div><div class="gs">박스 안 침투!</div>`, 'save', 1100, false);
  const pkFoul = (n) => { if (!MV || MV.over) return; if (di >= 0 && n < 8) { const Q2 = MV.pos[s][fi], D2 = MV.pos[os][di]; if (Q2 && D2 && Math.hypot(Q2.x - D2.x, Q2.y - D2.y) > 2.4) { if (MV.force) MV.force[os + di] = { x: Q2.x - d * 1.3, y: Q2.y + 0.6 }; later(() => pkFoul(n + 1), 200); return; } }   // 수비수가 실제로 붙은 뒤 반칙(순간이동 없음)
    MV.act = null; MV.force = null; MV.pkb = null; PX.ui.sfx('whistle'); if (di >= 0) MV.slideReq = { s: os, i: di, t: MV.t }; (MV.frz || (MV.frz = {}))[s + fi] = MV.t + 3.2; MV.holder = null;
    fxShow(`<div class="gb">📣</div><div class="gs">반칙 — 페널티킥!</div>`, 'card', 1000, false);
    later(() => { if (MV && !MV.over) go(); }, 1000); }; later(() => pkFoul(0), 1500);
}
function canStageLoose() { return !!MV && !(MV.sp || MV.momentOpen || MV.lead || MV.goalRes || MV.talk || MV.cele || MV.over || MV.skipping || MV.fast || MV.hlFast || MV.pen || MV.so); }
function penScene(M, o) {
  const sp = penSpot(M, o.s), P = MV.pen = Object.assign({ run: false, dive: 0 }, o, sp), os = o.s === 'm' ? 'o' : 'm';
  MV.act = null; MV.rs = null; MV.sp = null; MV.holder = null; MV.dec = 99; MV.paused = true; if (o.so || Math.hypot(MV.ball.x - sp.sx, MV.ball.y - 32) < 1) { MV.ball.x = sp.sx; MV.ball.y = 32; } MV.poss = o.s; MV.bz = 0;
  retarget(M);
  const at = (ms, f) => later(() => { if (MV && MV.pen === P) f(); }, ms);
  const sgn = rnd2() < 0.5 ? -1 : 1, shotY = o.res === 'goal' ? 32 + sgn * (1.4 + rnd2() * 1.6) : o.res === 'save' ? 32 + sgn * (0.8 + rnd2() * 2) : o.res === 'post' ? 32 + sgn * 3.3 : 32 + sgn * (5 + rnd2() * 3);
  let t = 0; const lead = o.so ? 900 : (o.intro || []).reduce((a, x) => a + x[2], 0) + 1400;
  if (o.intro) { let u = 0; o.intro.forEach(([h, c, ms]) => { at(u, () => fxShow(h, c, ms, false)); u += ms; }); }
  at(lead - 1000, () => { if (!o.so) { PX.ui.sfx('whistle'); lbl('휘슬'); } });
  at(lead - 450, () => { P.run = true; retarget(M); });
  at(lead, () => {                                                                       // 슛: 골키퍼 다이빙 방향 결정
    P.dive = o.res === 'save' ? (shotY - 32) * 1.1 : (rnd2() < 0.6 ? -(shotY - 32) : (rnd2() < 0.5 ? -4 : 4)); retarget(M);
    P.shot = 1; MV.act = { k: 'shot', tx: sp.gx, ty: shotY, sp: 62, out: o.res === 'goal' ? 'goal' : o.res, s: o.s, to: null }; lbl('페널티킥!'); });
  if (o.res !== 'goal' || o.so) at(lead + 1700, () => { MV.pen = null; if (o.done) o.done(); else if (!MV.pg && !MV.momentOpen && !MV.lead && !MV.talk) MV.paused = false; });
}
// 승부차기 계획: 승자(myWin)는 core가 결정, 킥 순서·성패는 규칙대로 생성
function soPlan(mst, ost, myWin) {
  const order = (st) => st.map((p, i) => ({ i, f: PA(p, 'FIN'), gk: p.sub === 'GK' })).sort((a, b) => (a.gk - b.gk) || (b.f - a.f)).map(o => o.i);
  const km = order(mst), ko = order(ost);
  for (let tries = 0; tries < 400; tries++) {
    const seq = [], first = rnd2() < 0.5 ? 'm' : 'o'; let sm = 0, so = 0, done = false, nm = 0, no = 0;
    for (let r = 0; r < 60 && !done; r++) for (const sd of (first === 'm' ? ['m', 'o'] : ['o', 'm'])) {
      const ki = (sd === 'm' ? km : ko)[r % 11], p = (sd === 'm' ? mst : ost)[ki], ok = rnd2() < 0.72 + (PA(p, 'FIN') - 60) / 400, kr = rnd2(), kind = ok ? 'goal' : kr < 0.6 ? 'save' : kr < 0.9 ? 'wide' : 'post';
      seq.push({ sd, ki, ok, kind }); if (sd === 'm') { nm++; if (ok) sm++; } else { no++; if (ok) so++; }
      if (r < 5) { const lm = 5 - nm, lo = 5 - no; if (sm > so + lo || so > sm + lm) { done = true; break; } }
      else if (nm === no && sm !== so) { done = true; break; } }
    if (done && (sm > so) === myWin) return { first, seq, sm, so };
  }
  const ki = km[0], kj = ko[0]; return { first: 'm', seq: [{ sd: 'm', ki, ok: myWin, kind: myWin ? 'goal' : 'save' }, { sd: 'o', ki: kj, ok: !myWin, kind: !myWin ? 'goal' : 'save' }], sm: myWin ? 1 : 0, so: myWin ? 0 : 1 };
}
function soText(k, M) { const p = (k.sd === 'm' ? MV.mst : MV.ost)[k.ki], tm = k.sd === 'm' ? M.mine.name : M.opp.name; return { nm: esc(p ? p.name : ''), tm: esc(tm), r: k.ok ? '성공' : k.kind === 'save' ? '선방' : k.kind === 'post' ? '골대 맞고 실축' : '빗나감' }; }
function startShootout(M) {
  const plan = soPlan(MV.mst, MV.ost, M.xt.mineWins); MV.so = { plan, i: 0, sm: 0, so: 0 }; M.xt.so = plan; MV.paused = true; MV.regroup = 0;
  MV.log.unshift({ min: 120, ic: '🥅', cls: '', t: `<b>승부차기</b> <span class="dim">${esc(plan.first === 'm' ? M.mine.name : M.opp.name)} 선축</span>` });
  fxShow('<div class="endt">승부차기</div><div class="ends">' + esc(plan.first === 'm' ? M.mine.name : M.opp.name) + ' 선축</div>', 'end', 1700, false); PX.ui.render();
  later(() => soNext(M), 1900);
}
function soNext(M) {
  const S0 = MV && MV.so; if (!S0 || MV.over) return;
  if (S0.i >= S0.plan.seq.length) return soEnd(M);
  const k = S0.plan.seq[S0.i], x = soText(k, M);
  if (k.ok) MV.pg = { s: k.sd, ms: k.sd === 'm', si: k.ki, html: '', logs: [], t: 0, so: true };
  fxShow(`<div class="gs">${x.nm}<br><span class="gsa">${x.tm}</span></div>`, 'card', 900, false);
  penScene(M, { s: k.sd, ki: k.ki, res: k.ok ? 'goal' : k.kind, so: true, done: () => {
    MV.pg = null; if (k.ok) { k.sd === 'm' ? S0.sm++ : S0.so++; }
    MV.log.unshift({ min: 120, ic: k.ok ? '✅' : '❌', cls: '', t: `<b>${x.nm}</b> <span class="dim">${x.tm} · ${x.r}</span> — 승부차기 ${M.mineHome ? S0.sm : S0.so} : ${M.mineHome ? S0.so : S0.sm}` });
    fxShow(`<div class="gb">${k.ok ? '✅' : k.kind === 'save' ? '🧤' : '❌'}</div><div class="gs">${x.nm} · ${x.r}<br><span class="gsa">승부차기 ${M.mineHome ? S0.sm : S0.so} : ${M.mineHome ? S0.so : S0.sm}</span></div>`, k.ok ? 'goal' : 'save', 1200, false);
    S0.i++; PX.ui.render(); later(() => soNext(M), 1300); } });
}
function soEnd(M) {
  const S0 = MV.so; MV.pen = null; MV.pg = null; MV.paused = false; clearInterval(MV.timer); MV.over = true; PX.ui.sfx('whistleEnd');
  MV.log.unshift({ min: 120, ic: '🏆', cls: '', t: `<b>승부차기 ${M.mineHome ? S0.sm : S0.so} : ${M.mineHome ? S0.so : S0.sm}</b> — ${esc(S0.sm > S0.so ? M.mine.name : M.opp.name)} 승리` }); finishLog(M); PX.ui.move(); PX.ui.render();
}
// 90분(또는 120분) 종료 처리. true = 경기 완전 종료
function fullTime(M, skip) {
  const end = MV.etOn ? 120 : 90; MV.min = end; const [h, a] = scoreAt(end);
  if (!MV.etOn && Core.wcKO(M) && (Core.koTied ? Core.koTied(M, h, a) : h === a)) {   // 토너먼트 무승부(2차전이면 합산) → 연장전 30분
    Core.wcExtra(M); MV.etOn = true; swapEnds(M, !skip); (M.evMine.concat(M.evOpp)).forEach(e => { if (e.min > 90 && MV.keys) MV.keys.push(e.min); });
    MV.log.unshift({ min: 90, ic: '⏱️', cls: '', t: `<b>90분 종료 ${h} : ${a} — 연장전 돌입</b>` });
    if (!skip) { MV.goalRes = 'o'; MV.regroup = 2; fxShow(`<div class="endt">연장전</div><div class="ends">${h} : ${a} · 30분</div>`, 'end', 2400, true); PX.ui.render(); }
    return false; }
  if (MV.etOn && (Core.koTied ? Core.koTied(M, h, a) : h === a) && !MV.so) {                                                    // 연장 120분에도 무승부 → 승부차기
    const xs = M.xt && M.xt.ne && M.xt.so;   // 피치 엔진이 이미 치른 승부차기(12/05): 그 점수 그대로
    if (!skip && !xs) { startShootout(M); return false; }
    const plan = xs ? null : soPlan(MV.mst, MV.ost, M.xt.mineWins); if (plan) M.xt.so = plan; MV.so = { plan, i: plan ? plan.seq.length : 0, sm: xs ? xs.sm : plan.sm, so: xs ? xs.so : plan.so };
    MV.log.unshift({ min: 120, ic: '🏆', cls: '', t: `<b>승부차기 ${M.mineHome ? MV.so.sm : MV.so.so} : ${M.mineHome ? MV.so.so : MV.so.sm}</b> — ${esc(MV.so.sm > MV.so.so ? M.mine.name : M.opp.name)} 승리` }); }
  clearInterval(MV.timer); MV.over = true; PX.ui.sfx('whistleEnd'); finishLog(M); return true;
}
function offScreen(M, s, i) {                                                               // 화면에서 생긴 오프사이드(이른 침투에 패스): 깃발·기록·상대 프리킥. 엔진 골·결과와는 무관
  const p = sideOf(s)[i], team = s === 'm' ? M.mine : M.opp; if (!p) return; MV.aim = null;
  MV.log.unshift({ min: MV.min, ic: '🚩', cls: '', t: `오프사이드 ${esc(p.name)} <span class="dim">${esc(team.name)}</span>` }); { const ex = (M.evx || []).find(x => x.t === 'of' && x.defer && !x.shown && (x.ms ? 'm' : 'o') === s); if (ex) { ex.shown = true; cntAdd('ofStage'); } else cntAdd('offS'); } MV.offRun = null;   // 미뤄 둔 엔진 오프사이드가 있으면 이 장면이 그것
  offsideFx(M, { ms: s === 'm', p }); }
function offsideFx(M, x) {                                                                // 오프사이드: 깃발·오프사이드 라인 표시 + 상대 공격권
  if (!MV || !MV.pos || MV.sp || MV.pg || MV.pen || MV.so || MV.momentOpen || MV.lead || MV.goalRes || MV.talk || MV.cele || MV.over || MV.skipping || MV.fast) { lbl('오프사이드'); return; }
  const s = x.ms ? 'm' : 'o', os = s === 'm' ? 'o' : 'm', st = sideOf(s), d = s === 'm' ? dM_(M) : -dM_(M), pi = st.indexOf(x.p), c = pi >= 0 && MV.pos[s][pi];
  const ds = sideOf(os).map((p, i) => ({ i, x: MV.pos[os][i] && uOf(MV.pos[os][i].x, d), p })).filter(o => o.x != null && !MV.red[os + o.i]).sort((a, b) => b.x - a.x);   // 골키퍼 포함 두 번째로 깊은 수비 = 오프사이드 라인
  const lineU = Math.max(50, ds.length > 1 ? ds[1].x : (ds[0] ? ds[0].x : 70)), lx = d > 0 ? lineU : 100 - lineU, svg = document.getElementById('pitch');
  if (!c) { lbl('오프사이드'); return false; }   // 선수를 옮기지 않음(순간이동 없음): 실제로 앞에 있는 선수에게만 깃발
  MV.offFlag = { t: MV.t, y: c ? c.y : 32, x: c ? c.x : 50 }; MV.ofShow = { x: lx, until: MV.t + 2.2 };   // 3D에도 오프사이드 라인
  if (svg) { const ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'g'); g.innerHTML = `<line x1="${lx.toFixed(1)}" y1="1" x2="${lx.toFixed(1)}" y2="63" stroke="#ffd34d" stroke-width=".45" stroke-dasharray="1.2 1"/>${c ? `<text x="${c.x.toFixed(1)}" y="${(c.y - 3.2).toFixed(1)}" font-size="4.2" text-anchor="middle">🚩</text>` : ''}`; svg.appendChild(g); setTimeout(() => g.remove(), 2000); }
  MV.aim = null; MV.lastOff = MV.min; deadBall(M, { type: 'ifk', s: os, sx: clampN(c.x, 2, 98), sy: clampN(c.y, 3, 61) }); lbl('오프사이드'); fxShow(`<div class="gb">🚩</div><div class="gs">오프사이드 · ${esc(x.p.name)}</div>`, 'save', 1000, false); return true;   // 수비 팀 간접 프리킥: 공이 오프사이드 자리로 굴러감
}
// 엔진 오프사이드: 그 팀이 공을 갖고 있고 앞선 동료가 실제로 수비 라인 뒤에 있을 때만 연출(없으면 미룸). 깃발은 그 선수에게
// 미뤄 둔 엔진 사건(파울·오프사이드·코너킥)을 매 순간 확인해 맞는 상황이 오면 바로 연출 + 중계 기록
function stageDeferred(M) { if (!M.evx || MV.act || MV.aim || !canStage()) return;
  for (const x of M.evx) { if (!x.defer || x.shown) continue; const team = x.ms ? M.mine : M.opp, tn = ` <span class="dim">${esc(team.name)}</span>`;
    if (x.t === 'fl') { const r = engineFoul(M, x, null, MV.min - x.min >= 4); if (r) { x.shown = true; MV.log.unshift({ min: MV.min, ic: '📣', cls: '', t: `파울 ${esc(r.p.name)}${tn}` }); PX.ui.render(); return; } }
    else if (x.t === 'yc' || x.t === 'rc') { if (cardWait(M, x) || x.dead || sideOf(x.ms ? 'm' : 'o').indexOf(x.p) === 0) continue; if (engineFoul(M, x, x.t === 'rc' ? 'r' : 'y', false)) { x.shown = true; cntRaw('cdStage'); cardFx(M, x); MV.log.unshift(cardLine(M, x, MV.min)); PX.ui.render(); return; } }
    else if (x.t === 'of') { const fp = offEngine(M, x, false); if (fp) { x.shown = true; cntAdd('ofStage'); if (fp !== 'pend') { MV.log.unshift({ min: MV.min, ic: '🚩', cls: '', t: `오프사이드 ${esc(fp.name)}${tn}` }); PX.ui.render(); } return; } }
    else if (x.t === 'cn') { const du = x.ms ? dM_(M) : -dM_(M), ub = uOf(MV.ball.x, du), hs = MV.holder && MV.holder.s === (x.ms ? 'm' : 'o'); if (ub > 62 || (MV.min - x.min >= 3 && ub > 45 && hs)) { x.shown = true; cntAdd('cnStage'); cnStart(M, x, { min: MV.min, ic: '🚩', cls: '', t: `코너킥${tn}` }); PX.ui.render(); return; } } } }
function offEngine(M, x, late) { if (!canStage()) return null; const s = x.ms ? 'm' : 'o', os = x.ms ? 'o' : 'm', d = s === 'm' ? dM_(M) : -dM_(M), h = MV.holder; if (MV.poss !== s) return null;
  const us = []; MV.pos[os].forEach((q, j) => { if (q && !MV.red[os + j]) us.push(uOf(q.x, d)); }); us.sort((a, b) => b - a); const ln = Math.max(us[1] != null ? us[1] : 50, 50, uOf(MV.ball.x, d)), st = sideOf(s), hi = h && h.s === s ? h.i : -1;
  if (hi >= 0 && !MV.act && !MV.aim) { const ok = (j) => { const q = MV.pos[s][j]; return j > 0 && j !== hi && q && !MV.red[s + j] && uOf(q.x, d) > ln + 0.6 && Math.hypot(q.x - MV.ball.x, q.y - MV.ball.y) < 36; }; let pi = st.indexOf(x.p);
    if (!ok(pi)) { pi = -1; let bu = -1e9; st.forEach((p, j) => { if (ok(j)) { const u = uOf(MV.pos[s][j].x, d); if (u > bu) { bu = u; pi = j; } } }); }
    if (pi >= 0) { MV.offRun = null; const tq = MV.pos[s][pi]; passTo(s, pi, 46); const A = MV.act, pp = st[pi], team = x.ms ? M.mine : M.opp; if (A) A.ofs = 1; later(() => { if (MV && MV.act === A && offsideFx(M, { ms: x.ms, p: pp })) { MV.log.unshift({ min: MV.min, ic: '🚩', cls: '', t: `오프사이드 ${esc(pp.name)} <span class="dim">${esc(team.name)}</span>` }); PX.ui.render(); } }, 420); return 'pend'; } }   // 문구도 깃발이 오를 때   // 오프사이드 위치의 선수에게 패스가 나가는 순간 깃발
  if (late) { x.shown = true; return null; }   // 오래 기다려도 오프사이드 위치의 선수가 없으면 장면 없이 넘김(엉뚱한 깃발 방지)
  if (!MV.offRun || MV.t - MV.offRun.t > 5) { let ri = -1, ru = -1e9; st.forEach((p, j) => { const q = MV.pos[s][j]; if (j > 0 && j !== hi && q && !MV.red[s + j] && p.sub !== 'CB' && p.sub !== 'GK') { const u = uOf(q.x, d); if (u > ln - 10 && u > ru && Math.hypot(q.x - MV.ball.x, q.y - MV.ball.y) < 42) { ru = u; ri = j; } } }); if (ri > 0) MV.offRun = { s, i: ri, t: MV.t, u: Math.min(96, ln + 4) }; }   // 앞선 공격수가 너무 일찍 뛰어 들어감 → 다음 패스 때 깃발(pass0)
  return null; }
function vizIdx(st, sd, p) {                                                                  // 득점자가 화면 선발에 없으면(교체 투입 등) 같은 포지션 계열 공격수가 대신 연출
  let i = st.indexOf(p); if (i > 0) return i; const grp = (s) => ['ST', 'W', 'AM'].includes(s) ? 0 : ['CM', 'DM'].includes(s) ? 1 : 2, g = grp((p && p.sub) || 'ST');
  const c = st.map((q, j) => j).filter(j => j > 0 && !MV.red[sd + j] && grp(st[j].sub) === g); return c.length ? c[Math.floor(rnd2() * c.length)] : i; }
// ===== 기회 장면: 엔진의 슈퍼세이브·결정적 기회·골대 강타를 실제 공격(전개 → 슛)으로 보여 주고, 슛하는 순간 중계 문구를 띄움. 득점으로는 이어지지 않음 =====
function chanceStart(M, x) {
  if (!MV || !MV.pos || !MV.pos.m.length || MV.pg || MV.sp || MV.pen || MV.so || MV.lead || MV.momentOpen || MV.goalRes || MV.regWalk || MV.htWait || MV.intro || MV.talk || MV.cele || MV.over || MV.skipping || MV.fast || MV.hlFast || MV.rp || MV.aim || (MV.act && MV.act.k === 'out')) return false;
  const k = x.t, atkMs = k === 'sv' ? !x.ms : !!x.ms, sd = atkMs ? 'm' : 'o', st = sideOf(sd);
  let si = k === 'sv' ? -1 : vizIdx(st, sd, x.p); if (!(si > 0) || MV.red[sd + si]) si = bestKicker(st); if (!(si > 0) || !MV.pos[sd][si]) return false;
  const ptMore = k === 'pt' && (MV.ptN || 0) >= 1; if (k === 'pt' && !ptMore) MV.ptN = 1;            // 골대 강타는 경기당 한 번만 골대, 그 뒤엔 골대 옆으로 빗나감
  const out = k === 'pt' ? (ptMore ? 'wide' : 'post') : k === 'sv' ? 'save' : (rnd2() < 0.6 ? 'save' : 'wide');
  let pid = 'solo'; try { pid = pgPlan(st[si], null, false); } catch (e) {} if (!PAT[pid] || PAT[pid].special || PAT[pid].dead || pid === 'pk') pid = 'solo';
  { const ONE = ['through', 'throughChip', 'solo', 'soloChip', 'counter', 'poacher', 'lob'], FAR = ['long', 'curve', 'powerLow', 'edgeVolley'], c1 = MV.ch1 || (MV.ch1 = { m: 0, o: 0 });   // 1대1 실축 장면은 팀당 경기 한 번까지, 나머지는 중거리·감아차기 등 빗나가도 자연스러운 장면
    if (ONE.includes(pid) || (!FAR.includes(pid) && rnd2() < 0.5)) pid = FAR[Math.floor(rnd2() * FAR.length)]; }   /* 골이 아닌 기회는 절반 이상 중거리로(골문 앞 확실한 찬스는 대부분 골이 되게) */   // 골이 안 되는 기회 장면은 1대1(스루패스·단독 돌파) 연출을 쓰지 않음
  MV.pg = { s: sd, ms: atkMs, si, html: '', logs: [], t: 0, pen: false, ev: null, ng: out, ngK: ptMore ? 'x' : k, ngX: x, as: -1, pat: pid, pp: PAT[pid], sj: (rnd2() * 2 - 1) * 4 };
  if (k === 'ch') { const nm0 = esc(st[si].name), tm0 = sd === 'm' ? M.mine : M.opp; MV.log.unshift({ min: MV.min, ic: IC.target, cls: 's', t: `<b>슈팅 기회</b> ${nm0} <span class="dim">${esc(tm0.name)}</span>` }); fxShow(`<div class="gb">🎯</div><div class="gs">슈팅 기회 · ${nm0}</div>`, 'save', 900, false); }   // 결정적 기회 문구는 공격이 시작될 때, 결과 문구는 슛하는 순간
  MV.paused = true; MV.dec = Math.min(MV.dec, 0.3); { const c = MV.cnt || (MV.cnt = {}); c.chance = (c.chance || 0) + 1; } return true; }
function chanceEnd(M, s, i, os) { const pg = MV.pg; MV.pg = null; const team = s === 'm' ? M.mine : M.opp, oteam = s === 'm' ? M.opp : M.mine, nm = esc(sideOf(s)[i].name), gk = sideOf(os)[0], k = pg.ngK, act = MV.act;
  const sl = { save: '골키퍼 선방', wide: '골대를 벗어남', post: '골대를 때림', block: '수비가 몸으로 막아냄' }[pg.ng] || '골대를 벗어남';
  if (k === 'pt') resLater({ min: MV.min, ic: IC.post, cls: 'p', t: `${nm}의 슛, 골대를 강타!` }, [`<div class="gb">🥅</div><div class="gs">골대 강타!</div>`, 'save', 1000]);
  else if (k === 'sv') { resLater({ min: MV.min, ic: IC.target, cls: '', t: `${nm}의 슛 — ${sl}` }); resLater({ min: MV.min, ic: IC.glove, cls: 's', t: `<b>슈퍼세이브!</b> ${esc(gk ? gk.name : '골키퍼')} <span class="dim">${esc(oteam.name)}</span>` }, [`<div class="gb">🧤</div><div class="gs">슈퍼세이브</div>`, 'save', 1000]); }
  else resLater({ min: MV.min, ic: IC.target, cls: '', t: `${nm}의 슛 — ${sl}` }, [sl === '골키퍼 선방' ? `<div class="gb">🧤</div><div class="gs">선방!</div>` : `<div class="gb">❌</div><div class="gs">${sl}</div>`, 'save', 900]);
  if (!MV.talk && !MV.momentOpen && !MV.lead && !MV.sp && !MV.pen && !MV.so && !MV.regWalk && !MV.htWait && !MV.intro) MV.paused = false; PX.ui.render(); }
function emitAt(M, min, anim) {
  if (anim) { try { benchSub(M); } catch (e) {} }
  const out = []; const dM = dM_(M);
  for (const e of M.evMine.concat(M.evOpp)) if (e.min <= min && !e.shown) {             // 재계산(감독 교체 등)으로 이미 지난 분에 생긴 골도 놓치지 않고 표시
    if (anim && (MV.pg || MV.goalRes || MV.regWalk || MV.htWait || ((MV.sp || (MV.act && MV.act.k === 'out')) && min < (MV.etOn ? 118 : 88))) && MV.pos && MV.pos.m.length) continue;                 // 앞 골 연출 중이거나 킥오프 대기 중이면 다음 분에(킥오프 전 골 연출이 멈추던 문제)                            // 같은 분에 골이 둘이면 앞 골 연출이 끝난 뒤 다음 분에 이어서(덮어써서 사라지던 문제)
    e.shown = true; const ms = M.evMine.includes(e), team = ms ? M.mine : M.opp;
    if (!M.ne && !e.mine && !e.pen && min <= 90 && !MV.etOn && !MV.so && rnd2() < 0.06) e.varOff = pick3(['off', 'off', 'off', 'foul', 'foul', 'hand']);   /* 피치 엔진 경기(M.ne)는 엔진이 이미 VAR까지 판정한 결과라 화면에서 골을 지우지 않음(12/05 버그: 기록 골이 사라짐) */
    const lg = [{ min: e.min, ic: IC.ball, cls: 'g ' + (ms ? 'mine' : 'opp'), t: `<b>골! ${esc(e.sc.name)}</b>${e.pen ? ' <span class="tag">PK</span>' : ''} <span class="dim">${esc(team.name)}</span>` }];
    if (e.as) lg.push({ min: e.min, ic: IC.boot, cls: 'a ' + (ms ? 'mine' : 'opp'), t: `도움 ${esc(e.as.name)}` });
    if (anim && MV.pos && MV.pos.m.length) { const sd = ms ? 'm' : 'o', si = (ms ? MV.mst : MV.ost).indexOf(e.sc) === 0 && !e.pen ? 0 : vizIdx(ms ? MV.mst : MV.ost, sd, e.sc), html = `<div class="gchar">${sprH(e.sc, MV.kc[ms ? 'm' : 'o'], 40)}</div><div class="gb">${IC.ball.replace('width="16" height="16"','width="44" height="44"')}</div><div class="gt">GOAL!</div><div class="gs">${e.pen ? 'PK · ' : ''}${esc(e.sc.name)}${e.as ? `<br><span class="gsa">${IC.boot} ${esc(e.as.name)}</span>` : ''}</div>`;
      MV.pg = { s: sd, ms, si, html, logs: lg, t: 0, pen: !!e.pen, ev: e, off: e.varOff, ms2: ms }; MV.paused = true; MV.dec = Math.min(MV.dec, 0.3);
      { const stg = ms ? MV.mst : MV.ost, asI = e.as ? stg.indexOf(e.as) : -1, ok = si > 0 && !e.pen, pid = e.pen ? 'pk' : si === 0 ? 'gkLong' : ok ? pgPlan(e.sc, e.as, asI > 0 && asI !== si) : 'solo';
        MV.pg.as = ok ? asI : -1; MV.pg.pat = pid; MV.pg.pp = PAT[pid]; MV.pg.sj = (rnd2() * 2 - 1) * 4; if (e.varOff === 'off' && ok) offPlan(MV.pg, stg, sd); lg[0].t += ` <span class="tag">${PAT[MV.pg.pat].n}</span>`; (MV.pats || (MV.pats = [])).push(MV.pg.pat); }
      if (e.pen && !MV.pen && !MV.so) { const ki = si >= 0 ? si : bestKicker(ms ? MV.mst : MV.ost), kn = esc((ms ? MV.mst : MV.ost)[ki].name);
        pkBuild(M, sd, ki, () => penScene(M, { s: sd, ki, res: 'goal', intro: [[`<div class="gb">🅿️</div><div class="gs">페널티킥! · ${kn}</div>`, 'card', 1100], [`<div class="gb">📺</div><div class="gs">VAR 확인 · 파울 인정</div>`, 'save', 1200]] })); } }
    else { lg.forEach(o => out.push(o)); if (e.varOff) { varOverturn(M, e, ms, out, min); } }
  }
  for (const x of M.evx || []) if ((x.min === min || (x.defer && x.min <= min)) && !x.shown) {
    x.shown = true; const team = x.ms ? M.mine : M.opp, nmx = esc(x.p.name);
    if (x.t === 'yc' || x.t === 'rc') { const late = min - x.min >= (x.t === 'rc' ? 5 : 15);   // 카드: 그 선수가 실제로 반칙하는 장면과 함께(맞는 상황이 올 때까지 경고 15분·퇴장 5분까지 미룸)
      if (anim && !MV.over && !MV.skipping) { if (!late && cardWait(M, x)) { x.shown = false; x.defer = true; continue; } const gk0 = sideOf(x.ms ? 'm' : 'o').indexOf(x.p) === 0, r = !gk0 && !x.dead && engineFoul(M, x, x.t === 'rc' ? 'r' : 'y', false); if (r) { cardFx(M, x); MV.log.unshift(cardLine(M, x, MV.min)); cntRaw('cdStage'); } else { x.shown = false; x.defer = true; if (late || gk0 || MV.min >= (MV.etOn ? 114 : 84)) x.dead = true; } }   // 반칙 장면이 끝내 없거나 골키퍼면: 다음 경기 중단(세트피스·골킥·킥오프 대기) 때 항의·시간 지연 카드로
      else { out.push(cardLine(M, x, min)); if (x.t === 'rc') cardFx(M, x, true); } }
    else if (x.t === 'dg') { const why = ({ off: '오프사이드', foul: '공격자 반칙', hand: '핸드볼' })[x.why] || '오프사이드';   // VAR로 취소될 골: 실제 득점 장면(골망) → VAR 판독 → 취소. 장면을 못 만들면 3분까지 미루고, 그래도 안 되면 문구만
      if (anim && !MV.over && dgStage(M, x)) cntRaw('dgStage'); else if (anim && !MV.over && min - x.min < 10) { x.shown = false; x.defer = true; } else out.push({ min, ic: '🚫', cls: 'c', t: `<b>골 취소</b> ${nmx} <span class="dim">${esc(team.name)} · VAR 판독 · ${why}</span>` }); }
    else if (x.t === 'pk' && anim && !MV.over && (MV.pen || MV.so || MV.pg || MV.sp || MV.goalRes || MV.lead) && min - x.min < 30) { x.shown = false; x.defer = true; }   // 다른 장면 중이면 PK 장면을 직접 보여 줄 수 있을 때까지 미룸
    else if (x.t === 'pk') { const gkn = x.gk ? esc(x.gk.name) : '골키퍼'; out.push({ min, ic: '🅿️', cls: 'c', t: `<b>페널티킥 선언</b> <span class="dim">${esc(team.name)} · 박스 안 반칙(VAR 확인)</span>` }); const pkr = { min, ic: x.res === 'miss' ? '❌' : IC.glove, cls: 's', t: x.res === 'miss' ? `${nmx}의 페널티킥 — 골대 밖으로 벗어남` : `<b>페널티킥 선방!</b> ${gkn} <span class="dim">키커 ${nmx}</span>` }; if (!anim || MV.pen || MV.so || MV.pg || MV.sp) out.push(pkr); if (anim) { const sd = x.ms ? 'm' : 'o', stp = x.ms ? MV.mst : MV.ost, idx0 = stp.indexOf(x.p), res = x.res === 'miss' ? (rnd2() < 0.7 ? 'wide' : 'post') : 'save', fin = () => fxShow(res === 'save' ? `<div class="gb">🧤</div><div class="gs">선방!</div>` : `<div class="gb">❌</div><div class="gs">실축!</div>`, 'save', 1200, false);
        if (MV.pen || MV.so || MV.pg || MV.sp) varSeq([[`<div class="gb">🅿️</div><div class="gs">페널티킥! · ${nmx}</div>`, 'card', 1100], [`<div class="gb">📺</div><div class="gs">VAR 확인 · 파울 인정</div>`, 'save', 1300], [res === 'save' ? `<div class="gb">🧤</div><div class="gs">선방!</div>` : `<div class="gb">❌</div><div class="gs">실축!</div>`, 'save', 1300]]);
        else pkBuild(M, sd, idx0 >= 0 ? idx0 : -1, () => penScene(M, { s: sd, ki: idx0 >= 0 ? idx0 : bestKicker(stp), res, intro: [[`<div class="gb">🅿️</div><div class="gs">페널티킥! · ${nmx}</div>`, 'card', 1100], [`<div class="gb">📺</div><div class="gs">VAR 확인 · 파울 인정</div>`, 'save', 1200]], done: () => { fin(); pkr.min = MV.min; MV.log.unshift(pkr); PX.ui.render(); if (!MV.pg && !MV.momentOpen && !MV.lead && !MV.talk) MV.paused = false; } })); } }   // 결과 문구는 차는 순간 이후에
    else if (x.t === 'of') { const ofl = (p) => ({ min, ic: '🚩', cls: '', t: `오프사이드 ${esc(p.name)} <span class="dim">${esc(team.name)}</span>` });   // 맞는 상황(공 소유 + 라인 뒤 동료)에서만 연출, 최대 3분 미룸
      if (anim && !MV.over && !MV.skipping) { const fp = offEngine(M, x, min - x.min >= 8); if (fp) { if (fp !== 'pend') MV.log.unshift(ofl(fp)); cntAdd('ofStage'); } else if (min - x.min < 8) { if (!x.defer) cntAdd('ofDefer'); x.shown = false; x.defer = true; } else cntAdd('ofLogOnly'); } else out.push(ofl(x.p)); }
    else if ((x.t === 'sv' || x.t === 'ch' || x.t === 'pt') && anim && (chanceStart(M, x) || (min - x.min < 5 && !MV.over && (x.shown = false, x.defer = true)) || true)) { /* 공격 장면으로 연출 → 공이 도착하는 순간 문구(다른 장면 중이면 최대 5분 미룸, 그래도 없으면 장면 없는 문구는 띄우지 않음) */ }
    else if (x.t === 'sv') { out.push({ min, ic: IC.glove, cls: 's', t: `<b>슈퍼세이브!</b> ${nmx} <span class="dim">${esc(team.name)}</span>` }); if (anim) fxShow(`<div class="gb">🧤</div><div class="gs">슈퍼세이브</div>`, 'save', 1000, false); }
    else if (x.t === 'ch') { out.push({ min, ic: IC.target, cls: 's', t: `<b>슈팅 기회</b> ${nmx} <span class="dim">${esc(team.name)}</span>` }); if (anim) fxShow(`<div class="gb">🎯</div><div class="gs">슈팅 기회 · ${nmx}</div>`, 'save', 900, false); }
    else if (x.t === 'cn') { const cl = { min, ic: '🚩', cls: '', t: `코너킥 <span class="dim">${esc(team.name)}</span>` }, late = min - x.min >= 6, du = x.ms ? dM_(M) : -dM_(M);   // 공이 그 팀 공격 진영 깊이 있을 때 연출, 최대 2분 미룸
      if (anim && !MV.over && !MV.skipping) { if (canStage() && !MV.act && (late || uOf(MV.ball.x, du) > 62)) { cnStart(M, x, cl); cntAdd('cnStage'); } else if (!late) { x.shown = false; x.defer = true; } else cntAdd('cnLogOnly'); } else out.push(cl); }
    else if (x.t === 'fl') { const fl = { min, ic: '📣', cls: '', t: `파울 ${nmx} <span class="dim">${esc(team.name)}</span>` };   // 파울: 맞는 상황(공 가진 선수·붙어 있는 선수)에서 장면과 함께, 없으면 최대 2분 미룸
      if (anim && !MV.over && !MV.skipping) { const r = engineFoul(M, x, null, min - x.min >= 8); if (r) { fl.t = `파울 ${esc(r.p.name)} <span class="dim">${esc(team.name)}</span>`; fl.min = MV.min; MV.log.unshift(fl); } else if (min - x.min < 8) { if (!x.defer) cntAdd('flDefer'); x.shown = false; x.defer = true; } else cntAdd('flLogOnly'); } else out.push(fl); }
    else if (x.t === 'ij') { out.push({ min, ic: '🩹', cls: 'c', t: `부상 치료 ${nmx} <span class="dim">${esc(team.name)}</span>` }); if (anim) { const idx = (x.ms ? MV.mst : MV.ost).indexOf(x.p); if (idx >= 0) { (MV.frz || (MV.frz = {}))[(x.ms ? 'm' : 'o') + idx] = MV.t + 4; { const pre0 = x.ms ? 'm' : 'o', op0 = x.ms ? 'o' : 'm', me0 = MV.pos[pre0][idx]; let nj = -1, nd0 = 7; (MV.pos[op0] || []).forEach((q, j) => { if (j && q && me0) { const dd = Math.hypot(q.x - me0.x, q.y - me0.y); if (dd < nd0) { nd0 = dd; nj = j; } } }); if (nj >= 0) { MV.slideReq = { s: op0, i: nj, t: MV.t }; lbl('충돌 — 쓰러졌다'); } else lbl('근육 부상으로 쓰러짐'); } } } }
    else if (x.t === 'pt') { out.push({ min, ic: IC.post, cls: 'p', t: `${nmx}의 슛, 골대를 강타!` }); if (anim) fxShow(`<div class="gb">🥅</div><div class="gs">골대 강타!</div>`, 'save', 900, false); }
  }
  for (const o of out.reverse()) MV.log.unshift(o);
  if (anim) { const ch = {}; (M.evx || []).forEach(y => { if ((y.t === 'yc' || y.t === 'rc') && y.defer && !y.shown && !y.dead) { const s0 = y.ms ? 'm' : 'o', ix = sideOf(s0).indexOf(y.p); if (ix > 0) ch[s0 + ix] = 1; } }); MV.chase = ch; }
}
const SPD = [1, 1.5, 2], BASE_MS = 3600;   // 12/05 대표님: 3배 이상은 필요 없음   // 1배속 = 경기 1분에 3.6초(90분 약 5분 30초)
function spdGet() { try { const v = +localStorage.getItem('bfm_spd'); if (SPD.includes(v)) return v; } catch (e) {} return 1; }
function spdMs() { return Math.round(BASE_MS / (S.spd || (S.spd = spdGet()))); }
// 경기 보기: 풀(전체) / 하이라이트(골·결정적 기회·슈퍼세이브·퇴장·내 장면 앞뒤만 정상 속도, 나머지는 빠르게 지나감)
function vmGet() { try { const v = localStorage.getItem('bfm_vm'); if (v === 'full' || v === 'hl' || v === 'key') return v; if (v === 'mine') return 'key'; } catch (e) {} return 'full'; }   // 예전 '내 장면만'은 '중요장면만'으로 이어 씀
function hlKeys(M) {
  const ks = new Set(); M.evMine.concat(M.evOpp).forEach(e => ks.add(e.min)); (M.evx || []).forEach(x => { if (['ch', 'sv', 'pt', 'rc', 'dg', 'pk'].includes(x.t)) ks.add(x.min); }); (M.moments || []).forEach(m => ks.add(m.min));
  return [...ks].sort((a, b) => a - b);
}
function mineKeys(M) { const ks = new Set(); M.evMine.concat(M.evOpp).forEach(e => ks.add(e.min)); (M.moments || []).forEach(m => ks.add(m.min)); return [...ks].sort((a, b) => a - b); }   // 내 장면만: 내 선택 장면 + 골
function keysFor(M) { return S.vm === 'mine' || S.vm === 'key' ? mineKeys(M) : hlKeys(M); }
function hlNear() { if (!MV || !MV.hl) return true; const M = G0().mm; if (M) MV.keys = keysFor(M); const pre = S.vm === 'mine' || S.vm === 'key' ? 2 : 3; return MV.keys.some(k => MV.min >= k - pre && MV.min <= k + 1); }
function hlSync() {
  if (!MV || MV.over || MV.skipping || MV.fast || !MV.timer) return;
  const near = hlNear(), sp = near ? spdMs() : 40; MV.hlFast = !!MV.hl && !near;
  if (sp !== MV.speed) { MV.speed = sp; clearInterval(MV.timer); MV.timer = setInterval(tick, sp); }
}
function lockOrient(mode) { try { const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ScreenOrientation;
  if (P && P.lock) P.lock({ orientation: mode }).catch(() => {});
  else if (screen.orientation && screen.orientation.lock) screen.orientation.lock(mode).catch(() => {}); } catch (e) {} }
// 선발 출전이면 내 캐릭터를 선발 11명에 넣는다(같은 포지션에서 가장 약하고 이벤트와 무관한 선수 자리). 기록 집계는 그대로.
function placeMe(M) {
  if (M.role !== 'start') return; const m = Core.me(); if (!m || MV.mst.some(p => p.me)) return;
  const GRP = { GK: ['GK'], CB: ['CB', 'FB'], FB: ['FB', 'CB'], DM: ['DM', 'CM', 'AM'], CM: ['CM', 'DM', 'AM'], AM: ['AM', 'CM', 'W'], W: ['W', 'AM', 'ST'], ST: ['ST', 'W', 'AM'] }[m.sub] || [m.sub];
  const refd = new Set(); M.evMine.concat(M.evOpp).forEach(e => { refd.add(e.sc); refd.add(e.as); }); (M.evx || []).forEach(x => refd.add(x.p));
  let pick = null; for (const g of GRP) { const pool = MV.mst.map((p, i) => ({ p, i })).filter(o => o.p.sub === g && !o.p.me); if (!pool.length) continue;
    pool.sort((a, b) => (refd.has(a.p) - refd.has(b.p)) || (a.p.ovr - b.p.ovr)); pick = pool[0]; break; }
  if (pick) MV.mst[pick.i] = m; else MV.mst.push(m);
}
// 결과만 보기: 피치 엔진(설정)이면 워커에서 90분을 계산해 내 경기 기록에 넣은 뒤 요약 화면으로. 실패·시간 초과면 예전 방식
let NE_SUM = false;   // 계산 중 두 번 누름 방지
async function neSumGo(md) {
  if (NE_SUM || S.matchOpen) return; NE_SUM = true;
  try { if (engGet() === 'ne') { const g0 = G0(), M = (g0.mm && g0.mm.pm === g0.pendingMine) ? g0.mm : Core.prepareMine(); if (M && !M.ne) { const j = Core.neMineJob(); if (j) { const pm0 = g0.pendingMine; S.modalKind = 'nebusy'; S.modal = '<div class="ttl">경기 계산 중</div><div class="dim">피치 엔진이 22명의 90분을 계산하고 있습니다.' + (j.ko ? ' 비기면 연장전·승부차기까지 계산해 조금 더 걸립니다.' : '') + '</div>'; render(); const t0 = Date.now(), r = await neMineWorker(j); if (r) { try { localStorage.setItem('bfm_netime', String(Date.now() - t0)); } catch (er) {} }   /* 폰에서 걸린 시간(설정 화면에 표시) */ if (S.modalKind === 'nebusy') { S.modal = null; S.modalKind = null; }
      if (G0().mm !== M || G0().pendingMine !== pm0 || S.matchOpen) { NE_SUM = false; render(); return; }   /* 계산하는 동안 다른 경기가 열렸거나 바뀌었으면 결과를 쓰지 않음 */
      if (r) Core.applyMineNE(r); } } } } catch (e) { if (S.modalKind === 'nebusy') { S.modal = null; S.modalKind = null; } }
  NE_SUM = false; if (S.matchOpen) return;
  if (md === 'm') S.mgrGo = true; else S.plGo = true; render(); startMatch(); if (MV && !MV.over) { S.mtab = 'flow'; skipMatch(); }
}
function neMineWorker(j) {
  return new Promise(res => { let w = null, done = false; const fin = (v) => { if (done) return; done = true; try { w && w.terminate(); } catch (e) {} res(v); };
    try { const el = document.getElementById('ne-src'), src = el && el.textContent; if (!src || typeof Worker === 'undefined' || typeof Blob === 'undefined') return fin(null);
      const url = URL.createObjectURL(new Blob([src + '\n;self.onmessage=function(e){var j=e.data;try{self.postMessage({r:NE.runMine(j.home,j.away,j)});}catch(err){self.postMessage({err:String(err&&err.message||err)});}};'], { type: 'application/javascript' }));
      w = new Worker(url); w.onmessage = (e) => fin(e.data && e.data.r ? e.data.r : null); w.onerror = (e) => { try { e.preventDefault(); } catch (er) {} fin(null); }; w.postMessage(j); setTimeout(() => fin(null), j.ko ? 150000 : 90000);   /* 토너먼트는 연장(최대 30분+승부차기)까지 계산하므로 더 기다림 */
    } catch (e) { fin(null); } });
}
// ----- 예전 경기 화면 + 피치 엔진(12/05 대표님 "기존 인터페이스·UI는 최대한 유지해야지, 엔진만 지금 버전이고") -----
// 점수판·입장·경기 흐름·통계·전술·하프타임 지시·감독 패널·종료 카드·2D/3D는 예전 화면 그대로. 선수·공 위치, 점수·득점자·카드·교체·기록은 엔진(engine3)이 정함
const NE_BASE = 1;   // 표기 1·1.5·2배 = 실제 2·2.5·3배(12/05 대표님 세 번째 지시: "기본을 지금 1.5배 속도로, 표기는 1배")
function neRate() { return ((S.spd || 1) + NE_BASE) * ((MV && MV.ne && MV.ne.hlx) || 1); }   // hlx: 하이라이트·중요장면만에서 안 중요한 구간 빨리 감기 배수
function neOn() { return !!(MV && MV.ne); }
function nePl(q) { let src = null; try { src = q.p.me ? Core.me() : G0().players[q.p.id]; } catch (e) {} return Object.assign({}, src || q.p, { sub: q.gk ? 'GK' : q.sub }); }   // 화면용 선수(외모·능력치는 원래 선수, 포지션은 엔진 자리)
function nePid(id) { if (id == null) return null; try { const m0 = Core.me(); if (m0 && m0.id === id) return m0; } catch (e) {} return G0().players[id] || null; }
function neAttach(M, md) {
  const NEm = neMain(); let j = null; try { j = Core.neMineJob(); } catch (e) {} if (!NEm || !j) return false;
  const mi = M.mineHome ? 0 : 1, pl = md === 'p' && j.meIn, j0 = neClone(j); let m = null;   /* j0: 그림자 엔진용 깨끗한 사본(엔진이 선수 정보를 바꾸기 전) */
  try { m = NEm.create(j.home, j.away, { seed: j.seed, neutral: j.neutral, meFrom: j.meFrom, onChoice: pl ? neChoice : null, onHalfTime: neHalf, userTeam: md === 'm' ? mi : undefined, ko: j.ko, agg: j.agg }); } catch (e) { return false; }   /* ko: 토너먼트 동점이면 엔진이 연장전·승부차기(12/05) */   /* 감독 모드: 내 팀 교체·지시는 사람이 */
  m.teams.forEach(t => { const k = t.ti === mi ? 'm' : 'o'; t.col = MV.kit[k][0]; t.col2 = MV.kit[k][1]; t.gkc = MV.kit.gk[k]; });
  const N = MV.ne = { m, mi, md, sx: 100 / (m.L || 105), sy: 64 / (m.W || 68), acc: 0, logN: m.log.length, evN: m.ev.length, pk: [m.teams[0].ps.map(q => q.p), m.teams[1].ps.map(q => q.p)], live: false, auto: false, done: false, evM: [], evO: [], evX: [], half: 1, so: false, job0: j0, pl: !!pl, k: 0, inp: [] }; neHook(N, m);
  MV.mst = m.teams[mi].ps.map(nePl); MV.ost = m.teams[1 - mi].ps.map(nePl); MV.myI = null;
  N.ko = {}; ['m', 'o'].forEach(pre => m.teams[pre === 'm' ? mi : 1 - mi].ps.forEach((q, i) => { N.ko[pre + i] = { x: q.x * N.sx, y: q.y * N.sy }; }));   // 입장 뒤 걸어갈 킥오프 자리
  M.evMine = N.evM; M.evOpp = N.evO; M.evx = N.evX; MV.keys = []; MV.hl = MV.hlFast = MV.fast = false; MV.speed = spdMs(); MV.tsl = 1;   // 점수·카드는 엔진 사건으로 채움(예전 엔진이 미리 만든 결과는 쓰지 않음)
  return true;
}
function neAutoId(m) { const L2 = m.choice.list, pl = Core.mePlan ? Core.mePlan() : null, NEm = neMain(); const it = pl && NEm && NEm.planPick ? NEm.planPick(L2, pl, Math.random) : null; return (it || L2[0]).id; }   /* 12/07 빨리 넘길 때도 정해 둔 비율대로(없으면 기본 선택) */
function neChoice(m, list) { if (!MV || !MV.ne || MV.ne.auto) return; { const pl = Core.mePlan ? Core.mePlan() : null, NEm = neMain(); if (pl && pl.live && NEm && NEm.planPick) { const it = NEm.planPick(list, pl, Math.random); if (it) { MV.momentOpen = { ne: true, list, kind: m.meKind || '', min: m.minute() }; nePick(it.id); if (MV.log[0]) MV.log[0].t = '<b>자동 선택</b> ' + esc(it.n); PX.ui.render(); return; } } }   /* 12/07 관전 중에도 정해 둔 비율대로 자동(설정에서 켰을 때) */ MV.momentOpen = { ne: true, list, kind: m.meKind || '', min: m.minute() }; MV.moT = 10; MV.moFor = MV.momentOpen; try { PX.ui.sfx('click'); } catch (e) {} PX.ui.render(); }
function moOpts(mo) { return mo && mo.ne ? mo.list.map(it => { const n0 = String(it.n).replace(/ ★$/, ''), ix = n0.lastIndexOf(' ('), rq = ix > 0 && n0.endsWith('+)'); return { id: it.id, n: rq ? n0.slice(0, ix) : n0, req: rq ? '능력치 해금 · ' + n0.slice(ix + 2, -1) : '', shown: it.p || 0, fav: !!it.pref }; })   /* 12/07 특별 기술은 해금 능력치를 작은 글씨로 */ : Core.momentOptions(mo); }
function moText(mo) { return mo && mo.ne ? (mo.kind ? esc(mo.kind) : '내 장면') : Core.momentText(mo.kind); }
function nePick(id) { const N = MV.ne, mo = MV.momentOpen; if (!N || !mo) return; const it = mo.list.find(x => String(x.id) === String(id)) || mo.list[0]; MV.momentOpen = null; MV.moFor = null; MV.paused = false; try { if (N.m.choice) N.m.pick(it.id); } catch (e) {} MV.log.unshift({ min: MV.min, ic: IC.target, cls: '', t: `<b>내 선택</b> ${esc(it.n)}` }); PX.ui.render(); }
function neHalf(m) { const M = G0().mm; if (!MV || !MV.ne || !M) return; if (MV.ne.auto) { m.resume(); return; }   // 전반 종료: 예전 화면처럼 하프타임 지시(감독·출전 선수) 뒤 후반
  MV.htDone = true; MV.htWait = true; MV.flipH = true; const [hh, ha] = scoreShown(); MV.log.unshift({ min: 45, ic: '', cls: '', t: `<b>전반 종료</b> ${hh} : ${ha}` });
  PX.ui.sfx('whistleHalf'); fxShow(`<div class="endt">전반 종료</div><div class="ends">${hh} : ${ha}</div>`, 'end', 2200, false);
  if (M.role === 'mgr') { MV.talkDiff = M.mineHome ? hh - ha : ha - hh; MV.talk = Core.mgrTalkInfo(MV.talkDiff); } else if (M.role === 'start' || M.role === 'sub') MV.talk = Core.talkInfo(M.mineHome ? hh - ha : ha - hh); else later(startSecond, 2300);
  PX.ui.render(); }
function neTac(M) { const N = MV && MV.ne; if (!N) return; const t = M.mine.tactic || {}, p = {}; Object.keys(INSTR_L).forEach(k => { if (t[k] != null) p[k] = t[k]; }); const tm = N.m.teams[N.mi]; neInp(N, 'tac', [N.mi, p]); Object.assign(tm.tac, p); }   // 감독 지시 7가지를 엔진 팀에 바로(기록은 화면에서 한 줄만)
function neSub(outId, inId) { const N = MV.ne, tm = N.m.teams[N.mi], oi = tm.ps.findIndex(q => q.p.id === outId), bi = tm.bench.findIndex(p => p.id === inId); if (oi < 0 || bi < 0) return '교체 명단에 없는 선수입니다'; const q = tm.ps[oi]; if (q.red) return '퇴장당한 선수는 바꿀 수 없습니다'; if (!!q.gk !== (tm.bench[bi].sub === 'GK')) return '골키퍼는 골키퍼끼리만 바꿀 수 있습니다'; if (tm.subs >= (N.m.half > 2 ? 6 : 5)) return '교체 한도를 다 썼습니다'; return N.m.substitute(N.mi, oi, bi) ? true : '교체할 수 없습니다'; }
function neAuto() { const N = MV.ne, M = G0().mm; if (!N || N.auto) return; if (MV.intro) { try { introSkip(); } catch (e) {} }   // 자동 진행: 남은 시간을 엔진으로 빠르게(내 선택은 첫 번째, 하프타임 지시는 기본)
  if (MV.talk) { try { if (M.role === 'mgr') Core.mgrTalkPick('calm', 0); else Core.talkPick('follow'); } catch (e) {} MV.talk = null; } MV.htWait = false; if (MV.momentOpen && MV.momentOpen.ne) MV.momentOpen = null;
  if (MV.mgrPanel) { MV.mgrPanel = false; } N.auto = true; N.live = true; MV.skipping = true; MV.paused = false; PX.ui.render(); }
function neCopy(M, rdt) {                                                                     // 엔진 상태 → 화면 상태(100×64, 뒤집지 않음: 방향은 MV.flip으로)
  const N = MV.ne, m = N.m, mi = N.mi, sx = N.sx, sy = N.sy, b = m.ball, own = b.owner, L = m.L || 105, W = m.W || 68, pre = (ti) => ti === mi ? 'm' : 'o', idx = (q) => m.teams[q.ti].ps.indexOf(q);
  MV.flip = m.teams[mi].dir !== (M.mineHome ? 1 : -1); let subCh = false;
  m.teams.forEach(t => { const k = pre(t.ti), arr = MV.pos[k], pk = N.pk[t.ti], st = k === 'm' ? MV.mst : MV.ost;
    t.ps.forEach((q, i) => { if (pk[i] !== q.p) { pk[i] = q.p; st[i] = nePl(q); subCh = true; }
      const tx = q.x * sx, ty = q.y * sy, c = arr[i] || (arr[i] = { x: tx, y: ty, vx: 0, vy: 0 }), dd = Math.hypot(tx - c.x, ty - c.y);
      if (dd > 5) { const v = Math.max(18, 9 * sx * neRate() * (m.restart ? 1 : 1.8)), stp = Math.min(dd, v * rdt); c.vx = (tx - c.x) / dd * v; c.vy = (ty - c.y) / dd * v; c.x += (tx - c.x) / dd * stp; c.y += (ty - c.y) / dd * stp; }   // 엔진이 자리를 옮겨 놓은 경우(하프타임 등) 화면에선 뛰어서 이동
      else if (((N.rsx || 1) > 1 || c.lag) && dd > (c.cap = 9 * sx * neRate() * (m.restart ? 1 : 1.8) * rdt) && rdt > 0) { c.lag = true; c.vx = (tx - c.x) / dd * c.cap / rdt; c.vy = (ty - c.y) / dd * c.cap / rdt; c.x += (tx - c.x) / dd * c.cap; c.y += (ty - c.y) / dd * c.cap; }   // 세트피스 빨리 감기 중엔 화면 선수가 보통 전력질주 속도까지만 움직임(갑자기 휙 정렬되지 않게, 12/05)
      else { c.lag = false; c.x = tx; c.y = ty; c.vx = (q.vx || 0) * sx; c.vy = (q.vy || 0) * sy; }
      if (q.red) MV.red[k + i] = true; else delete MV.red[k + i]; }); });
  if (subCh) { MV.myI = null; try { pitchRedraw(M); } catch (e) {} MV.els = null; }
  { const bx = b.x * sx, by = b.y * sy, gd = Math.hypot(bx - MV.ball.x, by - MV.ball.y);   // 세트피스로 엔진이 공을 지점에 옮겨 놓으면 화면에선 순간이동 대신 굴러가게(예전 화면처럼, 12/05)
    if ((m.restart || m.pen) && !own && (N.bGl || gd > 4) && gd > 0.3 && rdt > 0) { N.bGl = true; const stp = Math.min(gd, Math.max(30, gd * 2.5) * rdt); MV.ball.x += (bx - MV.ball.x) / gd * stp; MV.ball.y += (by - MV.ball.y) / gd * stp; } else { N.bGl = false; MV.ball.x = bx; MV.ball.y = by; } }
  MV.bz = N.bGl ? 0 : Math.min(6, b.z || 0);
  if (m.restart && m.restart !== N.rsSeen) { const rk = m.restart.kind; N.rsSeen = m.restart; if (!N.auto) { if (rk === 'fk') PX.ui.sfx('whistleFoul'); else if (rk === 'throw') lbl('스로인'); else if (rk === 'gk') lbl('골킥'); } }   // 예전 화면처럼 파울 휘슬·스로인·골킥 표시(코너킥·프리킥 표시는 엔진 기록으로 나옴)
  MV.min = Math.min(Math.max(1, m.minute()), 120); MV.fclk = neClk(m); MV.etOn = m.half > 2; MV.tsl = N.auto ? 1 : neRate() * (N.rsx || 1); MV.tsc = 1;   // v45f에서 주석 뒤에 묻혀 안 돌던 줄(12/05 검토에서 발견)
  MV.poss = own ? pre(own.ti) : (b.lastTeam != null ? pre(b.lastTeam) : MV.poss); MV.gkHold = !!(own && own.gk && (own.hands || 0) > m.t);
  let kick = null; const P = b.pass, Sh = b.shot;
  if (Sh && Sh !== N.aS) { N.aS = Sh; const g = m.teams[Sh.by.ti].dir > 0 ? L : 0, tl = (g - b.x) / (b.vx || 1e-3), yl = b.y + b.vy * Math.max(0, tl), zl = (b.z || 0) + (b.vz || 0) * Math.max(0, tl) - 4.9 * Math.max(0, tl) * Math.max(0, tl);
    MV.act = { k: 'shot', s: pre(Sh.by.ti), to: null, tx: g * sx, ty: yl * sy, out: Math.abs(yl - W / 2) < 3.7 && zl < 2.5 ? 'save' : 'wide',   /* 골문 쪽이면 키퍼가 몸을 날림 */ eh: Math.max(0.2, Math.min(2.4, zl)), sty: { head: 'header', curl: 'curve', chip: 'chip', volley: 'volley', power: 'drive' }[Sh.mode] || 'low' }; kick = Sh.by; }
  else if (P && P !== N.aP) { N.aP = P; const r = P.to, tx = P.tx != null ? P.tx : r ? r.x : null, ty = P.ty != null ? P.ty : r ? r.y : null;
    MV.act = { k: 'pass', s: pre(P.from.ti), from: pre(P.from.ti), to: r ? { s: pre(r.ti), i: idx(r) } : null, d0: tx != null ? Math.hypot(tx - P.ox, ty - P.oy) * sx : 10, cross: !!P.ck, hi: !!P.lofted, px: tx != null ? tx * sx : null, py: ty != null ? ty * sy : null }; kick = P.from; }
  else if (!P && !Sh) MV.act = null;
  if (Sh && !Sh.dvShown && !N.auto && Math.abs(b.vx) > 0.5) { const gk = m.teams[1 - Sh.by.ti].ps[0], tl = gk && !gk.red ? (gk.x - b.x) / b.vx : -1;   // 키퍼 반응(12/06 대표님 "평범한 슈팅을 보고만 있어"): 공이 키퍼에 닿기 약 0.3초(경기 시간) 전에 공 가는 쪽으로 몸을 날림(결과는 엔진 그대로)
    if (tl > 0 && tl < (Sh.pk ? 0.5 : 0.32)) {   /* 경기 시간 기준(3D 동작도 경기 배속으로 움직임): 다이빙 0.7초의 한가운데쯤 공이 도착. 페널티킥은 키퍼가 미리 고른 쪽으로 조금 더 일찍 */ Sh.dvShown = 1; const yk = Sh.pk ? W / 2 + (Sh.pkDive || 0) * 2.6 : b.y + b.vy * tl, zk = Math.max(0, (b.z || 0) + (b.vz || 0) * tl - 4.9 * tl * tl);
      if (Sh.pk || (Math.abs(yk - W / 2) < 5.2 && zk < 3)) { MV.gkDive = { s: pre(Sh.by.ti), ds: pre(gk.ti), dy: (yk - gk.y) * sy, eh: Math.min(2.4, zk), t: MV.t || 0 }; N.dvP = Object.assign({ tl }, MV.gkDive); } } }   // 골문 근처로 가는 슛만(크게 빗나가는 공엔 안 날림)
  { const rs = m.restart, D = 1.5;   // 드로인: 예전 화면처럼 두 손으로 머리 위에 들었다가 던짐(3D 자세는 MV.neTh)
    if (rs && rs.kind === 'throw' && rs.taker && Math.hypot(rs.taker.x - b.x, rs.taker.y - b.y) < 1.6) MV.neTh = { type: 'th', s: pre(rs.ti), tk: idx(rs.taker), t: 0, dur: D };
    else if (P && P.kind === 'throw' && m.t - P.t < 0.6) MV.neTh = { type: 'th', s: pre(P.from.ti), tk: idx(P.from), t: D * (0.8 + (m.t - P.t) / 0.6 * 0.2), dur: D };
    else MV.neTh = null; }
  MV.holder = kick ? { s: pre(kick.ti), i: idx(kick) } : own ? { s: pre(own.ti), i: idx(own) } : null;
  if (MV.cele && (own || m.t > MV.cele.until)) MV.cele = null;
  { const A = MV.st.m, B = MV.st.o, s0 = m.stats[mi], s1 = m.stats[1 - mi], ps = m.poss(); [[A, s0, ps[mi]], [B, s1, ps[1 - mi]]].forEach(([d, s2, pp]) => { d.pt = pp; d.sh = s2.sh || 0; d.sot = s2.sot || 0; d.xg = s2.xg || 0; d.pa = s2.pa || 0; d.pm = Math.max(0, (s2.pa || 0) - (s2.pc || 0)); }); }   // 통계 탭: 엔진 기록
  if (MV.min > 0) { const i0 = MV.myI == null ? (MV.myI = MV.mst.findIndex(p => p.me)) : MV.myI, mc = i0 >= 0 && MV.pos.m[i0]; if (mc && !MV.red['m' + i0]) { const uu = uOf(mc.x, dM_(M)); MV.heat[Math.min(5, Math.floor(mc.y / 64 * 6)) * 10 + Math.min(9, Math.max(0, Math.floor(uu / 10)))] += rdt; } }
}
const NE_LBL = ['shot', 'save', 'miss', 'corner', 'fk', 'pk', 'var', 'blk'];
function neEvents(M) {                                                                        // 엔진 사건 → 예전 화면의 점수·경기 흐름 기록(골·도움·카드·교체 형식 그대로)
  const N = MV.ne, m = N.m, mi = N.mi, quiet = N.auto;
  for (; N.evN < m.ev.length; N.evN++) { const e = m.ev[N.evN], ms = e.ti === mi, team = ms ? M.mine : M.opp;
    if (e.k === 'goal') { const sc = nePid(e.og ? e.ogid : e.pid), as = e.og ? null : nePid(e.aid), nm = sc ? sc.name : e.who; (ms ? N.evM : N.evO).push({ min: Math.min(e.min, 120), side: (e.ti === 0 ? M.h : M.a).id, sc, as, pen: !!e.pen, og: !!e.og, ne: true, shown: true });
      MV.log.unshift({ min: e.min, ic: IC.ball, cls: 'g ' + (ms ? 'mine' : 'opp'), t: `<b>골! ${esc(nm)}</b>${e.pen ? ' <span class="tag">PK</span>' : ''}${e.og ? ' <span class="tag">자책골</span>' : ''} <span class="dim">${esc(team.name)}</span>` });
      if (as) MV.log.unshift({ min: e.min, ic: IC.boot, cls: 'a ' + (ms ? 'mine' : 'opp'), t: `도움 ${esc(as.name)}` });
      if (!quiet) { const pr = ms ? 'm' : 'o', ps0 = m.teams[e.ti].ps; let si = e.og ? -1 : ps0.findIndex(q => q.p && q.p.id === e.pid); if (si < 0 && !e.og) si = ps0.findIndex(q => q.name === e.who);   // 득점자는 선수 번호로 찾음
        if (!(si > 0) || MV.red[pr + si]) { let bd = 1e9; si = -1; (MV.pos[pr] || []).forEach((c, j) => { if (!c || !j || MV.red[pr + j]) return; const d = Math.hypot(c.x - MV.ball.x, c.y - MV.ball.y); if (d < bd) { bd = d; si = j; } }); }   // 자책골·키퍼 골·못 찾음: 공에 가장 가까운 필드 선수가 세레머니
        if (si > 0) neCeleStart(N, pr, si, m); PX.ui.sfx('goal'); fxShow(`<div class="gs">골! ${esc(nm)}</div><div class="dim">${esc(team.name)} · ${e.min}분</div>`, 'save', 1800, false); } }
    else if (e.k === 'yc' || e.k === 'red') { const p = nePid(e.pid); if (!p) continue; const x = { min: Math.min(e.min, 120), t: e.k === 'red' ? 'rc' : 'yc', ms, p, second: !!e.second, shown: true }; N.evX.push(x); MV.log.unshift(cardLine(M, x, e.min)); }
    else if (e.k === 'sub' && !(N.md === 'm' && ms)) MV.log.unshift({ min: e.min, ic: IC.swap, cls: '', t: `교체 — ${esc(e.inn)} IN / ${esc(e.out)} OUT <span class="dim">${esc(team.name)}</span>` });
  }
  if (m.half !== N.half) { const [h, a] = m.score; N.half = m.half;   // 연장전(엔진이 직접 치름): 예전 화면과 같은 문구·안내
    if (m.half === 3) { MV.log.unshift({ min: 90, ic: '⏱️', cls: '', t: `<b>90분 종료 ${h} : ${a} — 연장전 돌입</b>` }); if (!quiet) fxShow(`<div class="endt">연장전</div><div class="ends">${h} : ${a} · 30분</div>`, 'end', 2400, false); }
    else if (m.half === 4) MV.log.unshift({ min: 105, ic: '⏸️', cls: '', t: '<b>연장 전반 종료</b> — 연장 후반' }); }
  if (m.so) { const fs0 = m.so.first === mi ? M.mine : M.opp;   // 승부차기: 점수판·기록·한 명씩 결과
    if (!N.so) { N.so = true; MV.so = { plan: null, i: 0, sm: 0, so: 0, ne: true }; const [h, a] = m.score; MV.log.unshift({ min: 120, ic: '🥅', cls: '', t: `<b>연장 종료 ${h} : ${a} — 승부차기</b> <span class="dim">${esc(fs0.name)} 선축</span>` }); if (!quiet) fxShow(`<div class="endt">승부차기</div><div class="ends">${esc(fs0.name)} 선축</div>`, 'end', 1700, false); }
    if (MV.so) { MV.so.sm = m.so.g[mi]; MV.so.so = m.so.g[1 - mi]; } }
  const nL = m.log.length - N.logN; N.logN = m.log.length;
  for (let k = Math.min(nL, 30) - 1; k >= 0; k--) { const l = m.log[k]; if (l && m.so && /^승부차기 \d+번째/.test(l.t)) { const ok = l.k === 'goal', tx = String(l.t).replace(/^승부차기 /, '');   // 승부차기 한 번 찰 때마다
      MV.log.unshift({ min: 120, ic: ok ? '✅' : '❌', cls: '', t: `승부차기 ${esc(tx)}` }); if (!quiet) { PX.ui.sfx(ok ? 'goal' : 'whistle'); fxShow(`<div class="gb">${ok ? '✅' : '❌'}</div><div class="gs">${esc(tx.split(' (')[0])}<br><span class="gsa">승부차기 ${M.mineHome ? MV.so.sm : MV.so.so} : ${M.mineHome ? MV.so.so : MV.so.sm}</span></div>`, ok ? 'goal' : 'save', 1200, false); } continue; }
    if (!l || !l.k || NV_QUIET.includes(l.k) || ['goal', 'sub', 'ht', 'ft', 'ko', 'tac'].includes(l.k) || (l.k === 'ft' && /첫 터치/.test(l.t))) continue;
    MV.log.unshift({ min: l.min, ic: '', cls: '', t: esc(l.t) }); if (!quiet && NE_LBL.includes(l.k)) lbl(String(l.t).replace(/[!.]+$/, '').slice(0, 22)); }
  if (MV.log.length > 160) MV.log.length = 160;
}
function neDraw2D(rdt) {                                                                       // 2D 경기장(SVG) 선수·공 위치
  const els = MV.els || (MV.els = { m: MV.mst.map((_, i) => document.getElementById('m' + i)), o: MV.ost.map((_, i) => document.getElementById('o' + i)) });
  for (const pre of ['m', 'o']) els[pre].forEach((el, i) => { const c = MV.pos[pre][i]; if (!el || !c) return; const sp = Math.hypot(c.vx, c.vy), bob = Math.abs(Math.sin(MV.t * 11 + i * 1.3)) * Math.min(0.6, sp / 25); el.setAttribute('transform', `translate(${c.x.toFixed(2)} ${(c.y - bob).toFixed(2)})`); el.style.opacity = MV.red[pre + i] ? 0.12 : ''; });
  const b = MV.ball, bz = MV.bz || 0, be = document.getElementById('ball'); if (be) be.setAttribute('transform', `translate(${b.x.toFixed(2)} ${(b.y - bz).toFixed(2)}) scale(${(1 + bz * 0.1).toFixed(2)})`);
  const sh = document.getElementById('bsh'); if (sh) sh.setAttribute('transform', `translate(${b.x.toFixed(2)} ${(b.y + 0.9).toFixed(2)})`);
  const ln = document.getElementById('pline'); if (ln) ln.setAttribute('stroke-opacity', '0');
  const lb = document.getElementById('blbl'); if (lb) { if (MV.lbl && MV.lbl.l > 0) { if (lb.textContent !== MV.lbl.t) lb.textContent = MV.lbl.t; lb.setAttribute('transform', `translate(${c01(b.x, 8, 92).toFixed(1)} ${c01(b.y - 4, 5, 60).toFixed(1)})`); lb.setAttribute('opacity', Math.min(1, MV.lbl.l * 2).toFixed(2)); MV.lbl.l -= rdt; } else lb.setAttribute('opacity', '0'); }
}
// 관전 방식(12/06 대표님 "풀경기, 중요장면만, 하이라이트 선택"): 볼 장면이 아니면 빨리 감기(엔진 결과는 같음, 화면만 빠르게)
//  같은 씨앗으로 만든 그림자 엔진을 화면보다 24초 앞서 돌려 골·슈팅·코너킥 등이 언제 나오는지 미리 알고, 그 몇 초 전부터 보통 속도로 보여 줌
//  그림자 엔진은 속도만 정함(경기 결과는 화면 엔진 그대로). 사람 입력(내 선택·교체·지시)은 같은 순간에 그림자에도 넣고, 지난 순간이면 다시 만듦. 두 번 어긋나면 그림자 없이 지금 상황으로만 판단
//  하이라이트: 모든 슈팅·골·코너킥·위험 지역 프리킥·카드·PK·내 선택 / 중요장면만: 골·큰 기회 슈팅(xG 0.15 이상)·가까운 직접 프리킥·퇴장·PK·내 선택
const NE_HLX = 10, NE_LOOK = 24, NE_GAP = 6;
function neClone(o) { try { return typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)); } catch (e) { return null; } }
function neFp(m) { const b = m.ball; return Math.round(b.x * 1000) + ',' + Math.round(b.y * 1000) + ',' + m.score[0] + ',' + m.score[1]; }
function neHook(N, m) {                                                                        // 화면 엔진: 한 걸음마다 번호를 세고, 사람 입력을 기록
  const st0 = m.step; m.step = function () { const r = st0.apply(this, arguments); N.k++;
    const S2 = N.sh; if (S2 && N.k % 20 === 0) { const f = S2.fp.get(N.k); if (f != null) { S2.fp.delete(N.k); if (f !== neFp(m)) { N.shBad = (N.shBad || 0) + 1; N.sh = null; if (N.shBad >= 2) N.shOff = true; } } }
    return r; };
  ['pick', 'substitute', 'setTactic'].forEach(f => { const o = m[f]; if (typeof o === 'function') m[f] = function () { neInp(N, f, [].slice.call(arguments)); return o.apply(this, arguments); }; });
}
function neInp(N, f, a) { if (!N) return; N.inp.push({ k: N.k, f, a: neClone(a) || a }); if (N.sh && N.sh.k > N.k) N.sh = null; }   // 그림자가 이미 지나간 순간이면 다시 만듦
function neShNew(N) { const NEm = neMain(), j = N.job0 && neClone(N.job0); if (!NEm || !j) return null; let s = null;
  try { s = NEm.create(j.home, j.away, { seed: j.seed, neutral: j.neutral, meFrom: j.meFrom, onChoice: N.pl ? () => {} : null, onHalfTime: () => {}, userTeam: N.md === 'm' ? N.mi : undefined, ko: j.ko, agg: j.agg }); } catch (e) { return null; }
  return { m: s, k: 0, li: 0, ev: s.ev.length, rs: null, ch: 0, fp: new Map(), w: { hl: [], key: [] } }; }
function neShScan(S2, m) { const t = m.t, both = (a, b) => { S2.w.hl.push([t - a, t + b]); S2.w.key.push([t - a, t + b]); };
  for (; S2.ev < m.ev.length; S2.ev++) { const e = m.ev[S2.ev];
    if (e.k === 'goal') both(12, 5); else if (e.k === 'red' || e.k === 'varNo') both(4, 5);
    else if (e.k === 'shot') { S2.w.hl.push([t - 8, t + 4]); if ((e.xg || 0) >= 0.15) S2.w.key.push([t - 9, t + 4]); }
    else if (e.k === 'yc') S2.w.hl.push([t - 3, t + 4]); }
  const rs = m.restart; if (rs !== S2.rs) { S2.rs = rs; if (rs && m.teams[rs.ti]) { const L = m.L || 105, u = m.teams[rs.ti].dir > 0 ? m.ball.x / L * 100 : (L - m.ball.x) / L * 100, w = [t, (rs.until || t) + 5];
    if (rs.kind === 'pk') both(0, (rs.until || t) - t + 5); else { if (rs.kind === 'corner' || (rs.kind === 'fk' && u >= 60)) S2.w.hl.push(w); if (rs.kind === 'fk' && rs.direct && u >= 72) S2.w.key.push(w.slice()); } } }
  if (m.choice && !S2.ch) { S2.ch = 1; both(8, 3); } else if (!m.choice) S2.ch = 0;
  if (m.pen && !S2.pen) { S2.pen = 1; both(1, 8); } else if (!m.pen && !m.pkA) S2.pen = 0;   /* 페널티킥: 선언 뒤 도움닫기부터 공이 들어갈 때까지 보여 줌 */
}
function neShRun(N, ms) { if (N.shOff || N.auto) return; let S2 = N.sh; if (!S2) { if ((N.shN = (N.shN || 0) + 1) > 60) { N.shOff = true; return; } S2 = N.sh = neShNew(N); } if (!S2) { N.shOff = true; return; }
  const s = S2.m, t0 = performance.now(), lt = N.m.t;
  try { while (performance.now() - t0 < ms) for (let n = 0; n < 40; n++) {
    while (S2.li < N.inp.length && N.inp[S2.li].k === S2.k) { const x = N.inp[S2.li++]; if (x.f === 'tac') Object.assign(s.teams[x.a[0]].tac, x.a[1]); else if (typeof s[x.f] === 'function') s[x.f].apply(s, x.a); }
    if (S2.li < N.inp.length && N.inp[S2.li].k < S2.k) { N.sh = null; return; }
    if (s.over || s.choice) return; if (s.htWait) s.resume();
    if (S2.k >= N.k && s.t >= lt + NE_LOOK) return;
    s.step(); S2.k++; neShScan(S2, s); if (S2.k % 20 === 0 && S2.k > N.k) S2.fp.set(S2.k, neFp(s)); } } catch (e) { N.shOff = true; N.sh = null; }
}
function neWin(W, t) { let le = -1e9, ns = 1e9; for (const w of W) { if (w[0] <= t) { if (w[1] > le) le = w[1]; } else if (w[0] < ns) ns = w[0]; } return t <= le || (ns - le < NE_GAP && ns - t < NE_GAP); }   // 구간 안이거나, 다음 구간이 곧 이어지면 보통 속도
function neImp(N, m, vm) {                                                                     // 그림자 엔진을 못 쓸 때: 지금 공 위치·상황으로 판단
  const b = m.ball, rs = m.restart, own = b.owner, L = m.L || 105, W = m.W || 68; if (b.shot) return true;
  if (N.hlE == null) N.hlE = 0; for (; N.hlE < m.ev.length; N.hlE++) { const e = m.ev[N.hlE]; if (e.k === 'red' || e.k === 'varNo' || (vm === 'hl' && e.k === 'yc')) N.impUntil = m.t + 5; }
  const ti = rs ? rs.ti : own ? own.ti : b.pass && b.pass.from ? b.pass.from.ti : b.lastTeam; if (ti == null || !m.teams[ti]) return false;
  const u = m.teams[ti].dir > 0 ? b.x / L * 100 : (L - b.x) / L * 100, cy = Math.abs(b.y - W / 2);
  if (rs) return rs.kind === 'corner' || (rs.kind === 'fk' && u >= (vm === 'key' ? 70 : 58));
  if (vm === 'key') return u >= 80 && cy < 24;
  return u >= 66 || !!(own && own.me);
}
function neHl(M, rdt) { const N = MV.ne, m = N.m, vm = S.vm || 'full';
  if (vm === 'full' || N.auto) { N.hlx = 1; MV.hlFast = false; return; }
  neShRun(N, N.sh && N.sh.k < N.k ? 10 : 6); const S2 = N.sh, ok = !!(S2 && !N.shOff && (S2.m.over || S2.m.choice || S2.m.t >= m.t + 6));
  const now = m.so || m.choice || m.htWait || m.over || MV.intro || MV.momentOpen || MV.cele || MV.paused || MV.talk || MV.mgrPanel || m.t < 4 || (m.restart && m.restart.kind === 'pk') || (m.goalPause && m.goalPause - m.t < 5) || !!(m.ball && m.ball.owner && m.ball.owner.rs === 'ko');   /* 12/08 골 뒤 중앙 킥오프(자리 잡는 마지막 5초·킥오프 순간)는 보통 속도로(빨리 감겨 바로 경기 중으로 보이던 문제) */
  if (now || (ok ? neWin(S2.w[vm === 'key' ? 'key' : 'hl'], m.t) : neImp(N, m, vm))) N.impUntil = Math.max(N.impUntil || 0, m.t + (ok && !now ? 0.5 : vm === 'key' ? 2.5 : 3.5));
  if (m.t < (N.impUntil || 0)) N.hlx = 1; else N.hlx = Math.min(NE_HLX, (N.hlx || 1) + rdt * NE_HLX * 1.5);   // 볼 장면은 바로 보통 속도, 빨리 감기는 0.7초에 걸쳐 올림
  MV.hlFast = N.hlx > 1.5; if (MV.hlFast) N.rsx = 1;   // 빨리 감는 동안엔 세트피스 배수를 겹치지 않음(최대 10배)
}
// 골 세레머니·리플레이(12/06 대표님 "골세레머니 다양하게", "골 넣고 골 장면 다시 리플레이"): 화면만 바꿈(엔진 결과·시간은 그대로)
//  골이 나면 엔진을 약 6초 멈추고 득점자는 코너·관중석 쪽으로 달려가 골마다 다른 세레머니, 동료는 달려와 함께 기뻐하고 상대는 멈춰 섬
//  → 골 직전 약 6초를 다시 보여 줌(앞부분은 보통, 마지막 슈팅은 느리게, 화면을 누르면 넘김) → 엔진 다시 진행. 자동 진행 중엔 둘 다 안 함
const NE_CELE = ['arms', 'plane', 'knee', 'jump', 'point', 'flip', 'dance', 'shh'], NE_CELE_T = 6;
function cosCeleFor(s, si) { try { const cz = cosNow(); if (!cz.cele || s !== 'm' || !(isM() || (MV.mst && MV.mst[si] && MV.mst[si].me))) return null; return cz.cele === 'new' ? COS_NEW_CELE[Math.floor(Math.random() * COS_NEW_CELE.length)] : cz.cele; } catch (e) { return null; } }   // 꾸미기 세리머니(산 것만)
function neCeleStart(N, s, si, m) {
  let typ = NE_CELE[Math.floor(Math.random() * NE_CELE.length)]; if (typ === MV.celeLast) typ = NE_CELE[(NE_CELE.indexOf(typ) + 1 + Math.floor(Math.random() * (NE_CELE.length - 1))) % NE_CELE.length]; MV.celeLast = typ;   // 바로 전 골과 같은 세레머니는 피함
  { const ct = cosCeleFor(s, si); if (ct) typ = ct; }   // 꾸미기 세리머니(육성: 내 선수 골, 감독: 우리 팀 골)
  const c = MV.pos[s] && MV.pos[s][si], cx = MV.ball.x > 50 ? 96.5 : 3.5, cy = c && c.y < 32 ? 2.5 : 61.5, far = typ === 'plane' || typ === 'knee' || typ === 'arms';
  let tx = cx, ty = cy; if (c) { const k = far ? 1 : 0.55, dx = (cx - c.x) * k, dy = (cy - c.y) * k, d = Math.hypot(dx, dy), lim = d > 36 ? 36 / d : 1; tx = c.x + dx * lim; ty = c.y + dy * lim; }   // 너무 멀면 36칸(약 4초)까지만 달림
  MV.cele = { s, si, t: 0, until: m.t + 20, typ, tx, ty, ne: true, hold: NE_CELE_T + (typ === 'knee' || typ === 'flip' ? 0.6 : 0) }; MV.act = null; MV.holder = null;
  const F = N.rb || []; N.rpF = F.length > 20 ? F.slice(-58).map(f => ({ b: f.b.slice(), m: f.m.map(q => q && q.slice()), o: f.o.map(q => q && q.slice()), dv: f.dv })) : null; }
function neCeleStep(rdt) { const C = MV.cele, sc = MV.pos[C.s] && MV.pos[C.s][C.si], os = C.s === 'm' ? 'o' : 'm';
  const mv = (c, tx, ty, v) => { tx = clampN(tx, -1.5, 101.5); ty = clampN(ty, -1.5, 65.5); const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d < 0.25) { c.vx = c.vy = 0; return; } const st = Math.min(d, v * rdt); c.vx = dx / d * v; c.vy = dy / d * v; c.x += dx / d * st; c.y += dy / d * st; };
  if (sc) { const d = Math.hypot(C.tx - sc.x, C.ty - sc.y), sl = C.typ === 'knee' && d < 7; if (sl) C.sl = true; mv(sc, C.tx, C.ty, C.sl ? Math.max(1.5, d * 1.4) : 8.5); }   // 슬라이딩은 마지막 7칸을 미끄러지며 멈춤
  (MV.pos[C.s] || []).forEach((c, i) => { if (!c || i === C.si || MV.red[C.s + i]) return;
    if (i === 0 || !sc || Math.hypot(sc.x - c.x, sc.y - c.y) > 50 || C.t < 0.4 + i * 0.06) { c.vx *= Math.max(0, 1 - rdt * 3); c.vy *= Math.max(0, 1 - rdt * 3); c.x += c.vx * rdt; c.y += c.vy * rdt; return; }   // 골키퍼·먼 선수는 제자리에서
    const an = i * 0.9 + 0.4, r0 = 1.5 + (i % 3) * 0.55; mv(c, sc.x + Math.cos(an) * r0, sc.y + Math.sin(an) * r0, 7.8); });   // 동료: 득점자 둘레로 달려옴
  (MV.pos[os] || []).forEach(c => { if (!c) return; c.vx *= Math.max(0, 1 - rdt * 2.5); c.vy *= Math.max(0, 1 - rdt * 2.5); c.x += c.vx * rdt; c.y += c.vy * rdt; }); }   // 상대: 천천히 멈춰 섬
function neRec(N, gdt) {                                                                       // 리플레이용 기록: 경기 시간 0.1초마다 공·선수 위치(최근 9초)
  N.rbT = (N.rbT || 0) + gdt; if (N.rbT < 0.1) return; N.rbT = Math.min(0.1, N.rbT - 0.1);
  const rb = N.rb || (N.rb = []); rb.push({ b: [MV.ball.x, MV.ball.y, MV.bz || 0], m: MV.pos.m.map(c => c ? [c.x, c.y] : null), o: MV.pos.o.map(c => c ? [c.x, c.y] : null), dv: N.dvP || undefined }); N.dvP = null;   /* dv: 키퍼 다이빙(리플레이에서도 같은 동작) */ if (rb.length > 90) rb.shift(); }
function rpWipe() {                                                                            // 리플레이 시작·끝: 중계처럼 띠가 화면을 한 번 쓸고 지나감
  const host = document.querySelector('#match .pwrap') || document.querySelector('#match'); if (!host) return; const w = document.createElement('div'); w.className = 'rpwipe'; w.innerHTML = '<b>딱볼</b><span>REPLAY</span>'; host.appendChild(w); setTimeout(() => { w.remove(); }, 750); }
// 경기 시계(12/06 대표님 "풋볼매니저 시계처럼"): 67:23 처럼 분:초, 추가시간은 45:00 옆에 +1:12
function clkTxt() { const c = MV && MV.fclk; return c ? c.m + (c.a ? ' ' + c.a : '') + (MV.hlFast ? ' · 빨리 감기' : '') : (MV ? MV.min : 0) + "'"; }
function neClk(m) { const f2 = (v) => String(v).padStart(2, '0');
  if (m.so) return { m: '120:00', a: '' }; const base = [0, 45, 90, 105][m.half - 1] || 0, hl = m.half <= 2 ? 45 : 15, c = Math.max(0, Math.floor(m.clock || 0));
  if (c >= hl * 60) { const x = c - hl * 60; return { m: (base + hl) + ':00', a: '+' + Math.floor(x / 60) + ':' + f2(x % 60) }; }
  const t = base * 60 + c; return { m: f2(Math.floor(t / 60)) + ':' + f2(t % 60), a: '' }; }
function neFrame(M) {                                                                          // 매 프레임: 엔진 진행 → 화면 상태 → 기록 → 그림
  const N = MV.ne, m = N.m, rdt = Math.min(0.1, MV.rawE || 0);
  if (M.evMine !== N.evM) M.evMine = N.evM; if (M.evOpp !== N.evO) M.evOpp = N.evO; if (M.evx !== N.evX) M.evx = N.evX;   // 예전 감독 기능이 결과를 다시 계산해 바꿔 놓아도 엔진 기록 유지
  if (m.htWait && !MV.htWait) m.resume(); if (MV.goalRes) MV.goalRes = null;   // 예전 화면의 킥오프 대기 표시는 쓰지 않음
  try { neHl(M, rdt); } catch (e) { N.hlx = 1; MV.hlFast = false; }   // 빨리 감기 계산이 잘못돼도 경기 진행은 그대로
  if (MV.rp && !MV.rp.vx) { const R2 = MV.rp; if (N.auto || MV.over) R2.skip = true; R2.sp = R2.t < R2.f.length - 26 ? 0.9 : 0.4; let on = false; try { on = rpStep(M, rdt); } catch (e) { MV.rp = null; rpTag(null); }   // 골 리플레이 중엔 엔진 멈춤
    if (on) return; MV.paused = !!N.rpPz; MV.rp = null; rpWipe(); }
  if (MV.cele && MV.cele.ne && (N.auto || MV.cele.t >= MV.cele.hold) && !MV.cele.done) { MV.cele.done = true; const F = N.rpF; N.rpF = null; MV.cele = null;   // 세레머니 끝 → 리플레이
    if (F && !N.auto && !MV.over) { const lf = F[F.length - 1]; for (let k = 0; k < 6; k++) F.push(lf); N.rpPz = MV.paused; MV.rp = { f: F, t: 0, sp: 0.9, goal: 1 }; rpWipe(); return; } }
  const celeH = !!(MV.cele && MV.cele.ne && !MV.cele.done);
  try {
    if (N.auto) { const t0 = performance.now(), h0 = m.half, so0 = !!m.so; let n = 0; while (!m.over && (n++ & 255 || performance.now() - t0 < 25)) { if (m.choice) m.pick(neAutoId(m)); if (m.htWait) m.resume(); m.step(); if (m.half !== h0 || !!m.so !== so0) break; } }   /* 연장·승부차기로 넘어가면 한 번 끊어 기록 순서를 맞춤 */   // 한 프레임 25ms까지만(폰에서 화면이 멈추지 않게)
    N.stp = false;
    if (N.auto) {} else if (!(MV.paused || MV.mgrPanel || MV.talk || MV.htWait || MV.momentOpen || celeH) && !m.over && !m.choice && !m.htWait) { const rs = m.restart; N.stp = true;   // 파울·드로인·코너킥·골킥: 키커가 공 앞에 선 뒤 엔진이 기다리는 시간(10~30초)을 화면에선 약 1.2초로 빨리 감음(결과는 같음, 12/05)
      if (rs && rs.taker && !rs.runAt && (rs.stand != null ? rs.stand : Math.hypot(rs.taker.x - m.ball.x, rs.taker.y - m.ball.y) < 1.6)) {   /* 엔진이 키커가 자리에 섰다고 알려 줌(도움닫기 시작하면 보통 속도) */ if (N.rsK !== rs) { N.rsK = rs; N.rsx = Math.max(1, Math.min(6, (rs.until - m.t) / (1.2 * neRate()))); } } else if (m.pen && m.t < m.pen.until - 1.2) { if (N.rsK !== m.pen) { N.rsK = m.pen; N.rsx = Math.max(1, Math.min(6, (m.pen.until - 1.2 - m.t) / (1.2 * neRate()))); } } else { N.rsK = null; N.rsx = 1; }   /* 페널티킥 VAR 대기(40~80초)도 빨리 감고, 도움닫기 직전부터 보통 속도 */
      N.acc += rdt * neRate() * (N.rsx || 1); let n = 0; while (N.acc >= 0.05 && n++ < 400) { m.step(); N.acc -= 0.05; if (m.choice || m.over || m.htWait) { N.acc = 0; break; } if ((N.rsx || 1) > 1 && ((m.restart && m.restart.runAt) || (m.pen && m.t >= m.pen.until - 1.2))) { N.acc = 0; N.rsx = 1; break; } } }   /* 빨리 감던 중 도움닫기가 시작되면 거기서 멈춤(도움닫기는 보통 속도로) */
    const gdt = rdt * (N.auto ? 1 : neRate() * (N.rsx || 1)); MV.t += gdt; if (celeH) neCeleStep(rdt); else { neCopy(M, rdt); if (N.stp) neRec(N, gdt); } neEvents(M); neDraw2D(rdt); { const ce = document.getElementById('mclk'), ct = clkTxt(); if (ce && ce.textContent !== ct) ce.textContent = ct; }   // 경기 시계는 초 단위로 바로 고침
  } catch (e) { N.err = String(e && e.message || e); N.errN = (N.errN || 0) + 1; if (N.errN === 30) toast('경기 진행 중 오류가 났어요 · 나가기 후 다시 시작해 주세요', 4000); }
  try { refStep(M, rdt); } catch (e) {}
  if (MV.cele) MV.cele.t += rdt;
  if (MV.momentOpen && MV.momentOpen.ne && !N.auto) { MV.moT = (MV.moT == null ? 10 : MV.moT) - rdt; const v = String(Math.max(0, Math.ceil(MV.moT))); ['mvt', 'mvt2'].forEach(id => { const te = document.getElementById(id); if (te && te.textContent !== v) te.textContent = v; });
    if (MV.moT <= 0) { const L2 = MV.momentOpen.list; PX.ui.toast('시간 초과 — 무작위 선택'); nePick(L2[Math.floor(Math.random() * L2.length)].id); } }   // 예전 화면처럼 10초 안에 고르기
  if (m.over && !N.done) { N.done = true; neFinish(M); return; }
  const key = MV.min + '|' + N.logN + '|' + N.evN + '|' + !!MV.momentOpen + '|' + !!MV.talk; if (key !== N.rk) { N.rk = key; PX.ui.render(); }   // 점수판·시간·기록은 바뀔 때만 다시 그림
}
function neFinish(M) {                                                                         // 경기 끝: 엔진 결과를 기록(득점자·도움·카드·평점·MVP) → 예전 종료 화면(토너먼트 연장·승부차기도 엔진 결과)
  const N = MV.ne, m = N.m; N.live = false; MV.tsl = 1; let r = null; try { r = neMain().resultOf(m); } catch (e) { r = null; }
  if (!r || !Core.applyMineNE(r)) { toast('경기 결과를 정리하지 못했어요 · 경기 전으로 돌아갑니다', 3500); exitMatch(); return; }
  [M.evMine, M.evOpp, M.evx].forEach(l => (l || []).forEach(e => { e.shown = true; })); N.evM = M.evMine; N.evO = M.evOpp; N.evX = M.evx;
  MV.momentOpen = null; MV.talk = null; MV.htWait = false; MV.cele = null; MV.act = null; MV.etOn = m.half > 2; MV.min = MV.etOn ? 120 : Math.min(MV.min, 90); MV.skipping = true;   /* 연장을 엔진이 치렀으면 120분 그대로(예전 무작위 연장을 다시 하지 않음) */
  const xs = M.xt && M.xt.ne && M.xt.so; MV.so = xs ? { plan: null, i: 0, sm: xs.sm, so: xs.so, ne: true } : null;
  if (xs) MV.log.unshift({ min: 120, ic: '🏆', cls: '', t: `<b>승부차기 ${M.mineHome ? xs.sm : xs.so} : ${M.mineHome ? xs.so : xs.sm}</b> — ${esc(xs.sm > xs.so ? M.mine.name : M.opp.name)} 승리` });
  skipMatch(); PX.ui.render();
}
// ----- 실시간 관전: 피치 엔진(engine3) 상태를 그대로 그림 (12/04 "엔진 3으로 가" 3단계) — 결과는 화면이 아니라 엔진이 정함 -----
let NEV = null, NE_MAIN = null;
function neMain() { if (NE_MAIN) return NE_MAIN; try { const el = document.getElementById('ne-src'); if (!el) return null; const g = {}; new Function('globalThis', 'module', el.textContent)(g, undefined); NE_MAIN = g.NE || null; } catch (e) { NE_MAIN = null; } return NE_MAIN; }
const NEV_SP = [1, 1.5, 2], NEV_BASE = 1.5;   // 관전 속도(12/05 대표님: 1배가 너무 느림 → 예전 1.5배를 새 1배로, 3배 이상은 필요 없음). 새 1배 = 90분을 60분에, 2배 = 30분. 빨리 넘기려면 '결과까지'
function nevSpd() { try { const v = +localStorage.getItem('bfm_nevspd2'); return NEV_SP.includes(v) ? v : 1; } catch (e) { return 1; } }
function nevRate() { return NEV ? NEV.spd * NEV_BASE : NEV_BASE; }   // 실제 진행 배율(엔진 시간 / 실제 시간)
// ----- 관전 입장 연출(12/05 대표님 "입장 화면 사라짐"): 터널 → 한 줄 정렬 → 원정팀 악수 행렬 → 포메이션 → 휘슬. 화면 좌표(100×64) 대본대로 움직이고 그동안 엔진은 멈춤 -----
function nevXY(N, f) { const m = N.m, sx = 100 / (m.L || 105), sy = 64 / (m.W || 68); return { gx: x => f > 0 ? x * sx : 100 - x * sx, gy: y => f > 0 ? y * sy : 64 - y * sy, ex: x => (f > 0 ? x : 100 - x) / sx, ey: y => (f > 0 ? y : 64 - y) / sy }; }
function nevPl(pts, t, v0) { for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j], v = b.v || v0, d = Math.hypot(b.x - a.x, b.y - a.y), dur = d / v, last = j === pts.length - 1; if (t <= dur || last) { const k = dur > 0 ? Math.min(1, t / dur) : 1; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, vx: t < dur ? (b.x - a.x) / d * v : 0, vy: t < dur ? (b.y - a.y) / d * v : 0, end: !(t < dur) }; } t -= dur; } return { x: pts[0].x, y: pts[0].y, vx: 0, vy: 0, end: true }; }   // 꺾은선 경로를 t초 동안 간 지점(구간마다 속도 v를 따로 줄 수 있음)
function nevIntroInit() {
  const N = NEV, m = N.m, M = N.M, f = m.teams[N.mi].dir === (M.mineHome ? 1 : -1) ? 1 : -1, C = nevXY(N, f), I = { ph: 'walk', t: 0, f, C, P: {}, Q: {}, seg: null, KT: {} }; N.intro = I;
  const homeP = M.mineHome ? 'm' : 'o', awayP = homeP === 'm' ? 'o' : 'm', X0 = 19, SP = 2.5, Y = 44, tm = (pre) => m.teams[pre === 'm' ? N.mi : 1 - N.mi]; Object.assign(I, { homeP, awayP, Y, slot: {} });
  ['m', 'o'].forEach(pre => tm(pre).ps.forEach((q, i) => { I.KT[pre + i] = { x: C.gx(q.x), y: C.gy(q.y) }; I.slot[pre + i] = { x: X0 + (pre === homeP ? i : 14 + i) * SP, y: Y }; }));   // 킥오프 자리 = 엔진이 정한 처음 위치
  const paths = {};
  [[homeP, 48.6, X0 + 10 * SP], [awayP, 51.4, X0 + 14 * SP]].forEach(([pre, fx, wp]) => { const ord = tm(pre).ps.map((q, i) => i).sort((a, b) => Math.abs(I.slot[pre + b].x - wp) - Math.abs(I.slot[pre + a].x - wp));   // 멀리 갈 선수가 맨 앞에서 나옴(겹치지 않게 한 줄)
    ord.forEach((i, r) => { paths[pre + i] = [{ x: fx, y: 67 + r * 1.6 }, { x: wp, y: Y }, I.slot[pre + i]]; }); });
  const rq = { r0: [{ x: 50, y: 65.4 }, { x: X0 + 12 * SP, y: Y }], r1: [{ x: 49.2, y: 65.2 }, { x: X0 + 11 * SP, y: Y }], r2: [{ x: 50.8, y: 65.2 }, { x: X0 + 13 * SP, y: Y }] };   // 심판 3명이 앞장서서
  nevSeg(I, paths, rq, 3.2); nevIntroTick(0);
}
function nevSeg(I, paths, rq, v) { I.seg = { t0: I.t, v, paths, rq }; }
function nevIntroTick(dt) {
  const N = NEV, I = N && N.intro; if (!I) return; I.t += dt; const S2 = I.seg; let done = true;
  if (S2) { const tt = I.t - S2.t0; [[S2.paths, I.P], [S2.rq, I.Q]].forEach(([ps, out]) => { for (const k in ps) { const p = nevPl(ps[k], tt, S2.v); out[k] = { x: p.x, y: p.y, vx: p.vx, vy: p.vy }; if (!p.end) done = false; } });
    for (const k in I.P) if (!S2.paths[k]) { I.P[k].vx = 0; I.P[k].vy = 0; } }
  if (!done) return;
  const M = N.M, cur = (k) => ({ x: I.P[k].x, y: I.P[k].y });
  if (I.ph === 'walk') { I.ph = 'line'; I.seg = null; I.lt = I.t; nevFlash(`${N.M.h.name}  VS  ${N.M.a.name}`); }
  else if (I.ph === 'line') { if (I.t - I.lt < 3.4) return; I.ph = 'shake'; const paths = {}, yF = I.Y + 1.9;   // 원정팀이 홈팀·심판 앞을 한 줄로 지나가며 악수
    for (const k in I.slot) if (k[0] === I.awayP) paths[k] = [cur(k), { x: I.slot[k].x, y: yF }, { x: 16, y: yF }, Object.assign({ v: 6 }, I.KT[k])]; nevSeg(I, paths, {}, 4); }   // 다 지나가면 각자 킥오프 자리로(한 점에 몰리지 않게)
  else if (I.ph === 'shake') { I.ph = 'form'; const paths = {}; for (const k in I.KT) if (I.P[k]) paths[k] = [cur(k), I.KT[k]];   // 모두 킥오프 자리로
    let d = 1; try { d = dM_(M); } catch (e) {} const q = (k) => ({ x: I.Q[k].x, y: I.Q[k].y });
    nevSeg(I, paths, { r0: [q('r0'), { x: 50 - d * 6, y: 40 }], r1: [q('r1'), { x: 50, y: 64.2 }], r2: [q('r2'), { x: 50, y: -.2 }] }, 6); }
  else if (I.ph === 'form') { I.ph = 'ready'; I.seg = null; I.rt = I.t; }
  else if (I.ph === 'ready' && I.t - I.rt > 0.6) nevIntroEnd(false);
}
function nevIntroEnd(quiet) { const N = NEV; if (!N || !N.intro) return; N.intro = null; N.ctl = ''; if (N.mv) { N.mv.intro = null; delete N.mv.ref.a1y; delete N.mv.ref.a2y; } if (!quiet) { try { PX.ui.sfx('whistle'); } catch (e) {} nevFlash('킥오프'); } }
function nevGo(md) {                                               // 관전: 예전 경기 화면을 그대로 쓰고 엔진만 피치 엔진(12/05 대표님 "기존 UI는 최대한 유지, 엔진만 지금 버전")
  if (NE_SUM || S.matchOpen) return; { const NEm = neMain(), g0 = G0(), M = (g0.mm && g0.mm.pm === g0.pendingMine) ? g0.mm : Core.prepareMine(); let ok = false; try { ok = !!(NEm && M && !M.ne && Core.neMineJob()); } catch (e) {} S.neLive = ok ? md : null; if (md === 'm') S.mgrGo = true; else S.plGo = true; render(); startMatch(); return; }
  const NEm = neMain(), g0 = G0();
  const old = () => { if (md === 'm') S.mgrGo = true; else S.plGo = true; render(); startMatch(); };   // 피치 엔진을 못 쓰면 예전 방식 화면
  const M = (g0.mm && g0.mm.pm === g0.pendingMine) ? g0.mm : Core.prepareMine(); if (!NEm || !M || M.ne) return old();
  const j = Core.neMineJob(); if (!j) return old();
  const mi = M.mineHome ? 0 : 1, pl = md === 'p' && j.meIn, K = pickKits(M, pickPitch(M));   /* 2D·3D 같은 유니폼 */
  let m = null; try { m = NEm.create(j.home, j.away, { seed: j.seed, neutral: j.neutral, meFrom: j.meFrom, onChoice: pl ? nevChoice : null, userTeam: md === 'm' ? mi : undefined });   /* 감독 모드: 내 팀 교체·지시는 사람이(AI 감독이 대신하지 않음) */ } catch (e) { return old(); }
  m.teams.forEach(t => { const k = t.ti === mi ? K.m : K.o; t.col = k[0]; t.col2 = k[1]; t.gkc = t.ti === mi ? K.gk.m : K.gk.o; });
  const PT = pickPitch(M); NEV = { m, M, md, mi, pl, K, PT, gl: typeof V3D !== 'undefined' && V3D.glOK(), v3: nev3dPref(), no3d: false, mv: null, pm0: g0.pendingMine, spd: nevSpd(), paused: false, auto: false, last: 0, acc: 0, raf: 0, ov: null, so: null, si: null, sc: '', lg: '', ctl: '', fin: false, flash: null, cw: 0, ch: 0 };
  render(); S.matchOpen = true; const mt = $('#match'); mt.innerHTML = nevHTML();   /* 경기 준비 창을 먼저 닫음 */ mt.classList.add('on', 'nev'); lockOrient('landscape');
  $('#nevw').addEventListener('click', nevClick); try { nevIntroInit(); } catch (e) { NEV.intro = null; PX.ui.sfx('whistle'); } nev3dSync(); NEV.raf = requestAnimationFrame(nevLoop);
}
function nev3dSync() { const N = NEV; if (!N) return; if (!N.gl) N.no3d = true;   /* WebGL이 없는 폰은 처음부터 2D */
  try { if (N.v3 && !N.no3d) { nevMV(); V3D.sync(); } else if (typeof V3D !== 'undefined') V3D.stop(); } catch (e) { nev3dOff(); } N.cw = 0;
}
function nevHTML() { const N = NEV, M = N.M; return `<div id="nevw" class="nevw"><div class="nvh"><span class="nvt">${esc(M.h.name)}</span><span class="nvsc" id="nvsc">0 : 0</span><span class="nvt">${esc(M.a.name)}</span><span class="nvck" id="nvck">1'</span></div>
  <div class="nvb"><div class="nvp" id="nvp"><div class="pwrap nvpw"><canvas id="nvc"></canvas></div><div class="nvfl" id="nvfl"></div></div><div class="nvs"><div class="nvlog" id="nvlog"></div><div class="nvctl" id="nvctl"></div></div></div><div class="nvov" id="nvov"></div></div>`; }
function nevChoice(m, list) { if (!NEV || NEV.auto) return; NEV.ov = 'ch'; nevOv(); try { PX.ui.sfx('click'); } catch (e) {} }
function nevLoop(ts) {
  const N = NEV; if (!N) return; const m = N.m; if (!N.last) N.last = ts; const dt = Math.min(0.1, (ts - N.last) / 1000); N.last = ts;
  try {
    if (N.auto) { nevIntroEnd(true); let n = 0; while (!m.over && n++ < 2000) { if (m.choice) m.pick(neAutoId(m)); m.step(); } }   // 남은 시간 빠르게(내 선택 장면은 엔진이 고른 첫 선택)
    else if (N.intro) { if (!N.paused && !N.ov) nevIntroTick(dt * nevRate()); }   // 입장 중엔 엔진 멈춤
    else if (!N.paused && !N.ov && !m.over && !m.choice) { N.acc += dt * nevRate(); let n = 0; while (N.acc >= 0.05 && n++ < 4000) { m.step(); N.acc -= 0.05; if (m.choice || m.over) { N.acc = 0; break; } } }
    if (N.v3 && !N.no3d) nevMV(); else nevDraw(); nevDom();
  } catch (e) { N.err = String(e && e.message || e); N.errN = (N.errN || 0) + 1; if (N.errN === 30) toast('경기 진행 중 오류가 났어요 · 나가기 후 다시 시작해 주세요', 4000); }
  if (m.over && !N.fin) { N.fin = true; PX.ui.sfx('whistleEnd'); setTimeout(nevFinish, N.auto ? 200 : 1600); }
  N.raf = requestAnimationFrame(nevLoop);
}
function nevDraw() {
  const N = NEV, m = N.m, box = $('#nvp'), cv = $('#nvc'); if (!box || !cv) return; if (N.v3 && !N.no3d) return; const L = m.L || 105, W = m.W || 68;
  const bw = box.clientWidth, bh = box.clientHeight; if (bw < 10 || bh < 10) return; const hor = bw >= bh * 0.9, aspect = hor ? L / W : W / L;
  let w = bw, h = w / aspect; if (h > bh) { h = bh; w = h * aspect; } const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (N.cw !== Math.round(w) || N.ch !== Math.round(h)) { N.cw = Math.round(w); N.ch = Math.round(h); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = N.cw + 'px'; cv.style.height = N.ch + 'px'; }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); const s = hor ? w / L : w / W, up = m.teams[N.mi].dir > 0;   // 내 팀이 늘 오른쪽(세로면 위쪽)으로 공격
  const P = (x, y) => hor ? (up ? [x * s, y * s] : [(L - x) * s, (W - y) * s]) : (up ? [y * s, (L - x) * s] : [(W - y) * s, x * s]);
  c.fillStyle = '#1f5a30'; c.fillRect(0, 0, w, h); c.fillStyle = '#23633a'; for (let i = 0; i < 10; i += 2) { const [x0, y0] = P(i * L / 10, 0), [x1, y1] = P((i + 1) * L / 10, W); c.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; const rect = (x0, y0, x1, y1) => { const [a0, b0] = P(x0, y0), [a1, b1] = P(x1, y1); c.strokeRect(Math.min(a0, a1), Math.min(b0, b1), Math.abs(a1 - a0), Math.abs(b1 - b0)); };
  rect(0, 0, L, W); { const [a0, b0] = P(L / 2, 0), [a1, b1] = P(L / 2, W); c.beginPath(); c.moveTo(a0, b0); c.lineTo(a1, b1); c.stroke(); const [cx0, cy0] = P(L / 2, W / 2); c.beginPath(); c.arc(cx0, cy0, 9.15 * s, 0, 7); c.stroke(); }
  rect(0, W / 2 - 20.16, 16.5, W / 2 + 20.16); rect(L - 16.5, W / 2 - 20.16, L, W / 2 + 20.16); rect(0, W / 2 - 9.16, 5.5, W / 2 + 9.16); rect(L - 5.5, W / 2 - 9.16, L, W / 2 + 9.16);
  c.fillStyle = '#fff'; [[-1.2, 0], [L, L + 1.2]].forEach(([x0, x1]) => { const [a0, b0] = P(x0, W / 2 - 3.66), [a1, b1] = P(x1, W / 2 + 3.66); c.fillRect(Math.min(a0, a1), Math.min(b0, b1), Math.abs(a1 - a0), Math.abs(b1 - b0)); });
  const r = Math.max(5, 1.15 * s), b = m.ball, own = b.owner;
  const IN = N.intro; m.teams.forEach(t => t.ps.forEach((q, i) => { if (q.red) return; const ip = IN && IN.P[(t.ti === N.mi ? 'm' : 'o') + i], [x, y] = ip ? P(IN.C.ex(ip.x), IN.C.ey(ip.y)) : P(q.x, q.y);   /* 입장 중엔 대본 위치 */ c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = q.gk ? t.gkc : t.col; c.fill(); c.lineWidth = q.me ? 3 : 1.5; c.strokeStyle = q.me ? '#FFE45C' : (t.col2 || '#fff'); c.stroke();
    if (q.me || own === q) { c.font = `bold ${Math.max(10, Math.round(r * 1.5))}px 'Noto Sans KR',system-ui,sans-serif`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.65)'; const nm = q.name.split(' ').slice(-1)[0]; c.strokeText(nm, x, y - r - 3); c.fillStyle = q.me ? '#FFE45C' : '#fff'; c.fillText(nm, x, y - r - 3); } }));
  { const [x, y] = P(b.x, b.y), z = b.z || 0; if (z > 0.3) { c.beginPath(); c.arc(x, y, r * 0.45, 0, 7); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill(); } c.beginPath(); c.arc(x, y - z * s * 0.5, r * 0.55 + z * 0.25, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#000'; c.stroke(); }
}
function nev3dPref() { try { return localStorage.getItem('bfm_nev3d') !== '0'; } catch (e) { return true; } }   // 관전 그림: 3D(기본)·2D
function mvNow() { return NEV ? (NEV.v3 && !NEV.no3d ? NEV.mv : null) : MV; }                          // 3D 화면(V3D)이 그릴 상태: 관전 중이면 피치 엔진에서 만든 상태, 아니면 예전 경기 화면 상태
function nev3dOff(msg) { const N = NEV; if (!N) return; N.no3d = true; N.ctl = ''; N.cw = 0; try { toast(msg || '3D 화면을 쓸 수 없어 2D로 보여줍니다', 3000); } catch (e) {} }
function nevMV() {                                                   // 피치 엔진 좌표(105×68m, 절대 좌표) → 3D 화면 좌표(100×64, 내 팀 'm'이 dM_ 방향으로 공격)
  const N = NEV, m = N.m, M = N.M, L = m.L || 105, W = m.W || 68, mi = N.mi, b = m.ball, own = b.owner;
  const f = m.teams[mi].dir === (M.mineHome ? 1 : -1) ? 1 : -1, sx = 100 / L, sy = 64 / W, gx = (x) => f > 0 ? x * sx : 100 - x * sx, gy = (y) => f > 0 ? y * sy : 64 - y * sy;
  const V = N.mv || (N.mv = { nev: true, pos: { m: [], o: [] }, mst: [], ost: [], red: {}, ball: { x: 50, y: 32 }, bz: 0, kit: N.K, pitch: N.PT, ref: { x: 44, y: 40, a1: 50, a2: 50 }, log: [], intro: null, act: null, holder: null });
  const pre = (ti) => ti === mi ? 'm' : 'o', idx = (q) => m.teams[q.ti].ps.indexOf(q);
  N.pc = N.pc || new Map(); const pOf = (q) => { let o = N.pc.get(q.p); if (!o) { let src = null; try { src = q.p.me ? Core.me() : G0().players[q.p.id]; } catch (e) {} o = Object.assign({}, q.p, { sub: q.gk ? 'GK' : q.sub, look: src && src.look, mix: src && src.mix }); N.pc.set(q.p, o); } return o; };   /* 꾸민 외모·혼혈 피부색은 원래 선수 정보에서 */
  m.teams.forEach(t => { const k = pre(t.ti), arr = V.pos[k], st = k === 'm' ? V.mst : V.ost; st.length = t.ps.length;
    t.ps.forEach((q, i) => { st[i] = pOf(q); const c = arr[i] || (arr[i] = {}); c.x = gx(q.x); c.y = gy(q.y); c.vx = (q.vx || 0) * sx * f; c.vy = (q.vy || 0) * sy * f; if (q.red) V.red[k + i] = true; else delete V.red[k + i]; }); });
  V.ball.x = gx(b.x); V.ball.y = gy(b.y); V.bz = b.z || 0; V.t = m.t; V.min = Math.min(m.minute(), 120); V.etOn = m.half > 2; V.over = m.over; V.sc = m.score.slice(); V.tsc = N.auto ? 50 : Math.max(1, nevRate() / 4); V.tsl = N.auto ? 1 : nevRate();
  V.poss = own ? pre(own.ti) : (b.lastTeam != null ? pre(b.lastTeam) : V.poss); V.gkHold = !!(own && own.gk && (own.hands || 0) > m.t);
  // 차는 순간: 새 패스·슛 → act(차는 동작·키퍼 다이빙), 차는 선수를 그 프레임의 holder로
  let kick = null; const P = b.pass, Sh = b.shot;
  if (Sh && Sh !== N.aS) { N.aS = Sh; const tm = m.teams[Sh.by.ti], g = tm.dir > 0 ? L : 0, tl = (g - b.x) / (b.vx || 1e-3), yl = b.y + b.vy * Math.max(0, tl), zl = (b.z || 0) + (b.vz || 0) * Math.max(0, tl) - 4.9 * Math.max(0, tl) * Math.max(0, tl);
    V.act = { k: 'shot', s: pre(Sh.by.ti), to: null, tx: gx(g), ty: gy(yl), out: Math.abs(yl - W / 2) < 3.7 && zl < 2.5 ? 'save' : 'wide',   /* 골문 쪽이면 키퍼가 몸을 날림 */ eh: Math.max(0.2, Math.min(2.4, zl)), sty: { head: 'header', curl: 'curve', chip: 'chip', volley: 'volley', power: 'drive' }[Sh.mode] || 'low' }; kick = Sh.by; }
  else if (P && P !== N.aP) { N.aP = P; const r = P.to, tx = P.tx != null ? P.tx : r ? r.x : null, ty = P.ty != null ? P.ty : r ? r.y : null;   /* 헤딩 떨궈주기 패스는 목표 좌표가 없음 → 받는 선수 위치(없으면 방향 고정 안 함) */
    V.act = { k: 'pass', s: pre(P.from.ti), from: pre(P.from.ti), to: r ? { s: pre(r.ti), i: idx(r) } : null, d0: tx != null ? Math.hypot(tx - P.ox, ty - P.oy) * sx : 10, cross: !!P.ck, hi: !!P.lofted, px: tx != null ? gx(tx) : null, py: ty != null ? gy(ty) : null }; kick = P.from; }
  else if (!P && !Sh) V.act = null;
  V.holder = kick ? { s: pre(kick.ti), i: idx(kick) } : own ? { s: pre(own.ti), i: idx(own) } : null;
  // 골 세리머니: 골 뒤 재개 전까지 넣은 팀이 기뻐함(득점자 근처 카메라)
  const gs = m.score[0] + m.score[1]; if (gs !== N.gs0) { N.gs0 = gs; const e = m.ev.filter(x => x.k === 'goal').pop(); if (e) { const si = m.teams[e.ti].ps.findIndex(q => q.name === e.who); N.cel = { s: pre(e.ti), si: si > 0 ? si : 9, until: m.t + 25 }; } }
  V.cele = N.cel && m.t < N.cel.until && !own ? N.cel : null;
  // 심판: 공을 비스듬히 뒤따름, 부심은 양쪽 터치라인에서 자기 쪽 반만
  { const R2 = V.ref, k = 0.08; R2.x += (Math.max(8, Math.min(92, V.ball.x - 7)) - R2.x) * k; R2.y += (Math.max(6, Math.min(58, V.ball.y + (V.ball.y < 32 ? 9 : -9))) - R2.y) * k; R2.a1 += (Math.max(50, Math.min(95, V.ball.x)) - R2.a1) * k; R2.a2 += (Math.max(5, Math.min(50, V.ball.x)) - R2.a2) * k; }
  { const lg = m.log.find(l => l.k && !NV_QUIET.includes(l.k) && !(l.k === 'ft' && /첫 터치/.test(l.t))); if (lg && (!V.log[0] || V.log[0].src !== lg)) V.log = [{ src: lg, min: lg.min, t: esc(lg.t) }]; }
  if (N.intro) { const I = N.intro; V.intro = I; V.act = null; V.holder = null; V.cele = null; V.ball.x = 50; V.ball.y = 32; V.bz = 0; V.min = 0;   // 입장 중: 대본 위치로 덮어씀(공은 중앙에 놓임)
    for (const k in I.P) { const p = I.P[k], c = V.pos[k[0]][+k.slice(1)]; if (c) { c.x = p.x; c.y = p.y; c.vx = p.vx; c.vy = p.vy; } }
    const Q = I.Q; if (Q.r0) Object.assign(V.ref, { x: Q.r0.x, y: Q.r0.y, a1: Q.r1.x, a1y: Q.r1.y, a2: Q.r2.x, a2y: Q.r2.y }); } else if (V.intro) { V.intro = null; delete V.ref.a1y; delete V.ref.a2y; }
}
const NV_QUIET = ['int', 'drib', 'clr', 'blk', 'play', 'loose', 'claim', 'through', 'tackle', 'low', 'lay', 'cr', 'clear', 'adv', 'head'];   // 기록 창에 안 띄우는 잔 장면(가로채기·드리블·걷어내기 등)
function nevDom() {
  { const w = $('#nevw'); if (w) w.classList.toggle('nar', w.clientWidth < 600); }   /* 좁은 화면이면 경기장 위·기록 아래 */
  const N = NEV, m = N.m; const sc = `${m.score[0]} : ${m.score[1]}`; if (sc !== N.sc) { const first = !N.sc; N.sc = sc; const el = $('#nvsc'); if (el) el.textContent = sc; if (!first) { const g = m.log.find(l => l.k === 'goal'); nevFlash(g ? g.t : '골!'); try { PX.ui.sfx('goal'); } catch (e) {} } }
  const ck = $('#nvck'); if (ck) ck.textContent = N.intro ? '입장' : m.over ? '경기 종료' : (m.clockStr ? m.clockStr() : m.minute() + "'");
  const top = m.log[0], key = m.log.length + '|' + (top ? top.t : ''); if (key !== N.lg) { N.lg = key; const el = $('#nvlog'); if (el) el.innerHTML = m.log.filter(l => l.k && !NV_QUIET.includes(l.k) && !(l.k === 'ft' && /첫 터치/.test(l.t))).slice(0, 40).map(l => `<div class="nl ${esc(l.k)}"><b>${l.min}'</b> ${esc(l.t)}</div>`).join('') || '<div class="dim">킥오프</div>'; }
  const ctl = `${N.spd}|${N.paused}|${N.auto}|${m.over}|${N.pl}|${!!N.intro}`; if (ctl !== N.ctl) { N.ctl = ctl; const el = $('#nvctl'); if (el) el.innerHTML = m.over ? `<div class="dim">경기 종료 — 결과 정리 중</div>` : N.auto ? `<div class="dim">남은 시간을 빠르게 계산하는 중</div>`
    : NEV_SP.map(v => `<button class="btn sec ${v === N.spd ? 'on' : ''}" data-nv="spd" data-v="${v}">${v}배</button>`).join('') + `<button class="btn sec" data-nv="pz">${N.paused ? '계속' : '멈춤'}</button>` + (N.intro ? `<button class="btn sec" data-nv="iskip">입장 건너뛰기</button>` : '') + `<button class="btn sec" data-nv="tac">전술</button>` + (N.md === 'm' ? `<button class="btn sec" data-nv="subs">교체</button>` : '') + (N.gl && !N.no3d ? `<button class="btn sec" data-nv="v3">${N.v3 ? '2D로' : '3D로'}</button>` + (N.v3 ? `<button class="btn sec" data-nv="cam">카메라</button>` : '') : '') + `<button class="btn sec" data-nv="auto">결과까지</button><button class="btn sec" data-nv="exit">나가기</button>`; }
}
function nevFlash(t) { const el = $('#nvfl'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(NEV.flash); NEV.flash = setTimeout(() => { const e2 = $('#nvfl'); if (e2) e2.classList.remove('on'); }, 1800); }
function nevOv() {
  const N = NEV, el = $('#nvov'); if (!el) return; const m = N.m; if (!N.ov) { el.innerHTML = ''; el.classList.remove('on'); return; } el.classList.add('on');
  if (N.ov === 'ch' && m.choice) { const c = m.choice; el.innerHTML = `<div class="nvq"><b>${m.minute()}' ${esc(c.q.name)}</b> <span class="dim">${esc(m.meKind || '')} — 어떻게 할까요?</span></div><div class="nvopts">${c.list.map(it => `<button class="opt" data-nv="pick" data-id="${esc(it.id)}"><b>${esc(it.n)}</b><span class="dim">성공 ${Math.round((it.p || 0) * 100)}%${it.pref ? ' · 내 장기' : ''}</span></button>`).join('')}</div>`; return; }
  if (N.ov === 'ex') { el.innerHTML = `<div class="nvq"><b>경기에서 나갈까요?</b> <span class="dim">이번 경기 결과는 저장되지 않고, 경기 전으로 돌아갑니다.</span></div><div class="nvopts"><button class="opt" data-nv="exitok"><b>나가기</b></button><button class="opt" data-nv="close"><b>계속 보기</b></button></div>`; return; }
  if (N.ov === 'tac') { const t = m.teams[N.mi], ed = N.md === 'm';   // 전술 지시 7가지(감독 모드는 바로 바꿈, 육성 모드는 감독 지시 보기만)
    el.innerHTML = `<div class="nvq"><b>${ed ? '전술 지시' : '팀 전술(감독 지시)'}</b> <span class="dim">${ed ? '누르면 바로 경기에 반영됩니다' : '선수는 바꿀 수 없어요 · 지금 감독이 쓰는 지시입니다'}</span></div>` + Object.keys(INSTR_L).map(k => { const [nm, vs] = INSTR_L[k], cur = t.tac[k] == null ? 1 : t.tac[k]; return `<div class="nvtr"><span class="nvtk">${nm}</span>${vs.map((v, j) => `<button class="btn sec ${cur === j ? 'on' : ''}" ${ed ? `data-nv="tset" data-k="${k}" data-v="${j}"` : 'disabled'}>${v}</button>`).join('')}</div>`; }).join('') + `<div class="nvopts"><button class="btn" data-nv="close">닫기</button></div>`; return; }
  if (N.ov === 'subs') { const t = m.teams[N.mi], mx = m.half > 2 ? 6 : 5;
    const on = t.ps.map((q, i) => ({ q, i })).filter(o => !o.q.red).map(o => `<button class="opt ${N.so === o.i ? 'on' : ''}" data-nv="so" data-i="${o.i}"><b>${esc(o.q.sub)} ${esc(o.q.name)}</b><span class="dim">체력 ${Math.round((o.q.en || 0) * 100)}${o.q.yc ? ' · 경고' : ''}</span></button>`).join('');
    const bn = t.bench.map((p, i) => `<button class="opt ${N.si === i ? 'on' : ''}" data-nv="si" data-i="${i}"><b>${esc(p.sub)} ${esc(p.name)}</b><span class="dim">종합 ${p.ovr || '-'}</span></button>`).join('') || '<div class="dim">남은 교체 선수 없음</div>';
        el.innerHTML = `<div class="nvq"><b>교체</b> <span class="dim">교체 ${t.subs}/${mx} · 나갈 선수와 들어갈 선수를 고르세요</span></div><div class="nvopts"><button class="btn" data-nv="sdo" ${N.so == null || N.si == null || t.subs >= mx ? 'disabled' : ''}>교체하기</button><button class="btn sec" data-nv="close">닫기</button></div>
      <div class="nvsub"><div><div class="dim">경기장</div>${on}</div><div><div class="dim">벤치</div>${bn}</div></div>`; }
}
function nevClick(e) {
  const b = e.target.closest('[data-nv]'); if (!b || !NEV) return; const N = NEV, m = N.m, a = b.dataset.nv;
  if (a === 'spd') { N.spd = +b.dataset.v; try { localStorage.setItem('bfm_nevspd2', String(N.spd)); } catch (er) {} }
  else if (a === 'pz') N.paused = !N.paused;
  else if (a === 'pick') { N.ov = null; nevOv(); m.pick(b.dataset.id); }
  else if (a === 'auto') { N.ov = null; nevOv(); N.auto = true; if (m.choice) m.pick(m.choice.list[0].id); }
  else if (a === 'exit') { N.ov = 'ex'; nevOv(); }
  else if (a === 'exitok') { nevExit(); return; }
  else if (a === 'subs') { N.ov = 'subs'; N.so = null; N.si = null; nevOv(); }
  else if (a === 'so') { N.so = +b.dataset.i; nevOv(); }
  else if (a === 'si') { N.si = +b.dataset.i; nevOv(); }
  else if (a === 'sdo') { if (N.so != null && N.si != null && m.substitute(N.mi, N.so, N.si)) { N.so = null; N.si = null; } nevOv(); }
  else if (a === 'tac') { N.ov = 'tac'; nevOv(); }
  else if (a === 'tset') { if (N.md === 'm' && INSTR_L[b.dataset.k]) m.setTactic(N.mi, { [b.dataset.k]: +b.dataset.v }); nevOv(); }
  else if (a === 'iskip') nevIntroEnd(false);
  else if (a === 'close') { N.ov = m.choice ? 'ch' : null; nevOv(); }
  else if (a === 'v3') { N.v3 = !N.v3; try { localStorage.setItem('bfm_nev3d', N.v3 ? '1' : '0'); } catch (er) {} nev3dSync(); }
  else if (a === 'cam') { try { const C = V3D.CAMS, k = C.findIndex(c => c[0] === V3D.camNow()), nx = C[(k + 1) % C.length]; V3D.setCam(nx[0]); toast('카메라: ' + nx[1], 1200); } catch (er) {} }
  if (NEV) { N.ctl = ''; nevDom(); }
}
function nevExit() {                                                 // 관전 중 나가기: 예전 화면의 경기 폐기(exitMatch)와 같게 — 결과 없이 경기 전으로, 경기일은 남아 다시 진행
  const G = G0(); nevClose(true); G.mm = null; G.wcLast = null; S.mgrGo = false; S.mtab = 'flow'; save(); try { if (isM()) mgrPre(); else playPre(); } catch (e) {} render(); toast('경기를 중단했어요 · 처음부터 다시 진행합니다', 3500);
}
function nevClose(keep) { const N = NEV; if (!N) return; cancelAnimationFrame(N.raf); clearTimeout(N.flash); NEV = null; try { if (typeof V3D !== 'undefined') V3D.stop(); } catch (e) {} const mt = $('#match'); mt.classList.remove('on', 'nev'); mt.innerHTML = ''; S.matchOpen = false; if (!keep) render(); }
function nevFinish() {
  const N = NEV; if (!N) return; let r = null; try { r = neMain().resultOf(N.m); } catch (e) { r = null; }
  const M = N.M, ok = G0().mm === M && G0().pendingMine === N.pm0; nevClose(true); if (!ok) { render(); return; }
  if (!r || !Core.applyMineNE(r)) { render(); toast('경기 결과를 정리하지 못했어요 · 경기 전으로 돌아갑니다', 3500); G0().mm = null; save(); return; }   // 화면에서 본 그 경기가 그대로 기록(득점자·도움·카드·평점·MVP). 실패하면 다른 엔진 결과로 바꿔치기하지 않음
  if (N.md === 'm') S.mgrGo = true; else S.plGo = true; render(); startMatch(); if (MV && !MV.over) { S.mtab = 'flow'; skipMatch(); }
}
function startMatch() {
  if (S.matchOpen) return;
  try { if (!G0() || !G0().pendingMine) return; } catch (e) { return; }
  if (isM() && !S.mgrGo) { if (G0().pendingMine && S.modalKind !== 'press') { mgrPre(); render(); } return; } S.mgrGo = false;   // 기자회견 중이면 그대로 둠
  if (!isM() && !S.plGo) { playPre(); render(); return; } S.plGo = false;
  const g0 = G0(), M = (g0.mm && g0.mm.pm === g0.pendingMine) ? g0.mm : Core.prepareMine(); if (!M) return;   // 명단 발표 때 정한 출전 여부를 그대로 씀
  const PT = pickPitch(M);
  MV = { ...(() => { const sd = newMatchSeed(M); return { seed: sd, rng: mb32(sd) }; })(), clk: 0, tq: [], min: 0, timer: null, paused: false, log: [], over: false, momentOpen: null, speed: spdMs(), ball: { x: 50, y: 32 }, poss: 'm', holder: null, pos: { m: [], o: [] }, ballFree: false, red: {}, pitch: PT, kit: pickKits(M, PT), t: 0, rt: 0, kick: 0, act: null, dec: 1, els: null, raf: 0, last: 0, run: {}, tgt: { m: [], o: [] }, mst: sortSt(M.stMine), ost: sortSt(M.stOpp), fxT: null, st: { m: { pt: 0, sh: 0, sot: 0, xg: 0, pa: 0, pm: 0 }, o: { pt: 0, sh: 0, sot: 0, xg: 0, pa: 0, pm: 0 } }, heat: new Array(60).fill(0), my: { pa: 0, pm: 0 } };
  placeMe(M); S.vm = S.vm || vmGet(); MV.hl = S.vm === 'hl' || S.vm === 'mine' || S.vm === 'key'; MV.keys = keysFor(M); if (MV.hl && !hlNear() && M.role !== 'bench' && M.role !== 'inj' && M.role !== 'sus' && M.role !== 'away') { MV.speed = 40; MV.hlFast = true; }
  try { const m0 = Core.me(); MV.snap = { mor: m0.mor, trust: m0.trust, tac: JSON.stringify(M.mine.tactic) }; } catch (e) {}   // 도중에 나가면 이 값으로 되돌림
  MV.kc = { m: kitClub(M.mine, MV.kit.m), o: kitClub(M.opp, MV.kit.o) }; if (S.neLive) { const md = S.neLive; S.neLive = null; if (!neAttach(M, md)) { MV.ne = null; toast('피치 엔진을 쓸 수 없어 예전 방식으로 진행합니다', 2500); } } S.matchOpen = true; PX.ui.sfx('whistle'); if (!MV.ne && (M.role==='bench' || M.role==='inj' || M.role==='sus' || M.role==='away') && (S.vm || 'full') !== 'full') { MV.speed = 60; MV.fast = true; }
  $('#match').innerHTML = `<div class="mh" id="mh"></div><div id="pitchbox">${pitchHTML(M)}</div><div class="mb" id="mb"></div><div class="mf" id="mf"></div>`;
  { const pb = $('#pitchbox'); if (pb) pb.addEventListener('click', () => { if (MV && MV.rp) MV.rp.skip = true; }); }
  lockOrient('landscape'); $('#match').classList.add('on'); S.emer2d = false; viewApply(); initPos(M); bringMeTop(); PX.ui.render(); PX.ui.move(); introStart(M);
  try { const rv = Core.rivalOf, der = rv && M.mine.kind === 'pro' && M.opp.kind === 'pro' && (rv(M.mine) === M.opp.id || rv(M.opp) === M.mine.id), fin = /결승/.test(M.title || '') && !/준결승/.test(M.title || '');
    MV.big = der ? { k: 'derby', t: '🔥 라이벌 더비' } : fin ? { k: 'final', t: '🏆 결승전' } : Core.wcKO && Core.wcKO(M) ? { k: 'ko', t: '⚔️ 토너먼트' } : null;
    if (M.rivalM) { const rv = G0().players[M.rivalM]; if (rv) MV.log.unshift({ min: 0, ic: '🆚', cls: '', t: `<b>동기 라이벌 ${esc(rv.name)}과(와) 맞대결!</b> <span class="dim">${esc(M.opp.name)} · 종합 ${rv.ovr}</span>` }); }
    if (M.order && Core.ORDERS[M.order]) MV.log.unshift({ min: 0, ic: '📋', cls: '', t: `<b>감독 지시: ${Core.ORDERS[M.order].n}</b> <span class="dim">“${Core.ORDERS[M.order].d}” · 지시에 맞는 선택(📋)은 성공률 +4%, 따르면 신뢰가 오릅니다</span>` });
    if (MV.big) { MV.log.unshift({ min: 0, ic: der ? '🔥' : '🏆', cls: '', t: der ? `<b>라이벌 더비</b> — 경기장이 꽉 찼습니다. 양 팀 서포터즈의 응원 열기가 대단합니다!` : `<b>${MV.big.t.slice(2)}</b> — 모든 것이 걸린 한 판입니다. 관중석이 들썩입니다!` }); if (!MV.fast) setTimeout(() => PX.ui.sfx('crowd'), 300); } } catch (e) { MV.big = null; }
  if (!MV.fast) fxShow(`<div class="ends" style="font-size:12px;opacity:.85">${esc(M.title)}</div><div class="endt" style="font-size:18px;display:flex;align-items:center;justify-content:center;gap:8px">${crest(M.h, 22)}<span>${esc(M.h.name)}</span><span style="opacity:.6">vs</span><span>${esc(M.a.name)}</span>${crest(M.a, 22)}</div><div class="ends" style="font-size:13px">${MV.big ? MV.big.t + ' · ' : ''}킥오프!</div>`, 'end', MV.big ? 2600 : 2000, true);
}
function scoreShown() {                                                                   // 화면 점수판: 골 장면이 실제로 끝난 골만(장면이 밀려도 점수가 먼저 바뀌지 않게)
  const M = G0().mm; if (!MV || MV.over) return scoreAt(MV && MV.etOn ? 120 : 90); const ok = e => e.shown && e.min <= MV.min && !(MV.pg && MV.pg.ev === e);
  const mine = M.evMine.filter(ok).length, opp = M.evOpp.filter(ok).length; return M.mineHome ? [mine, opp] : [opp, mine]; }
function scoreAt(min) {
  const M = G0().mm; const mine = M.evMine.filter(e => e.min <= min).length, opp = M.evOpp.filter(e => e.min <= min).length;
  return M.mineHome ? [mine, opp] : [opp, mine];
}
function finishLog(M) { if (MV && MV.intro) { try { introClear(); } catch (e) {} }   /* 12/08 끝난 경기에 입장 연출이 남지 않게 */ try { resFlush(true); (M.evx || []).forEach(x => { if ((x.t === 'yc' || x.t === 'rc') && x.defer && !x.shown) { x.shown = true; x.why2 = '경기 종료 후 항의'; cntRaw('cdEnd'); MV.log.unshift(cardLine(M, x, MV.min)); } }); } catch (e) {} const mv = Core.mvpOf(M); MV.log.unshift({ min: MV.etOn ? 120 : 90, ic: IC.crown, cls: 'mvp', t: mv ? `<b>MVP ${esc(mv.p.name)}</b>${mv.me ? ' <span class="tag">나!</span>' : ''} <span class="dim">${esc((mv.mine ? M.mine : M.opp).name)}</span>` : '경기 종료' }); }
function aiInGame(M) {                                                                            // AI 감독의 경기 중 판단: 뒤지면 공격적으로, 앞서면 수비적으로(전술 이해도가 높을수록 적극적·정확)
  for (const pre of ['m', 'o']) {
    if (pre === 'm' && Core.isMgr()) continue; const club = pre === 'm' ? M.mine : M.opp, tac = MV.tacR[pre], T = MV.tk[pre]; if (!T || rnd2() > clampN((tac - 30) / 70, 0.1, 0.9)) continue;
    const [eh, ea] = scoreAt(MV.min), diff = pre === 'm' ? (M.mineHome ? eh - ea : ea - eh) : (M.mineHome ? ea - eh : eh - ea);
    if (diff < 0) { T.ment = 2; T.press = Math.min(2, T.press + 1); T.line = Math.min(2, T.line + 1); T.tempo = 2; MV.log.unshift({ min: MV.min, ic: '🧠', cls: '', t: `<b>${esc(club.name)} 감독</b> <span class="dim">뒤지고 있어 공격적으로 전술을 바꿉니다</span>` }); }
    else if (diff > 0 && MV.min >= 75) { T.ment = 0; T.line = 0; T.trans = 2; T.tempo = 0; MV.log.unshift({ min: MV.min, ic: '🧠', cls: '', t: `<b>${esc(club.name)} 감독</b> <span class="dim">리드를 지키기 위해 수비를 두텁게 합니다</span>` }); }
  }
}
function tick() {
  const M = G0().mm; if (!M || !MV || MV.paused || MV.over || MV.momentOpen || MV.exitAsk || MV.setOpen) return;
  if (MV.ftWait) return;
  MV.min++;
  const m = Core.me();
  try { benchSub(M); } catch (e) {}
  emitAt(M, MV.min, !MV.hlFast);
  segTick(M);
  if (M.role !== 'mgr' && [30, 60, 75].includes(MV.min)) { try { const ps = Core.mePush(MV.min); if (ps > 0) { MV.log.unshift({ min: MV.min, ic: '🔥', cls: '', t: '<b>내 활약에 팀이 살아납니다</b> <span class="dim">동료들의 움직임이 좋아졌습니다</span>' }); if (!MV.hlFast) lbl('기세 상승'); } else if (ps < 0) MV.log.unshift({ min: MV.min, ic: '😓', cls: '', t: '<b>부진이 팀 분위기에 영향을 줍니다</b> <span class="dim">상대가 기세를 올립니다</span>' }); } catch (e) {} }
  if (MV.min === 1) { const RN = ['김도윤', '이재혁', '박성우', '최민혁', '정하람', '윤시헌', '한태오', '마르코 벨리니', '아르네 홀트', '디에고 나바스', '켄지 아라타', '루카 페란티'], hh = ((M.h.id | 0) * 31 + (M.a.id | 0) * 17 + G0().day) >>> 0; MV.refName = RN[hh % RN.length]; MV.log.unshift({ min: 1, ic: '🧑‍⚖️', cls: '', t: `<b>주심 ${MV.refName}</b> <span class="dim">경력 ${6 + hh % 15}년</span>` }); }
  if (MV.min === 1) MV.log.unshift({ min: 1, ic: '🧠', cls: '', t: `<b>상대 감독</b> <span class="dim">전술 이해도 ${MV.tacR.o}${M.aiNote ? ' · ' + esc(M.aiNote) : ''}</span>` });
  if ((MV.min === 60 || MV.min === 75) && !MV.etOn && !MV.hlFast) aiInGame(M);
  if (M.role==='sub' && MV.min===M.from) MV.log.unshift({ min: MV.min, ic: IC.swap, cls: '', t: `교체 투입 — ${esc(m.name)}` })
  if (M.role==='sub' && MV.min===M.from && !MV.mst.some(p => p.me)) { let ix = MV.mst.findIndex(p => p.sub === m.sub && p.sub !== 'GK'); if (ix < 0) ix = MV.mst.findIndex(p => p.sub !== 'GK'); if (ix >= 0) { const outp = MV.mst[ix]; MV.mst[ix] = m; lbl('교체 투입'); pitchRedraw(M); bringMeTop(); fxShow(`<div class="gchar">${sprH(m, MV.kc.m, 40)}</div><div class="gs">교체 투입 · ${esc(m.name)}</div><div class="dim">${esc(outp.name)} ↔ ${MV.min}분</div>`, 'save', 1800, false); } }
  const mo = M.moments[M.mi];
  if (mo && !mo.done && mo.min <= MV.min && !MV.pg && !MV.lead && !MV.momentOpen && !MV.sp && !MV.pen && !MV.so && !MV.htWait && !MV.regWalk && !MV.goalRes && !(MV.act && MV.act.k === 'out')) { if (mo.min < MV.min) mo.min = MV.min; MV.paused = true; beginLead(M, mo); }   // 늦게 열린 선택 장면은 기준 분을 지금으로(이미 화면에 나온 골이 바꿔치기되지 않게)     // 골 연출 중이면 끝난 뒤에 장면을 연다
  if (!MV.htDone && MV.min >= 45 && MV.min < 90 && !MV.pg && !MV.momentOpen && !MV.lead && !MV.pen && !MV.sp && !(MV.act && MV.act.k === 'out') && !MV.fast && !MV.skipping) {         // 전반 종료 → 잠깐 멈춤 → 후반 킥오프
    MV.htDone = true; MV.htWait = true; MV.flipH = true; swapEnds(M, true); const [hh, ha] = scoreShown(); MV.log.unshift({ min: 45, ic: '⏸️', cls: '', t: `<b>전반 종료</b> ${hh} : ${ha}` });
    PX.ui.sfx('whistleHalf'); MV.regroup = 2.2; fxShow(`<div class="endt">전반 종료</div><div class="ends">${hh} : ${ha}</div>`, 'end', 2200, true);
    if (M.role === 'mgr') { MV.talkDiff = M.mineHome ? hh - ha : ha - hh; MV.talk = Core.mgrTalkInfo(MV.talkDiff); }
    else if (M.role === 'start' || M.role === 'sub') MV.talk = Object.assign(Core.talkInfo(M.mineHome ? hh - ha : ha - hh), { }); 
    else later(startSecond, 2300); }
  if (!MV.flipH && MV.min >= 46 && (MV.fast || MV.skipping) && !MV.pg && !MV.momentOpen && !MV.lead && !MV.pen) { MV.flipH = true; swapEnds(M); MV.goalRes = 'o'; }      // 빠른 진행 중에도 후반엔 진영 교체
  if (MV.etOn && MV.min === 105 && !MV.pg) { swapEnds(M, true); MV.goalRes = 'm'; MV.regroup = 1.2; MV.log.unshift({ min: 105, ic: '⏸️', cls: '', t: '<b>연장 전반 종료</b> — 연장 후반 시작' }); lbl('연장 후반'); }
  const goalLeft = MV.min >= (MV.etOn ? 120 : 90) && !(MV.skipping || MV.fast) && M.evMine.concat(M.evOpp).some(e => !e.shown && e.min <= (MV.etOn ? 120 : 90)) && (MV.ftHold = (MV.ftHold || 0) + 1) < 500;   // 아직 못 보여 준 골(킥오프 대기 등)이 있으면 종료 휘슬을 미룸
  if (MV.min >= (MV.etOn ? 120 : 90) && !MV.pg && !goalLeft) { const sk = !!(MV.skipping || MV.fast); if (!sk && MV.act && MV.act.k === 'shot') MV.ftWait = true; else fullTime(M, sk); }   // 슛이 날아가는 중이면 공이 도착한 뒤 종료 휘슬
  PX.ui.move(); PX.ui.render(); hlSync();
}
function skipMatch() {
  if (MV.lead) { const M0 = G0().mm; clearInterval(MV.timer); if (MV.talk) { if (G0().mm && G0().mm.role === 'mgr') Core.mgrTalkPick('calm', 0); else Core.talkPick('follow'); MV.talk = null; MV.paused = false; MV.goalRes = 'o'; }
  MV.skipping = true; MV.sp = null; MV.cele = null; MV.regroup = 0; flushPg(); MV.timer = setInterval(tick, 40); endLead(M0); return; }
  if (MV.intro) { introClear(); MV.introRef = null; MV.introWalk = false; MV.force = null; }   // 12/08 입장 연출 중에 넘기면 입장 연출을 먼저 끝냄(경기 종료 화면에 드론 중계 자막·'입장 건너뛰기'가 남던 문제)
  clearInterval(MV.timer); const M = G0().mm; if (!M) return; MV.skipping = true; flushPg(); MV.paused = false;
  for (;;) { while (MV.min < (MV.etOn ? 120 : 90)) { MV.min++; emitAt(M, MV.min, false); const mo = M.moments[M.mi];
    if (M.role==='sub' && MV.min===M.from) MV.log.unshift({ min: MV.min, ic: IC.swap, cls: '', t: `교체 투입 — ${esc(Core.me().name)}` });
    if (mo && !mo.done && mo.min===MV.min) { MV.paused = true; MV.momentOpen = mo; MV.timer = setInterval(tick, 40); stepBall(M); stageMoment(M, mo); PX.ui.move(); PX.ui.render(); return; } }
    if (fullTime(M, true)) break; }
  PX.ui.move(); PX.ui.render();
}

const lvl3 = (p) => p >= 0.62 ? ['높음', 'hi'] : p >= 0.4 ? ['보통', 'mid'] : ['낮음', 'lo'];
function startSecond() { if (!MV || MV.over || !G0().mm) return; if (MV.ne && MV.ne.auto) { MV.htWait = false; MV.talk = null; return; } if (MV.regWalk) { later(startSecond, 300); return; } MV.htWait = false; MV.talk = null; if (!MV.momentOpen && !MV.pg && !MV.pen && !MV.so && !MV.lead && !MV.sp) MV.paused = false; MV.regroup = 0; MV.goalRes = 'o'; MV.log.unshift({ min: 46, ic: '▶️', cls: '', t: '<b>후반 시작</b>' }); fxShow('<div class="endt" style="font-size:26px">후반 시작</div>', 'end', 1100, false); PX.ui.render(); }
function mtabs() { const T = (MV && MV.over ? [['ana', '분석']] : []).concat([['flow', '경기 흐름'], ['stat', '통계'], ['tac', '전술']]).concat(isM() ? [] : [['me', '내 평점']]); return `<div class="mtabs">${T.map(([k, n]) => `<button class="mtb ${(S.mtab || 'flow') === k ? 'on' : ''}" data-act="mtab" data-id="${k}">${n}</button>`).join('')}</div>`; }
function anaRec(M) {                                                                        // 이번 경기 기록(추세 계산용)
  const A = MV.st.m, B = MV.st.o, tot = (A.pt + B.pt) || 1, [fh, fa] = scoreAt(MV.etOn ? 120 : 90), gm = M.mineHome ? fh : fa, go = M.mineHome ? fa : fh;
  return { d: G0().day, gm, go, xa: Math.round(A.xg * 100) / 100, xb: Math.round(B.xg * 100) / 100, pa: Math.round(A.pt / tot * 100), sh: A.sh, sot: A.sot, so: B.sh, r: gm > go ? 'W' : gm < go ? 'L' : 'D', sk: !!MV.skipping };
}
function anaSave(M) { if (!M || !MV || !MV.st || MV.anaSaved) return; MV.anaSaved = true; const g = G0(), h = g.anaHist || (g.anaHist = []); h.push(anaRec(M)); if (h.length > 12) h.shift(); }
function trendHTML(M, cur) {                                                                  // 최근 5경기 추세(이번 경기 포함)
  const prev = (G0().anaHist || []).filter(x => !x.sk).slice(-4), L = prev.concat([{ gm: cur.gm, go: cur.go, xa: cur.xa, xb: cur.xb, pa: cur.pa, r: cur.res }]);
  if (L.length < 2) return '';
  const av = (k) => L.reduce((s, x) => s + (x[k] || 0), 0) / L.length, half = Math.floor(L.length / 2), early = L.slice(0, half), late = L.slice(half), avs = (l, k) => l.reduce((s, x) => s + (x[k] || 0), 0) / Math.max(1, l.length);
  const arrow = (a, b, good) => Math.abs(a - b) < 0.15 ? '<span class="dim">→</span>' : `<b style="color:${(a > b) === good ? '#C6F36B' : '#FF7A6B'}">${a > b ? '▲' : '▼'}</b>`;
  const form = L.map(x => `<span class="tag ${x.r === 'L' ? 'warn' : ''}">${x.r === 'W' ? '승' : x.r === 'L' ? '패' : '무'}</span>`).join('');
  const notes = [];
  const gLate = avs(late, 'gm'), gEarly = avs(early, 'gm'), cLate = avs(late, 'go'), cEarly = avs(early, 'go');
  if (cLate - cEarly >= 0.8) notes.push('최근 실점이 눈에 띄게 늘었습니다.');
  if (gLate - gEarly >= 0.8) notes.push('공격력이 살아나고 있습니다.');
  if (av('xa') - av('gm') >= 0.6) notes.push('기대득점보다 실제 득점이 적습니다 — 결정력이 아쉬운 흐름입니다.');
  if (av('go') - av('xb') >= 0.6) notes.push('상대 기대득점보다 실점이 많습니다 — 골키퍼·수비 집중력 점검이 필요합니다.');
  if (L.slice(-3).every(x => x.r === 'L') && L.length >= 3) notes.push('3연패 — 분위기 반전이 필요합니다.');
  if (L.slice(-3).every(x => x.r === 'W') && L.length >= 3) notes.push('3연승 — 지금 흐름을 이어 가세요.');
  return `<div class="sec">최근 ${L.length}경기 추세</div><div class="card"><div class="row g8 wrapx">${form}</div><div class="ali dim">평균 득점 ${av('gm').toFixed(1)} ${arrow(gLate, gEarly, true)} · 실점 ${av('go').toFixed(1)} ${arrow(cLate, cEarly, false)} · xG ${av('xa').toFixed(2)} : ${av('xb').toFixed(2)} · 점유율 ${Math.round(av('pa'))}%</div>${notes.map(n => `<div class="ali">📈 ${n}</div>`).join('')}</div>`;
}
function anaTips(M, o) {                                                                     // 상황별 조언(여러 문구 중 무작위) — 반복감을 줄임
  const { A, B, pa, gm, go, xa, xb, res, pct } = o, T = [], P = (a) => pick3(a), mgr = M.role === 'mgr';
  const late = MV.log.filter(l => /\bg opp\b/.test(l.cls || '') && l.min >= 75).length, early = MV.log.filter(l => /\bg opp\b/.test(l.cls || '') && l.min <= 15).length;
  const spC = MV.log.filter(l => /\bg opp\b/.test(l.cls || '') && /(코너킥|프리킥|스로인)/.test(l.t || '')).length, spF = MV.log.filter(l => /\bg mine\b/.test(l.cls || '') && /(코너킥|프리킥|스로인)/.test(l.t || '')).length;
  const red = MV.log.filter(l => /\bc r\b/.test(l.cls || '')).length, ht = (() => { const [h1, a1] = scoreAt(45); return M.mineHome ? h1 - a1 : a1 - h1; })(), ftd = gm - go;
  if (xb > xa + 0.5) T.push(P(mgr ? ['상대에게 슈팅 기회를 많이 내줬습니다 — 수비 라인을 낮추거나 압박 강도를 조절해 보세요.', '수비 뒷공간이 자주 열렸습니다 — 수비형 미드필더를 한 명 더 두는 포메이션을 고려해 보세요.', '상대 공격을 너무 쉽게 허용했습니다 — 성향을 균형이나 수비적으로 바꿔 보세요.'] : ['상대에게 기회를 많이 내준 경기입니다 — 수비 장면에서 지연 수비·커버링 선택이 도움이 됩니다.', '팀 수비가 흔들렸습니다 — 다음 경기에선 무리한 태클보다 위치 선정을 노려 보세요.']));
  if (A.sh >= 8 && A.sot <= A.sh * 0.3) T.push(P([`슈팅 ${A.sh}개 중 유효슈팅 ${A.sot}개 — 결정력 높은 공격수 기용이나 마무리 훈련이 필요합니다.`, `슈팅은 많았지만(${A.sh}개) 골문으로 간 건 ${A.sot}개뿐입니다 — 박스 안 슈팅 비율을 높여야 합니다.`, '먼 거리 슈팅이 많았습니다 — 컷백·스루패스로 더 좋은 위치를 만들어 보세요.']));
  if (pct(A) && pct(A) < 72) T.push(P([`패스 성공률 ${pct(A)}% — 빌드업을 짧은 패스 위주로 바꾸면 소유권을 더 지킬 수 있습니다.`, `패스가 자주 끊겼습니다(${pct(A)}%) — 템포를 조금 늦춰 보세요.`]));
  if (pa < 40 && res !== 'W') T.push(P([`점유율 ${pa}% — 중원 숫자를 늘리는 포메이션을 고려해 보세요.`, `공을 거의 갖지 못했습니다(${pa}%) — 압박을 높여 높은 위치에서 공을 되찾아 보세요.`]));
  if (pa >= 60 && xa < 1.0) T.push(P(['점유는 많았지만 위협적인 기회가 적었습니다 — 템포를 올리거나 측면 크로스를 늘려 보세요.', '공만 돌리다 끝난 경기입니다 — 공격 성향을 높이거나 침투형 공격수를 써 보세요.']));
  if (late >= 1 && ftd <= 0) T.push(P(['막판(75분 이후)에 실점했습니다 — 체력이 떨어진 선수를 일찍 교체하세요.', '경기 막판 집중력이 흔들렸습니다 — 리드 중엔 70분 이후 수비적으로 전환하는 것도 방법입니다.']));
  if (early >= 1) T.push(P(['경기 초반(15분 이내)에 실점했습니다 — 시작부터 압박 강도를 조절해 보세요.', '이른 실점으로 끌려간 경기입니다 — 킥오프 직후 집중력이 필요합니다.']));
  if (spC >= 1) T.push(P(['세트피스로 실점했습니다 — 키 큰 수비수·공중볼 강한 선수 기용을 고려하세요.', '코너킥·프리킥 수비가 약했습니다 — 헤딩 능력이 좋은 선수를 선발로 써 보세요.']));
  if (spF >= 1 && res !== 'L') T.push('세트피스가 효과를 봤습니다 — 크로스가 좋은 키커를 계속 기용하세요.');
  if (red >= 1) T.push(P(['퇴장이 경기 흐름을 바꿨습니다 — 경고를 받은 선수는 일찍 교체하는 게 안전합니다.', '카드 관리가 필요합니다 — 경고 누적 5회면 다음 경기에 뛸 수 없습니다.']));
  if (ht < 0 && ftd > 0) T.push(P(['역전승! 후반 조정이 통했습니다 — 같은 상황에서 다시 써 볼 만합니다.', '전반 열세를 뒤집었습니다 — 하프타임 이후 변화가 정답이었습니다.']));
  if (ht > 0 && ftd <= 0) T.push(P(['앞서다 놓친 경기입니다 — 리드 중 후반엔 성향을 수비적으로 바꿔 보세요.', '리드를 지키지 못했습니다 — 후반 체력 관리와 교체 타이밍을 점검하세요.']));
  if (go === 0) T.push(P(['무실점 경기! 수비 조직이 잘 작동했습니다.', '클린시트 — 지금 수비 라인을 유지하세요.']));
  if (!T.length) T.push(P(['전반적으로 계획대로 풀린 경기입니다. 지금 전술을 유지해도 좋습니다.', '큰 약점 없이 끝난 경기입니다 — 선수들 컨디션만 잘 관리하세요.', '균형 잡힌 경기였습니다 — 다음 상대에 맞춰 세부 지시만 다듬어 보세요.']));
  return T;
}
function anaView(M) {                                                                      // 경기 후 분석: 총평 · 승부처 · 평점 이유 · 개선 포인트
  const A = MV.st.m, B = MV.st.o, tot = (A.pt + B.pt) || 1, pa = Math.round(A.pt / tot * 100), [fh, fa] = scoreAt(MV.etOn ? 120 : 90), gm = M.mineHome ? fh : fa, go = M.mineHome ? fa : fh;
  const pct = (st) => st.pa ? Math.round((st.pa - st.pm) / st.pa * 100) : 0, xa = A.xg, xb = B.xg, res = gm > go ? 'W' : gm < go ? 'L' : 'D';
  let sum;
  if (res === 'W' && gm - go >= 3) sum = xa >= xb ? `${gm - go}골 차 완승입니다. 내용과 결과 모두 압도한 경기입니다.` : `${gm - go}골 차 완승이지만, 상대 기회(xG ${xb.toFixed(2)})도 적지 않았습니다. 결정력 차이가 승부를 갈랐습니다.`;
  else if (res === 'L' && go - gm >= 3) sum = xa >= xb ? '기회는 비슷했지만 실점이 몰려 크게 진 경기입니다. 수비 집중력을 점검하세요.' : `${go - gm}골 차 완패입니다. 전반적으로 밀린 경기라 전술 재정비가 필요합니다.`;
  else if (res === 'W') sum = xa >= xb + 0.4 ? (pa >= 55 ? '점유와 기회 창출 모두 앞서며 내용과 결과를 함께 챙긴 승리입니다.' : '공을 덜 갖고도 더 좋은 기회를 만든 효율적인 승리입니다.') : xa + 0.4 < xb ? '내용은 밀렸지만 결정적인 순간을 살려 이긴 경기입니다. 운도 따랐습니다.' : '팽팽한 흐름 속에서 한 끗 차이로 이긴 경기입니다.';
  else if (res === 'L') sum = xa >= xb + 0.4 ? '기회는 더 많이 만들었지만 마무리가 부족해 진 경기입니다.' : xa + 0.4 < xb ? '상대에게 기회를 너무 많이 내준 경기입니다. 수비 조직을 점검할 필요가 있습니다.' : '비슷한 내용이었지만 결정력에서 밀린 경기입니다.';
  else sum = Math.abs(xa - xb) < 0.4 ? '양 팀 모두 결정타가 없었던 균형 잡힌 경기입니다.' : xa > xb ? '이길 수 있었던 경기를 놓친 무승부입니다.' : '밀리는 흐름에서 승점 1점을 지켜낸 경기입니다.';
  const keys = MV.log.filter(l => /\b(g|mvp)\b/.test(l.cls || '') || /\bc r\b/.test(l.cls || '') || /페널티/.test(l.t || '')).filter(l => !/mvp/.test(l.cls || '')).slice().reverse().slice(0, 4);
  const keyH = keys.length ? keys.map(l => `<div class="ali"><span class="tag">${l.min}'</span> ${l.t}</div>`).join('') : '<div class="dim">큰 사건 없이 지나간 경기입니다.</div>';
  const tips = anaTips(M, { A, B, pa, gm, go, xa, xb, res, pct });
  let me = '';
  if (M.role === 'start' || M.role === 'sub') {
    const rs = (M.moments || []).filter(o => o.done && o.result).map(o => { const r = o.result, d = Core.OPT_N ? Core.OPT_N(r.choice) : r.choice, tag = r.goal ? '⚽ 골' : r.assist ? '🅰 도움' : r.stop ? '🛡 실점 차단' : r.conc ? '❌ 실점 허용' : r.ok ? '✅ 성공' : '❌ 실패', sg = r.goal ? '+1.3' : r.assist ? '+0.9' : r.stop ? '+0.7' : r.conc ? '-0.8' : r.ok ? '+0.2~0.3' : '-0.1~0.25';
      return `<div class="ali"><span class="tag">${o.min}'</span> ${esc(d)}${r.ord ? ' 📋' : ''} → <b>${tag}</b> <span class="dim">(${sg})</span></div>`; }).join('') + (M.order && Core.ORDERS[M.order] ? `<div class="ali dim">📋 감독 지시 “${Core.ORDERS[M.order].n}” — 따른 선택 ${M.ordOk || 0}번 · 다른 선택 ${M.ordNo || 0}번 (신뢰 ${((M.ordOk || 0) * 0.8 - (M.ordNo || 0) * 0.3) >= 0 ? '+' : ''}${((M.ordOk || 0) * 0.8 - (M.ordNo || 0) * 0.3).toFixed(1)})</div>` : '');
    const r = clampN(M.myRate, 3, 10);
    me = `<div class="sec">내 평점 ${r.toFixed(1)} — 이유</div><div class="card">${rs || '<div class="dim">선택 장면이 없었습니다.</div>'}<div class="ali dim">기본 6.3에서 시작 · 팀 ${res === 'W' ? '승리 +' : res === 'L' ? '패배 −' : '무승부 '}${res === 'D' ? '0' : (Math.min(3, Math.abs(gm - go)) * 0.17).toFixed(2)} · 최종 평점은 경기 종료 후 약간의 변동이 있습니다.</div></div>`;
  } else if (M.role === 'mgr') {
    const ch = MV.log.filter(l => /감독 지시|교체 —/.test(l.t || '')).length;
    me = `<div class="sec">감독 결정</div><div class="card"><div class="ali">경기 중 전술 변경·교체 ${ch}회${M.talk ? ` · 하프타임 지시 효과 ${M.talk > 0 ? '+' : ''}${Math.round(M.talk * 100)}%` : ''}</div><div class="ali dim">경기 중 전술은 15분 단위로 남은 시간 결과에 반영됩니다.</div></div>`;
  }
  return `<div class="sec">경기 분석</div><div class="card"><b>${sum}</b><div class="dim" style="margin-top:4px">점유율 ${pa}% · 슈팅 ${A.sh}:${B.sh} · 유효슈팅 ${A.sot}:${B.sot} · xG ${xa.toFixed(2)}:${xb.toFixed(2)}</div></div><div class="sec">승부를 가른 장면</div><div class="card">${keyH}</div>${me}${trendHTML(M, { gm, go, xa, xb, pa, res })}<div class="sec">다음 경기를 위한 포인트</div><div class="card">${tips.slice(0, 3).map(t => `<div class="ali">💡 ${t}</div>`).join('')}</div>`;
}
function statView(M) {
  const A = MV.st.m, B = MV.st.o, tot = (A.pt + B.pt) || 1, pa = Math.round(A.pt / tot * 100), pct = (st) => st.pa ? Math.round((st.pa - st.pm) / st.pa * 100) : 0;
  const row = (n, a, b, fa, fb) => { const t = (+a + +b) || 1; return `<div class="strow"><b>${fa || a}</b><div class="stm"><span>${n}</span><i><u style="width:${a / t * 100}%"></u><u class="o" style="width:${b / t * 100}%"></u></i></div><b>${fb || b}</b></div>`; };
  const [gm, go] = scoreAt(MV.min);
  return `<div class="sec">경기 통계</div><div class="stnm"><span>${esc(M.mine.name)}</span><span>${esc(M.opp.name)}</span></div>${row('점유율', pa, 100 - pa, pa + '%', (100 - pa) + '%')}${row('슈팅', A.sh, B.sh)}${row('유효슈팅', A.sot, B.sot)}${row('기대득점 xG', A.xg.toFixed(2), B.xg.toFixed(2), A.xg.toFixed(2), B.xg.toFixed(2))}${row('주요 패스', A.pa, B.pa)}${row('패스 성공률', pct(A), pct(B), pct(A) + '%', pct(B) + '%')}<div class="dim" style="margin-top:6px">득점 ${gm} : ${go} — 슈팅·패스·점유는 지금 화면의 플레이 기준입니다.</div>`;
}
const INSTR_L = { width: ['폭', ['좁게', '보통', '넓게']], build: ['빌드업', ['짧게', '혼합', '롱볼']], line: ['라인', ['낮게', '중간', '높게']], press: ['압박', ['낮음', '중간', '높음']], tempo: ['템포', ['느림', '보통', '빠름']], ment: ['성향', ['수비', '균형', '공격']], trans: ['전환', ['안정', '보통', '역습']] };
function tacView(M) {
  const card = (c, st) => { const t = c.tactic || {}; return `<div class="tacc"><b>${esc(c.name)}</b><span class="tf">${esc(t.formation || '4-4-2')}</span><div class="tacg">${Object.keys(INSTR_L).map(k => `<i><em>${INSTR_L[k][0]}</em>${INSTR_L[k][1][t[k] == null ? 1 : t[k]]}</i>`).join('')}</div></div>`; };
  const me = Core.me(), role = { GK: '골키퍼', CB: '센터백', FB: '풀백', DM: '수비형 미드필더', CM: '중앙 미드필더', AM: '공격형 미드필더', W: '윙어', ST: '스트라이커' }[me.sub] || me.sub;
  return `<div class="sec">팀 전술 (감독 결정)</div>${card(M.mine)}<div class="sec">상대 전술</div>${card(M.opp)}${isM() ? '' : `<div class="sec">내 역할</div><div class="dim">${esc(role)} · 선호 플레이는 장면 선택지에서 보너스를 받습니다.</div>`}`;
}
function matchMeView(M) {
  if (M.role !== 'start' && M.role !== 'sub') return `<div class="sec">내 평점</div><div class="dim">이번 경기는 출전하지 않습니다.</div>`;
  const r = clampN(M.myRate, 3, 10), mx = Math.max(1, ...MV.heat), cells = MV.heat.map((v, i) => `<rect x="${(i % 10) * 10}" y="${Math.floor(i / 10) * 10.67}" width="10" height="10.67" fill="#C6F36B" fill-opacity="${(Math.sqrt(v / mx) * 0.85).toFixed(2)}"/>`).join('');
  const my = MV.my, pc = my.pa ? Math.round((my.pa - my.pm) / my.pa * 100) : 0;
  return `<div class="sec">내 평점</div><div class="merate ${r >= 7.5 ? 'hi' : r < 6 ? 'lo' : ''}"><b>${r.toFixed(1)}</b><span>골 ${M.myGoals} · 도움 ${M.myAssists} · 슈팅 ${M.sh || 0}${my.pa ? ' · 패스 ' + pc + '% (' + my.pa + ')' : ''}</span></div><div class="sec">내 활동 위치 (히트맵, 오른쪽이 상대 골문)</div><svg class="heat" viewBox="0 0 100 64" preserveAspectRatio="none"><rect width="100" height="64" fill="#1d3a26"/>${cells}<g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".4"><rect x=".5" y=".5" width="99" height="63"/><line x1="50" y1=".5" x2="50" y2="63.5"/><circle cx="50" cy="32" r="8"/><rect x=".5" y="14" width="14" height="36"/><rect x="85.5" y="14" width="14" height="36"/></g></svg>`;
}
function renderMatch() { renderMatch0(); try { mvOverlay(); } catch (e) {} try { vfullNeed(); } catch (e) {} }
function vfullNeed() {                                                                        // 전체화면에서 하프타임 지시·경기 종료처럼 메뉴에서 골라야 할 때는 서랍을 자동으로 연다
  const dr = document.getElementById('vdrawer'); if (!dr || !MV) return; const need = !!(MV.talk || MV.over || MV.mgrPanel);
  if (need && !dr.classList.contains('open')) { vfullMenu(); dr.dataset.auto = '1'; } else if (!need && dr.dataset.auto === '1' && dr.classList.contains('open')) { dr.dataset.auto = ''; vfullMenu(); } }
function mvOverlay() {                                                                        // 선수 모드 골 장면 선택: 경기 영상 위에 큰 버튼으로(가로 전체화면에서도 보임)
  const pw = document.querySelector('#pitchbox .pwrap'); if (!pw) return; let ov = document.getElementById('mvov');
  if (!(MV && MV.momentOpen && !MV.over && !MV.skipping)) { if (ov) ov.remove(); return; }
  if (!ov || ov.parentElement !== pw) { if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'mvov'; pw.appendChild(ov); }
  const mo = MV.momentOpen, key = MV.min + '|' + mo.kind + '|' + (mo.min || ''); if (ov.dataset.k === key) return; ov.dataset.k = key;
  const opts = moOpts(mo);
  ov.innerHTML = `<div class="mvq">${moText(mo)} <b id="mvt2">${Math.max(0, Math.ceil(MV.moT == null ? 10 : MV.moT))}</b></div><div class="mvb">${opts.map(o => `<button class="opt ${o.fav ? 'fav' : ''}" data-act="mv" data-id="${o.id}"><b>${o.fav ? '★ ' : ''}${o.n}</b>${o.req ? `<span class="dim s11">${o.req}</span>` : ''}<span>성공 ${Math.round(o.shown * 100)}%</span></button>`).join('')}</div>`;
}
function renderMatch0() {
  const G = G0(), M = G.mm; if (!M || !MV || !$('#mh')) return;
  if (!$('#mb') || !$('#mf')) { const mt = $('#match'); if (!mt) return; ['mb', 'mf'].forEach(id => { if (!$('#' + id)) { const d = document.createElement('div'); d.className = id; d.id = id; mt.appendChild(d); } });   // 안전장치: 경기 흐름·버튼 칸이 사라졌으면 다시 만들고 전체화면이면 서랍에 다시 넣음
    const w = document.querySelector('#pitchbox .pwrap'); if (w && document.body.classList.contains('vfull-on')) { w.classList.add('vfull'); vfullDrawer(true); vfullFit(); } }
  const [sh, sa] = scoreShown();
  let dec = '';
  if (MV.talk) dec = `<div class="card gl"><div class="row g8"><b style="font-size:13.5px;line-height:1.25">감독: “${esc(MV.talk.text)}”</b></div><div class="opts3">${MV.talk.opts.map(o => `<button class="opt" data-act="talk" data-id="${o.id}"><b>${o.t}</b></button>`).join('')}</div></div>`;
  else if (MV.momentOpen) { const mo = MV.momentOpen; const opts = moOpts(mo); dec = `<div class="card gl"><div class="row g8" style="align-items:flex-end"><span class="mebub">${sprH(Core.me(), MV.kc.m, 28, 'idle')}</span><b>${moText(mo)}</b></div><div class="dim">${MV.min}분 · 어떻게 할까? <b id="mvt" style="color:#FFB27A">${Math.max(0, Math.ceil(MV.moT == null ? 10 : MV.moT))}</b>초 안에 고르세요</div><div class="${opts.length===3?'opts3':'optsn'}">${opts.map(o => { const lv = lvl3(o.shown); return `<button class="opt ${o.fav?'fav':''}" data-act="mv" data-id="${o.id}"><b>${o.fav?'★ ':''}${o.ord?'📋 ':''}${o.n}</b>${o.req ? `<span class="dim s11">${o.req}</span>` : ''}<span class="lv ${lv[1]}">${lv[0]}</span><span class="pbar sm"><i class="${lv[1]}" style="width:${Math.round(o.shown*100)}%"></i></span><span class="dim s11 pc ${lv[1]}">성공 ${Math.round(o.shown*100)}%</span></button>`; }).join('')}</div></div>`; }
  else if (MV.over) { const st = M.role==='start'?'선발':M.role==='sub'?'교체':M.role==='inj'?'부상 결장':M.role==='sus'?'출전 정지':M.role==='away'?'대표팀 차출':'벤치(결장)'; const mv = M.mvp || Core.mvpOf(M), [fh, fa] = scoreAt(MV.etOn ? 120 : 90), won = (M.mineHome ? fh - fa : fa - fh) || (MV.so ? (MV.so.sm > MV.so.so ? 1 : -1) : 0), res = won > 0 ? '승리' : won < 0 ? '패배' : '무승부';
    dec = `<div class="card mom"><div class="momt">경기 종료 · ${res}</div><div class="momsc">${fh} : ${fa}</div>${MV.so ? `<div class="dim">승부차기 ${M.mineHome ? MV.so.sm : MV.so.so} : ${M.mineHome ? MV.so.so : MV.so.sm}</div>` : MV.etOn ? '<div class="dim">연장전 종료</div>' : ''}${mv ? `<div class="momch">${sprH(mv.p, MV.kc[mv.mine ? 'm' : 'o'], 64, mv.me ? 'jump' : 'idle')}${mv.me ? '<i class="crown">' + IC.crown + '</i>' : ''}</div><div class="momn ${mv.me ? 'me' : ''}">${IC.crown} MVP ${esc(mv.p.name)}${mv.me ? ' (나!)' : ''}</div>` : ''}<div class="dim">${M.role==='mgr' ? '감독 모드' : '내 역할: ' + st}</div><div class="row g8 wrapx" style="justify-content:center">${M.myGoals ? `<span class="tag">${IC.ball} ${M.myGoals}골</span>` : ''}${M.myAssists ? `<span class="tag">${IC.boot} ${M.myAssists}도움</span>` : ''}</div><div class="row g8"><button class="btn sec grow" data-act="mtab" data-id="ana">📊 경기 분석</button><button class="btn grow" data-act="mend">결과 확인</button></div></div>`; }
  const roleTxt = M.role==='mgr' ? '감독석' : M.role==='start' ? '선발 출전' : M.role==='sub' ? (MV && MV.min >= M.from ? `${M.from}분 교체 투입` : `벤치 → ${M.from}분 투입 예정`) : M.role==='inj' ? '부상으로 결장' : M.role==='sus' ? '출전 정지 (징계)' : M.role==='away' ? '대표팀 차출로 결장' : '벤치 (출전 명단 제외)';
  $('#mh').innerHTML = `<div class="dim">${esc(M.title)} · ${Core.fmtDate(G.day)}</div><div class="sc"><div>${crest(M.h,18)} ${esc(M.h.name)}</div><b>${sh} : ${sa}</b><div>${esc(M.a.name)} ${crest(M.a,18)}</div></div><div class="dim">${MV.so ? '승부차기 ' + (M.mineHome ? MV.so.sm + ' : ' + MV.so.so : MV.so.so + ' : ' + MV.so.sm) : (MV.etOn ? '연장 ' : '') + '<span id="mclk">' + clkTxt() + '</span>'} · ${roleTxt}</div><div class="bar"><i style="width:${Math.min(100, MV.min / (MV.etOn ? 120 : 90) * 100)}%"></i></div>`;
  $('#mb').className = 'mb' + (MV.momentOpen || MV.talk ? ' hasdec' : MV.over ? ' isover' : ''); $('#mb').innerHTML = `${MV.momentOpen || MV.talk ? dec : mtabs() + ((S.mtab || 'flow') === 'flow' || !MV.over ? dec : '<button class="btn wide" data-act="mend" style="margin:4px 0">결과 확인</button>')}${MV.momentOpen || MV.talk || (S.mtab || 'flow') === 'flow' ? `<div class="sec">경기 흐름</div>${MV.log.map(x => `<div class="li ev ${x.cls||''}"><span class="mn">${x.min}'</span><span class="ico">${x.ic}</span><span class="et">${x.t}</span></div>`).join('') || '<div class="dim">킥오프!</div>'}` : S.mtab === 'ana' && MV.over ? anaView(M) : S.mtab === 'stat' ? statView(M) : S.mtab === 'tac' ? tacView(M) : matchMeView(M)}`;
  $('#mf').innerHTML = MV.over ? '' : `<div class="spd">${S.mfOpen ? Object.entries(VM_N).map(([k, n]) => `<button class="chip ${(S.vm || 'full') === k ? 'on' : ''}" data-act="mvm" data-id="${k}">${n}</button>`).join('') + ['hy', 'lp'].map(k => `<button class="chip ${viewNow() === k ? 'on' : ''}" data-act="mview" data-id="${k}">${VIEW_S[k]}</button>`).join('') + SPD.map(v => `<button class="chip ${(S.spd||1)===v?'on':''}" data-act="mspd" data-id="${v}">${v}배속</button>`).join('') + '<button class="chip on" data-act="mfold">닫기 ✕</button>' : `<button class="chip vset" data-act="mset">⚙ 설정 · ${VM_N[S.vm || 'full']} · ${S.spd || 1}배속</button>`}${MV.momentOpen || MV.mgrPanel ? '' : (M.role==='mgr' ? `<div class="seg qm">${['수비적', '균형', '공격적'].map((n, v) => `<button class="${((M.mine.tactic || {}).ment == null ? 1 : M.mine.tactic.ment) === v ? 'on' : ''}" data-act="mment" data-id="${v}">${n}</button>`).join('')}</div>` + '<button class="btn sec" data-act="mpopen">전술·교체</button>' : '<button class="btn sec" data-act="mpopen">전술·교체</button>') + '<button class="btn sec" data-act="mskip">자동 진행</button>'}<button class="btn sec" data-act="mexit">나가기</button></div>`;
  if (MV.mgrPanel) { $('#mb').className = 'mb'; $('#mb').innerHTML = M.role === 'mgr' ? mgrPanelHTML(M) : playerPanelHTML(M); $('#mf').innerHTML = '<div class="spd"><button class="btn wide" data-act="mpclose" style="flex:2">경기 재개 ▶</button><button class="btn sec" data-act="mexit" style="flex:1">나가기</button></div>'; }
}

// ---------- 월드컵 토너먼트: 연장전 · 승부차기 연출 ----------
function etBuild(sn, wl, res) {
  const mine = wl.a === sn.mineId ? 0 : 1, myWin = wl.w === sn.mineId;
  const et = wl.et ? (mine === 0 ? [wl.et[0], wl.et[1]] : [wl.et[1], wl.et[0]]) : [0, 0];
  const pick = (arr) => { const f = arr.filter(p => p.sub !== 'GK'); const a = f.length ? f : arr; return a[Math.floor(Math.random() * a.length)].n; };
  const ev = []; for (let i = 0; i < et[0]; i++) ev.push({ min: 91 + Math.floor(Math.random() * 29), s: 'm', n: pick(sn.mst) }); for (let i = 0; i < et[1]; i++) ev.push({ min: 91 + Math.floor(Math.random() * 29), s: 'o', n: pick(sn.ost) }); ev.sort((a, b) => a.min - b.min);
  let pk = null;
  if (wl.pen) {
    const order = (st) => { const f = st.filter(p => p.sub !== 'GK').sort((a, b) => b.fin - a.fin); const g = st.filter(p => p.sub === 'GK'); return f.concat(g); };
    const km = order(sn.mst), ko = order(sn.ost);
    for (let tries = 0; tries < 400; tries++) {
      const m = [], o = []; let sm = 0, so = 0, done = false, first = Math.random() < 0.5;
      for (let r = 0; r < 60 && !done; r++) {
        const turn = first ? ['m', 'o'] : ['o', 'm'];
        for (const sd of turn) {
          const k = (sd === 'm' ? km : ko)[r % 11], ok = Math.random() < 0.72 + (k.fin - 60) / 400;
          (sd === 'm' ? m : o).push({ n: k.n, ok }); if (ok) { sd === 'm' ? sm++ : so++; }
          if (r < 5) { const lm = 5 - m.length, lo = 5 - o.length; if (sm > so + lo || so > sm + lm) { done = true; break; } }
          else if (m.length === o.length && sm !== so) { done = true; break; }
        }
      }
      if (done && (sm > so) === myWin) { pk = { m, o, sm, so, first }; break; }
    }
    if (!pk) pk = { m: [{ n: km[0].n, ok: myWin }], o: [{ n: ko[0].n, ok: !myWin }], sm: myWin ? 1 : 0, so: myWin ? 0 : 1, first: true };
  }
  return { my: sn.my, op: sn.op, et: wl.et ? et : null, ev, pk, myWin };
}
function etShow(o) {
  let el = $('#pop'); if (!el) { el = document.createElement('div'); el.id = 'pop'; ($('#toast') ? $('#toast').parentNode : document.body).appendChild(el); }
  clearTimeout(pop.t);
  const steps = []; let gm = 0, go = 0;
  steps.push({ h: `<div class="dim" style="font-size:12px">90분 종료 · 무승부 → 연장전(30분)</div>` });
  if (o.ev.length) o.ev.forEach(e => { e.s === 'm' ? gm++ : go++; steps.push({ h: `<div>⚽ 연장 ${e.min}분 <b>${esc(e.n)}</b> <span class="dim">${esc(e.s === 'm' ? o.my : o.op)}</span></div>`, sc: `연장 ${gm} : ${go}` }); });
  else steps.push({ h: `<div class="dim">연장전 120분 — 득점 없이 끝났습니다</div>`, sc: '연장 0 : 0' });
  if (o.pk) {
    steps.push({ h: `<div style="margin-top:6px"><b>승부차기</b> <span class="dim">· ${esc(o.pk.first ? o.my : o.op)} 선축</span></div>`, sc: '승부차기 0 : 0' });
    let a = 0, b = 0; const seq = [], first = o.pk.first ? 'm' : 'o', second = first === 'm' ? 'o' : 'm', L = Math.max(o.pk.m.length, o.pk.o.length);
    for (let i = 0; i < L; i++) for (const sd of [first, second]) { const k = o.pk[sd][i]; if (k) seq.push({ sd, k }); }
    seq.forEach(({ sd, k }) => { if (k.ok) { sd === 'm' ? a++ : b++; } steps.push({ h: `<div>${k.ok ? '✅' : '❌'} <b>${esc(k.n)}</b> <span class="dim">${esc(sd === 'm' ? o.my : o.op)} · ${k.ok ? '성공' : '실축'}</span></div>`, sc: `승부차기 ${a} : ${b}` }); });
  }
  steps.push({ h: `<div style="margin-top:8px;font-size:15px"><b>${o.myWin ? '🎉 ' + esc(o.my) + ' 승리 — 다음 라운드 진출!' : '😢 ' + esc(o.op) + ' 승리 — ' + esc(o.my) + ' 탈락'}</b></div>`, end: true });
  el.innerHTML = `<div class="popbox"><div class="popic">⏱️</div><div class="popt">연장전${o.pk ? ' · 승부차기' : ''}</div><div id="etsc" style="font-size:20px;font-weight:800;margin:4px 0">${esc(o.my)} vs ${esc(o.op)}</div><div id="etlog" class="popm" style="max-height:38vh;overflow:auto;text-align:left;display:flex;flex-direction:column;gap:3px"></div><div class="popb"><button class="btn sec" id="etskip" style="flex:1">건너뛰기</button><button class="btn" id="etok" style="flex:1">확인</button></div></div>`;
  el.style.display = 'flex';
  const log = el.querySelector('#etlog'), sc = el.querySelector('#etsc'); let i = 0, tm = null;
  const close = () => { clearInterval(tm); el.style.display = 'none'; el.innerHTML = ''; };
  const add = () => { if (i >= steps.length) { clearInterval(tm); return; } const st = steps[i++]; log.insertAdjacentHTML('beforeend', st.h); if (st.sc) sc.textContent = st.sc; log.scrollTop = log.scrollHeight; };
  tm = setInterval(add, 800); add();
  el.querySelector('#etskip').onclick = (ev) => { ev.stopPropagation(); while (i < steps.length) add(); clearInterval(tm); };
  el.querySelector('#etok').onclick = (ev) => { ev.stopPropagation(); if (i < steps.length) { while (i < steps.length) add(); clearInterval(tm); return; } close(); };
}
function exitAskOpen() {                                                                            // 경기 중 나가기: 확인 창(경기 정지)
  if (!MV || MV.over || !G0().mm || MV.exitAsk || MV.ending) return;
  MV.exitAsk = true; const el = document.createElement('div'); el.id = 'exitq';
  el.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;z-index:80;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px';
  el.innerHTML = '<div class="card" style="max-width:340px;width:100%;text-align:center"><b style="font-size:16px">경기를 중단하고 나갈까요?</b><div class="dim" style="margin:8px 0 12px;line-height:1.45">지금까지의 경기 내용은 기록되지 않고,<br>이 경기는 처음부터 다시 진행해야 해요.</div><div class="row g8" style="justify-content:center"><button class="btn sec" data-act="mexitno">계속 보기</button><button class="btn" data-act="mexityes">나가기</button></div></div>';
  $('#match').appendChild(el);
}
// ---- 경기 설정(⚙): 누르면 경기가 멈추고 카메라·그림·배속·보기 방식을 바꾼 뒤 '경기 재개'로 이어 감 ----
function vmSeg() { S.vm = S.vm || vmGet(); return `<div class="dim s11" style="text-align:center">관전 방식</div><div class="seg vmseg">${Object.entries(VM_N).map(([k, n]) => `<button class="${S.vm === k ? 'on' : ''}" data-act="mvm" data-id="${k}">${n}</button>`).join('')}</div>`; }   // 경기 준비 화면에서 고름(설정에서도 바꿀 수 있음)
const VM_N = { full: '풀경기', hl: '하이라이트', key: '중요장면만' };   // 관전 방식(12/06 대표님): 풀경기 / 하이라이트 / 중요장면만
function msetHTML() {
  const cams = (typeof V3D !== 'undefined' && V3D.CAMS) || [], cm = (typeof V3D !== 'undefined' && V3D.camNow) ? V3D.camNow() : 'bc';
  const chips = (act, list, cur) => list.map(([k, n]) => `<button class="chip ${String(cur) === String(k) ? 'on' : ''}" data-act="${act}" data-id="${k}">${n}</button>`).join('');
  return `<div class="mset-card"><div class="mset-h"><b>경기 설정</b><span class="mset-p">⏸ 일시정지</span></div>
    <div class="mset-s">카메라</div><div class="mset-c">${chips('mcam', cams, cm)}</div>
    <div class="mset-s">그림</div><div class="mset-c">${chips('mview', [['hy', '하이브리드 3D'], ['lp', '로우폴리 3D']], viewNow())}</div>
    <div class="mset-s">공</div><div class="mset-c">${chips('mball', ((typeof V3D !== 'undefined' && V3D.BALLS) || []).filter(b => !b[4] || IAPX.owns('bfm_cos_ball')).map(b => [b[0], b[1]]).concat(IAPX.owns('bfm_cos_ball') ? [] : [['cosball', '+ 새 무늬']]), (typeof V3D !== 'undefined' && V3D.ballSkin) ? V3D.ballSkin() : 'neon')}</div>
    <div class="mset-s">속도</div><div class="mset-c">${chips('mspd', SPD.map(v => [v, v + '배속']), S.spd || 1)}</div>
    <div class="mset-s">보기</div><div class="mset-c">${chips('mvm', Object.entries(VM_N), S.vm || 'full')}</div>
    <button class="btn wide mset-go" data-act="msetx">▶ 경기 재개</button></div>`;
}
// 가로 전체화면: 경기 영상만 화면 가득(가능하면 실제 전체화면+가로 고정, 안 되면 화면을 90도 돌려서 표시)
function vfullFit() { const w = document.querySelector('#pitchbox .pwrap'); if (!w || !w.classList.contains('vfull')) return; w.classList.toggle('rot', innerHeight > innerWidth); }
function vfullToggle(off) {
  const w = document.querySelector('#pitchbox .pwrap'); if (!w) return; const on = off ? false : !w.classList.contains('vfull');
  w.classList.toggle('vfull', on); document.body.classList.toggle('vfull-on', on);
  try { if (on) { const de = document.documentElement; if (de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen().then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} setTimeout(vfullFit, 300); }).catch(() => {}); }
        else { try { screen.orientation.unlock(); } catch (e) {} if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); } } catch (e) {}
  if (!w.classList.contains('vfull')) w.classList.remove('rot'); vfullDrawer(on); vfullFit(); }
function vfullDrawer(on) {                                                                    // 전체화면: 오른쪽 메뉴(경기 흐름·통계·버튼)를 경기 화면 위 서랍으로 — 버튼으로 펼치고 접음
  const w = document.querySelector('#pitchbox .pwrap'), mb = document.getElementById('mb'), mf = document.getElementById('mf'), mt = document.getElementById('match'); if (!w || !mb || !mf || !mt) return;
  let dr = document.getElementById('vdrawer'), tb = document.getElementById('vmtab');
  if (on) { if (!dr) { dr = document.createElement('div'); dr.id = 'vdrawer'; w.appendChild(dr); } if (!tb) { tb = document.createElement('button'); tb.id = 'vmtab'; tb.type = 'button'; tb.dataset.act = 'vmenu'; w.appendChild(tb); }
    dr.appendChild(mb); dr.appendChild(mf); dr.classList.remove('open'); tb.textContent = '◀ 메뉴'; }
  else { mt.appendChild(mb); mt.appendChild(mf); if (dr) dr.remove(); if (tb) tb.remove(); } }
function vfullMenu() { const dr = document.getElementById('vdrawer'), tb = document.getElementById('vmtab'); if (!dr) return; const o = dr.classList.toggle('open'); if (tb) { tb.textContent = o ? '▶ 닫기' : '◀ 메뉴'; tb.classList.toggle('open', o); } }
window.addEventListener('resize', () => { try { vfullFit(); } catch (e) {} });
function msetOpen() {
  if (!MV || MV.over || !G0().mm || MV.exitAsk || MV.setOpen) return;
  MV.setOpen = true; S.mfOpen = false; let el = document.getElementById('mset'); if (!el) { el = document.createElement('div'); el.id = 'mset'; $('#match').appendChild(el); }
  el.innerHTML = msetHTML();
}
function msetSync() { const el = document.getElementById('mset'); if (el && MV && MV.setOpen) el.innerHTML = msetHTML(); }
function msetClose() { const el = document.getElementById('mset'); if (el) el.remove(); if (MV) { MV.setOpen = false; MV.last = 0; } }
// ---- 경기 전 입장 연출(화면만): 터널에서 입장 → 중앙선 앞 한 줄 정렬 → 양 팀 이름 → 휘슬 → 킥오프. '건너뛰기'로 바로 정렬 ----
// ===== 입장 행사: 터널에서 입장 → 홈 11·심판 3·원정 11 한 줄 정렬 → 원정팀이 홈팀·심판 앞을 지나며 악수 → 포메이션 → 킥오프 =====
function introSlots(M) { const homeP = M.mineHome ? 'm' : 'o', awayP = homeP === 'm' ? 'o' : 'm', X0 = 19, SP = 2.5, Y = 44, L = { homeP, awayP, Y, pos: {}, wpH: X0 + 10 * SP, wpA: X0 + 14 * SP };
  sideOf(homeP).forEach((p, i) => { L.pos[homeP + i] = { x: X0 + i * SP, y: Y }; });
  L.ref = { a1: X0 + 11 * SP, m: X0 + 12 * SP, a2: X0 + 13 * SP };
  sideOf(awayP).forEach((p, i) => { L.pos[awayP + i] = { x: X0 + (14 + i) * SP, y: Y }; }); return L; }
function introStart(M) {
  const go = () => { if (!MV) return; if (MV.timer || MV.over) { introClear(); return; } introClear();   /* 12/08 이미 킥오프했거나 끝난 경기면 입장 연출만 치움(요약 뒤 '입장 건너뛰기'가 남던 문제) */ MV.introRef = null; if (MV.ref) { delete MV.ref.a1y; delete MV.ref.a2y; } MV.force = null; MV.introWalk = false; if (!MV.ne) resetPos(M, true); else if (MV.ne.ko) for (const k in MV.ne.ko) { const c = MV.pos[k[0]][+k.slice(1)]; if (c) { c.x = MV.ne.ko[k].x; c.y = MV.ne.ko[k].y; c.vx = c.vy = 0; } } MV.ball.x = 50; MV.ball.y = 32; if (!MV.holder) MV.goalRes = M.mineHome ? 'm' : 'o'; MV.paused = false; PX.ui.sfx('whistle'); lbl('킥오프!'); if (MV.ne) { MV.ne.live = true; MV.goalRes = null; MV.holder = null; } else MV.timer = setInterval(tick, MV.speed); PX.ui.render(); PX.ui.move(); };
  if (MV.fast || MV.hlFast || MV.skipping || !canStageLoose()) { go(); return; }
  const drone = typeof V3D !== 'undefined' && V3D.active();   // 3D 화면이면 입장 전에 드론 중계(약 10초, 12/06)
  const L = introSlots(M); MV.intro = { ph: drone ? 'drone' : 'walk', tm: [], go, L, wp: {} }; MV.paused = true; MV.introWalk = true; MV.force = {}; MV.holder = null; MV.act = null;   // 입장 중엔 공 없음·경기 정지
  [[L.homeP, 48.6], [L.awayP, 51.4]].forEach(([pre, fx]) => sideOf(pre).forEach((p, i) => { const c = MV.pos[pre][i]; if (c) { c.x = fx; c.y = 67 + (pre === L.awayP ? sideOf(pre).length - 1 - i : i) * 1.6; c.vx = c.vy = 0; } MV.force[pre + i] = drone && c ? { x: c.x, y: c.y } : Object.assign({}, L.pos[pre + i]); }));   // 터널에서 두 줄로(드론 중엔 터널 안에서 대기)
  if (!MV.ref) MV.ref = { x: 50, y: 40, a1: 50, a2: 50 }; Object.assign(MV.ref, { x: 50, y: 65.4, a1: 49.2, a1y: 65.2, a2: 50.8, a2y: 65.2 });            // 심판 3명이 앞장서서
  const walk = () => { const I = MV && MV.intro; if (!I || I.ph === 'line' || I.ph === 'shake' || I.ph === 'form') return; I.ph = 'walk'; bcastBar(M, false);
    for (const k in I.L.pos) if (MV.force[k]) MV.force[k] = Object.assign({}, I.L.pos[k]);
    MV.introRef = { mx: L.ref.m, my: L.Y, a1x: L.ref.a1, a1y: L.Y, a2x: L.ref.a2, a2y: L.Y }; lbl('선수 입장');
    I.tm.push(later(() => introLine(M), 26000)); };                                     // 늦어도 26초에 정렬
  MV.ball.x = 50; MV.ball.y = 32; introSkipBtn(true);
  if (drone) { MV.introRef = { mx: 50, my: 65.4, a1x: 49.2, a1y: 65.2, a2x: 50.8, a2y: 65.2 }; MV.intro.t0 = MV.clk || 0; bcastBar(M, true); MV.intro.tm.push(later(walk, 10600)); } else walk();
}
function bcastBar(M, on) {                                                                    // 드론 중계 자막: LIVE 표시 + 두 팀 + 대회 이름(중계 화면처럼)
  let el = document.getElementById('bcast'); if (!on) { if (el) el.remove(); return; }
  const host = document.querySelector('#match .pwrap') || document.querySelector('#match'); if (!host) return;
  if (!el) { el = document.createElement('div'); el.id = 'bcast'; host.appendChild(el); }
  el.innerHTML = `<div class="bclive"><b>LIVE</b><span>딱볼 중계</span></div><div class="bclow"><div class="bct"><i style="background:${esc(M.h.col || '#C8202F')}"></i>${esc(M.h.name)} <em>VS</em> ${esc(M.a.name)}<i style="background:${esc(M.a.col || '#2B5BD7')}"></i></div><div class="bcs">${esc(M.title || '친선 경기')}${MV.refName ? ' · 주심 ' + esc(MV.refName) : ''}</div></div>`; }
function introLine(M) {
  const I = MV && MV.intro; if (!I || I.ph !== 'walk') return; I.ph = 'line'; MV.introWalk = false; for (const k in I.L.pos) if (MV.force && MV.force[k]) MV.force[k] = { x: I.L.pos[k].x, y: I.L.pos[k].y };
  for (const k in (MV.force || {})) { const c = MV.pos[k[0]][+k.slice(1)], F = MV.force[k]; if (c && Math.hypot(c.x - F.x, c.y - F.y) > 4) { c.x = F.x; c.y = F.y; c.vx = c.vy = 0; } }
  { let k = 0; const al = () => { if (!MV || MV.intro !== I || I.ph !== 'line' || ++k > 14) return; for (const q in (MV.force || {})) { const c = MV.pos[q[0]][+q.slice(1)], F = MV.force[q]; if (c) { c.x += (F.x - c.x) * .3; c.y += (F.y - c.y) * .3; c.vx = c.vy = 0; } } I.tm.push(later(al, 100)); }; I.tm.push(later(al, 100)); }   // 줄을 반듯하게
  const h = M.h, a = M.a; fxShow(`<div class="gs" style="font-size:20px;letter-spacing:1px">${esc(h.name)} <span style="color:#FFD23F">VS</span> ${esc(a.name)}</div><div class="gsa">${esc(M.title || '')}${MV.refName ? ' · 주심 ' + esc(MV.refName) : ''}</div>`, 'save', 2800, false);
  I.tm.push(later(() => introShake(M), 3400));
}
function introShake(M) { const I = MV && MV.intro; if (!I || I.ph !== 'line') return; I.ph = 'shake'; lbl('악수'); sideOf(I.L.awayP).forEach((p, i) => { I.wp[i] = 0; }); I.tm.push(later(() => introForm(M), 22000)); }
function introForm(M) { const I = MV && MV.intro; if (!I || (I.ph !== 'shake' && I.ph !== 'line')) return; I.ph = 'form'; lbl('포메이션으로');
  MV.introRef = { mx: 50 - dM_(M) * 6, my: 40, a1x: 50, a1y: 64.2, a2x: 50, a2y: -.2 };
  walkToKickoff(M, () => { if (MV && MV.intro === I && MV.ne && MV.ne.ko) MV.force = Object.assign({}, MV.ne.ko); if (MV && MV.intro === I) later(() => { if (MV && MV.intro === I) I.go(); }, MV.ne ? 900 : 500); }, MV.ne ? 30000 : 10000); }   // 피치 엔진: 모두 자리에 설 때까지 기다린 뒤(최대 30초) 잠깐 멈췄다 휘슬(12/05 "정렬 중에 갑자기 킥오프")
function introSpd(pre, i) { const I = MV.intro; if (!I) return 1; if (I.ph === 'walk') { const p = sideOf(pre)[i]; return .45 * 15 / (8 + PA(p, 'PAC') / 9); } if (I.ph === 'shake') return pre === I.L.awayP ? ((I.wp[i] || 0) < 2 ? .55 : .75) : 1; if (I.ph === 'form') return .7; return 1; }   // 입장 걸음 속도
function introTick(M, dt) { const I = MV.intro; if (!I) return;                                // 매 프레임: 심판 이동·입장 도착 확인·악수 행렬
  if (MV.introRef && MV.ref) { const R = MV.ref, T = MV.introRef, v = 5 * dt, mv = (a, b) => a + clampN(b - a, -v, v); R.x = mv(R.x, T.mx); R.y = mv(R.y, T.my); R.a1 = mv(R.a1, T.a1x); R.a1y = mv(R.a1y != null ? R.a1y : 64.2, T.a1y); R.a2 = mv(R.a2, T.a2x); R.a2y = mv(R.a2y != null ? R.a2y : -.2, T.a2y); }
  if (I.ph === 'walk') { let ok = true; const L = I.L;   // 한 줄로 걸어 나와 차례대로 라인에 올라선 뒤 라인을 따라 자기 자리로(지그재그·겹침 없음)
    for (const pre of [L.homeP, L.awayP]) { const wp = pre === L.homeP ? L.wpH : L.wpA, ord = sideOf(pre).map((p, i) => i).filter(i => MV.pos[pre][i] && L.pos[pre + i]).sort((a, b) => Math.abs(L.pos[pre + b].x - wp) - Math.abs(L.pos[pre + a].x - wp));
      ord.forEach((i, r) => { const c = MV.pos[pre][i], S2 = L.pos[pre + i], onL = c.y <= L.Y + 0.4; let F;
        if (onL) F = { x: S2.x, y: L.Y };
        else { const pv = r > 0 ? MV.pos[pre][ord[r - 1]] : null, pvGone = !pv || (pv.y <= L.Y + 0.4 && Math.abs(pv.x - wp) >= 2.4); F = pvGone ? { x: wp, y: L.Y } : { x: pv.y <= L.Y + 0.4 ? wp : pv.x, y: (pv.y <= L.Y + 0.4 ? L.Y : pv.y) + 1.6 }; }
        MV.force[pre + i] = F; if (Math.hypot(c.x - S2.x, c.y - S2.y) > .9) ok = false; }); }
    if (ok) introLine(M); }
  else if (I.ph === 'shake') { const A = I.L.awayP, yF = I.L.Y + 1.9, KT = I.kt || (I.kt = kickoffTargets(M)); let all = true;
    sideOf(A).forEach((p, i) => { const c = MV.pos[A][i]; if (!c) return; let st = I.wp[i] || 0; const slot = I.L.pos[A + i]; if (!slot) return;
      if (st === 0 && Math.hypot(c.x - slot.x, c.y - yF) < .6) st = 1; if (st === 1 && c.x <= 15.5) st = 2; I.wp[i] = st;
      const pq = i > 0 && (I.wp[i - 1] || 0) < 2 ? MV.pos[A][i - 1] : null;                              // 앞 사람과 2.5 간격 유지(한 줄로 따라감)
      MV.force[A + i] = st === 0 ? { x: slot.x, y: yF } : st === 1 ? { x: pq ? Math.max(14, pq.x + 2.5) : 14, y: yF } : KT[A + i]; if (st < 2) all = false; });
    if (all) introForm(M); } }
function introSkip() { const M = G0() && G0().mm, I = MV && MV.intro; if (!M || !I) return; I.tm.forEach(laterClear); I.tm = []; MV.introRef = null; if (MV.ref) { delete MV.ref.a1y; delete MV.ref.a2y; MV.ref.x = 50 - dM_(M) * 6; MV.ref.y = 40; } I.go(); }   // 건너뛰기: 어느 단계든 바로 킥오프
function introClear() { const I = MV && MV.intro; if (I) I.tm.forEach(laterClear); if (MV) MV.intro = null; introSkipBtn(false); bcastBar(null, false); }
function introSkipBtn(on) { let b = document.getElementById('introSkip'); if (!on) { if (b) b.remove(); return; } if (!b) { b = document.createElement('button'); b.id = 'introSkip'; b.className = 'btn sec'; b.dataset.act = 'mintro'; b.textContent = '입장 건너뛰기 ▸'; $('#match').appendChild(b); } }
function exitAskClose() { const el = document.getElementById('exitq'); if (el) el.remove(); if (MV) { MV.exitAsk = false; MV.last = 0; } }
function exitMatch() { try { vfullToggle(true); } catch (e) {}                                                                              // 경기 폐기: 결과·기록 없이 경기 전 상태로 복귀(경기일은 그대로 남아 다시 진행)
  const el = document.getElementById('exitq'); if (el) el.remove();
  if (!MV) return; const G = G0();
  try { clearInterval(MV.timer); if (MV.raf) cancelAnimationFrame(MV.raf); clearTimeout(PX.fxT); } catch (e) {}
  try { const sn = MV.snap, M = G.mm; if (sn) { const m0 = Core.me(); m0.mor = sn.mor; m0.trust = sn.trust; if (M && M.mine && sn.tac) M.mine.tactic = JSON.parse(sn.tac); } } catch (e) {}
  const was = MV; MV.over = true; MV = null; G.mm = null; G.wcLast = null; S.matchOpen = false; S.mgrGo = false; S.mtab = 'flow'; S.mpout = null;
  $('#match').classList.remove('on'); $('#match').innerHTML = ''; lockOrient('landscape');
  save(); try { if (isM()) mgrPre(); else playPre(); } catch (e) {} render(); toast('경기를 중단했어요 · 처음부터 다시 진행합니다', 3500);
}
function todayOthers(res) {                                                               // 경기 후: 오늘 같은 리그 다른 경기 결과
  try { const G = G0(), c = Core.clubOf(res.h), lg = c && Core.leagueOf(c.lg); if (!lg || !lg.clubs.includes(res.a)) return '';
    const nm = (id) => { const x = Core.clubOf(id); return x ? x.name : '-'; }, rs = lgResults(lg).filter(x => x.day === G.day && x.h !== res.h);
    return rs.length ? `<div class="sec">오늘의 다른 경기 · ${esc(lg.name)}</div><div class="card wcard">${rs.map(x => `<div class="wres"><span class="wt">${esc(nm(x.h))}</span><b>${x.gh} : ${x.ga}</b><span class="wt r">${esc(nm(x.a))}</span></div>`).join('')}</div>` : ''; } catch (e) { return ''; } }
function postCard(r) {                                                                   // 경기 후: 결과·득점·내 기록
  const res = r.res, h = Core.clubOf(res.h), a = Core.clubOf(res.a), evs = (res.evH || []).map(e => [e, h]).concat((res.evA || []).map(e => [e, a])).sort((x, y) => x[0].min - y[0].min);
  const goals = evs.map(([e, c]) => `<div class="li"><span class="dim">${e.min}'</span> ⚽ ${esc(e.sc ? e.sc.name : '')}${e.pen ? ' (PK)' : ''} <span class="dim">${esc(c.name)}${e.as ? ' · 도움 ' + esc(e.as.name) : ''}</span></div>`).join('') || '<div class="dim">득점 없음</div>';
  const me1 = !isM() && r.role !== 'bench' && r.role !== 'inj' && r.role !== 'sus' && r.role !== 'away' ? `<div class="tiles">${tile('평점', r.rating ? f1(r.rating) : '-', '')}${tile('골', r.myGoals || 0, '')}${tile('도움', r.myAssists || 0, '')}</div>` : '';
  const k = r.mineGoals > r.oppGoals ? '승리' : r.mineGoals < r.oppGoals ? '패배' : '무승부';
  const next = S.postIv ? `<button class="btn wide" data-act="postiv">인터뷰 🎙️</button>` : `<button class="btn wide" data-act="close">확인</button>`;
  return `<div class="dim">${esc(r.title || '')} · 경기 종료</div><div class="ttl">${k} ${r.mineGoals} : ${r.oppGoals}</div><div class="vs"><div>${crest(h, 34)}<div>${esc(h.name)}</div></div><b>${res.gh} : ${res.ga}</b><div>${crest(a, 34)}<div>${esc(a.name)}</div></div></div>
  ${cols(`${r.mvp ? `<div class="card gl"><div>⭐ 경기 MVP · <b>${esc(r.mvp.name)}</b>${r.mvp.me ? ' <span class="tag">나</span>' : ''}</div></div>` : ''}${me1}<div class="dim">자세한 기록은 순위 탭과 내 선수 화면에서 볼 수 있습니다.</div>${next}`, `<div class="sec">득점</div><div class="card">${goals}</div>${todayOthers(res)}`)}`;
}
function plPressModal() { const pr = G0().plPress; if (!pr) return '';
  if (pr.done) { const d = pr.done, chip = (l, v) => v ? `<span class="tag ${v < 0 ? 'warn' : ''}">${l} ${v > 0 ? '+' : ''}${v}</span>` : ''; return `<div class="ttl">🎤 경기 후 인터뷰</div><div class="card"><div>${esc(d.text)}</div><div class="row g8" style="margin-top:8px;flex-wrap:wrap">${chip('사기', d.mo)}${chip('신뢰', d.tr)}${chip('인지도', d.fa)}</div></div><button class="btn wide" data-act="close">확인</button>`; }
  return `<div class="ttl">🎤 경기 후 인터뷰</div><div class="card"><b>${esc(pr.q)}</b></div>${pr.opts.map(o => `<button class="btn sec wide" data-act="plpress" data-id="${o.id}">${esc(o.t)}</button>`).join('')}<button class="btn sec wide" data-act="close" style="opacity:.7">인터뷰 사양</button>`; }
function endMatchUI() {
  if (MV && MV.raf) cancelAnimationFrame(MV.raf);
  const ctx0 = G0().mm && G0().mm.ctx; G0().wcLast = null;
  const mm0 = G0().mm, snap = (MV && mm0 && !mm0.xt && MV.mst && MV.ost) ? { mineId: mm0.mineHome ? mm0.h.id : mm0.a.id, my: mm0.mine.name, op: mm0.opp.name, mst: MV.mst.map(p => ({ n: p.name, sub: p.sub, fin: PA(p, 'FIN') })), ost: MV.ost.map(p => ({ n: p.name, sub: p.sub, fin: PA(p, 'FIN') })) } : null;
  try { anaSave(G0().mm); } catch (e) {}
  const r = Core.finishMine(); $('#match').classList.remove('on'); lockOrient('landscape'); S.matchOpen = false; MV = null; save();
  try { S.postIv = null; if (G0().mode === 'mgr' && !G0().wc && !G0().mgr.sacked) { if (Core.mgrPressGen()) S.postIv = 'mgr'; } else if (G0().mode !== 'mgr' && Core.plPressGen(r)) S.postIv = 'pl'; } catch (e) {}
  try { S.modalKind = 'post'; S.modal = postCard(r); } catch (e) {}   // 경기 결과 카드 → (인터뷰)
  const rt = r.rating ? ` · 평점 ${f1(r.rating)}` : ''; { const wl = G0().wcLast; if (wl && snap) { render(); etShow(etBuild(snap, wl, r.res)); return; } toast(wl ? `종료 ${r.res.gh}-${r.res.ga} · ${wl.pen ? '연장 ' + wl.et.join(':') + ' 후 승부차기 ' : '연장전 ' + wl.et.join(':') + ' · '}${Core.clubOf(wl.w).name} 승` : `종료 ${r.res.gh}-${r.res.ga}${rt}`); } render();
}
// ---------- 렌더 ----------
// ===================== 감독 모드 화면 =====================
const isM = () => { try { return !!(Core.G && Core.G.mode === 'mgr'); } catch (e) { return false; } };
const MNAV = [['home', '홈'], ['squad', '선수단'], ['mtac', '전술'], ['mkt', '이적'], ['mclub', '구단'], ['league', '순위']];
const POSL = ['ALL', 'GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST'];
const roleNm = (id) => { const R = Core.Eng.ROLES[id]; return R ? R.name : (id || '-'); };
function ddakLogo(sz) {                                                                      // 딱알 솔루션 통일 로고: 빨간 둥근 사각형 + 흰 'ㄷ' 두 개
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" aria-label="딱알 솔루션" style="flex:none;display:block"><rect width="100" height="100" rx="24" fill="#E23B2A"/><path d="M47 31H25V69H47M79 31H57V69H79" fill="none" stroke="#FFF8EE" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function modeView() {
  return `<div class="top"><div>${pixLogo(92)}</div><div class="dim">딱볼BFM · 블록풋볼매니저</div></div><div class="body"><div class="dim">어떤 길로 시작할까요? 나라·리그(월드) 선택은 다음 단계입니다.</div><div class="g3">
  <div class="card lnk modec" data-act="mode" data-id="player"><div><div class="mi">⚽</div><b>선수 육성 모드</b><div class="dim">유스·신인에서 출발해 훈련과 경기 속 선택으로 한 명의 선수를 월드클래스로 키웁니다.</div></div></div>
  <div class="card lnk modec" data-act="mode" data-id="mgr"><div><div class="mi">📋</div><b>감독 모드</b><div class="dim">구단을 맡아 선발·포메이션·역할·팀 지시를 직접 정하고, 이적 시장과 이사회 신임을 관리하며 시즌 목표에 도전합니다. 경기는 직접 관전하거나 요약으로 빠르게 진행할 수 있습니다.</div></div></div>
  <div class="card lnk modec" data-act="mode" data-id="wc"><div><div class="mi">🌍</div><b>월드컵 모드</b><div class="dim">48개국 중 한 나라의 감독이 되어 조별리그부터 결승까지 한 대회를 치릅니다. 선발·전술·교체를 직접 정하고, 우승에 도전하세요. 월드 생성 없이 바로 시작합니다.</div></div></div></div>
  ${Object.keys(S.slots || {}).length ? `<div class="sec">저장된 게임 불러오기</div><div class="g2">${slotRows(false)}</div>` : ''}<div class="ddak">${ddakLogo(22)}<span>딱알 솔루션</span></div></div>`;
}
function mcreateView() {
  const c = S.cr, G = G0(); if (!S.sel.includes(c.cc)) c.cc = S.sel[0];
  const offers = Core.mgrOffers(c.cc); if (!offers.some(o => o.id === c.mclub)) c.mclub = offers.length ? (offers[1] || offers[0]).id : null;
  const ch = (key, arr, map) => `<div class="chips w">${arr.map(v => `<button class="chip ${c[key] === v ? 'on' : ''}" data-act="cr" data-k="${key}" data-id="${v}">${map ? map[v] : v}</button>`).join('')}</div>`;
  const sw = (key, map) => `<div class="chips">${Object.keys(map).map(v => `<button class="sw ${c[key] === v ? 'on' : ''}" data-act="cr" data-k="${key}" data-id="${v}" style="background:#${map[v]}" aria-label="${v}"></button>`).join('')}</div>`;
  const natOpts = ['KOR'].concat(Core.NAT_CODES.filter(x => x !== 'KOR')).map(n => `<option value="${n}" ${c.nat === n ? 'selected' : ''}>${Core.NATK(n)}</option>`).join('');
  const cards = offers.map(o => { const cl = Core.clubOf(o.id); return `<div class="card mclub ${c.mclub === o.id ? 'on' : ''}" data-act="mclub" data-id="${o.id}"><div class="row g8">${crest(cl, 30)}<div class="grow"><b>${esc(o.name)}</b><div class="dim">${esc(o.tag)}</div></div><span class="tag">전력 ${o.strength}</span></div><div class="dim">목표: ${esc(o.goal)} · 예산 ${o.cash}억 원 · 현재 전력 ${o.rank}/${o.n}위</div></div>`; }).join('');
  return `<div class="top"><div class="ttl">감독 만들기</div><div class="dim">${Core.fmtDate(G.day)} 부임</div></div><div class="body"><div class="hcols"><div class="hcol"><div class="card row g8"><span class="spr" style="width:96px;height:204px;background-image:url(${sprite({ skin: c.skin, hair: c.hair, style: c.style }, ['#2B3A55', '#F3F3F3'])})"></span><div class="grow"><div class="dim">이름</div><input id="nm" value="${esc(c.name)}" maxlength="${NM_MAX}"><div class="dim" style="margin-top:8px">감독으로 부임합니다. 선수단은 구단이 가진 선수들입니다.</div></div></div>
  <div class="sec">국적</div><select id="natsel">${natOpts}</select>
  <div class="sec">피부색</div>${sw('skin', SKIN_C)}<div class="sec">머리 모양</div>${ch('style', Object.keys(STYLE_N), STYLE_N)}<div class="sec">머리 색</div>${sw('hair', HAIR_C)}</div><div class="hcol">
  <div class="sec">리그 국가</div><div class="chips w">${S.sel.map(x => `<button class="chip ${c.cc === x ? 'on' : ''}" data-act="cr" data-k="cc" data-id="${x}">${Core.FLAG[x] || ''} ${CO[x].name}</button>`).join('')}</div>
  <div class="sec">부임 구단 <span class="dim">제안 3곳 중 선택</span></div>${cards || '<div class="dim">이 나라에는 1부 구단이 없습니다.</div>'}
  <button class="btn wide" data-act="mstart" ${c.mclub == null ? 'disabled' : ''}>감독 시작</button></div></div></div>`;
}
function wcselView() {
  const c = S.cr, W = Core.WCN;
  const codes = Object.keys(W).sort((a, b) => W[b][2] - W[a][2]); if (!c.wcn) c.wcn = HOME_CC && W[HOME_CC] ? HOME_CC : 'KOR';
  const ch = (key, arr, map) => `<div class="chips w">${arr.map(v => `<button class="chip ${c[key] === v ? 'on' : ''}" data-act="cr" data-k="${key}" data-id="${v}">${map ? map[v] : v}</button>`).join('')}</div>`;
  const sw = (key, map) => `<div class="chips">${Object.keys(map).map(v => `<button class="sw ${c[key] === v ? 'on' : ''}" data-act="cr" data-k="${key}" data-id="${v}" style="background:#${map[v]}" aria-label="${v}"></button>`).join('')}</div>`;
  const cards = codes.map((k, i) => `<div class="wcn ${c.wcn === k ? 'on' : ''}" data-act="wcpick" data-id="${k}"><div class="wcf">${(Core.FLAG[k] || W[k][1] || '')}</div><div class="wcnm">${esc(Core.NATK(k))}</div><div class="wcs"><i style="width:${Math.round((W[k][2] - 58) / 28 * 100)}%"></i></div><div class="dim s11">${i < 8 ? '우승 후보' : i < 20 ? '강팀' : i < 34 ? '중위권' : '도전자'} · ${W[k][2]}</div></div>`).join('');
  return `<div class="top"><div class="ttl">월드컵 모드 <span class="dim">· 2026</span></div></div><div class="body"><div class="hcols"><div class="hcol"><div class="card row g8"><span class="spr" style="width:96px;height:204px;background-image:url(${sprite({ skin: c.skin, hair: c.hair, style: c.style }, ['#2B3A55', '#F3F3F3'])})"></span><div class="grow"><div class="dim">감독 이름</div><input id="nm" value="${esc(c.name)}" maxlength="${NM_MAX}"><div class="dim" style="margin-top:8px">시작하면 먼저 26명 최종 명단을 직접 뽑습니다. 약한 나라일수록 목표가 낮고 이변의 재미가 큽니다.</div></div></div>
  <div class="sec">피부색</div>${sw('skin', SKIN_C)}<div class="sec">머리 모양</div>${ch('style', Object.keys(STYLE_N), STYLE_N)}<div class="sec">머리 색</div>${sw('hair', HAIR_C)}
  <div class="sec">조 편성 방식</div><div class="row g8"><button class="chip ${(c.wcdraw || 'real') === 'real' ? 'on' : ''}" data-act="cr" data-k="wcdraw" data-id="real" style="flex:1">실제 2026 월드컵 조</button><button class="chip ${c.wcdraw === 'rand' ? 'on' : ''}" data-act="cr" data-k="wcdraw" data-id="rand" style="flex:1">랜덤 조 추첨</button></div><div class="dim">${(c.wcdraw || 'real') === 'real' ? '2025년 12월 실제 추첨 결과(A~L조) 그대로 진행합니다.' : '48개국을 전력순 4개 포트로 나눠 무작위로 조를 추첨합니다.'}</div></div><div class="hcol"><div class="sec">맡을 나라 <span class="dim">${esc(Core.NATK(c.wcn))}</span></div><div class="wcgrid">${cards}</div>
  <div class="dim" style="text-align:center">시작을 누르면 <b>실제 조 / 랜덤 조</b>를 고릅니다</div><button class="btn wide" data-act="wcstart">월드컵 시작</button><button class="btn sec wide" data-act="modeback">← 모드 선택</button></div></div></div>`;
}
function wcSquadView() {
  const G = Core.G, club = Core.clubOf(Core.me().club), pick = S.wcPick || (S.wcPick = new Set()), f = S.wcf || 'ALL';
  const ORD = ['GK','CB','FB','DM','CM','AM','W','ST'];
  const all = club.pl.map(id => G.players[id]).filter(Boolean).sort((a, b) => ORD.indexOf(a.sub) - ORD.indexOf(b.sub) || b.ovr - a.ovr);
  const cnt = (...ss) => all.filter(p => pick.has(p.id) && ss.includes(p.sub)).length, n = pick.size;
  const info = Core.wcInfo(), gtxt = info && info.gi >= 0 ? String.fromCharCode(65 + info.gi) + '조 · ' + info.groups[info.gi].teams.filter(t => t !== club.id).map(t => Core.clubOf(t).name).join(', ') : '';
  const list = all.filter(p => f === 'ALL' || p.sub === f);
  const chips = `<div class="chips">${POSL.map(k => `<button class="chip ${f === k ? 'on' : ''}" data-act="wcsqf" data-id="${k}">${k === 'ALL' ? '전체' : k}</button>`).join('')}</div>`;
  const rows = list.map(p => `<div class="card sqr ${pick.has(p.id) ? 'on' : ''}" data-act="wcsq" data-id="${p.id}" style="${pick.has(p.id) ? 'border-color:#C6F36B' : 'opacity:.72'}"><span class="tag pos">${p.sub}</span><div class="grow"><b>${esc(p.name)}</b>${p.star ? ' <span class="tag">★스타</span>' : ''}<div class="dim s11">${p.age}세 · 능력 ${p.ovr}</div></div><b style="font-size:18px">${pick.has(p.id) ? '✅' : '⬜'}</b></div>`).join('');
  return `<div class="top"><div class="ttl">선수 선발 <span class="dim">· ${esc(club.name)}</span></div></div><div class="body"><div class="card"><div class="row"><b>${n} / 26명</b><span class="dim">후보 ${all.length}명</span></div><div class="dim">GK ${cnt('GK')} · DF ${cnt('CB', 'FB')} · MF ${cnt('DM', 'CM', 'AM')} · FW ${cnt('W', 'ST')} <span class="dim">(최소 3 / 8 / 5 / 5)</span></div>${gtxt ? `<div class="dim" style="margin-top:4px">내 조: ${esc(gtxt)}</div>` : ''}<div class="row g8" style="margin-top:8px"><button class="btn sec" data-act="wcsqauto" style="flex:1">추천 명단으로</button><button class="btn" data-act="wcsqok" style="flex:1">선발 확정</button></div></div>${chips}<div class="g2">${rows}</div></div>`;
}
const WNAV = [['home', '홈'], ['squad', '선수단'], ['mtac', '전술'], ['wcg', '대진·순위'], ['news', '뉴스']];
const isW = () => { try { return !!(Core.G && Core.G.wc); } catch (e) { return false; } };
function wcRow(id, mine, adv, i) {
  const c = Core.clubOf(id), G = G0(), t = G.comps.find(x => x.id === 'WC').groups.find(g => g.teams.includes(id)).table[id];
  return `<tr class="${id === mine ? 'hl' : ''}"><td>${i + 1}</td><td>${clubLink(id)}</td><td>${t.p}</td><td>${t.w}-${t.d}-${t.l}</td><td>${t.gf - t.ga >= 0 ? '+' : ''}${t.gf - t.ga}</td><td><b>${t.pts}</b></td></tr>`;
}
function wcGroupTable(gi, info) {
  const g = info.groups[gi], names = 'ABCDEFGHIJKL';
  return `<div class="sec">${names[gi]}조</div><table class="tb wct"><tr><th>#</th><th>팀</th><th>경기</th><th>승무패</th><th>득실</th><th>승점</th></tr>${g.teams.map((id, i) => wcRow(id, info.mine, i < 2, i)).join('')}</table>`;
}
function wcTieRow(t, mine) {
  const a = Core.clubOf(t.a), b = Core.clubOf(t.b), done = t.w != null;
  const sc = done ? `<b>${t.sa}:${t.sb}</b>${t.pen ? ' <span class="tag">승부차기</span>' : t.et ? ' <span class="tag">연장</span>' : ''}` : '<span class="dim">vs</span>';
  return (t.third ? '<div class="dim" style="margin:6px 0 2px">3·4위전</div>' : '') + `<div class="tie ${t.a === mine || t.b === mine ? 'hl' : ''}"><div class="${done && t.w === t.a ? 'tw' : ''}">${crest(a, 18)} ${esc(a.name)}</div><div class="tsc">${sc}</div><div class="${done && t.w === t.b ? 'tw' : ''}" style="text-align:right">${esc(b.name)} ${crest(b, 18)}</div></div>`;
}
function wcView() {
  const info = Core.wcInfo(), G = G0(); if (!info) return '';
  const tabs = [['grp', '조별리그'], ['ko', '토너먼트']]; const tab = S.wct || (info.stage === 'G' ? 'grp' : 'ko');
  let body = '';
  if (tab === 'grp') {
    const mineFirst = [info.gi].concat(info.groups.map((_, i) => i).filter(i => i !== info.gi));
    body = mineFirst.map(i => wcGroupTable(i, info)).join('');
  } else {
    const rounds = info.hist.concat(info.stage === 'END' ? [] : [{ rl: info.rl, ties: info.ties }]);
    body = rounds.length ? rounds.slice().reverse().map(r => `<div class="sec">${esc(r.rl)}</div><div class="card">${r.ties.map(t => wcTieRow(t, info.mine)).join('')}</div>`).join('') : '<div class="dim">조별리그가 끝나면 32강 대진이 나옵니다.</div>';
  }
  return mgrTop() + `<div class="body"><div class="chips">${tabs.map(([k, n]) => `<button class="chip ${tab === k ? 'on' : ''}" data-act="wct" data-id="${k}">${n}</button>`).join('')}</div>${body}</div>`;
}
function wcHomeView() {
  const G = G0(), g = G.mgr, m = Core.me(), c = Core.clubOf(m.club), info = Core.wcInfo(), nf = nextFixture(m.club);
  const names = 'ABCDEFGHIJKL', over = info.stage === 'END';
  let status = info.stage === 'G' ? `조별리그 ${names[info.gi]}조` : over ? '대회 종료' : info.rl;
  const out = info.out;
  const hero = `<div class="chero" style="background:linear-gradient(135deg,${c.col},${c.col2})"><div class="cshade"></div><div class="crow">${crest(c, 56)}<div><div class="ctn">${esc(c.name)} 대표팀</div><div class="cdn">${esc(status)} · 전력 ${Math.round(c.strength)} (세계 ${g.rank}위권)</div></div></div><div class="cmeta"><span>목표 <b>${esc(g.wcGoal)}</b></span><span>전적 <b>${g.w}승 ${g.d}무 ${g.l}패</b></span></div></div>`;
  let banner = '';
  if (over) banner = `<div class="card ${info.champ === m.club ? 'gl' : ''}"><b>${info.champ === m.club ? '🏆 월드컵 우승!' : '대회 종료'}</b><div class="dim">우승: ${esc(Core.clubOf(info.champ).name)} · 내 성적: ${esc(out || '-')}</div><button class="btn wide" data-act="wcnew">새 게임 시작</button></div>`;
  else if (out) banner = `<div class="card warn"><b>${esc(out)}</b><div class="dim">우리 대표팀의 대회가 끝났습니다. 남은 경기를 진행해 결과를 지켜보세요.</div></div>`;
  let nx = '';
  if (G.pendingMine) nx = `<div class="card gl"><b>오늘은 경기일입니다</b><div class="dim">${esc(Core.clubOf(G.pendingMine.h).name)} vs ${esc(Core.clubOf(G.pendingMine.a).name)}</div><button class="btn wide" data-act="mpre">경기 준비 ⚽</button></div>`;
  else if (nf && !over && !out) { const h = Core.clubOf(nf.h), a = Core.clubOf(nf.a), d = nf.day - G.day, op = nf.h === m.club ? a : h; nx = `<div class="card"><div class="row nxr"><span class="dim">다음 경기 · ${Core.fmtDate(nf.day)} ${d === 0 ? '· 오늘' : '· D-' + d}</span><span class="tag">${esc(nf.label)}</span></div><div class="vs"><div>${crest(h, 30)}<div>${esc(h.name)}</div></div><b>vs</b><div>${crest(a, 30)}<div>${esc(a.name)}</div></div></div><div class="dim">상대 전력 ${Math.round(op.strength)} · 우리 ${Math.round(c.strength)}</div></div>`; }
  const grp = info.stage === 'G' ? wcGroupTable(info.gi, info) : '';
  const L = Core.mgrLineup(), inj = L.injured.length ? `<div class="card warn"><b>부상자 ${L.injured.length}명</b><div class="dim">${L.injured.slice(0, 6).map(p => esc(p.name) + '(' + p.inj + '일)').join(' · ')}</div></div>` : '';
  const news = G.news.filter(n => n.me).slice(0, 5).map(n => `<div class="li"><span class="dim">${Core.fmtDate(n.d).slice(5, 10)}</span> ${esc(n.text)}</div>`).join('') || '<div class="dim">아직 소식이 없습니다.</div>';
  return mgrTop() + `<div class="body">${hero}${banner}${nx}${grp}${inj}<div class="sec">대표팀 소식</div><div class="card">${news}</div></div>`;
}
function mgrTop() {
  const G = G0(), m = Core.me(), c = Core.clubOf(m.club);
  return `<div class="top"><div><div class="dim">${Core.fmtDate(G.day)}</div><div class="ttl">${pmName(esc(G.mgr.name))} 감독 <span class="dim">${Core.NATK(m.nat)}</span></div></div><div class="row g8"><div class="pill" data-act="club" data-id="${m.club}">${crest(c, 18)}${esc(c.name)} ›</div><button class="btn sm sec shopb" data-act="shop0">상점</button><button class="gear" data-act="settings" aria-label="설정">⚙</button></div></div>`;
}
function mgrHomeView() {
  const G = G0(), g = G.mgr, m = Core.me(), c = Core.clubOf(m.club), st = Core.mgrStanding(), nf = nextFixture(m.club), L = Core.mgrLineup(), sq = Core.mgrSquad();
  const bd = Math.round(g.board), bc = bd >= 65 ? '#C6F36B' : bd >= 35 ? '#FFD46B' : '#FF7A6B', bt = bd < 25 ? '⚠ 경질 위험' : bd >= 75 ? '매우 신뢰' : bd >= 50 ? '안정' : '불안';
  const ontrack = st ? st.rank <= g.target : true;
  const board = `<div class="card"><div class="row"><b>이사회 신임</b><span class="tag ${bd < 35 ? 'warn' : ''}">${bt}</span></div><div class="mbar"><i style="width:${bd}%;background:${bc}"></i></div><div class="row"><span class="dim">목표</span><b>${g.target}위 이내</b></div><div class="row"><span class="dim">순위</span>${st && !st.p ? '<b class="dim">개막 전</b>' : `<b style="color:${ontrack ? '#C6F36B' : '#FFB27A'}">`}${st && !st.p ? '' : st ? st.rank + '위/' + st.n + ' · ' + st.pts + '점</b>' : '-</b>'}</div></div>`;
  let nx = '';
  if (G.pendingMine) nx = `<div class="card gl"><b>오늘은 경기일입니다</b><div class="dim">${esc(Core.clubOf(G.pendingMine.h).name)} vs ${esc(Core.clubOf(G.pendingMine.a).name)}</div><button class="btn wide" data-act="mpre">경기 준비 ⚽</button></div>`;
  else if (nf) { const h = Core.clubOf(nf.h), a = Core.clubOf(nf.a), d = nf.day - G.day, op = nf.h === m.club ? a : h; nx = `<div class="card"><div class="row nxr"><span class="dim">다음 경기 · ${Core.fmtDate(nf.day)} ${d === 0 ? '· 오늘' : '· D-' + d}</span><span class="tag">${(Core.rivalOf(c) === op.id) ? '🔥 라이벌전 · ' : ''}${esc(nf.label)}</span></div><div class="vs"><div>${crest(h, 30)}<div>${esc(h.name)}</div></div><b>vs</b><div>${crest(a, 30)}<div>${esc(a.name)}</div></div></div><div class="dim">상대 전력 ${Math.round(op.strength)} · 우리 ${Math.round(c.strength)}</div></div>`; }
  const inj = L.injured.length ? `<div class="card warn"><b>부상자 ${L.injured.length}명</b><div class="dim">${L.injured.slice(0, 6).map(p => esc(p.name) + '(' + p.inj + '일)').join(' · ')}</div></div>` : '';
  const news = G.news.filter(n => n.me).slice(0, 5).map(n => `<div class="li"><span class="dim">${Core.fmtDate(n.d).slice(5, 10)}</span> ${esc(n.text)}</div>`).join('') || '<div class="dim">아직 소식이 없습니다.</div>';
  const hist = g.seasons.length ? `<div class="sec">지난 시즌</div><div class="card">${g.seasons.slice(-5).reverse().map(s => `<div class="li">${esc(s.season)} · ${esc(s.club)} ${s.rank}위 <span class="tag ${s.ok ? '' : 'warn'}">${s.ok ? '목표 달성' : '미달'}</span></div>`).join('')}</div>` : '';
  const L1 = `${board}${isW() ? '' : tourCard()}${nx}<div class="tiles">${tile('예산', g.cash + '억', '이적 자금')}${tile('전적', g.w + '-' + g.d + '-' + g.l, '승-무-패')}${tile('선수단', sq.length + '명', '16~30')}${tile('전력', Math.round(c.strength), '1부 평균 비교')}</div>
`;
  const M2 = `${inj}<div class="sec">구단 소식</div><div class="card">${news}</div>${isW() ? '' : worldCards(m.club, 'news')}${hist}`;
  return mgrTop() + `<div class="body">${cols3(L1, M2, isW() ? '' : worldCards(m.club, 'rt'))}</div>`;
}
function mgrSquadView() {
  const sq = Core.mgrSquad(), L = Core.mgrLineup(), xi = new Set(L.slots.map(e => e.p.id)), f = S.sqf || 'ALL';
  const list = sq.filter(p => f === 'ALL' || p.sub === f).sort((a, b) => b.ovr - a.ovr);
  const chips = `<div class="chips">${POSL.map(k => `<button class="chip ${f === k ? 'on' : ''}" data-act="sqf" data-id="${k}">${k === 'ALL' ? '전체' : k}</button>`).join('')}</div>`;
  const rows = list.map(p => `<div class="card sqr" data-act="pl" data-id="${p.id}"><span class="tag pos">${p.sub}</span><div class="grow"><b>${esc(p.name)}</b>${xi.has(p.id) ? ' <span class="tag">선발</span>' : ''}${p.inj > 0 ? ` <span class="tag warn">부상 ${p.inj}일</span>` : ''}${susTag(p)}<div class="dim">${p.age}세 · ${Core.NATK(p.nat)} · 계약 ${p.ct ? p.ct.until : '-'} · 가치 ${Core.mgrValue(p)}억</div></div><b class="ovr">${p.ovr}</b>${isW() ? '' : `<button class="btn sec sm" data-act="msell" data-id="${p.id}">${S.sellArm === p.id ? '확정?' : '매각'}</button>`}</div>`).join('');
  return mgrTop() + `<div class="body"><div class="row"><b>선수단 ${sq.length}명</b><span class="dim">${isW() ? '탭하면 능력치' : '탭하면 능력치 · 매각은 이적 시장 기간에만'}</span></div>${chips}<div class="g2">${rows || '<div class="dim">선수가 없습니다.</div>'}</div></div>`;
}
function mgrTacView() {
  const L = Core.mgrLineup(), t = L.tactic, E = Core.Eng, G = G0();
  const forms = `<div class="chips w">${E.FORM_IDS.map(f => `<button class="chip ${t.formation === f ? 'on' : ''}" data-act="mform" data-id="${f}">${f}</button>`).join('')}</div>`;
  const ins = Object.keys(INSTR_L).map(k => `<div class="inrow"><span class="dim">${INSTR_L[k][0]}</span><div class="seg">${INSTR_L[k][1].map((n, v) => `<button class="${(t[k] == null ? 1 : t[k]) === v ? 'on' : ''}" data-act="minstr" data-k="${k}" data-id="${v}">${n}</button>`).join('')}</div></div>`).join('');
  const slots = L.slots.map((e, i) => { const rs = (E.SLOT_ROLES[e.slot] || []).map(id => `<option value="${id}" ${e.role === id ? 'selected' : ''}>${esc(roleNm(id))}</option>`).join('');
    return `<div class="card slotr ${S.msel === i ? 'on' : ''}"><span class="tag pos">${e.slot}</span><div class="grow" data-act="mslot" data-id="${i}"><b>${esc(e.p.name)}</b> <span class="dim">${e.p.sub} · ${e.p.ovr}${e.fam < 0.97 ? ' · <i style="color:#FFB27A;font-style:normal">낯선 포지션</i>' : ''}</span></div><select class="rsel" data-slot="${i}">${rs}</select></div>`; }).join('');
  let pick = '';
  if (S.msel != null && L.slots[S.msel]) { const sl = L.slots[S.msel], cand = L.bench.concat(L.slots.filter((e, i) => i !== S.msel).map(e => e.p)).sort((a, b) => ((b.sub === sl.slot) - (a.sub === sl.slot)) || (b.ovr - a.ovr));
    pick = `<div class="card gl"><b>${esc(sl.slot)} 자리에 넣을 선수</b><div class="dim">같은 포지션이 위에 나옵니다. 이미 선발인 선수를 고르면 서로 자리를 바꿉니다.</div>${cand.slice(0, 18).map(p => `<div class="sqr mini" data-act="mpick" data-id="${p.id}"><span class="tag pos">${p.sub}</span><div class="grow">${esc(p.name)}${L.slots.some(e => e.p.id === p.id) ? ' <span class="dim">(선발)</span>' : ''}</div><b>${p.ovr}</b></div>`).join('')}</div>`; }
  const bench = L.bench.slice(0, 10).map(p => `<div class="sqr mini" data-act="pl" data-id="${p.id}"><span class="tag pos">${p.sub}</span><div class="grow">${esc(p.name)}</div><b>${p.ovr}</b></div>`).join('');
  return mgrTop() + `<div class="body">${cols3(`<div class="sec">포메이션</div>${forms}<div class="sec">팀 지시</div><div class="card tins">${ins}</div>`, `<div class="row"><div class="sec" style="margin:0">선발 11명</div>${L.custom ? '<span class="tag">직접 선택</span>' : '<span class="tag warn">추천 11명</span>'}</div><div class="dim">출전시킬 선수는 직접 고르세요: 선수 이름을 탭 → 아래 목록에서 넣을 선수를 탭하면 교체됩니다. 오른쪽에서 역할도 고를 수 있습니다.${L.custom ? '' : ' 바꾸지 않으면 컴퓨터가 고른 추천 11명이 출전합니다.'}</div>${L.custom ? '<button class="btn sec sm" data-act="mauto" style="margin-top:6px">추천 선발로</button>' : ''}${slots}`, `${pick}<div class="sec">벤치 후보 <span class="dim">상위 ${Math.min(10, L.bench.length)}명</span></div><div class="card xi1">${bench || '<div class="dim">후보가 없습니다.</div>'}</div>`)}</div>`;
}
function mgrMktView() {
  const g = G0().mgr, w = Core.mgrWin(), f = S.mkf || 'ALL';
  const list = Core.mgrMarket(f).slice(0, 40);
  const chips = `<div class="chips">${POSL.map(k => `<button class="chip ${f === k ? 'on' : ''}" data-act="mkf" data-id="${k}">${k === 'ALL' ? '전체' : k}</button>`).join('')}</div>`;
  const rows = list.map(o => `<div class="card sqr" data-act="pl" data-id="${o.p.id}"><span class="tag pos">${o.p.sub}</span><div class="grow"><b>${esc(o.p.name)}</b><div class="dim">${o.p.age}세 · ${esc(o.club)} · 계약 ${o.p.ct ? o.p.ct.until : '-'}</div></div><b class="ovr">${o.p.ovr}</b><button class="btn sm ${o.price > g.cash ? 'sec' : ''}" data-act="mbuy" data-id="${o.p.id}">${o.price}억</button></div>`).join('');
  return mgrTop() + `<div class="body"><div class="card"><div class="row"><b>이적 자금 ${g.cash}억 원</b><span class="tag ${w.open ? '' : 'warn'}">${w.open ? '시장 열림' : w.days + '일 뒤 개장'}</span></div><div class="dim">같은 리그 1부 구단 선수를 영입합니다. 선수단은 16~30명을 유지해야 합니다. 가치는 종합·나이로 정해집니다.</div></div>${chips}<div class="g2">${rows || '<div class="dim">해당 포지션 선수가 없습니다.</div>'}</div></div>`;
}
function sackView() {
  const G = G0(), g = G.mgr, c = Core.clubOf(Core.me().club), jobs = Core.mgrJobs();
  return `<div class="top"><div class="ttl">경질</div></div><div class="body"><div class="card warn"><b>${esc(c.name)} 이사회가 ${esc(g.name)} 감독과 결별을 발표했습니다</b><div class="dim">성적 부진으로 이사회 신임을 잃었습니다. 다른 구단의 제안 중 하나를 골라 새로 시작하세요.</div></div>
  ${jobs.map(o => { const cl = Core.clubOf(o.id); return `<div class="card mclub" data-act="mjob" data-id="${o.id}"><div class="row g8">${crest(cl, 30)}<div class="grow"><b>${esc(o.name)}</b><div class="dim">${esc(o.tag)}</div></div><span class="tag">전력 ${o.strength}</span></div><div class="dim">목표: ${esc(o.goal)} · 예산 ${o.cash}억 원</div></div>`; }).join('') || '<div class="dim">제안이 없습니다.</div>'}</div>`;
}

// ----- 구단 탭: 팬·라이벌·재정·스태프·트로피장 -----
function trophySvg(col, sz) { return `<svg width="${sz||34}" height="${sz||34}" viewBox="0 0 12 12" shape-rendering="crispEdges"><g fill="${col}"><rect x="3" y="1" width="6" height="1"/><rect x="3" y="2" width="6" height="3"/><rect x="2" y="2" width="1" height="2"/><rect x="9" y="2" width="1" height="2"/><rect x="4" y="5" width="4" height="1"/><rect x="5" y="6" width="2" height="2"/><rect x="3" y="9" width="6" height="2"/></g><rect x="4" y="2" width="1" height="2" fill="#fff" opacity=".45"/></svg>`; }
function finSpark(log) {
  if (!log || log.length < 2) return '<div class="dim">월말 데이터가 쌓이면 예산 추이가 표시됩니다.</div>';
  const mx = Math.max(...log.map(x => x.cash)), mn = Math.min(...log.map(x => x.cash)), W = 300, H = 56, rg = Math.max(1, mx - mn);
  const pts = log.map((x, i) => `${(i / (log.length - 1) * W).toFixed(1)},${(H - 4 - (x.cash - mn) / rg * (H - 8)).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#C6F36B" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><div class="row dim"><span>${log[0].y}.${log[0].m}</span><span>${log[log.length - 1].y}.${log[log.length - 1].m}</span></div>`;
}
function mgrClubView() {
  const G = G0(), g = Core.mgrX(), m = Core.me(), c = Core.clubOf(m.club), rv = Core.rivalOf(c), rc = rv != null ? Core.clubOf(rv) : null, ft = Core.mgrFanText();
  const fb = (v, col) => `<div class="mbar"><i style="width:${Math.round(v)}%;background:${col}"></i></div>`;
  const fcol = g.fans >= 60 ? '#C6F36B' : g.fans >= 35 ? '#FFD46B' : '#FF7A6B', mcol = g.mood >= 60 ? '#C6F36B' : g.mood >= 35 ? '#FFD46B' : '#FF7A6B';
  const fans = `<div class="sec">팬 · 라커룸</div><div class="card"><div class="row"><b>팬 지지도</b><span class="dim">${Math.round(g.fans)} / 100</span></div>${fb(g.fans, fcol)}<div class="dim" style="margin:4px 0 8px">📣 ${esc(ft[0])} · ${esc(ft[1])}</div><div class="row"><b>선수단 분위기</b><span class="dim">${Math.round(g.mood)} / 100</span></div>${fb(g.mood, mcol)}<div class="dim">분위기가 좋으면 경기 컨디션이 올라갑니다 (기자회견 답변에 따라 변합니다)</div></div>`;
  const rivalCard = rc ? `<div class="card" data-act="club" data-id="${rc.id}"><div class="row"><b>🔥 영원한 라이벌</b><span class="dim">더비 ${g.derby.w}승 ${g.derby.d}무 ${g.derby.l}패</span></div><div class="row g8">${crest(rc, 28)}<div class="grow"><b>${esc(rc.name)}</b><div class="dim">전력 ${Math.round(rc.strength)} · 우리 ${Math.round(c.strength)}</div></div><span class="dim">›</span></div><div class="dim">라이벌전은 승패의 파장이 두 배! 이사회·팬 반응이 크게 달라집니다.</div></div>` : '';
  const wage = Core.mgrWage(), f = g.fin, inn = Math.max(0, f.tr);
  const row = (k, v) => `<div class="row"><span class="dim">${k}</span><b>${v >= 0 ? '+' : ''}${(Math.round(v * 10) / 10)}억</b></div>`;
  const fin = `<div class="sec">재정</div><div class="card"><div class="tiles">${tile('보유 예산', g.cash + '억', '이적·투자 자금')}${tile('주급 총액', won(wage).replace(' 원',''), '선수단 합계(참고)')}</div><div class="fing">${row('입장', f.tk)}${row('주급', f.wg || 0)}${row('스폰서', f.sp + f.mc)}${row('상금', f.pz)}${row('판매', inn)}${row('영입', Math.min(0, f.tr))}${row('스태프', f.st)}</div><div style="margin-top:8px">${finSpark(f.log)}</div></div>`;
  Core.mgrSponsorGen();
  const spRows = Object.keys(Core.SP_SLOT).map(sl => { const c = g.spons[sl], nm = Core.SP_SLOT[sl][0];
    if (c) return `<div class="spc"><div class="row"><b>${nm}</b><span class="tag">${c.left}년 남음</span></div><div class="row"><span>💼 ${esc(c.brand)}</span><b>연 ${c.yearly}억</b></div><div class="dim">${c.rank}위 이내 달성 시 보너스 ${c.bonus}억</div></div>`;
    const offs = (g.spOff && g.spOff[sl]) || [];
    return `<div class="spc"><div class="row"><b>${nm}</b><span class="tag warn">공석</span></div>${offs.map((o, i) => `<div class="row g8" style="padding:4px 0"><div class="grow"><b>${esc(o.brand)}</b><div class="dim">연 ${o.yearly}억 · ${o.years}년 · ${o.rank}위 이내 +${o.bonus}억</div></div><button class="btn sm" data-act="msponsor" data-id="${sl}:${i}">계약</button></div>`).join('')}</div>`; }).join('');
  const spons = `<div class="sec">💼 스폰서 계약</div><div class="card"><div class="g3">${spRows}</div><div class="dim">스폰서 수입은 매월 정산되고, 주급 지출은 매월 빠져나갑니다. 예산이 0 미만이면 이사회 신임이 떨어집니다.</div></div>`;
  const stf = `<div class="sec">스태프 투자</div><div class="card">${Object.keys(Core.STAFF).map(k => { const S0 = Core.STAFF[k], lv = g.staff[k] || 0, cost = Core.mgrStaffCost(lv); return `<div class="stf"><span class="ic">${S0.ic}</span><div class="grow"><b>${S0.n}</b> <span class="dots">${'●'.repeat(lv)}${'○'.repeat(5 - lv)}</span><div class="dim">${S0.d}</div></div>${lv >= 5 ? '<span class="tag">MAX</span>' : `<button class="btn sm ${g.cash >= cost ? '' : 'sec'}" data-act="mstaff" data-id="${k}">${cost}억</button>`}</div>`; }).join('')}</div>`;
  const tr = g.trophies || [];
  const shelf = tr.length ? `<div class="shelf">${tr.slice().reverse().map(t => `<div class="trp">${trophySvg('#FFD54A', 38)}<b>${esc(t.name)}</b><span class="dim">${esc(t.season)}</span></div>`).join('')}</div>` : `<div class="dim" style="padding:8px 0">아직 트로피가 없습니다. 첫 우승을 노려 보세요!</div>`;
  const hall = `<div class="sec">🏆 트로피장 <span class="dim">${tr.length}개</span></div><div class="card">${shelf}</div>`;
  const fac = `<div class="sec">🏗️ 시설 투자</div><div class="card">${Object.keys(Core.FAC).map(k => { const F = Core.FAC[k], lv = Core.facLv(k), cost = Core.facCost(lv); return `<div class="stf"><span class="ic">${F.ic}</span><div class="grow"><b>${F.n}</b> <span class="tag">Lv.${lv}/5</span><div class="dim">${esc(F.d)}</div></div>${lv >= 5 ? '<span class="tag">최고</span>' : `<button class="btn sm ${g.cash >= cost ? '' : 'sec'}" data-act="facup" data-id="${k}">${cost}억</button>`}</div>`; }).join('')}<div class="dim">시설은 한 번 지으면 계속 효과가 납니다. 남는 예산을 쓰기 좋은 곳입니다.</div></div>`;
  return mgrTop() + `<div class="body">${cols3(`${fans}${rivalCard}${hall}`, `${fin}${stf}`, fac)}${spons}</div>`;
}
function pressModal() {
  const g = Core.mgrX(), pr = g.press; if (!pr) return '';
  if (pr.done) { const d = pr.done, chip = (l, v) => v ? `<span class="tag ${v < 0 ? 'warn' : ''}">${l} ${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}</span>` : ''; return `<div class="ttl">🎙️ 기자회견</div><div class="card"><div>${esc(d.text)}</div><div class="row g8" style="margin-top:8px;flex-wrap:wrap">${chip('이사회', d.b)}${chip('팬', d.f)}${chip('분위기', d.mo)}</div></div><button class="btn wide" data-act="${pr.pre ? 'mpre' : 'close'}">${pr.pre ? '경기 준비로' : '확인'}</button>`; }
  return `<div class="ttl">🎙️ 기자회견</div><div class="card"><b>${esc(pr.q)}</b></div>${pr.opts.map(o => `<button class="btn sec wide" data-act="mpress" data-id="${o.id}">${esc(o.t)}</button>`).join('')}<button class="btn sec wide" data-act="close" style="opacity:.7">답변 안 함</button>`;
}
function mgrPre() {                                                         // 경기 전: ① 기자회견 → ② 선발 명단 제출 → ③ 킥오프(관전·요약)
  const G = G0(), pm = G.pendingMine; if (!pm) return;
  if (!G.wc && Core.mgrX().preDay !== G.day) { Core.mgrPreGen(); Core.mgrX().preDay = G.day; if (Core.mgrX().press) { S.modalKind = 'press'; S.modal = '<div class="dim">경기 당일 · 1/3 기자회견</div>' + pressModal().replace(/data-act="close"/g, 'data-act="mpre"').replace('>답변 안 함<', '>넘어가기<'); return; } } if (pm.ctx.t === 'wc' && pm.ctx.g === undefined && !S.koWarn) { } const m = Core.me(), h = Core.clubOf(pm.h), a = Core.clubOf(pm.a), mine = Core.clubOf(m.club), L = Core.mgrLineup();
  const t = mine.tactic, op = pm.h === m.club ? a : h;
  const rows = L.slots.map(e => `<div class="sqr mini"><span class="tag pos">${e.slot}</span><div class="grow">${esc(e.p.name)} <span class="dim">${esc(roleNm(e.role))}</span></div><b>${e.p.ovr}</b></div>`).join('');
  const xiOk = S.xiDay === G.day + ':' + pm.h + ':' + pm.a;
  S.modalKind = 'pre'; S.modal = `<div class="dim">경기 당일 · ${xiOk ? '3/3 킥오프' : (G.wc ? '1/2' : '2/3') + ' 선발 명단 제출'}</div><div class="ttl">${xiOk ? '킥오프 준비 완료' : '선발 명단 제출'}</div><div class="dim">${esc(matchTitleUI(pm.ctx))}</div><div class="vs"><div>${crest(h, 34)}<div>${esc(h.name)}</div></div><b>vs</b><div>${crest(a, 34)}<div>${esc(a.name)}</div></div></div>${(!G.wc && (Core.rivalOf(mine) === op.id || Core.rivalOf(op) === mine.id)) ? '<div class="tag warn" style="align-self:center">🔥 라이벌전 — 승패의 파장이 두 배!</div>' : ''}<div class="dim" style="text-align:center">상대 전력 ${Math.round(op.strength)} · 우리 ${Math.round(mine.strength)} · ${esc(t.formation)}</div>
  ${cols(`${L.injured.length ? `<div class="card warn">부상: ${L.injured.slice(0, 5).map(p => esc(p.name)).join(', ')}</div>` : ''}<div class="card"><div class="row"><span class="dim">포메이션</span><b>${esc(t.formation)}</b></div><div class="row"><span class="dim">선발 평균</span><b>${L.slots.length ? Math.round(L.slots.reduce((s, e) => s + e.p.ovr, 0) / L.slots.length) : '-'}</b></div></div>
  ${xiOk ? `${vmSeg()}<div class="row g8" style="flex-wrap:wrap"><button class="btn grow" data-act="mwatch">관전 ⚽</button><button class="btn sec grow" data-act="msum">요약 ⏩</button></div>` : `<button class="btn wide" data-act="mxi">명단 제출 ✓</button><button class="btn sec wide" data-act="mtacgo">전술 변경</button>`}`, `<div class="sec">선발 라인업 ${xiOk ? '<span class="tag">제출 완료</span>' : ''}</div><div class="card xi2">${rows}</div>`)}`;
}
function playPre() {                                                        // 육성 모드 경기 날: 명단 발표(선발·교체·제외) → 킥오프
  const G = G0(), pm = G.pendingMine; if (!pm) return; const m = Core.me(), h = Core.clubOf(pm.h), a = Core.clubOf(pm.a), mine = Core.clubOf(m.club), op = pm.h === m.club ? a : h;
  let ann = '', xi = ''; try { const M = (G.mm && G.mm.pm === pm) ? G.mm : Core.prepareMine(); if (M) { const RK = { start: ['✅ 선발 출전', '감독이 당신을 선발 명단에 올렸습니다.'], sub: ['🔁 교체 명단', `후반 ${M.from}분 전후 투입 예정입니다.`], bench: ['🪑 벤치 대기', '이번 경기는 출전하지 못할 수 있습니다.'], inj: ['🩹 부상', '부상으로 명단에서 빠졌습니다.'], sus: ['🟥 출전 정지', '징계로 이번 경기에 나서지 못합니다.'], away: ['✈️ 명단 제외', '이번 경기는 명단에서 빠졌습니다.'] }[M.role] || ['명단 발표', ''];
    const order = M.order && Core.ORDERS ? '' : '';
    ann = `<div class="sec">명단 발표</div><div class="card gl"><b>${RK[0]}</b><div class="dim">${esc(RK[1])}</div></div>`; xi = `<div class="sec">우리 팀 선발</div><div class="card xi2">${(M.stMine || []).map(p => `<div class="sqr mini ${p.me ? 'on' : ''}"><span class="tag pos">${p.sub}</span><div class="grow">${esc(p.name)}${p.me ? ' <span class="tag">나</span>' : ''}</div><b>${p.ovr}</b></div>`).join('')}</div>${order}`; } } catch (e) {}
  S.modalKind = 'pre'; S.modal = `<div class="ttl">경기 준비</div><div class="dim">${esc(matchTitleUI(pm.ctx))}</div><div class="vs"><div>${crest(h, 34)}<div>${esc(h.name)}</div></div><b>vs</b><div>${crest(a, 34)}<div>${esc(a.name)}</div></div></div>${(Core.rivalOf(mine) === op.id || Core.rivalOf(op) === mine.id) ? '<div class="tag warn" style="align-self:center">🔥 라이벌전</div>' : ''}<div class="dim" style="text-align:center">상대 전력 ${Math.round(op.strength)} · 우리 ${Math.round(mine.strength)} · 내 포지션 ${esc(m.sub)} · OVR ${m.ovr}</div>${cols(`${ann}${vmSeg()}<div class="row g8" style="flex-wrap:wrap"><button class="btn grow" data-act="pwatch">관전 ⚽</button><button class="btn sec grow" data-act="psum">요약 ⏩</button></div>`, xi)}`;
}
function playerPanelHTML(M) {                                               // 선수(육성) 모드의 전술·교체 창 — 보기 전용
  const t = M.mine.tactic || {}, sq = (M.mineHome ? M.sqH : M.sqA) || [], on = new Set(MV.mst.map(p => p.id));
  const bench = sq.filter(p => !on.has(p.id)).sort((x, y) => y.ovr - x.ovr);
  const row = p => `<div class="sqr mini ${p.me ? 'on' : ''}"><span class="tag pos">${p.sub}</span><div class="grow">${esc(p.name)}${p.me ? ' <span class="tag">나</span>' : ''}</div><b>${p.ovr}</b></div>`;
  return `<div class="card gl"><b>전술·교체</b><div class="dim">경기 일시정지 중 · 보기 전용 — 선수는 감독의 전술과 교체 지시를 따릅니다</div></div><div class="sec">팀 전술</div><div class="card"><div class="li">포메이션 <b>${esc(t.formation || '-')}</b></div></div><div class="sec">그라운드</div><div class="card">${MV.mst.map(row).join('')}</div><div class="sec">벤치</div><div class="card">${bench.map(row).join('') || '<div class="dim">벤치 선수가 없습니다.</div>'}</div>`;
}
function matchTitleUI(ctx) { try { return compLabel(ctx); } catch (e) { return '경기'; } }
// ----- 경기 중 감독 패널 -----
const SEG = [15, 30, 45, 60, 75];
function segNext(min) { return SEG.find(s => s > min) || null; }
function segTick(M) {                                                                         // 15분 구간: 감독 모드에서 남은 시간 결과를 현재 전술·상황으로 다시 계산
  if (!M || M.role !== 'mgr' || !SEG.includes(MV.min)) return; try { if (!Core.mgrSegment(MV.min)) return; } catch (e) { return; }
  if (M.segDirty) { M.segDirty = false; MV.log.unshift({ min: MV.min, ic: '⏱️', cls: '', t: `<b>${MV.min}분 구간</b> 새 전술·교체가 경기 결과에 반영되기 시작합니다` }); if (!MV.hlFast) lbl('전술 반영'); }
}
function mgrPanelHTML(M) {
  const t = M.mine.tactic, left = 5 - (M.mgrSubs || 0), nxt = segNext(MV.min);
  const ins = Object.keys(INSTR_L).map(k => `<div class="inrow"><span class="dim">${INSTR_L[k][0]}</span><div class="seg">${INSTR_L[k][1].map((n, v) => `<button class="${(t[k] == null ? 1 : t[k]) === v ? 'on' : ''}" data-act="mpinstr" data-k="${k}" data-id="${v}">${n}</button>`).join('')}</div></div>`).join('');
  const yc = new Set(), rc = new Set(); (M.evx || []).forEach(x => { if (x.shown && x.p) { if (x.t === 'yc') yc.add(x.p.id); if (x.t === 'rc') rc.add(x.p.id); } });
  const yel = p => yc.has(p.id) ? ' 🟨' : '', enC = (v) => v < 50 ? 'e4' : v < PX_CFG.en.warn ? 'e3' : v < 75 ? 'e2' : 'e1';   // 선수별 체력(시안 A): 숫자·막대, 체력 낮은 순, 65 아래 교체 권장
  const st = MV.mst.map((p, i) => ({ p, i, e: Math.round(energy('m', i)) })).filter(o => !rc.has(o.p.id) && !MV.red['m' + o.i]).sort((a, b) => a.e - b.e).map(({ p, e }) => `<div class="sqr mini ${S.mpout === p.id ? 'on' : ''}" data-act="mpout" data-id="${p.id}"><span class="tag pos">${p.sub}</span><div class="grow enw"><div class="enr"><span class="enn">${esc(p.name)}${yel(p)}</span>${e < PX_CFG.en.warn ? '<i class="enx">교체 권장</i>' : ''}</div><div class="enb"><i class="${enC(e)}" style="width:${e}%"></i></div></div><b class="env ${enC(e)}">${e}</b><span class="dim eno">${p.ovr}</span></div>`).join('');
  const bn = (neOn() ? MV.ne.m.teams[MV.ne.mi].bench : (M.benchMine || [])).slice().sort((a, b) => b.ovr - a.ovr).map(p => `<div class="sqr mini" data-act="mpin" data-id="${p.id}"><span class="tag pos">${p.sub}</span><div class="grow">${esc(p.name)}</div><b>${p.ovr}</b></div>`).join('');
  return `<div class="card gl"><b>전술·교체</b><div class="dim">경기 일시정지 중 · 교체 ${left}회 남음 · ${neOn() ? '전술·교체는 경기에 바로 반영됩니다' : `전술·교체는 15분 구간마다 결과에 반영됩니다${nxt ? ` (다음 반영 ${nxt}분)` : ' · 남은 구간이 없어 효과가 없습니다'}`}</div></div><div class="sec">팀 지시</div><div class="card">${ins}</div>
  <div class="sec">교체 <span class="dim">나갈 선수 → 들어올 선수 순서로 탭</span></div><div class="card"><div class="row"><span class="dim">그라운드 · 체력 낮은 순</span><span class="dim">숫자 = 남은 체력</span></div>${st}</div><div class="card"><div class="dim">벤치</div>${bn || '<div class="dim">벤치 선수가 없습니다.</div>'}</div>`;
}
function mgrPanelOpen() {
  if (!MV || MV.over || !G0().mm || MV.mgrPanel) return;
  if (MV.pg || MV.lead || MV.sp || MV.momentOpen || MV.pen || MV.so || MV.cele || MV.rp) { MV.wantPanel = true; toast('장면이 끝나면 바로 열립니다'); return; }      // 연출 중이면 예약해 두었다가 끝나는 즉시 연다
  MV.wantPanel = false;
  MV.mgrPanel = true; MV.mgrPrev = MV.paused; MV.paused = true; MV.mgrDirty = false; S.mpout = null; PX.ui.render();
}
function mgrPanelClose() {
  if (!MV || !MV.mgrPanel) return; const M = G0().mm;
  if (MV.mgrDirty && M && MV.ne) { neTac(M); MV.log.unshift({ min: MV.min, ic: '', cls: '', t: '<b>감독 지시</b> 전술을 조정했습니다' }); }
  else if (MV.mgrDirty && M) { if (MV.fxy) MV.fxy.m = fpos(MV.mst, (M.mine.tactic && M.mine.tactic.formation) || '4-4-2'); MV.tk.m = tkOf(M.mine); M.segDirty = true; const nx = segNext(MV.min); MV.log.unshift({ min: MV.min, ic: '📋', cls: '', t: `<b>감독 지시</b> 전술을 조정했습니다${nx ? ` <span class="dim">· ${nx}분 구간부터 결과에 반영</span>` : ''}` }); }
  MV.mgrPanel = false; MV.mgrDirty = false;
  // 창을 열기 전에 멈춰 있던 이유가 '하프타임 휴식'이거나 장면 선택·연출(득점·세트피스 등)이면 그 흐름을 이어 가고, 배너 연출용 일시정지였다면 풀어 준다(예전엔 그대로 멈춰 버렸음)
  { const hold = !!MV.regWalk || !!MV.talk || !!MV.momentOpen || !!MV.pen || !!MV.so || !!MV.lead || !!MV.pg || !!MV.sp; MV.paused = hold; if (!hold) { laterClear(MV.fxP); } MV.pzUntil = nowR() + 12000; }
  PX.ui.render();
}
function mgrSubUI(outId, inId) {
  if (MV && MV.ne) { const why = neSub(outId, inId); if (why !== true) { toast(why || '교체할 수 없습니다'); return; } }   // 피치 엔진 경기: 엔진에서 먼저 교체
  const M = G0().mm, r = Core.mgrSub(outId, inId, MV.min); if (r) M.segDirty = true; if (!r) { toast('교체할 수 없습니다 (5회 한도)'); return; }
  const i = MV.mst.findIndex(p => p.id === outId); if (i >= 0) MV.mst[i] = r.inn;
  MV.mgrDirty = true; MV.log.unshift({ min: MV.min, ic: IC.swap, cls: '', t: `교체 — ${esc(r.inn.name)} IN / ${esc(r.out.name)} OUT` });
  pitchRedraw(M); S.mpout = null; PX.ui.render();
}

const NAV = [['home','홈'],['me','내 선수'],['ctr','이적'],['league','순위·대회'],['news','뉴스']];
function navBadge(id) { try { const m = Core.me(); if (id==='home') return m.meet ? '●' : ''; if (id==='ctr') return (m.offers.length || m.pending || m.renewal) ? '●' : ''; } catch (e) {} return ''; }
function seasonCardModal() {                                                                  // 시즌 결산 카드
  const s = G0().seasonCard, tile2 = (k, v, sub) => `<div class="tile"><div class="dim">${k}</div><div class="big">${v}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
  const head = `<div style="text-align:center"><div class="dim">${esc(s.lg)} · ${esc(s.season)} 시즌 결산</div><div class="ttl">${esc(s.club)} ${s.rank}위 <span class="dim">/ ${s.n}팀</span></div></div>`;
  let body;
  if (s.mgr) body = `<div class="tiles">${tile2('성적', `${s.w}-${s.d}-${s.l}`, '승-무-패')}${tile2('득실', `${s.gf}:${s.ga}`, '')}${tile2('승점', s.pts, '')}${tile2('목표', s.rank <= s.target ? '달성 ✅' : '미달 ❌', `${s.target}위 이내`)}</div><div class="card">${s.troph.length ? `<div class="li">🏆 ${s.troph.map(esc).join(', ')}</div>` : ''}${s.top ? `<div class="li">⚽ 팀 득점왕 ${esc(s.top[0])} ${s.top[1]}골</div>` : ''}<div class="li">이사회 신임 ${s.board} · 팬 지지도 ${s.fans}</div>${(s.aw || []).length ? `<div class="li">🎖️ ${s.aw.map(esc).join(' · ')}</div>` : ''}</div>`;
  else body = `<div class="tiles">${tile2('출전', s.a, `선발 ${s.s}`)}${tile2('골', s.g, '')}${tile2('도움', s.as, '')}${tile2('평점', s.rt || '-', '')}</div><div class="card">${s.goal ? `<div class="li"><b style="color:${s.goal.ok ? '#C6F36B' : '#FFB27A'}">시즌 목표(${esc(s.goal.n)}) ${s.goal.ok ? '달성' : '실패'}</b> <span class="dim">${s.goal.list.map(x => (x[1] ? '○ ' : '× ') + esc(x[0])).join(' · ')} — ${esc(s.goal.fx)}</span></div>` : ''}<div class="li">📈 종합 ${s.ovr0} → <b>${s.ovr}</b> (${s.ovr - s.ovr0 >= 0 ? '+' : ''}${s.ovr - s.ovr0}) · 인지도 ${s.fame}</div>${s.cupA ? `<div class="li">🏆 컵·대륙 대회 ${s.cupA}경기 ${s.cupG}골</div>` : ''}${s.ntA ? `<div class="li">🛡️ 대표팀 통산 ${s.ntA}경기</div>` : ''}${(s.aw || []).length ? `<div class="li">🎖️ ${s.aw.map(esc).join(' · ')}</div>` : '<div class="li dim">이번 시즌 개인 수상은 없습니다.</div>'}</div>`;
  return `<div class="cerbox" style="text-align:left">${head}${body}<div class="dim" style="text-align:center;margin:6px 0">화면을 캡처해 공유해 보세요 📸</div><button class="btn wide" data-act="close">다음 시즌으로</button></div>`;
}
function awardModal() {                                                                     // 시즌 시상식
  const G = G0(), A = G.awardPop, aw = A.aw, cl = (id) => { const c = Core.clubOf(id); return c ? esc(c.name) : ''; };
  const one = (ic, t, r, v) => r ? `<div class="li"><span class="tag">${ic} ${t}</span> <b>${esc(r[0])}</b> <span class="dim">${cl(r[1])} · ${v}</span></div>` : '';
  const POSN = { GK: 'GK', CB: 'CB', FB: 'FB', DM: 'DM', CM: 'CM', AM: 'AM', W: 'W', ST: 'ST' }, me = Core.me();
  const b11 = aw.b11.map(r => `<div class="li ${r[3] === me.id || (Core.isMgr && Core.isMgr() && r[1] === me.club) ? 'hl' : ''}"><span class="tag pos">${POSN[r[4]] || r[4]}</span> ${esc(r[0])} <span class="dim">${cl(r[1])} · 평점 ${r[2]}</span></div>`).join('');
  const win = A.wins && A.wins.length ? `<div class="card gl"><b>🎉 ${A.wins.map(esc).join(' · ')}</b></div>` : '';
  return `<div class="cerbox" style="text-align:left"><div style="text-align:center">${trophySvg('#FFD54A', 70)}<div class="ttl">${esc(A.lgName)} ${esc(aw.season)} 시상식</div></div>${win}<div class="card">${one('👑', 'MVP', aw.mvp, aw.mvp ? '평점 ' + aw.mvp[2] : '')}${one('⚽', '득점왕', aw.top, aw.top ? aw.top[2] + '골' : '')}${one('🅰', '도움왕', aw.ast, aw.ast ? aw.ast[2] + '도움' : '')}${one('🌱', '영플레이어', aw.young, aw.young ? '평점 ' + aw.young[2] : '')}</div><div class="sec">베스트11 (4-3-3)</div><div class="card">${b11 || '<div class="dim">기준 출전 수를 채운 선수가 부족합니다.</div>'}</div><button class="btn wide" data-act="close">확인</button></div>`;
}
function hallView() {                                                                       // 명예의 전당
  const L = Core.hallList().slice(0, 40), POS = Core.POS_KO || {};
  if (!L.length) return '<div class="card dim">아직 은퇴한 선수가 없습니다. 시즌이 지나면 은퇴한 선수들의 통산 기록이 이곳에 남습니다.</div>';
  return `<div class="dim" style="margin:4px 2px 8px">은퇴 선수 통산 기록 · 최고 능력치·출전·득점·수상으로 순위를 매깁니다</div>${L.map((h, i) => `<div class="card ${h.me ? 'gl' : ''}"><div class="row g8"><span class="tag">${i + 1}</span><div class="grow"><b>${esc(h.name)}</b>${h.me ? ' <span class="tag">나</span>' : ''} <span class="dim">${h.sub ? (POS[h.sub] || h.sub) : ''}${h.nat ? ' · ' + (Core.FLAG[h.nat] || '') : ''}${h.yr ? ' · ' + h.yr + '년 은퇴' : ''}</span><div class="dim">${h.a || 0}경기 ${h.g || 0}골 ${h.as || 0}도움${h.rt ? ' · 평균 평점 ' + h.rt : ''}${h.peak ? ' · 최고 ' + h.peak : ''}${h.aw ? ' · 수상 ' + h.aw + '회' : ''}</div><div class="dim s11">${(h.clubs || []).map(id => { const c = Core.clubOf(id); return c ? esc(c.name) : ''; }).filter(Boolean).join(' → ')}</div></div></div></div>`).join('')}`;
}
function retireView() {                                                                     // 은퇴 후 진로 선택
  const m = Core.me(), cr = Core.careerOf(m), offers = Core.retireOffers();
  return `<div class="top"><div class="ttl">현역 은퇴</div></div><div class="body"><div class="card gl"><b>${esc(m.name)} 선수, 그동안 수고 많으셨습니다</b><div class="dim">통산 ${cr.a}경기 ${cr.g}골 ${cr.as}도움${cr.rt ? ' · 평균 평점 ' + cr.rt : ''}${(m.awards || []).length ? ' · 수상 ' + m.awards.length + '회' : ''}</div><div class="dim">명예의 전당에 이름이 올랐습니다.</div>${m.legend ? `<div class="li">🏛️ <b>${esc(m.legend.clubName)}</b>, 등번호 <b>${m.legend.no}번 영구결번</b> — 구단 통산 ${m.legend.a}경기 ${m.legend.g}골</div><div class="li dim">🎉 은퇴 경기에 만원 관중이 모여 기립박수를 보냈습니다.</div>` : '<div class="li dim">🎉 마지막 경기 후 동료들이 헹가래를 쳐 주었습니다.</div>'}</div>
  <div class="sec">감독으로 이어하기</div><div class="dim" style="margin:0 2px 6px">같은 세계에서 감독으로 새 커리어를 시작합니다. 지금까지의 기록·리그·선수들은 그대로 이어집니다. 선수 시절 명성 ${Math.round(m.fame || 0)}${(m.fame || 0) < 35 ? ' — 명성이 낮아 강호 구단의 제안은 오지 않았습니다.' : (m.fame || 0) >= 60 ? ' — 스타 출신이라 강호 구단도 관심을 보입니다.' : ''}</div>
  ${offers.map(o => { const cl = Core.clubOf(o.id); return `<div class="card mclub" data-act="rtmgr" data-id="${o.id}"><div class="row g8">${crest(cl, 30)}<div class="grow"><b>${esc(o.name)}</b><div class="dim">${esc(o.tag)}</div></div><span class="tag">전력 ${o.strength}</span></div><div class="dim">목표: ${esc(o.goal)} · 예산 ${o.cash}억 원</div></div>`; }).join('') || '<div class="dim">제안이 없습니다.</div>'}
  <div class="sec">명예의 전당</div>${hallView()}</div>`;
}
function cerModal() {
  const G = G0(), cr = G.cer, c = Core.clubOf(cr.cid);
  const pl = c.pl.map(x => G.players[x]).filter(p => p && !p.mgr && !p.retired).sort((a, b) => b.ovr - a.ovr).slice(0, 5);
  const sp = pl.map(p => `<span class="spr" style="width:40px;height:85px;background-image:url(${sprite(lookOf(p), p.sub === 'GK' ? gkKitFor(c) : [c.col, c.col2])})"></span>`).join('');
  const cols = ['#C6F36B', '#FFD54A', '#FF7A6B', '#6BC8FF', '#FFFFFF'];
  const conf = Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${cols[i % 5]};animation-delay:${((i * 13) % 20) / 10}s;animation-duration:${2.2 + (i % 5) * 0.35}s"></i>`).join('');
  const btns = cr.mgr ? `<button class="btn wide" data-act="cerpress">🎙️ 우승 기자회견</button><button class="btn sec wide" data-act="close">닫기</button>` : `<button class="btn wide" data-act="close">확인</button>`;
  return `<div class="cerbox"><div class="confetti">${conf}</div><div>${trophySvg('#FFD54A', 96)}</div><div class="dim">우승 세리머니</div><div class="ttl" style="margin-top:2px">${esc(cr.club)}</div><div class="cername">${esc(cr.name)}</div><div class="dim">${esc(cr.season)}</div><div class="cerrow">${sp}</div>${btns}</div>`;
}
const NV_SV = { home: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 11 L14 5 L25 11 V24 H3 Z" fill="currentColor" opacity=".35"/><path d="M3 11 H25 V14 H3Z" fill="currentColor"/><rect x="6" y="16" width="16" height="6" fill="currentColor" opacity=".8"/><rect x="12" y="17" width="4" height="5" fill="rgba(0,0,0,.4)"/><rect x="5" y="6" width="2" height="5" fill="currentColor"/><rect x="21" y="6" width="2" height="5" fill="currentColor"/></svg>', squad: '<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="12" width="10" height="11" rx="1" fill="currentColor" opacity=".55"/><rect x="5" y="6" width="6" height="5" rx="1" fill="currentColor" opacity=".55"/><rect x="15" y="12" width="10" height="11" rx="1" fill="currentColor"/><rect x="17" y="6" width="6" height="5" rx="1" fill="currentColor"/></svg>', tac: '<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="3" width="22" height="22" rx="2" fill="currentColor" opacity=".3"/><rect x="3" y="13" width="22" height="2" fill="currentColor" opacity=".6"/><rect x="6" y="6" width="4" height="4" fill="currentColor"/><rect x="18" y="6" width="4" height="4" fill="currentColor"/><rect x="12" y="18" width="4" height="4" fill="currentColor"/><path d="M10 9 L17 18" stroke="currentColor" stroke-width="2"/></svg>', ctr: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 9 H19 V5 L25 10 L19 15 V11 H4Z" fill="currentColor"/><path d="M24 19 H9 V23 L3 18 L9 13 V17 H24Z" fill="currentColor" opacity=".55"/></svg>', club: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5 4 H23 V14 C23 20 18 23 14 25 C10 23 5 20 5 14 Z" fill="currentColor" opacity=".4"/><path d="M5 4 H23 V9 H5Z" fill="currentColor"/><rect x="11" y="12" width="6" height="6" fill="currentColor"/></svg>', league: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M7 4 H21 V11 C21 15 18 17 14 17 C10 17 7 15 7 11Z" fill="currentColor"/><rect x="3" y="5" width="4" height="6" fill="currentColor" opacity=".55"/><rect x="21" y="5" width="4" height="6" fill="currentColor" opacity=".55"/><rect x="12" y="17" width="4" height="4" fill="currentColor" opacity=".7"/><rect x="8" y="21" width="12" height="4" fill="currentColor"/></svg>', me: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M8 4 H12 L14 6 L16 4 H20 L25 9 L22 13 L20 11 V24 H8 V11 L6 13 L3 9Z" fill="currentColor"/><rect x="12" y="12" width="4" height="7" fill="rgba(0,0,0,.4)" opacity=".6"/></svg>', news: '<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="4" y="4" width="20" height="20" rx="1" fill="currentColor" opacity=".35"/><rect x="7" y="7" width="7" height="7" fill="currentColor"/><rect x="16" y="7" width="5" height="2" fill="currentColor"/><rect x="16" y="11" width="5" height="2" fill="currentColor"/><rect x="7" y="16" width="14" height="2" fill="currentColor"/><rect x="7" y="20" width="10" height="2" fill="currentColor"/></svg>' };   /* 12/07 메뉴 아이콘: 이모지 대신 블록 그림(시안 B 모양 + 메달 바탕, 대표님 선택) */
const NV_IC = { home: NV_SV.home, me: NV_SV.me, ctr: NV_SV.ctr, mkt: NV_SV.ctr, league: NV_SV.league, wcg: NV_SV.league, news: NV_SV.news, squad: NV_SV.squad, mtac: NV_SV.tac, mclub: NV_SV.club };   // 가로 화면 왼쪽 메뉴 아이콘
// 12/08 칸이 정해진 버튼(훈련 '중거리·프리킥' 등)에서 글씨가 넘치면 그 버튼만 글씨를 줄임(최소 70%). 화면이 바뀔 때마다 자동으로 다시 맞춤
function fitOpts() { document.querySelectorAll('#app .opt>b, #modal .opt>b').forEach(b => { b.style.fontSize = ''; const o = b.parentElement; if (!o || !o.offsetParent) return; const blk = getComputedStyle(b).display !== 'inline', over = () => o.scrollWidth > o.clientWidth + 1 || o.scrollHeight > o.clientHeight + 1 || (blk && b.scrollWidth > b.clientWidth + 1);   /* 줄 안 글자(inline)는 폭이 0으로 잡혀 비교하지 않음 */ if (!over()) return; const f0 = parseFloat(getComputedStyle(b).fontSize) || 14; let f = f0; while (f > f0 * 0.7 && over()) { f -= 0.5; b.style.fontSize = f + 'px'; } }); }
// 12/09 외국어일 때만: 영어 등은 한국어보다 길어 팀 이름·버튼·작은 글이 칸을 넘침 → 넘친 것만 글씨를 줄임(최소 70%). 한국어 화면은 그대로
const FIT_SEL = ['.wt', '.btn', '.mtb', '.nv>span', '.tab', '.chip', '.tag', '.grow', '.dim'].map(c => ['#app', '#modal', '#match', '#pop'].map(r => r + ' ' + c).join(', ')).join(', ');
function fitI18n() {
  if (typeof L10N === 'undefined' || !L10N.on) return;
  document.querySelectorAll(FIT_SEL).forEach(e => {
    if (!e.offsetParent || e.children.length > 4 || getComputedStyle(e).display === 'inline') return;
    const kids = [...e.querySelectorAll('*')];
    if (e.dataset.fz) { e.style.fontSize = ''; e.style.whiteSpace = ''; kids.forEach(c => c.style.fontSize = ''); }
    if (e.scrollWidth <= e.clientWidth + 1) { delete e.dataset.fz; return; }
    const base = parseFloat(getComputedStyle(e).fontSize), kb = kids.map(c => parseFloat(getComputedStyle(c).fontSize)), btn = e.classList.contains('btn'); let k = 1;
    while (k > (btn ? 0.86 : 0.71) && e.scrollWidth > e.clientWidth + 1) { k -= 0.05; e.style.fontSize = (base * k).toFixed(1) + 'px'; kids.forEach((c, i) => c.style.fontSize = (kb[i] * k).toFixed(1) + 'px'); }   /* 이름 옆 포지션(span) 같은 안쪽 글씨도 같은 비율로 */
    if (btn && e.scrollWidth > e.clientWidth + 1) { e.style.fontSize = ''; kids.forEach(c => c.style.fontSize = ''); e.style.whiteSpace = 'normal'; }   /* 긴 문장 버튼(기자회견 답변 등)은 글씨를 너무 줄이지 않고 두 줄로 */
    e.dataset.fz = '1';
  });
}
let FIT_Q = 0; function fitQ() { if (FIT_Q) return; FIT_Q = requestAnimationFrame(() => { FIT_Q = 0; try { fitOpts(); } catch (e) {} try { fitI18n(); } catch (e) {} }); }
try { const mo = new MutationObserver(fitQ); ['app', 'modal', 'pop'].forEach(id => { const el = document.getElementById(id); if (el) mo.observe(el, { childList: true, subtree: true }); }); addEventListener('resize', fitQ); } catch (e) {}
function render() {
  const app = $('#app'); app.classList.remove('gm');
  try { const g = G0(); if (g && S.step === 'game') Core.normStats(Core.me()); } catch (e) {}
  try { if (S.welcome && S.step === 'game' && !S.busy && !S.matchOpen) { const w = S.welcome; S.welcome = null; setTimeout(() => popup('게임 시작!', w==='start' ? '선수 육성 모드가 시작되었습니다.\n아래 ‘진행’ 버튼으로 하루씩 보내며 훈련하고, 경기 일정에 맞춰 컨디션을 관리하세요.' : w==='mstart' ? '감독 모드가 시작되었습니다.\n구단 탭에서 스폰서·스태프를, 전술 탭에서 포메이션을 먼저 살펴보세요.' : '월드컵 모드가 시작되었습니다.\n조별리그를 통과해 결승 트로피를 노려보세요!', '🎉'), 250); } } catch (e) {}
  try { const g0 = G0(); if (g0 && g0.cer && !S.modal && !S.matchOpen && !S.busy && S.step === 'game') { S.modalKind = 'cer'; S.modal = cerModal(); PX.ui.sfx('trophy'); } } catch (e) {}
  try { const g0 = G0(); if (g0 && !g0.cer && !g0.awardPop && g0.seasonCard && !S.modal && !S.matchOpen && !S.busy && S.step === 'game') { S.modalKind = 'sc'; S.modal = seasonCardModal(); } } catch (e) { try { G0().seasonCard = null; } catch (e2) {} }
  try { const g0 = G0(); if (g0 && !g0.cer && g0.awardPop && !S.modal && !S.matchOpen && !S.busy && S.step === 'game') { S.modalKind = 'aw'; S.modal = awardModal(); PX.ui.sfx('trophy'); } } catch (e) { try { G0().awardPop = null; } catch (e2) {} }
  if (S.step==='setup' || S.step==='create' || S.step==='mode' || S.step==='mcreate' || S.step==='wcsel' || S.step==='wcsquad') {
    const o0 = document.querySelector('.scr'); const k0 = S.step + '|' + (S.step==='setup' ? (S.sel ? 'x' : '') : '') ; const t0 = (o0 && S._sk === k0) ? o0.scrollTop : 0;
    app.innerHTML = `<div class="scr">${S.step==='wcsquad' ? wcSquadView() : S.step==='mode' ? modeView() : S.step==='mcreate' ? mcreateView() : S.step==='wcsel' ? wcselView() : S.step==='setup' ? setupView() : creatorView()}</div>`;
    const n0 = document.querySelector('.scr'); if (n0 && t0) n0.scrollTop = t0; S._sk = k0; S.modal = null; S.modalKind = null; $('#modal').style.display = 'none'; return;
  }
  const oldSc = document.querySelector('.scr'); const keyNow = S.step + '|' + S.tab; const keepTop = (oldSc && S._sk === keyNow) ? oldSc.scrollTop : 0;
  const MG = isM();
  if (!MG && G0().meRetired) { app.innerHTML = `<div class="scr">${retireView()}</div>`; $('#modal').style.display = S.modal ? 'block' : 'none'; return; }
  if (MG && !isW() && G0().mgr.sacked && !G0().pendingMine) { app.innerHTML = `<div class="scr">${sackView()}</div>`; $('#modal').style.display = S.modal ? 'block' : 'none'; return; }
  let v; try { v = MG ? (S.tab==='home' ? (isW() ? wcHomeView() : mgrHomeView()) : S.tab==='wcg' ? wcView() : S.tab==='squad' ? mgrSquadView() : S.tab==='mtac' ? mgrTacView() : S.tab==='mkt' ? mgrMktView() : S.tab==='mclub' ? mgrClubView() : S.tab==='news' ? newsView() : leagueView()) : S.tab==='home' ? homeView() : S.tab==='news' ? newsView() : S.tab==='league' ? leagueView() : S.tab==='me' ? meView() : contractView(); }
  catch (err) { v = `<div class="card"><b>화면 오류</b><div class="dim">${esc(String(err && err.message || err))}</div><div class="dim">이 글자를 화면 캡처해서 알려주세요.</div><button class="btn sec" data-act="tab" data-id="home">홈으로</button></div>`; try { console.error(err); } catch (e2) {} }
  app.classList.add('gm'); app.innerHTML = `<div class="scr">${v}</div>${actBar()}<nav>${(MG ? (isW() ? WNAV : MNAV) : NAV).map(([id,n])=>`<button class="nv ${S.tab===id?'on':''}" data-act="tab" data-id="${id}"><i class="nvi">${NV_IC[id] || '•'}</i><span>${n}</span>${(!MG && navBadge(id))?'<i class="bdg"></i>':''}</button>`).join('')}</nav>`;
  { const ns = document.querySelector('.scr'); if (ns && keepTop) ns.scrollTop = keepTop; S._sk = keyNow; }
  if (S.tab!=='home') S.trfx = null; else animBars();
  if (S.modalKind==='settings') S.modal = settingsModal();
  const oldSh = document.querySelector('#modal .sheet'); const shTop = (oldSh && $('#modal').style.display === 'block' && S._mk === (S.modalKind || 'm')) ? oldSh.scrollTop : 0;
  S._mk = S.modalKind || 'm';
  if (S.modal) { $('#modal').innerHTML = `<div class="sheet"><button class="x" data-act="close">닫기</button>${S.modal}</div>`; $('#modal').style.display = 'block'; const nsh = document.querySelector('#modal .sheet'); if (nsh && shTop) nsh.scrollTop = shTop; } else $('#modal').style.display = 'none';
}
function pop(o) {
  let el = $('#pop'); if (!el) { el = document.createElement('div'); el.id = 'pop'; ($('#toast') ? $('#toast').parentNode : document.body).appendChild(el); }
  clearTimeout(pop.t); const btns = o.btns && o.btns.length ? o.btns : [{ t: '확인' }];
  el.innerHTML = `<div class="popbox"><div class="popic">${o.icon || 'ℹ️'}</div><div class="popt">${esc(o.title || '')}</div><div class="popm">${esc(o.msg || '').replace(/\n/g, '<br>')}</div><div class="popb">${btns.map((b, i) => `<button class="btn ${b.cls || ''}" data-pi="${i}" style="flex:1">${esc(b.t)}</button>`).join('')}</div></div>`;
  el.style.display = 'flex';
  const close = () => { clearTimeout(pop.t); el.style.display = 'none'; el.innerHTML = ''; };
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); const f = btns[+b.dataset.pi].fn; close(); if (f) f(); }));
  if (o.auto) pop.t = setTimeout(close, o.auto);
}
function popup(title, msg, icon, auto) { pop({ title, msg, icon, auto }); }
function ask(title, msg, okText, fn, icon) { pop({ title, msg, icon: icon || '❓', btns: [{ t: '취소', cls: 'sec' }, { t: okText || '확인', fn }] }); }
let toastT = 0;
function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => el.style.opacity = 0, ms || 2200); }
function actBar() {
  if (isM()) { const G = G0(); let ev = null; try { ev = Core.nextEvent(); } catch (e) {} const mt = ev && ev.match; const dd = (n) => n <= 0 ? '오늘' : n === 1 ? '내일' : n + '일 뒤'; const info = G.pendingMine ? '오늘은 경기일입니다' : mt ? `다음 경기 · ${dd(mt.days)} ${mt.home ? 'vs' : '@'} ${esc(mt.opp)}` : '예정된 경기가 없습니다'; const go = G.pendingMine ? '경기 준비 ⚽' : (mt && mt.days === 1 ? '경기 시작 ⚽' : '계속 ▶');
    const open = S.skipOpen ? `<div class="skiprow"><button class="chip" data-act="skip" data-id="7">일주일</button><button class="chip" data-act="skip" data-id="30">한 달</button><button class="chip" data-act="skip" data-id="200">다음 경기까지</button></div>` : '';
    return `<div class="act"><div class="actinfo">${info}</div>${open}<div class="actrow"><button class="btn big" data-act="go">${go}</button><button class="btn sec skp ${S.skipOpen?'on':''}" data-act="skipm" aria-label="건너뛰기 메뉴">⏩</button></div></div>`; }
  let ev = null; try { ev = Core.nextEvent(); } catch (e) {} const mt = ev && ev.match, mv = ev && ev.move, m = Core.me(); if (!m) return '';   // 선수가 없으면(세이브 이상) 그리지 않음
  const dd = (n) => n <= 0 ? '오늘' : n === 1 ? '내일' : n + '일 뒤';
  const md = (day) => { const t = Core.dateOf(day); return `${t.m}/${t.d}`; };
  const resume = !!G0().pendingMine;
  const info = resume ? '중단한 경기가 있습니다 · 처음부터 다시 진행' : m.meet ? '감독 면담 요청이 있습니다' : m.offers.length ? `이적 제안 ${m.offers.length}건 — 확인하세요` : mt ? `다음 경기 · ${dd(mt.days)} (${md(mt.day)}) ${mt.home ? 'vs' : '@'} ${esc(mt.opp)}` : mv ? `${esc(mv.club)} 합류 ${dd(mv.days)}` : '예정된 경기가 없습니다';
  const sub = mv && mt && mv.days < mt.days ? ` · ${esc(mv.club)} 합류 ${dd(mv.days)}` : '';
  const go = resume || (mt && mt.days === 1 && !m.meet && !m.offers.length) ? '경기 시작 ⚽' : '계속 ▶';
  const open = S.skipOpen ? `<div class="skiprow"><button class="chip" data-act="skip" data-id="7">일주일</button><button class="chip" data-act="skip" data-id="30">한 달</button><button class="chip" data-act="skip" data-id="200">다음 경기까지</button></div>` : '';
  return `<div class="act"><div class="actinfo">${info}${sub}</div>${open}<div class="actrow"><button class="btn big" data-act="go">${go}</button><button class="btn sec skp ${S.skipOpen?'on':''}" data-act="skipm" aria-label="건너뛰기 메뉴">⏩</button></div></div>`;
}
// ---- 새 경기 엔진: 내 리그·내 팀이 나가는 컵의 다른 경기를 화면 뒤(웹 워커)에서 동시에 계산(FM의 세부 진행 리그 방식) ----
const NEW = { pool: null, ok: true, q: [], busy: new Map(), pre: {}, fly: {} };   // 워커 묶음 · 대기열 · 미리 계산한 결과(key → {sig, res}) · 계산 중인 작업
function neWorkers() {
  if (NEW.pool || !NEW.ok) return NEW.pool;
  try { const el = document.getElementById('ne-src'), src = el && el.textContent; if (!src || typeof Worker === 'undefined' || typeof Blob === 'undefined') { NEW.ok = false; return null; }
    const body = src + '\n;self.onmessage=function(e){var j=e.data;try{var m=NE.create(j.home,j.away,{seed:j.seed,neutral:j.neutral});m.runToEnd();self.postMessage({id:j.id,gA:m.score[0],gB:m.score[1]});}catch(err){self.postMessage({id:j.id,err:String(err&&err.message||err)});}};';
    const url = URL.createObjectURL(new Blob([body], { type: 'text/javascript' })), n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
    NEW.pool = []; for (let i = 0; i < n; i++) { const w = new Worker(url); w.onmessage = (e) => neDone(w, e.data); w.onerror = (e) => { try { e.preventDefault(); } catch (er) {} neDone(w, { err: 'worker' }); }; NEW.pool.push(w); }
  } catch (e) { NEW.ok = false; NEW.pool = null; }
  return NEW.pool;
}
function nePump() { const pool = neWorkers(); if (!pool) return; for (const w of pool) { if (NEW.busy.has(w)) continue; const t = NEW.q.shift(); if (!t) return; NEW.busy.set(w, t); const j = t.job; w.postMessage({ id: t.key, home: j.home, away: j.away, seed: j.seed, neutral: j.neutral }); } }
function neDone(w, r) { const t = NEW.busy.get(w); NEW.busy.delete(w);
  if (t) { const res = r && !r.err ? { gA: r.gA, gB: r.gB } : null; if (NEW.fly[t.key] === t) { delete NEW.fly[t.key]; if (res) NEW.pre[t.key] = { sig: t.sig, res }; } t.cbs.forEach(f => { try { f(res); } catch (e) {} }); }
  nePump(); }
function neSubmit(job, front) {                                                       // 같은 대진·같은 선수·같은 전술이면 미리 계산한 결과를 그대로 씀
  const c = NEW.pre[job.key]; if (c && c.sig === job.sig) return Promise.resolve(c.res);
  const fl = NEW.fly[job.key]; if (fl && fl.sig === job.sig) { if (front) { const i = NEW.q.indexOf(fl); if (i > 0) { NEW.q.splice(i, 1); NEW.q.unshift(fl); } } return fl.p; }
  if (fl) { const i = NEW.q.indexOf(fl); if (i >= 0) NEW.q.splice(i, 1); }
  const t = { key: job.key, sig: job.sig, job, cbs: [] }; t.p = new Promise(r => t.cbs.push(r)); NEW.fly[job.key] = t; if (front) NEW.q.unshift(t); else NEW.q.push(t); nePump(); return t.p;
}
function neReset() { (NEW.pool || []).forEach(w => { try { w.terminate(); } catch (e) {} }); const all = NEW.q.concat([...NEW.busy.values()]); NEW.pool = null; NEW.q = []; NEW.busy = new Map(); NEW.fly = {}; all.forEach(t => t.cbs.forEach(f => { try { f(null); } catch (e) {} })); }
function nePrefetch() {                                                               // 쉬는 날·내 경기 중에 앞으로 3일 안의 경기를 화면 뒤에서 미리 계산
  try { if (!neWorkers() || !G0() || S.step !== 'game') return; const g = G0(); for (const k in NEW.pre) { if (+k.split('|')[0] <= g.day) delete NEW.pre[k]; }
    Core.nePreview(3).forEach(j => neSubmit(j, false)); } catch (e) {}
}
function neRun(jobs, onOne) {                                                         // 오늘 경기: 미리 계산한 건 바로, 나머지는 대기열 맨 앞으로. 끝나지 않은 경기는 예전 엔진
  return new Promise(res => { if (!neWorkers() || !jobs.length) { res(false); return; }
    let done = 0, fin = false; const end = () => { if (fin) return; fin = true; clearTimeout(tmo); res(true); };
    const tmo = setTimeout(() => { neReset(); end(); }, 240000);
    jobs.forEach(j => neSubmit(j, true).then(r => { if (r && j.f.ne) j.f.ne.res = r; done++; try { if (onOne) onOne(j, r || { err: 1 }); } catch (e) {} if (done >= jobs.length) end(); }));
  });
}
function neOverlay(jobs) {                                                            // 진행 화면: 오늘 경기 스코어가 하나씩 뜨고, 아래에 뉴스가 돌아감
  const news = ((G0() && G0().news) || []).slice(0, 14).map(n => n.text).filter(Boolean); let ni = 0;
  const comps = []; jobs.forEach(j => { if (!comps.includes(j.comp)) comps.push(j.comp); });
  const el = document.createElement('div'); el.className = 'nep';
  el.innerHTML = `<div class="nep-box"><div class="nep-h"><span>⚽ 경기 진행 중</span><span id="nep-c">0 / ${jobs.length}</span></div><div class="nep-bar"><i id="nep-b"></i></div><div class="nep-list">${comps.map(c => `<div class="nep-comp">${esc(c || '경기')}</div>` + jobs.filter(j => j.comp === c).map(j => `<div class="nep-r" id="nep-${j.id}"><span class="nep-t">${esc(j.hn)}</span><b class="nep-s">vs</b><span class="nep-t nep-ra">${esc(j.an)}</span></div>`).join('')).join('')}</div>${news.length ? `<div class="nep-news"><span class="nep-tag">뉴스</span><span id="nep-n">${esc(news[0])}</span></div>` : ''}</div>`;
  ($('#wrap') || document.body).appendChild(el); let done = 0;
  const tk = setInterval(() => { const e = document.getElementById('nep-n'); if (!e || news.length < 2) return; ni = (ni + 1) % news.length; e.textContent = news[ni]; }, 2600);
  return { one(j, r) { done++; const c = document.getElementById('nep-c'), b = document.getElementById('nep-b'); if (c) c.textContent = `${done} / ${jobs.length}`; if (b) b.style.width = Math.round(done / jobs.length * 100) + '%';
      const row = j && document.getElementById('nep-' + j.id); if (row && r && !r.err) { row.querySelector('.nep-s').textContent = `${r.gA} : ${r.gB}`; row.classList.add('on'); } },
    close() { clearInterval(tk); el.remove(); } };
}
async function stepDay() {                                                            // 하루 진행: 대진 → (세부 진행 경기는 새 엔진으로 미리 계산) → 나머지 진행
  const st = Core.stepBegin(false); let jobs = [];
  try { jobs = Core.neJobs(st); } catch (e) { jobs = []; }
  if (jobs.length && neWorkers()) { const ready = jobs.every(j => { const c = NEW.pre[j.key]; return c && c.sig === j.sig; });
    if (ready) await neRun(jobs); else { const ov = neOverlay(jobs); try { await neRun(jobs, ov.one); } catch (e) {} finally { ov.close(); } } }
  const pm = Core.stepEnd(st); nePrefetch(); return pm;
}
function dayOverlay() {
  const el = document.createElement('div'); el.className = 'dayp';
  el.innerHTML = `<div class="dayp-box"><div class="dayp-top"><div class="dim">진행 중</div><div class="dayp-date" id="dayp-d"></div></div><div class="dayp-mid"><div class="dayp-feed" id="dayp-f"><div class="dayp-day">최근</div></div><div class="dayp-nx" id="dayp-n"></div></div><button class="btn sec wide" id="dayp-x">멈추기</button></div>`;
  ($('#wrap') || document.body).appendChild(el); const ov = { stopped: false };
  el.querySelector('#dayp-x').onclick = (e) => { e.stopPropagation(); ov.stopped = true; el.querySelector('#dayp-x').textContent = '멈추는 중…'; };
  ov.day = () => { const G = G0(), m = Core.me(); let n = 0; const d = document.getElementById('dayp-d'); if (d) d.textContent = Core.fmtDate(G.day);
    try { const ev = Core.nextEvent(), mt = ev && ev.match, nn = document.getElementById('dayp-n'); if (nn) { const my = m && Core.clubOf(m.club), oc = mt && mt.oppId != null ? Core.clubOf(mt.oppId) : null;   // 오른쪽: 다음 경기 카드
        nn.innerHTML = mt && my && oc ? `<div class="dim">다음 경기</div><div class="dayp-dd">${mt.days <= 0 ? '오늘' : 'D-' + mt.days}</div><div class="dim">${esc(Core.fmtDate(mt.day))}</div><div class="vs">${(() => { const h = mt.home ? my : oc, a = mt.home ? oc : my; return `<div>${crest(h, 30)}<div>${esc(h.name)}</div></div><b>vs</b><div>${crest(a, 30)}<div>${esc(a.name)}</div></div>`; })()}</div><div class="tag">${esc(mt.title || '')}</div>` : '<div class="dim">예정된 경기가 없습니다</div>'; } } catch (e) {}
    const items = [], c = m && Core.clubOf(m.club), lg = c && Core.leagueOf(c.lg), nm = (id) => { const x = Core.clubOf(id); return x ? x.name : '-'; };
    if (lg) { const rs = lgResults(lg).filter(r => r.day === G.day); if (rs.length) items.push(`<div class="dayp-it"><div class="dim">⚽ ${esc(lg.name)} 결과</div>${rs.map(r => `<div class="wres ${r.h === m.club || r.a === m.club ? 'me' : ''}"><span class="wt">${esc(nm(r.h))}</span><b>${r.gh} : ${r.ga}</b><span class="wt r">${esc(nm(r.a))}</span></div>`).join('')}</div>`); }
    G.news.filter(x => x.d === G.day).slice(0, 6).forEach(x => items.push(`<div class="dayp-it ${x.me ? 'me' : ''}">${NEWS_IC[x.type] || '📰'} ${esc(x.text)}</div>`));
    const f = document.getElementById('dayp-f'); if (f && items.length) { f.insertAdjacentHTML('afterbegin', `<div class="dayp-day">${Core.fmtDate(G.day).slice(5)}</div>` + items.join('')); while (f.children.length > 40) f.lastChild.remove(); n = items.length; }
    return n; };
  ov.close = () => el.remove(); return ov;
}
const nap = (ms) => new Promise(r => setTimeout(r, ms));
async function advance(days) {
  if (S.adv) return; S.adv = true; S.busy = true;
  try { await advance0(days); } finally { S.adv = false; S.busy = false; setTimeout(nePrefetch, 300); }
}
async function advance0(days) {
  let stopped = null; const ov = dayOverlay(), pace = days > 7 ? 160 : 520;   // 하루씩: 소식이 있으면 조금 더 오래 보여 줌
  try { return await advance1(days, ov, pace); } finally { ov.close(); }
}
async function advance1(days, ov, pace) {
  let stopped = null; const g0 = G0(), alive = () => G0() === g0 && !!G0();   // 날짜를 넘기는 사이 새 게임·불러오기·모드 변경으로 세계가 바뀌면 바로 멈춤(예전엔 사라진 선수의 면담을 읽다 오류)
  try { if (!isM() && G0().pendingMine && !G0().mm && !S.matchOpen) { S.busy = false; startMatch(); return; } } catch (e) {}     // 경기 도중 나갔던 경기: 하루를 넘기지 않고 그 경기를 처음부터 다시 시작
  if (isM()) { let st = null; for (let i = 0; i < days; i++) { if (!alive() || !G0().mgr) break; const pm = await stepDay(); if (!alive() || !G0().mgr) break; if (pm) { st = 'match'; break; } if (G0().mgr.sacked) break; const n = ov.day(); await nap(pace + (n ? Math.min(900, n * 260) : 0)); if (ov.stopped) break; } if (!alive()) { S.busy = false; return; } save(); S.busy = false; render(); if (st === 'match') setTimeout(startMatch, 50); return; }
  { const m = Core.me(); if (!m) { S.busy = false; return; } S.trfx = { acc0: Object.assign({}, m.acc||{}), a0: Object.assign({}, m.a), fat0: m.fat }; }
  for (let i=0;i<days;i++) {
    const m0 = alive() && Core.me(); if (!m0) { stopped = 'gone'; break; } const before = (m0.offers || []).length, cu0 = !!m0.callup, ev0 = m0.evt && m0.evt.id;
    const pm = await stepDay();
    if (!alive()) { stopped = 'gone'; break; }
    if (pm) { stopped = 'match'; break; }
    const m1 = Core.me(); if (!m1) { stopped = 'gone'; break; }
    if (m1.offers.length > before) { stopped = 'offer'; break; }
    if (!m0.meet && m1.meet) { stopped = 'meet'; break; }
    if (m0.club !== m1.club) { stopped = 'move'; break; }
    if (!cu0 && m1.callup && days>1) { stopped = 'call'; break; }
    if (m1.renewal && days>1) { stopped = 'ren'; break; }
    if (m1.evt && m1.evt.id !== ev0 && ['sgoal', 'compete', 'num', 'inj'].includes(m1.evt.id)) { stopped = 'pick'; break; }
    if (days > 1) { const n = ov.day(); await nap(pace + (n ? Math.min(900, n * 260) : 0)); if (ov.stopped) break; }
  }
  if (stopped === 'gone') { S.busy = false; return; }   // 바뀐 세계는 그 화면이 알아서 저장·표시함
  save(); S.busy = false; render();
  if (stopped==='match') { setTimeout(startMatch, 50); }
  else if (stopped==='offer') toast('제안이 도착했습니다');
  else if (stopped==='meet') toast('감독이 면담을 요청했습니다');
  else if (stopped==='move') toast('새 팀에 합류했습니다');
  else if (stopped==='call') toast('대표팀에 소집되었습니다');
  else if (stopped==='pick') toast('정해야 할 일이 생겼습니다');
}
const LOAD_TIPS = ['선호 플레이를 잘 고르면 경기 중 선택지 성공률이 올라갑니다', '휴식 없이 훈련만 하면 피로가 쌓여 부상 확률이 올라갑니다', '경기 중 내 차례가 오면 ★ 표시된 선호 플레이를 노려 보세요', '성격(트레이트)에 따라 성장 속도와 감독 신뢰가 달라집니다', '나이가 어릴수록 훈련 효과가 큽니다. 잠재력을 확인하세요', '이적 제안은 출전 기회와 주급을 함께 비교해서 고르세요', '유스에서 프로까지, 한 시즌 한 시즌이 커리어가 됩니다'];
function loadView() {
  return `<div class="ldg"><div class="ldg-grass"></div><svg class="ldg-ball" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="3" y="1" width="10" height="14" fill="#fff"/><rect x="1" y="3" width="14" height="10" fill="#fff"/><rect x="6" y="6" width="4" height="4" fill="#111"/><rect x="2" y="4" width="2" height="2" fill="#111"/><rect x="12" y="4" width="2" height="2" fill="#111"/><rect x="2" y="10" width="2" height="2" fill="#111"/><rect x="12" y="10" width="2" height="2" fill="#111"/><rect x="7" y="1" width="2" height="2" fill="#111"/><rect x="7" y="13" width="2" height="2" fill="#111"/></svg><div class="ldg-logo"><div class="brand-k">딱볼</div>${pixLogo(150)}<div class="spl-sub" style="margin-top:8px">블록풋볼매니저</div></div><div class="ldg-bar"><i id="lbar" style="width:2%"></i></div><div class="ldg-st" id="lst">월드를 준비하는 중…</div><div class="ldg-tip" id="ltip">💡 ${LOAD_TIPS[0]}</div></div>`;
}
function makeWorld() {
  S.busy = true; $('#app').innerHTML = loadView();
  const g = Core.newWorldGen(Date.now() % 1000000, S.sel.slice()); let ti = 0;
  const tipT = setInterval(() => { const e = $('#ltip'); if (!e) return; ti = (ti + 1) % LOAD_TIPS.length; e.textContent = '💡 ' + LOAD_TIPS[ti]; }, 2600);
  const fin = () => { clearInterval(tipT); S.step = S.mode === 'mgr' ? 'mcreate' : 'create'; S.cr.mclub = null; S.busy = false; { const hc = HOME_CC && S.sel.includes(HOME_CC) ? HOME_CC : S.sel.includes('KOR') ? 'KOR' : S.sel[0]; S.cr.cc = hc; S.cr.nat = (Core.NAT_CODES || []).includes(hc) ? hc : S.cr.nat; } S.cr.club = null; render(); };
  const stepW = () => { let r; try { r = g.next(); } catch (e) { clearInterval(tipT); S.busy = false; S.step = 'setup'; render(); toast('월드 생성에 실패했습니다. 다시 시도해 주세요'); return; }
    if (r.done) { const b = $('#lbar'); if (b) b.style.width = '100%'; setTimeout(fin, 180); return; }
    const [pct, label] = r.value, b = $('#lbar'), st = $('#lst'); if (b) b.style.width = Math.round(pct * 100) + '%'; if (st) st.textContent = label + ' · ' + Math.round(pct * 100) + '%';
    setTimeout(stepW, 8); };
  setTimeout(stepW, 60);
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]'); if (!t || S.busy) return; const a = t.dataset.act, id = t.dataset.id; if (SND.bgm && !SND.tm) bgmApply(); if (SND.sfx || SND.bgm) { try { const c0 = sndCtx(); if (c0 && c0.state === 'suspended') c0.resume(); } catch (e) {} } if (a !== 'snd') PX.ui.sfx('click');   // 화면을 누를 때 소리 잠금 해제(폰은 터치 후에만 소리가 남) + 누름 효과음
  if ((a.startsWith('shop') && a !== 'shop') || a==='credits' || a.startsWith('tipnick') || a.startsWith('cos')) { shopAct(a, id); return; }   // 상점(12/08)
  if ((a==='start' || a==='mstart' || a==='wcstart')) {
    if (a==='mstart' && S.cr.mclub == null) { popup('구단 선택', '먼저 맡을 구단을 골라 주세요.', '⚽'); return; }
    if (!S.okGo && a==='wcstart') { const nm0 = $('#nm'); const nm1 = (nm0 && nm0.value.trim()) || DEF_NM, go = (d) => () => { S.cr.wcdraw = d; S.okGo = true; t.click(); };
      pop({ title: '조 편성 선택', icon: '🏆', msg: `감독: ${nm1}\n어떤 조 편성으로 월드컵을 치를까요?\n\n실제 조 = 2026 월드컵 실제 추첨 결과(A~L조)\n랜덤 조 = 48개국을 무작위로 추첨`, btns: [{ t: '취소', cls: 'sec' }, { t: '랜덤 조', fn: go('rand') }, { t: '실제 조', fn: go('real') }] }); return; }
    if (!S.okGo) { const nm0 = $('#nm'); const nm1 = (nm0 && nm0.value.trim()) || DEF_NM; const lbl = a==='start' ? '선수 육성' : a==='mstart' ? '감독' : '월드컵'; ask(lbl + ' 시작', `이름: ${nm1}${a==='wcstart' ? '\n조 편성: ' + ((S.cr.wcdraw || 'real') === 'real' ? '실제 2026 월드컵 조' : '랜덤 조 추첨') : ''}\n이 설정으로 새 게임을 시작할까요?`, '시작하기', () => { S.okGo = true; t.click(); }, '🎮'); return; }
    S.okGo = false; S.welcome = a;
  }
  if (a==='wcpick') { const nm = $('#nm'); if (nm) S.cr.name = nm.value; S.cr.wcn = id; render(); return; }
  if (a==='wcsqf') { S.wcf = id; render(); return; }
  if (a==='wcsq') { const pid = +id; if (S.wcPick.has(pid)) S.wcPick.delete(pid); else if (S.wcPick.size < 26) S.wcPick.add(pid); else popup('선발 인원', '26명이 다 찼습니다.\n다른 선수를 먼저 빼 주세요.', '⚠️', 2200); render(); return; }
  if (a==='wcsqauto') { S.wcPick = new Set(Core.wcAutoPick()); render(); return; }
  if (a==='wcsqok') { const ids = [...S.wcPick], msg = Core.wcSquadCheck(ids); if (msg) { popup('선발 불가', msg, '⚠️'); return; } ask('선발 확정', '이 26명으로 월드컵 명단을 확정할까요?\n확정하면 나머지 선수는 명단에서 빠집니다.', '확정', () => { Core.wcSquadSet(ids); S.wcPick = null; S.welcome = null; S.step = 'game'; S.tab = 'mtac'; S.msel = null; S.lc = null; S.ld = null; save(); render(); setTimeout(() => popup('선발 11명 정하기', '명단 확정 완료!\n이제 전술 탭에서 포메이션과 선발 11명을 직접 골라 주세요.', '📋'), 600); }, '📋'); return; }
  if (a==='wct') { S.wct = id; render(); return; }
  if (a==='wcnew') { ask('새 게임', '월드컵 기록을 닫고 처음 화면으로 돌아갈까요?\n(자동 저장이 삭제됩니다)', '새로 시작', () => { idbDel('save'); S.step = 'mode'; S.tab = 'home'; render(); }); return; }
  if (a==='wcstart') { const nm = $('#nm'); const name = (nm && nm.value.trim()) || DEF_NM; S.busy = true; $('#app').innerHTML = loadView(); setTimeout(() => { try { Core.wcStart({ name, draw: S.cr.wcdraw || 'real', nat: S.cr.wcn || 'KOR', look: { skin: S.cr.skin, hair: S.cr.hair, style: S.cr.style } }); S.step = 'wcsquad'; S.tab = 'home'; S.wct = null; S.lc = null; S.ld = null; S.wcf = 'ALL'; S.wcPick = new Set(Core.wcAutoPick()); } catch (e) { toast('시작에 실패했습니다: ' + (e && e.message)); S.step = 'wcsel'; } S.busy = false; render(); }, 80); return; }
  if (a==='mode') { S.mode = id; S.step = id === 'wc' ? 'wcsel' : 'setup'; render(); return; }
  if (a==='modeback') { S.step = 'mode'; render(); return; }
  if (a==='mclub') { const nm = $('#nm'); if (nm) S.cr.name = nm.value; S.cr.mclub = +id; render(); return; }
  if (a==='mstart') { const nm = $('#nm'); const name = (nm && nm.value.trim()) || DEF_NM; if (S.cr.mclub == null) return; Core.createMgr({ name, nat: S.cr.nat, club: S.cr.mclub, look: { skin: S.cr.skin, hair: S.cr.hair, style: S.cr.style } }); S.step = 'game'; S.tab = 'home'; S.lc = null; S.ld = null; save(); render(); return; }
  if (a==='sqf') { S.sqf = id; render(); return; }
  if (a==='mkf') { S.mkf = id; render(); return; }
  if (a==='msell') { if (S.sellArm !== +id) { S.sellArm = +id; render(); return; } S.sellArm = null; const r = Core.mgrSell(+id); toast(r.msg); save(); render(); return; }
  if (a==='mbuy') { const r = Core.mgrBuy(+id); toast(r.msg); if (r.ok) save(); render(); return; }
  if (a==='mform') { Core.mgrSetFormation(id); S.msel = null; save(); render(); return; }
  if (a==='minstr') { Core.mgrSetInstr(t.dataset.k, +id); save(); render(); return; }
  if (a==='mauto') { ask('추천 선발로 되돌리기', '직접 고른 선발 11명이 사라지고 컴퓨터 추천 명단으로 바뀝니다.', '되돌리기', () => { Core.mgrAutoXi(); S.msel = null; save(); render(); }, '↩️'); return; }
  if (a==='mslot') { S.msel = (S.msel === +id) ? null : +id; render(); return; }
  if (a==='mpick') { if (S.msel != null) Core.mgrSetXi(S.msel, +id); S.msel = null; save(); render(); return; }
  if (a==='mpre') { mgrPre(); render(); return; }
  if (a==='mxi') { const g0 = G0(), pm = g0.pendingMine; if (pm) S.xiDay = g0.day + ':' + pm.h + ':' + pm.a; mgrPre(); render(); toast('선발 명단을 제출했습니다'); return; }
  if (a==='mtacgo') { S.modal = null; S.modalKind = null; S.tab = 'mtac'; render(); return; }
  if (a==='mwatch' || a==='msum') { if (NE_SUM) return; S.modal = null; S.modalKind = null; if (a==='msum') { neSumGo('m'); return; } if (engGet() === 'ne') { nevGo('m'); return; } S.mgrGo = true; render(); startMatch(); return; }
  if (a==='mjob') { Core.mgrTakeJob(+id); S.tab = 'home'; save(); render(); return; }
  if (a==='mpopen') { mgrPanelOpen(); return; }
  if (a==='mpclose') { mgrPanelClose(); return; }
  if (a==='mfold' || a==='mset') { msetOpen(); return; }
  if (a==='msetx') { msetClose(); return; }
  if (a==='mintro') { introSkip(); return; }
  if (a==='mcam') { try { V3D.setCam(id); } catch (e) {} msetSync(); return; }
  if (a==='mfull') { vfullToggle(); return; }
  if (a==='vmenu') { vfullMenu(); return; }
  if (a==='mball') { if (id === 'cosball') { toast('새 공 무늬는 경기가 끝난 뒤 설정 > 꾸미기에서 미리 보고 살 수 있어요', 2600); return; } try { V3D.setBall(id); } catch (e) {} msetSync(); return; }
  if (a==='mment' && MV && MV.ne && !MV.over) { const M = G0().mm; Core.mgrSetInstr('ment', +id); neTac(M); MV.log.unshift({ min: MV.min, ic: '', cls: '', t: `<b>감독 지시</b> ${['수비적', '균형', '공격적'][+id]}으로 전환` }); toast(`${['수비적', '균형', '공격적'][+id]} 전환 — 바로 반영`); PX.ui.render(); return; }
  if (a==='mment') { const M = G0().mm; if (!M || !MV || MV.over) return; Core.mgrSetInstr('ment', +id); MV.tk.m = tkOf(M.mine); M.segDirty = true; const nx = segNext(MV.min); MV.log.unshift({ min: MV.min, ic: '📋', cls: '', t: `<b>감독 지시</b> ${['수비적', '균형', '공격적'][+id]}으로 전환${nx ? ` <span class="dim">· ${nx}분 구간부터 결과에 반영</span>` : ''}` }); toast(nx ? `${['수비적', '균형', '공격적'][+id]} 전환 — ${nx}분부터 결과에 반영` : '남은 구간이 없어 결과에는 반영되지 않습니다'); PX.ui.render(); return; }
  if (a==='mpinstr') { Core.mgrSetInstr(t.dataset.k, +id); if (MV) MV.mgrDirty = true; PX.ui.render(); return; }
  if (a==='mpout') { S.mpout = (S.mpout === +id) ? null : +id; PX.ui.render(); return; }
  if (a==='mpin') { if (S.mpout == null) { toast('먼저 나갈 선수를 탭하세요'); return; } mgrSubUI(S.mpout, +id); return; }
  if (a==='sel') { const i = S.sel.indexOf(id); if (i>=0) S.sel.splice(i,1); else if (S.sel.length<10) S.sel.push(id); else toast('최대 10개국입니다'); render(); return; }
  if (a==='world') { if (S.sel.length) makeWorld(); return; }
  if (a==='cr') { const nm = $('#nm'); if (nm) S.cr.name = nm.value; S.cr[t.dataset.k] = id; if (t.dataset.k==='pos') S.cr.prefs = []; if (t.dataset.k==='cc' || t.dataset.k==='stage') { S.cr.home = ''; S.cr.club = null; S.cr.mclub = null; } if (t.dataset.k==='cc' && !S.cr.natTouched) S.cr.nat = id; render(); return; }
  if (a==='start') { const nm = $('#nm'); const name = (nm && nm.value.trim()) || DEF_NM; fixCreator(); Core.createMe({ name, h: S.cr.h, prefs: (S.cr.prefs||[]).filter(k => (Core.PREF_POS[S.cr.pos]||[]).includes(k)), trait: S.cr.trait, pos: S.cr.pos, club: S.cr.club, nat: S.cr.nat, age: S.cr.stage==='youth'?15:19, look: { skin:S.cr.skin, hair:S.cr.hair, style:S.cr.style } }); S.step = 'game'; S.lc = null; S.ld = null; save(); render(); return; }
  if (a==='tab') { S.tab = id; S.modal = null; S.modalKind = null; S._sk = null; }
  else if (a==='plan') { Core.me().plan = id; }
  else if (a==='autorest') { const m = Core.me(); m.autoRest = m.autoRest === false; m.autoResting = false; toast('피로 자동 관리 ' + (m.autoRest ? 'ON' : 'OFF')); save(); S.modal = settingsModal(); render(); return; }
  else if (a==='cust') { const m = Core.me(); let l = (m.cust||[]).slice(); const ix = l.indexOf(id); if (ix>=0) l.splice(ix,1); else { l.push(id); if (l.length>2) l.shift(); } m.cust = l; m.plan = 'custom'; }
  else if (a==='roletrain') { Core.setRoleTraining(); toast('역할에 맞는 부족한 능력치를 집중 훈련합니다'); }
  else if (a==='spa') { Core.sponsorAccept(+id); toast('스폰서 계약 완료'); }
  else if (a==='spd') Core.sponsorDecline(+id);
  else if (a==='inv') { Core.setInv(+id); }
  else if (a==='ada') { const r = Core.adAccept(+id); toast(r.msg); if (r.ok) PX.ui.sfx('coin'); }
  else if (a==='add') Core.adDecline(+id);
  else if (a==='shop') { const [k, i] = id.split(':'); const r = Core.shopBuy(k, i); toast(r.ok ? '구매·계약 완료' : r.msg); if (r.ok) PX.ui.sfx('coin'); }
  else if (a==='ofd') S.modal = offerModal(+id);
  else if (a==='nf') S.nf = id; else if (a==='lc') { S.lc = id; S.ld = null; S.sea = null; } else if (a==='ld') { S.ld = id; S.sea = null; } else if (a==='lsea') { S.seaUser = true; S.sea = +id < 0 ? null : +id; if (S.lt==='hist') S.lt = 'table'; } else if (a==='lt') S.lt = id; else if (a==='cv') S.cv = id;
  else if (a==='pl') S.modal = profileHTML(G0().players[id]);
  else if (a==='club') { S.modal = clubModal(+id); }
  else if (a==='cmt') { S.cmt = id; S.modal = clubModal(S.cmid); }
  else if (a==='evt') { const r = Core.evtPick(+id); if (r) { popup('선택 결과', r.txt, '📌'); save(); } render(); return; }
  else if (a==='facup') { const r = Core.facUp(id); toast(r.msg); if (r.ok) save(); render(); return; }
  else if (a==='offact') { const r = Core.offStart(id); toast(r.msg); if (r.ok) save(); render(); return; }
  else if (a==='tour') { if (Core.tourPick(id)) { toast('프리시즌 투어를 정했습니다'); save(); } render(); return; }
  else if (a==='retire') { ask('현역 은퇴', '정말 은퇴할까요?\n은퇴하면 선수로는 더 뛸 수 없고, 감독으로 이어서 할 수 있습니다.', '은퇴', () => { Core.meRetire(); save(); render(); }, '👋'); return; }
  else if (a==='rtmgr') { if (Core.meToMgr(+id)) { S.tab = 'home'; S.welcome = 'mstart'; save(); render(); } return; }
  else if (a==='close') { S.modal = null; S.modalKind = null; if (G0() && G0().cer) G0().cer = null; else if (G0() && G0().awardPop) G0().awardPop = null; else if (G0() && G0().seasonCard) G0().seasonCard = null; save(); }
  else if (a==='cerpress') { const g0 = G0(); Core.mgrCerPress(); g0.cer = null; S.modalKind = 'press'; S.modal = pressModal(); }
  else if (a==='mprepress') { const g0 = G0(); Core.mgrPreGen(); Core.mgrX().preDay = g0.day; S.modalKind = 'press'; S.modal = pressModal(); }
  else if (a==='msponsor') { const [sl, ix] = id.split(':'); const r = Core.mgrSponsorSign(sl, +ix); toast(r.msg); if (r.ok) PX.ui.sfx('coin'); save(); }
  else if (a==='rnopen') { const [k, i] = id.split(':'); S.rn = { k, i: +i, back: S.modal, bk: S.modalKind }; const cur = k === 'p' ? G0().players[+i].name : Core.clubOf(+i).name; S.modalKind = 'rename'; S.modal = `<div class="ttl">이름 변경</div><div class="dim">${k === 'p' ? '선수' : '구단'} 이름을 직접 바꿀 수 있습니다 (최대 ${k === 'p' ? 14 : 16}자).</div><input id="rnv" class="inp" maxlength="16" value="${esc(cur)}" style="width:100%;margin:10px 0"><div class="row g8"><button class="btn grow" data-act="rnsave">저장</button><button class="btn sec grow" data-act="rncancel">취소</button></div>`; }
  else if (a==='rnsave') { const v = $('#rnv') && $('#rnv').value, r = S.rn; if (r) { const ok = r.k === 'p' ? Core.renamePlayer(r.i, v) : Core.renameClub(r.i, v); if (ok) popup('이름 변경', '이름을 바꿨습니다.', '✏️', 1800); else popup('이름 변경', '이름을 입력해 주세요.', '✏️'); if (ok) { S.modal = r.k === 'p' ? profileHTML(G0().players[r.i]) : clubModal(r.i); S.modalKind = r.k === 'p' ? null : 'club'; S.rn = null; save(); } } }
  else if (a==='rncancel') { const r = S.rn; S.modal = r ? r.back : null; S.modalKind = r ? r.bk : null; S.rn = null; }
  else if (a==='mstaff') { const r = Core.mgrStaffUp(id); toast(r.msg); if (r.ok) PX.ui.sfx('coin'); save(); }
  else if (a==='snd') { sndSet(id, !SND[id]); render(); popup('소리 설정', (id==='sfx' ? '효과음 ' : '배경음악 ') + (SND[id] ? 'ON' : 'OFF') + ' 으로 바꿨습니다.', SND[id] ? '🔊' : '🔇', 1800); return; }
  else if (a==='postiv') { if (S.postIv === 'mgr') { S.modalKind = 'press'; S.modal = pressModal(); } else { S.modalKind = 'press'; S.modal = plPressModal(); } S.postIv = null; }
  else if (a==='plpress') { Core.plPressPick(id); S.modalKind = 'press'; S.modal = plPressModal(); save(); }
  else if (a==='mpress') { const pre0 = !!(Core.mgrX().press && Core.mgrX().press.pre); Core.mgrPressPick(id); S.modalKind = 'press'; S.modal = pressModal(); if (pre0 && G0().pendingMine) S.modal = '<div class="dim">경기 당일 · 1/3 기자회견</div>' + S.modal.replace(/data-act="close"/g, 'data-act="mpre"').replace('>경기 준비로<', '>명단 제출 ›<'); save(); }
  else if (a==='news') { const n = G0().news[+id]; if (n) S.modal = articleOf(n); }
  else if (a==='acc') { S.modal = null; const k = (Core.me().offers[+id]||{}).kind; const r = Core.acceptOffer(+id); save(); toast(k ? (r||'합의') : '계약이 완료되었습니다'); }
  else if (a==='ngk' || a==='ngp') { const r = Core.negotiate(+id, a==='ngk'?'ask':'promise'); toast(r); S.modal = Core.me().offers[+id] ? offerModal(+id) : null; }
  else if (a==='npd') { Core.cancelPending(); }
  else if (a==='rehome') { rollHome(); const nm = $('#nm'); if (nm) S.cr.name = nm.value; if (!S.cr.home) toast('고향을 먼저 골라 주세요'); }
  else if (a==='pref') { const l = S.cr.prefs || (S.cr.prefs = []); const ix = l.indexOf(id); if (ix>=0) l.splice(ix,1); else if (l.length < 3) l.push(id); const nm = $('#nm'); if (nm) S.cr.name = nm.value; }
  else if (a==='mt') { S.mt = id; }
  else if ((a==='plon' || a==='plpre') && !planCan() && !planGet().on) { toast('무료 체험이 끝났습니다 — 프리미엄에서 계속 쓸 수 있어요', 2600); shopOpen('pm'); return; }   // 12/08 체험 끝 + 미구매: 켜지 않고 상점으로
  else if (a==='plon') { const p = planGet(); p.on = !p.on; if (!p.on) p.live = false; planSet(p); }
  else if (a==='pllive') { const p = planGet(); if (!p.on) { toast('먼저 경기 선택 자동을 켜 주세요'); } else { p.live = !p.live; planSet(p); } }
  else if (a==='plpre') { const p = planGet(), pr = PLAN_PRE[id]; if (pr) { Object.assign(p, pr[1]); p.pre = id; p.on = true; planSet(p); } }
  else if (a==='ct') { S.ct = id; }
  else if (a==='gogrow') { S.tab = 'me'; S.mt = 'grow'; }
  else if (a==='bkcopy') { gzEnc(Core.serialize()).then(c => { const ta = $('#bkbox'); if (ta) ta.value = c; return navigator.clipboard.writeText(c).then(() => popup('백업 코드', '백업 코드를 복사했습니다.\n메모 앱 등에 붙여넣어 보관하세요.', '📋'), () => popup('백업 코드', '아래 칸의 코드를 직접 길게 눌러 복사해 주세요.', '📋')); }).catch(() => popup('백업 실패', '백업 코드를 만들지 못했습니다.', '⚠️')); return; }
  else if (a==='bkrestore') { const v = (($('#bkbox') || {}).value || '').trim(); gzDec(v).then(str => { Core.load(str); S.step = 'game'; S.tab = 'home'; S.lc = null; S.ld = null; S.modal = null; save(); render(); popup('복원 완료', '백업에서 복원했습니다.', '✅'); }).catch(() => popup('복원 실패', '백업 코드가 올바르지 않습니다.', '⚠️')); return; }
  else if (a==='updchk') { if (IS_PLAY) { try { window.open(PLAY_PAGE, '_blank'); } catch (e) { try { location.href = PLAY_PAGE; } catch (e2) {} } return; } updCheck(true); return; }
  else if (a==='settings') { S.modalKind = 'settings'; S.modal = settingsModal(); refreshSlots0().then(() => { if (S.modal) { S.modal = settingsModal(); render(); } }); }
  else if (a==='meet') { S.modal = meetModal(); }
  else if (a==='ma') { const r = Core.answerMeeting(+id); if (r) { S.modal = `<div class="ttl">면담 결과</div><div class="card gl"><div>“${esc(r.resp)}”</div><div class="dim">${r.fx}</div></div><button class="btn wide" data-act="close">확인</button>`; save(); } }
  else if (a==='ssave') { const exists = (S.slots || {})[id]; const n = SLOTS.indexOf(id) + 1; if (exists) ask('덮어쓰기', `저장 칸 ${n}의 기존 데이터를 덮어쓸까요?`, '덮어쓰기', () => slotSave(id), '💾'); else slotSave(id); return; }
  else if (a==='sload') { ask('불러오기', '현재 진행 상황이 선택한 저장 데이터로 바뀝니다.\n불러올까요?', '불러오기', () => slotLoad(id), '📂'); return; }
  else if (a==='sdel') { ask('저장 삭제', '이 저장 데이터를 삭제할까요?\n되돌릴 수 없습니다.', '삭제', () => slotDel(id).then(() => popup('삭제 완료', '저장 데이터를 삭제했습니다.', '🗑️', 1800)), '⚠️'); return; }
  else if (a==='dec') { S.modal = null; Core.declineOffer(+id); }
  else if (a==='ren') { Core.acceptRenewal(); save(); }
  else if (a==='renask') { const r = Core.renewAsk(); toast(r.msg); save(); }
  else if (a==='renno') { const r = Core.renewRefuse(); toast(r.msg); save(); }
  else if (a==='life') { const [k, i] = id.split(':'); const r = Core.lifeBuy(k, i); toast(r.msg); if (r.ok) { PX.ui.sfx('coin'); save(); } }
  else if (a==='acad') { const r = Core.acadToggle(); toast(r.msg); if (r.ok) save(); }
  else if (a==='reset') { ask('새 게임 시작', '현재 진행(자동 저장)이 삭제됩니다.\n저장 칸 1~3에 넣어 둔 데이터는 그대로 남습니다.\n계속할까요?', '지우고 새로 시작', () => { S.resetArm = false; S.modal = null; S.modalKind = null; idbDel('save'); S.step = 'mode'; S.tab = 'home'; refreshSlots0().then(render); }, '⚠️'); return; }
  else if (a==='go') { S.skipOpen = false; if (isM() && G0().pendingMine) { mgrPre(); render(); return; } advance(isM() ? 60 : 14); return; }
  else if (a==='skipm') { S.skipOpen = !S.skipOpen; render(); return; }
  else if (a==='skip') { S.skipOpen = false; if (isM() && G0().pendingMine) { mgrPre(); render(); return; } advance(+id); return; }
  else if (a==='day') { if (isM() && G0().pendingMine) return; advance(1); return; }
  else if (a==='week') { advance(7); return; }
  else if (a==='match') { advance(120); return; }
  else if (a==='mv') { mvPick(id); return; }
  else if (a==='langset') { if (typeof L10N !== 'undefined' && id !== L10N.lang) L10N.setLang(id); return; }   // 12/09 다국어: 언어 바꾸면 다시 열기
  else if (a==='engset') { try { localStorage.setItem('bfm_eng', id === 'old' ? 'old' : 'ne'); } catch (e) {} render(); popup('내 경기 결과 엔진', id === 'old' ? '예전 방식(확률 엔진)으로 바꿨습니다.' : '피치 엔진으로 바꿨습니다.', '⚙', 1800); return; }
  else if (a==='fs') { try { localStorage.setItem('bfm_fs', String(+id)); } catch (e) {} fsApply(); render(); { const f = FS_OPT.find(x => String(x[0]) === String(id)); popup('글자·버튼 크기', `‘${f ? f[1] : id}’ 크기로 바꿨습니다.`, '🔠', 1800); } return; }
  else if (a==='talk') { if (!MV || !MV.talk) return; const r = (G0().mm && G0().mm.role === 'mgr') ? Core.mgrTalkPick(id, MV.talkDiff || 0) : Core.talkPick(id); MV.log.unshift({ min: 45, ic: '💬', cls: '', t: `<b>하프타임</b> ${esc(r.text)}` }); MV.talk = null; later(startSecond, 600); PX.ui.render(); return; }
  else if (a==='mtab') { S.mtab = id; PX.ui.render(); return; }
  else if (a==='mview') { S.mfOpen = false; viewSet(id); if (MV) { PX.ui.render(); msetSync(); } else render(); if (!MV) popup('경기 화면', `‘${VIEW_N[viewNow()]}’ 화면으로 바꿨습니다. 경기 결과에는 영향이 없습니다.`, '🏟', 1800); return; }
  else if (a==='mvm') { S.mfOpen = false; S.vm = id; try { localStorage.setItem('bfm_vm', id); } catch (e) {} document.querySelectorAll('[data-act="mvm"]').forEach(b => b.classList.toggle('on', b.dataset.id === id)); if (S.modalKind === 'pre') return; if (MV) { MV.hl = id === 'hl' || id === 'key'; if (!MV.hl) MV.hlFast = false; MV.speed = -1; hlSync(); PX.ui.render(); msetSync(); } return; }
  else if (a==='mspd') { S.mfOpen = false; S.spd = +id; try { localStorage.setItem('bfm_spd', String(S.spd)); } catch (e) {} if (MV) { MV.speed = spdMs(); if (MV.timer && !MV.skipping && !MV.over) { clearInterval(MV.timer); MV.timer = setInterval(tick, MV.speed); } hlSync(); PX.ui.render(); msetSync(); } return; }
  else if (a==='pwatch' || a==='psum') { if (NE_SUM) return; S.modal = null; S.modalKind = null; if (a==='psum') { neSumGo('p'); return; } if (engGet() === 'ne') { nevGo('p'); return; } S.plGo = true; render(); startMatch(); return; }
  else if (a==='mexit') { exitAskOpen(); return; }
  else if (a==='mexitno') { exitAskClose(); return; }
  else if (a==='mexityes') { exitMatch(); return; }
  else if (a==='mskip') { if (!MV || !G0().mm || MV.over) return; if (MV.ne) { neAuto(); return; } skipMatch(); return; }
  else if (a==='mend') { if (!MV || !G0().mm || MV.ending) return; MV.ending = true; endMatchUI(); return; }
  render();
});
document.addEventListener('input', (e) => { if (e.target.classList && e.target.classList.contains('plr')) { const b = e.target.nextElementSibling; if (b) b.textContent = e.target.value; return; } if (e.target.id==='nm') S.cr.name = e.target.value; if (e.target.id==='hrange') { S.cr.h = +e.target.value; const lab = e.target.previousElementSibling; if (lab) lab.querySelector('.dim').textContent = S.cr.h + 'cm · 크면 헤딩·몸싸움↑ 작으면 스피드·민첩↑'; } });
document.addEventListener('change', (e) => {
  if (e.target.classList && e.target.classList.contains('plr')) { const p = planGet(); p[e.target.dataset.k] = Math.max(0, Math.min(100, +e.target.value || 0)); p.pre = ''; planSet(p); render(); return; }
  if (e.target.classList && e.target.classList.contains('rsel')) { Core.mgrSetRole(+e.target.dataset.slot, e.target.value); save(); render(); return; }
  if (e.target.id==='clubsel') { S.cr.club = +e.target.value; }
  if (e.target.id==='homesel') { S.cr.home = e.target.value; rollHome(); const nm = $('#nm'); if (nm) S.cr.name = nm.value; render(); }
  if (e.target.id==='natsel') { S.cr.nat = e.target.value; S.cr.natTouched = true; const nm0 = $('#nm'); if (nm0) S.cr.name = nm0.value; const cc = natToCc(S.cr.nat); if (cc && cc !== S.cr.cc) { S.cr.cc = cc; S.cr.home = ''; S.cr.club = null; S.cr.mclub = null; } render(); }
});
// ---------- 저장 슬롯 (자동 저장 + 수동 3칸) ----------
const SLOTS = ['slot1','slot2','slot3'];
function slotMeta() { try { const m = Core.me(), c = Core.clubOf(m.club); if (isM()) return { name: G0().mgr.name + ' 감독', club: c.name, age: '-', ovr: '-', mgr: true, date: Core.fmtDate(G0().day), at: Date.now() }; return { name: m.name, club: c.name, age: m.age, ovr: m.ovr, date: Core.fmtDate(G0().day), at: Date.now() }; } catch (e) { return null; } }
async function refreshSlots() { await refreshSlots0(); render(); }
async function slotSave(k) { const meta = slotMeta(); if (!meta) return; await idbSet(k, { meta, d: Core.serialize() }); popup('저장 완료', `${k === 'save' ? '자동 저장' : '저장 칸 ' + (SLOTS.indexOf(k) + 1)}에 저장했습니다.\n${meta.name} · ${meta.club} · ${meta.date}`, '💾'); await refreshSlots(); }
async function slotLoad(k) { try { const o = await idbGet(k); const d = typeof o === 'string' ? o : (o && o.d); if (!d) return; Core.load(d); S.step = 'game'; S.tab = 'home'; S.lc = null; S.ld = null; S.modal = null; save(); render(); popup('불러오기 완료', '저장 데이터를 불러왔습니다.', '📂', 2000); if (G0().pendingMine) setTimeout(startMatch, 50); } catch (e) { popup('불러오기 실패', '저장 데이터를 읽지 못했습니다.', '⚠️'); } }
async function slotDel(k) { await idbDel(k); await refreshSlots(); }
async function refreshSlots0() { const out = {}; for (const k of ['save'].concat(SLOTS)) { try { const v = await idbGet(k); if (v) out[k] = (typeof v === 'string') ? { meta: null, d: v } : v; } catch (e) {} } S.slots = out; }
function slotRows(inGame) {
  const sl = S.slots || {}; const rows = [];
  const row = (k, label) => { const o = sl[k]; const meta = o && o.meta; const info = o ? (meta ? `${esc(meta.name)} · ${meta.mgr ? '' : meta.age + '세 · 종합 ' + meta.ovr + ' · '}${esc(meta.club)} · ${meta.date}` : '자동 저장 데이터') : '<span class="dim">비어 있음</span>';
    return `<div class="card"><div class="row"><b>${label}</b><span class="dim">${meta&&meta.at?new Date(meta.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''}</span></div><div class="dim">${info}</div><div class="row g8" style="flex-wrap:wrap">${inGame && k!=='save' ? `<button class="btn" data-act="ssave" data-id="${k}">${o?'덮어쓰기':'여기에 저장'}</button>` : ''}${o ? `<button class="btn sec" data-act="sload" data-id="${k}">불러오기</button>` : ''}${o && k!=='save' ? `<button class="btn sec" data-act="sdel" data-id="${k}">삭제</button>` : ''}</div></div>`; };
  rows.push(row('save', '자동 저장'));
  SLOTS.forEach((k,i) => rows.push(row(k, '저장 칸 ' + (i+1))));
  return rows.join('');
}
const PIXR = '<rect x="0" y="0" width="1" height="1"/><rect x="1" y="0" width="1" height="1"/><rect x="2" y="0" width="1" height="1"/><rect x="3" y="0" width="1" height="1"/><rect x="0" y="1" width="1" height="1"/><rect x="4" y="1" width="1" height="1"/><rect x="0" y="2" width="1" height="1"/><rect x="4" y="2" width="1" height="1"/><rect x="0" y="3" width="1" height="1"/><rect x="1" y="3" width="1" height="1"/><rect x="2" y="3" width="1" height="1"/><rect x="3" y="3" width="1" height="1"/><rect x="0" y="4" width="1" height="1"/><rect x="4" y="4" width="1" height="1"/><rect x="0" y="5" width="1" height="1"/><rect x="4" y="5" width="1" height="1"/><rect x="0" y="6" width="1" height="1"/><rect x="1" y="6" width="1" height="1"/><rect x="2" y="6" width="1" height="1"/><rect x="3" y="6" width="1" height="1"/><rect x="6" y="0" width="1" height="1"/><rect x="7" y="0" width="1" height="1"/><rect x="8" y="0" width="1" height="1"/><rect x="9" y="0" width="1" height="1"/><rect x="10" y="0" width="1" height="1"/><rect x="6" y="1" width="1" height="1"/><rect x="6" y="2" width="1" height="1"/><rect x="6" y="3" width="1" height="1"/><rect x="7" y="3" width="1" height="1"/><rect x="8" y="3" width="1" height="1"/><rect x="9" y="3" width="1" height="1"/><rect x="6" y="4" width="1" height="1"/><rect x="6" y="5" width="1" height="1"/><rect x="6" y="6" width="1" height="1"/><rect x="12" y="0" width="1" height="1"/><rect x="16" y="0" width="1" height="1"/><rect x="12" y="1" width="1" height="1"/><rect x="13" y="1" width="1" height="1"/><rect x="15" y="1" width="1" height="1"/><rect x="16" y="1" width="1" height="1"/><rect x="12" y="2" width="1" height="1"/><rect x="14" y="2" width="1" height="1"/><rect x="16" y="2" width="1" height="1"/><rect x="12" y="3" width="1" height="1"/><rect x="16" y="3" width="1" height="1"/><rect x="12" y="4" width="1" height="1"/><rect x="16" y="4" width="1" height="1"/><rect x="12" y="5" width="1" height="1"/><rect x="16" y="5" width="1" height="1"/><rect x="12" y="6" width="1" height="1"/><rect x="16" y="6" width="1" height="1"/>';
function pixLogo(w) { return `<svg class="pixlogo" width="${w}" height="${Math.round(w*7.6/17.8)}" viewBox="-0.2 -0.2 17.8 7.6" shape-rendering="crispEdges" aria-label="BFM"><g fill="#0B110E" transform="translate(.4 .4)">${PIXR}</g><g fill="#0B110E" stroke="#0B110E" stroke-width=".3">${PIXR}</g><g fill="#FFD23F">${PIXR}</g></svg>`; }
const SPL_TEAM = [   // 로딩 화면 선수 5명: 이름 없음·실제 로고/유니폼 디자인 아님, 국가 색과 등번호만 비슷하게 — [외모, 유니폼 색(상의·하의), 등번호], 첫 번째가 가운데
  [{ skin: 'tan', hair: 'black', style: 'short' }, ['#C8102E', '#111418'], 7],      // 한국 색
  [{ skin: 'fair', hair: 'blond', style: 'bun' }, ['#F2F2F2', '#0B2A5B'], 9],      // 노르웨이 원정 색(흰색)
  [{ skin: 'deep', hair: 'black', style: 'buzz' }, ['#14285A', '#F2F2F2'], 10],     // 프랑스 색
  [{ skin: 'olive', hair: 'black', style: 'curly' }, ['#7FD3C8', '#F2F2F2'], 19],   // 스페인 원정 색(민트)
  [{ skin: 'brown', hair: 'black', style: 'short' }, ['#F7D117', '#1F4FA8'], 7]];   // 브라질 색
function splashSprites() { return SPL_TEAM.map(([lk, kit], i) => `<span class="spr spl-c" style="animation-delay:${i * 0.12}s;width:44px;height:94px;background-image:url(${sprite(lk, kit)})"></span>`).join(''); }
function splashView() {
  return `<div class="ldg spl"><div class="ldg-grass"></div><div class="spl-top"><div class="brand-k">딱볼</div>${pixLogo(250)}</div><div class="spl-sub">블록풋볼매니저</div><div class="spl-sub2">선수 육성 · 감독 · 월드컵</div><div class="spl-3d" id="spl3d"></div><div class="ldg-bar"><i class="spl-bar"></i></div><div class="ldg-st">불러오는 중…</div></div>`;
}
function noGlView() {                                                            // WebGL(3D)이 안 되는 폰: 시작하지 않고 안내
  return `<div class="ldg spl"><div class="spl-top">${pixLogo(220)}</div><div class="spl-sub">이 폰에서는 실행할 수 없습니다</div><div class="dim" style="max-width:320px;text-align:center;line-height:1.7;margin-top:8px">딱볼BFM은 3D 그래픽(WebGL)이 필요합니다.<br>안드로이드 7.0 이상, 2017년 이후 출시된 폰에서 이용해 주세요.<br><br>이미 하던 게임이 있다면 설정의 백업 코드로<br>다른 폰에서 이어서 할 수 있습니다.</div></div>`;
}
// ---------- 상점 (12/08 시안 A, 결제설계.md) ----------
function iapIsNative() { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } }
function iapNative() {                                                                       // 앱(안드로이드)에서만 결제 도구를 불러옴. 브라우저에서는 불러오지 않음(속도)
  if (!iapIsNative()) return null;
  try { if (!window.CdvPurchase) { window.CdvPurchaseCapacitor = { installed: true }; const s = document.getElementById('iap-src'); if (!s) return null; const el = document.createElement('script'); el.textContent = s.textContent; document.head.appendChild(el); }
    return (window.CdvPurchase && window.CdvPurchase.store) || null; } catch (e) { return null; }
}
function iapFakeOK() { try { return !iapIsNative() && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); } catch (e) { return false; } }   // 가짜 상점(시험용)은 내 PC 주소에서만
const IAPX = makeIAP({ load: () => idbGet('ent'), save: (o) => idbSet('ent', o), native: iapNative, fake: iapFakeOK(), now: () => Date.now(), verify: iapVerify });
Core.setPlanGate((day) => IAPX.planGate(day));
const SHOP_CAT = [['pm', '프리미엄'], ['cos', '꾸미기'], ['tip', '후원']];
const COS_READY = { bfm_cos_boots: 1, bfm_cos_ball: 1, bfm_cos_look: 1, bfm_cos_cele: 1, bfm_cos_stadium: 1 };   // 만든 꾸미기만 판다(산 뒤 안 열리면 1점 리뷰). 12/08 다섯 가지 모두 만듦
function shopPrice(id) { return IAPX.price(id) || (IAPX.mode() === 'native' ? '가격 불러오는 중' : ''); }
function shopBtn(id) {
  const k = IAP_PROD[id];
  if (k[0] === 'nc' && IAPX.owns(id)) return `<span class="own">보유</span>`;
  if (IAPX.pending(id)) return `<span class="dim">결제 대기 중</span>`;
  if (IAPX.mode() === 'none') return `<span class="dim">앱에서 구매</span>`;
  return `<button class="btn sm" data-act="shopbuy" data-id="${id}">${esc(shopPrice(id) || '구매')}</button>`;
}
function shopModal() {
  const cat = S.shopCat || 'pm', pm = IAPX.premium();
  const side = `<div class="shs"><div class="ttl">상점</div>${SHOP_CAT.map(([k, n]) => `<button class="shc ${cat === k ? 'on' : ''}" data-act="shopcat" data-id="${k}">${n}</button>`).join('')}<button class="btn sec sm shr" data-act="shoprestore">구매 복원</button></div>`;
  let main = '';
  if (cat === 'pm') {
    const tl = IAPX.trialLeft();
    main = `<div class="shhero"><div class="grow"><b class="shn">프리미엄 <span class="dim">· 한 번 사면 영구</span></b><ul><li>경기 선택 비율 자동 (막대·빠른 묶음)${pm ? '' : tl > 0 ? ` <span class="dim">— 무료 체험 ${tl}경기 남음</span>` : ''}</li><li>강제 광고 없음 <span class="dim">(광고가 생겨도 안 나옴)</span></li><li>이름 옆 <span class="pmn">금색 테두리</span></li></ul></div><div class="shpr">${shopBtn('bfm_premium')}</div></div>
<div class="dim">능력치·경기 결과에는 영향이 없습니다. 기본 자동(가장 안전한 선택)과 저장 칸 3개는 계속 무료입니다.</div>`;
  } else if (cat === 'cos') {
    const rows = IAP_COS.concat(['bfm_cos_all']).map(id => { const k = IAP_PROD[id], ready = id === 'bfm_cos_all' ? IAP_COS.every(c => COS_READY[c]) : COS_READY[id];
      return `<div class="shit"><div class="grow"><b>${esc(k[1])}</b><div class="dim">${esc(k[2])}</div></div>${ready || IAPX.owns(id) ? shopBtn(id) : '<span class="dim">준비 중</span>'}</div>`; }).join('');
    main = `<div class="row g8" style="align-items:center"><div class="dim grow">꾸미기는 보는 재미만 바뀌고 능력치·경기 결과에는 영향이 없습니다. 사기 전에 미리 볼 수 있어요.</div><button class="btn sm" data-act="cosopen">미리보기·고르기</button></div>${rows}`;
  } else {
    const n = IAPX.tipCount();
    main = `<div class="dim">보상 없이 만든 사람을 응원하는 상품입니다. 게임 안에서 달라지는 것은 없습니다.</div>${['bfm_tip_s', 'bfm_tip_m', 'bfm_tip_l'].map(id => `<div class="shit"><div class="grow"><b>${esc(IAP_PROD[id][1])}</b></div>${shopBtn(id)}</div>`).join('')}${n ? `<div class="card gl"><b>후원 ${n}번, 고맙습니다.</b><div class="dim">"만든 사람들" 화면(설정)에 닉네임을 남길 수 있어요. 이 폰에만 표시됩니다.</div></div>` : ''}`;
  }
  const note = IAPX.mode() === 'fake' ? '<div class="tag" style="align-self:flex-start">시험용 가짜 상점 — 실제 결제 아님 <button class="btn sec sm" data-act="shopfakereset">초기화</button></div>' : IAPX.mode() === 'none' ? '<div class="dim">구매는 안드로이드 앱에서만 할 수 있습니다.</div>' : '';
  return `<div class="shopA">${side}<div class="shm">${note}${main}<div class="dim shl">판매: 딱알 솔루션 · 결제는 구글 플레이 · <a data-act="shopterms">이용약관·환불 안내</a></div></div></div>`;
}
function shopConfirm(id) {
  const k = IAP_PROD[id], tip = k[0] === 'c';
  return `<div class="ttl">${esc(k[1])} 구매</div><ul class="shul"><li>가격 ${esc(shopPrice(id) || '-')} (부가세 포함, 구글 플레이 결제)</li>${tip ? '<li>후원은 보상이 없고 여러 번 할 수 있습니다</li>' : '<li>한 번 사면 영구 — 업데이트·폰 변경 후에도 "구매 복원"으로 되살아납니다</li><li>능력치·경기 결과에는 영향이 없습니다</li>'}<li>환불: 48시간 안은 구글 플레이 주문 내역에서 직접, 7일 안은 huraimuni@naver.com (상품이 안 열리면 기간 상관없이)</li></ul>
<div class="dim"><a data-act="shopterms">이용약관·환불 안내 보기</a> · 판매: 딱알 솔루션</div><div class="row g8" style="justify-content:flex-end;margin-top:6px"><button class="btn sec" data-act="shopback">취소</button><button class="btn" data-act="shopgo" data-id="${id}">구글 플레이로 구매</button></div>`;
}
function shopTerms() {
  return `<div class="ttl">이용약관·환불 안내 (요약)</div><div class="card"><div class="li">판매자: 딱알 솔루션(대표 양문희) · 통신판매업 제2024-광주동구-0120호 · 문의 huraimuni@naver.com</div><div class="li">결제는 구글 플레이가 처리합니다. 저희는 카드 번호 등 결제 정보를 받지 않습니다.</div><div class="li">영구 상품은 한 번 사면 업데이트 후에도 사라지지 않으며, 같은 구글 계정으로 "구매 복원"하면 다른 폰에서도 되살아납니다.</div><div class="li">환불: 구매 후 48시간 안에는 구글 플레이(주문 내역)에서 직접, 7일 안에는 huraimuni@naver.com 으로 구글 주문 번호(GPA로 시작)를 보내 주시면 환불해 드립니다. 결제됐는데 상품이 안 열리거나 두 번 결제되면 기간과 상관없이 복구·환불합니다. 환불된 상품은 게임에서 꺼집니다(진행·세이브는 그대로).</div><div class="li">확률형 상품(뽑기)은 팔지 않습니다. 능력치·경기 결과를 파는 상품도 없습니다.</div><div class="li">전체 약관: ddakal.kr/terms/bfm/ · 개인정보 처리방침: ddakal.kr/privacy/bfm/</div></div><button class="btn sec" data-act="shopback">돌아가기</button>`;
}
function creditsModal() {
  const n = IAPX.tipCount(), nk = IAPX.nick();
  return `<div class="ttl">만든 사람들</div><div class="card bizinfo"><div class="ddak l">${ddakLogo(30)}<b>딱알 솔루션</b></div><div class="dim">기획·운영: 돌팔이매직 · 개발: 딱알 솔루션</div></div><div class="card"><b>후원해 주신 분</b>${n && IAPX.showNick() && nk ? `<div class="li"><span class="pmn">${esc(nk)}</span> <span class="dim">(이 폰)</span></div>` : '<div class="dim">후원자 이름은 이 폰에만 표시됩니다.</div>'}${n ? `<div class="row g8" style="margin-top:6px"><input id="tipnk" class="inp" maxlength="12" placeholder="닉네임(12자까지)" value="${esc(nk)}"><button class="btn sm" data-act="tipnick">이름 남기기</button>${nk ? '<button class="btn sec sm" data-act="tipnickoff">지우기</button>' : ''}</div>` : '<div class="dim">상점 &gt; 후원에서 응원할 수 있어요.</div>'}</div>`;
}
// ---------- 꾸미기 (12/08) — 고른 것은 기기 설정(bfm_cos)에 저장: 새 게임·세이브와 상관없이 유지. 산 것만 적용(cosFilter) ----------
var cosMemo = null;   // var: 화면 그리기 전에 불려도 오류 없게
function cosGet() { try { const o = JSON.parse(localStorage.getItem('bfm_cos') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function cosSet(k, v) { const o = cosGet(); if (v) o[k] = v; else delete o[k]; try { localStorage.setItem('bfm_cos', JSON.stringify(o)); } catch (e) {} cosMemo = null; }
function cosNow() { if (!cosMemo) cosMemo = cosFilter(cosGet(), (id) => IAPX.owns(id)); return cosMemo; }
function cosLookNow(pv) { const c = Object.assign({}, cosNow(), pv || {}), o = {}; for (const k of ['hair', 'beard', 'band', 'boot']) if (c[k]) o[k] = c[k]; return Object.keys(o).length ? o : null; }
function cosModal() {
  const sel = cosGet(), now = cosNow(), pv = S.cosPv || {}, m = Core.me(), c = m && m.club != null ? Core.clubOf(m.club) : null;
  const show = (k) => pv[k] !== undefined ? pv[k] : (k === 'ball' ? (V3D.ballSkin ? V3D.ballSkin() : 'neon') : (now[k] || ''));
  const baseLook = (m && m.look) || { skin: 'tan', hair: 'dark', style: 'short' }, pc = {}; for (const k of ['hair', 'beard', 'band', 'boot']) { const v = show(k); if (v) pc[k] = v; }
  let img = ''; try { img = sprite(Object.assign({}, baseLook, { cos: pc }), c ? [c.col, c.col2] : null) || ''; } catch (e) {}
  const sw = (k, v) => { if (k === 'boot' || k === 'band' || k === 'stand') return v && v[0] === '#' ? `<i class="cosw" style="background:${v}"></i>` : v === 'team' && c ? `<i class="cosw" style="background:${esc(c.col)}"></i>` : '';
    if (k === 'grass') { const A = '#319550', B2 = '#257a3f'; return `<i class="cosw g" style="background:${v === 'h' ? `repeating-linear-gradient(0deg,${A} 0 4px,${B2} 4px 8px)` : v === 'd' ? `repeating-linear-gradient(45deg,${A} 0 4px,${B2} 4px 8px)` : v === 'w' ? `repeating-linear-gradient(90deg,${A} 0 8px,${B2} 8px 16px)` : v === 'c' ? `linear-gradient(90deg,transparent 50%,${B2} 50%) 0 0/8px 8px,linear-gradient(0deg,${A} 50%,${B2} 50%) 0 0/8px 8px` : `repeating-linear-gradient(90deg,${A} 0 4px,${B2} 4px 8px)`}"></i>`; }
    if (k === 'ball') { const b = (V3D.BALLS || []).find(x => x[0] === v); if (!b) return ''; const ac = Array.isArray(b[3]) ? b[3] : [b[3]]; return `<i class="cosw b" style="background:linear-gradient(135deg,${b[2]} 0 45%,${ac.join(',')})"></i>`; } return ''; };
  const opts = (k) => (k === 'ball' ? (V3D.BALLS || []).filter(b => b[4]).map(b => [b[0], b[1]]).concat([['neon', '기본 공']]) : COS_OPT[k]).map(([v, n]) => `<button class="chip ${show(k) === v ? 'on' : ''}" data-act="cosset" data-id="${k}:${v}">${sw(k, v)}${esc(n)}</button>`).join('');
  const head = (id) => { const own = IAPX.owns(id); return `<div class="row g8 cosh"><b class="grow">${esc(IAP_PROD[id][1])}</b>${own ? '<span class="own">보유</span>' : IAPX.mode() === 'none' ? '<span class="dim">앱에서 구매</span>' : `<button class="btn sm" data-act="shopbuy" data-id="${id}">${esc(shopPrice(id) || '구매')}</button>`}</div>`; };
  const row = (lab, k) => `<div class="cosr"><span class="dim">${lab}</span><div class="chips">${opts(k)}</div></div>`;
  const mgr = isM(), anyPv = Object.keys(pv).length;
  const sec = [
    ['bfm_cos_boots', row('색', 'boot') + `<div class="dim">${mgr ? '감독 모드: 우리 팀 선수 모두 · 3D 관전' : '육성 모드: 내 선수 · 3D 관전·선수 그림'}</div>`],
    ['bfm_cos_look', row('머리', 'hair') + row('수염', 'beard') + row('밴드', 'band') + `<div class="dim">육성 모드 내 선수(선수 그림·3D 관전)${mgr ? ' — 감독 모드에는 내 선수가 없어 보이지 않습니다' : ''}</div>`],
    ['bfm_cos_ball', row('무늬', 'ball') + '<div class="dim">모든 경기 3D 관전. 경기 중 설정에서도 바꿀 수 있어요</div>'],
    ['bfm_cos_cele', row('동작', 'cele') + `<div class="dim">${mgr ? '우리 팀이 골을 넣을 때' : '내 선수가 골을 넣을 때'} · 3D 관전</div>`],
    ['bfm_cos_stadium', row('잔디', 'grass') + row('관중석', 'stand') + `<div class="cosr"><span class="dim">광고판</span><div class="row g8 grow"><input id="cosbd" class="inp" maxlength="14" placeholder="우리 경기장 문구(14자)" value="${esc(sel.board || '')}"${IAPX.owns('bfm_cos_stadium') ? '' : ' disabled'}><button class="btn sm sec" data-act="cosbd">${IAPX.owns('bfm_cos_stadium') ? '저장' : '사면 쓸 수 있어요'}</button></div></div><div class="dim">우리 홈 경기 3D 관전. 문구는 이 폰에만 보입니다</div>`],
  ].map(([id, body]) => `<div class="card cosc">${head(id)}${body}</div>`).join('');
  const all = IAP_COS.every(id => IAPX.owns(id)) ? '' : `<div class="card cosc"><div class="row g8 cosh"><b class="grow">꾸미기 전부 <span class="dim">· 5가지 한 번에</span></b>${IAPX.mode() === 'none' ? '<span class="dim">앱에서 구매</span>' : `<button class="btn sm" data-act="shopbuy" data-id="bfm_cos_all">${esc(shopPrice('bfm_cos_all') || '구매')}</button>`}</div></div>`;
  return `<div class="ttl">꾸미기</div><div class="cosA"><div class="cosp">${img ? `<img src="${img}" alt="">` : ''}<div class="dim">${anyPv ? '<b class="warn">미리보기 중</b><br>사면 그대로 적용' : '지금 모습'}</div></div><div class="cosl"><div class="dim">능력치·경기 결과에는 영향이 없습니다. 안 산 것도 눌러 미리 볼 수 있어요.</div>${all}${sec}</div></div>`;
}
function cosApplyPv() { const pv = S.cosPv || {}; for (const k of Object.keys(pv)) { if (!IAPX.owns(COS_PACK[k])) continue; if (k === 'ball') { try { V3D.setBall(pv[k]); } catch (e) {} } else cosSet(k, pv[k]); delete pv[k]; } }   // 미리 본 것을 산 즉시 그대로 적용
function cosOpen() { S.modalKind = 'cos'; S.cosPv = S.cosPv || {}; S.modal = cosModal(); render(); }
function shopOpen(cat) { S.shopCat = cat || S.shopCat || 'pm'; S.modalKind = 'shop'; S.modal = shopModal(); render(); }
function shopRefresh() { if (S.modalKind === 'shop') { S.modal = shopModal(); render(); } }
IAPX.on((why) => {
  if (why.startsWith('grant:')) { const id = why.slice(6); if (!S.iapQuiet) toast(IAP_PROD[id][0] === 'c' ? '후원 고맙습니다!' : `${IAP_PROD[id][1]} 구매 완료 — 영구로 열렸습니다`, 2600); }
  else if (why.startsWith('revoke:')) toast(`${IAP_PROD[why.slice(7)][1]}: 구글에서 구매가 확인되지 않아 꺼졌습니다(환불 또는 다른 계정). 산 계정이면 설정 > 구매 복원`, 3000);
  else if (why === 'pending') toast('결제 대기 중 — 결제가 끝나면 자동으로 열립니다', 3000);
  else if (why === 'badsig' && !S.badsigShown && (S.badsigShown = true)) toast('구매 확인에 실패했습니다. 결제는 완료되지 않으며 구글이 자동 환불합니다', 3500);
  cosMemo = null; if (why.startsWith('grant:')) cosApplyPv(); shopRefresh(); if (S.modalKind === 'cos') { S.modal = cosModal(); render(); } if (S.step === 'game' && !S.modal && !S.matchOpen && (why.startsWith('grant:') || why.startsWith('revoke:') || why === 'load')) render();
});
async function shopAct(a, id) {                                                                // 상점 버튼 처리. 처리했으면 true
  if (a === 'shop0') { shopOpen(id); return true; }
  if (a === 'shopcat') { shopOpen(id); return true; }
  if (a === 'shopbuy') { S.buyFrom = S.modalKind === 'cos' ? 'cos' : ''; S.modalKind = 'shopc'; S.modal = shopConfirm(id); render(); return true; }
  if (a === 'shopback') { if (S.buyFrom === 'cos') { S.buyFrom = ''; cosOpen(); } else shopOpen(); return true; }
  if (a === 'shopterms') { S.modalKind = 'shopt'; S.modal = shopTerms(); render(); return true; }
  if (a === 'shopgo') { S.modalKind = 'shopw'; S.modal = '<div class="ttl">구글 플레이 결제 진행 중</div><div class="dim">결제 창에서 완료하거나 취소해 주세요.</div>'; render();
    const r = await IAPX.buy(id); if (S.buyFrom === 'cos') { S.buyFrom = ''; if (r.ok) cosApplyPv(); cosOpen(); } else shopOpen();
    if (!r.ok) toast(r.why === 'cancel' ? '구매를 취소했습니다' : r.why === 'pending' ? '결제 대기 중 — 끝나면 자동으로 열립니다' : r.why === 'web' ? '구매는 안드로이드 앱에서만 할 수 있습니다' : r.why === 'verify' ? '구매 확인에 실패했습니다' : r.why === 'busy' ? '앞의 결제가 아직 진행 중입니다' : '구매하지 못했습니다. 잠시 뒤 다시 해 주세요', 2600);
    return true; }
  if (a === 'shoprestore') { toast('구매 내역을 확인하는 중…', 1500); const r = await IAPX.restore(); toast(r.ok ? (r.n ? `구매 복원 완료 — 보유 ${r.n}개` : '이 구글 계정에 산 상품이 없습니다') : r.why === 'web' ? '구매 복원은 안드로이드 앱에서만 할 수 있습니다' : '구글 플레이에 연결하지 못했습니다. 인터넷을 확인해 주세요', 2600); shopRefresh(); return true; }
  if (a === 'cosopen') { S.cosPv = {}; cosOpen(); return true; }
  if (a === 'cosset') { const i = id.indexOf(':'), k = id.slice(0, i), v = id.slice(i + 1); if (k === 'ball' ? !(V3D.BALLS || []).some(b => b[0] === v) : !COS_OPT[k] || !COS_OPT[k].some(o => o[0] === v)) return true;
    const free = k === 'ball' && !((V3D.BALLS || []).find(b => b[0] === v) || [])[4];
    if (free || IAPX.owns(COS_PACK[k])) { if (k === 'ball') { try { V3D.setBall(v); } catch (e) {} } else cosSet(k, v); delete S.cosPv[k]; } else { S.cosPv[k] = v; }
    S.modal = cosModal(); render(); return true; }
  if (a === 'cosbd') { const v = (($('#cosbd') || {}).value || '').trim(); if (!IAPX.owns('bfm_cos_stadium')) { shopAct('shopbuy', 'bfm_cos_stadium'); return true; } cosSet('board', v); S.modal = cosModal(); render(); toast(v ? '광고판 문구를 저장했습니다(홈 경기 3D)' : '광고판 문구를 지웠습니다', 1800); return true; }
  if (a === 'shopfakereset') { IAPX.fakeReset(); shopRefresh(); return true; }
  if (a === 'credits') { S.modalKind = 'credits'; S.modal = creditsModal(); render(); return true; }
  if (a === 'tipnick' || a === 'tipnickoff') { const v = a === 'tipnick' ? (($('#tipnk') || {}).value || '').trim() : ''; IAPX.setNick(v, !!v); S.modal = creditsModal(); render(); toast(v ? '이름을 남겼습니다' : '이름을 지웠습니다', 1500); return true; }
  return false;
}
const pmName = (n) => IAPX.premium() ? `<span class="pmn">${n}</span>` : n;   // 프리미엄: 이름 옆 금색 테두리
async function boot() {
  lockOrient('landscape');                                                                  // FM 모바일처럼 가로 화면 고정
  if (!V3D.glOK()) { $('#app').innerHTML = noGlView(); return; }
  $('#app').innerHTML = splashView(); const t0 = Date.now();
  let sp = null; try { sp = V3D.splash($('#spl3d'), SPL_TEAM); } catch (e) {}                    // 3D 로딩 화면(블록 선수들이 공을 주고받음)
  { const box = $('#spl3d'); if (box && !box.querySelector('canvas')) { box.classList.add('fb'); box.innerHTML = splashSprites(); } }
  refreshSlots0(); const iapP = IAPX.init().catch(() => {});   // 산 것 기록(세이브와 따로)
  const ok = await loadSave(); await iapP;
  { const w = 5000 - (Date.now() - t0); if (w > 0) await new Promise(r => setTimeout(r, w)); }
  try { if (sp) sp.stop(); } catch (e) {}
  const okMe = ok && (isM() || (G0() && G0().wc) || !!Core.me());   // 선수가 없는 세이브(캐릭터를 만들기 전에 저장된 것)는 게임 화면 대신 모드 선택으로(예전엔 첫 화면에서 오류)
  if (okMe) { S.step = 'game'; render(); if (G0().pendingMine) setTimeout(startMatch, 50); }
  else { S.step = 'mode'; render(); }
}
setTimeout(boot, 0);                                                               // 3D 모듈(match3d.js)이 다 읽힌 뒤 시작

window.addEventListener('error', (e) => { try { const st = String((e.error && e.error.stack) || '').split('\n').slice(0, 3).map(x => x.trim().replace(/^at\s+/, '').slice(0, 70)).join(' ← '); try { (S.errLog = S.errLog || []).push(new Date().toISOString().slice(11, 19) + ' ' + (e.message || '') + ' ' + st); if (S.errLog.length > 20) S.errLog.shift(); } catch (e3) {} toast('오류: ' + (e.message || '알 수 없음') + (e.lineno ? ' (' + e.lineno + ')' : '') + (st ? '\n' + st : ''), 7000); } catch (e2) {} });
window.addEventListener('unhandledrejection', (e) => { try { toast('오류: ' + String(e.reason && e.reason.message || e.reason)); } catch (e2) {} });

// ---- 업데이트 알림: 저장소의 version.json 을 보고 새 빌드가 있으면 알려준다(인터넷이 없으면 조용히 무시) ----
const APP_VER = '1.3.4', APP_BUILD = 7;   // 12/09 다국어(영어 + 언어 고르기, 폰 언어 자동). 12/09 칸 넘치는 버튼 글씨 자동 축소. 12/08 요약 뒤 입장 연출 남음·골 뒤 킥오프 빨리 감김·자동 진행 중 로우폴리 전환 고침(1.3.1: 폰 지역 리그 추천)
const UPD_URL = 'https://raw.githubusercontent.com/goalstark/bfm-download/main/version.json';   // 배포용 공개 저장소(코드 저장소는 비공개 예정)
const UPD_PAGE = 'https://github.com/goalstark/bfm-download/releases/tag/latest';
const PLAY_PAGE = 'https://play.google.com/store/apps/details?id=com.dolpal.footballsim';   // 12/08 플레이 버전은 업데이트를 플레이 스토어로만 안내(플레이 밖 APK 안내 금지)
const IS_PLAY = typeof BFM_PLAY !== 'undefined' && BFM_PLAY;
const UPD = { last: 0, info: null, busy: false, pend: null };
async function updFetch() {
  const c = typeof AbortController === 'function' ? new AbortController() : null, to = setTimeout(() => { try { c && c.abort(); } catch (e) {} }, 7000);
  try { const r = await fetch(UPD_URL + '?t=' + Date.now(), c ? { cache: 'no-store', signal: c.signal } : { cache: 'no-store' }); if (!r.ok) throw new Error('http'); const j = await r.json(); if (!(+j.build > 0)) throw new Error('bad'); return j; }
  finally { clearTimeout(to); }
}
function updNewer() { return !!(UPD.info && +UPD.info.build > APP_BUILD); }
function updOpen(j) { const u = (j && /^https:\/\/github\.com\//.test(j.url || '')) ? j.url : UPD_PAGE; try { window.open(u, '_blank'); } catch (e) { try { location.href = u; } catch (e2) {} } }
function updAsk(j, manual) {
  const b = document.getElementById('pop');
  UPD.pend = j; if (!manual && (S.matchOpen || (b && b.style.display === 'flex'))) return;                  // 경기·다른 안내 중이면 1분마다 다시 시도해서 끝난 뒤에 알림
  const notes = Array.isArray(j.notes) ? j.notes.slice(0, 6).map(x => '· ' + x).join('\n') : (j.notes ? String(j.notes) : '');
  pop({ title: '새 버전이 나왔어요', icon: '🆕', msg: `v${j.ver || ''} (현재 v${APP_VER})${notes ? '\n\n' + notes : ''}\n\n받으러 가면 설치 파일(APK)을 받을 수 있어요. 기존 앱 위에 설치가 안 되면 앱을 지우고 설치해야 하니, 먼저 설정 → 백업 코드를 복사해 두세요.`,
    btns: [{ t: '나중에', cls: 'sec', fn: () => { UPD.pend = null; try { localStorage.setItem('bfm_updsn', JSON.stringify({ b: +j.build, t: Date.now() })); } catch (e) {} } }, { t: '받으러 가기', fn: () => { UPD.pend = null; updOpen(j); } }] });
}
async function updCheck(manual) {
  if (UPD.busy) return; UPD.busy = true;
  try {
    const j = await updFetch(); UPD.last = Date.now(); UPD.info = j;
    if (+j.build > APP_BUILD) {
      let sn = null; try { sn = JSON.parse(localStorage.getItem('bfm_updsn') || 'null'); } catch (e) {}
      if (manual || !sn || +sn.b !== +j.build || Date.now() - sn.t > 24 * 3600e3) updAsk(j, manual);
    } else if (manual) popup('최신 버전입니다', `현재 v${APP_VER} 이(가) 가장 최신이에요.`, '✅', 2500);
  } catch (e) { if (manual) popup('확인하지 못했어요', '인터넷 연결을 확인하고 다시 시도해 주세요.', '📡'); }
  finally { UPD.busy = false; try { if (S.modalKind === 'settings' && S.modal) { S.modal = settingsModal(); render(); } } catch (e) {} }
}
if (!IS_PLAY) {   // 플레이 버전은 GitHub 업데이트 확인을 아예 안 함(플레이 스토어가 자동 업데이트)
setTimeout(() => updCheck(false), 4000);
setInterval(() => { if (UPD.pend) updAsk(UPD.pend, false); else if (Date.now() - UPD.last > 6 * 3600e3) updCheck(false); }, 60e3);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - UPD.last > 6 * 3600e3) updCheck(false); });
}
// ---- 화면 꺼짐 방지 (경기·플레이 중 폰 화면 자동 꺼짐 방지) ----
(function keepAwake() {
  let lock = null;
  async function get() {
    try { if (document.visibilityState !== 'visible' || !navigator.wakeLock || lock) return; lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) { lock = null; }
  }
  document.addEventListener('visibilitychange', get);
  document.addEventListener('pointerdown', get, { passive: true });
  window.addEventListener('focus', get);
  get();
  setInterval(get, 20000);
})();
