// Los choques animados: nada visible en reposo, se ven al golpear y se apagan solos.
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {efectosChoque} from '../dist/efectosChoque.js'

const scene=new T.Scene(),camera=new T.PerspectiveCamera()
const e=efectosChoque({T,scene,camera})
const visibles=()=>scene.children.filter(o=>o.visible).length
assert.equal(visibles(),0)
const hijos=scene.children.length
e.golpe(0,1,0,12);e.actualizar(1/60)
assert.ok(visibles()>3,'chispas, pedazos, humo y fogonazo')
assert.ok(camera.position.length()>0,'sacude la cámara')
for(let i=0;i<300;i++){camera.position.set(0,0,0);e.actualizar(1/60)}
assert.equal(visibles(),0)
assert.equal(camera.position.length(),0)
for(let i=0;i<40;i++)e.golpe(i,1,0,20)
assert.equal(scene.children.length,hijos,'reutiliza los mismos objetos')
console.log('efectos de choque bien')
