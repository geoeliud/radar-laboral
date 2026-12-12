import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.js'

const origin='https://radar.example'
const env={RADAR_PASSWORD:crypto.randomUUID(),ASSETS:{fetch:async()=>new Response('panel')}}
const secured={Authorization:'Basic '+btoa('radar:'+env.RADAR_PASSWORD)}

test('un despliegue sin secreto queda cerrado',async()=>{
 const response=await worker.fetch(new Request(origin),{})
 assert.equal(response.status,503)
})

test('el panel, la API y los archivos requieren contraseña',async()=>{
 for(const path of ['/','/app.js','/api/radar','/api/refresh']){
  const response=await worker.fetch(new Request(origin+path),env)
  assert.equal(response.status,401)
 }
})

test('la contraseña permite abrir la aplicación',async()=>{
 const response=await worker.fetch(new Request(origin,{headers:secured}),env)
 assert.equal(await response.text(),'panel')
 assert.match(response.headers.get('cache-control'),/no-store/)
})

test('la actualización rechaza peticiones desde otro origen',async()=>{
 const req=new Request(origin+'/api/refresh',{method:'POST',headers:{...secured,Origin:'https://otro.example'}})
 assert.equal((await worker.fetch(req,env)).status,403)
})
