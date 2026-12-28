// La tarjeta de instalar: botón donde el navegador lo permite, pasos en iPhone y nada si ya está.
import assert from 'node:assert/strict'
import {modo} from '../dist/instalar.js'

const iphone='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'
const android='Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36'
const mac='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15'
assert.equal(modo({evento:{},agente:android}),'apk') // Android descarga la app
assert.equal(modo({agente:android}),'apk')
assert.equal(modo({agente:iphone,toques:5}),'ios')
assert.equal(modo({agente:mac,toques:5}),'ios') // iPad que se presenta como Mac
assert.equal(modo({agente:mac}),'mac')
assert.equal(modo({agente:mac.replace('Version/18.0','Chrome/130')}),null)
assert.equal(modo({instalada:true,evento:{},agente:android}),null)
console.log('La tarjeta de instalar ofrece lo que cada equipo puede hacer.')
