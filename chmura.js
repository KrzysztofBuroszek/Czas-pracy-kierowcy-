const FB_CFG={apiKey:"AIzaSyDdgScOSlH3-cyreUvh7epdVCDI4A-qL_I",authDomain:"czas-pracy-c9222.firebaseapp.com",projectId:"czas-pracy-c9222",storageBucket:"czas-pracy-c9222.firebasestorage.app",messagingSenderId:"996073389667",appId:"1:996073389667:web:3521a7a3f3d5554b210256"};
const FB_VER='10.12.2';
const SYNC=KEY+'_sync',SYNC_EM=KEY+'_email';
const CL={ready:false,auth:null,db:null,user:null,busy:false,timer:null,msg:'',err:false,at:0};
function syncMeta(){try{return Object.assign({rev:0,dirty:false,snapDay:''},JSON.parse(localStorage.getItem(SYNC))||{})}catch(e){return{rev:0,dirty:false,snapDay:''}}}
function syncSet(p){try{localStorage.setItem(SYNC,JSON.stringify(Object.assign(syncMeta(),p)))}catch(e){}}
const saveLocal=save;
save=function(){saveLocal();syncSet({dirty:true});clSchedule()};
function clStatus(t,err){CL.msg=t;CL.err=!!err;clDraw()}
function clDraw(){
  const s=$('cloudSt');
  if(s){s.textContent='Chmura: '+(CL.msg||'…');s.style.color=CL.err?'var(--bad)':''}
  const k=$('clInfo');
  if(k){
    k.textContent=CL.user?('Zalogowano: '+CL.user.email+'. '+(CL.msg||'')):('Niezalogowano. '+(CL.msg||''));
    k.style.color=CL.err?'var(--bad)':'';
  }
  const li=$('clLogin'),lo=$('clLogged');
  if(li&&lo){li.style.display=CL.user?'none':'block';lo.style.display=CL.user?'block':'none'}
}
function clLoad(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('net'));document.head.appendChild(s)})}
async function clInit(){
  try{
    const b='https://www.gstatic.com/firebasejs/'+FB_VER+'/firebase-';
    await clLoad(b+'app-compat.js');
    await clLoad(b+'auth-compat.js');
    await clLoad(b+'firestore-compat.js');
    firebase.initializeApp(FB_CFG);
    CL.auth=firebase.auth();
    CL.db=firebase.firestore();
    try{CL.db.settings({experimentalAutoDetectLongPolling:true,merge:true})}catch(e){}
    CL.ready=true;
    CL.auth.onAuthStateChanged(u=>{
      CL.user=u||null;
      if(u){clStatus('łączenie…');syncNow()}else clStatus('niezalogowano. Zaloguj w Ustawieniach');
    });
  }catch(e){clStatus('brak sieci, dane są tylko w telefonie',true)}
}
function clSchedule(){
  if(!CL.ready||!CL.user)return;
  clearTimeout(CL.timer);
  CL.timer=setTimeout(syncNow,4000);
}
function dayKey(){const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function clDoc(){return CL.db.doc('users/'+CL.user.uid+'/sync/state')}
function dev(){const u=navigator.userAgent;return /iPad/.test(u)?'iPad':/iPhone/.test(u)?'iPhone':'inne'}
async function clPush(cloudN){
  const raw=JSON.stringify(data);
  if(raw.length>900000)throw new Error('size');
  if(cloudN>0&&data.entries.length<cloudN*0.5){
    clStatus('wysyłka wstrzymana: w telefonie dużo mniej dniówek niż w chmurze ('+data.entries.length+' z '+cloudN+'). Użyj „Wyślij dane z telefonu do chmury” w Ustawieniach, jeśli to zamierzone',true);
    return false;
  }
  const at=Date.now();
  await clDoc().set({raw:raw,n:data.entries.length,at:at,dev:dev(),ts:firebase.firestore.FieldValue.serverTimestamp()});
  syncSet({rev:at,dirty:false});
  const dk=dayKey();
  if(syncMeta().snapDay!==dk){
    await CL.db.doc('users/'+CL.user.uid+'/snap/'+dk).set({raw:raw,n:data.entries.length,at:at});
    syncSet({snapDay:dk});
    clPrune();
  }
  return true;
}
async function clPrune(){
  try{
    const q=await CL.db.collection('users/'+CL.user.uid+'/snap').get();
    const ids=q.docs.map(d=>d.id).sort().reverse();
    for(const id of ids.slice(14))await CL.db.doc('users/'+CL.user.uid+'/snap/'+id).delete();
  }catch(e){}
}
function clApply(raw,rev){
  snapBak('pre');
  localStorage.setItem(KEY,raw);
  data=load();
  openWeeks=null;
  syncSet({rev:rev,dirty:false});
  renderAll();
}
function mergeData(l,c){
  const m=JSON.parse(JSON.stringify(l));
  const k=e=>new Date(e.start).getTime()+'|'+new Date(e.end).getTime();
  const have=new Map(m.entries.map(e=>[k(e),e]));
  (c.entries||[]).forEach(e=>{
    const x=have.get(k(e));
    if(x){['crew','brk','bs','be','nt','sp','veh','trl','ep','unl'].forEach(f=>{if(x[f]===undefined&&e[f]!==undefined)x[f]=e[f]})}
    else{m.entries.push(e);have.set(k(e),e)}
  });
  (c.leaves||[]).forEach(v=>{if(!m.leaves.some(x=>x.from===v.from&&x.to===v.to))m.leaves.push(v)});
  (c.checks||[]).forEach(v=>{if(!m.checks.some(x=>x.at===v.at))m.checks.push(v)});
  const L=c.lists||{};
  ['veh','trl','plc','chk'].forEach(f=>{(L[f]||[]).forEach(v=>{if(!m.lists[f].includes(v))m.lists[f].push(v)})});
  Object.keys(c.comp||{}).forEach(f=>{if(!(f in m.comp))m.comp[f]=c.comp[f]});
  Object.keys(c.wk||{}).forEach(f=>{if(!(f in m.wk))m.wk[f]=c.wk[f]});
  if(!m.open&&c.open&&Date.now()-new Date(c.open)<=24*H){m.open=c.open;m.cur=c.cur||m.cur}
  if(m.open){
    const os=new Date(m.open).getTime();
    if(m.entries.some(e=>new Date(e.start).getTime()>=os-60000)){m.open=null;m.cur=null}
  }
  m.pay=mergePay(m.pay,c.pay);
  return m;
}
async function syncNow(force){
  if(!CL.ready||!CL.user||CL.busy)return;
  CL.busy=true;
  try{
    const snap=await clDoc().get();
    const meta=syncMeta();
    const tm=new Date().toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'});let said='zsynchronizowano '+tm;
    if(!snap.exists){
      if(data.entries.length||data.leaves.length){if(await clPush(0))clStatus(said)}else clStatus(said);
    }else{
      const c=snap.data();
      if(c.at===meta.rev){
        if(meta.dirty){if(await clPush(c.n||0))clStatus(said)}else clStatus(said);
      }else{
        const empty=!data.entries.length&&!data.leaves.length;
        if(empty||(!meta.dirty&&meta.rev>0)){
          clApply(c.raw,c.at);
          clStatus('pobrano dane z chmury, '+tm);
        }else{
          let cd;try{cd=JSON.parse(c.raw)}catch(e){throw new Error('bad')}
          snapBak('pre');
          data=mergeData(data,Object.assign({entries:[],leaves:[],checks:[],lists:{},comp:{},wk:{}},cd));
          saveLocal();
          syncSet({dirty:true});
          renderAll();
          if(await clPush(c.n||0))clStatus('połączono dane z telefonu i z chmury, '+tm);
        }
      }
    }
  }catch(e){
    clStatus(e&&e.message==='size'?'za dużo danych na jeden dokument':(e&&e.code==='permission-denied'?'brak uprawnień (sprawdź reguły i logowanie)':'brak sieci lub błąd, spróbuję później'),true);
  }
  CL.busy=false;
}
async function clForce(push){
  if(!CL.ready||!CL.user)return;
  try{
    const snap=await clDoc().get();
    if(push){
      data.entries.length;
      const raw=JSON.stringify(data),at=Date.now();
      await clDoc().set({raw:raw,n:data.entries.length,at:at,dev:dev(),ts:firebase.firestore.FieldValue.serverTimestamp()});
      syncSet({rev:at,dirty:false});
      clStatus('wysłano dane z telefonu do chmury');
    }else{
      if(!snap.exists){clStatus('w chmurze nie ma jeszcze danych',true);return}
      const c=snap.data();clApply(c.raw,c.at);clStatus('pobrano dane z chmury');
    }
  }catch(e){clStatus('nie udało się (brak sieci lub uprawnień)',true)}
}
async function clSnaps(){
  if(!CL.ready||!CL.user)return;
  const box=$('bkdList');box.textContent='';
  $('bkd').classList.add('show');
  box.appendChild(el('div','empty','Pobieram…'));
  try{
    const q=await CL.db.collection('users/'+CL.user.uid+'/snap').get();
    box.textContent='';
    const ds=q.docs.sort((a,b)=>b.id.localeCompare(a.id));
    if(!ds.length){box.appendChild(el('div','empty','Brak kopii dziennych w chmurze'));return}
    ds.forEach(d=>{
      const v=d.data(),r=el('button','dayrow');
      r.appendChild(el('div','k','Kopia z dnia'));
      r.appendChild(el('div','v',d.id+' · dniówek: '+(v.n||0)));
      r.onclick=()=>ask('Przywrócić kopię z '+d.id+'? Obecne dane zostaną zastąpione (zapiszę je wcześniej jako kopię w telefonie).',()=>{
        $('bkd').classList.remove('show');
        clApply(v.raw,syncMeta().rev);
        syncSet({dirty:true});
        syncNow();
      });
      box.appendChild(r);
    });
  }catch(e){box.textContent='';box.appendChild(el('div','empty','Nie udało się pobrać kopii'))}
}
$('clEmail').value=(()=>{try{return localStorage.getItem(SYNC_EM)||''}catch(e){return''}})();
$('clIn').onclick=async()=>{
  if(!CL.ready){clStatus('brak sieci',true);return}
  const em=$('clEmail').value.trim(),pw=$('clPass').value;
  if(!em||!pw){clStatus('wpisz e-mail i hasło',true);return}
  try{
    await CL.auth.signInWithEmailAndPassword(em,pw);
    try{localStorage.setItem(SYNC_EM,em)}catch(e){}
    $('clPass').value='';
  }catch(e){clStatus('logowanie nieudane ('+(e&&e.code?e.code.replace('auth/',''):'błąd')+')',true)}
};
$('clOut').onclick=()=>ask('Wylogować z chmury? Dane w telefonie zostaną.',()=>{if(CL.auth)CL.auth.signOut()});
$('clNow').onclick=()=>{clStatus('synchronizuję…');syncNow()};
$('clPush').onclick=()=>ask('Zastąpić dane w chmurze danymi z tego telefonu?',()=>clForce(true));
$('clPull').onclick=()=>ask('Zastąpić dane w telefonie danymi z chmury? Obecne zapiszę wcześniej jako kopię w telefonie.',()=>clForce(false));
$('clSnap').onclick=clSnaps;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow()});
clDraw();
clInit();
