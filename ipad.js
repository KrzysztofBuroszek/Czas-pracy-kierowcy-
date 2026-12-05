const IPAD_MQ=window.matchMedia('(min-width:1000px) and (min-height:600px) and (orientation:landscape)');
function isIpad(){return document.body.classList.contains('ipad')}
function ipadApply(){
  const on=IPAD_MQ.matches;
  if(on===isIpad())return;
  document.body.classList.toggle('ipad',on);
  if(on&&curView==='home')show('over');
  if(!on&&(curView==='over'||curView==='sum'))show('home');
  renderAll();
}
function ipadInit(){
  if(IPAD_MQ.addEventListener)IPAD_MQ.addEventListener('change',ipadApply);
  else if(IPAD_MQ.addListener)IPAD_MQ.addListener(ipadApply);
  if(IPAD_MQ.matches){
    document.body.classList.add('ipad');
    show('over');
    renderAll();
  }
}
$('tBak').onclick=()=>{
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.remove('on'));
  $('tBak').classList.add('on');
  $('btnBk').click();
};
$('bksClose').addEventListener('click',()=>{if(isIpad())show(curView)});

function renderWeekCard(box){
  box.textContent='';
  const mon=wkStart(Date.now()),end=addDays(mon,7);
  const S=statPeriod(mon,end);
  box.appendChild(el('h3',null,'Bieżący tydzień: '+fmtShort(new Date(mon))+' – '+fmtShort(new Date(addDays(mon,6)))));
  const g=el('div','ovsum');
  const cell=(k,v)=>{const c=el('div','ovcell');c.appendChild(el('div','k',k));c.appendChild(el('div','v',v));g.appendChild(c)};
  cell('Godziny pracy',S.n?dur(S.total):'0 h 00 min');
  cell('Dniówki',String(S.n)+(S.open?' (w tym trwająca)':''));
  cell('Najdłuższa dniówka',S.n?dur(S.max):'–');
  cell('Urlop',S.leaveDays?lvTxt(S.leaveDays):'–');
  box.appendChild(g);
  for(let i=0;i<7;i++){
    const d0=addDays(mon,i),d1=addDays(mon,i+1);
    const es=entriesIn(d0,d1);
    const lv=S.leaveDays&&wvLeave(new Date(d0));
    const r=el('div','hrow ovday');
    r.style.cursor=es.length?'pointer':'default';
    const day=statPeriod(d0,d1);
    const top=el('div','ovdt');
    top.appendChild(el('span','l1',fmtDay(new Date(d0).toISOString())));
    top.appendChild(el('span','ovh1',day.n?dur(day.total):lv?'urlop':'–'));
    r.appendChild(top);
    const pl=es.map(fmtPlaces).filter(Boolean).join(' · ');
    if(pl)r.appendChild(el('div','l3',pl));
    if(es.length)r.onclick=()=>openEditor(es[0].id);
    box.appendChild(r);
  }
  if(S.brkUnknown)box.appendChild(el('div','note2','Dniówki z pauzą 9 h bez podanych godzin pauzy mają godziny razem z pauzą ('+S.brkUnknown+'). Uzupełnij pauzę w edycji wpisu.'));
  else box.appendChild(el('div','note2','Godziny bez pauz 9 h w środku dniówki, jeśli podano ich godziny.'));
}
function renderOver(A){
  if(!isIpad())return;
  renderImp(A,$('ovImp'));
  renderCurViol(A,$('ovViol'));
  renderRest(A,$('ovRest'));
  renderWeekCard($('ovWeek'));
}
