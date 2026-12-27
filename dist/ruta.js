// La ruta por las calles hasta el punto marcado o hasta el pasajero. Usa las mismas vías del mapa grande
// (ciudad/atlas*.bin). Vienen sin cruces declarados, así que aquí se unen donde se cortan o casi se tocan.
// No sabe de sentidos viales: es una guía, no un navegador de tránsito. Todo se hace por tandas para no
// trabar un cuadro.

const CRUCE=120,TOQUE=4,CERCA=200,CUADRO=6,COSTURA=15,FRANJA=260
// Cuánto cuesta un metro según la vía: las avenidas se prefieren. Ninguna baja de MINIMO.
const PESOS=[1.25,1,.85,.75],MINIMO=.75
const respiro=()=>new Promise(r=>setTimeout(r,0))
// Deja respirar al juego cuando la tanda ya gastó su parte.
function relojDeTandas(){
 let desde=performance.now()
 return async()=>{if(performance.now()-desde>CUADRO){await respiro();desde=performance.now()}}
}

export async function prepararRed(vias){
 const ceder=relojDeTandas(),tramos=[],casillas=new Map()
 let van=0
 for(const [tipo,nombre,camino] of vias){
  // Los senderos y ciclorrutas no son para carros.
  if(/^(sendero|cicl|alameda|peatonal)/i.test(nombre||''))continue
  for(let i=1;i<camino.length;i++){
   const a=camino[i-1],b=camino[i],k=tramos.push({a,b,peso:PESOS[tipo]??1.25,cortes:[]})-1
   for(let x=Math.floor((Math.min(a[0],b[0])-TOQUE)/CRUCE);x<=Math.floor((Math.max(a[0],b[0])+TOQUE)/CRUCE);x++)
    for(let z=Math.floor((Math.min(a[1],b[1])-TOQUE)/CRUCE);z<=Math.floor((Math.max(a[1],b[1])+TOQUE)/CRUCE);z++){
     const c=x*4096+z
     let l=casillas.get(c)
     if(!l)casillas.set(c,l=[])
     l.push(k)
    }
   if(++van%256===0)await ceder()
  }
 }
 const ids=new Map(),xs=[],zs=[]
 const nodo=(x,z)=>{
  const k=Math.round(x)+','+Math.round(z)
  let i=ids.get(k)
  if(i===undefined){i=xs.length;xs.push(x);zs.push(z);ids.set(k,i)}
  return i
 }
 for(const lista of casillas.values()){
  for(let i=0;i<lista.length;i++)for(let j=i+1;j<lista.length;j++){
   const p=tramos[lista[i]],q=tramos[lista[j]]
   const rx=p.b[0]-p.a[0],rz=p.b[1]-p.a[1],sx=q.b[0]-q.a[0],sz=q.b[1]-q.a[1],den=rx*sz-rz*sx
   if(den){
    const dx=q.a[0]-p.a[0],dz=q.a[1]-p.a[1],u=(dx*sz-dz*sx)/den,v=(dx*rz-dz*rx)/den
    if(u>=0&&u<=1&&v>=0&&v<=1){
     const n=nodo(p.a[0]+rx*u,p.a[1]+rz*u)
     p.cortes.push([u,n]);q.cortes.push([v,n])
     continue
    }
   }
   // Una punta que casi toca la otra vía: las esquinas en T.
   for(const [e,o] of [[p.a,q],[p.b,q],[q.a,p],[q.b,p]]){
    const dx=o.b[0]-o.a[0],dz=o.b[1]-o.a[1],l=dx*dx+dz*dz
    if(!l)continue
    const u=Math.max(0,Math.min(1,((e[0]-o.a[0])*dx+(e[1]-o.a[1])*dz)/l))
    if((o.a[0]+dx*u-e[0])**2+(o.a[1]+dz*u-e[1])**2<=TOQUE*TOQUE)o.cortes.push([u,nodo(e[0],e[1])])
   }
  }
  await ceder()
 }
 const desde=[],hasta=[],costo=[]
 for(const t of tramos){
  t.cortes.push([0,nodo(...t.a)],[1,nodo(...t.b)])
  t.cortes.sort((a,b)=>a[0]-b[0])
  for(let i=1;i<t.cortes.length;i++){
   const a=t.cortes[i-1][1],b=t.cortes[i][1]
   if(a===b)continue
   const c=Math.hypot(xs[a]-xs[b],zs[a]-zs[b])*t.peso
   desde.push(a,b);hasta.push(b,a);costo.push(c,c)
  }
  t.cortes=null
  if(++van%512===0)await ceder()
 }
 await coser(xs,zs,desde,hasta,costo,ceder)
 // Vecinos seguidos en un solo arreglo: los de i van de inicio[i] a inicio[i+1].
 const n=xs.length,inicio=new Int32Array(n+1)
 for(const a of desde)inicio[a+1]++
 for(let i=0;i<n;i++)inicio[i+1]+=inicio[i]
 const libre=inicio.slice(0,n),vecino=new Int32Array(desde.length),largo=new Float32Array(desde.length)
 for(let i=0;i<desde.length;i++){const k=libre[desde[i]]++;vecino[k]=hasta[i];largo[k]=costo[i]}
 await ceder()
 // Pedazos sueltos: sólo hay ruta entre puntos del mismo.
 const grupo=new Int32Array(n),tamano=[0],pila=[]
 for(let i=0;i<n;i++){
  if(grupo[i])continue
  const g=tamano.length
  let cuantos=0
  grupo[i]=g;pila.push(i)
  while(pila.length){
   const a=pila.pop();cuantos++
   for(let k=inicio[a];k<inicio[a+1];k++)if(!grupo[vecino[k]]){grupo[vecino[k]]=g;pila.push(vecino[k])}
  }
  tamano.push(cuantos)
  if(i%512===0)await ceder()
 }
 const zonas=new Map()
 for(let i=0;i<n;i++){
  const c=Math.floor(xs[i]/CERCA)*4096+Math.floor(zs[i]/CERCA)
  let l=zonas.get(c)
  if(!l)zonas.set(c,l=[])
  l.push(i)
 }
 return {xs,zs,inicio,vecino,largo,grupo,tamano,zonas}
}

