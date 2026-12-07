function fillSel(sel,key,value,withNew){
  sel.textContent='';
  const o0=document.createElement('option');o0.value='';o0.textContent='(brak)';sel.appendChild(o0);
  const items=sortedList(key);
  if(value&&!items.some(x=>x===value))items.unshift(value);
  items.forEach(x=>{const o=document.createElement('option');o.value=x;o.textContent=x;sel.appendChild(o)});
  if(withNew!==false){const on=document.createElement('option');on.value='__new';on.textContent='+ Dodaj nowe…';sel.appendChild(on)}
  sel.value=value||'';
  sel.onchange=()=>{
    if(sel.value==='__new'){
      const t=prompt('Nowa pozycja ('+LN[key].toLowerCase()+'):');
      const a=t?addToList(key,t):'';
      fillSel(sel,key,a||value,withNew);
    }
  };
}

function kv(k,v){const r=el('div','kv');r.appendChild(el('div','k',k));r.appendChild(el('div','v',v));return r}

function renderHome(){
  const A=analyze(),now=Date.now(),w=!!data.open;
  $('stText').textContent=w?'Praca':'Poza pracą';
  let sub='Brak zapisanych okresów';
  if(w){sub='Od '+fmtDT(data.open)+' (trwa '+dur(now-new Date(data.open))+')';if(now-new Date(data.open)>24*H)sub+=' · za długo, popraw start w Historii'}
  else if(A.lastEnd!==null)sub='Odpoczynek trwa '+dur(now-A.lastEnd)+' (od '+fm(A.lastEnd)+')';
  $('stSub').textContent=sub;
  $('btnStart').disabled=w;
  $('btnStop').disabled=!w;

  renderDay();
  renderImp(A,$('impBox'));renderRest(A,$('infoBox'));renderBadge(A);renderOver(A);renderSum(A);
}

let openWeeks=null;
function renderHist(){
  const box=$('histList');
  box.textContent='';
  const A=analyze();
  const ov=overlapSet();
  const gm={},fmap={};
  A.gaps.forEach(g=>{gm[g.afterId]=g});
  A.findings.forEach(f=>{if(f.ref){(fmap[f.ref]=fmap[f.ref]||[]).push(f)}});
  const weeks=new Map();
  data.entries.slice().sort((a,b)=>new Date(b.start)-new Date(a.start)).forEach(e=>{
    const k=weekStart(e.start).getTime();
    if(!weeks.has(k))weeks.set(k,[]);
    weeks.get(k).push(e);
  });
  if(data.open){const k=weekStart(data.open).getTime();if(!weeks.has(k))weeks.set(k,[])}
  const keys=[...weeks.keys()].sort((a,b)=>b-a);
  if(!keys.length){box.appendChild(el('div','empty','Brak zapisanych okresów pracy.'));return}
  if(!openWeeks)openWeeks=new Set([keys[0]]);
  keys.forEach(k=>{
    const list=weeks.get(k);
    const ws=new Date(k),we=new Date(k);
    we.setDate(we.getDate()+6);
    const total=list.reduce((s,e)=>s+(new Date(e.end)-new Date(e.start)),0);
    const card=el('div','week');
    const head=el('button','weekhead');
    const left=el('div');
    left.appendChild(el('div','wt',fmtShort(ws)+' – '+fmtShort(we)));
    left.appendChild(el('div','ws','Wpisy: '+list.length+' · łącznie '+dur(total)));
    head.appendChild(left);
    const isOpen=openWeeks.has(k);
    head.appendChild(el('div','arrow',isOpen?'▾':'▸'));
    head.onclick=()=>{if(openWeeks.has(k))openWeeks.delete(k);else openWeeks.add(k);renderHist()};
    card.appendChild(head);
    if(isOpen){
      if(data.open&&weekStart(data.open).getTime()===k){
        const r=el('div','hrow');
        r.appendChild(el('div','l1',fmtDay(data.open)+'  '+fmtTime(data.open)+' → trwa'));
        r.appendChild(el('div','l2','Praca w toku · dotknij, aby zmienić start lub usunąć'));
        r.onclick=openOpenEd;
        card.appendChild(r);
      }
      list.forEach(e=>{
        const r=el('div','hrow');
        r.dataset.id=e.id;if(e.id===edId)r.classList.add('sel');
        r.appendChild(el('div','l1',fmtDay(e.start)+'  '+fmtTime(e.start)+' → '+(sameDay(e.start,e.end)?'':fmtDay(e.end)+' ')+fmtTime(e.end)));
        r.appendChild(el('div','l2',dur(new Date(e.end)-new Date(e.start))+(e.crew==='double'?' · załoga dwuosobowa':'')));
        const vt=[e.veh,e.trl?'+ '+e.trl:''].filter(Boolean).join(' ');
        if(vt)r.appendChild(el('div','l3','Pojazd: '+vt));
        const pl=fmtPlaces(e);
        if(pl)r.appendChild(el('div','l3','Trasa: '+pl));
        if(e.brk)r.appendChild(el('div','l3','Pauza 9 h w środku dniówki'));
        if(e.nt&&e.nt.d10)r.appendChild(el('div','l3','Wykorzystano 10 godzin jazdy'));
        if(e.nt&&e.nt.txt&&!e.nt.viol)r.appendChild(el('div','l3','Uwagi: '+e.nt.txt));
        const g=gm[e.id];
        if(g){
          r.appendChild(el('div','l3','Potem: '+dur(g.e-g.s)+(g.ongoing?' (trwa)':'')+' · '+gl(g)));
          if(g.h>=24){
            const gk=gkey(g),forced=data.wk[gk];
            const b=el('button','gbtn',forced?'Wróć do wyboru automatycznego':(g.des?'Uznaj za dodatkowe wolne':'Uznaj za odpoczynek tygodniowy'));
            b.onclick=ev=>{ev.stopPropagation();if(forced)delete data.wk[gk];else data.wk[gk]=g.des?'X':'W';save();renderAll()};
            r.appendChild(b);
          }
        }
        (fmap[e.id]||[]).forEach(f=>r.appendChild(el('div',f.sev==='exceed'?'badline':'warnline','⚠ '+f.text)));
        if(ov.has(e.id))r.appendChild(el('div','warnline','⚠ Nakłada się z innym wpisem'));
        r.onclick=()=>openEditor(e.id);
        card.appendChild(r);
      });
    }
    box.appendChild(card);
  });
}

