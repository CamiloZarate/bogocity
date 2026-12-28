// Gasolineras reales de Bogotá (gasolinerasDatos.js, de OpenStreetMap). Sólo se dibujan las
// cercanas: aviso de la marca, surtidores y marquesina donde no tapen la calle ni un edificio.
import {GASOLINERAS} from './gasolinerasDatos.js'
import {sueloDePie} from './personajes.js'
import {calleCercana} from './espacio.js'

const VER=110,QUITAR=150,MAXIMO=3,COLOR='#ff5a5f'
const TINTAS={Terpel:'#d71920',Primax:'#f58220',Texaco:'#c8102e',Biomax:'#00843d',Petrobras:'#00704a',Esso:'#0b4ea2',Brio:'#e2231a',Mobil:'#0b4ea2',Puma:'#00594c'}

export function gasolineras({T,scene,altura,bloqueo}){
 const lista=GASOLINERAS.map(([x,z,marca])=>({x,z,marca,nombre:marca?'Gasolinera '+marca:'Gasolinera',color:COLOR,g:null}))
 const caja=new T.BoxGeometry(1,1,1),carteles=new Map(),techos=new Map(),puestas=[]
 const gris=new T.MeshStandardMaterial({color:0xc9ccd1,roughness:.55,metalness:.35})
 const blanco=new T.MeshStandardMaterial({color:0xf1f2f4,roughness:.6}),negro=new T.MeshStandardMaterial({color:0x17181b,roughness:.7})
 let reloj=0

 function tinta(marca){
  let m=techos.get(marca)
  if(!m)techos.set(marca,m=new T.MeshStandardMaterial({color:TINTAS[marca]??'#d94841',roughness:.5}))
  return m
 }
 function cartel(marca){
  let m=carteles.get(marca)
  if(m)return m
  const c=document.createElement('canvas');c.width=256;c.height=512
  const g=c.getContext('2d')
  g.fillStyle=TINTAS[marca]??'#d94841';g.fillRect(0,0,256,512)
  g.fillStyle='#fff';g.textAlign='center';g.font='800 '+(marca.length>6?44:58)+'px system-ui'
  g.fillText(marca.toUpperCase()||'GASOLINA',128,96,232)
  g.fillRect(20,140,216,340)
  g.fillStyle='#16181c';g.font='700 34px system-ui'
  for(const [i,[tipo,precio]] of [['CORRIENTE','16.000'],['EXTRA','21.000'],['ACPM','11.000']].entries()){
   g.fillText(tipo,128,196+i*104);g.font='800 50px system-ui';g.fillText('$'+precio,128,248+i*104);g.font='700 34px system-ui'
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  carteles.set(marca,m=new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0x444444,roughness:.6}))
  return m
 }
 function pieza(g,mat,x,y,z,ancho,alto,fondo){
  const m=new T.Mesh(caja,mat);m.position.set(x,y,z);m.scale.set(ancho,alto,fondo);m.receiveShadow=true;g.add(m)
 }
 // Libre: fuera de la calzada y sin muros.
 const libre=(x,z,radio)=>calleCercana(x,z)[0]>radio&&!bloqueo(x,z,radio)
 // Con salida a la calle sin cruzar muros: así no queda encerrada dentro de un edificio.
 function salida(x,z){
  for(let i=0;i<8;i++){
   const u=Math.cos(i*Math.PI/4),v=Math.sin(i*Math.PI/4)
   for(let d=.8;d<=22;d+=.8){
    const X=x+u*d,Z=z+v*d
    if(bloqueo(X,Z,.5))break
    if(calleCercana(X,Z)[0]<0)return true
   }
  }
  return false
 }
 function cabe(x,z,ancho,fondo){
  const nx=Math.ceil(ancho/1.5),nz=Math.ceil(fondo/1.5)
  for(let i=0;i<=nx;i++)for(let k=0;k<=nz;k++)if(!libre(x+(i/nx-.5)*ancho,z+(k/nz-.5)*fondo,.8))return false
  return salida(x,z)
 }
 // El puesto libre más pegado a la calle, cerca del punto real.
 function sitio(q,ancho,fondo){
  let mejor=null,menor=1e9
  for(const r of [0,6,12,18,26])for(let i=0;i<(r?12:1);i++){
   const x=q.x+r*Math.cos(i*Math.PI/6),z=q.z+r*Math.sin(i*Math.PI/6)
   const d=calleCercana(x,z)[0]+r*.15
   if(d<menor&&cabe(x,z,ancho,fondo)){menor=d;mejor=[x,z]}
  }
  return mejor
 }
 function armar(q){
  const g=new T.Group()
  const grande=sitio(q,9,6),chico=grande??sitio(q,3,2)
  if(grande){
   const [x,z]=grande,y=sueloDePie(altura,x,z)-.05,e=new T.Group();e.position.set(x,y,z)
   pieza(e,blanco,0,4.55,0,9.6,.3,6.6);pieza(e,tinta(q.marca),0,4.28,0,9.8,.34,6.8)
   for(const i of [-4,4])for(const k of [-2.4,2.4])pieza(e,gris,i,2.1,k,.24,4.2,.24)
   for(const i of [-1.9,1.9]){
    pieza(e,gris,i,.09,0,1.6,.18,.9);pieza(e,blanco,i,.95,0,.75,1.55,.45);pieza(e,tinta(q.marca),i,1.85,0,.8,.26,.5)
    for(const k of [-1,1])pieza(e,negro,i,1.3,k*.235,.48,.3,.02)
   }
   g.add(e)
  }
  if(chico){
   const x=chico[0]+(grande?6:0),z=chico[1],y=sueloDePie(altura,x,z)
   if(!grande||libre(x,z,.8)){
    const aviso=cartel(q.marca)
    // El aviso lleva la cara impresa a ambos lados.
    pieza(g,[gris,gris,gris,gris,aviso,aviso],x,y+3.4,z,1.7,3.4,.28);pieza(g,gris,x,y+.85,z,.5,1.7,.22)
   }
  }
  q.g=g;scene.add(g);puestas.push(q)
 }
 function quitar(i){
  const q=puestas[i]
  scene.remove(q.g);q.g=null;puestas.splice(i,1)
 }

 return {
  puntos:()=>lista,
  actualizar(dt,x,z){
   if((reloj-=dt)>0)return
   reloj=.7
   for(let i=puestas.length-1;i>=0;i--)if(Math.hypot(puestas[i].x-x,puestas[i].z-z)>QUITAR)quitar(i)
   if(puestas.length>=MAXIMO)return
   // De a una por vez.
   for(const q of lista)if(!q.g&&Math.abs(q.x-x)<VER&&Math.abs(q.z-z)<VER){armar(q);return}
  }
 }
}
