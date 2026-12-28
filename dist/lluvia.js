// Aguaceros bogotanos: llegan de repente, mojan la calle (el carro agarra y frena menos) y escampan.
// Las gotas son un solo objeto que se mueve en la tarjeta gráfica alrededor de la cámara.
import {tr} from './idioma.js'

const CAJA=36,ALTO=18,ENTRADA=9
const entre=(a,b)=>a+Math.random()*(b-a)

export function lluvia({T,scene,camera,say,contexto,nublar,mobile=false,forzada=new URLSearchParams(location.search).get('lluvia')}){
 const tiempo={value:0},centro={value:new T.Vector3()}
 const n=mobile?1200:2600,puntos=new Float32Array(n*6),cola=new Float32Array(n*2)
 for(let i=0;i<n;i++){
  const x=Math.random()*CAJA,y=Math.random()*ALTO,z=Math.random()*CAJA
  puntos.set([x,y,z,x,y,z],i*6);cola[i*2+1]=1
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(puntos,3))
 g.setAttribute('cola',new T.BufferAttribute(cola,1))
 const material=new T.LineBasicMaterial({color:0xc6d6ea,transparent:true,opacity:0,depthWrite:false,fog:false})
 material.onBeforeCompile=s=>{
  s.uniforms.tiempo=tiempo;s.uniforms.centro=centro
  s.vertexShader='uniform float tiempo;uniform vec3 centro;attribute float cola;\n'+s.vertexShader.replace('#include <begin_vertex>',
   `vec3 transformed=vec3(mod(position.x-centro.x,${CAJA}.)-${CAJA/2}.,mod(position.y-tiempo*21.,${ALTO}.)-7.+cola*1.15,mod(position.z-centro.z,${CAJA}.)-${CAJA/2}.);`)
 }
 const gotas=new T.LineSegments(g,material)
 gotas.frustumCulled=false;gotas.visible=false;scene.add(gotas)

 // El cielo encapotado: un velo gris sobre la escena, debajo de los controles.
 const velo=document.createElement('div')
 velo.id='velo'
 velo.style.cssText='position:fixed;inset:0;pointer-events:none;background:linear-gradient(#313d4f,#56657a);opacity:0'
 document.querySelector('#game')?.after(velo)

 let k=0,lloviendo=false,falta=entre(700,1500),paso=-1,ruido=null,volumen=null

 // Ruido filtrado que se repite: suena a agua sin descargar ningún archivo.
 function sonar(){
  const c=contexto()
  if(!c)return
  if(!ruido){
   const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0)
   for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
   ruido=c.createBufferSource();ruido.buffer=b;ruido.loop=true
   const filtro=c.createBiquadFilter();filtro.type='bandpass';filtro.frequency.value=2400;filtro.Q.value=.5
   volumen=c.createGain();volumen.gain.value=0
   ruido.connect(filtro);filtro.connect(volumen);volumen.connect(c.destination);ruido.start()
  }
  volumen.gain.value=k*.11
 }

 return {
  // 0 seco, 1 aguacero.
  get fuerza(){return k},
  actualizar(dt,bajoTecho){
   if(forzada===null&&(falta-=dt)<=0){
    lloviendo=!lloviendo
    falta=lloviendo?entre(60,110):entre(1200,2400)
    say(lloviendo?tr('¡Se vino el aguacero! Calles resbalosas y domicilios mejor pagos.'):tr('Ya escampó'))
   }
   const meta=forzada!==null?(forzada==='0'?0:1):lloviendo?1:0
   k=meta>k?Math.min(meta,k+dt/ENTRADA):Math.max(meta,k-dt/ENTRADA)
   const escalon=Math.round(k*20)
   if(escalon!==paso){paso=escalon;nublar(escalon/20);velo.style.opacity=escalon/20*.38}
   gotas.visible=k>0&&!bajoTecho
   if(k>0){
    tiempo.value=(tiempo.value+dt)%600
    centro.value.copy(camera.position);gotas.position.copy(camera.position)
    material.opacity=.8*k
   }
   if(k>0||volumen)sonar()
  }
 }
}
