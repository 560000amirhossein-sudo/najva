'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {WebSocketServer}=require('ws');

const PORT=+process.env.PORT||3000;
const DATA=process.env.DATA_DIR||path.join(__dirname,'data');
const UP=path.join(DATA,'uploads'),DB=path.join(DATA,'db.json'),PUB=path.join(__dirname,'public');
const SUPABASE_URL=(process.env.SUPABASE_URL||'https://htnhnvfksqjilatlnxvu.supabase.co').replace(/\/$/,'');
const SUPABASE_KEY=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||'';
const MAX_FILE=(+process.env.MAX_FILE_MB||20)*1048576;
const QUOTA=(+process.env.QUOTA_MB||300)*1048576;        // سهم هر کاربر
const MAX_CALL=+process.env.MAX_CALL||8;                 // تماس مستقیم بین دستگاه‌ها (mesh)
const ICE=process.env.ICE_SERVERS?JSON.parse(process.env.ICE_SERVERS):[{urls:'stun:stun.l.google.com:19302'}];
const EMOJI=['❤️','😂','👍','🔥','😢','👏'];

fs.mkdirSync(UP,{recursive:true});
let db={users:{},chats:{},files:{}};
if(fs.existsSync(DB))db=JSON.parse(fs.readFileSync(DB,'utf8')); // فایل خراب: بالا نمی‌آید تا داده‌ها پاک نشود
let dirty=false;
const flush=()=>{if(!dirty)return;dirty=false;fs.writeFileSync(DB+'.tmp',JSON.stringify(db),{mode:0o600});fs.renameSync(DB+'.tmp',DB)};
const touch=()=>{dirty=true};
setInterval(flush,800);
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>{flush();process.exit(0)});

