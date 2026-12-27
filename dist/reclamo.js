// Choque contra un carro con conductor: se baja a alegar y cobra el daño. Se puede pagar,
// pedir rebaja o volarse; volarse baja el puntaje ciudadano. El juego espera la decisión
// (teclas 1, 2 y 3).
import {arsenal,pesos} from './arsenal.js'
import {tr} from './idioma.js'

const OLVIDO=60000
const QUEJAS=['¡Ey! ¿Usted no ve o qué? Mire cómo me dejó el carro.','¡Uy, no! Acabadito de sacar del taller. ¿Quién me responde?','¡Hermano, me estrelló! Eso no se queda así.','¿Y el pase se lo ganó en una rifa? Me tiene que pagar el golpe.']
const REBAJAS=['Bueno… por ser usted, se lo dejo en menos. Pero ya.','Está bien, no llamemos al tránsito. Le bajo algo.']
const DURO=['¡Ni un peso menos! Eso es latonería y pintura.','¿Más rebaja? Ya me está viendo la cara.']
const azar=l=>l[Math.floor(Math.random()*l.length)]
export const cobro=fuerza=>Math.round(Math.min(400000,30000+fuerza*22000)/1000)*1000

export function reclamo({hud,say,pausar,liberar,conducta}){
 const estilo=document.createElement('style')
 estilo.textContent=`#reclamo{position:fixed;inset:0;z-index:25;display:grid;place-items:center;padding:12px;background:#050b10a6;pointer-events:auto}
  #reclamo[hidden]{display:none}
  #reclamo>section{box-sizing:border-box;width:min(440px,100%);max-height:100%;overflow:auto;padding:18px;border-radius:20px;background:#1c0d10f7;border:1px solid #ff6b6b80;box-shadow:0 18px 50px #000c;font-size:15px;line-height:1.4;text-align:left}
  #reclamo b{display:block;font-size:17px;color:#ff9d8f}#reclamo p{margin:7px 0 14px}
  #reclamo div{display:flex;gap:8px}
  #reclamo button{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;padding:11px 6px;border-radius:13px;background:#ffffff1c;color:#fff;font-weight:800;font-size:13px}
  #reclamo .pagar{background:#2f9e56}#reclamo .volarse{background:#c0392b}#reclamo button:disabled{opacity:.4;cursor:default}
  #reclamo kbd{min-width:22px;padding:1px 6px;border-radius:6px;background:#fff;color:#1c0d10;font:inherit;font-size:12px}
  @media(pointer:coarse){#reclamo kbd{display:none}}`
 document.head.append(estilo)
 const caja=document.createElement('div')
 caja.id='reclamo';caja.hidden=true
 for(const e of['pointerdown','click'])caja.addEventListener(e,ev=>ev.stopPropagation())
 hud.append(caja)
 // Con el reclamo abierto las teclas son solo suyas: nada más se mueve ni se abre.
 addEventListener('keydown',ev=>{
  if(caja.hidden||ev.metaKey||ev.ctrlKey||ev.code==='Tab'||ev.code==='Enter')return
  ev.preventDefault();ev.stopImmediatePropagation()
  const n=/^(?:Digit|Numpad)([123])$/.exec(ev.code)?.[1]
  if(n&&!ev.repeat)caja.querySelectorAll('button')[n-1].click()
 },true)
 const visto=new WeakMap()
 let abierto=false,pide=0,rondas=0,frase=''

 function cerrar(){caja.hidden=true;abierto=false;pausar(false)}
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
  caja.innerHTML=`<section role="dialog" aria-modal="true"><b>${tr('Conductor bravo')}</b><p></p><div><button type="button" class="pagar"><kbd>1</kbd>${tr('Pagar')} ${pesos(pide)}</button><button type="button" class="rebaja"><kbd>2</kbd>${tr('Pedir rebaja')}</button><button type="button" class="volarse"><kbd>3</kbd>${tr('Volarse')}</button></div></section>`
  caja.querySelector('p').textContent=tr(frase)+' '+tr('Son {plata}.',{plata:pesos(pide)})
  const [a,b,c]=caja.querySelectorAll('button')
  a.disabled=arsenal.plata<pide;b.disabled=rondas>=2
  a.onclick=pagar;b.onclick=negociar;c.onclick=volarse
 }
 return {
  // ajena: la velocidad con la que venía el otro, cuando el golpe fue culpa suya.
  iniciar(carro,fuerza,ajena=0){
   if(abierto||Date.now()-(visto.get(carro)||-OLVIDO)<OLVIDO)return
   visto.set(carro,Date.now())
   if(ajena){
    const plata=cobro(ajena)
    arsenal.sumar(plata);say(tr('Te chocaron: el conductor te pagó {plata}',{plata:pesos(plata)}))
    return
   }
   abierto=true;pide=cobro(fuerza);rondas=0;frase=azar(QUEJAS)
   pintar();caja.hidden=false;liberar?.();pausar(true)
  }
 }
}
