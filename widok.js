let wvMon=null;
function wvMonday(d){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function wvHm(ms){const m=Math.round(ms/60000);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')}
function wvLeave(d){const s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return (data.leaves||[]).some(l=>s>=l.from&&s<=l.to)}
function renderView(){
  const box=$('viewBox');box.textContent='';
  if(!wvMon)wvMon=wvMonday(new Date());
  const mon=new Date(wvMon),end=new Date(mon);end.setDate(end.getDate()+7);
  const WD=['nd','pn','wt','śr','cz','pt','so'],MN=['sty','lut','mar','kwi','maj','cze','lip','sie','wrz','paź','lis','gru'];
  const L=data.entries.map(e=>({id:e.id,s:new Date(e.start).getTime(),e:new Date(e.end).getTime(),brk:!!e.brk,bs:e.bs?new Date(e.bs).getTime():0,be:e.be?new Date(e.be).getTime():0}));
  if(data.open)L.push({id:null,s:new Date(data.open).getTime(),e:Date.now()});
  L.sort((a,b)=>a.s-b.s);
  const last=new Date(end);last.setDate(last.getDate()-1);
  const hd=el('div','wvh');
  const cy=new Date().getFullYear();
  hd.appendChild(el('b',null,'Tydzień '+mon.getDate()+(mon.getMonth()!==last.getMonth()?' '+MN[mon.getMonth()]:'')+(mon.getFullYear()!==last.getFullYear()?' '+mon.getFullYear():'')+' – '+last.getDate()+' '+MN[last.getMonth()]+(last.getFullYear()!==cy||mon.getFullYear()!==cy?' '+last.getFullYear():'')));
  const nav=el('div','wvnav');
  const bp=el('button',null,'‹'),bt=el('button',null,'Dziś'),bn=el('button',null,'›');
  bp.onclick=()=>{wvMon.setDate(wvMon.getDate()-7);renderView()};
  bn.onclick=()=>{wvMon.setDate(wvMon.getDate()+7);renderView()};
  bt.onclick=()=>{wvMon=wvMonday(new Date());renderView()};
  nav.appendChild(bp);nav.appendChild(bt);nav.appendChild(bn);hd.appendChild(nav);box.appendChild(hd);
  box.appendChild(el('div','wvpt','Praca na osi doby: zielony zwykła dniówka, żółty powyżej 13 h, czerwony powyżej 15 h, niebieski urlop. Dotknij dnia, aby otworzyć wpis.'));
  const ax=el('div','wvax');ax.appendChild(el('div'));
  const ah=el('div');['0','6','12','18','24'].forEach(t=>ah.appendChild(el('span',null,t)));
  ax.appendChild(ah);ax.appendChild(el('div'));box.appendChild(ax);
  let tot=0,brkUnknown=false;
  for(let i=0;i<7;i++){
    const d0=new Date(mon);d0.setDate(d0.getDate()+i);d0.setHours(0,0,0,0);
    const d1=new Date(d0);d1.setDate(d1.getDate()+1);
    const a0=d0.getTime(),a1=d1.getTime();
    let t=0,hit=null;
    const row=el('div','wvrow');
    const lab=el('div','wvdl');lab.appendChild(el('b',null,WD[d0.getDay()]));lab.appendChild(document.createTextNode(d0.getDate()+'.'+(d0.getMonth()+1)));
    row.appendChild(lab);
    const trk=el('div','wvtrk');
    [25,50,75].forEach(p=>{const t2=el('i','wvt');t2.style.left=p+'%';trk.appendChild(t2)});
    const lv=wvLeave(d0);
    if(lv){const s=el('div','wvseg lv');s.style.left='0';s.style.width='100%';trk.appendChild(s)}
    L.forEach(e=>{
      const a=Math.max(e.s,a0),b=Math.min(e.e,a1);
      if(b>a){
        t+=b-a;if(!hit&&e.id)hit=e.id;
        const pz=(e.bs&&e.be&&e.be>e.bs)?(e.be-e.bs):(e.brk?9*H:0);
        const h=((e.e-e.s)-pz)/H,s=el('div','wvseg'+(h>15?' x':h>13?' l':'')+((e.brk&&!(e.bs&&e.be))?' pb':''));
        s.style.left=((a-a0)/(a1-a0)*100)+'%';s.style.width=((b-a)/(a1-a0)*100)+'%';
        trk.appendChild(s);
        if(e.bs&&e.be&&e.be>e.bs){
          const p0=Math.max(e.bs,a0),p1=Math.min(e.be,a1);
          if(p1>p0){
            t-=p1-p0;
            const q=el('div','wvseg pz');
            q.style.left=((p0-a0)/(a1-a0)*100)+'%';q.style.width=((p1-p0)/(a1-a0)*100)+'%';
            trk.appendChild(q);
          }
        }
        if(e.brk&&!(e.bs&&e.be))brkUnknown=true;
      }
    });
    tot+=t;
    row.appendChild(trk);
    row.appendChild(el('div','wvhv',t?wvHm(t):lv?'urlop':'–'));
    if(hit)row.onclick=()=>openEditor(hit);
    box.appendChild(row);
  }
  let rest=0;
  for(let i=1;i<L.length;i++){if(L[i].s>=mon.getTime()&&L[i].s<end.getTime()+D)rest=Math.max(rest,L[i].s-L[i-1].e)}
  const sr=el('div','wvsum');
  [['Razem w tygodniu',wvHm(tot)],['Najdłuższy odpoczynek',rest?wvHm(rest):'–']].forEach(a=>{
    const b=el('div','box');b.appendChild(el('div','k',a[0]));b.appendChild(el('div','v',a[1]));sr.appendChild(b);
  });
  box.appendChild(sr);
  box.appendChild(el('div','wvpt','Szary pasek w kratkę z ramką: pauza w środku dniówki (nie wlicza się do godzin).'+(brkUnknown?' Dniówki w kratkę mają pauzę 9 h bez podanych godzin, więc ich godziny zawierają pauzę. Uzupełnij je w edycji wpisu (Pauza od, Pauza do), a pauza pojawi się na osi.':'')));
}
