// Tarjeta para instalar el juego en la pantalla de entrada. Android y computador con Chrome o Edge
// instalan con un botón (el navegador exige el toque); iPhone, iPad y Safari muestran los pasos.
// En Android se descarga directamente la app (BogoCity.apk).
import {tr} from './idioma.js'

// Qué se puede ofrecer: 'apk', 'boton', 'ios', 'mac' o nada si ya está instalado.
export function modo({instalada,evento,agente,toques=0,puntoGrueso}){
 if(instalada)return null
 if(/Android/.test(agente))return 'apk'
 if(evento)return 'boton'
 if(/iPad|iPhone|iPod/.test(agente)||/Macintosh/.test(agente)&&toques>1)return 'ios'
 if(/Macintosh/.test(agente)&&/Safari/.test(agente)&&!/Chrome|Chromium|Edg|Firefox/.test(agente))return 'mac'
 return null
}
const COMPARTIR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>'
const MAS='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>'

export function tarjetaInstalar(doc,destino){
 const estilo=doc.createElement('style')
 estilo.textContent=`#instalar{margin-top:16px;padding:14px;border-radius:16px;background:linear-gradient(135deg,#ff8a3d2e,#ff3d8133);border:1px solid #ff8a3d80;text-align:left}
  #inicio.entrando section>#instalar{display:block}
  #instalar .fila{display:flex;align-items:center;gap:12px}#instalar .fila>div{flex:1;min-width:0}
  #instalar img{width:48px;height:48px;border-radius:12px;box-shadow:0 4px 12px #0007}
  #instalar b{display:block;font-size:15px}#instalar small{display:block;font-size:12px;opacity:.75;line-height:1.35}
  #instalar button,#instalar a{flex:none;text-decoration:none;padding:10px 18px;border-radius:999px;background:linear-gradient(135deg,#ff9a3d,#ff3d81);color:#fff;font-weight:800;font-size:14px}
  #instalar ol{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:7px}
  #instalar li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:11px;background:#ffffff12;font-size:13px}
  #instalar li i{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:50%;background:#fff;color:#1a1232;font-style:normal;font-weight:800;font-size:12px}
  #instalar li span{flex:1}#instalar li svg{width:22px;height:22px;fill:none;stroke:#7fd0ff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`
 doc.head.append(estilo)
 const caja=doc.createElement('div')
 caja.id='instalar'
 function pintar(){
  const cual=modo({instalada:matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone===true,
   evento:globalThis.__instalar,agente:navigator.userAgent,toques:navigator.maxTouchPoints})
  caja.hidden=!cual;caja.style.display=cual?'':'none'
  if(!cual)return
  const pasos={
   ios:[[tr('Toca el botón Compartir'),COMPARTIR],[tr('Elige «Agregar a inicio»'),MAS],[tr('Toca «Agregar» y abre BogoCity desde el ícono'),'']],
   mac:[[tr('En Safari, toca Compartir'),COMPARTIR],[tr('Elige «Agregar al Dock»'),MAS]],
   apk:[[tr('Toca «Descargar» y abre el archivo'),''],[tr('Si lo pide, permite instalar desde tu navegador'),''],[tr('Toca «Instalar» y abre BogoCity'),'']]}[cual]
  caja.innerHTML=`<div class="fila"><img src="icono-192.png" alt=""><div><b>${tr('Instala BogoCity')}</b><small>${tr('Pantalla completa y con su propio ícono, como una app.')}</small></div></div>`
  if(cual==='boton'){
   const b=doc.createElement('button')
   b.type='button';b.textContent=tr('Instalar')
   b.onclick=async()=>{
    const evento=globalThis.__instalar
    globalThis.__instalar=null
    try{await evento.prompt();if((await evento.userChoice).outcome==='accepted')return caja.remove()}catch(e){console.warn('Instalar',e)}
    pintar()
   }
   caja.querySelector('.fila').append(b)
  }else{
   if(cual==='apk'){
    const a=doc.createElement('a')
    a.href='BogoCity.apk';a.download='BogoCity.apk';a.textContent=tr('Descargar')
    caja.querySelector('.fila').append(a)
   }
   caja.insertAdjacentHTML('beforeend','<ol>'+pasos.map(([texto,dibujo],i)=>`<li><i>${i+1}</i><span>${texto}</span>${dibujo}</li>`).join('')+'</ol>')
  }
 }
 destino.append(caja)
 addEventListener('sepuedeinstalar',pintar)
 addEventListener('appinstalled',()=>caja.remove())
 pintar()
}