function renderComp(){
  const A=analyze();
  const box=$('compList');
  box.textContent='';
  const cl=A.comps.filter(c=>!old57(c.from));
  if(!cl.length){box.appendChild(el('div','empty','Brak skróconych odpoczynków tygodniowych z ostatnich 57 dni.'));return}
  cl.sort((a,b)=>b.from-a.from);
  cl.forEach(c=>{
    const card=el('div','week');
    const body=el('div','hrow');
    body.style.borderTop='0';
    body.style.cursor='default';
    body.appendChild(el('div','l1','Skrócony odpoczynek tygodniowy: '+dur(c.h*H)));
    body.appendChild(el('div','l2','Od '+fm(c.from)));
    body.appendChild(el('div','l2','Do odebrania: '+dur(c.c*H)+' · najpóźniej do '+fmtDate(new Date(c.deadline-1))+' (koniec niedzieli)'));
    if(c.status==='done'){
      body.appendChild(el('div','okline',c.cand?'Odebrana automatycznie: odstęp '+dur(c.cand.h*H)+' (od '+fm(c.cand.s)+')':'Odebrana (potwierdzone)'));
      const b=el('button','mini','Nie uznawaj jako odebranej');
      b.onclick=()=>{data.comp[c.key]=false;save();renderAll()};
      body.appendChild(b);
    }else if(c.status==='late'){
      body.appendChild(el('div','badline','Po terminie: rekompensata nie została odebrana'));
    }else{
      body.appendChild(el('div','l3','Do odebrania'));
      if(data.comp&&data.comp[c.key]===false){const b=el('button','mini','Przywróć automatyczne rozliczanie');b.onclick=()=>{delete data.comp[c.key];save();renderAll()};body.appendChild(b)}
    }
    card.appendChild(body);
    box.appendChild(card);
  });
}
let pkFn=null,pkCancel=null;
function pick(title,key,cur,fn,onCancel){
  $('pkTitle').textContent=title;
  fillSel($('pkSel'),key,cur||'');
  pkFn=fn;pkCancel=onCancel||null;
  $('pk').classList.add('show');
}
$('pkCancel').onclick=()=>{pkFn=null;const c=pkCancel;pkCancel=null;$('pk').classList.remove('show');if(c)c()};
$('pkSave').onclick=()=>{
  const v=$('pkSel').value;
  const f=pkFn;pkFn=null;pkCancel=null;$('pk').classList.remove('show');
  if(f)f(v==='__new'?'':v);
};
$('btnDay').onclick=()=>{
  if(!data.open||!data.cur){alert('Najpierw rozpocznij pracę');return}
  renderDay();
  $('dw').classList.add('show');
};
$('dwClose').onclick=()=>$('dw').classList.remove('show');
function renderDay(){
  const b=$('dayBox');
  if(!data.open||!data.cur){$('dw').classList.remove('show');return}
  b.textContent='';
  b.appendChild(el('h3',null,'Dzień pracy'));
  const c=data.cur;
  const row=(k,v,fn)=>{
    const r=el('button','dayrow');
    r.appendChild(el('div','k',k));
    r.appendChild(el('div','v',v||'wybierz'));
    r.onclick=fn;
    b.appendChild(r);
  };
  row('Miejsce rozpoczęcia',c.sp,()=>pick('Miejsce rozpoczęcia','plc',c.sp,v=>{c.sp=v;save();renderAll()}));
  row('Pojazd',c.veh,()=>pick('Pojazd','veh',c.veh,v=>{c.veh=v;save();renderAll()}));
  row('Naczepa',c.trl,()=>pick('Naczepa','trl',c.trl,v=>{c.trl=v;save();renderAll()}));
  if(!c.unl||!c.unl.length)c.unl=[''];
  c.unl.forEach((u,i)=>{
    row(c.unl.length>1?'Miejsce rozładunku '+(i+1):'Miejsce rozładunku',u,()=>pick('Miejsce rozładunku','plc',u,v=>{
      c.unl[i]=v;
      if(!v&&c.unl.length>1)c.unl.splice(i,1);
      save();renderAll();
    }));
  });
  if(c.unl[c.unl.length-1]){
    const m=el('button','mini','+ kolejny rozładunek');
    m.onclick=()=>{c.unl.push('');save();renderAll()};
    b.appendChild(m);
  }
  row('Pauza 9 h w środku dniówki',c.brk?'tak':'nie',()=>{c.brk=!c.brk;save();renderAll()});
}

