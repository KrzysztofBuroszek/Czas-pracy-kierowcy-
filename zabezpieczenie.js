let ckOpen=false;
const ckSel=new Set();
function renderChk(){
  const last=data.checks.slice().sort((a,b)=>new Date(b.at)-new Date(a.at))[0];
  $('chkLast').textContent=last?('Ostatnia kontrola: '+fmtDT(last.at)+((last.miss&&last.miss.length)?' (nie odhaczono: '+last.miss.length+')':' (wszystko odhaczone)')):'Brak zapisanych kontroli zabezpieczenia';
  if(!ckOpen)return;
  const items=data.lists.chk;
  [...ckSel].forEach(x=>{if(!items.includes(x))ckSel.delete(x)});
  $('ckSum').textContent=items.length?('Odhaczone: '+ckSel.size+' z '+items.length):'Lista jest pusta. Dodaj pozycje w zakładce Listy.';
  const box=$('ckItems');box.textContent='';
  items.forEach(x=>{
    const on=ckSel.has(x);
    const r=el('button','dayrow',(on?'☑  ':'☐  ')+x);
    r.style.fontWeight='600';
    r.onclick=()=>{if(ckSel.has(x))ckSel.delete(x);else ckSel.add(x);renderChk()};
    box.appendChild(r);
  });
  $('ckSave').disabled=!items.length;
  const hb=$('ckHist');hb.textContent='';
  const list=data.checks.slice().sort((a,b)=>new Date(b.at)-new Date(a.at)).slice(0,10);
  if(!list.length)hb.appendChild(el('div','l3','Brak zapisanych kontroli'));
  list.forEach(c=>{
    const r=el('div','kv');
    r.appendChild(el('div','v2',fmtDT(c.at)));
    r.appendChild(el('div','k',(c.miss&&c.miss.length)?('Nie odhaczono: '+c.miss.join(', ')):'Wszystko odhaczone'));
    hb.appendChild(r);
  });
}
function ckDoSave(){
  const items=data.lists.chk;
  const done=items.filter(x=>ckSel.has(x));
  const miss=items.filter(x=>!ckSel.has(x));
  data.checks.push({id:uid(),at:new Date().toISOString(),done:done,miss:miss});
  save();
  ckSel.clear();
  $('ckMsg').textContent='Zapisano: '+fmtDT(data.checks[data.checks.length-1].at);
  $('ckMsg').className='msg';
  renderAll();
}
$('btnChk').onclick=()=>{ckOpen=true;ckSel.clear();$('ckMsg').textContent='';$('ck').classList.add('show');renderChk()};
$('ckClose').onclick=()=>{ckOpen=false;$('ck').classList.remove('show')};
$('ckSave').onclick=()=>{
  const items=data.lists.chk;
  if(!items.length)return;
  if(ckSel.size<items.length)ask('Nie wszystkie pozycje są odhaczone. Zapisać mimo to?',ckDoSave);
  else ckDoSave();
};