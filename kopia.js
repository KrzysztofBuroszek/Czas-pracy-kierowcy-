const BAK=KEY+'_bak',EXP=KEY+'_exp';
const BAKN={import:'Po ostatnim imporcie',auto:'Automatyczna kopia dzienna',pre:'Przed ostatnim importem, usunięciem lub przywróceniem'};
const BAKO=['import','auto','pre'];
function bakRead(){try{return JSON.parse(localStorage.getItem(BAK))||{}}catch(e){return{}}}
function bakInfo(s){
  try{const d=JSON.parse(s.raw);return{e:(d.entries||[]).length,l:(d.leaves||[]).length}}catch(e){return{e:0,l:0}}
}
function snapBak(kind){
  if(kind!=='import'&&!data.entries.length&&!data.leaves.length)return;
  try{
    const b=bakRead();
    b[kind]={at:new Date().toISOString(),raw:JSON.stringify(data)};
    localStorage.setItem(BAK,JSON.stringify(b));
  }catch(e){}
}
function autoBak(){
  if(!data.entries.length)return;
  const a=bakRead().auto;
  if(a){
    if(Date.now()-new Date(a.at)<20*H)return;
    if(data.entries.length<bakInfo(a).e*0.5)return;
  }
  snapBak('auto');
}
function markExport(){
  try{localStorage.setItem(EXP,new Date().toISOString())}catch(e){}
  renderBak();
}
function bakList(){return BAKO.filter(k=>bakRead()[k])}
function openBak(){renderBakList();$('bkd').classList.add('show')}
function closeBak(){$('bkd').classList.remove('show')}
function renderBakList(){
  const box=$('bkdList');
  box.textContent='';
  const b=bakRead(),ks=bakList();
  if(!ks.length){box.appendChild(el('div','empty','Brak kopii w telefonie'));return}
  ks.forEach(k=>{
    const i=bakInfo(b[k]);
    const r=el('button','dayrow');
    r.appendChild(el('div','k',BAKN[k]));
    r.appendChild(el('div','v',fmtDT(b[k].at)+' · dniówki: '+i.e+', urlopy: '+i.l));
    r.onclick=()=>ask('Przywrócić tę kopię? Obecne dane zostaną zastąpione. Zapiszę je wcześniej jako kopię „Przed ostatnim importem, usunięciem lub przywróceniem”.',()=>bakRestore(k));
    box.appendChild(r);
  });
}
function bakRestore(kind){
  const s=bakRead()[kind];
  if(!s)return;
  snapBak('pre');
  try{localStorage.setItem(KEY,s.raw)}catch(e){return}
  data=load();
  openWeeks=null;
  save();
  closeBak();
  renderAll();
  bk('Przywrócono kopię z '+fmtDT(s.at)+'.','');
}
function renderBak(){
  const box=$('bakBox'),box2=$('bakBox2');
  box.textContent='';box2.textContent='';
  const ks=bakList();
  let exp=null;
  try{exp=localStorage.getItem(EXP)}catch(e){}
  if(!data.entries.length&&ks.length){
    const b=bakRead();
    const newest=ks.map(k=>b[k]).sort((x,y)=>new Date(y.at)-new Date(x.at))[0];
    const d=el('div','imp exceed');
    d.appendChild(el('b',null,'Brak danych w aplikacji'));
    d.appendChild(el('small',null,'W telefonie jest kopia z '+fmtDT(newest.at)));
    const m=el('button','mini','Przywróć z kopii');
    m.onclick=openBak;
    d.appendChild(m);
    box.appendChild(d);
    return;
  }
  if(data.entries.length&&(!exp||Date.now()-new Date(exp)>7*D)){
    const d=el('div','imp check');
    d.appendChild(el('b',null,exp?'Ostatni eksport do pliku: '+fmtDate(new Date(exp)):'Nie zrobiono jeszcze eksportu do pliku'));
    d.appendChild(el('small',null,'Dotknij i zrób eksport w Ustawieniach, żeby mieć kopię poza telefonem'));
    d.style.cursor='pointer';d.onclick=openSettings;
    box2.appendChild(d);
  }
}
$('btnRest').onclick=openBak;
$('bkdClose').onclick=closeBak;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)autoBak()});
autoBak();
function openSettings(){if(typeof renderThemeChips==='function')renderThemeChips();$('bks').classList.add('show')}
$('btnSet').onclick=openSettings;
$('bksClose').onclick=()=>$('bks').classList.remove('show');
