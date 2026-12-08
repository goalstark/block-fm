const fs=require('fs'),path=require('path');
const d=__dirname;const R=(f)=>fs.readFileSync(path.join(d,f),'utf8');
const eng='const E=(()=>{const module={};\n'+R('engine2.js')+'\nreturn module.exports;})();';
// 12/08 구글 플레이 빌드(BFM_PLAY=1): 플레이 밖 APK 업데이트 안내를 끔(플레이 정책 — 업데이트는 플레이 스토어로만)
const playFlag='var BFM_PLAY = '+(process.env.BFM_PLAY==='1'?'true':'false')+';';   // 난독화하지 않는 따로 된 줄로 넣음(빌드 확인에서 글자 그대로 찾음)
// 12/09 다국어: i18n/*.js(언어별 사전) → i18n.js(화면 글 바꾸기 장치)를 게임 코드보다 먼저 넣고 바로 켬(한국어면 꺼짐)
const i18nDir=path.join(d,'i18n');const dicts=fs.existsSync(i18nDir)?fs.readdirSync(i18nDir).filter(f=>/^[a-z]{2}\.js$/.test(f)).sort().map(f=>R('i18n/'+f)):[];
const i18n=['var I18N_DICT = {};'].concat(dicts,[R('i18n.js'),'try{L10N.start();}catch(e){}']).join('\n;\n');
let js=[eng,i18n,R('data.js'),R('stars.js'),R('core.js'),R('iap.js'),R('ui.js'),R('match3d.js')].join('\n;\n');
// 출시용 난독화: BFM_OBF=1 일 때만(GitHub 빌드). 게임 코드만 바꾸고 three.js(공개 라이브러리)는 그대로 둔다.
// 동작·결과는 같고 읽기 어렵게만 만든다. 속도에 영향이 큰 옵션(제어 흐름 뒤섞기 등)은 끈다.
if(process.env.BFM_OBF==='1'){
  const O=require('javascript-obfuscator');
  js=O.obfuscate(js,{compact:true,simplify:true,target:'browser',seed:20261126,renameGlobals:false,identifierNamesGenerator:'mangled',
    stringArray:false,   // 문자열 숨기기(stringArray)는 시즌 진행을 약 2배 느리게 해서 끔(1시즌 45초→89초, 끄면 46초)
    controlFlowFlattening:false,deadCodeInjection:false,selfDefending:false,debugProtection:false,disableConsoleOutput:false,numbersToExpressions:false,splitStrings:false,transformObjectKeys:false,unicodeEscapeSequence:false}).getObfuscatedCode();
  if(/<\/script/i.test(js))throw new Error('난독화 결과에 </script 가 들어 있음');
  console.log('obfuscated');
}
// 새 경기 엔진: 웹 워커에서 돌리도록 글자 그대로 넣음(출시 빌드면 같은 옵션으로 난독화)
let neSrc=R('engine3.js');
if(process.env.BFM_OBF==='1'){const O=require('javascript-obfuscator');neSrc=O.obfuscate(neSrc,{compact:true,simplify:true,target:'browser',seed:20261126,renameGlobals:false,identifierNamesGenerator:'mangled',stringArray:false,controlFlowFlattening:false,deadCodeInjection:false,selfDefending:false,debugProtection:false,disableConsoleOutput:false,numbersToExpressions:false,splitStrings:false,transformObjectKeys:false,unicodeEscapeSequence:false}).getObfuscatedCode();}
// 결제 도구(구글 플레이): 앱에서만 꺼내 실행하도록 글자 그대로 넣음(브라우저에선 실행 안 함). 공개 라이브러리라 난독화 안 함
const iapSrc=R('node_modules/capacitor-plugin-cdv-purchase/www/store.js');if(/<\/script/i.test(iapSrc))throw new Error('store.js에 </script 가 들어 있음');
if(/<\/script/i.test(neSrc))throw new Error('engine3에 </script 가 들어 있음');
const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>딱볼BFM</title><link rel="icon" href="data:,"><style>${R('style.css')}</style></head><body><script>${playFlag}</script><div id="wrap"><div id="app"></div><div id="modal"></div><div id="match"></div><div id="toast"></div></div><script type="text/plain" id="three-src">${R('vendor/three.min.js')}</script><script type="text/plain" id="ne-src">${neSrc}</script><script type="text/plain" id="iap-src">${iapSrc}</script><script>\n${js}\n</script></body></html>`;
fs.mkdirSync(path.join(d,'www'),{recursive:true});fs.writeFileSync(path.join(d,'www','index.html'),html);console.log('built',html.length);
