// Piques en las salas: el anfitrión reta, los demás se apuntan, todos llegan a la salida y arrancan
// juntos. Gana el menor tiempo y se lleva las apuestas. No hay árbitro: es para jugar entre amigos.
import {arsenal,pesos} from './arsenal.js'
import {tr} from './idioma.js'

// Puntos de control [x,z] sobre las calles del Chicó; el primero es la salida y el último la meta.
export const PISTAS=[
 {id:'parque',nombre:'Parque de la 93',puntos:[[95,-40],[95,-200],[320,-230],[189,-139],[120,1],[95,-40]]},
 {id:'larga',nombre:'La larga de la 93',puntos:[[-100,0],[-500,-2],[-272,-230],[-40,-230],[95,-80],[-45,0]]},
 {id:'chico',nombre:'Vuelta al Chicó',puntos:[[-45,0],[95,-60],[40,-230],[-90,-120],[-45,0]]}]
export const APUESTAS=[0,20000,50000,100000]
const RADIO=18,SALIDA=28,CONTEO=3,GRACIA=60,LIMITE=420,CLAVE='bogotown.piques'

export const reloj=t=>`${Math.floor(t/60)}:${(t%60).toFixed(1).padStart(4,'0')}`

export function piques({T,scene,p,altura,say,hud,enviar,yo,nombre,repintar,cerrarCelular}){
 // fase: 'reto' (juntándose en la salida), 'conteo', 'corriendo' o 'llegue' (esperando a los demás).
 let pique=null,elegida=PISTAS[0].id,apuesta=APUESTAS[1],antesX=0,antesZ=0,pintado=''
 let records={}
 try{records=JSON.parse(localStorage.getItem(CLAVE))||{}}catch{}
 const guardar=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(records))}catch{}}
 const pista=id=>PISTAS.find(q=>q.id===id)
 // Con reloj de pared: abrir el celular o pausar no detiene el cronómetro.
 const segundos=()=>(performance.now()-pique.desde)/1000-CONTEO

 const estilo=document.createElement('style')
 estilo.textContent=`#pique{position:absolute;left:50%;top:calc(var(--top) + 62px);transform:translateX(-50%);z-index:6;pointer-events:auto;text-align:center;
  background:#0b1518e6;border-radius:14px;padding:9px 14px;font-size:14px;font-weight:650;box-shadow:0 3px 13px #0006;max-width:min(440px,92vw)}
  #pique b{color:#ffdb61;font-variant-numeric:tabular-nums}#pique button,.piques button{margin:7px 3px 0;padding:6px 12px;border-radius:14px;border:0;cursor:pointer;font:700 13px system-ui;background:#4fc3ff;color:#06202c}
  #pique button.gris{background:#ffffff26;color:#fff}#pique .grande{font-size:44px;font-weight:900}
  .piques{margin-top:9px;border-top:1px solid #ffffff26;padding-top:7px}.piques select{width:100%;margin-top:5px;padding:6px;border-radius:9px;background:#0006;color:#fff;border:1px solid #ffffff40;font:inherit}
  @media(max-height:480px){#pique{top:calc(var(--top) + 46px);font-size:12px}}
  @media(max-aspect-ratio:1/1){#pique{top:auto;bottom:calc(var(--bot) + 235px);font-size:12px;width:max-content}}`
 document.head.appendChild(estilo)
 const tarjeta=document.createElement('div')
 tarjeta.id='pique';tarjeta.hidden=true
 tarjeta.addEventListener('pointerdown',e=>e.stopPropagation())
 hud.appendChild(tarjeta)

 // Columna de luz en el siguiente punto.
 const faro=new T.Mesh(new T.CylinderGeometry(2.5,2.5,40,20,1,true),new T.MeshBasicMaterial({color:0xffdb61,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide,fog:false}))
 faro.visible=false;scene.add(faro)

 const enVehiculo=()=>!!p.seat&&!p.seat.avion&&!p.seat.tm&&!p.seat.bus
 const objetivo=()=>{
  if(!pique||!pique.dentro||pique.fase==='llegue')return null
  const q=pista(pique.pista).puntos[pique.fase==='corriendo'?pique.paso:0]
  return {x:q[0],z:q[1]}
 }
 function cerrar(){pique=null;tarjeta.hidden=true;faro.visible=false;pintado='';repintar()}
 function devolver(){if(pique?.pagado){arsenal.sumar(pique.apuesta);pique.pagado=false}}

 function anotar(id,t,quien){
  const r=records[id]??={}
  if(!r.t||t<r.t){r.t=t;r.nombre=quien;guardar();return true}
  return false
 }

 function retar(){
  if(pique||!yo())return
  const id=Math.random().toString(36).slice(2,10)
  pique={id,pista:elegida,apuesta,anfitrion:yo(),quien:nombre(),fase:'reto',dentro:true,paso:0,t:0,
   corredores:new Map([[yo(),{nombre:nombre(),t:null}]])}
  enviar({t:'pique',paso:'reto',id,pista:elegida,apuesta})
  say(tr('Pique creado. Ve a la columna amarilla y dale a Arrancar.'));repintar();cerrarCelular?.()
 }
 function apuntarse(){
  if(!pique||pique.dentro||pique.fase!=='reto')return
  if(arsenal.plata<pique.apuesta){say(tr('No te alcanza para la apuesta'));return}
  pique.dentro=true;pique.corredores.set(yo(),{nombre:nombre(),t:null})
  enviar({t:'pique',paso:'voy',id:pique.id});pintado=''
  say(tr('Listo. Ve a la columna amarilla.'));cerrarCelular?.()
 }
 function salir(){
  if(!pique)return
  if(pique.dentro){
   // Antes de arrancar no se pierde nada; en carrera la apuesta se queda en el pozo.
   if(pique.fase==='reto'){pique.pagado=false;enviar({t:'pique',paso:pique.anfitrion===yo()?'cancela':'fuera',id:pique.id})}
   else if(pique.fase!=='llegue')enviar({t:'pique',paso:'fuera',id:pique.id})
  }
  cerrar()
 }
 const enSalida=()=>{const [x,z]=pista(pique.pista).puntos[0];return Math.hypot(p.x-x,p.z-z)<SALIDA}
 function arrancar(){
  if(!pique||pique.anfitrion!==yo()||pique.fase!=='reto')return
  if(!enVehiculo()||!enSalida()){say(tr('Súbete a un carro o moto y llega a la salida'));return}
  if(arsenal.plata<pique.apuesta){say(tr('No te alcanza para la apuesta'));return}
  const ids=[...pique.corredores.keys()]
  enviar({t:'pique',paso:'salida',id:pique.id,corredores:ids})
  largada(ids)
 }
 function largada(ids){
  if(!pique.dentro||!ids.includes(yo())){say(tr('El pique arrancó sin ti'));cerrar();return}
  for(const k of [...pique.corredores.keys()])if(!ids.includes(k))pique.corredores.delete(k)
  if(!enVehiculo()||!enSalida()||arsenal.plata<pique.apuesta){
   say(tr('No estabas en la salida: quedaste fuera del pique'));enviar({t:'pique',paso:'fuera',id:pique.id});cerrar();return
  }
  // Solo no hay contra quién apostar.
  if(ids.length<2)pique.apuesta=0
  if(pique.apuesta){arsenal.sumar(-pique.apuesta);pique.pagado=true}
  pique.pozo=pique.apuesta*ids.length
  pique.fase='conteo';pique.desde=performance.now();pique.t=0;pique.paso=1;antesX=p.x;antesZ=p.z;pintado=''
 }

 function liquidar(){
  const llegaron=[...pique.corredores].filter(([,c])=>c.t!==null).sort((a,b)=>a[1].t-b[1].t||(a[0]<b[0]?-1:1))
  if(!llegaron.length){devolver();say(tr('Nadie llegó a la meta'));cerrar();return}
  const [ganador,c]=llegaron[0]
  if(ganador===yo()){
   if(pique.pozo)arsenal.sumar(pique.pozo)
   say(pique.pozo?tr('¡Ganaste el pique! +{plata}',{plata:pesos(pique.pozo)}):tr('Terminaste en {tiempo}',{tiempo:reloj(c.t)}))
  }else say(tr('Ganó {nombre} en {tiempo}',{nombre:c.nombre,tiempo:reloj(c.t)}))
  pique.pagado=false;cerrar()
 }

 function recibir(m,quien){
  if(m.t!=='pique'||typeof m.id!=='string'||m.id.length>16)return
  if(m.paso==='reto'){
   if(!pista(m.pista)||!APUESTAS.includes(m.apuesta))return
   // Uno a la vez: si ya estoy en otro, ese reto se ignora.
   if(pique?.dentro)return
   pique={id:m.id,pista:m.pista,apuesta:m.apuesta,anfitrion:m.de,quien,fase:'reto',dentro:false,paso:0,t:0,
    corredores:new Map([[m.de,{nombre:quien,t:null}]])}
   say(tr('{nombre} te reta a un pique',{nombre:quien}));pintado='';repintar();return
  }
  if(!pique||m.id!==pique.id)return
  if(m.paso==='voy'&&pique.fase==='reto'){pique.corredores.set(m.de,{nombre:quien,t:null});pintado=''}
  else if(m.paso==='cancela'&&m.de===pique.anfitrion&&pique.fase==='reto'){say(tr('Cancelaron el pique'));cerrar()}
  else if(m.paso==='salida'&&m.de===pique.anfitrion&&pique.fase==='reto'&&Array.isArray(m.corredores)&&m.corredores.length<=16)largada(m.corredores)
  else if(m.paso==='fuera')fuera(m.de)
  else if(m.paso==='meta'&&Number.isFinite(m.tiempo)&&m.tiempo>5&&m.tiempo<LIMITE){
   const c=pique.corredores.get(m.de)
   if(!c||c.t!==null)return
   c.t=m.tiempo;pique.cierre??=performance.now()+GRACIA*1000
   if(anotar(pique.pista,m.tiempo,c.nombre))say(tr('Nuevo récord: {nombre} · {tiempo}',{nombre:c.nombre,tiempo:reloj(m.tiempo)}))
   pintado=''
  }
 }
 // Alguien se retiró o salió de la sala.
 function fuera(id){
  if(!pique)return
  if(pique.fase==='reto'){
   if(id===pique.anfitrion){say(tr('Cancelaron el pique'));cerrar();return}
   pique.corredores.delete(id)
  }else{const c=pique.corredores.get(id);if(c&&c.t===null)pique.corredores.delete(id)}
  pintado=''
 }

 function pintar(){
  const q=pista(pique.pista),yoSoy=pique.anfitrion===yo(),n=pique.corredores.size
  const datos=`${tr(q.nombre)} · ${pique.apuesta?pesos(pique.apuesta):tr('sin apuesta')}`
  let html
  if(pique.fase==='reto'){
   const listo=pique.dentro&&enVehiculo()&&enSalida()
   html=`🏁 ${datos} · ${tr('Corredores: {n}',{n})}<br>`+(!pique.dentro?`<button data-a="voy">${tr('Me apunto')} (Y)</button><button class="gris" data-a="salir">${tr('Paso')}</button>`:
    (listo?tr('Estás en la salida'):tr('Llega a la columna amarilla en carro o moto'))+'<br>'+(yoSoy?`<button data-a="arrancar">${tr('Arrancar')} (Y)</button>`:'')+`<button class="gris" data-a="salir">${tr('Retirarme')}</button>`)
  }else if(pique.fase==='conteo')html=`<span class="grande">${Math.max(1,Math.ceil(-segundos()))}</span>`
  else if(pique.fase==='corriendo'){
   const [x,z]=q.puntos[pique.paso]
   html=`🏁 <b>${reloj(pique.t)}</b> · ${tr('punto {i} de {n}',{i:pique.paso,n:q.puntos.length-1})} · ${Math.round(Math.hypot(p.x-x,p.z-z)/10)*10} m<br><button class="gris" data-a="salir">${tr('Retirarme')}</button>`
  }else html=`🏁 <b>${reloj(pique.corredores.get(yo())?.t??0)}</b> · ${tr('Esperando a los demás')}`
  if(html===pintado)return
  pintado=html;tarjeta.innerHTML=html;tarjeta.hidden=false
 }
 const hacer={voy:apuntarse,salir,arrancar}
 tarjeta.addEventListener('click',e=>{const a=e.target.dataset?.a;if(a)hacer[a]()})
 addEventListener('keydown',e=>{
  if(e.code!=='KeyY'||e.repeat||!pique||/INPUT|TEXTAREA/.test(document.activeElement?.tagName))return
  if(!pique.dentro)apuntarse();else arrancar()
 })

 function actualizar(){
  if(!pique)return
  if(pique.fase==='conteo'){
   // Quietos hasta que acabe el conteo.
   p.v=0
   if(segundos()>=0){pique.fase='corriendo';say(tr('¡Arranquen!'))}
  }else if(pique.fase!=='reto'){
   pique.t=segundos()
   // Viajar con el mapa o reaparecer en otro lado saca del pique.
   if(pique.fase==='corriendo'&&Math.hypot(p.x-antesX,p.z-antesZ)>60){say(tr('Saliste del pique'));salir();return}
   const q=pista(pique.pista).puntos
   if(pique.fase==='corriendo'&&enVehiculo()&&Math.hypot(p.x-q[pique.paso][0],p.z-q[pique.paso][1])<RADIO){
    pintado=''
    if(++pique.paso>=q.length){
     const tiempo=+pique.t.toFixed(2),c=pique.corredores.get(yo())
     c.t=tiempo;pique.fase='llegue';pique.cierre??=performance.now()+GRACIA*1000
     enviar({t:'pique',paso:'meta',id:pique.id,tiempo})
     const r=records[pique.pista]??={}
     if(!r.mio||tiempo<r.mio){r.mio=tiempo;guardar()}
     if(anotar(pique.pista,tiempo,c.nombre))say(tr('¡Récord de la pista! {tiempo}',{tiempo:reloj(tiempo)}))
    }
   }
   const todos=[...pique.corredores.values()].every(c=>c.t!==null)
   if(todos||performance.now()>pique.cierre||pique.t>LIMITE){liquidar();return}
  }
  antesX=p.x;antesZ=p.z
  const meta=objetivo()
  // Encima del punto la columna taparía la vista.
  faro.visible=!!meta&&Math.hypot(p.x-meta.x,p.z-meta.z)>9
  if(meta)faro.position.set(meta.x,altura(meta.x,meta.z)+20,meta.z)
  pintar()
 }

 // Sección del panel de la sala (la app de salas del celular).
 function vista(){
  const caja=document.createElement('div');caja.className='piques'
  const marca=r=>r?.t?tr('Récord {tiempo} · {nombre}',{tiempo:reloj(r.t),nombre:r.nombre}):tr('Sin récord todavía')
  caja.innerHTML=`<b>🏁 ${tr('Piques')}</b><select class="pista"></select><select class="apuesta"></select><small></small><button>${tr('Retar a la sala')}</button>`
  const [sp,sa]=caja.querySelectorAll('select'),nota=caja.querySelector('small'),boton=caja.querySelector('button')
  if(!sp||!sa)return caja
  for(const q of PISTAS){const o=document.createElement('option');o.value=q.id;o.textContent=tr(q.nombre);sp.appendChild(o)}
  for(const v of APUESTAS){const o=document.createElement('option');o.value=v;o.textContent=v?tr('Apuesta {plata}',{plata:pesos(v)}):tr('sin apuesta');sa.appendChild(o)}
  const anotado=()=>{const r=records[elegida];nota.textContent=marca(r)+(r?.mio?' · '+tr('Tu mejor {tiempo}',{tiempo:reloj(r.mio)}):'')}
  sp.value=elegida;sa.value=apuesta;anotado()
  sp.onchange=()=>{elegida=sp.value;anotado()}
  sa.onchange=()=>{apuesta=+sa.value}
  boton.disabled=!yo()||!!pique
  boton.onclick=retar
  return caja
 }

 return {
  recibir,actualizar,vista,fuera,
  // Al salir de la sala o perder la conexión se devuelve lo apostado.
  limpiar(){if(pique){devolver();cerrar()}},
  meta:objetivo
 }
}
