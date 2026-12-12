import {api} from '../radar/backend.js'

const encode=new TextEncoder()
async function secretMatches(candidate,secret){
 const key=await crypto.subtle.importKey('raw',encode.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
 const reference=await crypto.subtle.sign('HMAC',key,encode.encode(secret))
 return crypto.subtle.verify('HMAC',key,reference,encode.encode(candidate))
}
export default {
 async fetch(req,env){
  const noStore={'Cache-Control':'private, no-store'}
  if(!env.RADAR_PASSWORD||env.RADAR_PASSWORD.length<16)return new Response('El propietario debe configurar el acceso.',{status:503,headers:noStore})
  const header=req.headers.get('Authorization')||''
  let login=''
  try{if(header.startsWith('Basic '))login=new TextDecoder().decode(Uint8Array.from(atob(header.slice(6)),c=>c.charCodeAt(0)))}catch{}
  if(!login.startsWith('radar:')||!await secretMatches(login.slice(6),env.RADAR_PASSWORD))return new Response('Acceso privado',{status:401,headers:{...noStore,'WWW-Authenticate':'Basic realm="Radar Laboral", charset="UTF-8"'}})
  const url=new URL(req.url)
  if(req.method!=='GET'&&req.method!=='HEAD'&&req.headers.get('Origin')!==url.origin)return new Response('Origen no permitido',{status:403})
  if(url.pathname==='/salir')return new Response('Cierra la ventana privada para finalizar la sesión HTTP.',{headers:noStore})
  if(['/api/research','/api/coverage'].includes(url.pathname))return new Response('La selección editorial se administra desde el almacenamiento privado.',{status:403})
  const res=url.pathname.startsWith('/api/')?await api(req,env.BUCKET):await env.ASSETS.fetch(req)
  const out=new Response(res.body,res);out.headers.set('Cache-Control','private, no-store');out.headers.set('X-Content-Type-Options','nosniff');return out
 }
}
