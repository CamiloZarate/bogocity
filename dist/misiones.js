// Encargos con personajes. Cada uno lo da un personaje parado en la ciudad, marcado con
// un rombo sobre la cabeza y un punto morado en el minimapa.
// Se habla con E (o el botón de acción) estando a pie y cerca.
// Las coordenadas son las del juego (metros; x hacia la 15, z hacia la 93B).
//
// Tipos de paso:
//  ir       llegar a un lugar (aPie, limite en segundos, radio)
//  carro    subirse a cualquier carro
//  varios   pasar por varios lugares en cualquier orden
//  seguir   seguir a un carro del tráfico sin perderlo ni pegarse
// Opciones: limite (total), sinChoques y domicilio (paga según el carro).
import {puntoMini} from './personajes.js'
import {arsenal,pesos} from './arsenal.js'
import {traffic} from './cars.js'
import {tr,habla} from './idioma.js'
import {doble,glifo,segun} from './leyendas.js'

const LUGARES={
 parque93:{x:393,z:-139.2,nombre:'Parque de la 93'},
 virrey:{x:94.9,z:432.1,nombre:'Parque El Virrey'},
 torre90:{x:-112,z:289,nombre:'Torre de la 90'},
 calle100:{x:1001.41,z:-999.5,nombre:'Calle 100'},
 unilago:{x:96.39,z:1536.3,nombre:'Unilago'},
 terrazas:{x:511.96,z:-181.44,nombre:'las terrazas de la 93'},
 alameda:{x:744.4,z:-116.6,nombre:'la alameda'},
 museo:{x:944,z:-45,nombre:'el Museo del Chicó'},
 oficina93:{x:389.27,z:-140.2,nombre:'la oficina del jefe'},
 sigma:{x:-272,z:-552,nombre:'el edificio Sigma'},
 americas:{x:-5345,z:10146,nombre:'Plaza de las Américas'},
 plazuela:{x:-4630.5,z:10151.8,nombre:'la Plazuela de las Américas'},
 punta:{x:3085,z:11716,nombre:'Punta del Este'},
 andino:{x:563,z:1023,nombre:'el Andino'},
 gimnasio:{x:575,z:1966,nombre:'el Gimnasio Moderno'},
 monserrate:{x:2954.4,z:7730.2,nombre:'el teleférico de Monserrate'},
 mirador:{x:2608.7,z:-1181.2,nombre:'el mirador de La Calera'},
 peaje:{x:4823.3,z:-829.9,nombre:'el peaje de Los Patios'},
 suba:{x:-6672.5,z:-2144.5,nombre:'Suba, en la Calle 127'},
 usaquen:{x:283.5,z:-3484,nombre:'la Calle 127 en Usaquén'},
 // Puntos de llegada del plano (urbana.js).
 centro:{x:1758.1,z:8908.6,nombre:'la Plaza de Bolívar'},
 aeropuerto:{x:-9852.5,z:2501.8,nombre:'el aeropuerto El Dorado'},
 bolivar:{x:-2645,z:3963.2,nombre:'el Parque Simón Bolívar'},
 santafe:{x:1512.7,z:6882.2,nombre:'el Museo Nacional'},
 campin:{x:-967.7,z:4380.6,nombre:'El Campín'},
 chapinero:{x:400.3,z:3342.4,nombre:'la Plaza de Lourdes'},
 portal80:{x:-7512.9,z:-210.8,nombre:'el Portal de la 80'},
 corabastos:{x:-7893.3,z:10246.7,nombre:'Corabastos'},
 biblioteca:{x:-2619.2,z:3732.2,nombre:'la biblioteca Virgilio Barco'},
 portalnorte:{x:-3296.4,z:-7902.6,nombre:'el Portal del Norte'},
 restrepo:{x:-90.9,z:11470.1,nombre:'el Restrepo'},
 colina:{x:-4244,z:-5026.3,nombre:'Colina Campestre'}
}
const ir=(lugar,extra={})=>({tipo:'ir',lugar,...extra})
const carro=()=>({tipo:'carro'})
// modelo: 0 casual hombre, 1 casual mujer, 2 ejecutivo, 3 ejecutiva. persona: archivo
// de una persona realista (calle/*.bin); sin ella sale una de la clase `modelo`.
const MISIONES=[
 {id:'paseo',titulo:'Primer paseo',pago:5000,
  personaje:{nombre:'Don Hernando',modelo:0,persona:'hombre03',x:-8.9,z:-164.5},
  frase:'¡Quiubo, mijo! ¿Me hace un favor? Camine hasta el Parque de la 93 y me cuenta si ya pusieron el árbol de Navidad.',
  pasos:[ir('parque93',{aPie:true,texto:'Llega a pie al Parque de la 93'})]},
 {id:'reloj',titulo:'Contra el reloj',pago:15000,
  personaje:{nombre:'Valentina',modelo:1,persona:'mujer05',x:395,z:-148.45},
  frase:'¡Voy tardísimo para una cita en el Virrey! Consiga carro y lléveme ese recado en menos de 75 segundos.',
  pasos:[carro(),ir('virrey',{limite:75,texto:'Llega al Parque El Virrey'})]},
 {id:'almuerzo',titulo:'Domicilio: almuerzo',pago:12000,domicilio:true,
  personaje:{nombre:'Doña Gloria',modelo:1,persona:'mujer09',x:511.96,z:-181.44},
  frase:'Tengo un ajiaco que tiene que llegar calientico a la Torre de la 90. Tiene 2 minutos, y no me lo vaya a voltear.',
  pasos:[carro(),ir('torre90',{limite:120,texto:'Entrega el ajiaco en la Torre de la 90'})]},
 {id:'urgente',titulo:'Domicilio: urgente',pago:25000,domicilio:true,
  personaje:{nombre:'Doctor Ramírez',modelo:2,persona:'oficina06',x:-16,z:-234},
  frase:'Estos documentos tienen que estar firmados en la Calle 100 ya mismo. Le pago bien si llegan sin un rayón.',
  pasos:[carro(),ir('calle100',{limite:110,texto:'Entrega los documentos en la Calle 100'})]},
 {id:'norte',titulo:'Vuelta al norte',pago:30000,
  personaje:{nombre:'Catalina',modelo:3,persona:'oficinaf04',x:412,z:1100},
  frase:'Dicen que nadie va del Andino a Unilago en menos de 70 segundos. ¿Se le mide?',
  pasos:[carro(),ir('unilago',{limite:70,texto:'Llega a Unilago'})]},
 {id:'tinto',titulo:'El tinto del jefe',pago:14000,sinChoques:true,
  personaje:{nombre:'Andrés',modelo:2,persona:'oficina05',x:-30,z:-234.47},
  frase:'Mi jefe está en la 93 y si no le llega el tinto caliente me echa. Tiene 75 segundos. Y ojo: un solo totazo y se riega.',
  pasos:[ir('oficina93',{limite:75,texto:'Lleva el tinto a la oficina de la 93 sin chocar'})]},
 {id:'abuela',titulo:'Taxi para la abuela',pago:22000,domicilio:true,
  personaje:{nombre:'Doña Inés',modelo:3,persona:'mujer14',x:90.6,z:1530},
  frase:'Mijito, ¿me lleva a misa en la Calle 100? Pero despacito, que yo no estoy pa’ esos sustos. Le pago según cómo llegue el carro.',
  pasos:[carro(),ir('calle100',{limite:220,texto:'Lleva a Doña Inés a la Calle 100 (maneja suave)'})]},
 {id:'piques',titulo:'Piques en la 93',pago:28000,limite:100,
  personaje:{nombre:'El Flaco',modelo:0,persona:'hombre17',x:58,z:-236.57},
  frase:'¿Usted sí maneja o qué? Pase por el parque, las terrazas, la alameda y el museo en menos de 100 segundos y le pago.',
  pasos:[carro(),ir('parque93',{texto:'Anillo 1: Parque de la 93'}),ir('terrazas',{texto:'Anillo 2: las terrazas'}),
   ir('alameda',{texto:'Anillo 3: la alameda'}),ir('museo',{texto:'Meta: el Museo del Chicó'})]},
 {id:'mensajero',titulo:'Mensajero',pago:26000,limite:170,
  personaje:{nombre:'Lucho',modelo:0,persona:'repartidor01',x:87.9,z:-205.88},
  frase:'Se me enfermó el otro mensajero. Tengo tres paquetes: Virrey, Torre de la 90 y el Sigma. En el orden que quiera, pero en menos de 3 minutos.',
  pasos:[{tipo:'varios',lugares:['virrey','torre90','sigma'],texto:'Entrega los 3 paquetes'}]},
 {id:'vigilancia',titulo:'Vigilancia',pago:24000,
  personaje:{nombre:'Detective Rojas',modelo:2,persona:'hombre07',x:-76,z:-223.53},
  frase:'Necesito que siga a un carro sin que lo pille. Ni muy cerca ni muy lejos. Un minuto, y me cuenta para dónde va.',
  pasos:[carro(),{tipo:'seguir',duracion:60,texto:'Sigue al carro marcado sin acercarte mucho'}]},
 // Encargos largos o delicados: pagan mucho más.
 {id:'mudanza',titulo:'Trasteo en Kennedy',pago:45000,limite:170,sinChoques:true,
  personaje:{nombre:'Doña Marta',modelo:1,persona:'mujer09',x:-5339.5,z:10140.9},
  frase:'Me estoy trasteando para la Plazuela y la loza va atrás. Menos de tres minutos y sin un solo golpe, por favor.',
  pasos:[carro(),ir('plazuela',{texto:'Lleva las cajas a la Plazuela sin chocar'})]},
 {id:'caminata',titulo:'Mandado al centro comercial',pago:35000,
  personaje:{nombre:'Don Álvaro',modelo:0,persona:'hombre03',x:-4636.7,z:10153.7},
  frase:'Mijo, se me olvidó pagar un recibo en Plaza de las Américas. Vaya a pie, que allá no hay dónde parquear.',
  pasos:[ir('americas',{aPie:true,texto:'Llega a pie a Plaza de las Américas'})]},
 {id:'largo',titulo:'Del Sur a la montaña',pago:110000,domicilio:true,limite:900,
  personaje:{nombre:'Yesid',modelo:0,persona:'repartidor01',x:-5340.7,z:10137.8},
  frase:'Tengo un pedido grande para Punta del Este, al otro lado de la ciudad. Paga buenísimo si llega el carro entero.',
  pasos:[carro(),ir('punta',{texto:'Entrega el pedido en Punta del Este'})]},
 {id:'persecucion',titulo:'El carro sospechoso',pago:60000,
  personaje:{nombre:'Sargento Ruiz',modelo:2,persona:'hombre07',x:-5354.5,z:10151.9},
  frase:'Ese carro lleva toda la tarde dando vueltas al centro comercial. Sígalo minuto y medio sin que lo note.',
  pasos:[carro(),{tipo:'seguir',duracion:90,texto:'Sigue al carro marcado sin acercarte mucho'}]},
 {id:'teleferico',titulo:'Turistas al teleférico',pago:90000,domicilio:true,limite:480,
  personaje:{nombre:'Paola',modelo:1,persona:'mujer05',x:3090.4,z:11728.6},
  frase:'Mis primos quieren subir a Monserrate antes de que cierren. ¿Los lleva al teleférico sin estrellarnos?',
  pasos:[carro(),ir('monserrate',{texto:'Lleva a los primos al teleférico'})]},
 {id:'torres',titulo:'Regreso a Kennedy',pago:120000,limite:900,
  personaje:{nombre:'Don Ramiro',modelo:0,persona:'hombre12',x:3084.5,z:11727},
  frase:'Dejé las llaves del negocio donde mi hija, en la Plazuela. Cruzar toda la ciudad no es gratis: yo le reconozco.',
  pasos:[carro(),ir('plazuela',{texto:'Llega a la Plazuela de las Américas'})]},
 {id:'calera',titulo:'Atardecer en La Calera',pago:80000,limite:360,
  personaje:{nombre:'Camila',modelo:3,persona:'oficinaf04',x:559.5,z:1025.7},
  frase:'Quiero ver el atardecer desde La Calera y me quedan seis minutos de sol. ¿Arrancamos?',
  pasos:[carro(),ir('mirador',{texto:'Sube al mirador de La Calera'})]},
 {id:'peaje',titulo:'Sobre para el peaje',pago:55000,limite:200,
  personaje:{nombre:'Don Efraín',modelo:2,persona:'oficina06',x:2605.9,z:-1179.1},
  frase:'Mi compadre me espera en el peaje de Los Patios con una plata prestada. No lo haga esperar.',
  pasos:[carro(),ir('peaje',{texto:'Lleva el sobre al peaje de Los Patios'})]},
 {id:'ronda',titulo:'Ronda de cobros',pago:75000,limite:330,
  personaje:{nombre:'Don Jairo',modelo:0,persona:'hombre17',x:574,z:1969},
  frase:'Hoy toca cobrar en el Andino, el parque de la 93 y el Virrey. En el orden que quiera, pero antes de que cierren.',
  pasos:[carro(),{tipo:'varios',lugares:['andino','parque93','virrey'],texto:'Haz los 3 cobros'}]},
 {id:'suba',titulo:'Viaje hasta Suba',pago:150000,domicilio:true,sinChoques:true,limite:900,
  personaje:{nombre:'Doña Lucía',modelo:3,persona:'mujer14',x:578,z:1964},
  frase:'Mi nieta se gradúa en Suba y no confío en cualquiera. Lléveme sin un solo golpe y le pago como se merece.',
  pasos:[carro(),ir('suba',{texto:'Lleva a Doña Lucía a Suba sin chocar'})]},
 {id:'vueltas',titulo:'Piques del norte',pago:85000,limite:150,
  personaje:{nombre:'La Mona',modelo:1,persona:'mujer05',x:101.2,z:434.3},
  frase:'El Flaco es un principiante. Virrey, Andino, Gimnasio Moderno y Unilago en dos minutos y medio. ¿Puede?',
  pasos:[carro(),ir('andino',{texto:'Anillo 1: el Andino'}),ir('gimnasio',{texto:'Anillo 2: el Gimnasio Moderno'}),ir('unilago',{texto:'Meta: Unilago'})]},
 {id:'turista',titulo:'Guía por un día',pago:100000,domicilio:true,limite:720,
  personaje:{nombre:'Mister Jones',modelo:2,persona:'oficina05',x:560,z:1020},
  frase:'Good morning! Quiero conocer Monserrate, pero sin afanes y sin golpes. Pago en efectivo.',
  pasos:[carro(),ir('monserrate',{texto:'Lleva al turista al teleférico de Monserrate'})]},
 {id:'farmacia',titulo:'Domicilio: la droga',pago:65000,domicilio:true,limite:300,
  personaje:{nombre:'Doña Nubia',modelo:1,persona:'mujer09',x:-115,z:295.5},
  frase:'Mi mamá está en Usaquén sin la droga de la tensión. Es urgente, mijo, muévalo.',
  pasos:[carro(),ir('usaquen',{texto:'Entrega la droga en Usaquén'})]},
 {id:'museo',titulo:'El cuadro del museo',pago:70000,sinChoques:true,limite:240,
  personaje:{nombre:'Profesora Elena',modelo:3,persona:'oficinaf04',x:951.7,z:-34.9},
  frase:'Hay que llevar este cuadro al Gimnasio Moderno. Vale más que los dos juntos: ni un raspón.',
  pasos:[carro(),ir('gimnasio',{texto:'Lleva el cuadro sin chocar'})]}
]
// Segundos encargos: el mismo personaje los ofrece cuando ya se hizo el primero.
function segundo(nombre,m){return {...m,personaje:MISIONES.find(q=>q.personaje.nombre===nombre).personaje}}
MISIONES.push(segundo('Don Hernando',{id:'arbol2',titulo:'La foto del árbol',pago:20000,
  frase:'Ahora tráigame una foto desde la alameda, que mi señora no me cree.',
  pasos:[ir('alameda',{aPie:true,texto:'Llega a pie a la alameda'})]})
 ,segundo('Valentina',{id:'flores',titulo:'Flores para la cita',pago:30000,limite:150,
  frase:'¡Se me olvidaron las flores! Lléveme al Andino antes de que cierren.',
  pasos:[carro(),ir('andino',{texto:'Llega al Andino'})]})
 ,segundo('Doña Gloria',{id:'empanadas',titulo:'Pedido de empanadas',pago:28000,domicilio:true,limite:200,
  frase:'Cincuenta empanadas para el Gimnasio Moderno. ¡Que no lleguen frías!',
  pasos:[carro(),ir('gimnasio',{texto:'Entrega las empanadas'})]})
 ,segundo('Doctor Ramírez',{id:'firma',titulo:'La segunda firma',pago:45000,limite:220,
  frase:'Falta una firma en el edificio Sigma y después a mi oficina de la 93.',
  pasos:[carro(),ir('sigma',{texto:'Recoge la firma en el Sigma'}),ir('oficina93',{texto:'Lleva los papeles a la 93'})]})
 ,segundo('Catalina',{id:'norte2',titulo:'Hasta Usaquén',pago:60000,limite:300,
  frase:'Ya vi que maneja. A ver si llega a Usaquén en cinco minutos.',
  pasos:[carro(),ir('usaquen',{texto:'Llega a la Calle 127'})]})
 ,segundo('Andrés',{id:'tinto2',titulo:'Tintos para la junta',pago:40000,sinChoques:true,limite:180,
  frase:'Ahora son doce tintos para la junta en el Sigma. Sin un solo golpe.',
  pasos:[carro(),ir('sigma',{texto:'Lleva los tintos sin chocar'})]})
 ,segundo('Doña Inés',{id:'nietos',titulo:'Onces con los nietos',pago:55000,domicilio:true,sinChoques:true,limite:240,
  frase:'Mis nietos me esperan en el Museo del Chicó. Despacito, mijito.',
  pasos:[carro(),ir('museo',{texto:'Lleva a Doña Inés al museo'})]})
 ,segundo('El Flaco',{id:'piques2',titulo:'La revancha',pago:90000,limite:180,
  frase:'Me ganó de suerte. Unilago, Virrey y Calle 100 en tres minutos.',
  pasos:[carro(),{tipo:'varios',lugares:['unilago','virrey','calle100'],texto:'Pasa por los 3 puntos'}]})
 ,segundo('Lucho',{id:'mensajero2',titulo:'Navidad en la mensajería',pago:70000,limite:300,
  frase:'Cuatro regalos: el parque, las terrazas, el Andino y Unilago. ¡Corra!',
  pasos:[carro(),{tipo:'varios',lugares:['parque93','terrazas','andino','unilago'],texto:'Entrega los 4 regalos'}]})
 ,segundo('Detective Rojas',{id:'vigilancia2',titulo:'Segunda vigilancia',pago:65000,
  frase:'El mismo sospechoso cambió de carro. Sígalo dos minutos.',
  pasos:[carro(),{tipo:'seguir',duracion:120,texto:'Sigue al carro marcado sin acercarte mucho'}]})
 ,segundo('Doña Marta',{id:'nevera',titulo:'La nevera nueva',pago:80000,sinChoques:true,limite:240,
  frase:'La nevera quedó en Plaza de las Américas. Tráigala a la Plazuela sin golpes.',
  pasos:[carro(),ir('americas',{texto:'Recoge la nevera en Plaza de las Américas'}),ir('plazuela',{texto:'Llévala a la Plazuela sin chocar'})]})
 ,segundo('Don Álvaro',{id:'recibo2',titulo:'El otro recibo',pago:50000,
  frase:'Ay, mijo, era otro recibo. Vaya y vuelva a pie.',
  pasos:[ir('americas',{aPie:true,texto:'Paga en Plaza de las Américas'}),ir('plazuela',{aPie:true,texto:'Regresa a pie a la Plazuela'})]})
 ,segundo('Yesid',{id:'largo2',titulo:'Pedido hasta Suba',pago:180000,domicilio:true,limite:1100,
  frase:'Un pedido gigante para Suba. Es el viaje de la semana.',
  pasos:[carro(),ir('suba',{texto:'Entrega el pedido en Suba'})]})
 ,segundo('Sargento Ruiz',{id:'patrulla',titulo:'Ronda por el sur',pago:70000,limite:200,
  frase:'Dese una ronda: Américas y la Plazuela, y vuelve a contarme.',
  pasos:[carro(),{tipo:'varios',lugares:['americas','plazuela'],texto:'Haz la ronda'}]})
 ,segundo('Paola',{id:'teleferico2',titulo:'Los primos quieren más',pago:130000,domicilio:true,limite:900,
  frase:'Ahora quieren ver La Calera. ¿Los lleva?',
  pasos:[carro(),ir('mirador',{texto:'Sube al mirador de La Calera'})]})
 ,segundo('Don Ramiro',{id:'negocio',titulo:'Surtido del negocio',pago:140000,limite:1200,
  frase:'El surtido está en Unilago y lo necesito en Punta del Este.',
  pasos:[carro(),ir('unilago',{texto:'Recoge el surtido en Unilago'}),ir('punta',{texto:'Llévalo a Punta del Este'})]})
 ,segundo('Camila',{id:'noche',titulo:'Cena en la 93',pago:60000,limite:360,
  frase:'Se acabó el atardecer. Ahora lléveme a las terrazas de la 93.',
  pasos:[carro(),ir('terrazas',{texto:'Llega a las terrazas'})]})
 ,segundo('Don Efraín',{id:'peaje2',titulo:'Vuelta del peaje',pago:65000,limite:300,
  frase:'El compadre quedó debiendo. Vaya al Parque de la 93 por el resto.',
  pasos:[carro(),ir('parque93',{texto:'Lleva la plata al parque'})]})
 ,segundo('Don Jairo',{id:'ronda2',titulo:'Cobros grandes',pago:120000,limite:360,
  frase:'Hoy toca la Calle 100, Unilago, el Sigma y la Torre de la 90.',
  pasos:[carro(),{tipo:'varios',lugares:['calle100','unilago','sigma','torre90'],texto:'Haz los 4 cobros'}]})
 ,segundo('Doña Lucía',{id:'grado',titulo:'La fiesta del grado',pago:150000,sinChoques:true,limite:1100,
  frase:'Se quedó la torta en el Andino. Llévela a Suba sin desbaratarla.',
  pasos:[carro(),ir('andino',{texto:'Recoge la torta en el Andino'}),ir('suba',{texto:'Lleva la torta a Suba sin chocar'})]})
 ,segundo('La Mona',{id:'vueltas2',titulo:'Vuelta grande',pago:160000,limite:380,
  frase:'Si es tan bueno: Andino, Calle 100 y Usaquén, contra reloj.',
  pasos:[carro(),ir('andino',{texto:'Anillo 1: el Andino'}),ir('calle100',{texto:'Anillo 2: Calle 100'}),ir('usaquen',{texto:'Meta: Usaquén'})]})
 ,segundo('Mister Jones',{id:'turista2',titulo:'Tour por el parque',pago:55000,limite:240,
  frase:'Very good! Now the museum and El Virrey, please.',
  pasos:[carro(),{tipo:'varios',lugares:['museo','virrey'],texto:'Muestra los 2 sitios'}]})
 ,segundo('Doña Nubia',{id:'droga2',titulo:'La fórmula del médico',pago:50000,limite:300,
  frase:'Falta la fórmula: está en la Calle 100. Recójala y tráigala a la Torre de la 90.',
  pasos:[carro(),ir('calle100',{texto:'Recoge la fórmula'}),ir('torre90',{texto:'Entrégala en la Torre de la 90'})]})
 ,segundo('Profesora Elena',{id:'museo2',titulo:'La estatua',pago:110000,sinChoques:true,limite:300,
  frase:'Ahora una estatua al Sigma. Pesa y es frágil: ni un golpe.',
  pasos:[carro(),ir('sigma',{texto:'Lleva la estatua sin chocar'})]}))
