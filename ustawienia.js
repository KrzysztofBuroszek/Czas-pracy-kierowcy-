/* ===== KOLORY: zmieniaj tylko tutaj (kod hex) =====
   BASES   - tlo: Ciemny / Jasny (reszta kolorow jest w style.css, bloki :root)
   ACCENTS - kolor akcentu; d = w trybie ciemnym, j = w jasnym, t = kolor tekstu na akcencie
   Nowy akcent = jedna linijka w ACCENTS. */
const BASES=[
  {id:'ciemny',name:'Ciemny',bg:'#000000',card:'#1c1c1e'},
  {id:'jasny',name:'Jasny',bg:'#f2f2f7',card:'#ffffff'}
];
const ACCENTS=[
  {id:'domyslny',name:'Domyślny',d:'#f2f2f7',j:'#1c1c1e',dt:'#000000',jt:'#ffffff'},
  {id:'niebieski',name:'Niebieski',d:'#0a84ff',j:'#007aff',dt:'#ffffff',jt:'#ffffff'},
  {id:'zielony',name:'Zielony',d:'#30d158',j:'#248a3d',dt:'#000000',jt:'#ffffff'},
  {id:'szary',name:'Szary',d:'#8e8e93',j:'#6c6c70',dt:'#000000',jt:'#ffffff'}
];
const THEME_KEY='cp_theme',ACC_KEY='cp_acc';
function stored(k,def,list){
  try{const v=localStorage.getItem(k);return list.some(x=>x.id===v)?v:def}catch(e){return def}
}
function store(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function applyLook(persist){
  const b=BASES.find(x=>x.id===(document.documentElement.dataset.theme))||BASES[0];
  const a=ACCENTS.find(x=>x.id===document.documentElement.dataset.acc)||ACCENTS[0];
  const dark=b.id!=='jasny';
  const st=document.documentElement.style;
  st.setProperty('--acc',dark?a.d:a.j);
  st.setProperty('--acct',dark?a.dt:a.jt);
  const cs=document.querySelector("meta[name='color-scheme']");
  if(cs)cs.content=dark?'dark':'light';
  const tc=document.querySelector("meta[name='theme-color']");
  if(tc)tc.content=b.bg;
  if(persist){store(THEME_KEY,b.id);store(ACC_KEY,a.id)}
  renderThemeChips();
}
function setBase(id){document.documentElement.dataset.theme=id;applyLook(true)}
function setAcc(id){document.documentElement.dataset.acc=id;applyLook(true)}
function chipRow(boxId,list,cur,onPick,paint){
  const box=$(boxId);
  if(!box)return;
  box.textContent='';
  list.forEach(t=>{
    const b=el('button','chip'+(t.id===cur?' on':''));
    const sw=el('i',null);
    sw.style.background=paint(t);
    b.appendChild(sw);
    b.appendChild(document.createTextNode(t.name));
    b.onclick=()=>onPick(t.id);
    box.appendChild(b);
  });
}
function renderThemeChips(){
  const root=document.documentElement,dark=root.dataset.theme!=='jasny';
  chipRow('thChips',BASES,root.dataset.theme||'ciemny',setBase,t=>'linear-gradient(90deg,'+t.bg+' 50%,'+t.card+' 50%)');
  chipRow('acChips',ACCENTS,root.dataset.acc||'domyslny',setAcc,t=>dark?t.d:t.j);
}
$('cloudSt').onclick=openSettings;
document.documentElement.dataset.theme=stored(THEME_KEY,'ciemny',BASES);
document.documentElement.dataset.acc=stored(ACC_KEY,'domyslny',ACCENTS);
applyLook(false);
