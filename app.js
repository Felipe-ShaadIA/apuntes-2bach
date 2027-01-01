{
const $=i=>document.getElementById(i),KEY='apuntes-sesion-2',DIA='apuntes-dia';
const SUBS=[['filosofia','Filosofía','#c9b1ff'],['historia','Historia','#ffb27a'],['xeografia','Xeografía','#8fd694'],['empresa','Empresa','#ffd84d'],['ingles','Inglés','#ff9fb2'],['galego','Galego','#86ccff'],['castellano','Castellano','#ff8d7a'],['mates','Matemáticas','#7fdfd4'],['psicoloxia','Psicoloxía','#f2a6e8']];
const M=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),to64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
let items=[],docs={},open={},file=null,prompt=null,key=null,autor='';
// La contraseña no se guarda en ningún sitio: sirve para calcular la clave que descifra datos.json.
const load=async()=>file||(file=await(await fetch('datos.json')).json());
async function derive(p){const f=await load(),k=await crypto.subtle.importKey('raw',new TextEncoder().encode(norm(p).trim().replace(/\s+/g,' ')),'PBKDF2',false,['deriveBits']);
  return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64(f.sal),iterations:f.vueltas},k,256)}
async function decrypt(raw){const f=await load(),k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(f.iv)},k,b64(f.datos))))}
const ses=v=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(KEY));v?localStorage.setItem(KEY,JSON.stringify(v)):localStorage.removeItem(KEY)}catch(e){return null}};
const pdf=k=>Object.hasOwn(docs,k)&&/^p\d+$/.test(docs[k].p||'');
async function download(k,b){
  const old=b.textContent;b.disabled=true;b.textContent='Un momento…';let msg='';
  try{
    const r=await fetch(docs[k].p+'.bin');if(!r.ok)throw 0;
    const raw=new Uint8Array(await r.arrayBuffer()),c=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['decrypt']);
    const f=new File([await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},c,raw.slice(12))],docs[k].t.replace(/[^\p{L}\d ,-]/gu,'')+'.pdf',{type:'application/pdf'});
    const ios=/iPhone|iPad/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent);let done=false;
    if(ios&&navigator.canShare&&navigator.canShare({files:[f]}))try{await navigator.share({files:[f]});done=true}catch(e){done=e.name==='AbortError'}
    if(!done){const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
  }catch(e){msg='No se pudo, prueba otra vez'}
  b.disabled=false;b.textContent=msg||old;if(msg)setTimeout(()=>{b.textContent=old},3000)}
const body=x=>Object.hasOwn(docs,x.r)?norm(docs[x.r].h.replace(/<[^>]+>/g,'')):'';
const day=d=>{const p=String(d).split('-');return +p[2]+' '+(M[p[1]-1]||'')};
const li=(x,w)=>{const done=x.st==='listo',r=done&&Object.hasOwn(docs,x.r);
  return `<li><div><strong>${esc(x.n)}${recien.has(x.id)?' <mark>Nuevo</mark>':''}</strong><small>${w?esc(w)+' · ':''}${day(x.d)}</small></div>${r?`<a class="go" href="#${esc(x.r)}" aria-label="Leer ${esc(x.n)}">Leer</a>${pdf(x.r)?`<button class="ed" data-p="${esc(x.r)}" aria-label="Descargar el PDF de ${esc(x.n)}">PDF</button>`:''}`:`<span class="st">${done?'Listo, en breve aquí':'Haciéndolo'}</span>`}</li>`};
function reader(){
  const k=location.hash.slice(1),d=Object.hasOwn(docs,k)?docs[k]:null;
  document.querySelector('header').hidden=document.querySelector('footer').hidden=!!d;if(!d)return false;
  $('main').innerHTML=`<article class="read"><button class="ed" id="back">Volver a las asignaturas</button><h2>${esc(d.t)}</h2><p class="by">${esc(autor)}</p>${pdf(k)?`<p><button class="pri" data-p="${esc(k)}">Descargar PDF</button></p>`:''}<details class="toc"><summary>Índice</summary><div></div></details>${d.h}</article>`;
  const hs=[...$('main').querySelectorAll('h3,h4')],toc=$('main').querySelector('.toc');
  toc.lastElementChild.innerHTML=hs.map((h,i)=>`<button data-h="${i}" class="${h.tagName==='H4'?'s':''}">${esc(h.textContent)}</button>`).join('');
  toc.onclick=e=>{const b=e.target.closest('[data-h]');if(b)hs[b.dataset.h].scrollIntoView()};
  $('back').onclick=()=>{location.hash=''};return true}
