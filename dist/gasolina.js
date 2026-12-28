// Gasolina: cada carro y moto particular gasta por metro recorrido y se tanquea en las gasolineras.
// Sin gasolina sale un aviso para comprarla ahí mismo; si no, anda en la reserva a paso muy lento.
import {arsenal,pesos} from './arsenal.js'
import {tr} from './idioma.js'
import {segun} from './leyendas.js'

const ALCANCE=36000,LLENO=40000,CERCA=40,CLAVE='bogotown.gasolina'

export function gasolina({p,say,hud,estaciones,alPagar}){
 let niveles={}
 try{niveles=JSON.parse(localStorage.getItem(CLAVE))||{}}catch{}
 const guardar=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(niveles))}catch{}}
 const estilo=document.createElement('style')
 estilo.textContent=`#tanque{position:absolute;right:max(22px,env(safe-area-inset-right));bottom:calc(var(--bot) + 86px);z-index:3;text-align:right;
  font:700 13px system-ui;text-shadow:0 1px 3px #000c;pointer-events:none}#tanque.poco{color:#ff8a7a}
  #tanque button{display:block;margin:6px 0 0 auto;padding:8px 13px;border:0;border-radius:16px;background:#39d98a;color:#06251a;font:700 13px system-ui;pointer-events:auto;cursor:pointer;text-shadow:none}
  #sinGasolina{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:8;box-sizing:border-box;width:min(360px,calc(100% - 24px));padding:16px;border-radius:20px;
   background:#10181cf2;border:1px solid #ffb84d80;box-shadow:0 16px 44px #000b;color:#fff;font:600 14px system-ui;text-align:center;pointer-events:auto}
  #sinGasolina[hidden]{display:none}#sinGasolina b{display:block;font-size:18px;color:#ffc96b;margin-bottom:12px}
  #sinGasolina button{display:block;width:100%;margin-top:8px;padding:12px;border:0;border-radius:13px;background:#ffffff1c;color:#fff;font:800 14px system-ui;cursor:pointer}
  #sinGasolina .comprar{background:#39d98a;color:#06251a}
  @media(pointer:coarse),(max-width:730px){#tanque{right:auto;left:var(--mx);bottom:auto;top:calc(var(--top) + 250px)}#tanque button{margin:6px 0 0}}`
 document.head.appendChild(estilo)
 const caja=document.createElement('div')
 caja.id='tanque';caja.hidden=true
 // El nivel se ve en la mitad derecha del anillo del minimapa (salud.js).
 const arco=document.querySelector?.('#vida .gas'),texto=document.querySelector?.('#vida .litros')??document.createElement('span'),boton=document.createElement('button')
 boton.type='button';boton.hidden=true
 caja.append(boton)
 caja.addEventListener('pointerdown',e=>e.stopPropagation())
 hud.appendChild(caja)
 const aviso=document.createElement('div'),titulo=document.createElement('b'),comprar=document.createElement('button'),despues=document.createElement('button')
 aviso.id='sinGasolina';aviso.hidden=true
 comprar.type=despues.type='button';comprar.className='comprar'
 aviso.append(titulo,comprar,despues)
 aviso.addEventListener('pointerdown',e=>e.stopPropagation())
 hud.appendChild(aviso)

 let clave='',x=0,z=0,pintado=-1,mirar=0,cerca=false,avisado=false,sinGuardar=0,ofrecido=false
 const precio=()=>Math.max(0,Math.round((1-niveles[clave])*LLENO/1000)*1000)
 function tanquear(){
  // Varado se compra donde sea; si no, hay que estar quieto en una gasolinera.
  if(!clave||niveles[clave]>0&&(!cerca||Math.abs(p.v)>1))return
  let n=precio(),lleno=1
  if(!n){say(tr('El tanque ya está lleno'));return}
  // Varado y sin plata para llenarlo, se compra lo que alcance.
  if(niveles[clave]<=0&&arsenal.plata<n){n=Math.floor(arsenal.plata/1000)*1000;lleno=n/LLENO}
  if(!n||!arsenal.pagar(n)){say(tr('No te alcanza para tanquear'));return}
  niveles[clave]=lleno>=1?1:lleno;p.seco=false;avisado=false;ofrecido=false;aviso.hidden=true;pintado=-1;guardar();alPagar?.()
  say(lleno>=1?tr('Tanque lleno · -{plata}',{plata:pesos(n)}):tr('Gasolina comprada · -{plata}',{plata:pesos(n)}))
 }
 boton.onclick=comprar.onclick=tanquear
 despues.onclick=()=>{aviso.hidden=true;pintado=-1}
 function ofrecer(){
  ofrecido=true
  titulo.textContent=tr('Te quedaste sin gasolina')
  comprar.textContent=tr('Comprar aquí')+' · '+pesos(Math.min(precio(),Math.floor(arsenal.plata/1000)*1000))+segun(' (U)','')
  despues.textContent=tr('Seguir en reserva')
  aviso.hidden=false
 }
 addEventListener('keydown',e=>{if(e.code==='KeyU'&&!e.repeat&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName))tanquear()})

 return {
  actualizar(dt){
   const c=p.seat
   if(!c||c.avion||c.tm||c.bus||c.real==='ambulancia'){if(clave){texto.textContent='';if(arco)arco.style.opacity=0}clave='';caja.hidden=aviso.hidden=true;ofrecido=false;p.seco=false;return}
   const nueva=String(c.real??c.nombre??c.id)
   if(nueva!==clave){clave=nueva;ofrecido=false;aviso.hidden=true;x=p.x;z=p.z;pintado=-1;mirar=0;niveles[clave]??=.8}
   const d=Math.hypot(p.x-x,p.z-z);x=p.x;z=p.z
   // Un salto grande es un viaje del mapa, no gasta.
   if(d<40)niveles[clave]=Math.max(0,niveles[clave]-d/ALCANCE)
   const nivel=niveles[clave]
   p.seco=nivel<=0
   if(p.seco&&!ofrecido)ofrecer()
   if(nivel<.15&&!avisado){avisado=true;say(tr('Poca gasolina: tanquea en una gasolinera (los puntos rojos del mapa)'))}
   if((sinGuardar+=dt)>5){sinGuardar=0;guardar()}
   if((mirar-=dt)<=0){
    mirar=.5;cerca=estaciones().some(q=>Math.hypot(q.x-p.x,q.z-p.z)<CERCA);pintado=-1
   }
   const entero=Math.ceil(nivel*100)
   if(entero===pintado)return
   pintado=entero;caja.hidden=false
   texto.textContent=`⛽ ${entero}%`
   if(arco){arco.style.strokeDasharray=entero*.48+' 100';arco.style.opacity=entero?1:0;arco.classList.toggle('poco',nivel<.15)}
   caja.classList.toggle('poco',nivel<.15)
   boton.hidden=!(cerca||p.seco)||nivel>.97||!aviso.hidden
   if(!boton.hidden)boton.textContent=tr(p.seco?'Comprar gasolina':'Tanquear')+' · '+pesos(precio())+segun(' (U)','')
  }
 }
}
