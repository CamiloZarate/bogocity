// Partida en la nube. Con «Continuar con Google» la partida se copia a la carpeta privada de
// la aplicación en el Drive del jugador (sólo este juego la ve), sin servidor propio.
// El juego sigue guardando en localStorage; esto trae la copia antes de empezar y la sube después.

// El identificador de cliente OAuth es público. Vacío: el botón no aparece.
export const CLIENTE='463294730196-d2t0av1eod7vssjc63vrhec0c7meoogb.apps.googleusercontent.com'
const PERMISO='https://www.googleapis.com/auth/drive.appdata',ARCHIVO='partida.json'
const MARCA='bogotown.nube',COPIA='bogotown.nube.datos'
// El permiso de Google dura una hora: se guarda en la pestaña para no pedirlo en cada recarga.
const TOKEN='bogota.google'
// Nombre y foto para saludar al jugador; se quedan en este equipo.
export const PERFIL='bogotown.perfil'
const CUENTA=PERMISO+' openid profile'
export const CLAVES=['arsenal','misiones','casas','garaje','ropero','trabajos','nombre','musica','genero','banco','primero','lugar','piques','gasolina'].map(c=>'bogotown.'+c)

export function partida(almacen){
 const datos={}
 for(const c of CLAVES){const v=almacen.getItem(c);if(v!=null)datos[c]=v}
 return datos
}
export function restaurar(almacen,datos){
 for(const c of CLAVES){
  if(typeof datos?.[c]==='string')almacen.setItem(c,datos[c])
  else almacen.removeItem(c)
 }
}
// Moverse por la ciudad no cuenta como haber jugado aparte: no hace preguntar cuál partida usar.
const sinLugar=datos=>JSON.stringify({...datos,'bogotown.lugar':undefined})
const hayAvance=datos=>['arsenal','misiones','casas','garaje'].some(c=>datos['bogotown.'+c])

// Deja iguales este equipo y la nube. drive: {leer(), escribir(copia)}.
// elegirNube(nube, local) se pregunta cuando los dos cambiaron por separado: nunca se pisa en silencio.
export async function sincronizar(drive,almacen,elegirNube,ahora=Date.now()){
 const nube=await drive.leer(),local=partida(almacen),vista=+almacen.getItem(MARCA)||0
 const marcar=(fecha,datos)=>{almacen.setItem(MARCA,fecha);almacen.setItem(COPIA,JSON.stringify(datos))}
 if(nube?.datos&&nube.fecha>vista){
  const cambiado=!vista||sinLugar(JSON.parse(almacen.getItem(COPIA)||'null'))!==sinLugar(local)
  if(CLAVES.every(c=>nube.datos[c]===local[c])){marcar(nube.fecha,local);return 'subida'}
  if(!hayAvance(local)||!cambiado||await elegirNube(nube.datos,local)){
   restaurar(almacen,nube.datos);marcar(nube.fecha,partida(almacen))
   return 'traida'
  }
 }
 await drive.escribir({fecha:ahora,datos:local});marcar(ahora,local)
 return 'subida'
}