// Terceros encargos: los que cierran la historia y llevan por toda la ciudad.
const tercero=segundo
MISIONES.push(tercero('Don Hernando',{id:'paseo3',titulo:'El árbol de la Plaza de Bolívar',pago:160000,
  frase:'Ya vi el árbol de la 93. Ahora quiero saber cómo quedó el de la Plaza de Bolívar.',
  pasos:[carro(),ir('centro',{texto:'Llega a la Plaza de Bolívar'})]})
 ,tercero('Valentina',{id:'aeropuerto',titulo:'El vuelo de Valentina',pago:180000,domicilio:true,
  frase:'¡Mi vuelo sale ya! Lléveme al Dorado y le pago lo que sea.',
  pasos:[carro(),ir('aeropuerto',{texto:'Lleva a Valentina al aeropuerto'})]})
 ,tercero('Doña Gloria',{id:'lechona',titulo:'Lechona para el estadio',pago:90000,domicilio:true,
  frase:'Hay partido en El Campín y me pidieron lechona. Que llegue entera.',
  pasos:[carro(),ir('campin',{texto:'Entrega la lechona en El Campín'})]})
 ,tercero('Doctor Ramírez',{id:'juzgado',titulo:'Papeles al centro',pago:170000,
  frase:'Este expediente va para el centro y no puede esperar a mañana.',
  pasos:[carro(),ir('centro',{texto:'Entrega el expediente en el centro'})]})
 ,tercero('Catalina',{id:'biblioteca',titulo:'Libros atrasados',pago:95000,
  frase:'Debo tres libros en la Virgilio Barco. ¿Me salva de la multa?',
  pasos:[carro(),ir('biblioteca',{texto:'Devuelve los libros en la biblioteca'})]})
 ,tercero('Andrés',{id:'tinto3',titulo:'Tintos hasta Chapinero',pago:85000,sinChoques:true,
  frase:'El jefe se mudó a Chapinero y sigue queriendo su tinto. Sin totazos.',
  pasos:[carro(),ir('chapinero',{texto:'Lleva el tinto a la Plaza de Lourdes sin chocar'})]})
 ,tercero('Doña Inés',{id:'promesa',titulo:'La promesa de Doña Inés',pago:140000,domicilio:true,sinChoques:true,
  frase:'Prometí subir a Monserrate este año. Lléveme al teleférico, con cuidadito.',
  pasos:[carro(),ir('monserrate',{texto:'Lleva a Doña Inés al teleférico'})]})
 ,tercero('El Flaco',{id:'piques3',titulo:'El gran premio',pago:220000,limite:600,
  frase:'La última: Parque Simón Bolívar, El Campín y Chapinero. Todo de una.',
  pasos:[carro(),ir('bolivar',{texto:'Anillo 1: Simón Bolívar'}),ir('campin',{texto:'Anillo 2: El Campín'}),ir('chapinero',{texto:'Meta: Plaza de Lourdes'})]})
 ,tercero('Lucho',{id:'mensajero3',titulo:'La mensajería crece',pago:200000,
  frase:'Abrimos sede en el norte. Lleve paquetes al Portal del Norte y a Colina.',
  pasos:[carro(),ir('portalnorte',{texto:'Entrega en el Portal del Norte'}),ir('colina',{texto:'Entrega en Colina Campestre'})]})
 ,tercero('Detective Rojas',{id:'vigilancia3',titulo:'El cierre del caso',pago:120000,
  frase:'Última vigilancia. Sígalo sin que lo note y cerramos el caso.',
  pasos:[carro(),{tipo:'seguir',duracion:150,texto:'Sigue al carro marcado sin acercarte mucho'}]})
 ,tercero('Doña Marta',{id:'surtido2',titulo:'Compras en Corabastos',pago:80000,
  frase:'Vaya a Corabastos por el mercado y me lo trae a la Plazuela.',
  pasos:[carro(),ir('corabastos',{texto:'Recoge el mercado en Corabastos'}),ir('plazuela',{texto:'Llévalo a la Plazuela'})]})
 ,tercero('Don Álvaro',{id:'museonacional',titulo:'Tarde de museo',pago:190000,domicilio:true,
  frase:'Nunca he ido al Museo Nacional. Hoy es el día, mijo.',
  pasos:[carro(),ir('santafe',{texto:'Lleva a Don Álvaro al Museo Nacional'})]})
 ,tercero('Yesid',{id:'portal80',titulo:'Encomienda a la 80',pago:210000,domicilio:true,
  frase:'Una encomienda para el Portal de la 80. Larga, pero paga.',
  pasos:[carro(),ir('portal80',{texto:'Entrega en el Portal de la 80'})]})
 ,tercero('Sargento Ruiz',{id:'refuerzo',titulo:'Refuerzo en el centro',pago:200000,limite:1200,
  frase:'Me piden apoyo en la Plaza de Bolívar. Lléveme sin demoras.',
  pasos:[carro(),ir('centro',{texto:'Lleva al sargento a la Plaza de Bolívar'})]})
 ,tercero('Paola',{id:'aeropuerto2',titulo:'Se van los primos',pago:190000,domicilio:true,
  frase:'Los primos ya se devuelven. ¿Los deja en el aeropuerto?',
  pasos:[carro(),ir('aeropuerto',{texto:'Deja a los primos en el aeropuerto'})]})
 ,tercero('Don Ramiro',{id:'plaza',titulo:'Fruta de la plaza',pago:150000,
  frase:'La buena fruta está en Corabastos. Tráigala al barrio.',
  pasos:[carro(),ir('corabastos',{texto:'Recoge la fruta en Corabastos'}),ir('punta',{texto:'Llévala a Punta del Este'})]})
 ,tercero('Camila',{id:'concierto',titulo:'Concierto en el Simón Bolívar',pago:85000,limite:600,
  frase:'El concierto empieza en nada y no hay taxi. ¿Me lleva al Simón Bolívar?',
  pasos:[carro(),ir('bolivar',{texto:'Llega al Parque Simón Bolívar'})]})
 ,tercero('Don Efraín',{id:'restrepo',titulo:'Zapatos del Restrepo',pago:230000,
  frase:'Los mejores zapatos están en el Restrepo. Recoja mi pedido y vuelva.',
  pasos:[carro(),ir('restrepo',{texto:'Recoge los zapatos en el Restrepo'}),ir('peaje',{texto:'Llévalos al peaje'})]})
 ,tercero('Don Jairo',{id:'ronda3',titulo:'La gran ronda',pago:240000,
  frase:'El último cobro grande: Chapinero, El Campín y el Museo Nacional.',
  pasos:[carro(),{tipo:'varios',lugares:['chapinero','campin','santafe'],texto:'Haz los 3 cobros'}]})
 ,tercero('Doña Lucía',{id:'colina',titulo:'La nieta se trastea',pago:175000,sinChoques:true,
  frase:'Mi nieta se va a vivir a Colina. Lleve sus cosas sin un golpe.',
  pasos:[carro(),ir('colina',{texto:'Lleva las cosas a Colina Campestre sin chocar'})]})
 ,tercero('La Mona',{id:'vueltas3',titulo:'La reina de la pista',pago:250000,limite:900,
  frase:'Si gana esta, me retiro: Chapinero, el centro y el Restrepo.',
  pasos:[carro(),ir('chapinero',{texto:'Anillo 1: Plaza de Lourdes'}),ir('centro',{texto:'Anillo 2: Plaza de Bolívar'}),ir('restrepo',{texto:'Meta: el Restrepo'})]})
 ,tercero('Mister Jones',{id:'turista3',titulo:'Despedida de Mister Jones',pago:260000,domicilio:true,sinChoques:true,
  frase:'My flight! Pero primero el centro, y luego el aeropuerto. Sin golpes, please.',
  pasos:[carro(),ir('centro',{texto:'Pasea a Mister Jones por el centro'}),ir('aeropuerto',{texto:'Llévalo al aeropuerto sin chocar'})]}))
