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
const DIBUJOS={
 banco:'<path d="M3 9l9-5 9 5M5 10v7M10 10v7M14 10v7M19 10v7M3 20h18"/>',
 comida:'<path d="M5 3v6a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 4-3 7h3v11"/>',
 moto:'<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17h7l1-7h-3M16 10l-.5-4H13M3 13h7v4"/>',
 carro:'<path d="M3 17v-5l2.5-5h13l2.5 5v5M3 12h18M3 17h18M6 17v2M18 17v2M7 14.5h1M16 14.5h1"/>',
 cajeros:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
 historia:'<path d="M12 6C10 4.5 7 4 4 5v14c3-1 6-.5 8 1 2-1.5 5-2 8-1V5c-3-1-6-.5-8 1zM12 6v14"/>',
 salas:'<circle cx="9" cy="9" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="10" r="2.4"/><path d="M16.5 14.5A5 5 0 0 1 21.5 20"/>'
}
const FONDOS={banco:'linear-gradient(#34d058,#0f8a3c)',comida:'linear-gradient(#ff6b8a,#d81b60)',moto:'linear-gradient(#ffb340,#f0650a)',carro:'linear-gradient(#b07bff,#6a2fd8)',cajeros:'linear-gradient(#3aa0ff,#0a56d6)',salas:'linear-gradient(#34d0c0,#0a7f8f)',historia:'linear-gradient(#ff9a5a,#c2306a)'}
const PLATOS={tinto:'☕',frutas:'🍓',parrilla:'🫓',helados:'🍦',obleas:'🧇'}
// En moto o bici la aplicación de trabajo es Domicilios; en carro, Servicios. A pie se pide comida.
export const oficioApp=tipo=>!tipo?null:tipo==='domicilio'?{nombre:'Domicilios',icono:'moto',uno:'domicilio'}:{nombre:'Servicios',icono:'carro',uno:'servicio'}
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

