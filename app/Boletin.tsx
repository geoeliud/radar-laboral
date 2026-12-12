'use client'
import {useState} from 'react'
import {Mail} from 'lucide-react'
type Item={title:string,org:string,place:string,url:string,due:string,profile:string[],source:string,why:string,check:string,firstSeen?:string,reviewed?:boolean}
type Source={name:string,checked?:string,error?:boolean}
export type Coverage={date:string,rows:{name:string,status:string,note:string}[]}
export function Boletin({jobs,sources,coverage,date,track,recipients}:{recipients:string,jobs:Item[],sources:Source[],coverage:Coverage|null,date:string,track:{profile:string,status:string}[]}){
 const [opened,setOpened]=useState(false),[message,setMessage]=useState('')
 if(!opened)return <button className="secondary" onClick={()=>setOpened(true)}><Mail size={17}/>Enviar boletín</button>
 const ordered=[...jobs].sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||Number(!!b.reviewed)-Number(!!a.reviewed))
 const soon=ordered.filter(j=>j.due&&j.due>=date&&Date.parse(j.due)-Date.parse(date)<=7*864e5)
 const fresh=ordered.filter(j=>j.firstSeen===date)
 const brief=(j:Item)=>'• '+j.title+' · '+j.profile.join(' y ')+' · '+(j.due||'sin cierre informado')
 const detail=(j:Item)=>[brief(j),j.org+' · '+j.place,j.reviewed?j.why:'Coincidencia automática por verificar.',j.check,j.url].join('\n')
 const section=(heading:string,items:string[])=>heading+'\n'+(items.join('\n')||'Sin registros.')
 const body=['Hola, Eliud y Catalina:',jobs.length+' coincidencias en el Radar al '+date+'.',
 section('Nuevas detectadas hoy',fresh.map(brief)),section('Cierran en 7 días o menos',soon.map(brief)),
 ...['Eliud','Catalina','Ambos perfiles'].map(p=>section(p,ordered.filter(j=>p==='Ambos perfiles'?j.profile.length>1:j.profile.length===1&&j.profile[0]===p).map(j=>detail(j)+'\n'))),
 section('Seguimiento guardado en este navegador',['Eliud','Catalina'].map(p=>p+' · '+['Guardada','Preparando','Postulada','Entrevista','Descartada'].map(s=>s+' '+track.filter(t=>t.profile===p&&t.status===s).length).join(' · '))),
 section('Lectura de catálogos',sources.map(s=>s.name+' · '+(s.error?'lectura fallida':s.checked?'última lectura '+s.checked.slice(0,10):'pendiente'))),
 section('Revisión web'+(coverage?' · '+coverage.date:''),coverage?.rows.map(r=>r.name+' · '+r.status+' · '+r.note)||[]),window.location.origin].join('\n\n')
 const subject='Radar Laboral · Eliud y Catalina · '+date
 // Long compose URLs are truncated by several mail apps. Provide the full text in that case.
 const params=new URLSearchParams({view:'cm',fs:'1',to:recipients,su:subject,body})
 const fits=params.toString().length<6500
 if(!fits){
  const indices=ordered.map(j=>brief(j)+' · '+j.org)
  const summary=[jobs.length+' oportunidades para Eliud y Catalina al '+date+'.',section('Nuevas detectadas hoy',fresh.map(brief)),section('Cierran en 7 días o menos',soon.map(brief)),section('Índice del boletín',indices),'Ver todas las fichas y enlaces de postulación en el Radar privado: '+window.location.origin]
  params.set('body',summary.join('\n\n'))
  if(params.toString().length>=6500)params.set('body',[summary[0],soon.length+' con cierre dentro de siete días. '+fresh.length+' detectadas hoy.',summary[4]].join('\n\n'))
 }
 async function copy(){try{await navigator.clipboard.writeText(body);setMessage('Boletín copiado. Pégalo en el mensaje de Gmail.')}catch{setMessage('Selecciona y copia el texto de la vista previa.')}} 
 return <section className="mailpanel"><h3>Enviar boletín</h3><p>{recipients?'Para '+recipients.split(',').join(' y ')+'.':'Agrega a los destinatarios al abrir Gmail.'}</p><p>{fits?'Gmail abrirá el correo completo para que lo revises y pulses Enviar.':'Gmail abrirá una versión breve con acceso a todas las fichas. Si prefieres enviar todo el detalle en el mensaje, copia el boletín completo y reemplaza el texto en Gmail.'}</p><textarea aria-label="Vista previa del boletín completo" readOnly value={body} onFocus={e=>e.target.select()}/><div className="mailactions"><button onClick={copy}>Copiar boletín completo</button><a className="primary" href={'https://mail.google.com/mail/?'+params} target="_blank" rel="noreferrer">Abrir en Gmail</a><button onClick={()=>{setOpened(false);setMessage('')}}>Cerrar</button></div><small role="status">{message}</small></section>
}