function renameItem(key,old){
  const t=prompt('Nowa nazwa:',old);
  if(t===null)return;
  const nv=cleanName(key,t);
  if(!nv||nv===old)return;
  const L=data.lists[key];
  if(L.some(x=>x!==old&&x.toLowerCase()===nv.toLowerCase())){alert('Taka pozycja już jest na liście.');return}
  const i=L.indexOf(old);if(i>=0)L[i]=nv;
  if(key==='chk'){save();renderAll();return}
  const f=key==='veh'?'veh':key==='trl'?'trl':null;
  data.entries.forEach(e=>{
    if(f){if(e[f]===old)e[f]=nv}
    else{
      if(e.sp===old)e.sp=nv;if(e.ep===old)e.ep=nv;
      if(e.unl)e.unl=e.unl.map(u=>u===old?nv:u);
    }
  });
  if(data.cur){
    if(f){if(data.cur[f]===old)data.cur[f]=nv}
    else{
      if(data.cur.sp===old)data.cur.sp=nv;
      if(data.cur.unl)data.cur.unl=data.cur.unl.map(u=>u===old?nv:u);
    }
  }
  save();renderAll();
}
const listOpen={};
function renderLists(){
  const box=$('listsBox');box.textContent='';
  [['veh','Pojazdy (numery rejestracyjne)'],['trl','Naczepy'],['plc','Miejsca (start, rozładunek, koniec)'],['chk','Lista kontrolna zabezpieczenia auta']].forEach(a=>{
    const key=a[0];
    const card=el('div','week');
    const hd=el('button','listhead',null);
    hd.appendChild(el('span',null,a[1]));
    hd.appendChild(el('span','arrow',listOpen[key]?'▾':'▸'));
    hd.onclick=()=>{listOpen[key]=!listOpen[key];renderLists()};
    card.appendChild(hd);
    if(!listOpen[key]){box.appendChild(card);return}
    const items=sortedList(key);
    if(!items.length){const e=el('div','empty','Lista jest pusta');e.style.padding='10px 0';card.appendChild(e)}
    items.forEach(x=>{
      const r=el('div','listrow');
      r.appendChild(el('div','nm',x));
      const b1=el('button',null,'Zmień');b1.onclick=()=>renameItem(key,x);
      const b2=el('button',null,'Usuń');b2.onclick=()=>ask('Usunąć „'+x+'” z listy?',()=>{data.lists[key]=data.lists[key].filter(y=>y!==x);save();renderAll()});
      r.appendChild(b1);r.appendChild(b2);
      card.appendChild(r);
    });
    const add=el('button','add','+ Dodaj');
    add.style.margin='10px 16px';add.style.width='calc(100% - 32px)';
    add.onclick=()=>{const t=prompt('Nowa pozycja:');if(t){addToList(key,t);renderAll()}};
    card.appendChild(add);
    box.appendChild(card);
  });
}
function renderAll(){renderHome();renderHist();renderComp();renderLists();renderSearch();renderChk();renderViol();renderNtBtn();renderLeaves();renderBak();renderView()}

