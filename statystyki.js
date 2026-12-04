function entriesIn(from,to){
  return data.entries.filter(e=>{const s=new Date(e.start).getTime();return s>=from&&s<to}).sort((a,b)=>new Date(a.start)-new Date(b.start));
}
function entNet(e){
  const len=new Date(e.end)-new Date(e.start);
  if(e.bs&&e.be){
    const p=new Date(e.be)-new Date(e.bs);
    if(p>0&&p<len)return{net:len-p,unk:false};
  }
  return{net:len,unk:!!e.brk};
}
function statPeriod(from,to,A){
  const S={n:0,total:0,max:0,leaveDays:0,brkUnknown:0,open:false,exceed:0,dShort:0,wReg:0,wShort:0,sp:{},unl:{},veh:{},trl:{}};
  const inc=(m,k)=>{k=k||'(brak)';const lk=k.toLowerCase(),ex=Object.keys(m).find(x=>x.toLowerCase()===lk)||k;m[ex]=(m[ex]||0)+1};
  entriesIn(from,to).forEach(e=>{
    const r=entNet(e);
    S.n++;S.total+=r.net;
    if(r.net>S.max)S.max=r.net;
    if(r.unk)S.brkUnknown++;
    inc(S.sp,e.sp);
    (e.unl&&e.unl.length?e.unl:['']).forEach(u=>inc(S.unl,u));
    inc(S.veh,e.veh);inc(S.trl,e.trl);
  });
  if(data.open){
    const s=new Date(data.open).getTime();
    if(s>=from&&s<to){const n=Date.now()-s;S.n++;S.total+=n;S.open=true;if(n>S.max)S.max=n}
  }
  const last=addDays(to,-1);
  S.leaveDays=(data.leaves||[]).reduce((a,l)=>a+lvDays(l,from,last),0);
  if(A){
    A.findings.forEach(f=>{
      if(f.sev!=='exceed')return;
      const t=+new Date(f.date);
      if(t>=from&&t<to)S.exceed++;
    });
    A.gaps.forEach(g=>{
      if(g.ongoing||g.s<from||g.s>=to)return;
      if(g.des){if(g.k==='wr')S.wReg++;else if(g.k==='ws')S.wShort++}
      else if(g.k==='ds')S.dShort++;
    });
  }
  return S;
}
function topList(m){
  return Object.keys(m).map(k=>[k,m[k]]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pl'));
}
