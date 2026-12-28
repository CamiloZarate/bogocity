// Los menús de las tiendas, el taller, el concesionario y las casas se cierran tocando por fuera.
const MENUS=['tienda','ropa','ropero','taller','concesionario','casa']

export function cierraFuera(doc=document){
 let tragar=0
 doc.addEventListener('pointerdown',e=>{
  for(const id of MENUS){
   const m=doc.getElementById(id)
   if(!m||m.hidden||m.contains(e.target))continue
   const salir=m.querySelector('header .salir')
   if(!salir)continue
   // El toque sólo cierra: no llega a lo que haya debajo.
   e.preventDefault();e.stopPropagation();tragar=Date.now()+500
   salir.click()
   return
  }
 },true)
 doc.addEventListener('click',e=>{
  // El clic del botón de cerrar lo dispara el juego (no es de la persona): ese sí pasa.
  if(e.isTrusted&&Date.now()<tragar){tragar=0;e.preventDefault();e.stopPropagation()}
 },true)
}