let curView='home';
function show(v){
  curView=v;
  if(isIpad()){document.querySelectorAll('.sheet.show').forEach(s=>s.classList.remove('show'));$('tBak').classList.remove('on')}
  $('vOver').style.display=v==='over'?'block':'none';
  $('tOver').classList.toggle('on',v==='over');
  $('vSum').style.display=v==='sum'?'block':'none';
  $('tSum').classList.toggle('on',v==='sum');
  $('vHome').style.display=v==='home'?'block':'none';
  $('vHist').style.display=v==='hist'?'block':'none';
  $('vComp').style.display=v==='comp'?'block':'none';
  $('vView').style.display=v==='view'?'block':'none';
  $('tView').classList.toggle('on',v==='view');
  $('vLists').style.display=v==='lists'?'block':'none';
  $('vViol').style.display=v==='viol'?'block':'none';
  $('tViol').classList.toggle('on',v==='viol');
  $('tLists').classList.toggle('on',v==='lists');
  $('tHome').classList.toggle('on',v==='home');
  $('tHist').classList.toggle('on',v==='hist');
  $('tComp').classList.toggle('on',v==='comp');
}
$('tHome').onclick=()=>show('home');
$('tOver').onclick=()=>show('over');
$('tHist').onclick=()=>show('hist');
$('tComp').onclick=()=>show('comp');
$('tLists').onclick=()=>show('lists');
$('tView').onclick=()=>{wvMon=null;renderView();show('view')};
$('tViol').onclick=()=>show('viol');

let onYes=null;
function ask(text,fn){$('cText').textContent=text;onYes=fn;$('ov').classList.add('show')}
$('cNo').onclick=()=>{onYes=null;$('ov').classList.remove('show')};
$('cYes').onclick=()=>{const f=onYes;onYes=null;$('ov').classList.remove('show');if(f)f()};

let crId=null;
function askCrew(id){
  const e=data.entries.find(x=>x.id===id);
  if(!e)return;
  crId=id;
  $('crText').textContent='Dniówka trwała '+dur(new Date(e.end)-new Date(e.start))+' ('+fmtDay(e.start)+'). Czy to była załoga dwuosobowa?';
  $('cr').classList.add('show');
}
function setCrew(v){
  const e=data.entries.find(x=>x.id===crId);
  if(e&&v){e.crew=v;save()}
  crId=null;
  $('cr').classList.remove('show');
  renderAll();
}
$('crLater').onclick=()=>setCrew(null);
$('crNo').onclick=()=>setCrew('single');
$('crYes').onclick=()=>setCrew('double');

$('btnStart').onclick=()=>ask('Rozpocząć pracę teraz?',()=>{
  if(data.open)return;
  data.open=new Date().toISOString();
  const le=lastEntry();
  data.cur={sp:le&&le.ep?le.ep:'',veh:lastUsed('veh'),trl:lastUsed('trl'),unl:['']};
  save();renderAll();
  pick('Miejsce rozpoczęcia','plc',data.cur.sp,v=>{if(data.cur){data.cur.sp=v;save();renderAll()}});
});
$('btnStop').onclick=()=>ask('Zakończyć pracę teraz?',()=>{
  if(!data.open)return;
  const ent={id:uid(),start:data.open,end:new Date().toISOString()};
  const c=data.cur||{};
  if(c.sp)ent.sp=c.sp;
  if(c.veh)ent.veh=c.veh;
  if(c.trl)ent.trl=c.trl;
  const un=(c.unl||[]).filter(Boolean);
  if(un.length)ent.unl=un;
  if(c.brk)ent.brk=true;
  data.entries.push(ent);
  data.open=null;data.cur=null;
  save();renderAll();
  const after=()=>{if(!ent.brk&&new Date(ent.end)-new Date(ent.start)>15*H)askCrew(ent.id)};
  pick('Miejsce zakończenia','plc','',v=>{if(v){ent.ep=v;save();renderAll()}after()},after);
});

