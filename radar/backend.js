import {collect,companies,day} from './sources.mjs'
const ids=['proposito','chiletrabajos',...Object.keys(companies)]
const names={proposito:'Empleos con Propósito',chiletrabajos:'Chiletrabajos · RSS',...companies}
const json=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}})
async function read(bucket,key){const obj=await bucket.get(key);return obj?obj.json():null}
async function current(bucket){
 const plan=await read(bucket,'private/profiles.json')
 const profiles=plan?.profiles||null,weeks=plan?.weeks||[],seed=plan?.jobs||[]
 const parts=await Promise.all(ids.map(id=>read(bucket,'feed/'+id)))
 const today=day();const recent=await bucket.list({prefix:'research/',startAfter:'research/'+day(new Date(Date.now()-16*864e5)),limit:30})
 const fresh=recent.objects.filter(o=>Date.now()-new Date(o.key.slice(9)).getTime()<15*864e5)
 const supplement=(await Promise.all(fresh.map(o=>read(bucket,o.key)))).flat()
 const rows=[...supplement.filter(Boolean).reverse(),...seed,...parts.flatMap(p=>p?.jobs||[])]
 const jobs=new Map()
 for(const r of rows){if(r.due&&r.due<today||jobs.has(r.url))continue;jobs.set(r.url,r)}
 return {profiles,weeks,jobs:[...jobs.values()],sources:ids.map((id,i)=>({name:names[id],...(parts[i]?{total:parts[i].total,checked:parts[i].checked,error:parts[i].error}:{} )})),date:today}
}
async function update(bucket,id){
 const key='feed/'+id, started=new Date().toISOString()
 let result
 try{const data=await collect(id);result={...data,checked:started,error:false}}
 catch{const prev=await read(bucket,key);result={...(prev||{total:0,jobs:[],checked:null}),error:true}}
 // Preserve a newer refresh if two devices finish in reverse order.
 const prior=await bucket.get(key)
 if(prior&&JSON.parse(await prior.text()).attempt>started)return
 const opts=prior?{etagMatches:prior.etag}:{etagDoesNotMatch:'*'}
 await bucket.put(key,JSON.stringify({...result,attempt:started}),{onlyIf:opts})
}
export async function api(req,bucket){
 const u=new URL(req.url)
 if(!bucket)return json({error:'Almacenamiento temporalmente inaccesible'},503)
 if(req.method!=='GET'&&req.headers.get('Origin')&&req.headers.get('Origin')!==u.origin)return json({error:'Origen no permitido'},403)
 if(req.method==='GET'&&u.pathname==='/api/radar')return json(await current(bucket))
 if(req.method==='POST'&&u.pathname==='/api/refresh'){
  await Promise.all(ids.map(id=>update(bucket,id)))
  return json(await current(bucket))
 }
 if(req.method==='POST'&&u.pathname==='/api/research'){
  const data=await req.json()
  const valid=r=>r && ['title','org','url','place','sector','why','check','source','due'].every(k=>typeof r[k]==='string'&&r[k].length<=1200)&&/^https:\/\/[^\s]+$/.test(r.url)&&(!r.due||/^\d{4}-\d{2}-\d{2}$/.test(r.due))&&Array.isArray(r.profile)&&r.profile.length>0&&r.profile.every(p=>['Eliud','Catalina'].includes(p))
  if(!Array.isArray(data)||data.length>40||!data.every(valid))return json({error:'Fichas inválidas'},400)
  const key='research/'+day();const old=await bucket.get(key)
  const byUrl=new Map((old?await old.json():[]).map(j=>[j.url,j]))
  data.forEach(j=>byUrl.set(j.url,{...j,checked:day()}))
  const saved=await bucket.put(key,JSON.stringify([...byUrl.values()]),{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}})
  return saved?json({saved:data.length}):json({error:'Reintentar escritura'},409)
 }
 return json({error:'Ruta desconocida'},404)
}
