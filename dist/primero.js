// Al empezar se escoge el primer vehículo: una moto o un carro sencillos.
// Los demás, incluido el Ferrari, se compran en el concesionario.
import {tr} from './idioma.js'

const CLAVE='bogotown.primero'
export const elegido=()=>{try{return localStorage.getItem(CLAVE)}catch{return null}}

export function elegirPrimero({hud,liberar,alElegir}){
 if(elegido()||navigator.webdriver)return
 const estilo=document.createElement('style')
 estilo.textContent=`#primero{position:fixed;inset:0;z-index:30;display:grid;place-items:center;padding:14px;background:#050b10c4;pointer-events:auto}
  #primero>div{width:min(460px,100%);max-height:100%;overflow:auto;padding:20px;border-radius:22px;background:#101a1f;border:1px solid #ffffff2b;text-align:center}
  #primero h3{margin:0 0 4px;font-size:21px}#primero p{margin:0 0 14px;font-size:13px;opacity:.75}
  #primero .opciones{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #primero button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 8px;border-radius:16px;background:#ffffff10;border:2px solid #ffffff26;color:#fff;font-weight:800}
  #primero button:hover,#primero button:focus-visible{border-color:#ff8a3d;background:#ff8a3d26}
  #primero i{font-style:normal;font-size:46px;line-height:1.2}#primero small{font-weight:500;font-size:12px;opacity:.7}`
 document.head.append(estilo)
 const caja=document.createElement('div')
 caja.id='primero'
 caja.innerHTML=`<div role="dialog" aria-modal="true"><h3>${tr('Elige tu primer vehículo')}</h3><p>${tr('Es tuyo desde ya. Los demás se compran en el concesionario.')}</p><div class="opciones">
  <button type="button" data-v="moto"><i>🏍️</i>${tr('Moto')}<small>${tr('Para domicilios')}</small></button>
  <button type="button" data-v="carro"><i>🚗</i>${tr('Carro')}<small>${tr('Para llevar pasajeros')}</small></button></div></div>`
 for(const e of['pointerdown','click'])caja.addEventListener(e,ev=>ev.stopPropagation())
 for(const b of caja.querySelectorAll('button'))b.onclick=()=>{
  try{localStorage.setItem(CLAVE,b.dataset.v)}catch{}
  caja.remove();alElegir()
 }
 hud.append(caja);liberar?.()
}
