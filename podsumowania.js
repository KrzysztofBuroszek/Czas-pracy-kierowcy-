let psMode='week',psRef=Date.now();
const PS_MN=['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
function psCap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function psRange(){
  const d=new Date(psRef),y=d.getFullYear(),m=d.getMonth();
  if(psMode==='week'){
    const from=wkStart(psRef),to=addDays(from,7),b=new Date(addDays(from,6));
    return{from:from,to:to,label:fmtShortN(new Date(from))+' – '+fmtShortN(b)+' '+b.getFullYear()};
  }
  if(psMode==='month')return{from:new Date(y,m,1).getTime(),to:new Date(y,m+1,1).getTime(),label:psCap(PS_MN[m])+' '+y};
  return{from:new Date(y,0,1).getTime(),to:new Date(y+1,0,1).getTime(),label:String(y)};
}
function psRefresh(){renderSum(analyze())}
function psStep(n){
  const d=new Date(psRef);
  if(psMode==='week')psRef=addDays(psRef,7*n);
  else if(psMode==='month')psRef=new Date(d.getFullYear(),d.getMonth()+n,1).getTime();
  else psRef=new Date(d.getFullYear()+n,0,1).getTime();
  psRefresh();
}
function renderSum(A){
  if(!isIpad()||curView!=='sum')return;
  document.querySelectorAll('#psSeg button').forEach(b=>b.classList.toggle('on',b.dataset.m===psMode));
  const R=psRange(),S=statPeriod(R.from,R.to,A);
  const body=$('psBody');body.textContent='';
  body.appendChild(el('h3','pstitle',R.label));
  const kb=el('div','box'),g=el('div','pskpi');
  const cell=(k,v,bad)=>{const c=el('div','pscell');c.appendChild(el('div','k',k));c.appendChild(el('div','v'+(bad?' bad':''),v));g.appendChild(c)};
  cell('Godziny pracy',S.n?dur(S.total):'–');
  cell('Dniówki',S.n?S.n+(S.open?' (w tym trwająca)':''):'0');
  cell('Średnia dniówka',S.n?dur(S.total/S.n):'–');
  cell('Najdłuższa dniówka',S.n?dur(S.max):'–');
  cell('Urlop',S.leaveDays?lvTxt(S.leaveDays):'–');
  cell('Przekroczenia',String(S.exceed),S.exceed>0);
  cell('Skrócone odpoczynki dzienne',String(S.dShort));
  cell('Odpoczynki tygodniowe',(S.wReg+S.wShort)?S.wReg+' regularne, '+S.wShort+' skrócone':'–');
  kb.appendChild(g);
  if(S.brkUnknown)kb.appendChild(el('div','note2','Dniówki z pauzą 9 h bez podanych godzin pauzy mają godziny razem z pauzą ('+S.brkUnknown+').'));
  body.appendChild(kb);
  if(psMode==='year'){
    const y=new Date(R.from).getFullYear(),t=el('div','box');
    t.appendChild(el('h3',null,'Miesiące'));
    const th=el('div','pstr pstrh');
    ['Miesiąc','Dniówki','Godziny','Urlop'].forEach(x=>th.appendChild(el('span',null,x)));
    t.appendChild(th);
    for(let m=0;m<12;m++){
      const f=new Date(y,m,1).getTime(),M=statPeriod(f,new Date(y,m+1,1).getTime());
      const r=el('div','pstr');
      [psCap(PS_MN[m]),M.n?String(M.n):'–',M.n?dur(M.total):'–',M.leaveDays?lvTxt(M.leaveDays):'–'].forEach(x=>r.appendChild(el('span',null,x)));
      r.onclick=()=>{psMode='month';psRef=f;psRefresh()};
      t.appendChild(r);
    }
    body.appendChild(t);
  }
  const grid=el('div','psgrid');
  [['Miejsca rozpoczęcia','sp'],['Miejsca rozładunku','unl'],['Pojazdy','veh'],['Naczepy','trl']].forEach(a=>{
    const b=el('div','box');
    b.appendChild(el('h3',null,a[0]));
    const L=topList(S[a[1]]);
    if(!L.length)b.appendChild(el('div','l3','Brak danych w tym okresie'));
    const mx=L.length?L[0][1]:1;
    L.forEach(x=>{
      const r=el('div','psrk'),bar=el('span','psb'),i=el('i');
      i.style.width=Math.max(4,x[1]/mx*100)+'%';
      bar.appendChild(i);
      r.appendChild(el('span','psn',x[0]));
      r.appendChild(bar);
      r.appendChild(el('span','psc',x[1]+'×'));
      b.appendChild(r);
    });
    grid.appendChild(b);
  });
  body.appendChild(grid);
}
document.querySelectorAll('#psSeg button').forEach(b=>{b.onclick=()=>{psMode=b.dataset.m;psRefresh()}});
$('psPrev').onclick=()=>psStep(-1);
$('psNext').onclick=()=>psStep(1);
$('psToday').onclick=()=>{psRef=Date.now();psRefresh()};
$('tSum').onclick=()=>{show('sum');psRefresh()};