const own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
const rid=n=>crypto.randomBytes(n).toString('hex');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const clean=(s,n)=>String(s??'').replace(/[<>&"'`\\\u0000-\u001f]/g,'').trim().slice(0,n);
const hashPw=(p,salt)=>new Promise((ok,no)=>crypto.scrypt(p,salt,64,(e,k)=>e?no(e):ok(k)));

/* ---------- اتصال‌ها و دید هر کاربر ---------- */
const socks=new Map(); // uid -> Set<ws>
const send=(ws,o)=>{if(ws.readyState===1)ws.send(JSON.stringify(o))};
const toUser=(uid,o)=>socks.get(uid)?.forEach(ws=>send(ws,o));
const online=uid=>!!socks.get(uid)?.size;

function msgView(c,m,uid){
  const v={id:m.id,t:m.t,from:m.from,fn:db.users[m.from]?.name,in:m.from===uid?0:1};
  for(const k of ['kind','src','name','size','sec','d','r','exp','ed','fwd'])if(m[k]!==undefined)v[k]=m[k];
  if(c.pin===m.id)v.pin=1;
  if(m.p){const n=m.p.o.map((_,i)=>Object.values(m.p.votes).filter(x=>x===i).length);v.p={o:m.p.o,v:m.p.votes[uid]??null,n}}
  const cnt={};for(const e of Object.values(m.re||{}))cnt[e]=(cnt[e]||0)+1;
  v.re=Object.entries(cnt).map(([e,n])=>n>1?e+' '+n.toLocaleString('fa-IR'):e).join(' ');
  if(m.from===uid&&c.type!=='s')v.seen=c.members.some(u=>u!==uid&&(c.read[u]||0)>=m.id);
  return v;
}
function chatView(c,uid){
  const other=c.type==='p'?c.members.find(u=>u!==uid):null;
  const v={id:c.id,type:c.type,name:other?db.users[other].name:c.name,owner:c.owner===uid,count:c.members.length,
    photo:(other?db.users[other].photo:c.photo)||'',
    msgs:c.msgs.filter(m=>!m.hidden?.includes(uid)).slice(-300).map(m=>msgView(c,m,uid)),
    unreadFrom:c.read[uid]||0};
  if(other){v.peer=other;v.user=db.users[other].u;v.online=online(other);v.seen=db.users[other].seen}
  if((c.type==='g'||c.type==='c')&&(c.owner===uid))v.code=c.code;
  v.live=liveInfo(c.id);
  return v;
}
const visible=uid=>Object.values(db.chats).filter(c=>c.members.includes(uid));
const contacts=uid=>new Set(visible(uid).flatMap(c=>c.type==='p'?c.members:[]).filter(u=>u!==uid));
const each=(c,fn)=>c.members.forEach(fn);
const pushChat=c=>each(c,u=>toUser(u,{e:'chat',chat:chatView(c,u)}));
const pushMsg=(c,m,e='upd')=>each(c,u=>{if(!m.hidden?.includes(u))toUser(u,{e,c:c.id,m:msgView(c,m,u)})});

function newChat(type,members,name='',owner=null,id=type+rid(8)){
  const c={id,type,name,owner,members,msgs:[],read:{},code:type==='g'||type==='c'?rid(9):undefined};
  db.chats[id]=c;touch();return c;
}
function addMsg(c,m){
  c.msgs.push(m);if(c.msgs.length>2000)c.msgs.splice(0,c.msgs.length-2000);
  touch();pushMsg(c,m,'msg');
}

/* ---------- تماس و گفتگوی صوتی ---------- */
const calls=new Map(); // chatId -> {id,chat,video,peers:Map<ws,{pid,uid,speak,hand,mic,cam}>,ringing,started,answered,timer}
const peerList=k=>[...k.peers.values()].map(p=>({...p,name:db.users[p.uid].name}));
function liveInfo(cid){const k=calls.get(cid);return k?{id:k.id,n:k.peers.size,video:k.video}:null}
const toCall=(k,o,except)=>k.peers.forEach((_,ws)=>{if(ws!==except)send(ws,o)});
function announce(c){each(c,u=>toUser(u,{e:'live',c:c.id,live:liveInfo(c.id)}))}
function roster(k){toCall(k,{e:'roster',c:k.chat,peers:peerList(k)})}
function endCall(k,reason){
  clearTimeout(k.timer);calls.delete(k.chat);
  const c=db.chats[k.chat];
  toCall(k,{e:'ended',c:k.chat,reason});
  if(c.type==='p')each(c,u=>toUser(u,{e:'unring',c:c.id}));
  k.peers.forEach((_,ws)=>ws.call=null);
  announce(c);
  if(c.type==='p'){
    const icon=k.video?'📹 تماس تصویری':'📞 تماس صوتی';let t;
    if(k.answered){const s=Math.round((Date.now()-k.answered)/1000);t=`${icon} (${Math.floor(s/60).toLocaleString('fa-IR')}:${(s%60).toLocaleString('fa-IR',{minimumIntegerDigits:2})})`}
    else t=icon+' بی‌پاسخ';
    addMsg(c,{id:Date.now()+Math.random(),from:k.caller,t});
  }
}
function leaveCall(ws){
  const k=ws.call&&calls.get(ws.call);ws.call=null;if(!k)return;
  const me=k.peers.get(ws);if(!me)return;k.peers.delete(ws);
  const c=db.chats[k.chat];
  if(c.type==='p'||k.peers.size===0)return endCall(k,'hang');
  toCall(k,{e:'peerLeft',c:k.chat,pid:me.pid});roster(k);announce(c);
}
const busy=uid=>[...(socks.get(uid)||[])].some(w=>w.call);
function joinCall(ws,c,video){
  if(ws.call)leaveCall(ws);
  let k=calls.get(c.id);
  if(!k){
    if(c.type==='p'){
      const other=c.members.find(u=>u!==ws.uid);
      if(busy(other))return send(ws,{e:'err',t:'طرف مقابل مشغول تماس دیگری است'});
    }
    if(c.type==='c'&&c.owner!==ws.uid)return send(ws,{e:'err',t:'فقط مالک کانال می‌تواند گفتگوی صوتی را شروع کند'});
    k={id:rid(6),chat:c.id,video:!!video,peers:new Map(),caller:ws.uid,answered:0};calls.set(c.id,k);
    if(c.type==='p')k.timer=setTimeout(()=>{if(!k.answered)endCall(k,'noanswer')},45000);
  }
  if([...k.peers.values()].some(p=>p.uid===ws.uid))return send(ws,{e:'err',t:'از دستگاه دیگری در این تماس هستی'});
  if(k.peers.size>=MAX_CALL)return send(ws,{e:'err',t:'ظرفیت گفتگو پر است'});
  const me={pid:rid(6),uid:ws.uid,speak:c.type!=='c'||c.owner===ws.uid,hand:false,mic:c.type!=='c'||c.owner===ws.uid,cam:false};
  const others=peerList(k);
  k.peers.set(ws,me);ws.call=c.id;
  if(c.type==='p'&&ws.uid!==k.caller){k.answered=Date.now();clearTimeout(k.timer);each(c,u=>toUser(u,{e:'unring',c:c.id}))}
  send(ws,{e:'joined',c:c.id,me:me.pid,peers:others,video:k.video,speak:me.speak,ice:ICE});
  roster(k);announce(c);
  if(c.type==='p'&&ws.uid===k.caller){const other=c.members.find(u=>u!==ws.uid);toUser(other,{e:'ring',c:c.id,video:k.video,name:db.users[ws.uid].name})}
}

/* ---------- پیام‌های کاربر ---------- */
const UPLOAD_RE=/^\/u\/([a-f0-9]{32}\.[a-z0-9]{1,8})$/;
function canPost(c,uid){return c.type!=='c'||c.owner===uid}
const ops={
  msg(ws,q,c){
    const x=q.m||{};if(!canPost(c,ws.uid))return false;
    let id=+x.id;if(!Number.isFinite(id)||Math.abs(id-Date.now())>6048e5)id=Date.now()+Math.random();
    if(c.msgs.some(m=>m.id===id))return; // ارسال تکراری بعد از قطعی
    const m={id,from:ws.uid,t:String(x.t||'').slice(0,4000)};
    if(x.src){const f=UPLOAD_RE.exec(String(x.src));if(!f||!own(db.files,f[1]))return false;
      m.src=x.src;m.kind=['photo','video','voice','file'].includes(x.kind)?x.kind:'file';
      m.name=clean(x.name,120)||'file';m.size=db.files[f[1]].size;if(m.kind==='voice')m.sec=Math.min(3600,Math.max(1,+x.sec|0))}
    if(x.d)m.d=Math.min(6,Math.max(1,+x.d|0));
    if(x.r&&c.msgs.some(z=>z.id===+x.r))m.r=+x.r;
    if(Number.isFinite(+x.exp)&&+x.exp>Date.now())m.exp=Math.min(+x.exp,Date.now()+864e5);
    if(x.p&&Array.isArray(x.p.o))m.p={o:x.p.o.slice(0,10).map(s=>String(s).slice(0,100)),votes:{}};
    if(!m.t&&!m.src&&!m.d&&!m.p)return false;
    c.read[ws.uid]=Math.max(c.read[ws.uid]||0,id);
    addMsg(c,m);
  },
  edit(ws,q,c,m){if(m.from!==ws.uid||m.p)return false;const t=String(q.t||'').slice(0,4000);if(!t)return false;m.t=t;m.ed=1;pushMsg(c,m)},
  del(ws,q,c,m){
    if(m.from===ws.uid){c.msgs.splice(c.msgs.indexOf(m),1);if(c.pin===m.id)delete c.pin;each(c,u=>toUser(u,{e:'gone',c:c.id,id:m.id}))}
    else{(m.hidden||=[]).push(ws.uid);toUser(ws.uid,{e:'gone',c:c.id,id:m.id})} // فقط برای خودم
  },
  react(ws,q,c,m){m.re||={};if(!EMOJI.includes(q.emoji)||m.re[ws.uid]===q.emoji)delete m.re[ws.uid];else m.re[ws.uid]=q.emoji;pushMsg(c,m)},
  vote(ws,q,c,m){if(!m.p||!(q.v>=0&&q.v<m.p.o.length))return false;m.p.votes[ws.uid]=q.v|0;pushMsg(c,m)},
  pin(ws,q,c,m){if(!canPost(c,ws.uid))return false;const old=c.msgs.find(x=>x.id===c.pin);
    if(q.on){c.pin=m.id;if(old&&old!==m)pushMsg(c,old)}else if(c.pin===m.id)delete c.pin;pushMsg(c,m)},
};

function handle(ws,q){
  const uid=ws.uid,a=q.a;
  const c=own(db.chats,q.c),mem=c&&c.members.includes(uid)?c:null;
  if(own(ops,a)){
    if(!mem)return;
    let m;if(a!=='msg'){m=mem.msgs.find(x=>x.id===+q.id);if(!m)return}
    if(ops[a](ws,q,mem,m)===false)send(ws,{e:'chat',chat:chatView(mem,uid)}); // اجازه نداشت: برگرداندن وضعیت درست
    else touch();
    return;
  }
  switch(a){
    case'read':{if(!mem)return;const id=+q.id;if(id>(mem.read[uid]||0)){mem.read[uid]=id;touch();each(mem,u=>{if(u!==uid)toUser(u,{e:'read',c:mem.id,id})})}break}
    case'typing':if(mem&&canPost(mem,uid))each(mem,u=>{if(u!==uid)toUser(u,{e:'typing',c:mem.id,name:db.users[uid].name})});break;
    case'newRoom':{const name=clean(q.name,30);if(!name||!['g','c'].includes(q.type)||visible(uid).length>200)return send(ws,{e:'made',tmp:q.tmp});
      const r=newChat(q.type,[uid],name,uid);send(ws,{e:'made',tmp:q.tmp,id:r.id,chat:chatView(r,uid)});toUser(uid,{e:'chat',chat:chatView(r,uid)});break}
    case'dm':{const u=String(q.u||'').trim().replace(/^@/,'').toLowerCase();const t=Object.values(db.users).find(x=>x.u===u);
      if(!t||t.id===uid)return send(ws,{e:'err',t:'کاربری با این نام پیدا نشد'});
      const id='p'+[uid,t.id].sort().join('_');const r=own(db.chats,id)||newChat('p',[uid,t.id],'',null,id);
      pushChat(r);send(ws,{e:'open',c:id});break}
    case'join':{const r=Object.values(db.chats).find(x=>x.code&&x.code===q.code);
      if(!r)return send(ws,{e:'err',t:'لینک دعوت معتبر نیست'});
      if(!r.members.includes(uid)){r.members.push(uid);touch();pushChat(r)}else send(ws,{e:'chat',chat:chatView(r,uid)});
      send(ws,{e:'open',c:r.id});break}
    case'invite':{if(!mem||mem.owner!==uid)return send(ws,{e:'err',t:'فقط مالک می‌تواند عضو اضافه کند'});
      const u=String(q.u||'').trim().replace(/^@/,'').toLowerCase();const t=Object.values(db.users).find(x=>x.u===u);
      if(!t)return send(ws,{e:'err',t:'کاربری با این نام پیدا نشد'});
      // فقط کسی که خودش با من گفتگو کرده را می‌شود مستقیم اضافه کرد؛ بقیه با لینک دعوت
      const dm=own(db.chats,'p'+[uid,t.id].sort().join('_'));
      if(!dm||!dm.msgs.some(m=>m.from===t.id))return send(ws,{e:'err',t:'اول باید او در گفتگوی خصوصی به تو پیام داده باشد؛ یا لینک دعوت را بفرست'});
      if(!mem.members.includes(t.id)){mem.members.push(t.id);touch();pushChat(mem)}send(ws,{e:'err',t:'اضافه شد'});break}
    case'clear':{if(!mem)return;for(const m of mem.msgs)if(!m.hidden?.includes(uid))(m.hidden||=[]).push(uid);touch();break}
    case'photo':{const d=String(q.data||'');if(d&&!(d.length<60000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(d)))return;
      if(q.c){if(mem&&mem.owner===uid&&(mem.type==='g'||mem.type==='c')){mem.photo=d;touch();pushChat(mem)}}
      else{db.users[uid].photo=d;touch();visible(uid).forEach(pushChat)}break}
    case'leave':{if(!mem||mem.type==='s')return;
      if(ws.call===mem.id)leaveCall(ws);
      if(mem.owner===uid||mem.type==='p'){const k=calls.get(mem.id);if(k)endCall(k,'hang');delete db.chats[mem.id];each(mem,u=>toUser(u,{e:'drop',c:mem.id}))}
      else{mem.members=mem.members.filter(u=>u!==uid);const k=calls.get(mem.id);k?.peers.forEach((p,w)=>{if(p.uid===uid){send(w,{e:'ended',c:mem.id});leaveCall(w)}});toUser(uid,{e:'drop',c:mem.id});pushChat(mem)}
      touch();break}
    case'rename':{const name=clean(q.name,30);if(mem&&mem.owner===uid&&name){mem.name=name;touch();pushChat(mem)}break}
    case'profile':{const name=clean(q.name,30);if(!name)return;db.users[uid].name=name;touch();visible(uid).forEach(pushChat);break}
    case'logout':{ws.close();break}
    case'call':if(mem&&mem.type!=='s')joinCall(ws,mem,q.video);break;
    case'decline':{const k=mem&&mem.type==='p'&&calls.get(mem.id);if(k&&!k.answered&&k.caller!==uid)endCall(k,'declined');break}
    case'hang':leaveCall(ws);break;
    case'sig':case'state':case'hand':case'grant':{
      const k=ws.call&&calls.get(ws.call),me=k?.peers.get(ws);if(!me)return;
      if(a==='sig'){for(const [w,p] of k.peers)if(p.pid===q.to)send(w,{e:'sig',c:k.chat,from:me.pid,data:q.data});return}
      if(a==='state'){me.mic=!!q.mic&&me.speak;me.cam=!!q.cam&&me.speak}
      if(a==='hand')me.hand=!!q.on&&!me.speak;
      if(a==='grant'){if(db.chats[k.chat].owner!==uid)return;for(const [w,p] of k.peers)if(p.pid===q.to&&p.uid!==uid){p.speak=!!q.on;p.hand=false;if(!q.on){p.mic=p.cam=false}send(w,{e:'speak',on:p.speak})}}
      roster(k);break}
  }
}

/* ---------- ورود و ثبت‌نام ---------- */
const hits=new Map();
function limited(key,max,ms){const n=Date.now();let h=hits.get(key);if(!h||n>h.until)hits.set(key,h={n:0,until:n+ms});return ++h.n>max}
setInterval(()=>{const n=Date.now();for(const [k,h] of hits)if(n>h.until)hits.delete(k)},60000);

async function sbRequest(endpoint, body) {
  if(!SUPABASE_URL || !SUPABASE_KEY) throw new Error('تنظیمات اتصال نجوا به Supabase کامل نیست');
  const response=await fetch(SUPABASE_URL+endpoint,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.msg||data.message||data.error_description||data.error||'درخواست احراز هویت ناموفق بود');
  return data;
}
async function sbUser(accessToken) {
  if(!SUPABASE_URL || !SUPABASE_KEY || !accessToken) return null;
  const r=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+accessToken}});
  if(!r.ok)return null;
  return r.json();
}
async function activateSession(ws, session) {
  const access=session.access_token, su=session.user || await sbUser(access);
  if(!su || !su.id) return send(ws,{e:'authfail',t:'نشست کاربری معتبر نیست.'});
  const meta=su.user_metadata||{}, u=String(meta.username||'').toLowerCase();
  if(!/^[a-z0-9_]{3,20}$/.test(u)) return send(ws,{e:'authfail',t:'نام کاربری حساب معتبر نیست. دوباره ثبت‌نام کن.'});
  let user=Object.values(db.users).find(x=>x.id==='u'+su.id);
  const clash=Object.values(db.users).find(x=>x.u===u&&x.id!=='u'+su.id);
  if(clash)return send(ws,{e:'authfail',t:'این نام کاربری قبلاً انتخاب شده است.'});
  if(!user){user={id:'u'+su.id,u,name:clean(meta.display_name,30)||u,email:meta.contact_email||'',photo:'',tokens:[],seen:Date.now()};db.users[user.id]=user;newChat('s',[user.id],'پیام‌های ذخیره‌شده',user.id)}
  else{user.u=u;user.name=clean(meta.display_name,30)||user.name||u;user.email=meta.contact_email||''}
  touch();if(ws.uid||ws.readyState!==1)return;
  ws.uid=user.id;ws.accessToken=access;
  if(!socks.has(user.id))socks.set(user.id,new Set());socks.get(user.id).add(ws);
  send(ws,{e:'ready',me:{id:user.id,u:user.u,name:user.name,photo:user.photo||'',email:user.email||''},token:access,refresh_token:session.refresh_token||'',chats:visible(user.id).map(c=>chatView(c,user.id))});
  contacts(user.id).forEach(u=>toUser(u,{e:'presence',uid:user.id,online:true}));
  for(const c of visible(user.id)){const k=calls.get(c.id);if(c.type==='p'&&k&&!k.answered&&k.caller!==user.id)send(ws,{e:'ring',c:c.id,video:k.video,name:db.users[k.caller].name})}
}
async function auth(ws,q){
  if(limited('auth:'+ws.ip,25,6e5))return send(ws,{e:'authfail',t:'تلاش زیاد بود؛ کمی بعد دوباره امتحان کن.'});
  try{
    if(q.a==='register'){
      const u=String(q.u||'').trim().toLowerCase(),p=String(q.p||''),name=clean(q.name,30)||u;
      const contactEmail=String(q.email||'').trim().toLowerCase();
      if(!/^[a-z0-9_]{3,20}$/.test(u))return send(ws,{e:'authfail',t:'نام کاربری باید ۳ تا ۲۰ حرف انگلیسی، عدد یا _ باشد.'});
      if(contactEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))return send(ws,{e:'authfail',t:'ایمیل اختیاری واردشده معتبر نیست.'});
      if(p.length<8||p.length>100)return send(ws,{e:'authfail',t:'رمز باید حداقل ۸ نویسه داشته باشد.'});
      if(Object.values(db.users).some(x=>x.u===u))return send(ws,{e:'authfail',t:'این نام کاربری قبلاً گرفته شده است.'});
      const email=u+'@accounts.najva.invalid';
      let data;
      try {
        data=await sbRequest('/auth/v1/signup',{email,password:p,data:{username:u,display_name:name,contact_email:contactEmail}});
      } catch(signupError) {
        const reason=String(signupError.message||'');
        if(!/already registered|user already registered|email_exists|user_already_exists/i.test(reason)) throw signupError;
        // حسابی با همین نام کاربری از تلاش قبلی وجود دارد؛ به‌جای خطای ایمیل تکراری، ورود را امتحان کن.
        try {
          data=await sbRequest('/auth/v1/token?grant_type=password',{email,password:p});
        } catch(loginError) {
          if(/invalid login credentials/i.test(String(loginError.message||''))) {
            throw new Error('این نام کاربری قبلاً ثبت شده است. با رمز قبلی وارد شو یا نام کاربری دیگری انتخاب کن.');
          }
          throw loginError;
        }
      }
      // Supabase Auth REST returns tokens at the top level, not inside data.session.
      // Normalize both the signup and password-token responses before activating the session.
      const session=data.session || (data.access_token ? data : null);
      if(session)return activateSession(ws,session);
      return send(ws,{e:'authfail',t:'حساب ساخته شد، اما Supabase توکن ورود برنگرداند. از بخش ورود دوباره امتحان کن.'});
    }
    if(q.a==='login'){
      const identifier=String(q.u||q.email||'').trim().toLowerCase(),p=String(q.p||'');
      if(!identifier||!p)return send(ws,{e:'authfail',t:'نام کاربری و رمز عبور را وارد کن.'});
      const email=identifier.includes('@')?identifier:identifier+'@accounts.najva.invalid';
      return activateSession(ws,await sbRequest('/auth/v1/token?grant_type=password',{email,password:p}));
    }
    if(q.a==='auth'){
      if(q.refresh_token)return activateSession(ws,await sbRequest('/auth/v1/token?grant_type=refresh_token',{refresh_token:String(q.refresh_token)}));
      const su=await sbUser(String(q.token||''));if(!su)return send(ws,{e:'authfail',t:'نشستت منقضی شده؛ دوباره وارد شو.'});
      return activateSession(ws,{access_token:q.token,user:su,refresh_token:''});
    }
    if(q.a==='logout'){ws.close();return}
  }catch(e){
    const m=String(e.message||'');
    if(/email_not_confirmed|Email not confirmed/i.test(m))return send(ws,{e:'authfail',t:'تأیید ایمیل در تنظیمات Supabase باید خاموش باشد.'});
    if(/invalid login credentials/i.test(m))return send(ws,{e:'authfail',t:'ایمیل یا رمز عبور اشتباه است.'});
    if(/already registered|user already registered/i.test(m))return send(ws,{e:'authfail',t:'این ایمیل قبلاً ثبت شده است.'});
    if(/rate limit|too many requests|over_email_send_rate_limit/i.test(m))return send(ws,{e:'authfail',t:'محدودیت ارسال ایمیل فعال شده؛ کمی بعد دوباره امتحان کن.'});
    send(ws,{e:'authfail',t:m.slice(0,220)});
  }
}