export function banco({say,p,estrellas,activo,curar,cajeros,marcar,liberar,alPagar,trabajo,salas,historia}){
 const c=cuenta(arsenal,localStorage),{e}=c
 let pantalla='inicio',pedido=null,antes=0,limpio=0,sinGuardar=0,entregado=null,buscar=0,guardarlo=0
 const estilo=document.createElement('style')
 estilo.textContent=`#celular{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:14px;z-index:5;width:286px;height:min(580px,calc(100dvh - 28px));
  display:flex;flex-direction:column;box-sizing:border-box;padding:0 14px 6px;border-radius:50px;background:#000;color:#fff;font:14px -apple-system,BlinkMacSystemFont,system-ui,sans-serif;pointer-events:auto;
  border:3px solid #8e8e93;box-shadow:0 0 0 7px #000,0 0 0 9px #5b5b60,0 24px 60px #000b;animation:subirCelular .28s cubic-bezier(.2,.8,.3,1)}
  @keyframes subirCelular{from{transform:translateY(110%)}}
  #celular.enInicio{background:linear-gradient(160deg,#3a1c71,#d76d77 55%,#ffaf7b)}
  #celular[hidden]{display:none}
  #celular::before,#celular::after{content:'';position:absolute;width:4px;border-radius:2px;background:#5b5b60}
  #celular::before{left:-14px;top:110px;height:74px}#celular::after{right:-14px;top:140px;height:96px}
  #celular .estado{flex:none;display:flex;justify-content:space-between;align-items:center;height:44px;padding:0 10px;font-weight:700;font-size:13px}
  #celular .estado i{position:absolute;left:50%;top:10px;width:88px;height:26px;margin-left:-44px;border-radius:14px;background:#000}
  #celular header[hidden]{display:none}#celular header{flex:none;display:flex;align-items:center;gap:6px;min-height:40px}#celular header span{font-size:24px;font-weight:800}
  #celular .atras{background:none;color:#0a84ff;font-size:30px;line-height:1;padding:0 6px 4px 0}
  #celular .cuerpo{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:4px 0;touch-action:pan-y;scrollbar-width:none}
  #celular .cuerpo>*{flex:none}
  #celular button{border:0;border-radius:14px;padding:12px;background:#1c1c1e;color:#fff;font:600 14px -apple-system,BlinkMacSystemFont,system-ui,sans-serif;cursor:pointer}
  #celular button:disabled{opacity:.4;cursor:default}
  #celular #enLinea{position:static;width:auto;max-width:none;max-height:none;background:#1c1c1e;border-radius:18px;padding:13px 14px;box-shadow:none}
  #celular #enLinea input{font-size:16px}#celular #enLinea button{padding:8px 12px;background:#0a84ff;color:#fff}#celular #enLinea button.gris{background:#3a3a3c}
  #celular .charla .mensajes{list-style:none;margin:10px 0 0;padding:0;max-height:130px;overflow:auto}#celular .charla .mensajes li{display:block;padding:2px 0}#celular .charla .mensajes li b{margin-right:6px}
  #celular .charla form{display:flex;gap:6px;margin-top:6px}#celular .charla input{margin:0;flex:1;min-width:0}
  #celular .apps{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 6px;padding-top:12px}
  #celular .apps button{display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;background:none;font-size:11px;font-weight:500;text-shadow:0 1px 3px #0008}
  #celular .icono{display:grid;place-items:center;width:52px;height:52px;border-radius:13px;box-shadow:0 4px 10px #0004}
  #celular .icono svg{width:32px;height:32px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  #celular .tarjeta{padding:13px 14px;border-radius:18px;background:#1c1c1e}#celular .tarjeta big{display:block;margin:2px 0;font-size:27px;font-weight:800;letter-spacing:-.02em}
  #celular .fila{display:flex;gap:6px}#celular .fila button{flex:1;padding:11px 4px;background:#0a84ff}#celular small{color:#aeaeb2}
  #celular .principal{background:#0a84ff}#celular .grande{padding:15px;font-size:15px;border-radius:16px}
  #celular .saldo{background:linear-gradient(135deg,#0a84ff,#5e5ce6)}#celular .saldo small{color:#ffffffc7}
  #celular .linea{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:2px 0}
  #celular .barraPuntos{height:8px;margin:6px 0 9px;border-radius:5px;background:#ffffff26;overflow:hidden}#celular .barraPuntos i{display:block;height:100%}
  #celular .seccion{padding:4px 4px 0;font-size:12px;color:#8e8e93;text-transform:uppercase;letter-spacing:.06em}
  #celular .renglon{display:flex;align-items:center;gap:11px;text-align:left;padding:10px 12px}#celular .renglon i{font-style:normal;font-size:22px}
  #celular .renglon span{flex:1;min-width:0}#celular .renglon b,#celular .renglon small{display:block}#celular .renglon b::first-letter{text-transform:uppercase}#celular .renglon em{font-style:normal;color:#aeaeb2}
  #celular .hecho{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:20px 14px}
  #celular .girando{width:34px;height:34px;border-radius:50%;border:4px solid #ffffff2e;border-top-color:#0a84ff;animation:girarCelular .8s linear infinite}@keyframes girarCelular{to{transform:rotate(1turn)}}
  #celular .chulo{display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:#30d158;font-size:30px;font-weight:800}
  #celular .titulo{display:block;font-size:18px;margin:2px 0}
  #celular .doble{display:grid;grid-template-columns:1fr 1fr;text-align:center}#celular .doble b{display:block;font-size:18px}
  #celular .casa{flex:none;align-self:center;width:120px;height:18px;padding:0;background:none;position:relative}
  #celular .casa::after{content:'';position:absolute;left:0;right:0;top:7px;height:5px;border-radius:3px;background:#fff}
  #abrirCelular{position:relative}#abrirCelular kbd{position:absolute;right:-3px;bottom:-3px;min-width:18px;padding:1px 4px;border-radius:6px;background:#fff;color:#111;font:800 11px system-ui}
  @media(pointer:coarse){#abrirCelular kbd{display:none}}
  @media(max-height:480px){#celular{width:262px;border-radius:36px}#celular .estado{height:34px}#celular .estado i{top:6px;height:22px}#celular header{min-height:30px}#celular header span{font-size:19px}#celular .apps{padding-top:2px}}`
 document.head.appendChild(estilo)
 const caja=document.createElement('div');caja.id='celular';caja.hidden=true
 caja.setAttribute('role','dialog');caja.setAttribute('aria-label',tr('Celular'))
 caja.innerHTML='<div class="estado"><time></time><i></i><svg width="42" height="12" viewBox="0 0 42 12" fill="currentColor" aria-hidden="true"><path d="M0 8h2.5v4H0zM4 5.5h2.5V12H4zM8 3h2.5v9H8zM12 0h2.5v12H12z"/><rect x="20" y="1" width="18" height="10" rx="3" fill="none" stroke="currentColor"/><rect x="22" y="3" width="12" height="6" rx="1.5"/><path d="M39.5 4v4c1.3-.6 1.3-3.4 0-4z"/></svg></div><header><button class="atras">‹</button><span></span></header><div class="cuerpo"></div><button class="casa salir"></button>'
 document.body.appendChild(caja)
 const cuerpo=caja.querySelector('.cuerpo'),titulo=caja.querySelector('header span'),atras=caja.querySelector('.atras'),hora=caja.querySelector('time'),casa=caja.querySelector('.casa')
 const boton=document.createElement('button');boton.className='round';boton.id='abrirCelular';
 boton.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10.5 18.5h3"/></svg>';boton.setAttribute('aria-label',tr('Celular'))
 boton.insertAdjacentHTML('beforeend','<kbd>N</kbd>');boton.title=tr('Celular')+' · N'
 document.querySelector('#tools').prepend(boton)
 const cerrar=()=>{caja.hidden=true}
 const abrir=()=>{pantalla='inicio';caja.hidden=false;liberar?.();pintar()}
 boton.onclick=()=>caja.hidden?abrir():cerrar()
 casa.setAttribute('aria-label',tr('Inicio'));atras.setAttribute('aria-label',tr('Volver'))
 casa.onclick=()=>{if(pantalla==='inicio')cerrar();else{pantalla='inicio';pintar()}}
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
 const cuadro=icono=>'<span class="icono" style="background:'+FONDOS[icono]+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+DIBUJOS[icono]+'</svg></span>'
 // Un renglón de lista: dibujo, nombre con detalle y dato a la derecha.
 function fila(b,dibujo,nombre,detalle,dato){
  b.classList.add('renglon')
  b.innerHTML='<i></i><span><b></b><small></small></span><em></em>'
  b.querySelector('i').textContent=dibujo;b.querySelector('b').textContent=nombre;b.querySelector('small').textContent=detalle;b.querySelector('em').textContent=dato
 }
 const lejos=()=>cajeros().map(q=>({...q,d:Math.hypot(q.x-p.x,q.z-p.z)})).sort((a,b)=>a.d-b.d)
 const distancia=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
 // Cuánto falta para la plata extra por cumplir entregas o viajes.
 const bono=()=>{
  const b=trabajo.bono?.()
  if(b)nodo('tarjeta',`<small>${tr('Bono de {plata}: {van} de {cada}',{plata:pesos(b.plata),van:b.van,cada:b.cada})}</small><div class="barraPuntos"><i style="width:${b.van/b.cada*100}%;background:#30d158"></i></div>`)
 }
 const PANTALLAS={
  inicio(){
   const apps=nodo('apps',''),oficio=oficioApp(trabajo.info().tipo)
   const lista=[['banco','Banco','banco'],oficio?['trabajo',oficio.nombre,oficio.icono]:['comida','Comida','comida'],['cajeros','Cajeros','cajeros'],...(salas?[['salas','Salas','salas']]:[]),...(historia?[['historia','Historia','historia']]:[])]
   for(const [id,nombre,icono] of lista){
    const b=accion('',()=>{pantalla=id},true,apps)
    b.innerHTML=cuadro(icono)
    b.append(tr(nombre))
   }
  },
  salas(){cuerpo.append(salas.vista())},
  historia(){
   const h=historia.historia()
   nodo('tarjeta saldo',`<small>${tr('Llevas')}</small><big>${h.porcentaje}&nbsp;%</big><div class="barraPuntos"><i style="width:${h.porcentaje}%;background:#fff"></i></div>
    <small>${tr('Historia')}: ${h.hechas}/${h.total} · ${tr('Secundarias')}: ${h.postales}/${h.totalPostales}</small>`)
   nodo('tarjeta',`<small>${h.completa?tr('Historia terminada'):tr('Capítulo {n} de {total}',{n:h.capitulo,total:h.capitulos})}</small><b class="titulo">${h.titulo}</b><small>${h.texto}</small>`)
   const ir=(nombre,x,z)=>()=>{marcar(nombre,x,z);say(tr('Marcado en el mapa'));cerrar()}
   for(const q of h.encargos)fila(accion('',ir(q.titulo+' · '+q.nombre,q.x,q.z),!q.hecha||h.completa),q.hecha?'✅':'🟣',q.titulo,q.nombre,q.hecha?'':q.pago)
   if(h.secundarias.length)nodo('seccion',tr('Secundarias: postales'))
   for(const q of h.secundarias)fila(accion('',ir(tr('Postal')+' · '+q.nombre,q.x,q.z)),'📮',q.nombre,distancia(Math.hypot(q.x-p.x,q.z-p.z)),q.pago)
  },
  trabajo(){
   const q=trabajo.info(),oficio=oficioApp(q.tipo)
   if(!oficio){pantalla='inicio';return PANTALLAS.inicio()}
   const domicilio=oficio.uno==='domicilio'
   if(q.fase==='libre'){
    if(entregado){
    nodo('tarjeta hecho',`<div class="chulo">✓</div><small>${tr(domicilio?'¡Domicilio entregado!':'¡Servicio terminado!')}</small><big>+${pesos(entregado?.pago||0)}</big>`)
    nodo('tarjeta doble',`<div><small>${tr('Turno')}</small><b>${pesos(q.ganado)}</b></div><div><small>${tr(domicilio?'Entregas':'Viajes')}</small><b>${q.viajes}</b></div>`)
    }
    nodo('tarjeta hecho',`<div class="girando"></div><b class="titulo">${tr(entregado?(domicilio?'Buscando el siguiente domicilio…':'Buscando el siguiente servicio…'):domicilio?'Buscando domicilio…':'Buscando servicio…')}</b>`)
    bono()
    accion(tr('Terminar turno'),()=>trabajo.alternar())
   }else if(q.fase){
    nodo('tarjeta',`<small>${tr(q.fase==='recoger'?'Vas a recoger':'Vas a entregar')}</small><b class="titulo">${q.tarea||tr('Buscando el siguiente viaje…')}</b>${q.metros==null?'':`<big>${distancia(q.metros)}</big>`}<small>${tr('Sigue la ruta marcada en el mapa.')}</small>`)
    nodo('tarjeta doble',`<div><small>${tr('Turno')}</small><b>${pesos(q.ganado)}</b></div><div><small>${tr(domicilio?'Entregas':'Viajes')}</small><b>${q.viajes}</b></div>`)
    bono()
    accion(tr('Terminar turno'),()=>trabajo.alternar())
   }else{
    nodo('tarjeta hecho',`${cuadro(oficio.icono)}<b class="titulo">${tr(oficio.nombre)}</b><small>${tr(domicilio?'Recoge pedidos y entrégalos contra el reloj.':'Recoge pasajeros y llévalos a su destino.')}</small>`)
    accion(tr('Empezar turno'),()=>trabajo.alternar()).className='principal grande'
   }
  },
  banco(){
   nodo('tarjeta saldo',`<small>${tr('En el banco')}</small><big>${pesos(e.ahorro)}</big><small>${tr('Efectivo')}: ${pesos(arsenal.plata)}</small>`)
   const puntos=Math.round(e.puntos),color=puntos<20?'#ff453a':puntos<60?'#ffd60a':'#30d158'
   nodo('tarjeta',`<div class="linea"><small>${tr('Puntaje ciudadano')}</small><b>${puntos} / 100</b></div><div class="barraPuntos"><i style="width:${puntos}%;background:${color}"></i></div>
    <div class="linea"><small>${tr('Cupo disponible')}</small><b>${pesos(c.libre())}</b></div><div class="linea"><small>${tr('Interés')}</small><b>${c.interes()}&nbsp;%</b></div>`)
   if(c.libre()>=10000)nodo('seccion',tr('Pedir préstamo'))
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
    accion(tr('Pagar deuda'),()=>{const n=c.pagar();if(n){alPagar?.();say(tr('Pagaste {plata}',{plata:pesos(n)}))}},arsenal.plata>0||e.ahorro>0).className='principal'
   }
  },
  comida(){
   if(pedido)nodo('tarjeta saldo',`<small>${tr('Tu pedido llega en {n} s',{n:Math.ceil(pedido.falta)})}</small><div class="barraPuntos"><i style="width:${100-pedido.falta/DEMORA*100}%;background:#fff"></i></div>`)
   for(const id of MENU){
    const q=COMIDAS[id],precio=q.precio+ENVIO
    const b=accion('',()=>{
     if(!arsenal.pagar(precio)){say(tr('No te alcanza para {comida} ({precio})',{comida:tr(q.nombre),precio:pesos(precio)}));return}
     pedido={q,falta:DEMORA};alPagar?.()
    },!pedido)
    fila(b,PLATOS[id],tr(q.nombre),'+'+q.vida+' ♥',pesos(precio))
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
   nodo('seccion',tr('Toca uno para marcarlo en el mapa'))
   for(const q of lista.slice(0,5))fila(accion('',()=>{marcar(tr('Cajero')+' · '+q.nombre,q.x,q.z);say(tr('Cajero marcado en el mapa'));cerrar()}),'🏧',q.nombre,distancia(q.d),'›')
  }
 }
 function pintar(){
  if(caja.hidden)return
  atras.hidden=pantalla==='inicio';titulo.parentNode.hidden=pantalla==='inicio'
  caja.classList.toggle('enInicio',pantalla==='inicio')
  hora.textContent=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}).replace(/\s?[ap]\.?\s?m\.?/i,'')
  titulo.textContent=tr({inicio:'Celular',salas:'Salas',historia:'Historia',banco:'Banco',comida:'Comida',cajeros:'Cajeros',trabajo:oficioApp(trabajo.info().tipo)?.nombre||'Celular'}[pantalla])
  cuerpo.textContent=''
  PANTALLAS[pantalla]()
 }

 const abrirSalas=()=>{abrir();pantalla='salas';pintar()}
 // Tocar fuera del celular lo cierra: en pantallas pequeñas tapa su propio botón.
 addEventListener('pointerdown',ev=>{if(!caja.hidden&&!caja.contains(ev.target)&&!boton.contains(ev.target))cerrar()},true)
 // Tocar el celular deja de cerrarlo solo.
 caja.addEventListener('pointerdown',()=>{guardarlo=0})
 // Una vez por segundo de juego: plazos, pedidos, búsqueda del siguiente y conducta.
 setInterval(()=>{
  if(!activo())return
  const n=estrellas()
  if(n>antes){c.conducta(-6*(n-antes));limpio=0}
  antes=n
  // Tres minutos seguidos sin líos también suman.
  if(!n&&++limpio>=180){limpio=0;c.conducta(1)}
  // El siguiente se busca solo; al encontrarlo se muestra unos segundos y el celular se guarda.
  if(buscar&&!--buscar){trabajo.siguiente();if(pantalla==='trabajo'){pintar();guardarlo=6}}
  else if(guardarlo&&!--guardarlo&&pantalla==='trabajo')cerrar()
  if(c.pasar(1))say(tr('Se venció tu préstamo: subió la deuda y bajó tu puntaje'))
  else if(e.deuda&&++sinGuardar>=15){sinGuardar=0;c.guardar()}
  if(pedido&&--pedido.falta<=0){
   const {q}=pedido;pedido=null;curar(q.vida)
   say(tr('Llegó tu domicilio: {comida} · +{vida} de vida',{comida:tr(q.nombre),vida:q.vida}))
   pintar()
  }else if(pedido&&pantalla==='comida'||pantalla==='trabajo'&&trabajo.info().fase!=='libre')pintar()
 },1000)
 // Al terminar un servicio el celular sale solo, buscando el siguiente.
 const entrega=d=>{entregado=d;buscar=4;guardarlo=0;pantalla='trabajo';caja.hidden=false;setTimeout(pintar);return true}
 // Al empezar turno (K o el aviso) sale buscando el primero.
 const buscando=()=>{entregado=null;buscar=3;guardarlo=0;pantalla='trabajo';caja.hidden=false;setTimeout(pintar);return true}
 return {conducta:c.conducta,cerrar,entrega,buscando,abrirSalas}
}