function openOpenEd(){
  if(!data.open)return;
  $('osStart').value=toInput(data.open);
  $('osMsg').textContent='';
  $('os').classList.add('show');
}
$('osCancel').onclick=()=>$('os').classList.remove('show');
$('osSave').onclick=()=>{
  const v=$('osStart').value,t=v?new Date(v).getTime():NaN;
  if(isNaN(t)){$('osMsg').textContent='Podaj datę i godzinę startu';$('osMsg').className='msg err';return}
  if(t>Date.now()){$('osMsg').textContent='Start nie może być w przyszłości';$('osMsg').className='msg err';return}
  data.open=new Date(t).toISOString();
  $('os').classList.remove('show');
  save();renderAll();
};
$('osDel').onclick=()=>ask('Usunąć trwającą pracę? Nie zapisze się jako dniówka.',()=>{
  data.open=null;data.cur=null;
  $('os').classList.remove('show');
  save();renderAll();
});

let edId=null,ovOk=false;
function msg(t,c){$('edMsg').textContent=t;$('edMsg').className='msg '+c}
function updateCrewBox(){
  const sv=$('edStart').value,ev=$('edEnd').value;
  let longDay=false;
  if(sv&&ev)longDay=(new Date(ev)-new Date(sv))/H>15&&$('edBrk').value!=='1';
  $('edCrewBox').style.display=longDay?'block':'none';
}
function updatePz(){$('edPzBox').style.display=$('edBrk').value==='1'?'block':'none'}
function openEditor(id){
  edId=id;ovOk=false;
  const e=id?data.entries.find(x=>x.id===id):null;
  const now=new Date();now.setSeconds(0,0);
  $('edTitle').textContent=e?'Edytuj wpis':'Dodaj wpis ręcznie';
  $('edStart').value=e?toInput(e.start):toInput(now.toISOString());
  $('edEnd').value=e?toInput(e.end):toInput(now.toISOString());
  $('edCrew').value=e&&e.crew?e.crew:'';
  $('edBrk').value=e&&e.brk?'1':'';
  $('edBs').value=e&&e.bs?toInput(e.bs):'';
  $('edBe').value=e&&e.be?toInput(e.be):'';
  updatePz();
  $('edNt').style.display=e?'block':'none';
  fillSel($('edSp'),'plc',e?e.sp||'':'');
  fillSel($('edVeh'),'veh',e?e.veh||'':lastUsed('veh'));
  fillSel($('edTrl'),'trl',e?e.trl||'':lastUsed('trl'));
  fillSel($('edU1'),'plc',e&&e.unl&&e.unl[0]?e.unl[0]:'');
  fillSel($('edU2'),'plc',e&&e.unl&&e.unl[1]?e.unl[1]:'');
  fillSel($('edEp'),'plc',e?e.ep||'':'');
  updateCrewBox();
  msg('','');
  $('edSave').textContent='Zapisz';
  $('edDel').style.display=e?'block':'none';
  $('ed').classList.add('show');
  markSel();
}
function markSel(){document.querySelectorAll('#histList .hrow[data-id]').forEach(r=>r.classList.toggle('sel',r.dataset.id===edId))}
function closeEd(){$('ed').classList.remove('show');edId=null;markSel()}
['edStart','edEnd'].forEach(id=>{
  ['input','change'].forEach(ev=>$(id).addEventListener(ev,()=>{ovOk=false;$('edSave').textContent='Zapisz';msg('','');updateCrewBox()}));
});
$('edBrk').addEventListener('change',()=>{updateCrewBox();updatePz()});
$('edNt').onclick=()=>{if(edId)openNotes(edId)};
$('btnAdd').onclick=()=>openEditor(null);
$('edCancel').onclick=closeEd;
$('edSave').onclick=()=>{
  const sv=$('edStart').value,ev=$('edEnd').value;
  if(!sv||!ev){msg('Uzupełnij początek i koniec.','err');return}
  const s=fromInput(sv),e=fromInput(ev);
  if(new Date(e)<=new Date(s)){msg('Koniec musi być później niż początek.','err');return}
  const longDay=(new Date(e)-new Date(s))>15*H&&$('edBrk').value!=='1';
  const crew=longDay?($('edCrew').value||undefined):undefined;
  if(longDay&&!crew){msg('Wybierz, czy była załoga dwuosobowa.','err');return}
  const ov=overlaps(s,e,edId);
  if(ov.length&&!ovOk){
    msg('Uwaga: ten okres nakłada się na inny wpis ('+ov.length+'). Możesz go mimo to zapisać.','warn');
    ovOk=true;
    $('edSave').textContent='Zapisz mimo to';
    return;
  }
  let bs,be;
  if($('edBrk').value==='1'&&($('edBs').value||$('edBe').value)){
    if(!$('edBs').value||!$('edBe').value){msg('Podaj początek i koniec pauzy albo zostaw oba puste.','err');return}
    bs=fromInput($('edBs').value);be=fromInput($('edBe').value);
    if(new Date(be)<=new Date(bs)||new Date(bs)<new Date(s)||new Date(be)>new Date(e)){msg('Pauza musi mieścić się w dniówce, a jej koniec być po początku.','err');return}
  }
  const nv=(v)=>(v&&v!=='__new')?v:undefined;
  const unl=[nv($('edU1').value),nv($('edU2').value)].filter(Boolean);
  const fl={sp:nv($('edSp').value),veh:nv($('edVeh').value),trl:nv($('edTrl').value),unl:unl.length?unl:undefined,ep:nv($('edEp').value),brk:$('edBrk').value==='1'?true:undefined,bs:bs,be:be};
  if(edId){const x=data.entries.find(y=>y.id===edId);x.start=s;x.end=e;x.crew=crew;Object.assign(x,fl)}
  else data.entries.push(Object.assign({id:uid(),start:s,end:e,crew:crew},fl));
  save();closeEd();renderAll();
};
$('edDel').onclick=()=>ask('Usunąć ten wpis?',()=>{
  data.entries=data.entries.filter(x=>x.id!==edId);
  save();closeEd();renderAll();
});