// Modo historia: los encargos, en orden, forman capítulos que se abren uno tras otro.
const POR_CAPITULO=7
const CAPITULOS=[
 ['Recién llegado','Ya tienes casa. Ahora hazte conocer en el barrio.'],
 ['El rebusque','Se corrió la voz: hay quien paga por un buen mandado.'],
 ['De punta a punta','Te llaman desde Kennedy. La ciudad te queda pequeña.'],
 ['La ciudad entera','De la montaña a Suba: ya confían en ti para lo lejos.'],
 ['Caras conocidas','Los del comienzo vuelven, y esta vez piden más.'],
 ['Sin un rayón','Encargos delicados para gente que no perdona un golpe.'],
 ['Sin fronteras','Sur, norte y centro. Nadie conoce la ciudad como tú.'],
 ['El centro te llama','Del norte al centro: ahora preguntan por ti en La Candelaria.'],
 ['Nombre propio','Ya no eres nuevo. Los grandes encargos te buscan.'],
 ['La leyenda de BogoCity','Los últimos encargos. Termínalos y la ciudad es tuya.']
]
// Secundarias: postales regadas por la ciudad. Basta con llegar, en cualquier orden.
const PAGO_POSTAL=8000
const POSTALES=['parque93','virrey','torre90','calle100','unilago','terrazas','alameda','museo','sigma','americas','punta','andino','gimnasio','monserrate','mirador','peaje','suba','usaquen',
 'centro','aeropuerto','bolivar','santafe','campin','chapinero','portal80','corabastos','biblioteca','portalnorte','restrepo','colina']
 .map(id=>({id,...LUGARES[id]}))