// Las hojas del mapa no empalman al milímetro (el centro de Chicó quedaba suelto del resto): cada punta
// muerta se une con el nodo más cercano que tenga a pocos metros.
async function coser(xs,zs,desde,hasta,costo,ceder){
 const grado=new Uint16Array(xs.length),rejilla=new Map(),celda=n=>Math.floor(xs[n]/COSTURA)*65536+Math.floor(zs[n]/COSTURA)
 const vecinos=new Map()
 for(const a of desde)grado[a]++
 for(let i=0;i<xs.length;i++){
  const c=celda(i)
  let l=rejilla.get(c)
  if(!l)rejilla.set(c,l=[])
  l.push(i)
  if(i%2048===0)await ceder()
 }
 for(let i=0;i<desde.length;i++)if(grado[desde[i]]===1)vecinos.set(desde[i],hasta[i])
 let van=0
 for(const [punta,unido] of vecinos){
  const c=celda(punta)
  let mejor=-1,d=COSTURA
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const n of rejilla.get(c+i*65536+j)??[]){
   if(n===punta||n===unido)continue
   const m=Math.hypot(xs[n]-xs[punta],zs[n]-zs[punta])
   if(m<d){d=m;mejor=n}
  }
  if(mejor>=0){desde.push(punta,mejor);hasta.push(mejor,punta);costo.push(d*1.25,d*1.25)}
  if(++van%512===0)await ceder()
 }
 // Entre una hoja y otra hay franjas sin vías (al norte de Chicó, unos 170 m): dos puntas muertas que se
 // siguen en línea recta son la misma calle.
 const largas=new Map(),lejos=n=>Math.floor(xs[n]/FRANJA)*65536+Math.floor(zs[n]/FRANJA),rumbo=new Map()
 for(const [punta,unido] of vecinos){
  const x=xs[punta]-xs[unido],z=zs[punta]-zs[unido],l=Math.hypot(x,z)
  if(l<3)continue
  rumbo.set(punta,[x/l,z/l])
  const c=lejos(punta)
  let lista=largas.get(c)
  if(!lista)largas.set(c,lista=[])
  lista.push(punta)
 }
 for(const [punta,[rx,rz]] of rumbo){
  const c=lejos(punta)
  let mejor=-1,d=FRANJA
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const n of largas.get(c+i*65536+j)??[]){
   const x=xs[n]-xs[punta],z=zs[n]-zs[punta],m=Math.hypot(x,z),r=rumbo.get(n)
   // Adelante de la punta, casi sin desviarse y mirando de vuelta.
   if(m<d&&x*rx+z*rz>0&&Math.abs(x*rz-z*rx)<22&&r[0]*rx+r[1]*rz<-.8){d=m;mejor=n}
  }
  if(mejor>=0){desde.push(punta,mejor);hasta.push(mejor,punta);costo.push(d,d)}
  if(++van%512===0)await ceder()
 }
}

