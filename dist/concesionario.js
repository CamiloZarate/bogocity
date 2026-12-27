// Concesionario de alta gama: un vendedor en el andén bajo su letrero. Con E se abre la tienda para comprar motos
// grandes y súper carros con la plata de las misiones. Lo comprado queda guardado y se pide en cualquier local
// (las motos, además, amanecen en el andén de la carrera 16). Sin comprar no se ven ni se pueden tomar (q.oculto).
import {puntoMini} from './personajes.js'
import {arsenal,pesos} from './arsenal.js'
import {tr} from './idioma.js'
import {doble,glifo} from './leyendas.js'

const LOCALES=[
 {nombre:'Sofía',persona:'hombre07',modelo:2,x:5.6,z:-138},          // Chicó, carrera 16
 {nombre:'Andrés',persona:'hombre20',modelo:2,x:103.6,z:1556},       // Unilago
 {nombre:'Julián',persona:'hombre12',modelo:0,x:293.8,z:-3488},      // Calle 127
 {nombre:'Camilo',persona:'hombre03',modelo:2,x:417.8,z:3336},       // Chapinero
 {nombre:'Don Mario',persona:'hombre17',modelo:0,x:-6310.2,z:-4720}  // Suba
]
// Precios altos a propósito: son la meta de muchos encargos.
export const PRECIOS={'Yamaha MT-09':600000,'Kawasaki Z1000':650000,'Yamaha YZF-R1':800000,'BMW S 1000 RR':900000,
 'Ducati Panigale V4':950000,'Suzuki Hayabusa':1000000,'Kawasaki Ninja H2':1200000}
// Por clave de malla (cars.js).
const CARROS={gtr:['Nissan GT-R',1500000],gt3:['Porsche 911 GT3',1800000],p1:['McLaren P1',2500000],
 sf90:['Ferrari SF90 XX',2800000],veneno:['Lamborghini Veneno',3500000],chiron:['Bugatti Chiron',4000000]}
const CLAVE='bogotown.garaje',MORADO=0xff3d7f,COLOR='#ff3d7f'

// Un solo letrero para todos los locales: se ve por las dos caras, sobre dos postes.
function letreros(T,scene,altura){
 const lienzo=document.createElement('canvas');lienzo.width=512;lienzo.height=160
 const g=lienzo.getContext('2d')
 g.fillStyle='#14080d';g.fillRect(0,0,512,160)
 g.strokeStyle=COLOR;g.lineWidth=10;g.strokeRect(8,8,496,144)
 g.textAlign='center';g.fillStyle='#fff';g.font='bold 56px system-ui,sans-serif';g.fillText('CONCESIONARIO',256,76)
 g.fillStyle=COLOR;g.font='bold 34px system-ui,sans-serif';g.fillText('MOTOS · SÚPER CARROS',256,128)
 const textura=new T.CanvasTexture(lienzo);textura.colorSpace=T.SRGBColorSpace
 const cara=new T.MeshBasicMaterial({map:textura}),poste=new T.MeshStandardMaterial({color:0x2a2d31,roughness:.6})
 const tabla=new T.PlaneGeometry(2.6,.82),palo=new T.CylinderGeometry(.05,.05,4,8)
 for(const d of LOCALES){
  const grupo=new T.Group();grupo.position.set(d.x-.9,altura(d.x,d.z),d.z)
  grupo.rotation.y=.8 // en diagonal: se lee desde el andén y desde la calle
  for(const lado of[-1,1]){
   const m=new T.Mesh(tabla,cara);m.position.set(lado*.03,3.6,0);m.rotation.y=lado*Math.PI/2;grupo.add(m)
   const p=new T.Mesh(palo,poste);p.position.set(0,2,lado*1.34);grupo.add(p)
  }
  scene.add(grupo)
 }
}

