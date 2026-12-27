// El celular (tecla N): banco, domicilios y cajeros. El banco presta según la conducta: trabajar,
// cumplir misiones y pagar a tiempo suben el puntaje ciudadano; las estrellas y los pagos atrasados lo bajan.
// Lo que está en la cuenta no lo cobra el hospital, pero para comprar hay que retirarlo en un cajero.
import {arsenal,pesos} from './arsenal.js'
import {COMIDAS} from './economia.js'
import {tr} from './idioma.js'

const CLAVE='bogotown.banco'
const PLAZO=30*60      // segundos de juego para pagar
const ENVIO=3000,DEMORA=20,ALCANCE=14,RETIRO=50000
const MENU=['tinto','frutas','parrilla','helados','obleas']
const acotar=n=>Math.max(0,Math.min(100,n))

// Las cuentas, sin interfaz (así se prueban).
export function cuenta(plata,almacen){
 let d={}
 try{d=JSON.parse(almacen.getItem(CLAVE))||{}}catch{}
 const e={puntos:d.puntos??50,ahorro:d.ahorro||0,deuda:d.deuda||0,plazo:d.plazo||0,compras:d.compras||0,desde:d.desde||0,prestado:d.prestado||0}
 const guardar=()=>{try{almacen.setItem(CLAVE,JSON.stringify(e))}catch{}}
 // Las compras cuentan para el cupo; lo que mueve el propio banco no.
 let antes=plata.plata,propio=false
 plata.alCambiar(()=>{
  if(!propio&&plata.plata<antes){e.compras+=antes-plata.plata;guardar()}
  antes=plata.plata
 })
 const mover=n=>{propio=true;plata.sumar(n);propio=false;antes=plata.plata}
 const c={
  e,guardar,
  conducta(n){e.puntos=acotar(e.puntos+n);guardar()},
  // Con menos de 20 puntos no prestan.
  cupo:()=>e.puntos<20?0:Math.round(((e.puntos/100)**2*2000000+Math.min(500000,e.compras*.1))/10000)*10000,
  libre:()=>Math.max(0,c.cupo()-e.deuda),
  // Del 20 % al 5 %, según el puntaje.
  interes:()=>Math.round(20-15*e.puntos/100),
  prestar(n){
   if(!(n>0)||n>c.libre())return false
   if(!e.deuda){e.plazo=PLAZO;e.desde=0;e.prestado=0}
   e.deuda+=Math.round(n*(1+c.interes()/100));e.prestado+=n
   mover(n);guardar();return true
  },
  // Paga con el efectivo y, si no alcanza, con lo de la cuenta.
  pagar(n=e.deuda){
   n=Math.min(n,e.deuda,Math.max(0,plata.plata)+e.ahorro)
   if(!(n>0))return 0
   const efectivo=Math.min(n,Math.max(0,plata.plata))
   mover(-efectivo);e.ahorro-=n-efectivo;e.deuda-=n
   if(!e.deuda){
    // Sólo suma un préstamo de verdad: pedir y devolver enseguida no da puntaje.
    if(e.desde>=300&&e.prestado>=100000)e.puntos=acotar(e.puntos+8)
    e.plazo=0
   }
   guardar();return n
  },
  consignar(n=plata.plata){
   n=Math.min(n,plata.plata)
   if(!(n>0))return 0
   mover(-n);e.ahorro+=n;guardar();return n
  },
  retirar(n){
   n=Math.min(n,e.ahorro)
   if(!(n>0))return 0
   e.ahorro-=n;mover(n);guardar();return n
  },
  // Pasa el tiempo de juego. Devuelve true cuando se vence el plazo.
  pasar(s){
   if(!e.deuda)return false
   e.plazo-=s;e.desde+=s
   if(e.plazo>0)return false
   e.plazo=PLAZO;e.puntos=acotar(e.puntos-10);e.deuda=Math.round(e.deuda*1.05);guardar();return true
  }
 }
 return c
}