/* ---------- HTTP ---------- */
const TYPES={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',mp4:'video/mp4',webm:'video/webm',ogg:'audio/ogg',mp3:'audio/mpeg',m4a:'audio/mp4',pdf:'application/pdf'};
const STATIC={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/net.js':['net.js','text/javascript']};
const server=http.createServer(async (req,res)=>{
  const url=new URL(req.url,'http://x');
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  if(req.method==='GET'&&STATIC[url.pathname]){const [f,t]=STATIC[url.pathname];
    res.writeHead(200,{'Content-Type':t+'; charset=utf-8','Cache-Control':'no-cache','X-Frame-Options':'DENY'});return fs.createReadStream(path.join(PUB,f)).pipe(res)}
  const f=UPLOAD_RE.exec(url.pathname);
  if(req.method==='GET'&&f&&own(db.files,f[1])){
    const file=path.join(UP,f[1]),ext=f[1].split('.')[1],type=TYPES[ext];
    const size=db.files[f[1]].size,h={'Content-Type':type||'application/octet-stream','Cache-Control':'private, max-age=31536000',
      'Content-Security-Policy':"sandbox; default-src 'none'",'Accept-Ranges':'bytes'};
    if(!type)h['Content-Disposition']='attachment';
    const r=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||''); // برای پخش ویدیو در آیفون
    if(r&&(r[1]||r[2])){const s=r[1]?+r[1]:Math.max(0,size-+r[2]),e=r[1]&&r[2]?Math.min(+r[2],size-1):size-1;
      if(s>e||s>=size){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end()}
      res.writeHead(206,{...h,'Content-Range':`bytes ${s}-${e}/${size}`,'Content-Length':e-s+1});return fs.createReadStream(file,{start:s,end:e}).pipe(res)}
    res.writeHead(200,{...h,'Content-Length':size});return fs.createReadStream(file).pipe(res);
  }
  if(req.method==='POST'&&url.pathname==='/upload'){
    const fail=(code)=>{res.writeHead(code,{Connection:'close'});res.end()};
    const access=String(req.headers.authorization||'').replace(/^Bearer /,'');
    let authUser;try{authUser=await sbUser(access)}catch{return fail(401)}
    const user=authUser&&Object.values(db.users).find(x=>x.id==='u'+authUser.id);
    if(!user)return fail(401);
    const used=Object.values(db.files).reduce((n,x)=>n+(x.uid===user.id?x.size:0),0);
    if(+req.headers['content-length']>MAX_FILE||used>=QUOTA||limited('up:'+user.id,60,6e4))return fail(413);
    const ext=(url.searchParams.get('ext')||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)||'bin';
    const name=rid(16)+'.'+ext,file=path.join(UP,name),out=fs.createWriteStream(file);let size=0,dead=false;
    const abort=code=>{if(dead)return;dead=true;out.destroy();fs.rm(file,{force:true},()=>{});if(!res.headersSent)fail(code)};
    req.on('data',d=>{if(dead)return;size+=d.length;if(size>MAX_FILE||used+size>QUOTA)return abort(413);out.write(d)});
    req.on('aborted',()=>abort(400));out.on('error',()=>abort(500));
    req.on('end',()=>{if(dead)return;out.end(()=>{db.files[name]={uid:user.id,size};touch();res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({src:'/u/'+name}))})});
    return;
  }
  res.writeHead(404);res.end('not found');
});