function draw(){
  if(reader())return;
  const q=norm($('q').value.trim());
  if(q){const r=items.filter(x=>{const s=SUBS.find(s=>s[0]===x.s);return norm(x.n+' '+(s?s[1]:'')).includes(q)||body(x).includes(q)});
    $('main').innerHTML='<div class="in">'+(r.length?'<ul class="list">'+r.map(x=>li(x,SUBS.find(s=>s[0]===x.s)[1]+', '+x.t+'º trimestre')).join('')+'</ul>':'<p class="none">Eso todavía no lo tengo.</p>')+'</div>';return}
  $('main').innerHTML=SUBS.map(([k,n,c])=>{
    const tabs=[2,3].map(t=>{const a=items.filter(x=>x.s===k&&x.t===t),r=a.filter(x=>x.st==='listo').length;
      return `<button data-k="${k}" data-t="${t}" class="${a.length?'has':''}" aria-expanded="${open[k]===t}"><b>${t}º trim.</b>${r?r+(r>1?' listos':' listo'):a.length?'Haciéndolo':'Nada aún'}</button>`}).join('');
    const l=open[k]?items.filter(x=>x.s===k&&x.t===open[k]):0;
    return `<section><div class="sub" style="background:${c}"><div class="in"><h2>${n}</h2><div class="tabs">${tabs}</div></div></div>${l?`<div class="in">${l.length?'<ul class="list">'+l.map(x=>li(x)).join('')+'</ul>':`<p class="none">Todavía no tengo nada de ${n} en el ${open[k]}º trimestre.</p>`}</div>`:''}</section>`}).join('')}
// Apunta la entrada (nombre, clase y hora) en la hoja de Felipe, una vez al día por móvil. Se avisa en la pantalla de entrada.
let yo=null,reg=null,enviando=false;
async function apuntar(){
  if(!yo||!reg||enviando)return;const z=new Date(),m=[z.getFullYear(),z.getMonth()+1,z.getDate(),yo.n,yo.c].join('|');
  try{if(localStorage.getItem(DIA)===m)return}catch(e){}
  enviando=true;
  try{await fetch(reg.u,{method:'POST',mode:'no-cors',credentials:'omit',body:new URLSearchParams({[reg.n]:yo.n,[reg.c]:yo.c})});localStorage.setItem(DIA,m)}catch(e){}
  enviando=false}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){apuntar();refrescar()}});addEventListener('online',apuntar);
// Avisa de los apuntes que han salido desde la última vez que se entró en este móvil.
const VIS='apuntes-vistos',recien=new Set();let mirado=Date.now();
function avisar(primera){
  const listos=items.filter(x=>x.st==='listo');let v=null;try{v=JSON.parse(localStorage.getItem(VIS))}catch(e){}
  if(!Array.isArray(v))v=primera?listos.map(x=>x.id):['eco3','desc'];
  const nuevos=listos.filter(x=>!v.includes(x.id)),ok=()=>{try{localStorage.setItem(VIS,JSON.stringify(listos.map(x=>x.id)))}catch(e){}};
  if(!nuevos.length)return ok();
  nuevos.forEach(x=>{recien.add(x.id);open[x.s]=x.t});draw();
  $('nt').textContent=nuevos.length>1?'Hay '+nuevos.length+' apuntes nuevos':'Hay apuntes nuevos';
  $('nl').innerHTML=nuevos.map(x=>`<li><div><strong>${esc(x.n)}</strong><small>${esc((SUBS.find(s=>s[0]===x.s)||['',''])[1])}, ${+x.t}º trimestre</small></div>${Object.hasOwn(docs,x.r)?`<a class="go" href="#${esc(x.r)}" aria-label="Leer ${esc(x.n)}">Leer</a>`:''}</li>`).join('');
  $('nov').onclose=ok;if(!$('nov').open)$('nov').showModal()}
