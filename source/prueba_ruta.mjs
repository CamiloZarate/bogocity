// La ruta del mapa: une las vías que se cruzan, llega a la meta, se recorta al avanzar y aguanta la ciudad entera.
import assert from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {prepararRed,buscarRuta,guia} from '../dist/ruta.js'

// Dos calles en cruz sin vértice común y una tercera en T que no alcanza a tocar por 2 m.
const vias=[[1,'Calle 1',[[0,0],[200,0]]],[1,'Carrera 1',[[100,-100],[100,100]]],[0,'Calle 2',[[102,80],[220,80]]],[0,'Sendero',[[200,0],[220,80]]]]
const red=await prepararRed(vias)
const camino=await buscarRuta(red,{x:0,z:0},{x:220,z:80})
assert.ok(camino,'debe haber ruta')
assert.ok(camino.some(([x,z])=>x===100&&z===0),'gira en el cruce')
assert.ok(!camino.some(([x,z])=>x===200&&z===0),'no se mete por el sendero')

const g=guia(async()=>vias),p={x:0,z:0}
await g.actualizar(p,{x:220,z:80},0)
assert.ok(g.puntos.length>2)
const antes=g.puntos.length
g.actualizar({x:100,z:50},{x:220,z:80},100)
assert.ok(g.puntos.length<antes,'se recorta lo andado')
g.actualizar(p,null)
assert.strictEqual(g.puntos,null,'sin meta no hay línea')

const ciudad=[]
for(const f of ['atlas','atlasNorte','urbana/atlas']){
 let b=readFileSync(new URL('../dist/ciudad/'+f+'.bin',import.meta.url))
 if(b[0]===31&&b[1]===139)b=gunzipSync(b)
 ciudad.push(...JSON.parse(b)[0])
}
let t=performance.now()
const grande=await prepararRed(ciudad)
const armado=performance.now()-t
for(const [nombre,hacia] of [['cerca',{x:600,z:-300}],['centro',{x:1500,z:8700}],['norte',{x:900,z:-5000}]]){
 t=performance.now()
 const r=await buscarRuta(grande,{x:0,z:-100},hacia)
 assert.ok(r,'ruta a '+nombre)
 let metros=0
 for(let i=1;i<r.length;i++)metros+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1])
 const recta=Math.hypot(hacia.x,hacia.z+100)
 console.log(nombre,Math.round(metros)+' m, en línea recta '+Math.round(recta)+' m,',Math.round(performance.now()-t)+' ms')
 assert.ok(metros<recta*2.2+300,'sin vueltas absurdas a '+nombre)
}
console.log('Ruta verificada; la red se arma en '+Math.round(armado)+' ms.')
