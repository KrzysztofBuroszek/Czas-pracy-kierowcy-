let lvId=null;
function lvT(s){return new Date(s+'T00:00:00').getTime()}
function lvDays(l,f,t){
  const a=Math.max(lvT(l.from),f===undefined?-Infinity:f),b=Math.min(lvT(l.to),t===undefined?Infinity:t);
  return b<a?0:Math.round((b-a)/D)+1;
}
function lvTxt(n){return n===1?'1 dzień':n+' dni'}
function fmtLv(l){
  const a=new Date(l.from+'T00:00:00'),b=new Date(l.to+'T00:00:00');
  return l.from===l.to?fmtDate(a):fmtDate(a)+' – '+fmtDate(b);
}
function openLeave(id){
  lvId=id||null;
  const l=id?data.leaves.find(x=>x.id===id):null;
  const t=toInput(new Date().toISOString()).slice(0,10);
  $('lvTitle').textContent=l?'Edytuj urlop':'Dodaj urlop';
  $('lvFrom').value=l?l.from:t;
  $('lvTo').value=l?l.to:t;
  $('lvMsg').textContent='';
  $('lvDel').style.display=l?'block':'none';
  $('lv').classList.add('show');
}
function lvClose(){lvId=null;$('lv').classList.remove('show')}
$('btnLv').onclick=()=>openLeave(null);
$('lvCancel').onclick=lvClose;
$('lvSave').onclick=()=>{
  const f=$('lvFrom').value,t=$('lvTo').value;
  if(!f||!t){$('lvMsg').textContent='Wybierz daty.';return}
  if(t<f){$('lvMsg').textContent='Koniec urlopu nie może być przed początkiem.';return}
  const n=data.entries.filter(e=>new Date(e.start)<new Date(t+'T23:59:59')&&new Date(e.end)>new Date(f+'T00:00:00')).length;
  const doSave=()=>{
    const x=lvId?data.leaves.find(y=>y.id===lvId):null;
    if(x){x.from=f;x.to=t}else data.leaves.push({id:uid(),from:f,to:t});
    save();lvClose();renderAll();
  };
  if(n)ask('W tym okresie są wpisy pracy ('+n+'). Zapisać urlop mimo to?',doSave);
  else doSave();
};
$('lvDel').onclick=()=>ask('Usunąć ten urlop?',()=>{
  data.leaves=data.leaves.filter(x=>x.id!==lvId);
  save();lvClose();renderAll();
});
function renderLeaves(){
  const box=$('leaveList');
  box.textContent='';
  if(!data.leaves.length)return;
  const card=el('div','week');
  card.appendChild(el('div','listhead','Urlopy'));
  data.leaves.slice().sort((a,b)=>lvT(b.from)-lvT(a.from)).forEach(l=>{
    const r=el('div','hrow');
    r.appendChild(el('div','l1',fmtLv(l)));
    r.appendChild(el('div','l2',lvTxt(lvDays(l))));
    r.onclick=()=>openLeave(l.id);
    card.appendChild(r);
  });
  box.appendChild(card);
}
function doReset(){
  snapBak('pre');
  try{localStorage.removeItem(KEY)}catch(e){}
  data=load();
  openWeeks=null;
  SR.from=SR.to=SR.sp=SR.veh=SR.trl=SR.unl=SR.kind='';
  save();
  renderAll();
  bk('Wszystkie dane zostały usunięte. Możesz zaimportować plik.','');
}
$('btnReset').onclick=()=>ask('Usunąć wszystkie dane z tego telefonu (wpisy, urlopy, listy, kontrole)? Najpierw zrób eksport.',()=>ask('Na pewno? Tego nie można cofnąć.',doReset));
