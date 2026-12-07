let ntId=null;
const ntS={viol:false,d10:false,x10:false};
function ntDraw(){
  const t=(k,s)=>(ntS[k]?'☑  ':'☐  ')+s;
  $('ntViol').textContent=t('viol','Oznacz notatkę jako przekroczenie');
  $('ntD10').textContent=t('d10','Wykorzystano 10 godzin jazdy');
  $('ntX10').textContent=t('x10','Przekroczono 10 godzin jazdy !!!');
}
function openNotes(id){
  const e=data.entries.find(x=>x.id===id);
  if(!e)return;
  ntId=id;
  const n=e.nt||{};
  ntS.viol=!!n.viol;ntS.d10=!!n.d10;ntS.x10=!!n.x10;
  $('ntTitle').textContent='Uwagi: '+fmtDay(e.start);
  $('ntTxt').value=n.txt||'';
  $('ntMsg').textContent='';
  ntDraw();
  $('nt').classList.add('show');
}
$('ntViol').onclick=()=>{ntS.viol=!ntS.viol;ntDraw()};
$('ntD10').onclick=()=>{ntS.d10=!ntS.d10;if(ntS.d10)ntS.x10=false;ntDraw()};
$('ntX10').onclick=()=>{ntS.x10=!ntS.x10;if(ntS.x10)ntS.d10=false;ntDraw()};
$('ntCancel').onclick=()=>{ntId=null;$('nt').classList.remove('show')};
$('ntSave').onclick=()=>{
  const e=data.entries.find(x=>x.id===ntId);
  if(!e)return;
  const txt=$('ntTxt').value.trim().slice(0,300);
  if(ntS.viol&&!txt){$('ntMsg').textContent='Wpisz treść przekroczenia.';return}
  const n={};
  if(txt)n.txt=txt;
  if(ntS.viol)n.viol=true;
  if(ntS.x10)n.x10=true;else if(ntS.d10)n.d10=true;
  if(Object.keys(n).length)e.nt=n;else delete e.nt;
  save();
  ntId=null;
  $('nt').classList.remove('show');
  renderAll();
};
function renderNtBtn(){
  const b=$('btnNt'),le=lastEntry();
  if(data.open){b.style.display='block';b.textContent='Edytuj trwającą dniówkę';return}
  if(!le){b.style.display='none';return}
  b.style.display='block';
  b.textContent='Uwagi do ostatniej dniówki ('+fmtDay(le.start)+')';
}
$('btnNt').onclick=()=>{if(data.open){openOpenEd();return}const le=lastEntry();if(le)openNotes(le.id)};
function renderViol(){
  const box=$('violList');
  box.textContent='';
  const A=analyze(),now=Date.now();
  const all=A.findings.filter(f=>f.sev==='exceed'&&!old57(f.date)).sort((a,b)=>b.date-a.date);
  const cur=all.filter(f=>plus56(f.date)>now);
  const old=all.filter(f=>plus56(f.date)<=now);
  const sec=(title,list,arch)=>{
    const b=el('div','box');
    b.appendChild(el('h3',null,title));
    if(!list.length)b.appendChild(el('div','l3',arch?'Brak':'Brak aktualnych przekroczeń'));
    list.forEach(f=>{
      const d=el('div',arch?'imp old':'imp exceed');
      d.appendChild(el('b',null,f.text));
      d.appendChild(el('small',null,'Zdarzenie: '+fmtDate(f.date)+' · '+(arch?'wygasło: ':'wygasa: ')+fmtDate(plus56(f.date))));
      b.appendChild(d);
    });
    box.appendChild(b);
  };
  sec('Aktualne',cur,false);
  sec('Archiwum',old,true);
}