// El nodo más cercano de cada pedazo que pase por ahí. Se sigue abriendo hasta dar con uno grande.
function cercanos(red,x,z){
 const {xs,zs,grupo,zonas}=red,mejor=new Map(),cx=Math.floor(x/CERCA),cz=Math.floor(z/CERCA)
 const grande=()=>[...mejor.keys()].some(g=>red.tamano[g]>2000)
 for(let radio=1;radio<=16&&!grande();radio*=2)
  for(let i=cx-radio;i<=cx+radio;i++)for(let j=cz-radio;j<=cz+radio;j++)for(const n of zonas.get(i*4096+j)??[]){
   const d=Math.hypot(xs[n]-x,zs[n]-z),m=mejor.get(grupo[n])
   if(!m||d<m.d)mejor.set(grupo[n],{n,d})
  }
 return mejor
}

// Los dos extremos sobre un mismo pedazo de la red, el que menos obligue a caminar.
function extremos(red,a,b){
 const de=cercanos(red,a.x,a.z),a_=cercanos(red,b.x,b.z)
 let par=null,costo=Infinity
 for(const [g,p] of de){
  const q=a_.get(g)
  // A igual distancia gana el pedazo grande: un parqueadero suelto no lleva a ninguna parte.
  const c=q&&p.d+q.d+(red.tamano[g]<200?1000:0)
  if(q&&c<costo){costo=c;par=[p.n,q.n]}
 }
 return par
}

