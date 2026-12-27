// El banco del celular: cupo según la conducta, préstamos, pagos y la cuenta que el hospital no toca.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const fuente=(await readFile(new URL('../dist/banco.js',import.meta.url),'utf8')),desde=fuente.indexOf('const CLAVE'),hasta=fuente.indexOf('export function banco')
const cuenta=new Function(fuente.slice(desde,hasta).replace('export function cuenta','function cuenta')+'\nreturn cuenta')()
const datos=new Map(),almacen={getItem:k=>datos.get(k)??null,setItem:(k,v)=>datos.set(k,v)}
let oye
const plata={plata:100000,alCambiar:f=>{oye=f},sumar(n){this.plata+=n;oye()}}
const c=cuenta(plata,almacen)
assert.equal(c.cupo(),500000);assert.equal(c.interes(),13)
c.conducta(30);assert.ok(c.cupo()>500000,'mejor conducta, más cupo')
c.conducta(-30)
// Las compras suben el cupo; lo que mueve el banco no cuenta como compra.
plata.sumar(-100000);assert.equal(c.cupo(),510000)
assert.equal(c.prestar(600000),false)
assert.ok(c.prestar(200000));assert.equal(plata.plata,200000);assert.equal(c.e.deuda,226000);assert.equal(c.e.compras,100000)
assert.equal(c.consignar(150000),150000);assert.equal(c.e.compras,100000)
// Pedir y pagar enseguida no da puntaje.
assert.equal(c.pagar(),200000,'alcanza con el efectivo y la cuenta lo que haya');assert.equal(c.e.deuda,26000);assert.equal(c.e.puntos,50)
plata.sumar(26000);c.pasar(400);assert.equal(c.pagar(),26000);assert.equal(c.e.puntos,58)
// Vencido: sube la deuda y baja el puntaje.
assert.ok(c.prestar(100000));const debia=c.e.deuda;assert.ok(c.pasar(1800));assert.equal(c.e.deuda,Math.round(debia*1.05));assert.equal(c.e.puntos,48)
c.conducta(-40);assert.equal(c.cupo(),0,'con mala conducta no prestan')
assert.equal(cuenta(plata,almacen).e.deuda,c.e.deuda,'se guarda')
console.log('El banco presta según la conducta y cuadra las cuentas.')
