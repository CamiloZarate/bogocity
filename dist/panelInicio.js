// El panel de ajustes antes de empezar. Sale antes de pedir juego.js y sólo escribe las preferencias
// que el juego ya lee al cargar: así lo escogido vale desde la primera cuadra, sin recargar.
import {tr} from './idioma.js'
import {leerEnlace,guardarMusica} from './miMusica.js'
import {CLIENTE,cargarGoogle,conectar} from './nube.js'
// El botón de la cuenta: sólo aparece si el sitio tiene su identificador de Google.
function cuenta(doc,antesDe){
 if(!CLIENTE)return
 const caja=doc.createElement('fieldset'),titulo=doc.createElement('legend'),boton=doc.createElement('button'),nota=doc.createElement('small')
 titulo.textContent=tr('Tu cuenta');boton.type='button';boton.textContent=tr('Continuar con Google');boton.disabled=true
 boton.style.cssText='width:100%;padding:9px;border-radius:20px;background:#fff;color:#1f1f1f;font-weight:600'
 nota.textContent=tr('Guarda tu plata, casas y vehículos para seguir en cualquier equipo.')
 caja.append(titulo,boton,nota);antesDe.before(caja)
 cargarGoogle(doc).then(()=>{boton.disabled=false},()=>{nota.textContent=tr('No se pudo cargar el inicio de Google.')})
 boton.onclick=async()=>{
  boton.disabled=true
  try{
   const r=await conectar(async()=>confirm(tr('Ya hay una partida en tu cuenta de Google. ¿Usarla en lugar de la de este equipo?')))
   boton.textContent=tr('Sesión iniciada')
   nota.textContent=tr(r==='traida'?'Cargamos tu partida guardada.':'Tu partida quedó guardada en tu cuenta.')
  }catch(e){
   console.warn('Google',e);boton.disabled=false
   nota.textContent=tr('No se pudo iniciar sesión. Inténtalo otra vez.')
  }
 }
}
// Una recarga del propio juego (idioma, calidad, gráficos perdidos) no vuelve a preguntar.
const SIN_PANEL='bogota.sinPanel'
const NOTAS={
 calidad:{auto:'Se ajusta sola a tu equipo.',baja:'Para equipos modestos: se ve menos lejos y con menos detalle.',
  fluida:'Más fluidez, con menos detalle en la imagen y los reflejos.',equilibrada:'Un punto medio entre fluidez e imagen.',alta:'La mejor imagen. Pide un equipo potente.'},
 ahorro:{auto:'Sin corriente, limita a 30 cuadros por segundo.',si:'Siempre a 30 cuadros por segundo.',no:'Sin tope de cuadros por segundo.'}
}
export const omitirPanel=()=>{try{sessionStorage.setItem(SIN_PANEL,'1')}catch{}}
export function guardarAjuste(nombre,valor,almacen){
 almacen.setItem('bogota.'+nombre,valor)
 if(nombre!=='calidad')return
 // La resolución se guarda como desde la pausa (juego.js): escala.js la lee antes de crear el lienzo.
 if(valor==='auto')almacen.removeItem('bogota.resolucion')
 else almacen.setItem('bogota.resolucion',valor==='alta'?'maxima':valor==='baja'?'auto':'reconstruida')
}
// Poca memoria, pocos núcleos o gráfica integrada antigua: se propone Baja sin que el jugador tenga que saberlo.
export function equipoModesto({memoria,nucleos,grafica=''}){
 return memoria<=4||nucleos<=4||/swiftshader|llvmpipe|basic render|intel.*(u?hd graphics|gma)/i.test(grafica)
}
function medirEquipo(doc){
 let grafica=''
 try{
  const gl=doc.createElement('canvas').getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info')
  if(info)grafica=String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
 }catch{}
 return equipoModesto({memoria:navigator.deviceMemory,nucleos:navigator.hardwareConcurrency,grafica})
}
export function panelInicio(doc=document){
 const panel=doc.querySelector('#inicio'),carga=doc.querySelector('#loading')
 const q=new URLSearchParams(location.search)
 let saltar=false
 try{saltar=sessionStorage.getItem(SIN_PANEL)==='1';sessionStorage.removeItem(SIN_PANEL)}catch{}
 // Los enlaces de prueba o con calidad puesta, y los navegadores manejados por un guion, entran derecho.
 if(saltar||q.has('calidad')||q.has('pruebas')||navigator.webdriver){panel.remove();return Promise.resolve()}
 const movil=matchMedia('(pointer:coarse)').matches
 for(const nombre of ['calidad','ahorro']){
  let valor=null
  try{valor=localStorage.getItem('bogota.'+nombre)||(nombre==='calidad'&&localStorage.getItem('bogota.resolucion')==='maxima'?'alta':null)}catch{}
  const radios=[...panel.querySelectorAll('input[name=inicio-'+nombre+']')],nota=radios[0].closest('fieldset').querySelector('small')
  // En el celular sólo cambian algo Automática y Alta.
  const hay=radios.filter(r=>{const sirve=!(movil&&['baja','fluida','equilibrada'].includes(r.value));if(!sirve)r.parentNode.remove();return sirve})
  // Quien no ha escogido calidad en un equipo modesto empieza en Baja.
  const propuesta=nombre==='calidad'&&!valor&&!movil&&medirEquipo(doc)
  if(propuesta){valor='baja';try{guardarAjuste(nombre,valor,localStorage)}catch{}}
  if(!hay.some(r=>r.value===valor))valor='auto'
  for(const r of hay){
   r.checked=r.value===valor
   r.onchange=()=>{
    nota.textContent=tr(NOTAS[nombre][r.value])
    try{guardarAjuste(nombre,r.value,localStorage)}catch{}
   }
  }
  nota.textContent=tr(propuesta?'Tu equipo parece modesto: te dejamos en Baja para que no se trabe.':NOTAS[nombre][valor])
 }
 const musica=panel.querySelector('input[type=url]'),aviso=musica.closest('fieldset').querySelector('small')
 let antes=''
 try{antes=localStorage.getItem('bogotown.musica')||''}catch{}
 musica.value=antes
 carga.classList.add('ajustando');panel.hidden=false
 const jugar=panel.querySelector('#jugar')
 cuenta(doc,jugar)
 jugar.focus()
 return new Promise(listo=>{
  jugar.onclick=()=>{
   const texto=musica.value.trim()
   // Vacío o sin cambios no toca lo guardado; un enlace que no sirve se avisa antes de entrar.
   if(texto&&texto!==antes){
    if(!leerEnlace(texto)){aviso.textContent=tr('Ese enlace no es de YouTube ni de Spotify.');return}
    guardarMusica(texto)
   }
   panel.remove();carga.classList.remove('ajustando');listo()
  }
  musica.onkeydown=e=>{if(e.key==='Enter')jugar.onclick()}
 })
}