const wss=new WebSocketServer({server,path:'/ws',maxPayload:128*1024,
  verifyClient:({origin,req})=>{if(!origin)return true;try{return new URL(origin).host===(req.headers['x-forwarded-host']||req.headers.host)}catch{return false}}});
wss.on('connection',(ws,req)=>{
  ws.ip=(process.env.TRUST_PROXY&&req.headers['x-forwarded-for']?.split(',').pop().trim())||req.socket.remoteAddress;
  ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});
  let count=0,win=Date.now();
  ws.on('message',async raw=>{
    if(Date.now()-win>10000){win=Date.now();count=0}
    if(++count>600)return ws.close();
    try{const q=JSON.parse(raw);if(!q||typeof q!=='object')return;
      if(!ws.uid){if(['auth','login','register','verify'].includes(q.a))await auth(ws,q)}else handle(ws,q)}
    catch(e){console.error('bad message:',e.message)}
  });
  ws.on('close',()=>{
    if(!ws.uid)return;leaveCall(ws);const s=socks.get(ws.uid);s.delete(ws);
    if(!s.size){socks.delete(ws.uid);const u=db.users[ws.uid];u.seen=Date.now();touch();contacts(ws.uid).forEach(x=>toUser(x,{e:'presence',uid:ws.uid,online:false,seen:u.seen}))}
  });
});
setInterval(()=>wss.clients.forEach(ws=>{if(!ws.alive)return ws.terminate();ws.alive=false;ws.ping()}),25000);
// پیام‌های خودنابودشونده
setInterval(()=>{const n=Date.now();for(const c of Object.values(db.chats))for(const m of c.msgs.filter(m=>m.exp&&m.exp<=n)){c.msgs.splice(c.msgs.indexOf(m),1);touch();each(c,u=>toUser(u,{e:'gone',c:c.id,id:m.id}))}},1000);

server.listen(PORT,()=>console.log('نجوا: http://localhost:'+PORT));
