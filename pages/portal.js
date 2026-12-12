import {loginKey,openFeed} from './crypto.mjs'
const el=id=>document.getElementById(id)
const labels={proposito:'Empleos con Propósito',chiletrabajos:'Chiletrabajos',planet:'Planet',VeoliaEnvironnementSA:'Veolia',Statkraft1:'Statkraft',SGS:'SGS',AECOM2:'AECOM',TurnerTownsend:'Turner & Townsend',AFRY:'AFRY',AngloAmericanDeBeersGroup:'Anglo American'}
const states=['Sin seguimiento','Guardada','Postulé','Entrevista','Descartada']
let records=[],visible=[],privateKey
let tracking={}
try{tracking=JSON.parse(localStorage.getItem('radar-pages-tracking')||'{}')}catch{}
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date())
const folded=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
async function json(url){const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error();return response.json()}
function view(){
 const term=folded(el('query').value),state=el('filter').value
 visible=records.filter(j=>folded([j.title,j.org,j.place].join(' ')).includes(term)&&(state==='Todos'||tracking[j.url]===state))
 el('count').textContent=visible.length+' oportunidades'
 const box=el('jobs');box.replaceChildren()
 for(const j of visible){
  const card=document.createElement('article'),heading=document.createElement('h3'),link=document.createElement('a')
  link.href=j.url;link.target='_blank';link.rel='noreferrer';link.textContent=j.title
  heading.append(link);card.append(heading)
  const meta=document.createElement('p');meta.textContent=[j.org,j.place,j.due?'Cierra el '+j.due:'Sin cierre informado',j.source].filter(Boolean).join(' · ');card.append(meta)
  const select=document.createElement('select');select.setAttribute('aria-label','Seguimiento de '+j.title)
  for(const s of states)select.add(new Option(s,s))
  select.value=tracking[j.url]||states[0];select.onchange=()=>{tracking[j.url]=select.value;try{localStorage.setItem('radar-pages-tracking',JSON.stringify(tracking))}catch{}view()}
  card.append(select);box.append(card)
 }
 if(!el('newsletter').hidden)compose()
}
const catalogs=Object.entries(labels).filter(([id])=>!['proposito','chiletrabajos','planet'].includes(id))
const catalogLinks=[['Empleos con Propósito','https://empleosconproposito.cl/'],['Chiletrabajos','https://www.chiletrabajos.cl/'],['Empleos Públicos','https://www.empleospublicos.cl/'],['Bolsa Nacional de Empleo','https://www.bne.cl/'],['Planet','https://www.planet.com/company/careers/']]
for(const [id,name] of catalogs)catalogLinks.push([name,'https://careers.smartrecruiters.com/'+id])
async function load(){
 el('refresh').disabled=true;el('status').textContent='Consultando bolsas de empleo…'
 const groups=await Promise.all(catalogs.map(async ([id,name])=>{
  try{
   const rows=[];let expected
   for(let offset=0;offset<1000;offset+=100){
    const d=await json('https://api.smartrecruiters.com/v1/companies/'+id+'/postings?country=cl&limit=100&offset='+offset)
    if(!Array.isArray(d.content)||!Number.isFinite(d.totalFound))throw Error()
    expected=d.totalFound
    rows.push(...d.content.filter(x=>x.location?.country==='cl').map(x=>({title:x.name,org:name,place:x.location.city||'Chile',source:name,url:'https://jobs.smartrecruiters.com/'+id+'/'+x.id})))
    if(offset+d.content.length>=expected||!d.content.length)break
   }
   return {name,rows,ok:true}
  }catch{return {name,rows:[],ok:false}}
 }))
 try{
  const d=await json('https://boards-api.greenhouse.io/v1/boards/planetlabs/jobs')
  if(!Array.isArray(d.jobs))throw Error()
  groups.push({name:'Planet',ok:true,rows:d.jobs.filter(j=>/chile|^global$|^worldwide$/i.test(j.location?.name||'')&&j.absolute_url?.startsWith('https://')).map(j=>({title:j.title,org:'Planet',place:j.location.name,source:'Planet',url:j.absolute_url}))})
 }catch{groups.push({name:'Planet',ok:false,rows:[]})}
 const ok=groups.filter(g=>g.ok)
 if(ok.length){const replace=new Set(ok.map(g=>g.name));records=[...records.filter(r=>!replace.has(r.source)),...ok.flatMap(g=>g.rows)].sort((a,b)=>a.title.localeCompare(b.title,'es'))}
 el('sources').textContent=groups.map(g=>g.name+' · '+(g.ok?g.rows.length+' avisos':'consulta directa desde su portal')).join(' / ')
 el('status').textContent=ok.length+' de '+groups.length+' bolsas respondieron. Consulta los demás portales en Fuentes.'
 el('refresh').disabled=false;view()
}
el('unlock').onsubmit=async e=>{
 e.preventDefault();const btn=e.currentTarget.querySelector('button');btn.disabled=true;el('error').textContent=''
 try{
  const config=await json('./acceso.json')
  privateKey=await loginKey(el('pass').value,config.salt)
  if(await openFeed(privateKey,config.check)!=='Radar Laboral')throw Error()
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
el('query').oninput=view;el('filter').onchange=view;el('to').oninput=compose;el('lock').onclick=()=>location.reload()
for(const [name,url] of [...catalogLinks,['Ñuñoa','https://nunoa.inan.cl/'],['Providencia','https://www.providencia.cl/provi/site/edic/base/port/concursos_publicos.html'],['Santiago','https://www.munistgo.cl/portal-laboral/'],['Macul','https://www.munimacul.cl/portalnv/index.php/ofertas-laborales/'],['La Reina','https://lareina.cl/concursos-publicos/'],['Peñalolén','https://www.penalolen.cl/concurso-publicos/']]){
 const a=document.createElement('a');a.href=url;a.textContent=name;a.target='_blank';a.rel='noreferrer';el('municipios').append(a)
}
