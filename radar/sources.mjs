export const companies = {VeoliaEnvironnementSA:'Veolia',Statkraft1:'Statkraft',SGS:'SGS', AECOM2:'AECOM', TurnerTownsend:'Turner & Townsend', AFRY:'AFRY', AngloAmericanDeBeersGroup:'Anglo American'}
export const sectors = {gobierno:'Sector público', municipalidad:'Municipio', fundacion:'Fundación',ong:'ONG',universidad:'Universidad',organismo_internacional:'Organismo internacional',ifi:'Organismo internacional'}
export const norm = s => String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function day(now=new Date()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(now)}
const terms = {
 Eliud:[['SIG y cartografía',/\b(gis|qgis|arcgis|geomatic\w*|geoespacial\w*|geoinform\w*|cartograf\w*|geografo\w*|geografa\w*|teledeteccion|datos espaciales)\b/],['Planificación territorial',/planificacion territorial|ordenamiento territorial|analisis territorial|catastro territorial|gestion territorial|secpla|planificacion urbana|estudios territoriales|inteligencia territorial|observacion de la tierra|web gis|remote sensing|geospatial/],['Gobernanza de datos',/gobernanza de datos|interoperabilidad|gobierno de datos/],['Coordinación y riesgo',/articula\w* intersectorial|coordinacion interinstitucional|riesgo de desastres/]],
 Catalina:[['Evaluación ambiental',/evaluacion ambiental|impacto ambiental|\b(seia|eia)\b|permisos ambientales|consultor\w* ambiental|especialista (?:de |en )?(?:medio ambiente|ambiental)|(?:analista|asesor\w*|encargad\w*|coordinador\w*|inspector\w*) (?:de |en )?(?:medio ?ambiente|ambiental)|gestion de permisos ambientales|consultoria socioambiental|linea[s]? de base ambiental/],['Paisaje y turismo',/paisaj(?:e|istic)\w*|atractivos naturales|exposicion visual/],['Estudios territoriales',/analisis territorial|ordenamiento territorial|geografo|geografa|planificacion territorial/]]
}
export function classify(row,extra=''){
 const title=norm(row.title)
 if(/mantencion hotel y jardin|operario de areas verdes|\bppf\b/.test(title))return null
 if(!row.org||!row.title||!/^https:\/\//i.test(row.url)||/\b(practica|pasante|internship|aft|prm|prevencionista|paisajista|jardinero)\b/.test(title))return null
 // A generic coordination job alone does not establish an environmental specialty.
 const body=title+' '+norm(extra)
 const matches=Object.fromEntries(Object.entries(terms).map(([p,ts])=>[p,ts.filter(([label,re])=>re.test(body) && !(label==='Evaluación ambiental' && !/ambient|seia|\beia\b/.test(body))).map(([label])=>label)]))
 const profile=Object.keys(matches).filter(p=>matches[p].length)
 if(!profile.length)return null
 return {...row,profile,why:profile.map(p=>p+' · '+matches[p].join(', ')).join('. '),check:'Coincidencia por palabras del aviso. Revisar título profesional admitido, experiencia y condiciones en las bases.'}
}
export function parsePurpose(html){
 const tag=html.match(/<script\b[^>]*\bid=["']datos["'][^>]*>([\s\S]*?)<\/script>/i)
 if(!tag)throw Error('El portal cambió de formato')
 const all=JSON.parse(tag[1]); if(!Array.isArray(all)||!all.some(r=>r.t&&r.u))throw Error('Catálogo ilegible')
 return {total:all.length,jobs:all.filter(r=>r.r==='emp').map(r=>classify({title:r.t,org:r.o,url:r.u,place:[r.y,r.g].filter(Boolean).join(' · ')||r.c||'Chile',due:r.f?(r.f.includes('T00:00:00')?r.f.slice(0,10):day(new Date(r.f))):'',sector:sectors[r.e]||'Otro',source:'Empleos con Propósito'},r.a||'')).filter(Boolean)}
}
async function get(url,json=false){
 const res=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{Accept:json?'application/json':'text/html'}})
 if(!res.ok)throw Error('HTTP '+res.status)
 return json?res.json():res.text()
}
export async function collect(id){
 if(id==='planet')return collectPlanet()
 if(id==='chiletrabajos')return collectChile()
 if(id==='proposito')return parsePurpose(await get('https://empleosconproposito.cl/'))
 const jobs=[];let total=0,seen=0
 for(let page=0;page<10;page++){
  const data=await get('https://api.smartrecruiters.com/v1/companies/'+id+'/postings?country=cl&limit=100&offset='+page*100,true)
  if(!Array.isArray(data.content)||!Number.isFinite(data.totalFound))throw Error('Respuesta incompleta')
  total=data.totalFound;seen+=data.content.length
  for(const x of data.content.filter(x=>x.location?.country==='cl')){
   const item=classify({title:x.name,org:companies[id],url:'https://jobs.smartrecruiters.com/'+id+'/'+x.id,place:x.location?.city||'Chile',due:'',sector:'Empresa privada',source:companies[id]+' · SmartRecruiters'})
   if(item)jobs.push(item)
  }
  if(seen>=total||!data.content.length)break
 }
 return {total:seen,jobs}
}

export function parseChile(xml){
 if(!xml.includes('<rss')||!xml.includes('</channel>'))throw Error('RSS incompleto')
 const items=Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g),m=>m[1])
 function field(item,name){
  const raw=item.match(new RegExp('<'+name+'>([\\s\\S]*?)</'+name+'>'))?.[1]||''
  return raw.replace(/^<!\[CDATA\[|\]\]>$/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').trim()
 }
 const jobs=[]
 for(const item of items){
  const url=field(item,'link')
  if(!url.startsWith('https://www.chiletrabajos.cl/trabajo/'))continue
  const [title,place]=field(item,'title').split(/\s+\|\s+/)
  const published=Date.parse(field(item,'pubDate'))
  if(!Number.isFinite(published)||Date.now()-published>30*864e5)continue
  const job=classify({title,org:'Empleador indicado en el aviso',url,place:place||'Chile',sector:'Sin clasificar',source:'Chiletrabajos · RSS',due:''},field(item,'description'))
  if(job)jobs.push(job)
 }
 return {total:items.length,jobs}
}

