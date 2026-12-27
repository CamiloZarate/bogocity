// La partida en la nube: qué copia se conserva al juntar el equipo con la cuenta.
import assert from 'node:assert/strict'
import {sincronizar,partida,CLAVES} from '../dist/nube.js'

const almacen=(inicial={})=>{
 const m=new Map(Object.entries(inicial))
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}
}
const drive=copia=>({copia,async leer(){return this.copia},async escribir(c){this.copia=c}})
const no=async()=>false,si=async()=>true,plata=n=>({'bogotown.arsenal':`{"plata":${n}}`})
assert.ok(CLAVES.includes('bogotown.casas')&&!CLAVES.includes('bogotown.jugador'))

// Cuenta nueva: sube lo del equipo.
let d=drive(null),a=almacen(plata(5))
assert.equal(await sincronizar(d,a,no,100),'subida')
assert.deepEqual(d.copia,{fecha:100,datos:plata(5)})
// Equipo nuevo sin avances: trae la cuenta sin preguntar.
a=almacen()
assert.equal(await sincronizar(d,a,()=>assert.fail('no debe preguntar'),200),'traida')
assert.deepEqual(partida(a),plata(5))
// Otro equipo con avances propios: se pregunta; si dice que no, manda el equipo.
a=almacen(plata(9))
assert.equal(await sincronizar(d,a,no,300),'subida')
assert.deepEqual(d.copia.datos,plata(9))
a=almacen(plata(1))
assert.equal(await sincronizar(d,a,si,400),'traida')
assert.deepEqual(partida(a),plata(9))
// Ya juntados: si la nube no cambió, se sube lo jugado aquí.
a.setItem('bogotown.arsenal','{"plata":50}')
assert.equal(await sincronizar(d,a,no,500),'subida')
assert.deepEqual(d.copia.datos,plata(50))
// Otro equipo subió mientras aquí también se jugaba: se pregunta antes de pisar.
d.copia={fecha:600,datos:plata(70)};a.setItem('bogotown.arsenal','{"plata":60}')
assert.equal(await sincronizar(d,a,no,700),'subida')
assert.deepEqual(d.copia.datos,plata(60))
// Sin jugar aquí desde la última vez, lo de la cuenta llega sin preguntar.
d.copia={fecha:800,datos:plata(80)}
assert.equal(await sincronizar(d,a,()=>assert.fail('no debe preguntar'),900),'traida')
assert.deepEqual(partida(a),plata(80))
console.log('La partida en la nube se junta sin perder avances.')
