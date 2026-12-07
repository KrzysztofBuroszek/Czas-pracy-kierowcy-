/* Eksport PDF: podsumowanie tygodnia, miesiaca i roku (druk -> Zapisz jako PDF) */
let exMode='month',exRef=Date.now();
const EX_MODES=[{id:'week',name:'Tydzień'},{id:'month',name:'Miesiąc'},{id:'year',name:'Rok'}];
function exCap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function exRange(){
  const d=new Date(exRef),y=d.getFullYear(),m=d.getMonth();
  if(exMode==='week'){
    const from=wkStart(exRef),to=addDays(from,7),b=new Date(addDays(from,6));
    return{from:from,to:to,label:fmtShortN(new Date(from))+' – '+fmtShortN(b)+' '+b.getFullYear()};
  }
  if(exMode==='month')return{from:new Date(y,m,1).getTime(),to:new Date(y,m+1,1).getTime(),label:exCap(PS_MN[m])+' '+y};
  return{from:new Date(y,0,1).getTime(),to:new Date(y+1,0,1).getTime(),label:String(y)};
}
function exStep(n){
  const d=new Date(exRef);
  if(exMode==='week')exRef=addDays(exRef,7*n);
  else if(exMode==='month')exRef=new Date(d.getFullYear(),d.getMonth()+n,1).getTime();
  else exRef=new Date(d.getFullYear()+n,0,1).getTime();
  renderExport();
}
function renderExport(){
  const box=$('exMode');
  if(!box)return;
  box.textContent='';
  EX_MODES.forEach(t=>{
    const b=el('button','chip'+(t.id===exMode?' on':''),t.name);
    b.onclick=()=>{exMode=t.id;renderExport()};
    box.appendChild(b);
  });
  $('exLbl').textContent=exRange().label;
}
function exTable(head,rows,cls){
  const t=el('table',cls||'');
  const th=el('tr');head.forEach(h=>th.appendChild(el('th',null,h)));
  t.appendChild(th);
  rows.forEach(r=>{const tr=el('tr');r.forEach(c=>tr.appendChild(el('td',null,c)));t.appendChild(tr)});
  return t;
}
function buildPrint(){
  const R=exRange(),A=analyze(),S=statPeriod(R.from,R.to,A);
  const P=$('prBody');P.textContent='';
  P.appendChild(el('h1',null,'Czas Pracy C+E'));
  P.appendChild(el('h2',null,'Podsumowanie: '+R.label));
  P.appendChild(el('div','prmeta','Wygenerowano '+new Date().toLocaleString('pl-PL',{day:'numeric',month:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'})));
  P.appendChild(exTable(['Pozycja','Wartość'],[
    ['Godziny pracy',S.n?dur(S.total):'–'],
    ['Dniówki',S.n?S.n+(S.open?' (w tym trwająca)':''):'0'],
    ['Średnia dniówka',S.n?dur(S.total/S.n):'–'],
    ['Najdłuższa dniówka',S.n?dur(S.max):'–'],
    ['Urlop',S.leaveDays?lvTxt(S.leaveDays):'–'],
    ['Przekroczenia',String(S.exceed)],
    ['Skrócone odpoczynki dzienne',String(S.dShort)],
    ['Odpoczynki tygodniowe',(S.wReg+S.wShort)?S.wReg+' regularne, '+S.wShort+' skrócone':'–']
  ],'prkpi'));
  if(S.brkUnknown)P.appendChild(el('div','prmeta','Dniówki z pauzą 9 h bez podanych godzin pauzy mają godziny razem z pauzą ('+S.brkUnknown+').'));
  if(exMode==='year'){
    const y=new Date(R.from).getFullYear(),rows=[];
    for(let m=0;m<12;m++){
      const M=statPeriod(new Date(y,m,1).getTime(),new Date(y,m+1,1).getTime());
      rows.push([exCap(PS_MN[m]),M.n?String(M.n):'–',M.n?dur(M.total):'–',M.leaveDays?lvTxt(M.leaveDays):'–']);
    }
    P.appendChild(el('h3',null,'Miesiące'));
    P.appendChild(exTable(['Miesiąc','Dniówki','Godziny','Urlop'],rows));
  }else{
    const rows=entriesIn(R.from,R.to).map(e=>{
      const s=new Date(e.start),en=new Date(e.end);
      return[fmtShortN(s),fmtTime(e.start)+' – '+(sameDay(e.start,e.end)?'':fmtShortN(en)+' ')+fmtTime(e.end),dur(entNet(e).net),[e.veh,e.trl?'+ '+e.trl:''].filter(Boolean).join(' ')||'–',fmtPlaces(e)||'–'];
    });
    if(data.open){
      const s=new Date(data.open).getTime();
      if(s>=R.from&&s<R.to)rows.push([fmtShortN(new Date(s)),fmtTime(data.open)+' – trwa',dur(Date.now()-s),'–','–']);
    }
    P.appendChild(el('h3',null,'Dniówki'));
    P.appendChild(rows.length?exTable(['Data','Godziny','Czas','Pojazd','Trasa'],rows,'prshifts'):el('div','prmeta','Brak dniówek w tym okresie.'));
  }
  const grid=el('div','prgrid');
  [['Miejsca rozpoczęcia','sp'],['Miejsca rozładunku','unl'],['Pojazdy','veh'],['Naczepy','trl']].forEach(a=>{
    const b=el('div','prbox');
    b.appendChild(el('h3',null,a[0]));
    const L=topList(S[a[1]]);
    if(!L.length)b.appendChild(el('div','prmeta','Brak danych'));
    else b.appendChild(exTable(['Nazwa','Razy'],L.map(x=>[x[0],x[1]+'×'])));
    grid.appendChild(b);
  });
  P.appendChild(grid);
  return R;
}
$('exPrev').onclick=()=>exStep(-1);
$('exNext').onclick=()=>exStep(1);
$('exGo').onclick=()=>{
  buildPrint();
  $('pr').classList.add('show');
};
$('prPrint').onclick=()=>{
  const old=document.title,R=exRange();
  document.title='Czas pracy '+R.label;
  window.print();
  setTimeout(()=>{document.title=old},500);
};
$('prClose').onclick=()=>$('pr').classList.remove('show');
renderExport();
