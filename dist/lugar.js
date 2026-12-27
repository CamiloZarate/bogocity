// Dónde quedó el jugador y en qué vehículo, para retomar ahí (también en otro equipo).
const CLAVE='bogotown.lugar'
export function leerLugar(){
 try{
  const g=JSON.parse(localStorage.getItem(CLAVE))
  return [g?.x,g?.z,g?.a].every(Number.isFinite)?g:null
 }catch{return null}
}
// v: null a pie; 'moto', 'carro' o el nombre de un vehículo comprado.
export function anotar({x,z,a},v){
 try{localStorage.setItem(CLAVE,JSON.stringify({x:+x.toFixed(2),z:+z.toFixed(2),a:+a.toFixed(3),v}))}catch{}
}
