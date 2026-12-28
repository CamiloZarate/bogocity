// Las bicis y motos cercanas llevan una persona real sentada en lugar del muñeco de piezas (que
// queda para las lejanas y para los caídos). La pose se calcula una vez; en bici las piernas siguen
// los pedales. Comparte mallas y texturas con los peatones.
import {modeloPersona,escenaEditable} from './modelosPersonas.js'
import {PERSONA,puñosRealistas} from './protagonista.js'

const HOMBRES=['hombre20','hombre17','hombre07'],MUJERES=['mujer07','mujer14'],REPARTO='rappi01'
const {sin,cos,acos,atan2,hypot,max,min}=Math

export function pilotosReales({T,p,persona,camara,renderer,escena,mobile=false,flojo=false}){
 // En equipos flojos, muy pocas personas de verdad: cada una es un esqueleto más que mover y dibujar.
 const CERCA=flojo?15:mobile?20:38,SOBRA=8,MAXIMO=flojo?1:mobile?2:9
 const gente=mobile?[HOMBRES[0],MUJERES[0],HOMBRES[1]]:[HOMBRES[0],MUJERES[0],HOMBRES[1],MUJERES[1],HOMBRES[2]]
 const puestos=new Map()
 let turno=0

 // Un casco para todos.
 const esfera=new T.SphereGeometry(1,20,14),media=new T.SphereGeometry(1,20,9,0,Math.PI*2,0,Math.PI*.52)
 const frente=new T.SphereGeometry(1,20,8,Math.PI*.12,Math.PI*.76,Math.PI*.36,Math.PI*.27)
 const pintura=new T.MeshStandardMaterial({color:0x14171c,roughness:.24,metalness:.35})
 const visor=new T.MeshStandardMaterial({color:0x33424f,roughness:.08,metalness:.8})
 function casco(cabeza,moto){
  const base=new T.Mesh(moto?esfera:media,pintura)
  base.position.set(0,moto?.085:.125,.012);base.scale.set(.128,moto?.14:.115,.142)
  cabeza.add(base)
  if(!moto)return
  const v=new T.Mesh(frente,visor)
  v.scale.setScalar(1.035);base.add(v)
 }

 // ---- Pose, en el espacio de la persona (mira hacia +Z) ----
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),D=new T.Vector3(),polo=new T.Vector3(),meta=new T.Vector3()
 const qp=new T.Quaternion(),qa=new T.Quaternion(),qb=new T.Quaternion(),qi=new T.Quaternion(),X=new T.Vector3(1,0,0)
 // Posición y giro de un hueso respecto a la persona, sin contar dónde está la moto.
 function lugar(hueso,raiz,pos,q){
  pos.copy(hueso.position);q.copy(hueso.quaternion)
  for(let n=hueso.parent;n&&n!==raiz;n=n.parent){
   pos.multiply(n.scale).applyQuaternion(n.quaternion).add(n.position);q.premultiply(n.quaternion)
  }
 }
 // Brazo o pierna de dos huesos con la punta en `meta` y el codo o la rodilla hacia `polo`.
 function alcanzar(l,raiz){
  lugar(l.alto,raiz,A,qa)
  qp.copy(qa).multiply(qi.copy(l.alto.quaternion).invert())
  const a=l.bajo.position.length(),b=l.punta.position.length()
  B.copy(meta).sub(A)
  const d=max(.05,min(a+b-.001,B.length()));B.normalize()
  C.copy(polo).addScaledVector(B,-polo.dot(B)).normalize()
  const angulo=acos(max(-1,min(1,(a*a+d*d-b*b)/(2*a*d))))
  D.copy(B).multiplyScalar(cos(angulo)).addScaledVector(C,sin(angulo))
  qa.setFromUnitVectors(C.copy(l.bajo.position).normalize(),D)
  l.alto.quaternion.copy(qi.copy(qp).invert()).multiply(qa)
  // Del codo a la punta.
  C.copy(D).multiplyScalar(a).add(A);D.copy(B).multiplyScalar(d).add(A).sub(C).normalize()
  C.copy(l.punta.position).normalize().applyQuaternion(qa)
  qb.setFromUnitVectors(C,D).multiply(qa)
  l.bajo.quaternion.copy(qi.copy(qa).invert()).multiply(qb)
 }
 function piernas(e,angulo){
  const s=e.puesto
  for(const l of e.piernas){
   const k=l.k
   if(s.moto)meta.set(k*s.pie[0],s.pie[1]+.03,-s.pie[2])
   else{
    // k es +1 a la izquierda de la persona; en la bici ése es el lado -1.
    const lado=-k
    meta.set(k*s.px,s.crank[1]+.148*cos(angulo)*lado+.091,-(s.crank[2]-.148*sin(angulo)*lado+.09))
   }
   polo.set(k*.12,.4,1);alcanzar(l,e.g)
  }
 }
 function sentar(e){
  const s=e.puesto,g=e.g,hueso=n=>g.getObjectByName(n)
  const cadera=hueso('Hips'),lomo=atan2(s.lean,s.shoulder-s.hip)
  // La cadera se lleva al sillín: se corrige lo que falte desde donde está.
  lugar(cadera,g,A,qa)
  cadera.position.y+=s.hip+.035-A.y;cadera.position.z+=-s.sz-A.z
  for(const [n,parte] of [['Spine',.65],['Chest',.45],['Neck',-.45],['Head',-.4]])hueso(n)?.quaternion.setFromAxisAngle(X,lomo*parte)
  const miembro=(a,b,c,k)=>({alto:hueso(a),bajo:hueso(b),punta:hueso(c),k})
  e.piernas=['L','R'].map((l,i)=>miembro('UpperLeg_'+l,'LowerLeg_'+l,'Foot_'+l,i?-1:1))
  for(const [i,l] of ['L','R'].entries()){
   const brazo=miembro('UpperArm_'+l,'LowerArm_'+l,'Hand_'+l,i?-1:1)
   meta.set(brazo.k*s.hx,s.manoY+.02,-s.manoZ-.055);polo.set(brazo.k*.7,-1,-.25);alcanzar(brazo,g)
  }
  piernas(e,0)
  if(!s.auto)casco(hueso('Head'),s.moto)
 }

 // ---- Poner y quitar ----
 function muneco(q,ver){
  const {rider,puesto}=q.obj.userData
  for(const m of rider.children){
   if(!m.isMesh||m.material.map||m===e0(q))continue
   m.visible=ver
  }
  // En bici el mismo lote trae las piernas, las bielas y los pedales: sólo se esconden las piernas.
  puesto.pedales?.g.setDrawRange(ver?0:puesto.pedales.finPiernas,Infinity)
 }
 // La malla con los pedales, que sigue a la vista.
 function e0(q){
  const g=q.obj.userData.puesto.pedales?.g
  return g?q.obj.userData.rider.children.find(m=>m.geometry===g):null
 }
 function poner(q,clave){
  const e={g:null,clave,puesto:q.obj.userData.puesto,piernas:null,angulo:0,listo:false}
  puestos.set(q,e)
  modeloPersona(clave).then(modelo=>{
   if(puestos.get(q)!==e)return
   const g=modelo.clone(modelo.scene)
   g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false}})
   e.g=g;sentar(e)
   g.rotation.y=Math.PI
   q.obj.userData.rider.add(g);muneco(q,false);e.listo=true
  }).catch(x=>{console.warn('Piloto',x)})
 }
 // Cada copia de una persona trae su textura de huesos en la gráfica: si no se libera, la memoria
 // se llena jugando y el celular cierra los gráficos.
 const liberar=g=>g.traverse(o=>o.skeleton?.dispose())
 function quitar(q){
  const e=puestos.get(q)
  if(!e)return
  puestos.delete(q)
  if(e.g){e.g.removeFromParent();liberar(e.g);muneco(q,true)}
 }

 // ---- Conductores de los carros ----
 const AUTO_CERCA=flojo?9:mobile?11:22,AUTOS=flojo?0:mobile?1:6
 const AL_VOLANTE={auto:true,moto:true,hip:-.035,sz:0,shoulder:.43,lean:.07,hx:.17,manoY:.27,manoZ:-.4,pie:[.14,-.42,-.48]}
 const conductores=new Map()
 // El muñeco se manda a una capa que la cámara no dibuja: cars.js sigue decidiendo cuándo hay conductor.
 function bajar(q){
  const e=conductores.get(q)
  if(!e)return
  conductores.delete(q);e.muneco.layers.set(0)
  if(e.g){e.g.removeFromParent();liberar(e.g)}
 }
 function sentarConductor(q){
  const muneco=q.persona,mio=p.seat===q,e={g:null,muneco,clave:mio?persona()??PERSONA:gente[turno++%gente.length]}
  conductores.set(q,e)
  modeloPersona(e.clave).then(modelo=>{
   if(conductores.get(q)!==e)return
   const g=modelo.clone(modelo.scene)
   let alto=0
   g.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false
    o.geometry.boundingBox||o.geometry.computeBoundingBox();alto=max(alto,o.geometry.boundingBox.max.y)
   })
   e.g=g
   lugar(g.getObjectByName('Hips'),g,A,qa)
   const desdeCadera=alto-A.y
   sentar({g,puesto:AL_VOLANTE,piernas:null})
   muneco.geometry.boundingBox||muneco.geometry.computeBoundingBox()
   const caja=muneco.geometry.boundingBox,escala=max(.85,min(1.05,(caja.max.y-caja.min.y)/desdeCadera))
   g.scale.setScalar(escala)
   g.position.set((caja.min.x+caja.max.x)/2,caja.min.y+.02,caja.max.z-.2).add(muneco.position)
   g.rotation.y=Math.PI
   muneco.parent.add(g);muneco.layers.set(31)
  }).catch(x=>{console.warn('Conductor',x)})
 }
 function revisarAuto(q){
  const e=conductores.get(q),m=q.persona
  const d=hypot(q.x-p.x,q.z-p.z)
  const sirve=m&&m.visible&&q.obj.visible&&d<AUTO_CERCA+(e?SOBRA:0)
  if(e){
   // Otra carrocería o ya no hay quien maneje.
   if(!sirve||e.muneco!==m||p.seat===q&&e.clave!==(persona()??PERSONA))bajar(q)
  }else if(sirve&&(conductores.size<AUTOS||p.seat===q))sentarConductor(q)
 }

 // ---- Primera persona: las manos propias agarrando el timón o el manubrio de cada vehículo ----
 // Ancho, alto y distancia al frente del agarre, respecto a los ojos.
 const CARROS={
  auto:{r:.17,grosor:0,y:-.23,z:.47,giro:-.32},
  alto:{r:.19,grosor:0,y:-.25,z:.46,giro:-.55},
  deportivo:{r:.152,grosor:1,y:-.22,z:.45,giro:-.18}
 }
 const MOTOS={
  urbana:{ancho:.29,y:-.28,z:.46,tanque:true},
  deportiva:{ancho:.245,y:-.3,z:.47,tanque:true,cupula:true},
  trail:{ancho:.33,y:-.25,z:.45,tanque:true,cupula:true},
  scooter:{ancho:.27,y:-.27,z:.44,carenaje:true},
  bici:{ancho:.25,y:-.29,z:.46,bici:true}
 }
 // La guardia se acomoda a la pantalla (acomodar): en un celular parado las manos van juntas y más arriba.
