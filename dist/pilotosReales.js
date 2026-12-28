// Las bicis y motos cercanas llevan una persona real sentada en lugar del muñeco de piezas (que
// queda para las lejanas y para los caídos). La pose se calcula una vez; en bici las piernas siguen
// los pedales. Comparte mallas y texturas con los peatones.
import {modeloPersona} from './modelosPersonas.js'
import {PERSONA} from './protagonista.js'

const HOMBRES=['hombre20','hombre17','hombre07'],MUJERES=['mujer07','mujer14'],REPARTO='rappi01'
const {sin,cos,acos,atan2,hypot,max,min}=Math

export function pilotosReales({T,p,persona,camara,mobile=false}){
 const CERCA=mobile?20:38,SOBRA=8,MAXIMO=mobile?3:9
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
 function quitar(q){
  const e=puestos.get(q)
  if(!e)return
  puestos.delete(q)
  if(e.g){e.g.removeFromParent();muneco(q,true)}
 }

 // ---- Conductores de los carros ----
 const AUTO_CERCA=mobile?11:22,AUTOS=mobile?2:6
 const AL_VOLANTE={auto:true,moto:true,hip:-.035,sz:0,shoulder:.43,lean:.07,hx:.17,manoY:.27,manoZ:-.4,pie:[.14,-.42,-.48]}
 const conductores=new Map()
 // El muñeco se manda a una capa que la cámara no dibuja: cars.js sigue decidiendo cuándo hay conductor.
 function bajar(q){
  const e=conductores.get(q)
  if(!e)return
  conductores.delete(q);e.muneco.layers.set(0);e.g?.removeFromParent()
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

 // ---- Primera persona: las manos propias, con timón o manubrio ----
 // Manos respecto a los ojos: ancho, alto y distancia al frente.
 const VISTAS={volante:{mx:.17,my:-.23,mz:.47},manubrio:{mx:.29,my:-.27,mz:.46},punos:{mx:.17,my:-.21,mz:.36}}
 const POSE_VISTA={auto:true,moto:true,hip:0,sz:0,shoulder:.43,lean:.09,hx:.2,manoY:.3,manoZ:-.4,pie:[.14,-.42,-.45]}
 const vista=new T.Group();vista.visible=false
 const cuero=new T.MeshStandardMaterial({color:0x17181b,roughness:.55,metalness:.1})
 const metal=new T.MeshStandardMaterial({color:0x6b7076,roughness:.35,metalness:.8})
 const tablero=new T.MeshStandardMaterial({color:0x0f1113,roughness:.85})
 function pieza(grupo,geo,mat,x,y,z,rx=0,ry=0,rz=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.frustumCulled=false;grupo.add(m);return m
 }
 let mandos=null,propio=null,rumbo=0,giro=0,antes=false
 function armarMandos(){
  const caja=new T.BoxGeometry(1,1,1),barra=new T.CylinderGeometry(1,1,1,12)
  // Timón: aro, tres radios y centro; detrás, el tablero.
  const carro=new T.Group(),timon=new T.Group(),v=VISTAS.volante
  pieza(timon,new T.TorusGeometry(v.mx,.017,10,40),cuero,0,0,0)
  for(const a of [0,Math.PI,-Math.PI/2])pieza(timon,caja,cuero,Math.cos(a)*v.mx/2,Math.sin(a)*v.mx/2,0,0,0,a).scale.set(v.mx,.028,.014)
  pieza(timon,barra,metal,0,0,0,Math.PI/2).scale.set(.045,.03,.045)
  timon.position.set(0,v.my,-v.mz-.03);timon.rotation.x=-.32;carro.add(timon)
  pieza(carro,caja,tablero,0,v.my-.2,-v.mz-.2).scale.set(1.7,.17,.24)
  pieza(carro,caja,tablero,0,v.my-.1,-v.mz-.22,-.25).scale.set(.34,.07,.1)
  // Manubrio: tubo, puños, espejos y velocímetro.
  const moto=new T.Group(),dir=new T.Group(),m=VISTAS.manubrio,espejos=new T.Group()
  pieza(dir,barra,metal,0,0,0,0,0,Math.PI/2).scale.set(.014,m.mx*2+.08,.014)
  for(const s of [-1,1]){
   pieza(dir,barra,cuero,s*m.mx,0,0,0,0,Math.PI/2).scale.set(.022,.11,.022)
   pieza(espejos,barra,metal,s*.24,.06,-.03,0,0,-s*.5).scale.set(.006,.13,.006)
   pieza(espejos,esfera,cuero,s*.285,.118,-.03).scale.set(.05,.028,.016)
  }
  pieza(dir,barra,metal,0,-.07,-.03,.35).scale.set(.028,.16,.028)
  const reloj=pieza(espejos,caja,tablero,0,.035,-.04,-.5);reloj.scale.set(.12,.06,.03)
  dir.add(espejos);dir.position.set(0,m.my-.01,-m.mz-.04);moto.add(dir)
  vista.add(carro,moto)
  return {carro,timon,moto,dir,espejos}
 }
 function armarPropio(clave){
  const e={clave,g:null,brazos:null,ojos:new T.Vector3(),modo:''}
  propio=e
  modeloPersona(clave).then(modelo=>{
   if(propio!==e)return
   const g=modelo.clone(modelo.scene)
   g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.frustumCulled=false}})
   const hueso=n=>g.getObjectByName(n)
   sentar({g,puesto:POSE_VISTA,piernas:null})
   lugar(hueso('Head'),g,e.ojos,qa);e.ojos.y+=.08
   // Sin cabeza: la cámara está en sus ojos.
   hueso('Neck').scale.setScalar(.001)
   e.brazos=['L','R'].map((l,i)=>({alto:hueso('UpperArm_'+l),bajo:hueso('LowerArm_'+l),punta:hueso('Hand_'+l),k:i?-1:1}))
   g.rotation.y=Math.PI;g.position.set(0,-e.ojos.y,e.ojos.z+.07)
   e.g=g;vista.add(g)
  }).catch(x=>{console.warn('Manos',x)})
 }
 function manos(e,modo,golpe){
  const v=VISTAS[modo]
  for(const [i,l] of e.brazos.entries()){
   const pega=modo==='punos'&&golpe>=0&&golpe<1&&i===1?sin(golpe*Math.PI):0
   meta.set(l.k*v.mx*(1-pega*.6),e.ojos.y+v.my+pega*.08,e.ojos.z+v.mz-.07+pega*.22)
   polo.set(l.k*.7,-1,-.25);alcanzar(l,e.g)
  }
 }
 // modo: 'volante', 'manubrio', 'punos' o null.
 function primera(dt,modo,golpe=-1){
  if(!modo){if(antes){vista.visible=false;antes=false}return}
  if(!antes){
   antes=true;rumbo=p.a;giro=0
   if(!vista.parent){camara.add(vista);mandos=armarMandos()}
   vista.visible=true
  }
  const clave=persona()??PERSONA
  if(propio?.clave!==clave){propio?.g?.removeFromParent();armarPropio(clave)}
  const dA=atan2(sin(p.a-rumbo),cos(p.a-rumbo));rumbo=p.a
  giro+=(max(-.22,min(.22,dt>0?dA/dt*.3:0))-giro)*min(1,dt*8)
  mandos.carro.visible=modo==='volante';mandos.moto.visible=modo==='manubrio'
  mandos.timon.rotation.z=-giro;mandos.dir.rotation.y=-giro*.6
  mandos.espejos.visible=p.seat?.tipo!=='bike'
  const e=propio
  if(!e?.g)return
  if(e.modo!==modo||modo==='punos'){e.modo=modo;manos(e,modo,golpe)}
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
