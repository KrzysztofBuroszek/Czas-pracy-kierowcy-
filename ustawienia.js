const THEME_KEY='cp_theme';
const THEMES=[
  {id:'ciemny',name:'Ciemny',bg:'#000000',card:'#1c1c1e'},
  {id:'jasny',name:'Jasny',bg:'#f2f2f7',card:'#ffffff'},
  {id:'niebieski',name:'Niebieski',bg:'#07111f',card:'#101e33'},
  {id:'zielony',name:'Zielony',bg:'#07140d',card:'#10241a'},
  {id:'fioletowy',name:'Fioletowy',bg:'#120a1f',card:'#201433'}
];
function themeNow(){
  try{return localStorage.getItem(THEME_KEY)||'ciemny'}catch(e){return 'ciemny'}
}
function applyTheme(id,persist){
  const t=THEMES.find(x=>x.id===id)||THEMES[0];
  document.documentElement.dataset.theme=t.id;
  const cs=document.querySelector("meta[name='color-scheme']");
  if(cs)cs.content=t.id==='jasny'?'light':'dark';
  const tc=document.querySelector("meta[name='theme-color']");
  if(tc)tc.content=t.bg;
  if(persist){try{localStorage.setItem(THEME_KEY,t.id)}catch(e){}}
  renderThemeChips();
}
function renderThemeChips(){
  const box=$('thChips');
  if(!box)return;
  box.textContent='';
  const cur=document.documentElement.dataset.theme||'ciemny';
  THEMES.forEach(t=>{
    const b=el('button','chip'+(t.id===cur?' on':''));
    const sw=el('i',null);
    sw.style.background='linear-gradient(90deg,'+t.bg+' 50%,'+t.card+' 50%)';
    b.appendChild(sw);
    b.appendChild(document.createTextNode(t.name));
    b.onclick=()=>applyTheme(t.id,true);
    box.appendChild(b);
  });
}
$('cloudSt').onclick=openSettings;
applyTheme(themeNow(),false);