export function concesionario({hud,say,gente,liberar,alComprar,monturas,autos,bloqueo,pose,ubicar,jugador,T,scene,altura}){
 let propias=[]
 try{propias=JSON.parse(localStorage.getItem(CLAVE))||[]}catch{}
 propias=new Set(propias)
 const venta=[...monturas.filter(q=>PRECIOS[q.modelo]).map(q=>({q,nombre:q.modelo,precio:PRECIOS[q.modelo]})),
  ...autos.filter(q=>CARROS[q.venta]).map(q=>({q,nombre:CARROS[q.venta][0],precio:CARROS[q.venta][1],carro:true}))]
 for(const {q,nombre,carro} of venta)if(!carro){q.oculto=!propias.has(nombre);if(q.oculto)q.obj.visible=false}
 letreros(T,scene,altura)
 const guardar=()=>{try{localStorage.setItem(CLAVE,JSON.stringify([...propias]))}catch{}}

 const estilo=document.createElement('style')
 estilo.textContent=`#concesionario{z-index:20;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,94vw);max-height:82vh;overflow:auto;pointer-events:auto;
  background:#170a11ef;border:2px solid #ff3d7f;border-radius:18px;padding:16px 18px;box-shadow:0 8px 30px #000a;font-size:14px}
  #concesionario header{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:8px}
  #concesionario h3{margin:0;font-size:18px;color:#ff9dc0}#concesionario .plata{font-weight:700;color:var(--lime)}
  #concesionario p{margin:0 0 10px;opacity:.85}
  #concesionario .fila{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;padding:7px 0;border-top:1px solid #ffffff14}
  #concesionario .precio{font-variant-numeric:tabular-nums;opacity:.9}
  #concesionario button{padding:6px 13px;border-radius:16px;background:#ff3d7f;color:#fff;font-weight:600;min-width:86px}
  #concesionario button:disabled{background:#ffffff1a;color:#fff9;cursor:default}
  #concesionario .salir{background:#ffffff26;min-width:0}
  @media(max-width:710px){#concesionario{font-size:12px;padding:12px}}`
 document.head.appendChild(estilo)
 const caja=document.createElement('div')
 caja.id='concesionario';caja.hidden=true
 caja.addEventListener('pointerdown',e=>e.stopPropagation())
 caja.addEventListener('click',e=>e.stopPropagation())
 hud.appendChild(caja)

 let actual=null
 const vendedores=LOCALES.map(d=>gente.crear({...d,color:MORADO,etiqueta:tr('Entrar al concesionario'),alHablar(){abrir(this)}}))
 const panel={get q(){return actual},e:cerrar,raton:true,cerrar(){caja.hidden=true}}
 function abrir(q){actual=q;pintar();caja.hidden=false;gente.abrir(panel);liberar?.()}
 function cerrar(){gente.soltar(panel);panel.cerrar()}
 // Deja el vehículo en un sitio despejado junto al vendedor. false si no hay dónde.
 function entregar({q,carro}){
  for(const r of carro?[6.5,7.5,8.5,10]:[3.5,4,5,6])for(let i=0;i<8;i++){
   const g=i*Math.PI/4,x=actual.x+r*Math.sin(g),z=actual.z+r*Math.cos(g)
   if(bloqueo(x,z,carro?1.6:.9,null,true,0))continue
   q.oculto=false;q.obj.visible=true
   if(carro){
    Object.assign(q,{salud:100,desplazado:true,contacto:0,bahia:false,tomado:false,nivel:0,apoyo:0,inclinacionVial:undefined})
    ubicar(q,x,z,0)
   }else{
    Object.assign(q,{x,z,a:-1.26,px:null,pz:null,nivel:0,vuelco:null,apoyo:0,inclinacionVial:undefined,tomado:false,ocultaCapo:false})
    pose(q)
   }
   return true
  }
  return false
 }
 function pintar(){
  if(!actual)return
  const plata=arsenal.plata
  const filas=venta.map(({q,nombre,precio},i)=>{
   const tuya=propias.has(nombre)
   return `<div class="fila"><b>${nombre}</b><span class="precio">${tuya?tr('Es tuya'):pesos(precio)}</span>
    <button data-i="${i}" ${(tuya?jugador.seat===q:plata<precio)?'disabled':''}>${tuya?tr('Traer'):tr('Comprar')}</button></div>`
  }).join('')
  caja.innerHTML=`<header><h3>${tr('Concesionario de {nombre}',{nombre:actual.nombre})}</h3><span class="plata">${pesos(plata)}</span><button class="salir">${doble(tr('Salir (E)'),tr('Salir')+' '+glifo('B'))}</button></header>
   <p>${tr('Motos grandes y súper carros. Se pagan con la plata de las misiones.')}</p>${filas}`
  caja.querySelector('.salir').onclick=cerrar
  for(const b of caja.querySelectorAll('[data-i]'))b.onclick=()=>{
   const v=venta[b.dataset.i],{q,nombre,precio}=v,tuya=propias.has(nombre)
   if(jugador.seat===q||!tuya&&arsenal.plata<precio)return pintar()
   if(!entregar(v))return say(tr('No hay espacio libre aquí'))
   if(!tuya){arsenal.pagar(precio);propias.add(nombre);guardar();alComprar?.()}
   say(tr('Ya está afuera: {nombre}',{nombre}));cerrar()
  }
 }
 arsenal.alCambiar(()=>{if(!caja.hidden)pintar()})

 return {
  mini(map,p,scale){for(const q of vendedores)if(Math.hypot(q.x-p.x,q.z-p.z)<600)puntoMini(map,p,q.x,q.z,scale,COLOR)},
  puntos:()=>vendedores.map(q=>({x:q.x,z:q.z,nombre:tr('Concesionario'),color:COLOR}))
 }
}
