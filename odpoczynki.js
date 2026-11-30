const KL={wr:'odpoczynek tygodniowy regularny',ws:'odpoczynek tygodniowy skrócony',dr:'odpoczynek dzienny regularny',ds:'odpoczynek dzienny skrócony',dc:'odpoczynek dzienny (załoga dwuosobowa)',dv:'odpoczynek dzienny rozpoczęty za późno',x:'krótszy niż 9 h, do sprawdzenia'};
function gl(g){
  if(g.h>=24){
    if(g.des)return KL[g.k]+' · uznany za tygodniowy'+(g.forced==='W'?' (ręcznie)':'');
    return 'dodatkowe wolne, nie liczone jako tygodniowy'+(g.forced==='X'?' (ręcznie)':'');
  }
  return KL[g.k];
}

function overlaps(s,e,ignoreId){
  const S=new Date(s).getTime(),E=new Date(e).getTime();
  const res=data.entries.filter(x=>x.id!==ignoreId&&S<new Date(x.end).getTime()&&E>new Date(x.start).getTime());
  if(data.open&&E>new Date(data.open).getTime())res.push({open:true});
  return res;
}
function overlapSet(){
  const set=new Set();
  data.entries.forEach(x=>{if(overlaps(x.start,x.end,x.id).length)set.add(x.id)});
  return set;
}

