// Choque contra un carro con conductor: se baja a alegar y cobra el daño. Se puede pagar,
// pedir rebaja o volarse; volarse (o alejarse sin arreglar) baja el puntaje ciudadano.
import {arsenal,pesos} from './arsenal.js'
import {tr} from './idioma.js'

const LEJOS=30,OLVIDO=60000
const QUEJAS=['¡Ey! ¿Usted no ve o qué? Mire cómo me dejó el carro.','¡Uy, no! Acabadito de sacar del taller. ¿Quién me responde?','¡Hermano, me estrelló! Eso no se queda así.','¿Y el pase se lo ganó en una rifa? Me tiene que pagar el golpe.']
const REBAJAS=['Bueno… por ser usted, se lo dejo en menos. Pero ya.','Está bien, no llamemos al tránsito. Le bajo algo.']
const DURO=['¡Ni un peso menos! Eso es latonería y pintura.','¿Más rebaja? Ya me está viendo la cara.']
const azar=l=>l[Math.floor(Math.random()*l.length)]
export const cobro=fuerza=>Math.round(Math.min(400000,30000+fuerza*22000)/1000)*1000

export function reclamo({hud,say,p,liberar,conducta}){
 const estilo=document.createElement('style')
 estilo.textContent=`#reclamo{position:absolute;left:50%;top:calc(var(--top) + 58px);transform:translateX(-50%);z-index:19;box-sizing:border-box;width:min(400px,calc(100vw - 24px));padding:13px 15px;border-radius:18px;background:#1c0d10f2;border:1px solid #ff6b6b80;box-shadow:0 12px 34px #000a;pointer-events:auto;font-size:14px;line-height:1.35;text-align:left}
  #reclamo b{display:block;color:#ff9d8f}#reclamo p{margin:5px 0 10px}
  #reclamo div{display:flex;gap:7px;flex-wrap:wrap}
  #reclamo button{flex:1 1 90px;padding:10px 8px;border-radius:11px;background:#ffffff1c;color:#fff;font-weight:800;font-size:13px}
  #reclamo .pagar{background:#2f9e56}#reclamo .volarse{background:#c0392b}#reclamo button:disabled{opacity:.4;cursor:default}
  #hud:has(#reclamo:not([hidden])) #trabajo{display:none}
  @media(pointer:coarse) and (max-height:480px){#reclamo{top:var(--top);padding:9px 12px;font-size:12px}#reclamo p{margin:3px 0 7px}#reclamo button{padding:8px}}`
 document.head.append(estilo)
 const caja=document.createElement('div')
 caja.id='reclamo';caja.hidden=true
 for(const e of['pointerdown','click'])caja.addEventListener(e,ev=>ev.stopPropagation())
 hud.append(caja)
 const visto=new WeakMap()
 let q=null,pide=0,rondas=0,frase='',reloj=0

 function cerrar(){caja.hidden=true;q=null;clearInterval(reloj)}
 function volarse(){
  conducta(-10);say(tr('Te volaste sin pagar: baja tu puntaje ciudadano'));cerrar()
 }
 function pagar(){
  if(!arsenal.pagar(pide))return pintar()
  conducta(2);say(tr('Arreglaron por {plata}. Quedaste bien.',{plata:pesos(pide)}));cerrar()
 }
 function negociar(){
  rondas++
  if(rondas===1||Math.random()<.35){pide=Math.round(pide*.75/1000)*1000;frase=azar(REBAJAS)}
  else frase=azar(DURO)
  pintar()
 }
 function pintar(){
  caja.innerHTML=`<b>${tr('Conductor bravo')}</b><p></p><div><button type="button" class="pagar">${tr('Pagar')} ${pesos(pide)}</button><button type="button" class="rebaja">${tr('Pedir rebaja')}</button><button type="button" class="volarse">${tr('Volarse')}</button></div>`
  caja.querySelector('p').textContent=tr(frase)+' '+tr('Son {plata}.',{plata:pesos(pide)})
  const [a,b,c]=caja.querySelectorAll('button')
  a.disabled=arsenal.plata<pide;b.disabled=rondas>=2
  a.onclick=pagar;b.onclick=negociar;c.onclick=volarse
 }
 return {
  iniciar(carro,fuerza){
   if(q||Date.now()-(visto.get(carro)||-OLVIDO)<OLVIDO)return
   visto.set(carro,Date.now());q=carro;pide=cobro(fuerza);rondas=0;frase=azar(QUEJAS)
   pintar();caja.hidden=false;liberar?.()
   // Alejarse sin arreglar es lo mismo que volarse.
   reloj=setInterval(()=>{if(Math.hypot(q.x-p.x,q.z-p.z)>LEJOS)volarse()},500)
  }
 }
}
