// node source/gasolineras.mjs respuesta.json — la respuesta es de Overpass: nwr["amenity"="fuel"](4.55,-74.22,4.85,-73.99);out center tags;
import {readFileSync,writeFileSync} from 'node:fs'
const raiz=new URL('../',import.meta.url).pathname
const {enMapa}=await import(raiz+'dist/cobertura.js')
const d=JSON.parse(readFileSync(process.argv[2])).elements,lista=[]
const MARCAS=['Terpel','Primax','Texaco','Petrobras','Biomax','Esso','Brio','Mobil','Puma','Petromil','Zeuss']
for(const e of d){
 const lat=e.lat??e.center?.lat,lon=e.lon??e.center?.lon,t=e.tags||{}
 const n=(lat-4.6771797)*110585,E=(lon+74.0526848)*110954
 const x=Math.round(-.4579*n+.889*E),z=Math.round(-.889*n-.4579*E)
 if(!enMapa(x,z)||lista.some(q=>Math.hypot(q[0]-x,q[1]-z)<45))continue
 const crudo=(t.brand||t.name||''),marca=MARCAS.find(m=>crudo.toLowerCase().includes(m.toLowerCase()))||''
 lista.push([x,z,marca])
}
lista.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
writeFileSync(raiz+'dist/gasolinerasDatos.js',`// Generado desde OpenStreetMap (amenity=fuel, © colaboradores de OpenStreetMap, ODbL): [x, z, marca] en metros del juego.\nexport const GASOLINERAS=${JSON.stringify(lista)}\n`)
const cerca=[...lista].sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1])).slice(0,4)
console.log(lista.length,JSON.stringify(cerca))
