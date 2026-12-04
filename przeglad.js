function renderImp(A,ib){
  const now=Date.now();
  ib.textContent='';
  const items=A.findings.filter(f=>f.sev!=='exceed'&&plus56(f.date)>now&&!old57(f.date)).sort((a,b)=>b.date-a.date);
  if(items.length||A.live.length){
    const b=el('div','box');
    b.appendChild(el('h3',null,'Na teraz i do sprawdzenia'));
    A.live.forEach(f=>{
      const d=el('div','imp '+f.sev);
      d.appendChild(el('b',null,f.text));
      d.appendChild(el('small',null,'Stan na teraz'));
      b.appendChild(d);
    });
    items.forEach(f=>{
      const d=el('div','imp '+f.sev);
      d.appendChild(el('b',null,f.text));
      d.appendChild(el('small',null,'Zdarzenie: '+fmtDate(f.date)+' · wygasa: '+fmtDate(plus56(f.date))));
      if(f.act==='crew'){d.appendChild(el('small',null,'Dotknij, aby odpowiedzieć'));d.style.cursor='pointer';d.onclick=()=>askCrew(f.ref)}
      b.appendChild(d);
    });
    ib.appendChild(b);
  }
}

function renderBadge(A){
  const now=Date.now();
  const cur=A.findings.filter(f=>plus56(f.date)>now&&!old57(f.date));
  const n=cur.length+A.live.length;
  const bad=A.live.some(f=>f.sev==='exceed')||cur.some(f=>f.sev==='exceed');
  const b=$('bdgViol');
  b.textContent=n?String(n):'';
  b.className='bdg'+(bad?'':' warn');
}

function renderRest(A,inf){
  const now=Date.now(),w=!!data.open;
  const tm=ms=>fm(ms)+(ms>now?' (za '+dur(ms-now)+')':' (minął)');
  inf.textContent='';
  inf.appendChild(el('h3',null,'Odpoczynek'));
  const addRow=(k,lines)=>{const r=el('div','kv');r.appendChild(el('div','k',k));lines.forEach(t=>r.appendChild(el('div','v2',t)));inf.appendChild(r)};
  const left=3-A.cnt;
  if(w&&A.anchor!==null){
    const t13=A.anchor+13*H,t15=A.anchor+15*H;
    const dl=['Regularny 11 h: zacznij najpóźniej '+tm(t13)];
    dl.push(left>0?'Skrócony 9 h: zacznij najpóźniej '+tm(t15)+' (wykorzystane '+A.cnt+' z 3)':'Skrócony 9 h: niedostępny, wykorzystane 3 z 3. Po '+fm(t13)+' odpoczynek byłby kolejnym skróconym');
    addRow('Odpoczynek dzienny (24 h liczone od '+fm(A.anchor)+')',dl);
    if(A.deadline!==null){
      const wl=['Zacznij najpóźniej '+tm(A.deadline)+': 45 h (albo min. 24 h, wtedy rekompensata)'];
      if(A.deadline<t15)wl.push('Termin wypada przed końcem doby: ten odpoczynek musi mieć co najmniej 24 h');
      addRow('Odpoczynek tygodniowy',wl);
    }else addRow('Odpoczynek tygodniowy',['Termin policzę po pierwszym zapisanym odpoczynku tygodniowym']);
  }else if(A.ongoing){
    const g=A.ongoing;
    if(g.h>=24){
      addRow('Odpoczynek tygodniowy',['Trwa: '+dur(g.e-g.s),g.h>=45?'Regularny (45 h) osiągnięty':'Regularny (45 h) osiągniesz '+tm(g.s+45*H)]);
      addRow('Odpoczynek dzienny',['Spełniony: odpoczynek trwa ponad 24 h']);
    }else{
      const canReg=A.anchor!==null&&g.s<=A.anchor+13*H;
      addRow('Odpoczynek dzienny',[
        left>0?'Skrócony 9 h: do '+tm(g.s+9*H):'Skrócony 9 h: limit 3 wykorzystany',
        canReg?'Regularny 11 h: do '+tm(g.s+11*H):'Regularny niedostępny: odpoczynek zaczął się po 13 h od końca poprzedniego, liczy się jako skrócony'
      ]);
      const wl=[];
      if(A.deadline!==null)wl.push('Zacznij najpóźniej '+tm(A.deadline));
      wl.push('Jeśli ma to być tygodniowy: skrócony 24 h do '+tm(g.s+24*H)+', regularny 45 h do '+tm(g.s+45*H));
      addRow('Odpoczynek tygodniowy',wl);
    }
  }else addRow('Odpoczynek',['Brak danych. Rozpocznij pracę, a policzę terminy.']);
  addRow('Skrócone odpoczynki dzienne',[A.cnt>3?'przekroczono ('+A.cnt+' z 3)':A.cnt+' z 3 wykorzystane, pozostało '+(3-A.cnt)]);
  const pend=A.comps.filter(c=>c.status==='open'||c.status==='maybe');
  addRow('Rekompensaty',[pend.length?pend.length+' do odebrania, najbliższy termin '+fmtDate(new Date(Math.min.apply(null,pend.map(c=>c.deadline))-1))+', łącznie '+dur(pend.reduce((s,c)=>s+c.c,0)*H):'Brak do odebrania']);
  inf.appendChild(el('div','note2','Liczone od ostatniego uznanego odpoczynku tygodniowego. Odpoczynek tygodniowy wybiera aplikacja (najdłuższy w oknie 6 × 24 h), w Historii możesz to zmienić.'));
}

function renderCurViol(A,box){
  box.textContent='';
  const now=Date.now();
  const cur=A.findings.filter(f=>f.sev==='exceed'&&plus56(f.date)>now&&!old57(f.date)).sort((a,b)=>b.date-a.date);
  const b=el('div','box');
  b.appendChild(el('h3',null,'Aktualne przekroczenia'));
  if(!cur.length)b.appendChild(el('div','l3','Brak aktualnych przekroczeń'));
  cur.forEach(f=>{
    const d=el('div','imp exceed');
    d.appendChild(el('b',null,f.text));
    d.appendChild(el('small',null,'Zdarzenie: '+fmtDate(f.date)+' · wygasa: '+fmtDate(plus56(f.date))));
    b.appendChild(d);
  });
  box.appendChild(b);
}