function drive(token){
 let id=null
 const pedir=async(url,opciones={})=>{
  const r=await fetch('https://www.googleapis.com/'+url,{...opciones,headers:{Authorization:'Bearer '+token,...opciones.headers}})
  if(!r.ok)throw Error('Drive '+r.status)
  return r
 }
 async function buscar(){
  if(id)return id
  const q=encodeURIComponent(`name='${ARCHIVO}'`)
  id=(await(await pedir(`drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id)&orderBy=modifiedTime desc`)).json()).files[0]?.id||null
  return id
 }
 return {
  async leer(){
   if(!await buscar())return null
   return (await pedir(`drive/v3/files/${id}?alt=media`)).json()
  },
  async escribir(copia){
   if(!await buscar()){
    id=(await(await pedir('drive/v3/files',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({name:ARCHIVO,parents:['appDataFolder']})})).json()).id
   }
   await pedir(`upload/drive/v3/files/${id}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(copia)})
  }
 }
}

let libreria=null
export function cargarGoogle(doc=document){
 return libreria??=new Promise((listo,fallo)=>{
  const s=doc.createElement('script')
  s.src='https://accounts.google.com/gsi/client';s.onload=listo
  s.onerror=()=>{libreria=null;fallo(Error('No cargó el inicio de Google'))}
  doc.head.appendChild(s)
 })
}
// Debe llamarse desde un clic y con la librería ya cargada: abre la ventana de Google.
const pedirToken=()=>new Promise((listo,fallo)=>{
 google.accounts.oauth2.initTokenClient({client_id:CLIENTE,scope:CUENTA,
  callback:r=>r.access_token&&google.accounts.oauth2.hasGrantedAllScopes(r,PERMISO)?listo(r):fallo(Error(r.error||'Sin permiso')),
  error_callback:e=>fallo(Error(e.type))}).requestAccessToken()
})

async function guardarPerfil(token,almacen){
 try{
  const r=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+token}})
  if(!r.ok)return
  const {name,given_name,picture}=await r.json()
  almacen.setItem(PERFIL,JSON.stringify({nombre:given_name||name||'',foto:/^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(picture)?picture:''}))
 }catch(e){console.warn('Perfil',e)}
}
export function perfil(almacen=localStorage){
 try{return JSON.parse(almacen.getItem(PERFIL))}catch{return null}
}

const permisoGuardado=()=>{
 try{const g=JSON.parse(sessionStorage.getItem(TOKEN));return g.hasta>Date.now()?g.token:null}catch{return null}
}
export const hayPermiso=()=>!!permisoGuardado()
// Para el aviso en pantalla (panelInicio.js): 'sincronizando', 'guardado' o 'error'.
const avisar=detail=>globalThis.dispatchEvent?.(new CustomEvent('nube',{detail}))
let subir=null
// Sube lo último y suelta el permiso: al volver a entrar se pide el clic. false si no se pudo guardar.
export async function salir(){
 // El juego anota dónde va el jugador antes de subir.
 globalThis.dispatchEvent?.(new Event('antesDeGuardar'))
 // Dos veces: la primera espera una subida que ya estuviera en camino.
 if(!subir||(await subir(),!await subir()))return false
 try{sessionStorage.removeItem(TOKEN)}catch{}
 return true
}
let activa=false
export const guardando=()=>activa

// Entra, junta las dos partidas y sigue subiendo los cambios mientras se juega.
// Sin permiso guardado hay que llamarla desde un clic.
export async function conectar(elegirNube,almacen=localStorage){
 let token=permisoGuardado()
 if(!token){
  const r=await pedirToken();token=r.access_token
  try{sessionStorage.setItem(TOKEN,JSON.stringify({token,hasta:Date.now()+(Number(r.expires_in)||3600)*1000-60000}))}catch{}
 }
 const d=drive(token)
 avisar('sincronizando')
 await guardarPerfil(token,almacen)
 let resultado
 try{resultado=await sincronizar(d,almacen,elegirNube)}
 catch(e){avisar('error');try{sessionStorage.removeItem(TOKEN)}catch{};throw e}
 avisar('guardado')
 activa=true
 let ultima=JSON.stringify(partida(almacen)),enCamino=null
 subir=()=>{
  if(enCamino)return enCamino
  const datos=partida(almacen),texto=JSON.stringify(datos)
  if(texto===ultima)return Promise.resolve(true)
  avisar('sincronizando')
  return enCamino=(async()=>{
   try{
    const fecha=Date.now()
    await d.escribir({fecha,datos});almacen.setItem(MARCA,fecha);almacen.setItem(COPIA,texto);ultima=texto
    avisar('guardado');return true
   }catch(e){console.warn('No se pudo guardar en Google',e);avisar('error');return false}
   finally{enCamino=null}
  })()
 }
 setInterval(subir,30000)
 addEventListener('visibilitychange',()=>{if(document.hidden)subir()})
 return resultado
}
