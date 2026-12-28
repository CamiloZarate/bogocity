import {tr} from './idioma.js'

// Qué hacer cuando no hay WebGL 2: los pasos dependen del equipo y del navegador.
export function pasosGraficos(agente,tactil){
 // Instagram, Facebook, TikTok y demás abren el enlace en un navegador propio, casi siempre sin gráficos.
 if(/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Line\/|Snapchat|; wv\)/i.test(agente))return[
  tr('Estás dentro de otra app (Instagram, Facebook, TikTok…).'),
  tr('Toca el menú ⋯ y elige «Abrir en el navegador».'),
  tr('O copia el enlace y pégalo en Chrome o Safari.')]
 // El iPad se presenta como un Mac: se reconoce porque es táctil.
 if(/iPhone|iPad|iPod/i.test(agente)||tactil&&/Macintosh/i.test(agente))return[
  tr('Actualiza el equipo: Ajustes › General › Actualización de software.'),
  tr('Si tienes el Modo de aislamiento, desactívalo: Ajustes › Privacidad y seguridad.'),
  tr('Cierra Safari del todo y vuelve a abrir el enlace.')]
 if(/Android/i.test(agente))return[
  tr('Abre el enlace en Google Chrome.'),
  tr('En Play Store actualiza Chrome y «Android System WebView».'),
  tr('Reinicia el celular y vuelve a entrar.'),
  tr('Si sigue igual, ese celular es muy antiguo para el juego.')]
 if(/Firefox/i.test(agente))return[
  tr('Escribe about:config en la barra de direcciones.'),
  tr('Busca webgl.disabled y déjalo en false.'),
  tr('Busca webgl.force-enabled y ponlo en true.'),
  tr('Cierra Firefox y vuelve a abrirlo.')]
 if(/Chrome|Edg|OPR/i.test(agente))return[
  tr('Abre la Configuración del navegador › Sistema.'),
  tr('Activa «Usar aceleración de gráficos cuando esté disponible».'),
  tr('Cierra el navegador del todo y vuelve a abrirlo.'),
  tr('Si sigue igual, actualiza el navegador y el controlador de la tarjeta gráfica.')]
 return[
  tr('Actualiza el equipo y el navegador.'),
  tr('O abre el enlace en Google Chrome.')]
}

export function ayudaGraficos(status){
 const estilo=document.createElement('style')
 estilo.textContent=`#status .pasos{text-align:left;font-size:15px;font-weight:500;margin:10px auto;padding-left:22px;max-width:420px}
  #status .pasos li{margin:6px 0}#status:has(.pasos){max-height:48vh;overflow:auto}
  @media(max-aspect-ratio:1/1){#loading:has(.pasos) #letrero{visibility:hidden}}
  #status button{font:700 15px system-ui;padding:9px 16px;margin:4px;border-radius:10px;border:0;cursor:pointer}`
 document.head.appendChild(estilo)
 status.textContent=tr('Tu navegador no tiene activos los gráficos 3D (WebGL 2). Prueba esto:')
 const lista=document.createElement('ol');lista.className='pasos'
 for(const paso of pasosGraficos(navigator.userAgent,navigator.maxTouchPoints>1)){
  const li=document.createElement('li');li.textContent=paso;lista.appendChild(li)
 }
 const copiar=document.createElement('button');copiar.type='button';copiar.textContent=tr('Copiar enlace')
 copiar.onclick=()=>navigator.clipboard?.writeText(location.origin+location.pathname)
  .then(()=>{copiar.textContent=tr('Enlace copiado')},()=>{copiar.textContent=location.host})
 const otra=document.createElement('button');otra.type='button';otra.textContent=tr('Volver a intentar')
 otra.onclick=()=>location.reload()
 status.append(lista,copiar,otra)
 // En Android, un toque lleva a Chrome: desde el navegador de otra app casi nunca hay gráficos 3D.
 if(/Android/i.test(navigator.userAgent)){
  const chrome=document.createElement('button');chrome.type='button';chrome.textContent=tr('Abrir en Chrome')
  chrome.onclick=()=>{location.href='intent://'+location.host+location.pathname+'#Intent;scheme=https;package=com.android.chrome;end'}
  status.append(chrome)
 }
}
