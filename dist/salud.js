// Vida del jugador. Baja con los choques fuertes y con los disparos (según el
// arma); se recupera sola después de un rato sin daño. Al llegar a cero se
// paga la cuenta del hospital (10 % de la plata y no menos de HOSPITAL, aunque
// quede en deuda) y se vuelve al inicio.
import {arsenal,ARMAS,pesos} from './arsenal.js'
import {tr} from './idioma.js'

const ESPERA=7,RECUPERA=3 // segundos sin daño antes de curar, puntos por segundo
const HOSPITAL=30000 // lo mínimo que cobra el hospital; sin plata, queda debiendo

export function salud({hud,say,p,alMorir}){
 let vida=100,ultimo=-1e9,muerto=false,reloj=0
 const estilo=document.createElement('style')
 // El minimapa lo rodean la vida (mitad izquierda, con el chaleco por dentro en azul) y la
 // gasolina (mitad derecha, la pinta gasolina.js). Las dos se llenan de abajo hacia arriba.
 estilo.textContent=`#vida{position:absolute;inset:0;pointer-events:none}
  #vida circle{fill:none;stroke-linecap:round;transform:rotate(90deg);transform-origin:50% 50%;transition:stroke-dasharray .25s,stroke .25s}
  #vida .fondo{stroke:#0b1518cc;stroke-width:7;stroke-linecap:butt}
  #vida .salud{stroke:#3ee06a;stroke-width:5}#vida .blindaje{stroke:#5ab1ff;stroke-width:2.5}
  #vida .gas{stroke:#ffa62b;stroke-width:5;opacity:0;transform:rotate(90deg) scaleY(-1)}#vida .gas.poco{stroke:#ff4d3d}
  #vida .litros{bottom:21%}#vida .vida{bottom:33%}
  #vida.media .salud{stroke:#ffcc33}#vida.baja .salud{stroke:#ff4d3d}
  #vida b{position:absolute;left:50%;transform:translateX(-50%);font:800 11px system-ui;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap}
  #golpeRojo{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .45s;
  background:radial-gradient(circle at 50% 50%,#0000 45%,#c0000099 100%)}
  #caida{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;
  background:#000d;color:#fff;font:900 34px system-ui;letter-spacing:.06em;text-transform:uppercase;opacity:0;pointer-events:none;transition:opacity .6s}
  #caida small{font:500 15px system-ui;letter-spacing:0;text-transform:none;opacity:.85}
  #plata{right:max(22px,env(safe-area-inset-right));top:calc(var(--top) + 54px);font:800 24px system-ui;color:#7dff9b;
  text-shadow:0 2px 0 #0b3a1a,0 0 8px #000c;letter-spacing:.02em;transition:transform .2s}
  #plata.sube{transform:scale(1.18)}#plata.baja,#plata.deuda{color:#ff8a7a}
  @media(pointer:coarse),(max-width:730px){#plata{font-size:18px;right:calc(max(14px,env(safe-area-inset-right)) + 74px);top:calc(var(--top) + 58px)}}`
 document.head.appendChild(estilo)
 const caja=document.createElement('div')
 caja.id='vida'
 caja.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="fondo" cx="50" cy="50" r="46.5"/><circle class="salud" cx="50" cy="50" r="46.5" pathLength="100"/><circle class="blindaje" cx="50" cy="50" r="42" pathLength="100"/><circle class="gas" cx="50" cy="50" r="46.5" pathLength="100"/></svg><b class="vida">♥ <span class="n">100</span></b><b class="litros"></b>'
 ;(document.getElementById?.('mini')??hud).appendChild(caja)
 const rojo=document.createElement('div');rojo.id='golpeRojo';document.body.appendChild(rojo)
 const caida=document.createElement('div');caida.id='caida';document.body.appendChild(caida)
 const plata=document.createElement('div');plata.id='plata';hud.appendChild(plata)
 let antes=arsenal.plata
 function pintarPlata(){
  const n=arsenal.plata
  plata.textContent=pesos(n);plata.classList.toggle('deuda',n<0)
  if(n!==antes){
   plata.classList.remove('sube','baja');void plata.offsetWidth
   plata.classList.add(n>antes?'sube':'baja');setTimeout(()=>plata.classList.remove('sube','baja'),600)
   antes=n
  }
 }
 arsenal.alCambiar(pintarPlata);pintarPlata()
 const barra=caja.querySelector('.salud'),numero=caja.querySelector('.n'),blindaje=caja.querySelector('.blindaje')
 const arco=(c,v)=>{c.style.strokeDasharray=v*.48+' 100';c.style.opacity=v>0?1:0}
 arsenal.alCambiar(()=>{arco(blindaje,arsenal.chaleco)})

 function pintar(){
  arco(barra,vida);numero.textContent=Math.ceil(vida);arco(blindaje,arsenal.chaleco)
  caja.classList.toggle('baja',vida<=30);caja.classList.toggle('media',vida>30&&vida<=60)
 }
 // El chaleco absorbe el 60 % de balas y golpes, no de los choques.
 function dañar(n,causa,choque=false){
  if(muerto||!(n>0))return
  if(!choque&&arsenal.chaleco>0)n-=arsenal.gastarChaleco(n*.6)
  vida=Math.max(0,vida-n);ultimo=reloj
  // El rojo de la pantalla también va con el golpe: un toque apenas se nota.
  rojo.style.transition='none';rojo.style.opacity=Math.min(1,.08+n/55)
  requestAnimationFrame(()=>{rojo.style.transition='';rojo.style.opacity=0})
  pintar()
  if(vida<=0)morir(causa)
 }
 function morir(causa){
  muerto=true
  const cuenta=Math.max(HOSPITAL,Math.round(arsenal.plata*.1/100)*100)
  arsenal.sumar(-cuenta)
  arsenal.gastarChaleco(100)
  caida.textContent=tr('Quedaste fuera de combate')
  const razon=document.createElement('small')
  razon.textContent=(causa||'')+' · '+tr('El hospital te cobró {plata}',{plata:pesos(cuenta)})
  caida.appendChild(razon)
  caida.style.opacity=1
  setTimeout(()=>{
   alMorir?.()
   vida=100;muerto=false;pintar()
   caida.style.opacity=0
  },2600)
 }
 pintar()
 return {
  get vida(){return vida},
  get muerto(){return muerto},
  dañar,
  // Sin argumento llena la vida; con n, suma esos puntos.
  curar(n=100){if(!muerto){vida=Math.min(100,vida+n);pintar()}},
  // p.impacto es la velocidad del golpe en m/s. Por debajo de 7 m/s (~25 km/h) no duele.
  choque(v){
   // v en m/s. Por debajo de unos 30 km/h no pasa nada; de ahí crece cada vez más rápido.
   // En moto y a pie no hay lata que proteja.
   if(v<8)return
   const duro=Math.min(1,(v-8)/24),abrigo=p.seat&&!p.seat.ride?70:100
   dañar(Math.max(1,duro**1.5*abrigo),tr(p.seat?'Chocaste muy fuerte':'Te diste muy duro'),true)
  },
  // Para cuando alguien le dispare al jugador (policía, multijugador): la mitad del daño del arma
  disparo(id){
   const a=ARMAS.find(q=>q.id===id)
   if(a)dañar(a.daño*.5,a.clase?tr('Te dispararon con una {arma}',{arma:a.nombre}):tr('Te dispararon con los puños'))
  },
  actualizar(dt){
   reloj+=dt
   if(!muerto&&vida<100&&reloj-ultimo>ESPERA){vida=Math.min(100,vida+RECUPERA*dt);pintar()}
  }
 }
}
