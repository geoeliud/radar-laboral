export const unknown = 'Sin informar'
export const fold = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const regions = [
  ['Arica y Parinacota','AP','Arica'], ['Tarapacá','TA','Iquique|Alto Hospicio'],
  ['Antofagasta','AN','Calama|Mejillones'], ['Atacama','AT','Copiapó|Vallenar'],
  ['Coquimbo','CO','La Serena|Ovalle'], ['Valparaíso','VS','Viña del Mar|Quilpué|Los Andes|San Antonio'],
  ['Metropolitana','RM','Santiago|Ñuñoa|Providencia|Macul|La Reina|Peñalolén|Las Condes|Quilicura|Pudahuel|Maipú|Puente Alto|Vitacura|Huechuraba'],
  ["O'Higgins",'LI','Rancagua|Machalí|San Fernando'], ['Maule','ML','Talca|Curicó|Linares'],
  ['Ñuble','NB','Chillán'], ['Biobío','BI','Concepción|Talcahuano|Los Ángeles'],
  ['La Araucanía','AR','Temuco'], ['Los Ríos','LR','Valdivia'], ['Los Lagos','LL','Puerto Montt|Osorno|Castro'],
  ['Aysén','AI','Coyhaique|Coihaique'], ['Magallanes','MA','Punta Arenas|Puerto Natales']
]
const regionKey = value => fold(value).replace(/[’'\s-]/g,'')
export function regionOf(raw, place) {
  const name = regionKey(raw)
  for (const [region,code] of regions) {
    if (name === code.toLowerCase() || name === 'cl'+code.toLowerCase() || name.includes(regionKey(region).replace(/^laaraucania$/, 'araucania'))) return region
  }
  const city = regionKey(String(place || '').split(',')[0])
  return regions.find(([name,,cities]) => [name,...cities.split('|')].some(v=>regionKey(v)===city))?.[0] || unknown
}
export const topics = [
  ['SIG y cartografía',/\b(?:qgis|arcgis|gis|geomatic\w*|geoespacial\w*|geospatial|cartograf\w*|teledeteccion|remote sensing|sistemas? de informacion geografica|geograf[oa]s?)\b|\bsig\b(?!.*(?:sistemas? integrados?|calidad|iso 9001|seguridad industrial))/],
  ['Catastro y planificación territorial',/\b(?:catastro|catastral|catastros|secpla\w*|ordenamiento territorial|planificacion (?:urbana|territorial)|analisis territorial|gestion territorial|urbanismo)\b/],
  ['Gobernanza de datos y coordinación',/\b(?:gobernanza de datos|gobierno de datos|data governance|interoperabilidad|coordinacion interinstitucional|articulacion intersectorial)\b/],
  ['Emergencias y riesgos naturales',/\b(?:riesgos? de desastres?|gestion de emergencias|amenazas naturales|alerta temprana|disaster risk|early warning)\b/],
  ['Docencia en geografía o SIG',/^(?=.*\b(?:docen\w*|profesor\w*|instructor\w*|relator\w*|academi[co]\w*|lecturer)\b)(?=.*\b(?:geograf\w*|sig|qgis|arcgis|gis|cartograf\w*|geomatica)\b).+$/],
  ['Evaluación y gestión ambiental',/\b(?:seia|eia|evaluacion ambiental|impacto ambiental|gestio?n (?:medio)?ambiental|permisos? ambientales?|consultor\w* ambiental|medio ?ambiente|ambiental(?:es)?|environmental)\b/],
  ['Líneas de base',/\b(?:lineas? (?:de )?base (?:ambiental\w*|territorial\w*|de paisaje|de turismo)|baseline (?:environmental|studies)|environmental baseline)\b/],
  ['Paisaje y turismo',/\b(?:paisaje(?:s)?|paisajistic\w*|impacto visual|calidad visual|turis(?:mo|tic\w*)|tourism)\b/],
  ['Propuestas y licitaciones ambientales',/^(?=.*\b(?:propuestas?|licitaciones?|tenders?|proposals?)\b)(?=.*\b(?:ambiental\w*|environmental|seia|territorial\w*|paisaje)\b).+$/]
]
export function modality(raw, location={}) {
  const s=fold(raw)
  if(location.hybrid === true || /hibrid|hybrid|mixta.*presencial/.test(s)) return 'Híbrida'
  if(location.remote === true || /remot[oa]|teletrabajo|a distancia|remote/.test(s)) return 'Remota'
  if(/presencial|on[- ]site|en terreno/.test(s)) return 'Presencial'
  return unknown
}
export function classify(job, profiles) {
  const title=fold(job.title)
  const matches=topics.filter(([,rule])=>rule.test(title)).map(([theme])=>theme)
  const themes=[...new Set([...matches,job.category].filter(Boolean))]
  const fits=profiles.map(profile => ({
    name:profile.name,
    evidence:matches.filter(theme => profile.themes.includes(theme))
  })).filter(p=>p.evidence.length)
  return {...job,themes:themes.length?themes:['Sin clasificar'],fits}
}
export function matchesFilters(job, values, tracking) {
  return (!values.query || fold([job.title,job.org,job.place,job.region,...job.themes].join(' ')).includes(fold(values.query).trim()))
    && (!values.region || job.region===values.region)
    && (!values.city || job.city===values.city)
    && (!values.sector || job.sector===values.sector || (values.sector==='Público' && job.sector==='Municipal'))
    && (!values.theme || job.themes.includes(values.theme))
    && (!values.mode || job.mode===values.mode)
    && (!values.source || job.source===values.source)
    && (!values.tracking || (tracking[job.url]||'Sin seguimiento')===values.tracking)
    && (!values.profile || (values.profile==='ambos' ? job.fits.length===2 : job.fits.some(p=>p.name===values.profile)))
}