const capituloDe=m=>Math.floor(MISIONES.indexOf(m)/POR_CAPITULO)
const conMayuscula=s=>s[0].toUpperCase()+s.slice(1)
const RADIO=14,CLAVE='bogotown.misiones',EMBUDO='bogotown.embudo'
// Un color por significado, igual en la calle y en los mapas: morado quien da un encargo,
// turquesa a dónde ir ahora y rojo a quién seguir.
// (En los mapas el destino viaja como '#ffdb61' y cartografia.colorMapa lo pinta turquesa.)
const MORADO=0xb05cff,DESTINO=0x64f5e0

export function misiones({T,scene,p,altura,say,hud,gente:personas,alCompletar}){
 let guardado={}
 try{guardado=JSON.parse(localStorage.getItem(CLAVE))||{}}catch{}
 let hechas=new Set((Array.isArray(guardado.hechas)?guardado.hechas:[]).filter(id=>MISIONES.some(m=>m.id===id)))
 const postales=new Set((Array.isArray(guardado.postales)?guardado.postales:[]).filter(id=>POSTALES.some(q=>q.id===id)))
 const completa=()=>hechas.size>=MISIONES.length
 // El primer capítulo con algo pendiente.
 const capitulo=()=>{const m=MISIONES.find(m=>!hechas.has(m.id));return m?capituloDe(m):CAPITULOS.length-1}
 const porcentaje=()=>Math.floor(100*(hechas.size+postales.size)/(MISIONES.length+POSTALES.length))
 let actual=null,paso=0,reloj=0,total=0,aviso=false,charla=null,pendientes=null,seguido=null,lejos=0
 // Cuántas veces se empezó, se terminó y se dejó cada misión en este navegador (para pruebas con gente).
 let embudo={}
 try{embudo=JSON.parse(localStorage.getItem(EMBUDO))||{}}catch{}
 function anotar(id,campo){
  const e=embudo[id]||(embudo[id]={inicios:0,logros:0,fallos:0})
  e[campo]++
  try{localStorage.setItem(EMBUDO,JSON.stringify(embudo))}catch{}
 }
 const api={sucio:true}

 // ---- Interfaz: panel de misión y cuadro de diálogo ----
 const estilo=document.createElement('style')
 estilo.textContent=`#mision{right:max(22px,env(safe-area-inset-right));top:calc(var(--top) + 96px);width:min(280px,60vw);
  background:#0b1518d9;border-radius:16px;padding:12px 15px;text-align:left;box-shadow:0 3px 13px #0005;font-size:14px;line-height:1.35}
  #mision b{display:block;font-size:15px;color:var(--lime)}#mision .obj{margin-top:4px}
  #mision .meta{display:flex;justify-content:space-between;gap:8px;margin-top:7px;font-size:12px;opacity:.85}
  #mision .tiempo.apurado{color:#ff7a6b;font-weight:700}#mision.activa .obj:before{content:'◆ ';color:#64f5e0}#mision .morado{color:#c99bff}
  #charla{left:50%;bottom:calc(var(--bot) + 90px);transform:translateX(-50%);width:min(520px,88vw);pointer-events:auto;
  background:#120c1ce8;border:2px solid #b05cff;border-radius:18px;padding:15px 18px;box-shadow:0 6px 24px #0008;font-size:15px;line-height:1.45}
  #charla b{color:#d3adff;font-size:16px}#charla p{margin:6px 0 12px}#charla p [lang=es]{font-size:.88em;opacity:.68}#charla .subtitulo{font-style:normal}#charla .pago{font-size:13px;opacity:.85}
  #charla .botones{display:flex;gap:10px;justify-content:flex-end;align-items:center}
  #charla button{padding:8px 16px;border-radius:20px;background:#ffffff1f;font-weight:600}#charla button.si{background:#b05cff;color:#fff}
  #mision[hidden]{display:none}
  @media(pointer:coarse),(max-width:730px){
   #mision{right:var(--mx);top:calc(var(--top) + 132px);width:min(250px,calc(100vw - 166px));font-size:12px;padding:8px 10px}
   #mision b{font-size:13px}
   #mision:not(.activa) .obj,#mision:not(.activa) .meta{display:none}
   #mision:not(.activa){width:auto}
   #mision:not(.activa) b:before{content:'● ';color:#c99bff}
   #hud:has(#enLinea:not([hidden])) #mision,#hud:has(#lectura:not([hidden])) #mision{display:none}
   #charla{box-sizing:border-box;max-height:55dvh;overflow:auto;touch-action:pan-y}
   #charla .botones{flex-wrap:wrap}
   #charla{font-size:13px;bottom:calc(var(--bot) + 150px)}}
  @media(pointer:coarse) and (max-height:480px){#mision{top:calc(var(--top) + 96px)}}`
 document.head.appendChild(estilo)
 const panel=document.createElement('button')
 panel.id='mision';panel.title=tr('Misión actual')
 // Abandonar pide dos toques: en el celular uno solo se da sin querer.
 let abandono=0
 panel.onclick=e=>{e.stopPropagation()
  if(!actual)return say(tr('Busca los puntos morados del mapa y habla con la persona.'))
  if(performance.now()<abandono){abandono=0;cancelar()}
  else{abandono=performance.now()+4000;say(tr('Toca otra vez para abandonar la misión'))}
 }
 hud.appendChild(panel)
 const cuadro=document.createElement('div')
 cuadro.id='charla';cuadro.hidden=true
 hud.appendChild(cuadro)

 // ---- Disponibilidad ----
 // Terminada la historia todos vuelven a ofrecer sus encargos.
 const libre=m=>!actual&&(completa()||!hechas.has(m.id)&&capituloDe(m)===capitulo())
 // Un personaje por nombre; ofrece el primer encargo suyo que falte.
 const gente=[...new Set(MISIONES.map(m=>m.personaje))].map(personaje=>{
  const suyos=MISIONES.filter(m=>m.personaje===personaje)
  const q=personas.crear({...personaje,color:MORADO,activo:()=>libre(q.m),alHablar(){abrirCharla(this.m)}})
  Object.defineProperty(q,'m',{get:()=>suyos.find(m=>!hechas.has(m.id))||suyos[0]})
  return q
 })
 function disponible(q){return libre(q.m)}

 // ---- Marcadores ----
 function marcador(){
  const g=new T.Group()
  const columna=new T.Mesh(new T.CylinderGeometry(2.2,2.2,60,24,1,true),
   new T.MeshBasicMaterial({color:DESTINO,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide,fog:false}))
  columna.position.y=30
  const aro=new T.Mesh(new T.TorusGeometry(RADIO*.55,.35,8,48),new T.MeshBasicMaterial({color:DESTINO,fog:false}))
  aro.rotation.x=-Math.PI/2;aro.position.y=.4
  g.add(columna,aro);g.visible=false;g.userData={columna,aro}
  scene.add(g)
  return g
 }
 const metas=[marcador(),marcador(),marcador()]
 const flecha=new T.Mesh(new T.ConeGeometry(.7,1.4,4),new T.MeshBasicMaterial({color:0xff4d3d,fog:false}))
 flecha.rotation.x=Math.PI;flecha.visible=false;scene.add(flecha)

 // La misión a medias también se guarda: al volver a entrar se retoma en el mismo paso.
 let porRetomar=guardado.curso&&MISIONES.some(m=>m.id===guardado.curso.id)?guardado.curso:null
 function guardar(){
  const curso=actual?{id:actual.id,paso,total,pendientes:pendientes?[...pendientes]:undefined}:porRetomar??undefined
  try{localStorage.setItem(CLAVE,JSON.stringify({hechas:[...hechas],postales:[...postales],curso}))}catch{}
 }
 function retomar(){
  const c=porRetomar,m=MISIONES.find(m=>m.id===c.id)
  // Seguir un carro necesita que ya haya tráfico.
  if(m.pasos[c.paso]?.tipo==='seguir'&&!traffic.length)return
  porRetomar=null
  if(!m.pasos[c.paso]||hechas.has(m.id)&&!c.paso)return guardar()
  actual=m;paso=c.paso;total=c.total||m.limite||0;iniciarPaso()
  if(!actual)return
  if(m.pasos[paso].tipo==='varios'&&c.pendientes?.length){pendientes=new Set(c.pendientes);colocarMetas();pintar();guardar()}
  say(tr(m.titulo)+' · '+texto(m.pasos[paso]))
 }
 globalThis.addEventListener?.('pagehide',()=>{if(actual)guardar()})
 globalThis.document?.addEventListener?.('visibilitychange',()=>{if(actual&&document.hidden)guardar()})
 const lugar=k=>typeof k==='string'?LUGARES[k]:k
 // Lugares activos del paso (para marcadores, minimapa y mapa grande)
 function destinos(){
  const s=actual?.pasos[paso]
  if(!s)return []
  if(s.tipo==='ir')return [lugar(s.lugar)]
  if(s.tipo==='varios')return [...pendientes].map(lugar)
  return []
 }
 function colocarMetas(){
  const lista=destinos()
  metas.forEach((g,i)=>{const d=lista[i];g.visible=!!d;if(d){g.position.set(d.x,altura(d.x,d.z),d.z)}})
  api.sucio=true
 }
 function texto(s){
  if(s.tipo==='carro')return segun(tr('Consigue un carro (E junto a uno)'),tr('Consigue un carro (Y junto a uno)'))
  if(s.tipo==='varios')return tr('{texto} · faltan {n}',{texto:tr(s.texto)||tr('Pasa por todos los puntos'),n:pendientes.size})
  return tr(s.texto)||tr('Llega a {lugar}',{lugar:tr(lugar(s.lugar).nombre)})
 }

 // ---- Diálogos ----
 function abrirCharla(m){
  charla=gente.find(q=>q.m===m)
  cuadro.innerHTML=`<b>${m.personaje.nombre}</b><p>${habla(m.frase)}</p><div class="botones"><span class="pago">${tr(m.titulo)} · ${tr('paga {plata}',{plata:pesos(m.pago)})}</span><button class="no">${tr('Ahora no')} ${glifo('B')}</button><button class="si">${doble(tr('Acepto (E)'),tr('Acepto')+' '+glifo('A'))}</button></div>`
  cuadro.hidden=false
  cuadro.querySelector('.si').onclick=e=>{e.stopPropagation();aceptar()}
  cuadro.querySelector('.no').onclick=e=>{e.stopPropagation();cerrarCharla()}
  personas.abrir(dialogo)
 }
 const dialogo={get q(){return charla},e(){aceptar()},cerrar(){charla=null;cuadro.hidden=true}}
 function cerrarCharla(){personas.soltar(dialogo);dialogo.cerrar()}
 function aceptar(){
  const q=charla;if(!q)return
  cerrarCharla()
  porRetomar=null;actual=q.m;paso=0;total=actual.limite||0;anotar(actual.id,'inicios');iniciarPaso()
  if(actual)say(tr(actual.titulo)+' · '+texto(actual.pasos[0]))
 }

 // ---- Pasos ----
 function iniciarPaso(){
  const s=actual.pasos[paso]
  aviso=false;reloj=s.limite||s.duracion||0;lejos=0
  if(s.tipo==='varios')pendientes=new Set(s.lugares)
  if(s.tipo==='seguir'){
   // El carro del tráfico más cercano que no sea el propio
   seguido=traffic.filter(c=>c!==p.seat&&c.obj?.visible!==false).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]||null
   if(!seguido)return cancelar(tr('No hay carros que seguir por aquí. Intenta en una calle con tráfico.'))
  }
  colocarMetas();pintar();guardar()
 }
 function limpiarPaso(){seguido=null;flecha.visible=false}
 function avanzar(){
  paso++
  if(paso>=actual.pasos.length)return completar()
  iniciarPaso();if(actual)say(texto(actual.pasos[paso]))
 }
 function cancelar(motivo){
  const m=actual
  if(charla)cerrarCharla()
  if(m)anotar(m.id,'fallos')
  actual=null;limpiarPaso();for(const g of metas)g.visible=false;api.sucio=true
  say(motivo||tr('Misión cancelada. {nombre} te sigue esperando.',{nombre:m?.personaje.nombre||tr('El personaje')}));pintar();guardar()
 }
 function completar(){
  const m=actual
  let pago=m.pago
  if(m.domicilio&&p.seat){const salud=p.seat.salud??100;pago*=.4+.6*salud/100}
  pago=Math.round(pago/100)*100
  let extra=''
  const antes=capitulo(),nueva=!hechas.has(m.id)
  hechas.add(m.id)
  if(nueva&&completa())extra=tr(' · ¡Terminaste la historia!')
  else if(capitulo()!==antes)extra=' · '+tr('Capítulo {n}: {titulo}',{n:capitulo()+1,titulo:tr(CAPITULOS[capitulo()][0])})
  actual=null;guardar();arsenal.sumar(pago);anotar(m.id,'logros');alCompletar?.(m.id)
  say(tr('¡Misión cumplida! +{plata}',{plata:pesos(pago)})+extra)
  limpiarPaso();for(const g of metas)g.visible=false;api.sucio=true;pintar()
 }

 let ultimoPanel=''
 function pintar(dist){
  let html
  if(!actual){
   html=`<b>${tr('Misiones')}</b><div class="obj"><span class="morado">● ${tr('{n} encargos en los puntos morados',{n:gente.filter(disponible).length})}</span></div>`
  }else{
   const s=actual.pasos[paso]
   const seg=total>0?total:(s.limite||s.duracion)?reloj:null
   const t=seg===null?null:Math.max(0,Math.ceil(seg))
   const tiempo=t===null?'':`<span class="tiempo${t<=15?' apurado':''}">⏱ ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}</span>`
   const n=actual.pasos.length
   html=`<b>${tr(actual.titulo)}</b><div class="obj">${texto(s)}</div><div class="meta"><span>${n>1?tr('Paso {n} de {total}',{n:paso+1,total:n}):''}${n>1&&dist!=null?' · ':''}${dist!=null?Math.round(dist)+' m':''}</span>${tiempo}</div>`
  }
  // Sin misión en marcha no hay letrero: los encargos se miran en el mapa.
  if(panel.hidden===!!actual)panel.hidden=!actual
  if(html!==ultimoPanel){panel.classList.toggle('activa',!!actual);panel.innerHTML=html;ultimoPanel=html}
 }

 function postalCercana(){
  for(const q of POSTALES){
   if(Math.abs(q.x-p.x)>RADIO||Math.abs(q.z-p.z)>RADIO||postales.has(q.id)||Math.hypot(q.x-p.x,q.z-p.z)>RADIO)continue
   postales.add(q.id);guardar();arsenal.sumar(PAGO_POSTAL);api.sucio=true
   say(tr('Postal de {lugar} +{plata} · {n} de {total}',{lugar:tr(q.nombre),plata:pesos(PAGO_POSTAL),n:postales.size,total:POSTALES.length}))
  }
 }
 api.actualizar=(dt,now)=>{
  postalCercana()
  if(porRetomar&&!actual)retomar()
  if(!actual){pintar();return}
  const s=actual.pasos[paso]
  const k=1+.12*Math.sin(now/260)
  for(const g of metas){g.userData.aro.scale.set(k,k,k);g.userData.columna.material.opacity=.2+.1*Math.sin(now/400)}
  if(actual.limite){total-=dt;if(total<=0)return cancelar(tr('Se acabó el tiempo. Vuelve donde {nombre} para reintentar.',{nombre:actual.personaje.nombre}))}
  let dist=null
  // Solo se exige carro después del paso en que se consigue
  const requiereCarro=!s.aPie&&actual.pasos.slice(0,paso).some(q=>q.tipo==='carro')
  if(s.tipo==='carro'){
   if(p.seat){paso++;say(tr('¡Listo! {texto}',{texto:texto(actual.pasos[paso])}));iniciarPaso();return}
  }else if(s.tipo==='seguir'){
   if(!seguido||!traffic.includes(seguido)||seguido.obj?.visible===false)return cancelar(tr('Le perdiste el rastro al carro.'))
   dist=Math.hypot(seguido.x-p.x,seguido.z-p.z)
   flecha.visible=true;flecha.position.set(seguido.x,altura(seguido.x,seguido.z)+3.2+.25*Math.sin(now/200),seguido.z)
   if(dist<7)return cancelar(tr('Te pegaste mucho: el del carro te pilló.'))
   if(dist>75){lejos+=dt;if(!aviso){say(tr('¡Te estás quedando! Acércate al carro'));aviso=true}if(lejos>6)return cancelar(tr('Le perdiste el rastro al carro.'))}
   else{lejos=0;aviso=false}
   reloj-=dt
   if(reloj<=0)return avanzar()
  }else{
   // ir o varios
   const lista=s.tipo==='varios'?[...pendientes]:[s.lugar]
   dist=Math.min(...lista.map(q=>{const d=lugar(q);return Math.hypot(d.x-p.x,d.z-p.z)}))
   if(s.limite){reloj-=dt;if(reloj<=0)return cancelar(tr('Se acabó el tiempo. Vuelve donde {nombre} para reintentar.',{nombre:actual.personaje.nombre}))}
   if(requiereCarro&&!p.seat){if(!aviso){say(tr('Vuelve a un carro para seguir'));aviso=true}}
   else if(s.aPie&&p.seat&&dist<RADIO){if(!aviso){say(tr('Esta misión es a pie: bájate del carro'));aviso=true}}
   else{
    aviso=false
    for(const q of lista){
     const d=lugar(q)
     if(Math.hypot(d.x-p.x,d.z-p.z)<(s.radio||RADIO)){
      if(s.tipo==='varios'){
       pendientes.delete(q);guardar()
       if(pendientes.size){say(tr('Entregado en {lugar} · faltan {n}',{lugar:tr(d.nombre),n:pendientes.size}));colocarMetas();break}
      }
      return avanzar()
     }
    }
   }
  }
  pintar(dist)
 }

 api.fallar=motivo=>{if(actual)cancelar(motivo)}
 Object.defineProperty(api,'activa',{get:()=>!!actual})
 // Lo llama juego.js en cada choque fuerte (v en m/s)
 api.choque=v=>{
  if(actual?.sinChoques&&v>3)cancelar(tr('¡Se regó el tinto! Vuelve donde {nombre} para reintentar.',{nombre:actual.personaje.nombre}))}

 // Minimapa: morado encargos, amarillo destinos, rojo el carro a seguir
 api.mini=(map,scale)=>{
  api.sucio=false
  if(!actual){
   for(const q of gente)if(disponible(q))puntoMini(map,p,q.g.position.x,q.g.position.z,scale,'#b05cff')
   for(const q of POSTALES)if(!postales.has(q.id)&&Math.abs(q.x-p.x)<220&&Math.abs(q.z-p.z)<220)puntoMini(map,p,q.x,q.z,scale,'#ff6fae')
   return
  }
  for(const d of destinos())puntoMini(map,p,d.x,d.z,scale,'#ffdb61',true)
  const s=actual.pasos[paso]
  if(s.tipo==='seguir'&&seguido)puntoMini(map,p,seguido.x,seguido.z,scale,'#ff4d3d')
  api.sucio=true
 }

 // Puntos para el plano grande de la ciudad (G)
 api.puntos=()=>{
  if(actual)return destinos().map(d=>({...d,nombre:tr(d.nombre),color:'#ffdb61',clave:true}))
  return [...gente.filter(disponible).map(q=>({x:q.g.position.x,z:q.g.position.z,nombre:q.nombre,color:'#b05cff'})),
   ...POSTALES.filter(q=>!postales.has(q.id)).map(q=>({x:q.x,z:q.z,nombre:tr('Postal')+' · '+tr(q.nombre),color:'#ff6fae'}))]
 }

 // Resumen para la aplicación Historia del celular.
 api.historia=()=>{
  const n=capitulo()
  return {porcentaje:porcentaje(),hechas:hechas.size,total:MISIONES.length,postales:postales.size,totalPostales:POSTALES.length,completa:completa(),
   capitulo:n+1,capitulos:CAPITULOS.length,titulo:tr(CAPITULOS[n][0]),texto:tr(CAPITULOS[n][1]),
   encargos:gente.flatMap(q=>MISIONES.filter(m=>m.personaje.nombre===q.nombre&&capituloDe(m)===n).map(m=>({titulo:tr(m.titulo),nombre:q.nombre,pago:pesos(m.pago),hecha:hechas.has(m.id),x:q.g.position.x,z:q.g.position.z}))),
   secundarias:POSTALES.filter(q=>!postales.has(q.id)).map(q=>({nombre:conMayuscula(tr(q.nombre)),pago:pesos(PAGO_POSTAL),x:q.x,z:q.z}))}
 }

 // Los encargos libres, para la sección Misiones del mapa: [nombre, pago, x, z, rumbo, inclinación].
 api.lista=()=>gente.filter(disponible).map(q=>[tr(q.m.titulo)+' · '+q.nombre,pesos(q.m.pago),q.g.position.x,q.g.position.z+3,0,.1])

 pintar()
 return api
}