// A* sobre la red. Devuelve [[x,z],…] desde `a` hasta `b`, o null.
export async function buscarRuta(red,a,b){
 const par=extremos(red,a,b)
 if(!par)return null
 const [origen,meta]=par,{xs,zs,inicio,vecino,largo}=red,ceder=relojDeTandas()
 const g=new Float64Array(xs.length).fill(Infinity),viene=new Int32Array(xs.length).fill(-1),visto=new Uint8Array(xs.length)
 // Montículo de pares [estimado, nodo].
 const cola=[]
 const meter=(f,n)=>{
  let i=cola.length
  cola.push(null)
  while(i){const k=(i-1)>>1;if(cola[k][0]<=f)break;cola[i]=cola[k];i=k}
  cola[i]=[f,n]
 }
 const sacar=()=>{
  const cima=cola[0],ultimo=cola.pop()
  if(cola.length){
   let i=0
   for(;;){
    let h=2*i+1
    if(h>=cola.length)break
    if(h+1<cola.length&&cola[h+1][0]<cola[h][0])h++
    if(cola[h][0]>=ultimo[0])break
    cola[i]=cola[h];i=h
   }
   cola[i]=ultimo
  }
  return cima[1]
 }
 const falta=n=>Math.hypot(xs[n]-xs[meta],zs[n]-zs[meta])*MINIMO
 g[origen]=0;meter(falta(origen),origen)
 let vueltas=0
 while(cola.length){
  const n=sacar()
  if(n===meta)break
  if(visto[n])continue
  visto[n]=1
  for(let k=inicio[n];k<inicio[n+1];k++){
   const m=vecino[k],c=g[n]+largo[k]
   if(c<g[m]){g[m]=c;viene[m]=n;meter(c+falta(m),m)}
  }
  if(++vueltas%256===0)await ceder()
 }
 if(origen!==meta&&viene[meta]<0)return null
 const camino=[]
 for(let n=meta;n>=0;n=viene[n])camino.push([xs[n],zs[n]])
 camino.reverse()
 return [[a.x,a.z],...camino,[b.x,b.z]]
}

// Distancia de p al tramo ab.
function alTramo(p,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz
 const u=l?Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/l)):0
 return Math.hypot(a[0]+dx*u-p.x,a[1]+dz*u-p.z)
}

// La ruta vigente: se rehace si cambia la meta o si el jugador se sale, y se va recortando al avanzar.
export function guia(traerVias){
 let red=null,armando=null,puntos=null,meta=null,version=0,calculando=null,ultima=-Infinity,desvio=0
 const borrar=()=>{meta=null;if(puntos){puntos=null;version++}}
 async function calcular(p,hacia){
  try{
   armando??=traerVias().then(prepararRed)
   red=await armando
   const camino=await buscarRuta(red,p,hacia)
   // Mientras se calculaba pudo cambiar el destino.
   if(meta===hacia){puntos=camino;desvio=0;version++}
  }catch(e){console.warn('Ruta',e);armando=null}
  finally{calculando=null}
 }
 function seguir(p){
  if(!puntos||puntos.length<2)return
  let mejor=Infinity,en=1
  for(let i=1;i<puntos.length&&i<12;i++){const d=alTramo(p,puntos[i-1],puntos[i]);if(d<mejor){mejor=d;en=i}}
  desvio=mejor
  if(en>1){puntos.splice(0,en-1);version++}
 }
 return {
  get puntos(){return puntos},
  get version(){return version},
  // Devuelve la promesa del cálculo cuando empieza o sigue uno.
  actualizar(p,hacia,ahora=performance.now()){
   if(!hacia){borrar();return null}
   const nueva=!meta||Math.hypot(meta.x-hacia.x,meta.z-hacia.z)>15
   if(nueva){meta={x:hacia.x,z:hacia.z};puntos=null;version++}
   else seguir(p)
   if(!calculando&&(nueva||(!puntos||desvio>55)&&ahora-ultima>3000)){ultima=ahora;calculando=calcular({x:p.x,z:p.z},meta)}
   // Si la meta cambió a mitad de un cálculo, se pide otro cuando termine.
   else if(nueva&&calculando)ultima=-Infinity
   return calculando
  }
 }
}

// Pinta la línea en coordenadas de un lienzo: `a` convierte un punto del mundo.
export function trazarRuta(g,puntos,p,a,ancho){
 if(!puntos)return
 g.save()
 g.lineCap=g.lineJoin='round'
 g.beginPath()
 const [x,y]=a(p.x,p.z);g.moveTo(x,y)
 for(let i=1;i<puntos.length;i++){const [u,v]=a(puntos[i][0],puntos[i][1]);g.lineTo(u,v)}
 g.strokeStyle='#092a32';g.lineWidth=ancho*1.8;g.stroke()
 g.strokeStyle='#62ffdf';g.lineWidth=ancho;g.stroke()
 g.restore()
}
