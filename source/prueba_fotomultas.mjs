import assert from 'node:assert/strict'
// El juego guarda en localStorage y arma el destello en la página: aquí van de mentira.
globalThis.localStorage={getItem:()=>null,setItem(){}}
globalThis.location={search:'',pathname:'/'}
globalThis.requestAnimationFrame=()=>{}
globalThis.document={createElement:()=>({style:{}}),body:{appendChild(){}},documentElement:{},querySelector:()=>null,querySelectorAll:()=>[]}
const {fotomultas,conPico}=await import('../dist/fotomultas.js')
const {fase}=await import('../dist/movilidad.js')

const lunes=new Date(2026,11,28),martes=new Date(2026,11,29),domingo=new Date(2026,11,27)
assert(conPico(3,lunes,8),'día par: no circula la 3')
assert(!conPico(7,lunes,8),'día par: la 7 sí circula')
assert(conPico(7,martes,8),'día impar: no circula la 7')
assert(!conPico(3,lunes,22),'de noche circulan todas')
assert(!conPico(7,domingo,8),'el fin de semana circulan todas')

// Un cruce en el origen y un carro que va hacia el norte (-z) a la velocidad pedida.
const cruce={x:0,z:0,u:0,v:-1,radio:7,desfase:0}
function pasar(velocidad,color){
 let reloj=0
 while(fase(reloj,cruce,true)!==color)reloj+=.5
 let cobrado=0
 const carro={ride:true,semilargo:1.2,real:'x'}
 const p={x:0,z:14,a:0,v:velocidad,seat:carro,movilidad:{accesos:[],cruces:[cruce],reloj}}
 const camaras=fotomultas({p,say(){},hora:()=>12,cobrar:n=>{cobrado+=n}})
 for(let i=0;i<60;i++){camaras.actualizar(1/30);p.z-=velocidad/30}
 return cobrado
}
assert.equal(pasar(10,2),0,'en verde y despacio no hay multa')
assert.equal(pasar(10,0),30000,'semáforo en rojo')
assert.equal(pasar(23,2),20000,'exceso de velocidad')
console.log('fotomultas y pico y placa bien')
