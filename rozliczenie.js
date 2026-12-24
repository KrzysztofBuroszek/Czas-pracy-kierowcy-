/* Rozliczenie miesieczne: stawki, dodatki i wyliczenie.
   Kwoty NIE sa zapisane w kodzie - uzytkownik wpisuje je w aplikacji (data.pay).
   data.pay = {months:{'2026-11':{at,items:[{id,kind,name,amt,mode,norm,sp}]}}, extras:[{id,name,amt}], xat} */
let payRef=new Date(new Date().getFullYear(),new Date().getMonth(),1),payEd=null;
const PAY_SP={all:'wszystkie starty',gz:'start: Gorzyczki',other:'start: poza Gorzyczkami'};

function payKey(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)}
function zl(v){return v.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'})+' zł'}
function round2(v){return Math.round((v+Number.EPSILON)*100)/100}

/* Miesiac bez wlasnych stawek przejmuje je z ostatniego wczesniejszego. */
function payConfig(key){
  const k=Object.keys(data.pay.months).filter(m=>m<=key).sort().pop();
  return{from:k||null,items:k?data.pay.months[k].items:[]};
}
function payMatch(sp,e){
  if(sp==='all')return true;
  const p=(e.sp||'').trim().toLowerCase();
  if(!p)return false;
  return sp==='gz'?p==='gorzyczki':p!=='gorzyczki';
}
function payCalc(ref){
  const from=ref.getTime(),to=new Date(ref.getFullYear(),ref.getMonth()+1,1).getTime();
  const es=data.entries.filter(e=>{const s=new Date(e.start).getTime();return s>=from&&s<to});
  const cfg=payConfig(payKey(ref));
  const lines=cfg.items.map(it=>{
    const n=es.filter(e=>payMatch(it.sp,e)).length;
    const sum=it.mode==='prop'?round2(it.amt*Math.min(n,it.norm)/it.norm):it.amt;
    return{it:it,n:n,sum:sum};
  });
  const total=round2(lines.reduce((s,l)=>s+l.sum,0));
  const missing=cfg.items.some(it=>it.sp!=='all')?es.filter(e=>!(e.sp||'').trim()):[];
  return{es:es,cfg:cfg,lines:lines,total:total,per:es.length?round2(total/es.length):null,missing:missing};
}
function payDesc(it){
  return zl(it.amt)+' · '+(it.mode==='prop'?'proporcjonalnie, norma '+it.norm+' dni':'pełna kwota')+' · '+PAY_SP[it.sp];
}
function payRow(title,sub,fn){
  const r=el('button','dayrow');
  r.appendChild(el('div','v',title));
  r.appendChild(el('div','k',sub));
  r.onclick=fn;
  return r;
}
function renderPay(){
  const box=$('payBox');
  if(!box)return;
  box.textContent='';
  const key=payKey(payRef),R=payCalc(payRef);
  $('payLbl').textContent=exCap(PS_MN[payRef.getMonth()])+' '+payRef.getFullYear();
  if(R.cfg.from&&R.cfg.from!==key)box.appendChild(el('div','note2','Stawki przejęte z '+R.cfg.from.slice(5)+'.'+R.cfg.from.slice(0,4)+'. Zmiana zapisze się od tego miesiąca.'));
  [['pay','Wypłata','+ Wypłata'],['month','Dodatki miesięczne','+ Dodatek miesięczny']].forEach(g=>{
    box.appendChild(el('h3','sub',g[1]));
    R.lines.filter(l=>l.it.kind===g[0]).forEach(l=>box.appendChild(payRow(l.it.name+': '+zl(l.sum),payDesc(l.it)+' · dniówek: '+l.n,()=>openPay(g[0],l.it))));
    const b=el('button','mini',g[2]);
    b.onclick=()=>openPay(g[0],null);
    box.appendChild(b);
  });
  box.appendChild(el('h3','sub','Lista dodatków do dniówki'));
  data.pay.extras.forEach(x=>box.appendChild(payRow(x.name,zl(x.amt),()=>openPay('extra',x))));
  const add=el('button','mini','+ Dodatek do listy');
  add.onclick=()=>openPay('extra',null);
  box.appendChild(add);

  box.appendChild(el('h3','sub','Wyliczenie za miesiąc'));
  box.appendChild(kv('Dniówki (zakończone)',String(R.es.length)));
  box.appendChild(kv('Razem',R.lines.length?zl(R.total):'brak stawek'));
  box.appendChild(kv('Realnie za dniówkę',R.lines.length&&R.per!==null?zl(R.per):'–'));
  if(R.missing.length)box.appendChild(el('div','warnline','⚠ Brak miejsca startu (uzupełnij w Historii): '+R.missing.map(e=>fmtDay(e.start)).join(', ')));
}

function openPay(kind,item){
  payEd={kind:kind,id:item?item.id:null,month:payKey(payRef)};
  const full=kind!=='extra';
  $('pyTitle').textContent=(item?'Edytuj: ':'Nowa pozycja: ')+(kind==='pay'?'wypłata':kind==='month'?'dodatek miesięczny':'dodatek do listy');
  $('pyName').value=item?item.name:'';
  $('pyAmt').value=item?String(item.amt).replace('.',','):'';
  $('pyMode').value=item&&item.mode?item.mode:'full';
  $('pyNorm').value=item&&item.norm?item.norm:'';
  $('pySp').value=item&&item.sp?item.sp:'all';
  $('pyFull').style.display=full?'block':'none';
  $('pyDel').style.display=item?'block':'none';
  $('pyMsg').textContent='';
  payModeBox();
  $('py').classList.add('show');
}
function payModeBox(){$('pyNormBox').style.display=$('pyMode').value==='prop'?'block':'none'}
function closePay(){$('py').classList.remove('show');payEd=null}
/* Zwraca pozycje miesiaca do edycji (tworzy wlasna kopie, jesli byla przejeta). */
function payOwn(key){
  const items=payConfig(key).items.map(x=>Object.assign({},x));
  const m={at:Date.now(),items:items};
  data.pay.months[key]=m;
  return m;
}
function payStore(item){
  if(payEd.kind==='extra'){
    const L=data.pay.extras,i=L.findIndex(x=>x.id===payEd.id);
    if(!item){if(i>=0)L.splice(i,1)}else if(i>=0)L[i]=item;else L.push(item);
    data.pay.xat=Date.now();
  }else{
    const L=payOwn(payEd.month).items,i=L.findIndex(x=>x.id===payEd.id);
    if(!item){if(i>=0)L.splice(i,1)}else if(i>=0)L[i]=item;else L.push(item);
  }
  save();closePay();renderPay();
}
$('pySave').onclick=()=>{
  const err=t=>{$('pyMsg').textContent=t};
  const name=$('pyName').value.trim().slice(0,60);
  const raw=$('pyAmt').value.replace(/\s/g,'').replace(',','.');
  if(!name){err('Wpisz nazwę.');return}
  if(!/^\d+(\.\d{1,2})?$/.test(raw)){err('Wpisz kwotę, np. 3000 albo 150,50.');return}
  const item={id:payEd.id||uid(),name:name,amt:Number(raw)};
  if(payEd.kind!=='extra'){
    item.kind=payEd.kind;item.mode=$('pyMode').value;item.sp=$('pySp').value;
    if(item.mode==='prop'){
      const n=Number($('pyNorm').value);
      if(!Number.isInteger(n)||n<1||n>31){err('Norma dni: liczba od 1 do 31.');return}
      item.norm=n;
    }
  }
  payStore(item);
};
$('pyDel').onclick=()=>ask('Usunąć tę pozycję?',()=>payStore(null));
$('pyCancel').onclick=closePay;
$('pyMode').onchange=payModeBox;
$('payPrev').onclick=()=>{payRef=new Date(payRef.getFullYear(),payRef.getMonth()-1,1);renderPay()};
$('payNext').onclick=()=>{payRef=new Date(payRef.getFullYear(),payRef.getMonth()+1,1);renderPay()};