const PUNOS={ancho:.17,y:-.19,z:.38}
function acomodar(camara){
 const alto=Math.tan(camara.fov*Math.PI/360),parada=camara.aspect<1
 PUNOS.z=parada?.44:.38
 PUNOS.ancho=Math.min(.17,alto*camara.aspect*PUNOS.z*.47)
 PUNOS.y=-alto*PUNOS.z*(parada?.3:.55)
}
 const POSE_VISTA={auto:true,moto:true,hip:0,sz:0,shoulder:.43,lean:.09,hx:.2,manoY:.3,manoZ:-.4,pie:[.14,-.42,-.45]}
 const vista=new T.Group();vista.visible=false
 const cuero=new T.MeshStandardMaterial({color:0x17181b,roughness:.55,metalness:.1})
 const metal=new T.MeshStandardMaterial({color:0x8a9096,roughness:.3,metalness:.85})
 const tablero=new T.MeshStandardMaterial({color:0x14161a,roughness:.8})
 const pintado=new T.MeshStandardMaterial({color:0x555a60,roughness:.28,metalness:.45})
 const rojo=new T.MeshStandardMaterial({color:0xd4202a,roughness:.5})
 const vidrio=new T.MeshStandardMaterial({color:0x9fb8cc,roughness:.05,metalness:.2,transparent:true,opacity:.2,depthWrite:false})
 function pieza(grupo,geo,mat,x,y,z,rx=0,ry=0,rz=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.frustumCulled=false;grupo.add(m);return m
 }

 // ---- Retrovisores: una sola imagen de lo que hay detrás, repartida entre los espejos ----
 const imagen=new T.WebGLRenderTarget(mobile?192:384,mobile?64:128,{type:T.HalfFloatType})
 const detras=new T.PerspectiveCamera(27,3,.3,mobile?70:130)
 const reflejo=new T.MeshBasicMaterial({map:imagen.texture})
 const CADA=flojo?12:mobile?5:2
 let cuadro=0
 // desde y hasta: la franja de la imagen que le toca; va invertida, como en un espejo.
 function espejo(grupo,desde,hasta,ancho,alto){
  const g=new T.Group(),geo=new T.PlaneGeometry(1,1),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)?desde:hasta)
  pieza(g,new T.BoxGeometry(1,1,1),cuero,0,0,-.008).scale.set(ancho*1.1,alto*1.18,.012)
  pieza(g,geo,reflejo,0,0,0).scale.set(ancho,alto,1)
  grupo.add(g);return g
 }
 const atras=new T.Vector3(),ojo=new T.Vector3()
 function mirarAtras(){
  if(!renderer||cuadro++%CADA)return
  camara.getWorldPosition(ojo);camara.getWorldDirection(atras);atras.y=0;atras.normalize().negate()
  detras.position.copy(ojo);detras.position.y+=.12
  detras.lookAt(atras.multiplyScalar(10).add(detras.position).setY(ojo.y-.35))
  const antesDe=renderer.getRenderTarget(),sombras=renderer.shadowMap.autoUpdate
  renderer.shadowMap.autoUpdate=false;vista.visible=false
  renderer.setRenderTarget(imagen);renderer.clear();renderer.render(escena,detras)
  renderer.setRenderTarget(antesDe);renderer.shadowMap.autoUpdate=sombras;vista.visible=true
 }

 let mandos=null,propio=null,rumbo=0,giro=0,antes=false,estilo=null,vehiculo=null,aspecto=0
 function armarMandos(){
  const caja=new T.BoxGeometry(1,1,1),barra=new T.CylinderGeometry(1,1,1,12),bola=new T.SphereGeometry(1,20,12)
  const carro=new T.Group(),timon=new T.Group()
  // Timón: dos grosores de aro, tres radios, centro y marca de arriba del deportivo.
  const aros=[new T.TorusGeometry(1,.095,10,44),new T.TorusGeometry(1,.14,10,44)].map(g=>pieza(timon,g,cuero,0,0,0))
  const radios=[0,Math.PI,-Math.PI/2].map(a=>pieza(timon,caja,cuero,Math.cos(a)*.5,Math.sin(a)*.5,0,0,0,a))
  for(const m of radios)m.scale.set(1,.16,.08)
  const centro=pieza(timon,bola,tablero,0,0,0);centro.scale.set(.3,.27,.16)
  const marca=pieza(timon,caja,rojo,0,1,0);marca.scale.set(.16,.3,.3)
  carro.add(timon)
  const salpicadero=pieza(carro,bola,tablero,0,-.52,-.72);salpicadero.scale.set(1.3,.16,.2)
  const capo=pieza(carro,bola,pintado,0,-.6,-1.45);capo.scale.set(1.05,.17,.75)
  const relojes=pieza(carro,caja,cuero,0,-.36,-.66,-.3);relojes.scale.set(.3,.07,.05)
  const franja=pieza(carro,caja,rojo,0,-.4,-.56);franja.scale.set(1.7,.007,.01)
  const central=espejo(carro,.32,.68,.2,.062),lateral=espejo(carro,0,.36,.17,.11)
  // Manubrio: tubo, puños, manilares, tanque o carenaje, velocímetro y espejos.
  const moto=new T.Group(),dir=new T.Group(),barraM=new T.Group(),retro=new T.Group()
  const tubo=pieza(barraM,barra,metal,0,0,0,0,0,Math.PI/2)
  const punos=[-1,1].map(s=>pieza(barraM,barra,cuero,0,0,0,0,0,Math.PI/2))
  const palancas=[-1,1].map(s=>pieza(barraM,barra,metal,0,.004,-.045,0,0,Math.PI/2))
  const vastago=pieza(dir,barra,metal,0,-.08,-.03,.35);vastago.scale.set(.028,.17,.028)
  const reloj=pieza(dir,caja,tablero,0,.035,-.05,-.5);reloj.scale.set(.11,.055,.03)
  const izquierdo=espejo(retro,0,.4,.11,.062),derecho=espejo(retro,.6,1,.11,.062)
  const tallos=[-1,1].map(s=>pieza(retro,barra,metal,0,.05,-.02,0,0,-s*.55))
  for(const m of tallos)m.scale.set(.006,.12,.006)
  dir.add(barraM,retro);moto.add(dir)
  const tanque=pieza(moto,bola,pintado,0,-.47,-.5);tanque.scale.set(.15,.12,.26)
  const carenaje=pieza(moto,bola,pintado,0,-.5,-.66);carenaje.scale.set(.27,.2,.12)
  const cupula=pieza(moto,new T.SphereGeometry(1,20,10,Math.PI*1.2,Math.PI*.6,Math.PI*.22,Math.PI*.3),vidrio,0,-.5,-.45);cupula.scale.set(.24,.3,.22)
  vista.add(carro,moto)
  return {carro,timon,aros,radios,marca,capo,franja,central,lateral,moto,dir,tubo,punos,palancas,reloj,retro,izquierdo,derecho,tallos,tanque,carenaje,cupula}
 }
 const caja3=new T.Box3()
 // Cada vehículo pone su estilo, su medida y su color.
 function estiloDe(q){
  if(q.ride){
   const s=q.obj.userData.puesto,n=String(q.modelo??'')+' '+String(q.real??q.obj.userData.real??'')
   const tipo=q.tipo==='bike'?'bici':s?.forma==='scooter'||s?.forma==='classic'||/vespa|scooter|nmax|pcx|bws/i.test(n)?'scooter':s?.forma==='trail'?'trail':/mt.?\d|z\d{3}|ninja|cbr|gsx|duke|yzf|ducati|bmw/i.test(n)?'deportiva':'urbana'
   const e=MOTOS[tipo]
   return {moto:true,tipo,...e,color:q.color}
  }
  caja3.setFromObject(q.obj)
  const alto=caja3.max.y-caja3.min.y,tipo=alto>1.66?'alto':alto<1.37?'deportivo':'auto'
  return {moto:false,tipo,...CARROS[tipo],color:q.pintura?.color??q.color}
 }
 function ajustar(){
  const m=mandos,e=estilo,f=Math.tan(camara.fov*Math.PI/360)*camara.aspect
  if(e.color!=null)pintado.color.set(e.color)
  m.carro.visible=!e.moto;m.moto.visible=e.moto
  if(!e.moto){
   m.timon.position.set(0,e.y,-e.z);m.timon.rotation.x=e.giro;m.timon.scale.setScalar(e.r)
   m.aros[0].visible=!e.grosor;m.aros[1].visible=!!e.grosor
   m.marca.visible=m.franja.visible=e.tipo==='deportivo'
   m.capo.position.y=e.tipo==='alto'?-.54:e.tipo==='deportivo'?-.66:-.6
   m.central.position.set(Math.min(.16,f*.5*.4),.235,-.5)
   m.lateral.position.set(-Math.min(.5,f*.55*.74),-.115,-.55);m.lateral.rotation.y=.35
  }else{
   m.dir.position.set(0,e.y,-e.z)
   m.tubo.scale.set(.0125,e.ancho*2+.07,.0125)
   for(const [i,s] of [-1,1].entries()){
    m.punos[i].position.x=s*e.ancho;m.punos[i].scale.set(.019,.11,.019)
    m.palancas[i].position.x=s*(e.ancho-.04);m.palancas[i].scale.set(.006,.13,.006)
    m.tallos[i].position.x=s*(e.ancho-.075)
   }
   m.palancas[0].visible=m.palancas[1].visible=!e.bici
   m.retro.visible=m.reloj.visible=!e.bici
   const lado=Math.min(e.ancho+.02,f*.5*.8)
   m.izquierdo.position.set(-lado,.135,-.02);m.derecho.position.set(lado,.135,-.02)
   m.tanque.visible=!!e.tanque;m.carenaje.visible=!!e.carenaje;m.cupula.visible=!!e.cupula
  }
 }
 function armarPropio(clave){
  const e={clave,g:null,brazos:null,piel:null,medida:null,ojos:new T.Vector3(),modo:'',golpe:-1}
  propio=e
  modeloPersona(clave).then(modelo=>{
   if(propio!==e)return
   // Copia propia de la geometría: los dedos que cierran son un morph.
   const g=escenaEditable(modelo,false)
   e.medida=puñosRealistas(T,g,3.7)
   g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.frustumCulled=false}})
   const hueso=n=>g.getObjectByName(n)
   const reposo=['L','R'].map(l=>{
    const h=hueso('Hand_'+l),q=new T.Quaternion();h.getWorldQuaternion(q)
    const largo=h.position.clone().applyQuaternion(h.parent.getWorldQuaternion(new T.Quaternion())).normalize()
    return {q,largo}
   })
   sentar({g,puesto:POSE_VISTA,piernas:null})
   lugar(hueso('Head'),g,e.ojos,qa);e.ojos.y+=.08
   // Sin cabeza: la cámara está en sus ojos.
   hueso('Neck').scale.setScalar(.001)
   e.brazos=['L','R'].map((l,i)=>({alto:hueso('UpperArm_'+l),bajo:hueso('LowerArm_'+l),punta:hueso('Hand_'+l),k:i?-1:1,reposo:reposo[i]}))
   g.rotation.y=Math.PI;g.position.set(0,-e.ojos.y,e.ojos.z+.07)
   e.piel=g.getObjectByProperty('isSkinnedMesh',true)
   e.g=g;vista.add(g)
  }).catch(x=>{console.warn('Manos',x)})
 }
 // Orientar la mano: hacia dónde van los dedos y hacia dónde mira la palma.
 const lado=new T.Vector3(),M0=new T.Matrix4(),M1=new T.Matrix4(),d=new T.Vector3(),n=new T.Vector3(),t=new T.Vector3()
 function base(m,largo,palma){
  d.copy(largo).normalize();n.copy(palma).addScaledVector(d,-n.copy(palma).dot(d)).normalize();t.crossVectors(d,n)
  return m.makeBasis(d,n,t)
 }
 const dedos=new T.Vector3(),palma=new T.Vector3(),mano=new T.Quaternion(),reves=new T.Quaternion()
 let zurda=1,pegando=false
 function manos(e,modo,golpe){
  const punos=modo==='punos',moto=modo==='manubrio'
  const v=punos?PUNOS:estilo
  const cierre=punos?1:moto?.62:.55
  for(const [i,l] of e.brazos.entries()){
   const k=l.k,// Un puño y luego el otro.
   pega=punos&&golpe>=0&&golpe<1&&i===zurda?sin(golpe*Math.PI):0
   if(punos){dedos.set(-k*.22,.12,1);palma.set(-k*.45,-1,0)}
   else if(moto){dedos.set(-k*.12,-.3,1);palma.set(0,-1,-.25)}
   else{dedos.set(-k*.3,.1,1);palma.set(-k,0,0)}
   dedos.normalize();palma.addScaledVector(dedos,-palma.dot(dedos)).normalize()
   // Punto que rodean los dedos, del espacio de la cámara al de la persona.
   const ancho=punos?v.ancho:moto?v.ancho:v.r*.97
   meta.set(k*ancho*(1-pega*.85),e.ojos.y+v.y+pega*.13,e.ojos.z+.07+v.z+pega*.3)
   const m=e.medida
   if(m)meta.addScaledVector(dedos,-m.nudillo).addScaledVector(palma,-m.palma)
   polo.set(k*.75,-1,-.2);alcanzar(l,e.g)
   // Después del brazo, la muñeca.
   base(M0,l.reposo.largo,lado.set(-k,0,0));base(M1,dedos,palma)
   mano.setFromRotationMatrix(M1.multiply(M0.transpose())).multiply(l.reposo.q)
   lugar(l.bajo,e.g,A,qa);l.punta.quaternion.copy(reves.copy(qa).invert()).multiply(mano)
   if(e.piel.morphTargetInfluences)e.piel.morphTargetInfluences[i]=cierre
  }
 }
 // modo: 'volante', 'manubrio', 'punos' o null.
 function primera(dt,modo,golpe=-1){
  if(!modo){if(antes){vista.visible=false;antes=false;vehiculo=null}return}
  if(!antes){
   antes=true;rumbo=p.a;giro=0;cuadro=0;aspecto=0
   if(!vista.parent){camara.add(vista);mandos=armarMandos()}
   vista.visible=true
  }
  const clave=persona()??PERSONA
  if(propio?.clave!==clave){propio?.g?.removeFromParent();armarPropio(clave)}
  const manejando=modo!=='punos'
  if(!manejando){
   if(golpe>=0&&!pegando)zurda=1-zurda
   pegando=golpe>=0
   if(aspecto!==camara.aspect){aspecto=camara.aspect;acomodar(camara);if(propio)propio.modo=''}
  }
  if(manejando&&(vehiculo!==p.seat||aspecto!==camara.aspect)){
   vehiculo=p.seat;aspecto=camara.aspect;estilo=estiloDe(p.seat);ajustar()
   if(propio)propio.modo=''
  }
  if(!manejando){mandos.carro.visible=mandos.moto.visible=false;if(vehiculo){vehiculo=null;aspecto=0}}
  else{
   const dA=atan2(sin(p.a-rumbo),cos(p.a-rumbo));rumbo=p.a
   giro+=(max(-.2,min(.2,dt>0?dA/dt*.28:0))-giro)*min(1,dt*8)
   mandos.timon.rotation.z=-giro;mandos.dir.rotation.y=-giro*.6
   mirarAtras()
  }
  const e=propio
  if(!e?.g)return
  if(e.modo!==modo||e.golpe!==golpe){e.modo=modo;e.golpe=golpe;manos(e,modo,golpe)}
 }

 function revisar(q){
  const datos=q.obj.userData
  if(!datos.puesto)return
  const mio=p.seat===q,d=hypot(q.x-p.x,q.z-p.z),e=puestos.get(q)
  const sirve=q.obj.visible&&datos.rider.visible&&!q.vuelco&&(mio||d<CERCA+(e?SOBRA:0))
  if(e){
   // Si el jugador se cambió de ropa, se vuelve a armar.
   if(!sirve||mio&&e.clave!==(persona()??PERSONA)){quitar(q);return}
   if(e.listo&&!e.puesto.moto){
    const angulo=datos.wheels[0].rotation.x*(-.48)
    if(angulo!==e.angulo){e.angulo=angulo;piernas(e,angulo)}
   }
  }else if(sirve&&(mio||puestos.size<MAXIMO)){
   poner(q,mio?persona()??PERSONA:q.carga?REPARTO:gente[turno++%gente.length])
  }
 }

 return {
  actualizar(rides,autos,trafico){
   for(const q of autos)revisarAuto(q)
   for(const q of trafico)revisarAuto(q)
   for(const q of conductores.keys())if(!q.obj.parent||!q.obj.visible)bajar(q)
   for(const q of rides)revisar(q)
   const ligeros=p.movilidad?.ligeros
   if(ligeros)for(const q of ligeros)revisar(q)
   // Las que salieron de las dos listas.
   for(const q of puestos.keys())if(!q.obj.parent||!q.obj.visible)quitar(q)
  },
  primera,
  get cuantos(){return puestos.size},
  get manejando(){return conductores.size}
 }
}
