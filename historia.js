const SR={from:'',to:'',sp:'',veh:'',trl:'',unl:'',kind:''};
let srOpen=false;
function fillFilter(sel,key,val){
  sel.textContent='';
  const o0=document.createElement('option');o0.value='';o0.textContent='(dowolne)';sel.appendChild(o0);
  const items=sortedList(key);
  if(val&&!items.includes(val))items.unshift(val);
  items.forEach(x=>{const o=document.createElement('option');o.value=x;o.textContent=x;sel.appendChild(o)});
  sel.value=val||'';
}
function srMatch(e){
  const st=new Date(e.start).getTime();
  if(SR.from&&st<new Date(SR.from+'T00:00:00').getTime())return false;
  if(SR.to&&st>new Date(SR.to+'T23:59:59').getTime())return false;
  if(SR.sp&&e.sp!==SR.sp)return false;
  if(SR.veh&&e.veh!==SR.veh)return false;
  if(SR.trl&&e.trl!==SR.trl)return false;
  if(SR.unl&&!(e.unl||[]).includes(SR.unl))return false;
  return true;
}
function renderSearch(){
  if(!srOpen)return;
  $('srFrom').value=SR.from;
  $('srTo').value=SR.to;
  fillFilter($('srSp'),'plc',SR.sp);
  fillFilter($('srVeh'),'veh',SR.veh);
  fillFilter($('srTrl'),'trl',SR.trl);
  fillFilter($('srUnl'),'plc',SR.unl);
  $('srKind').value=SR.kind;
  if(SR.kind==='lv'){renderSearchLeaves();return}
  const list=data.entries.filter(srMatch).sort((a,b)=>new Date(b.start)-new Date(a.start));
  const total=list.reduce((s,e)=>s+(new Date(e.end)-new Date(e.start)),0);
  $('srSum').textContent=list.length?('Znaleziono wpisów: '+list.length+', łącznie '+dur(total)):'Brak wpisów dla tych filtrów';
  const box=$('srList');box.textContent='';
  if(!list.length)return;
  const card=el('div','week');
  list.forEach((e,i)=>{
    const r=el('div','hrow');
    if(i===0)r.style.borderTop='0';
    r.appendChild(el('div','l1',fmtDay(e.start)+'  '+fmtTime(e.start)+' → '+(sameDay(e.start,e.end)?'':fmtDay(e.end)+' ')+fmtTime(e.end)));
    r.appendChild(el('div','l2',dur(new Date(e.end)-new Date(e.start))+(e.crew==='double'?' · załoga dwuosobowa':'')));
    const vt=[e.veh,e.trl?'+ '+e.trl:''].filter(Boolean).join(' ');
    if(vt)r.appendChild(el('div','l3','Pojazd: '+vt));
    const pl=fmtPlaces(e);
    if(pl)r.appendChild(el('div','l3','Trasa: '+pl));
    r.onclick=()=>openEditor(e.id);
    card.appendChild(r);
  });
  box.appendChild(card);
}
function renderSearchLeaves(){
  const fT=SR.from?lvT(SR.from):-Infinity,tT=SR.to?lvT(SR.to):Infinity;
  const list=data.leaves.filter(l=>lvT(l.to)>=fT&&lvT(l.from)<=tT).sort((a,b)=>lvT(b.from)-lvT(a.from));
  const days=list.reduce((s,l)=>s+lvDays(l,fT,tT),0);
  $('srSum').textContent=list.length?('Urlopy: '+list.length+', '+lvTxt(days)):'Brak urlopów dla tych filtrów';
  const box=$('srList');box.textContent='';
  if(!list.length)return;
  const card=el('div','week');
  list.forEach((l,i)=>{
    const r=el('div','hrow');
    if(i===0)r.style.borderTop='0';
    r.appendChild(el('div','l1',fmtLv(l)));
    r.appendChild(el('div','l2',lvTxt(lvDays(l,fT,tT))));
    r.onclick=()=>openLeave(l.id);
    card.appendChild(r);
  });
  box.appendChild(card);
}
$('btnSearch').onclick=()=>{srOpen=true;$('sr').classList.add('show');renderSearch()};
$('srClose').onclick=()=>{srOpen=false;$('sr').classList.remove('show')};
$('srClear').onclick=()=>{SR.from=SR.to=SR.sp=SR.veh=SR.trl=SR.unl=SR.kind='';renderSearch()};
[['srFrom','from'],['srTo','to'],['srSp','sp'],['srVeh','veh'],['srTrl','trl'],['srUnl','unl'],['srKind','kind']].forEach(a=>{
  const h=()=>{SR[a[1]]=$(a[0]).value;renderSearch()};
  $(a[0]).addEventListener('change',h);
});
