"use strict";
const http=require("node:http"), crypto=require("node:crypto"), fs=require("node:fs"), path=require("node:path");
const defaults=JSON.parse(fs.readFileSync(path.join(__dirname,"site-data.json"),"utf8"));
const token=process.env.GITHUB_TOKEN, adminId=process.env.ADMIN_ID, password=process.env.ADMIN_PASSWORD;
// Stable across Render sleep, restarts and GitHub-triggered deployments.
const sessionKey=crypto.createHmac("sha256",token||"unconfigured").update("yongjeon-admin-session-v2\0"+(adminId||"")+"\0"+(password||"")).digest();
const repoUrl="https://api.github.com/repos/jangsunhoon-stack/yongjeon-himart/contents/site-data.json";
const attempts=new Map();
const hmac=x=>crypto.createHmac("sha256",sessionKey).update(x).digest("hex");
const same=(a,b)=>crypto.timingSafeEqual(crypto.createHash("sha256").update(String(a)).digest(),crypto.createHash("sha256").update(String(b)).digest());
const secretConfigured=()=>Boolean(token&&adminId&&password);
function session(req){
  const raw=(req.headers.cookie||"").match(/(?:^|; )yj_admin=([^;]+)/)?.[1]||"";
  const [id,expiry,sig]=raw.split(".");
  if(!id||!expiry||!sig||!Number.isSafeInteger(+expiry)||+expiry<Date.now()||!same(hmac(id+"."+expiry),sig))return null;
  return id;
}
function send(res,status,data,headers={}){
  const isStr=typeof data==="string";
  res.writeHead(status,{"Content-Type":isStr?"text/html; charset=utf-8":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",...headers});
  res.end(isStr?data:JSON.stringify(data));
}
async function body(req){
 let data="";
 for await(const chunk of req){data+=chunk;if(data.length>1000000)throw Error("Input too large");}
 return JSON.parse(data);
}
async function github(method="GET",payload){
 const response=await fetch(repoUrl,{method,headers:{"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"Yongjeon-Admin"},body:payload?JSON.stringify(payload):undefined,signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error("GitHub 요청 실패: "+response.status);
 return response.json();
}
function normalize(input){
 if(!input||typeof input!=="object"||Array.isArray(input))throw Error("잘못된 데이터입니다.");
 const out={};
 for(const key of Object.keys(labels)){
  const optional=key in imageLabels||key in linkLabels;
  const x=input[key]===undefined&&optional?"":input[key];
  if(key in imageLabels){
    if(typeof x!=="string"||x.length>100000||(x&&!/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(x)))throw Error("이미지를 다시 선택해 주세요: "+imageLabels[key]);
    out[key]=x;continue;
  }
  if(key in linkLabels&&x){
    let parsed;try{parsed=new URL(x);}catch{throw Error("외부 링크 형식을 확인하세요: "+linkLabels[key]);}
    if(parsed.protocol!=="https:")throw Error("HTTPS 링크만 허용합니다: "+linkLabels[key]);
  }
  if(typeof x!=="string"||x.length>800)throw Error("항목이 누락되었거나 너무 깁니다: "+key);
  out[key]=x.trim();
 }
 if(!out.storePhone.match(/^\+?[\d\s()\-]{7,20}$/))throw Error("전화번호 형식을 확인해 주세요.");
 if(!out.storeAddress)throw Error("매장 주소를 입력하세요.");
 for(const k of ["kakaoUrl","mapUrl"]){
  if(k==="kakaoUrl"&&!out[k])continue;
  let parsed;try{parsed=new URL(out[k]);}catch{throw Error("링크 형식을 확인하세요: "+k);}
  if(parsed.protocol!=="https:")throw Error("HTTPS 링크만 허용합니다.");
 }
 if(Buffer.byteLength(JSON.stringify(out,null,2),"utf8")>900000)throw Error("이미지 용량 합계가 너무 큽니다. 일부 이미지를 줄여주세요.");
 return out;
}
const imageLabels={"imgSale": "메인 배경 이미지", "imgMove": "입주·혼수 이미지", "imgCalculator": "구독료 계산기 이미지", "imgZero": "구독 0원 이미지", "imgDisplay": "전시상품 특가 이미지", "imgPackage": "원룸 가전 패키지 이미지", "imgConsult": "맞춤 견적 상담 이미지", "imgStore": "매장 안내 이미지"};
const linkLabels={"link01": "상단 로고 (홈)", "link02": "상단 매장 전화", "link03": "메뉴 · 입주·혼수", "link04": "메뉴 · 구독료 비교", "link05": "메뉴 · 구독 0원", "link06": "메뉴 · 전시상품", "link07": "메뉴 · 원룸 패키지", "link08": "메뉴 · 맞춤 견적", "link09": "메뉴 · 매장 안내", "link10": "메인 · 맞춤 견적 상담", "link11": "메인 · 구매·구독 비교하기", "link12": "빠른 메뉴 · 입주·혼수", "link13": "빠른 메뉴 · 구독 비교", "link14": "빠른 메뉴 · 구독 0원", "link15": "빠른 메뉴 · 전시 특가", "link16": "빠른 메뉴 · 원룸 가전", "link17": "빠른 메뉴 · 오시는 길", "link18": "입주가전 상담", "link19": "혼수가전 상담", "link20": "교체 상담", "link21": "계산기 · 비교 내용으로 상담하기", "link22": "구독 · 혜택 확인하기", "link23": "구독 · 전기밥솥 상담", "link24": "구독 · 건타입 청소기 상담", "link25": "구독 · 복합환풍기 상담", "link26": "구독 · 비데 상담", "link27": "구독 · 전기면도기 상담", "link28": "구독 · 헤어드라이어 상담", "link29": "구독 · 커피머신 상담", "link30": "구독 · 모니터 상담", "link31": "구독 · 태블릿 상담", "link32": "전시 · TV 견적 문의", "link33": "전시 · 냉장고 견적 문의", "link34": "전시 · 생활가전 견적 문의", "link35": "원룸 · 3종 맞춤 견적", "link36": "원룸 · 7종 맞춤 견적", "link37": "맞춤 견적 · 메시지 복사하기", "link38": "맞춤 견적 · 카카오톡 상담", "link39": "맞춤 견적 · 매장 전화 상담", "link40": "매장 안내 · 대표 전화", "link41": "매장 안내 · 네이버 지도 열기", "link42": "매장 안내 · 카카오톡 상담", "link43": "하단 고정 · 전화 상담", "link44": "하단 고정 · 카카오톡", "link45": "하단 고정 · 맞춤 견적 상담"};
const labels={heroLabel:"메인 상단 문구",heroLine1:"메인 제목 첫 줄",heroLine2:"메인 강조 제목",heroDesc:"메인 설명",eventNotice:"행사 안내 (기간·조건 등)",moveTitle:"입주·혼수 제목",moveDesc:"입주·혼수 설명",zeroTitle:"구독 0원 제목",zeroDesc:"구독 0원 설명",zeroConditions:"구독 카드 적용 조건",displayTitle:"전시상품 제목",displayDesc:"전시상품 안내",display1Title:"전시상품 1 이름",display1Desc:"전시상품 1 설명",display1Price:"전시상품 1 가격·혜택",display2Title:"전시상품 2 이름",display2Desc:"전시상품 2 설명",display2Price:"전시상품 2 가격·혜택",display3Title:"전시상품 3 이름",display3Desc:"전시상품 3 설명",display3Price:"전시상품 3 가격·혜택",packageTitle:"원룸 패키지 제목",packageDesc:"원룸 패키지 안내",package1Title:"패키지 1 이름",package1Desc:"패키지 1 설명",package1Price:"패키지 1 가격·혜택",package2Title:"패키지 2 이름",package2Desc:"패키지 2 설명",package2Price:"패키지 2 가격·혜택",storePhone:"매장 전화번호",storeAddress:"매장 주소",kakaoUrl:"카카오톡 공식 채팅 URL",mapUrl:"네이버 지도 URL"};
Object.assign(labels,imageLabels,linkLabels);
const groups=[["메인 행사",["heroLabel","heroLine1","heroLine2","heroDesc","eventNotice"]],["입주·혼수",["moveTitle","moveDesc"]],["구독 혜택",["zeroTitle","zeroDesc","zeroConditions"]],["전시상품",["displayTitle","displayDesc","display1Title","display1Desc","display1Price","display2Title","display2Desc","display2Price","display3Title","display3Desc","display3Price"]],["원룸 패키지",["packageTitle","packageDesc","package1Title","package1Desc","package1Price","package2Title","package2Desc","package2Price"]],["매장 문의",["storePhone","storeAddress","kakaoUrl","mapUrl"]]];
groups.push(["섹션별 이미지",Object.keys(imageLabels)]);
groups.push(["상단·메인·빠른 메뉴 외부 링크",Object.keys(linkLabels).slice(0,17)]);
groups.push(["입주·구독·전시·패키지 버튼 외부 링크",Object.keys(linkLabels).slice(17,36)]);
groups.push(["상담·매장·하단 고정 버튼 외부 링크",Object.keys(linkLabels).slice(36)]);

const page=`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>용전점 랜딩페이지 관리자</title><style>
*{box-sizing:border-box}body{margin:0;background:#f4f5f7;color:#1d2735;font:16px/1.6 Arial,"Malgun Gothic",sans-serif}header{background:#fff;border-bottom:1px solid #ddd;padding:18px 22px;position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px}header strong{color:#c81532;font-size:20px}main{max-width:1020px;margin:auto;padding:24px 16px 100px}.panel{background:white;border:1px solid #dde0e5;border-radius:16px;padding:22px;margin:14px 0}h1,h2{letter-spacing:-.8px;line-height:1.3}h1{margin:0 0 10px;font-size:28px}h2{font-size:22px;margin:0 0 14px}.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}label{display:block;font-weight:700}input,textarea{display:block;width:100%;border:1px solid #c7cdd4;border-radius:9px;padding:12px;font:inherit;margin-top:5px;background:#fff}textarea{min-height:82px;resize:vertical}.btn{border:0;border-radius:9px;padding:12px 18px;min-height:46px;font:inherit;font-weight:700;background:#c81532;color:#fff;cursor:pointer}.btn:disabled{opacity:.5;cursor:wait}.secondary{background:#e6e9ed;color:#243042}#login{max-width:470px;margin:45px auto}.login-field{margin:15px 0}.sub{color:#687281}.image-preview{display:block;width:100%;max-height:260px;object-fit:contain;background:#f5f6f8;border-radius:10px;margin:8px 0}.image-preview[hidden]{display:none}.image-help{font-size:13px;color:#687281;display:block}.subsection-note{font-size:14px;color:#687281;margin:0 0 12px}#feedback{font-weight:700;min-height:28px}.actions{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0;align-items:center}a{color:#a00e27}.sticky{position:sticky;bottom:0;padding:14px;background:#fffffff2;border:1px solid #ddd;border-radius:12px;box-shadow:0 2px 18px #0001}button:focus,input:focus,textarea:focus,a:focus{outline:3px solid #2d80c8} @media(max-width:650px){.fields{grid-template-columns:1fr}header strong{font-size:16px}}</style><body><header><strong>롯데하이마트 용전점 · 관리자</strong><button id="logout" class="btn secondary" hidden>로그아웃</button></header><main><section id="login" class="panel"><h1>관리자 로그인</h1><p class="sub">관리자 계정으로 로그인하여 행사 정보와 매장 연락처를 변경합니다.</p><form id="loginForm"><label class="login-field">아이디<input name="id" autocomplete="username" required></label><label class="login-field">비밀번호<input name="password" type="password" autocomplete="current-password" required></label><button class="btn">로그인</button></form><p id="loginStatus" role="status"></p></section><div id="editor" hidden><h1>랜딩페이지 콘텐츠 관리</h1><p class="sub">실제 확인된 가격과 카드 조건만 입력하세요. 빈 가격은 고객 페이지에서 표시하지 않습니다. 변경 내용은 GitHub에 기록되며 고객 페이지에서 새로고침 후 최대 수 분 내 반영될 수 있습니다.</p><a href="https://yongjeon-himart.onrender.com/" target="_blank" rel="noopener">고객 페이지 확인</a><form id="editForm"><div id="fields"></div><div class="sticky"><div class="actions"><button class="btn" id="save" type="submit">변경 내용 저장·적용</button><button class="btn secondary" id="reload" type="button">다시 불러오기</button></div><p id="feedback" role="status"></p></div></form></div></main><script>
const el=id=>document.getElementById(id);
const labels=${JSON.stringify(labels)};
const groups=${JSON.stringify(groups)};
const imageLabels=${JSON.stringify(imageLabels)};
const linkLabels=${JSON.stringify(linkLabels)};
let csrf='', pendingDraft=null, uploadsPending=0;
function showPreview(key){const input=el(key),preview=el(key+'Preview');if(!input||!preview)return;preview.hidden=!input.value;if(input.value)preview.src=input.value;else preview.removeAttribute('src')}
async function compressImage(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)throw Error('JPG, PNG, WEBP 파일 (최대 15MB)을 선택하세요.');
 const url=URL.createObjectURL(file);
 try{
  const im=new Image();im.src=url;await im.decode();
  const canvas=document.createElement('canvas');const ctx=canvas.getContext('2d');
  for(const edge of [1400,1100,850,650,500,350]){
   const scale=Math.min(1,edge/Math.max(im.width,im.height));
   canvas.width=Math.max(1,Math.round(im.width*scale));canvas.height=Math.max(1,Math.round(im.height*scale));ctx.drawImage(im,0,0,canvas.width,canvas.height);
   for(const quality of [.86,.72,.58,.44,.32]){const result=canvas.toDataURL('image/webp',quality);if(result.length<=100000)return result;}
  }
  throw Error('이미지 용량을 줄이지 못했습니다. 더 작은 파일을 선택하세요.');
 }finally{URL.revokeObjectURL(url)}
}
for(const [title,keys] of groups){
 const section=document.createElement('section');section.className='panel';
 const heading=document.createElement('h2');heading.textContent=title;section.append(heading);
 if(keys[0] in imageLabels||keys[0] in linkLabels){const note=document.createElement('p');note.className='subsection-note';note.textContent=keys[0] in imageLabels?'이미지를 선택하면 자동 압축 및 미리보기가 적용됩니다. 삭제하면 기본 이미지 또는 원래 화면으로 돌아갑니다.':'HTTPS 외부 주소를 입력하면 해당 버튼을 눌렀을 때 새 탭으로 이동합니다. 비워 두면 현재 연결 및 기능을 유지합니다.';section.append(note)}
 const fields=document.createElement('div');fields.className='fields';
 for(const key of keys){
  const label=document.createElement('label');label.textContent=labels[key];
  if(key in imageLabels){
   const input=document.createElement('input');input.type='hidden';input.name=key;input.id=key;
   const file=document.createElement('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.setAttribute('aria-label',labels[key]+' 파일 선택');
   const preview=document.createElement('img');preview.id=key+'Preview';preview.className='image-preview';preview.alt=labels[key]+' 미리보기';preview.hidden=true;
   const remove=document.createElement('button');remove.type='button';remove.className='btn secondary';remove.textContent='이미지 삭제 / 기본으로';remove.onclick=()=>{input.value='';file.value='';showPreview(key)};
   const status=document.createElement('span');status.className='image-help';status.textContent='JPG · PNG · WEBP (최대 15MB, 자동 압축)';
   file.onchange=async()=>{if(!file.files[0])return;uploadsPending++;file.disabled=true;el('save').disabled=true;status.textContent='이미지 압축 중...';try{input.value=await compressImage(file.files[0]);showPreview(key);status.textContent='이미지 준비 완료 (저장·적용 필요)'}catch(err){status.textContent=err.message}finally{uploadsPending--;file.disabled=false;el('save').disabled=uploadsPending>0;file.value=''}};
   label.append(input,file,preview,remove,status);
  }else{
   const input=document.createElement(/Desc|Conditions|Notice/.test(key)?'textarea':'input');input.name=key;input.id=key;input.maxLength=800;
   if(key in linkLabels){input.type='url';input.placeholder='https://… (공란 = 기존 동작)';}
   label.append(input);
  }
  fields.append(label)
 }
 section.append(fields);el('fields').append(section)
}
async function request(url,method='GET',data){const r=await fetch(url,{method,headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:data?JSON.stringify(data):undefined,credentials:'same-origin'});const j=await r.json();if(!r.ok){const e=Error(j.error||'요청 실패');e.status=r.status;throw e}return j}
async function load(){try{const j=await request('/api/data');csrf=j.csrf;for(const [k,v] of Object.entries(j.data))if(el(k)){el(k).value=v;if(k in imageLabels)showPreview(k);}el('login').hidden=true;el('editor').hidden=false;el('logout').hidden=false;if(pendingDraft){for(const [k,v] of Object.entries(pendingDraft))if(el(k)){el(k).value=v;if(k in imageLabels)showPreview(k);}pendingDraft=null;el('feedback').textContent='입력하신 변경 내용을 복원했습니다. 저장 버튼을 다시 눌러 주세요.'}else el('feedback').textContent='최신 콘텐츠를 불러왔습니다.'}catch(e){el('editor').hidden=true;el('login').hidden=false;el('logout').hidden=true;el('loginStatus').textContent=e.message}}
el('loginForm').addEventListener('submit',async e=>{e.preventDefault();el('loginStatus').textContent='로그인 중...';try{const data=Object.fromEntries(new FormData(e.target));await request('/api/login','POST',data);e.target.reset();el('loginStatus').textContent='';await load()}catch(err){el('loginStatus').textContent=err.message}});
el('editForm').addEventListener('submit',async e=>{e.preventDefault();if(uploadsPending)return;if(!confirm('이 내용을 실제 고객용 랜딩페이지에 적용하시겠습니까?'))return;el('save').disabled=true;el('feedback').textContent='변경 내용 저장 중...';try{const data=Object.fromEntries(new FormData(e.target));await request('/api/data','PUT',data);el('feedback').textContent='저장 완료. 고객 페이지를 새로고침하여 확인해 주세요.'}catch(err){if(err.status===401||err.status===403){pendingDraft=Object.fromEntries(new FormData(e.target));el('editor').hidden=true;el('login').hidden=false;el('logout').hidden=true;el('loginStatus').textContent='로그인 유효기간이 만료되었습니다. 다시 로그인하면 작성하신 변경 내용이 복원됩니다.';el('loginForm').querySelector('input').focus()}else el('feedback').textContent=err.message}finally{el('save').disabled=false}});
el('reload').onclick=()=>{if(confirm('저장하지 않은 변경 내용은 사라집니다. 다시 불러오시겠습니까?'))load()};
el('logout').onclick=async()=>{await request('/api/logout','POST');location.reload()};
load();
</script></body></html>`;
const server=http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,"http://localhost"), method=req.method;
 if(url.pathname==="/"&&method==="GET")return send(res,200,page);
 if(url.pathname==="/health"&&method==="GET")return send(res,200,{ok:true,configured:secretConfigured()});
 if(!url.pathname.startsWith("/api/"))return send(res,404,{error:"Not found"});
 if(!secretConfigured())return send(res,503,{error:"관리자 서버 비밀 환경변수 설정이 필요합니다."});
 if(url.pathname==="/api/login"&&method==="POST"){
   const ip=(req.headers["x-forwarded-for"]||req.socket.remoteAddress||"unknown").split(",")[0].trim();
   const now=Date.now();let record=attempts.get(ip);
   for(const[k,v]of attempts)if(now-v.since>900000)attempts.delete(k);
   if(!record||now-record.since>900000)record={since:now,count:0};
   if(attempts.size>10000)return send(res,429,{error:"잠시 후 다시 시도하세요."});
   if(record.count>=5)return send(res,429,{error:"로그인 시도 제한: 15분 후 다시 시도하세요."});
   const {id,password:pw}=await body(req);
   if(!same(id,adminId)||!same(pw,password)){record.count++;attempts.set(ip,record);return send(res,401,{error:"아이디 또는 비밀번호가 잘못되었습니다."})}
   attempts.delete(ip);const sid=crypto.randomBytes(24).toString("hex");const expiry=Date.now()+8*3600000;const val=sid+"."+expiry;return send(res,200,{ok:true},{"Set-Cookie":"yj_admin="+val+"."+hmac(val)+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800"});
 }
 const sid=session(req);
 if(!sid)return send(res,401,{error:"로그인이 필요합니다."});
 if(url.pathname==="/api/data"&&method==="GET"){
  const r=await github();const data=normalize(JSON.parse(Buffer.from(r.content,"base64").toString("utf8")));return send(res,200,{data,csrf:hmac("csrf."+sid)});
 }
 if(!same(req.headers["x-csrf-token"]||"",hmac("csrf."+sid)))return send(res,403,{error:"보안 토큰이 유효하지 않습니다. 새로고침하세요."});
 if(url.pathname==="/api/logout"&&method==="POST")return send(res,200,{ok:true},{"Set-Cookie":"yj_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"});
 if(url.pathname==="/api/data"&&method==="PUT"){
  const data=normalize(await body(req));const prev=await github();
  await github("PUT",{message:"Update campaign via admin",content:Buffer.from(JSON.stringify(data,null,2)+"\n").toString("base64"),sha:prev.sha,branch:"main"});
  return send(res,200,{ok:true});
 }
 return send(res,404,{error:"Not found"});
 }catch(err){return send(res,400,{error:String(err.message||"오류가 발생했습니다.")})}
});
server.listen(Number(process.env.PORT)||3000,"0.0.0.0");