async function collectChile(){
 const res=await fetch('https://www.chiletrabajos.cl/rss.xml',{signal:AbortSignal.timeout(45000)})
 if(!res.ok||!res.body)throw Error('RSS no disponible')
 const reader=res.body.getReader(),decoder=new TextDecoder()
 let buffer='',total=0,finished=false
 const jobs=[]
 for(;;){
  const {done,value}=await reader.read()
  buffer+=decoder.decode(value,{stream:!done})
  const end=buffer.lastIndexOf('</item>')
  if(end>=0){
   const chunk=parseChile('<rss><channel>'+buffer.slice(0,end+7)+'</channel></rss>')
   total+=chunk.total;jobs.push(...chunk.jobs);buffer=buffer.slice(end+7)
  }
  if(buffer.includes('</channel>'))finished=true
  if(buffer.length>2e6)throw Error('Formato RSS inesperado')
  if(done)break
 }
 if(!finished||!total)throw Error('RSS incompleto')
 return {total,jobs}
}

async function collectPlanet(){
 const data=await get('https://boards-api.greenhouse.io/v1/boards/planetlabs/jobs',true)
 if(!Array.isArray(data.jobs))throw Error('Catálogo no disponible')
 const eligible=data.jobs.filter(j=>/\bchile\b/.test(norm(j.location?.name))||/^(global|worldwide)( remote)?$/.test(norm(j.location?.name)))
 const jobs=eligible.map(j=>classify({title:j.title,org:'Planet',url:j.absolute_url,place:j.location.name,due:'',sector:'Empresa privada',source:'Planet · Greenhouse'})).filter(Boolean)
 return {total:eligible.length,jobs}
}
