// Animación de los choques: chispas, pedazos que saltan y rebotan, humo y sacudón de la cámara.
// Todo se crea una vez y se reutiliza: en cada cuadro no se arma ningún objeto.
const {sin,cos,min,max,random,PI}=Math
const azar=(a,b)=>a+random()*(b-a)

export function efectosChoque({T,scene,camera,mobile=false}){
 const CHISPAS=mobile?50:110,PEDAZOS=mobile?14:28,HUMOS=mobile?8:14

 // Chispas: rayitas brillantes que caen.
 const puntas=new Float32Array(CHISPAS*6),rapidez=new Float32Array(CHISPAS*3),queda=new Float32Array(CHISPAS)
 const trazo=new T.BufferGeometry()
 trazo.setAttribute('position',new T.BufferAttribute(puntas,3))
 const chispas=new T.LineSegments(trazo,new T.LineBasicMaterial({color:0xffc45a,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
 chispas.frustumCulled=false;chispas.visible=false;scene.add(chispas)

 // Pedazos de lata, vidrio y plástico.
 const pedazos=new T.InstancedMesh(new T.BoxGeometry(.13,.035,.09),new T.MeshLambertMaterial({color:0xffffff}),PEDAZOS)
 const trozos=Array.from({length:PEDAZOS},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,gx:0,gz:0,piso:0,t:0}))
 const molde=new T.Object3D(),tono=new T.Color(),TONOS=[0xcfd8dc,0x20262b,0x9fd3e8,0xd8483c,0xf0b23a]
 for(let i=0;i<PEDAZOS;i++){molde.scale.setScalar(0);molde.updateMatrix();pedazos.setMatrixAt(i,molde.matrix);pedazos.setColorAt(i,tono.setHex(TONOS[i%TONOS.length]))}
 pedazos.frustumCulled=false;pedazos.visible=false;scene.add(pedazos)

 // Humo y el fogonazo del primer instante: manchas redondas que miran a la cámara.
 let mancha=null
 if(globalThis.document?.createElement){
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext?.('2d')
  if(g?.createRadialGradient){
   const d=g.createRadialGradient(32,32,2,32,32,31);d.addColorStop(0,'#ffff');d.addColorStop(.55,'#fff9');d.addColorStop(1,'#fff0')
   g.fillStyle=d;g.fillRect(0,0,64,64);mancha=new T.CanvasTexture(c)
  }
 }
 const bocanada=(color,suma)=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:mancha,color,transparent:true,depthWrite:false,blending:suma?T.AdditiveBlending:T.NormalBlending}))
  s.visible=false;scene.add(s);return s
 }
 const humos=Array.from({length:HUMOS},()=>({s:bocanada(0x8d9296),t:0,dura:1,talla:1}))
 const fogonazo=bocanada(0xffd27a,true)
 let destello=0,sacudida=0,reloj=0,turnoChispa=0,turnoPedazo=0,turnoHumo=0,vivos=0,echar=0

 function humear(x,y,z,dura,talla){
  const h=humos[turnoHumo++%HUMOS]
  h.t=h.dura=dura;h.talla=talla;h.s.visible=true
  h.s.position.set(x+azar(-.3,.3),y+azar(0,.3),z+azar(-.3,.3))
 }

 return {
  // (x,y,z): el punto del golpe; fuerza: velocidad del impacto en m/s.
  golpe(x,y,z,fuerza){
   const f=min(1,max(.15,fuerza/14))
   for(let n=Math.round(CHISPAS*(.3+.7*f));n>0;n--){
    const i=turnoChispa++%CHISPAS,a=azar(0,2*PI),v=azar(2,4+8*f)
    puntas.set([x,y,z,x,y,z],i*6);rapidez[i*3]=cos(a)*v;rapidez[i*3+1]=azar(.5,3+3*f);rapidez[i*3+2]=sin(a)*v
    queda[i]=azar(.2,.65)
   }
   for(let n=Math.round(PEDAZOS*f);n>0;n--){
    const q=trozos[turnoPedazo++%PEDAZOS],a=azar(0,2*PI),v=azar(1,2+4*f)
    q.x=x;q.y=y;q.z=z;q.vx=cos(a)*v;q.vz=sin(a)*v;q.vy=azar(1.5,3+3*f);q.gx=azar(-9,9);q.gz=azar(-9,9);q.piso=y-.55;q.t=azar(1.6,2.8)
   }
   for(let n=Math.round(2+4*f);n>0;n--)humear(x,y,z,azar(.7,1.5),.8+f)
   destello=.12;fogonazo.visible=true;fogonazo.position.set(x,y+.2,z);fogonazo.scale.setScalar(1+2.6*f)
   sacudida=max(sacudida,f);vivos=3
  },
  // Un motor muy golpeado echa humo mientras no lo arreglen.
  averia(dt,x,y,z,salud){
   if(salud>=60||(echar-=dt)>0)return
   echar=.09+salud*.004;humear(x,y,z,1.3,.7);vivos=max(vivos,1.5)
  },
  // Se llama con la cámara ya puesta: el sacudón se suma encima.
  actualizar(dt){
   if(sacudida>0){
    reloj+=dt
    const a=sacudida*sacudida*.22
    camera.position.x+=sin(reloj*71)*a;camera.position.y+=sin(reloj*93)*a*.7;camera.position.z+=cos(reloj*59)*a
    sacudida=max(0,sacudida-dt*2.2)
   }
   if(vivos<=0)return
   vivos-=dt
   if(destello>0){destello-=dt;fogonazo.material.opacity=max(0,destello/.12);if(destello<=0)fogonazo.visible=false}
   let chispeando=false
   for(let i=0;i<CHISPAS;i++){
    const k=i*6
    if(queda[i]<=0){puntas[k+3]=puntas[k];puntas[k+4]=puntas[k+1];puntas[k+5]=puntas[k+2];continue}
    queda[i]-=dt;chispeando=true
    const j=i*3;rapidez[j+1]-=14*dt
    for(let e=0;e<3;e++){puntas[k+e]+=rapidez[j+e]*dt;puntas[k+3+e]=puntas[k+e]-rapidez[j+e]*.035}
   }
   chispas.visible=chispeando;trazo.attributes.position.needsUpdate=true
   let volando=false
   for(let i=0;i<PEDAZOS;i++){
    const q=trozos[i]
    if(q.t>0){
     q.t-=dt;volando=true;q.vy-=9.8*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt
     if(q.y<q.piso){q.y=q.piso;q.vy*=-.35;q.vx*=.6;q.vz*=.6;q.gx*=.5;q.gz*=.5}
     molde.position.set(q.x,q.y,q.z);molde.rotation.set(q.gx*q.t,0,q.gz*q.t);molde.scale.setScalar(min(1,max(0,q.t*2)))
    }else molde.scale.setScalar(0)
    molde.updateMatrix();pedazos.setMatrixAt(i,molde.matrix)
   }
   pedazos.visible=volando;pedazos.instanceMatrix.needsUpdate=true
   for(const h of humos){
    if(h.t<=0)continue
    h.t-=dt
    const edad=1-h.t/h.dura
    h.s.position.y+=dt*.9;h.s.scale.setScalar(h.talla*(.5+1.8*edad));h.s.material.opacity=max(0,.55*(1-edad))
    if(h.t<=0)h.s.visible=false
   }
  }
 }
}
