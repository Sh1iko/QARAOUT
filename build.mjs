import {build} from 'esbuild'
import {readFile, writeFile, mkdir, cp} from 'node:fs/promises'
await mkdir('dist',{recursive:true})
await cp('public','dist',{recursive:true,force:true})
await cp('CREDITS.md','dist/CREDITS.md')
await cp('style.css','dist/style.css')
const html=await readFile('index.html','utf8')
await writeFile('dist/index.html',html.replace('type="module" src="./src/main.ts"', 'defer src="./game.js"'))
await build({entryPoints:['src/main.ts'],outfile:'dist/game.js',bundle:true,format:'iife',target:'es2020'})
