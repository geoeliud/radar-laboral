import {copyFile,mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const out=process.argv[2]||'dist-pages'
await mkdir(out,{recursive:true})
for(const name of ['index.html','portal.js','portal.css','crypto.mjs','acceso.json','filtros.mjs','perfiles.json']){
 await copyFile(new URL('./'+name,import.meta.url),join(out,name))
}
await writeFile(join(out,'.nojekyll'),'')