function bk(t,c){$('bkMsg').textContent=t;$('bkMsg').className='msg '+c}
function stamp(){const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'-'+pad(d.getHours())+pad(d.getMinutes())}
$('btnExp').onclick=async()=>{
  const payload={app:'czas-pracy-ce',version:4,exported:new Date().toISOString(),entries:data.entries,open:data.open,cur:data.cur,comp:data.comp,wk:data.wk,lists:data.lists,checks:data.checks,leaves:data.leaves};
  const name='czas-pracy-'+stamp()+'.json';
  const file=new File([JSON.stringify(payload,null,1)],name,{type:'application/json'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file]});
      markExport();
      bk('Eksport gotowy: '+name,'');
      return;
    }
  }catch(e){
    if(e&&e.name==='AbortError'){bk('Eksport anulowany.','');return}
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(file);
  a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  markExport();
  bk('Pobrano plik: '+name,'');
};
$('btnImp').onclick=()=>{$('fileImp').value='';$('fileImp').click()};
$('fileImp').onchange=async()=>{
  const f=$('fileImp').files[0];
  if(!f)return;
  let inc,incComp={},incWk={},incLists={},incChecks=[],incLeaves=[];
  try{
    const d=JSON.parse(await f.text());
    if(!d||d.app!=='czas-pracy-ce'||!Array.isArray(d.entries))throw new Error('x');
    inc=d.entries.filter(e=>e&&e.start&&e.end&&!isNaN(new Date(e.start))&&!isNaN(new Date(e.end))&&new Date(e.end)>new Date(e.start));
    if(d.comp&&typeof d.comp==='object')incComp=d.comp;
    if(d.wk&&typeof d.wk==='object')incWk=d.wk;
    if(d.lists&&typeof d.lists==='object')incLists=d.lists;
    if(Array.isArray(d.checks))incChecks=d.checks;
    if(Array.isArray(d.leaves))incLeaves=d.leaves;
  }catch(e){bk('To nie jest poprawny plik kopii Czas Pracy.','err');return}
  const kk=e=>new Date(e.start).getTime()+'|'+new Date(e.end).getTime();
  const have=new Map(data.entries.map(x=>[kk(x),x]));
  const cs=v=>(typeof v==='string'&&v.trim())?v.trim().slice(0,60):'';
  const cu=a=>Array.isArray(a)?a.map(cs).filter(Boolean).slice(0,5):[];
  const cn=n=>{
    if(!n||typeof n!=='object')return null;
    const o={},t=typeof n.txt==='string'?n.txt.trim().slice(0,300):'';
    if(t)o.txt=t;
    if(n.viol===true&&t)o.viol=true;
    if(n.x10===true)o.x10=true;else if(n.d10===true)o.d10=true;
    return Object.keys(o).length?o:null;
  };
  snapBak('pre');
  let added=0,dup=0;
  inc.forEach(e=>{
    const crew=(e.crew==='single'||e.crew==='double')?e.crew:undefined;
    const key=kk(e);
    if(have.has(key)){
      dup++;
      const ex=have.get(key);
      if(!ex.crew&&crew)ex.crew=crew;
      if(!ex.brk&&e.brk===true)ex.brk=true;
      if(!ex.bs&&e.bs&&e.be&&!isNaN(new Date(e.bs))&&!isNaN(new Date(e.be))){ex.bs=new Date(e.bs).toISOString();ex.be=new Date(e.be).toISOString()}
      if(!ex.nt){const nn=cn(e.nt);if(nn)ex.nt=nn}
      ['sp','veh','trl','ep'].forEach(f=>{if(!ex[f]&&cs(e[f]))ex[f]=cs(e[f])});
      if(!(ex.unl&&ex.unl.length)){const u=cu(e.unl);if(u.length)ex.unl=u}
      return;
    }
    const ne={id:uid(),start:new Date(e.start).toISOString(),end:new Date(e.end).toISOString(),crew:crew};
    ['sp','veh','trl','ep'].forEach(f=>{if(cs(e[f]))ne[f]=cs(e[f])});
    const u=cu(e.unl);if(u.length)ne.unl=u;
    if(e.brk===true)ne.brk=true;
    if(e.brk===true&&e.bs&&e.be&&!isNaN(new Date(e.bs))&&!isNaN(new Date(e.be))){ne.bs=new Date(e.bs).toISOString();ne.be=new Date(e.be).toISOString()}
    const nn=cn(e.nt);if(nn)ne.nt=nn;
    have.set(key,ne);
    data.entries.push(ne);
    added++;
  });
  Object.keys(incComp).forEach(k=>{if(incComp[k]===true&&!data.comp[k])data.comp[k]=true});
  Object.keys(incWk).forEach(k=>{if((incWk[k]==='W'||incWk[k]==='X')&&!data.wk[k])data.wk[k]=incWk[k]});
  incChecks.forEach(c=>{
    if(c&&c.at&&!isNaN(new Date(c.at))&&!data.checks.some(x=>x.at===c.at)){
      data.checks.push({id:uid(),at:new Date(c.at).toISOString(),done:cu(c.done),miss:cu(c.miss)});
    }
  });
  const dok=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(new Date(v));
  incLeaves.forEach(l=>{
    if(l&&dok(l.from)&&dok(l.to)&&l.to>=l.from&&!data.leaves.some(x=>x.from===l.from&&x.to===l.to))data.leaves.push({id:uid(),from:l.from,to:l.to});
  });
  ['veh','trl','plc','chk'].forEach(k=>{if(Array.isArray(incLists[k]))incLists[k].forEach(v=>{if(cs(v))addToList(k,v)})});
  data.entries.forEach(e=>{
    if(e.veh)addToList('veh',e.veh);if(e.trl)addToList('trl',e.trl);
    [e.sp,e.ep].concat(e.unl||[]).forEach(v=>{if(v)addToList('plc',v)});
  });
  save();snapBak('import');renderAll();
  const nov=overlapSet().size;
  bk('Dodano wpisów: '+added+', pominięto duplikatów: '+dup+(nov?'. Uwaga: wpisy z ⚠ nakładają się, sprawdź je w historii.':'.'),nov?'warn':'');
};

document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderAll()});
setInterval(renderHome,60000);
renderAll();
ipadInit();
