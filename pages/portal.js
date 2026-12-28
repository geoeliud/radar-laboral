import {loginKey,openFeed} from './crypto.mjs'
import {classify, matchesFilters, modality, regionOf, unknown} from './filtros.mjs'
const el=id=>document.getElementById(id)
const labels={proposito:'Empleos con Propósito',chiletrabajos:'Chiletrabajos',planet:'Planet',VeoliaEnvironnementSA:'Veolia',Statkraft1:'Statkraft',SGS:'SGS',AECOM2:'AECOM',TurnerTownsend:'Turner & Townsend',AFRY:'AFRY',AngloAmericanDeBeersGroup:'Anglo American'}
const states=['Sin seguimiento','Guardada','Postulé','Entrevista','Descartada']
let records=[],visible=[],privateKey
let tracking={}
try{tracking=JSON.parse(localStorage.getItem('radar-pages-tracking')||'{}')}catch{}
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date())
async function json(url){const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error();return response.json()}
const filterIds = ['region','city','theme','sector','mode','source','profile','tracking']
let profiles = [], shown = 30
function selected() {
 return Object.fromEntries(['query',...filterIds].map(id=>[id,el(id).value]))
}
function setOptions(id, entries) {
 const field=el(id), before=field.value
 field.replaceChildren(new Option('Todas las opciones',''))
 for(const [value,label] of entries) field.add(new Option(label,value))
 if(entries.some(([value])=>value===before)) field.value=before
}
function dimensionOptions(id,values) {
 const sorted=[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'))
 setOptions(id,sorted.map(value=>[value,value]))
}
function updateCities() {
 const region=el('region').value
 dimensionOptions('city',records.filter(job=>!region || job.region===region).map(job=>job.city))
}
function updateOptions() {
 dimensionOptions('region',records.map(j=>j.region))
 updateCities()
 dimensionOptions('theme',records.flatMap(j=>j.themes))
 dimensionOptions('sector',['Público','Privado',...records.map(j=>j.sector)])
 dimensionOptions('mode',records.map(j=>j.mode))
 dimensionOptions('source',records.map(j=>j.source))
 setOptions('profile',[...profiles.map(p=>[p.name,'Para '+p.name]),...(profiles.length===2?[['ambos','Para ambos']]:[])])
 setOptions('tracking',states.map(s=>[s,s]))
}
function element(tag,value,className) {
 const node=document.createElement(tag)
 node.textContent=value
 if(className) node.className=className
 return node
}
function renderJob(job) {
 const card=document.createElement('article'), heading=document.createElement('h3')
 const link=element('a',job.title)
 link.href=job.url;link.target='_blank';link.rel='noreferrer'
 heading.append(link);card.append(heading)
 card.append(element('p',[job.org,job.place,job.region!==unknown && job.region!==job.place?job.region:'',job.due?'Cierra el '+job.due:'Cierre sin informar'].filter(Boolean).join(' · ')))
 const badges=element('div','','badges')
 for(const value of [job.sector,job.mode===unknown?'':job.mode,...job.themes].filter(Boolean)) badges.append(element('span',value))
 card.append(badges)
 for(const fit of job.fits) card.append(element('p','Posible para '+fit.name+' · '+fit.evidence.join(', '),'fit'))
 card.append(element('p','Fuente: '+job.source,'source-line'))
 const select=document.createElement('select');select.setAttribute('aria-label','Seguimiento de '+job.title)
 for(const state of states)select.add(new Option(state,state))
 select.value=tracking[job.url]||states[0]
 select.onchange=()=>{tracking[job.url]=select.value;try{localStorage.setItem('radar-pages-tracking',JSON.stringify(tracking))}catch{}view()}
 card.append(select)
 return card
}
function view() {
 const filters=selected()
 visible=records.filter(job=>matchesFilters(job,filters,tracking))
 el('count').textContent=visible.length===1?'1 oportunidad':visible.length+' oportunidades'
 el('jobs').replaceChildren(...visible.slice(0,shown).map(renderJob))
 el('more').hidden=shown>=visible.length
 el('empty').hidden=visible.length>0 || el('refresh').disabled
 if(!el('newsletter').hidden)compose()
}
const catalogs=Object.entries(labels).filter(([id])=>!['proposito','chiletrabajos','planet'].includes(id))
const catalogLinks=[['Empleos con Propósito','https://empleosconproposito.cl/'],['Chiletrabajos','https://www.chiletrabajos.cl/'],['Empleos Públicos','https://www.empleospublicos.cl/'],['Bolsa Nacional de Empleo','https://www.bne.cl/'],['Planet','https://www.planet.com/company/careers/']]
for(const [id,name] of catalogs)catalogLinks.push([name,'https://careers.smartrecruiters.com/'+id])
const publicSectors={gobierno:'Público',municipalidad:'Municipal',fundacion:'Fundación',ong:'ONG',universidad:'Universidad',organismo_internacional:'Organismo internacional',ifi:'Organismo internacional'}
const inChile=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'})
function closing(value) {
 if(!value)return {}
 if(/^\d{4}-\d{2}-\d{2}(?:$|T00:00:00)/.test(value)) {
  const due=value.slice(0,10)
  return {due,expired:due<today()}
 }
 const time=Date.parse(value)
 return Number.isFinite(time)?{due:inChile.format(time),expired:time<Date.now()}:{}
}
async function purpose() {
 const name=labels.proposito
 try {
  const response=await fetch('https://empleosconproposito.cl/',{cache:'no-store',signal:AbortSignal.timeout(20000)})
  if(!response.ok)throw Error()
  const html=await response.text()
  const script=html.match(/<script\b[^>]*\bid=["']datos["'][^>]*>([\s\S]*?)<\/script>/i)
  if(!script)throw Error()
  const items=JSON.parse(script[1])
  if(!Array.isArray(items))throw Error()
  const rows=[]
  for(const item of items) {
   if(item.r!=='emp' || !item.t || !item.o || !/^https:\/\//i.test(item.u)) continue
   const region=regionOf(item.g,item.y), localSource=['gobierno','municipalidad'].includes(item.e)
   if(region===unknown && !localSource && !/\bchile\b/i.test(item.c||''))continue
   const {due,expired}=closing(item.f)
   if(expired)continue
   rows.push({title:item.t,org:item.o,url:item.u,place:item.y||item.c||'Chile',city:item.y||unknown,
    region,sector:publicSectors[item.e]||unknown,mode:modality(item.m),category:item.k,
    due,source:name})
  }
  return {name,ok:true,rows}
 }catch{return {name,ok:false,rows:[]}}
}
function smartJob(job,id,name) {
 const loc=job.location||{}
 return {title:job.name,org:name,place:loc.city||'Chile',city:loc.city||unknown,
  region:regionOf(loc.region,loc.city),mode:modality(job.name,loc),sector:id==='Statkraft1'?'Empresa estatal':'Privado',
  url:'https://jobs.smartrecruiters.com/'+id+'/'+job.id,source:name}
}
function orderJobs(a,b) {
 return Number(Boolean(b.fits.length))-Number(Boolean(a.fits.length)) ||
  (a.due||'9999').localeCompare(b.due||'9999') || a.title.localeCompare(b.title,'es')
}

async function load(){
 el('refresh').disabled=true;el('status').textContent='Consultando bolsas de empleo…'
 const groups=await Promise.all([purpose(),...catalogs.map(async ([id,name])=>{
  try{
   const rows=[];let expected
   for(let offset=0;offset<1000;offset+=100){
    const d=await json('https://api.smartrecruiters.com/v1/companies/'+id+'/postings?country=cl&limit=100&offset='+offset)
    if(!Array.isArray(d.content)||!Number.isFinite(d.totalFound))throw Error()
    expected=d.totalFound
    rows.push(...d.content.filter(x=>x.location?.country==='cl').map(x=>smartJob(x,id,name)))
    if(offset+d.content.length>=expected||!d.content.length)break
   }
   return {name,rows,ok:true}
  }catch{return {name,rows:[],ok:false}}
 })])
 try{
  const d=await json('https://boards-api.greenhouse.io/v1/boards/planetlabs/jobs')
  if(!Array.isArray(d.jobs))throw Error()
  groups.push({name:'Planet',ok:true,rows:d.jobs.filter(j=>/chile|^global$|^worldwide$/i.test(j.location?.name||'')&&j.absolute_url?.startsWith('https://')).map(j=>({title:j.title,org:'Planet',place:j.location.name,source:'Planet',region:regionOf('',j.location.name),city:unknown,mode:modality(j.location.name),sector:'Privado',url:j.absolute_url}))})
 }catch{groups.push({name:'Planet',ok:false,rows:[]})}
 const ok=groups.filter(g=>g.ok)
 if(ok.length){const replace=new Set(ok.map(g=>g.name));const merged=[...records.filter(r=>!replace.has(r.source)),...ok.flatMap(g=>g.rows.map(j=>classify(j,profiles)))]
  records=[...new Map(merged.map(j=>[j.url,j])).values()].sort(orderJobs)}
 el('sources').textContent=groups.map(g=>g.name+' · '+(g.ok?g.rows.length+' avisos':'consulta directa desde su portal')).join(' / ')
 el('status').textContent=ok.length+' de '+groups.length+' bolsas respondieron. Consulta los demás portales en Fuentes.'
 el('refresh').disabled=false;shown=30;updateOptions();view()
}
el('unlock').onsubmit=async e=>{
 e.preventDefault();const btn=e.currentTarget.querySelector('button');btn.disabled=true;el('error').textContent=''
 try{
  const config=await json('./acceso.json')
  privateKey=await loginKey(el('pass').value,config.salt)
  if(await openFeed(privateKey,config.check)!=='Radar Laboral')throw Error()
  try { profiles=await openFeed(privateKey,await json('./perfiles.json')) }
  catch { profiles=[];el('profile-msg').textContent='El filtro de encaje no está disponible en esta consulta.' }
  el('pass').value='';el('entry').hidden=true;el('board').hidden=false;await load()
 }catch{el('error').textContent='Revisa la clave y la conexión. Usa una versión reciente de tu navegador.'}finally{btn.disabled=false}
}
el('refresh').onclick=load
function compose(){
 const list=visible.map(j=>j.title+' · '+j.org+' · '+j.place+(j.due?' · cierre '+j.due:'')+'\n'+j.url)
 const url=new URL('.',location.href).href
 const body='Radar Laboral · '+today()+'\n\n'+list.join('\n\n')+'\n\n'+url
 el('body').value=body
 const p=new URLSearchParams({view:'cm',fs:'1',to:el('to').value,su:'Radar Laboral · '+today(),body})
 if(p.toString().length>6500)p.set('body',visible.length+' oportunidades. Abre el Radar en '+url)
 el('gmail').href='https://mail.google.com/mail/?'+p
}
el('mail').onclick=()=>{el('newsletter').hidden=!el('newsletter').hidden;compose()}
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('body').value);el('status').textContent='Boletín copiado.'}catch{el('body').select()}}
function applyFilters(){shown=30;view()}
el('query').oninput=applyFilters
for(const id of filterIds)el(id).onchange=()=>{if(id==='region')updateCities();applyFilters()}
el('clear').onclick=()=>{el('query').value='';for(const id of filterIds)el(id).value='';updateCities();applyFilters()}
el('more').onclick=()=>{shown+=30;view()}
el('to').oninput=compose;el('lock').onclick=()=>location.reload()
for(const [name,url] of [...catalogLinks,['Ñuñoa','https://nunoa.inan.cl/'],['Providencia','https://www.providencia.cl/provi/site/edic/base/port/concursos_publicos.html'],['Santiago','https://www.munistgo.cl/portal-laboral/'],['Macul','https://www.munimacul.cl/portalnv/index.php/ofertas-laborales/'],['La Reina','https://lareina.cl/concursos-publicos/'],['Peñalolén','https://www.penalolen.cl/concurso-publicos/']]){
 const a=document.createElement('a');a.href=url;a.textContent=name;a.target='_blank';a.rel='noreferrer';el('municipios').append(a)
}
