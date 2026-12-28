// Fotomultas y pico y placa. Las cámaras van en los semáforos: cobran el rojo y el exceso de
// velocidad al cruzar la línea. El pico y placa usa el día de verdad y la hora del juego.
import {fase} from './movilidad.js'
import {pesos} from './arsenal.js'
import {tr} from './idioma.js'

const MULTA={rojo:30000,velocidad:20000,placa:50000}
// En m/s: el límite es 50 km/h y la cámara da margen hasta 70.
const TOPE=70/3.6

// Días pares no circulan las placas 1 a 5; impares, 6 a 0. Sólo entre semana, de 6 a. m. a 9 p. m.
export function conPico(digito,fecha,hora){
 const dia=fecha.getDay()
 if(dia===0||dia===6||hora<6||hora>=21)return false
 return fecha.getDate()%2===0?digito>=1&&digito<=5:digito===0||digito>=6
}
// La terminación de cada carro sale de su modelo: siempre la misma.
export const terminacion=c=>[...String(c.real??c.id??'')].reduce((s,l)=>s*31+l.charCodeAt(0)>>>0,7)%10

export function fotomultas({p,say,hora,cobrar,exento=()=>false}){
 const flash=document.createElement('div')
 flash.style.cssText='position:fixed;inset:0;pointer-events:none;background:#fff;opacity:0;z-index:4'
 document.body.appendChild(flash)
 let acceso=null,antes=0,espera=0,carro=null,pico=false,rodando=0

 function multar(tipo,texto){
  flash.style.transition='none';flash.style.opacity=.85
  requestAnimationFrame(()=>{flash.style.transition='opacity .5s';flash.style.opacity=0})
  cobrar(MULTA[tipo])
  say('📸 '+texto+' · -'+pesos(MULTA[tipo]))
 }

 // La línea de pare que viene por delante, y cuánto falta para pisarla.
 function cruzar(c){
  const m=p.movilidad,lista=m.accesos.length?m.accesos:m.cruces
  const u=Math.sin(p.a),v=-Math.cos(p.a)
  for(const a of lista){
   const dx=a.x-p.x,dz=a.z-p.z
   if(Math.abs(dx)>30||Math.abs(dz)>30)continue
   const e=a.cruce??a,dirigido=!!a.cruce
   const U=dirigido?a.u:u,V=dirigido?a.v:v
   if(dirigido&&u*U+v*V<.8)continue
   const d=dx*U+dz*V-(dirigido?0:e.radio)-(c.semilargo??1.2)
   if(Math.abs(dx*V-dz*U)>(dirigido?a.ancho:e.radio-.25))continue
   // Cruzó la línea desde el cuadro anterior.
   if(a===acceso&&antes>0&&d<=0){
    acceso=null
    if(espera>0)return
    const rojo=fase(m.reloj,e,dirigido?a.principal:Math.abs(e.u*u+e.v*v)>.71)===0
    if(rojo){espera=15;multar('rojo',tr('Fotomulta: te pasaste el semáforo en rojo'))}
    else if(p.v>TOPE){espera=15;multar('velocidad',tr('Fotomulta: ibas a {v} km/h',{v:Math.round(p.v*3.6)}))}
    return
   }
   if(d>0&&d<8){acceso=a;antes=d;return}
  }
 }

 return {
  actualizar(dt){
   espera-=dt
   const c=p.seat
   // Sólo carros y motos particulares: ni bus, ni TransMilenio, ni avioneta, ni ambulancia.
   if(!c||c.avion||c.tm||c.bus||c.real==='ambulancia'||!p.movilidad){carro=null;acceso=null;return}
   if(c!==carro){
    carro=c;acceso=null;rodando=0
    const digito=terminacion(c)
    pico=!c.ride&&!c.taxi&&conPico(digito,new Date(),hora())
    if(pico)say(tr('¡Ojo! Este carro tiene pico y placa hoy (termina en {n}).',{n:digito}))
   }
   if(exento())return
   if(p.v>2)cruzar(c)
   if(pico&&p.v>3&&(rodando+=dt)>45){
    // Si sigue rodando, la siguiente llega en cinco minutos.
    rodando=-255;multar('placa',tr('Multa por pico y placa'))
   }
  }
 }
}