export function banco({say,p,estrellas,activo,curar,vida,cajeros,marcar,liberar,alPagar}){
 const c=cuenta(arsenal,localStorage),{e}=c
 let pantalla='inicio',pedido=null,antes=0,limpio=0,sinGuardar=0
 const estilo=document.createElement('style')
 estilo.textContent=`#celular{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:16px;z-index:5;width:min(300px,calc(100vw - 32px));max-height:min(520px,calc(100dvh - 32px));
  display:flex;flex-direction:column;box-sizing:border-box;padding:14px;border-radius:32px;border:6px solid #05080a;background:#15212a;color:#fff;font:14px system-ui;box-shadow:0 20px 50px #000a;pointer-events:auto}
  #celular[hidden]{display:none}#celular header{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;font-weight:700}
  #celular .cuerpo{overflow:auto;display:flex;flex-direction:column;gap:8px;touch-action:pan-y}#celular button{border:0;border-radius:14px;padding:11px;background:#ffffff1c;color:#fff;font:600 14px system-ui;cursor:pointer}
  #celular button:disabled{opacity:.4;cursor:default}#celular .apps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#celular .apps button{display:grid;gap:4px;justify-items:center;font-size:12px}#celular .apps b{font-size:28px}
  #celular .tarjeta{padding:12px;border-radius:16px;background:#ffffff10}#celular .tarjeta big{display:block;font-size:24px;font-weight:800;color:#7dff9b}
  #celular .fila{display:flex;gap:6px}#celular .fila button{flex:1;padding:10px 4px}#celular small{opacity:.75}`
 document.head.appendChild(estilo)
 const caja=document.createElement('div');caja.id='celular';caja.hidden=true
 caja.setAttribute('role','dialog');caja.setAttribute('aria-label',tr('Celular'))
 caja.innerHTML='<header><button class="atras">‹</button><span></span><button class="salir">×</button></header><div class="cuerpo"></div>'
 document.body.appendChild(caja)
 const cuerpo=caja.querySelector('.cuerpo'),titulo=caja.querySelector('header span'),atras=caja.querySelector('.atras')
 const boton=document.createElement('button');boton.className='round';boton.id='abrirCelular';
 boton.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10.5 18.5h3"/></svg>';boton.setAttribute('aria-label',tr('Celular'))
 document.querySelector('#tools').prepend(boton)
 const cerrar=()=>{caja.hidden=true}
 const abrir=()=>{pantalla='inicio';caja.hidden=false;liberar?.();pintar()}
 boton.onclick=()=>caja.hidden?abrir():cerrar()
 caja.querySelector('.salir').onclick=cerrar
 atras.onclick=()=>{pantalla='inicio';pintar()}
 addEventListener('keydown',ev=>{
  if(ev.repeat||/INPUT|TEXTAREA/.test(ev.target?.tagName))return
  if(ev.code==='KeyN'&&(activo()||!caja.hidden))boton.onclick()
  else if(ev.code==='Escape'&&!caja.hidden){ev.stopImmediatePropagation();cerrar()}
 },true)

 const nodo=(clase,html)=>{const n=document.createElement('div');n.className=clase;n.innerHTML=html;cuerpo.append(n);return n}
 function accion(texto,al,puede=true,donde=cuerpo){
  const b=document.createElement('button');b.textContent=texto;b.disabled=!puede
  b.onclick=()=>{al();pintar()};donde.append(b);return b
 }
 const lejos=()=>cajeros().map(q=>({...q,d:Math.hypot(q.x-p.x,q.z-p.z)})).sort((a,b)=>a.d-b.d)
 const distancia=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
 const PANTALLAS={
  inicio(){
   const apps=nodo('apps','')
   for(const [id,icono,nombre] of [['banco','🏦','Banco'],['domicilios','🛵','Domicilios'],['cajeros','🏧','Cajeros']]){
    const b=accion('',()=>{pantalla=id},true,apps);b.innerHTML='<b>'+icono+'</b>';b.append(tr(nombre))
   }
  },
  banco(){
   nodo('tarjeta',`<small>${tr('En el banco')}</small><big>${pesos(e.ahorro)}</big><small>${tr('Efectivo')}: ${pesos(arsenal.plata)}</small>`)
   nodo('tarjeta',`<small>${tr('Puntaje ciudadano')}</small><big>${Math.round(e.puntos)} / 100</big><small>${tr('Cupo disponible')}: ${pesos(c.libre())} · ${tr('interés {n} %',{n:c.interes()})}</small>`)
   const libre=c.libre()
   if(libre>=10000){
    const fila=nodo('fila','')
    for(const parte of [.25,.5,1]){
     const n=Math.floor(libre*parte/10000)*10000
     accion(pesos(n),()=>{if(c.prestar(n)){alPagar?.();say(tr('El banco te prestó {plata}',{plata:pesos(n)}))}},n>0,fila)
    }
   }else if(!e.deuda)nodo('tarjeta',tr('Por ahora no hay préstamo para ti. Trabaja y no te metas en líos.'))
   if(e.deuda){
    nodo('tarjeta',`<small>${tr('Debes')}</small><big>${pesos(e.deuda)}</big><small>${tr('Quedan {n} min para pagar',{n:Math.ceil(e.plazo/60)})}</small>`)
    accion(tr('Pagar deuda'),()=>{const n=c.pagar();if(n){alPagar?.();say(tr('Pagaste {plata}',{plata:pesos(n)}))}},arsenal.plata>0||e.ahorro>0)
   }
  },
  domicilios(){
   if(pedido)nodo('tarjeta',tr('Tu pedido llega en {n} s',{n:Math.ceil(pedido.falta)}))
   for(const id of MENU){
    const q=COMIDAS[id],precio=q.precio+ENVIO
    accion(tr(q.nombre)+' · +'+q.vida+' ♥ · '+pesos(precio),()=>{
     if(!arsenal.pagar(precio)){say(tr('No te alcanza para {comida} ({precio})',{comida:tr(q.nombre),precio:pesos(precio)}));return}
     pedido={q,falta:DEMORA};alPagar?.()
    },!pedido)
   }
   nodo('tarjeta','<small>'+tr('Incluye el domicilio. Se paga en efectivo.')+'</small>')
  },
  cajeros(){
   const lista=lejos(),aqui=lista[0]?.d<ALCANCE
   nodo('tarjeta',`<small>${tr('En el banco')}</small><big>${pesos(e.ahorro)}</big><small>${tr('Lo que guardas aquí no lo cobra el hospital.')}</small>`)
   if(aqui){
    accion(tr('Consignar todo el efectivo'),()=>{const n=c.consignar();if(n)say(tr('Consignaste {plata}',{plata:pesos(n)}))},arsenal.plata>0)
    const fila=nodo('fila','')
    accion(tr('Retirar {plata}',{plata:pesos(RETIRO)}),()=>c.retirar(RETIRO),e.ahorro>0,fila)
    accion(tr('Retirar todo'),()=>c.retirar(e.ahorro),e.ahorro>0,fila)
   }else nodo('tarjeta',tr('Acércate a un cajero para consignar o retirar.'))
   for(const q of lista.slice(0,5))accion('🏧 '+q.nombre+' · '+distancia(q.d),()=>{marcar(tr('Cajero')+' · '+q.nombre,q.x,q.z);say(tr('Cajero marcado en el mapa'))})
  }
 }
 function pintar(){
  if(caja.hidden)return
  atras.style.visibility=pantalla==='inicio'?'hidden':''
  titulo.textContent=tr({inicio:'Celular',banco:'Banco',domicilios:'Domicilios',cajeros:'Cajeros'}[pantalla])
  cuerpo.textContent=''
  PANTALLAS[pantalla]()
 }

 // Una vez por segundo de juego: plazos, pedidos y conducta.
 setInterval(()=>{
  if(!activo())return
  const n=estrellas()
  if(n>antes){c.conducta(-6*(n-antes));limpio=0}
  antes=n
  // Tres minutos seguidos sin líos también suman.
  if(!n&&++limpio>=180){limpio=0;c.conducta(1)}
  if(c.pasar(1))say(tr('Se venció tu préstamo: subió la deuda y bajó tu puntaje'))
  else if(e.deuda&&++sinGuardar>=15){sinGuardar=0;c.guardar()}
  if(pedido&&--pedido.falta<=0){
   const {q}=pedido;pedido=null;curar(q.vida)
   say(tr('Llegó tu domicilio: {comida} · +{vida} de vida',{comida:tr(q.nombre),vida:q.vida}))
   pintar()
  }else if(pedido&&pantalla==='domicilios')pintar()
 },1000)
 return {conducta:c.conducta,cerrar}
}
