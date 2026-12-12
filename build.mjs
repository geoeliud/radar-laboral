import {build} from 'esbuild'
import {mkdir, writeFile} from 'node:fs/promises'
await mkdir('dist',{recursive:true})
await build({entryPoints:['app/main.tsx'],bundle:true,minify:true,jsx:'automatic',outfile:'dist/app.js',define:{'process.env.NODE_ENV':'"production"'}})
await writeFile('dist/index.html','<!doctype html><html lang="es-CL"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Radar Laboral</title><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script></html>')