// Si la app se quedó abierta de fondo, al volver mira si hay algo nuevo.
async function refrescar(){
  if(!yo||Date.now()-mirado<60000)return;mirado=Date.now();
  try{const f=await(await fetch('datos.json')).json();if(!yo||f.iv===file.iv)return;const a=file;file=f;
    try{const d=await decrypt(key);if(!yo)return;items=d.items;docs=d.docs;reg=d.registro;if(!location.hash)draw();avisar(false)}catch(e){file=a}}catch(e){}}
function enter(d,s,primera){yo=s;reg=d.registro;apuntar();items=d.items;docs=d.docs;autor=d.autor||'';$('by').textContent=autor;key=b64(s.k);open={};items.forEach(x=>{if(x.t===2)open[x.s]=2});
  $('who').textContent=s.n+', clase '+s.c;$('hi').textContent='Bienvenido/a, '+s.n;$('login').hidden=true;$('app').hidden=false;draw();avisar(primera)}
function gate(m){$('app').hidden=true;$('login').hidden=false;$('err').textContent=m||''}
$('lf').onsubmit=async e=>{e.preventDefault();const n=$('ln').value.trim();if(!n)return;
  $('lb').disabled=true;$('err').textContent='Entrando…';
  try{await load()}catch(x){$('err').textContent='No hay conexión. Prueba otra vez.';$('lb').disabled=false;return}
  try{const raw=await derive($('lp').value),d=await decrypt(raw),s={n,c:$('lc').value,k:to64(raw)};ses(s);if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});$('lp').value='';$('err').textContent='';enter(d,s,true)}
  catch(x){$('err').textContent='La contraseña no es correcta.'}
  $('lb').disabled=false};
$('ls').onchange=e=>{$('lp').type=e.target.checked?'text':'password'};
$('q').oninput=draw;
$('main').addEventListener('click',e=>{const p=e.target.closest('[data-p]');if(p)return download(p.dataset.p,p);const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,t=+b.dataset.t;open[k]=open[k]===t?0:t;draw();document.querySelector(`[data-k="${k}"][data-t="${t}"]`).focus({preventScroll:true})});
addEventListener('hashchange',()=>{if(!$('app').hidden){draw();scrollTo(0,0)}});
$('nok').onclick=()=>$('nov').close();$('nl').onclick=e=>{if(e.target.closest('a'))$('nov').close()};
$('out').onclick=()=>{recien.clear();ses(null);yo=null;items=[];docs={};key=null;autor=$('by').textContent=$('hi').textContent='';$('main').textContent='';location.hash='';gate()};
const ins=document.querySelectorAll('[data-ins]'),hide=()=>ins.forEach(b=>b.hidden=true),ms=$('dlg').querySelectorAll('[data-m]');
const TIP={iphone:'Tiene que ser en Safari.',android:'Tiene que ser en Chrome.'};
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)hide();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});addEventListener('appinstalled',()=>{hide();$('dlg').close()});
function pick(m){ms.forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));$('vid').hidden=!m;$('tip').textContent=m?TIP[m]:'';$('now').hidden=!(m==='android'&&prompt);
  if(m){$('vid').src='guia-'+m+'.mp4';$('vid').play().catch(()=>{})}}
ins.forEach(b=>b.onclick=()=>{pick('');$('dlg').showModal()});
ms.forEach(b=>b.onclick=()=>pick(b.dataset.m));
$('now').onclick=()=>{if(prompt)prompt.prompt();prompt=null;$('now').hidden=true};
$('dlg').addEventListener('close',()=>$('vid').pause());
$('ok').onclick=()=>$('dlg').close();
(async()=>{const s=ses();let viejo=null;try{viejo=localStorage.getItem('apuntes-sesion');localStorage.removeItem('apuntes-sesion')}catch(e){}
  if(!s||!s.k)return gate(viejo?'Hay un cambio: lee el aviso y vuelve a entrar.':'');
  try{await load()}catch(e){return gate('No hay conexión. Prueba otra vez.')}
  try{enter(await decrypt(b64(s.k)),s)}catch(e){ses(null);gate('La contraseña ha cambiado. Escribe la nueva.')}})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