function analyze(){
  const now=Date.now();
  const es=data.entries.map(x=>({id:x.id,s:+new Date(x.start),e:+new Date(x.end),crew:x.crew,brk:x.brk,nt:x.nt})).sort((a,b)=>a.s-b.s);
  const os=data.open?+new Date(data.open):null;
  const F=[],L=[],gaps=[];
  let prev=null;
  es.forEach(x=>{
    const len=x.e-x.s,dh=len/H;
    if(!x.brk&&dh>21&&x.crew==='double')F.push({sev:'exceed',date:new Date(x.e),ref:x.id,text:'Dniówka dłuższa niż 21 h (załoga dwuosobowa): '+dur(len)});
    else if(!x.brk&&dh>15&&x.crew==='single')F.push({sev:'exceed',date:new Date(x.e),ref:x.id,text:'Dniówka dłuższa niż 15 h (jeden kierowca): '+dur(len)});
    else if(!x.brk&&dh>15&&!x.crew)F.push({sev:'check',date:new Date(x.e),ref:x.id,act:'crew',text:'Dniówka dłuższa niż 15 h: '+dur(len)+'. Uzupełnij, czy była załoga dwuosobowa'});
    if(x.nt){
      const dd=fmtDay(new Date(x.e).toISOString());
      if(x.nt.x10)F.push({sev:'exceed',date:new Date(x.e),ref:x.id,text:'Przekroczono 10 godzin jazdy ('+dd+')'});
      if(x.nt.viol)F.push({sev:'exceed',date:new Date(x.e),ref:x.id,text:'Przekroczenie: '+(x.nt.txt||'bez opisu')+' ('+dd+')'});
    }
    if(prev&&x.s>=prev.e)gaps.push({afterId:prev.id,s:prev.e,e:x.s,crew:prev.crew,len:prev.len});
    if(!prev||x.e>prev.e)prev={e:x.e,id:x.id,crew:x.crew,len:len};
  });
  if(os!==null&&prev&&os>=prev.e)gaps.push({afterId:prev.id,s:prev.e,e:os,crew:prev.crew,len:prev.len});
  let ongoing=null;
  if(os===null&&prev&&now>prev.e){ongoing={afterId:prev.id,s:prev.e,e:now,crew:prev.crew,len:prev.len,ongoing:true};gaps.push(ongoing)}

  let anchor=es.length?es[0].s:(os!==null?os:null);
  gaps.forEach(g=>{
    g.h=(g.e-g.s)/H;
    g.anchor=anchor;
    g.forced=g.h>=24?(data.wk[gkey(g)]||null):null;
    if(g.h>=24)g.k=g.h>=45?'wr':'ws';
    else if(g.h>=9){
      if(g.crew==='double')g.k='dc';
      else{
        const p=Math.min(g.e,anchor+D)-g.s;
        g.portion=p/H;
        g.k=p>=11*H?'dr':p>=9*H?'ds':'dv';
      }
    }else g.k='x';
    if(!g.ongoing&&g.h>=9)anchor=g.e;
  });
  const curAnchor=anchor;
  const firstStart=es.length?es[0].s:null;

  const cand=gaps.filter(g=>g.h>=24&&g.forced!=='X');
  let lastW=null,lastDes=null,rest=cand.slice();
  while(rest.length){
    const limit=(lastW===null?firstStart:lastW)+6*D;
    const elig=rest.filter(c=>c.s<=limit);
    let pick;
    if(elig.length){
      const forced=elig.filter(c=>c.forced==='W');
      const pool=forced.length?[forced[0]]:elig;
      pick=pool.reduce((a,b)=>rankW(b)>rankW(a)?b:a);
    }else{
      pick=rest[0];
      if(lastW!==null)F.push({sev:'exceed',date:new Date(limit),ref:pick.afterId,text:'Odpoczynek tygodniowy rozpoczęty po terminie (najpóźniej '+fm(limit)+')'});
    }
    pick.des=true;
    lastW=pick.e;lastDes=pick;
    rest=rest.filter(c=>c.s>pick.s);
  }
  gaps.forEach(g=>{if(g.h>=24&&!g.des)g.extra=true});

  let cnt=0;
  gaps.forEach(g=>{
    if(g.des){cnt=0;return}
    if(g.ongoing)return;
    if(g.k==='ds'){
      cnt++;
      if(cnt>3)F.push({sev:'exceed',date:new Date(g.e),ref:g.afterId,text:'Skrócony odpoczynek dzienny nr '+cnt+' między odpoczynkami tygodniowymi (limit: 3), '+dur(g.h*H)});
    }else if(g.k==='x'){
      F.push({sev:'check',date:new Date(g.e),ref:g.afterId,text:'Odstęp krótszy niż 9 h ('+dur(g.h*H)+'): do sprawdzenia, możliwy odpoczynek dzielony'});
    }else if(g.k==='dv'&&g.len<=15*H){
      F.push({sev:'exceed',date:new Date(g.e),ref:g.afterId,text:'Odpoczynek dzienny rozpoczęty za późno: w 24 godzinach od końca poprzedniego odpoczynku zmieściło się tylko '+dur(g.portion*H)});
    }
  });

  const lastEnd=prev?prev.e:null;
  const weeklyOngoing=!!(lastDes&&lastDes.ongoing);
  const deadline=(lastW!==null&&!weeklyOngoing)?lastW+6*D:null;
  if(deadline!==null&&((lastEnd!==null&&lastEnd>deadline)||(os!==null&&now>deadline))){
    F.push({sev:'exceed',date:new Date(deadline),ref:null,text:'Termin rozpoczęcia odpoczynku tygodniowego przekroczony (był '+fm(deadline)+')'});
  }

  const comps=[];
  gaps.forEach(g=>{
    if(g.des&&g.k==='ws'&&!g.ongoing){
      const wd=new Date(wkStart(g.s));wd.setDate(wd.getDate()+28);
      comps.push({key:gkey(g),from:g.s,end:g.e,h:g.h,c:45-g.h,deadline:wd.getTime(),status:'open',cand:null});
    }
  });
  const used=new Set();
  comps.forEach(c=>{
    if(data.comp&&data.comp[c.key]===true){c.status='done';return}
    const cd=(data.comp&&data.comp[c.key]===false)?null:gaps.find(g=>!g.ongoing&&!used.has(g)&&g.s>=c.end&&g.e<=c.deadline&&(g.des?g.h>=45+c.c:g.h>=9+c.c));
    if(cd){used.add(cd);c.cand=cd;c.status='done'}
    else if(now>c.deadline){
      c.status='late';
      F.push({sev:'exceed',date:new Date(c.deadline),ref:null,text:'Nieodebrana rekompensata '+dur(c.c*H)+' za skrócony odpoczynek tygodniowy z '+fmtDay(new Date(c.from).toISOString())});
    }
  });

  if(firstStart!==null){
    let W=wkStart(firstStart);if(W<firstStart)W=addDays(W,7);
    const dr=gaps.filter(g=>g.des);
    while(W<=now){
      const W1=addDays(W,7),W2=addDays(W,14);
      if(now>=W1){
        let tot=0,reg=0;
        dr.forEach(r=>{if(r.s<W2&&r.e>W){tot+=1+Math.floor((Math.min(r.e,W2)-Math.max(r.s,W))/(7*D));if(r.h>=45)reg++}});
        if(!(tot>=2&&reg>=1)){
          const per='Tygodnie '+fmtShort(new Date(W))+' – '+fmtShort(new Date(W2-1));
          if(now>=W2)F.push({sev:'exceed',date:new Date(W2-1),ref:null,text:per+': brak wymaganych odpoczynków tygodniowych (dwa regularne albo regularny i skrócony). Znalezione: regularne '+reg+', skrócone '+(tot-reg)});
          else L.push({sev:'check',text:per+': brakuje jeszcze '+(reg===0?'regularnego odpoczynku tygodniowego (45 h)':'drugiego odpoczynku tygodniowego (min. 24 h)')+'. Musi rozpocząć się najpóźniej w niedzielę '+fmtDate(new Date(W2-1))+((ongoing&&ongoing.des&&ongoing.h<45)?'. Trwający odpoczynek będzie regularny po osiągnięciu 45 h ('+fm(ongoing.s+45*3600000)+')':'')});
        }
      }
      W=W1;
    }
  }
  if(os!==null&&curAnchor!==null&&now>curAnchor+15*H&&!(data.cur&&data.cur.brk)){
    L.push({sev:'exceed',text:'Od końca ostatniego odpoczynku minęło ponad 15 godzin (od '+fm(curAnchor)+'). Odpoczynek dzienny powinien już trwać, chyba że to załoga dwuosobowa'});
  }

  return{gaps:gaps,findings:F,live:L,cnt:cnt,lastW:lastW,deadline:deadline,lastEnd:lastEnd,comps:comps,anchor:curAnchor,ongoing:ongoing,os:os,weeklyOngoing:weeklyOngoing};
}
