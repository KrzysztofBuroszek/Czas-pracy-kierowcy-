const KEY='czasPracyCE_v1';
const H=3600000,D=24*H;
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function load(){
  try{
    const d=JSON.parse(localStorage.getItem(KEY))||{};
    const L=d.lists||{};return{entries:(d.entries||[]).map(e=>e.id?e:{id:uid(),start:e.start,end:e.end}),open:d.open||null,comp:d.comp||{},wk:d.wk||{},lists:{veh:L.veh||[],trl:L.trl||[],plc:L.plc||[],chk:Array.isArray(L.chk)?L.chk:['Szyby zamknięte','Dach zamknięty']},cur:d.cur||null,checks:Array.isArray(d.checks)?d.checks:[],leaves:Array.isArray(d.leaves)?d.leaves:[]};
  }catch(e){return{entries:[],open:null,comp:{},wk:{},lists:{veh:[],trl:[],plc:[],chk:['Szyby zamknięte','Dach zamknięty']},cur:null,checks:[],leaves:[]}}
}
let data=load();
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
if(navigator.storage&&navigator.storage.persist){try{navigator.storage.persist()}catch(e){}}

function fmtDT(iso){return new Date(iso).toLocaleString('pl-PL',{weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})}
function fm(ms){return fmtDT(new Date(ms).toISOString())}
function fmtTime(iso){return new Date(iso).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})}
function fmtDay(iso){const x=new Date(iso),o={weekday:'short',day:'numeric',month:'numeric'};if(x.getFullYear()!==new Date().getFullYear())o.year='numeric';return x.toLocaleDateString('pl-PL',o)}
function fmtShort(d){const o={day:'numeric',month:'short'};if(d.getFullYear()!==new Date().getFullYear())o.year='numeric';return d.toLocaleDateString('pl-PL',o)}
function fmtShortN(d){return d.toLocaleDateString('pl-PL',{day:'numeric',month:'short'})}
function fmtDate(d){return d.toLocaleDateString('pl-PL')}
function old57(d){return new Date(d).getTime()<Date.now()-57*864e5}
function plus56(d){const x=new Date(d);x.setDate(x.getDate()+56);return x}
function sameDay(a,b){return new Date(a).toDateString()===new Date(b).toDateString()}
function dur(ms){const m=Math.round(ms/60000);return Math.floor(m/60)+' h '+pad(m%60)+' min'}
function toInput(iso){const d=new Date(iso);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
function fromInput(v){return new Date(v).toISOString()}
function weekStart(iso){const x=new Date(iso);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function wkStart(ms){return weekStart(new Date(ms).toISOString()).getTime()}
function addDays(ms,n){const x=new Date(ms);x.setDate(x.getDate()+n);return x.getTime()}
function gkey(g){return new Date(g.s).toISOString()}
function rankW(g){return (g.h>=45?1000:0)+g.h}

const LN={veh:'Pojazd',trl:'Naczepa',plc:'Miejsce',chk:'Pozycja'};
function cleanName(key,v){v=String(v||'').replace(/\s+/g,' ').trim().slice(0,60);return (key==='veh'||key==='trl')?v.toUpperCase():v}
function addToList(key,v){
  v=cleanName(key,v);if(!v)return '';
  const L=data.lists[key];
  const ex=L.find(x=>x.toLowerCase()===v.toLowerCase());
  if(ex)return ex;
  L.push(v);save();return v;
}
function sortedList(key){if(key==='chk')return data.lists.chk.slice();return data.lists[key].slice().sort((a,b)=>a.localeCompare(b,'pl',{numeric:true}))}
function lastEntry(){
  let b=null;
  data.entries.forEach(e=>{if(!b||new Date(e.end)>new Date(b.end))b=e});
  return b;
}
function lastUsed(field){
  const es=data.entries.slice().sort((a,b)=>new Date(b.end)-new Date(a.end));
  for(const e of es){if(e[field])return e[field]}
  return '';
}
function fmtPlaces(e){
  const parts=[];
  if(e.sp)parts.push(e.sp);
  (e.unl||[]).forEach(u=>{if(u)parts.push(u)});
  if(e.ep)parts.push(e.ep);
  return parts.join(' → ');
}
