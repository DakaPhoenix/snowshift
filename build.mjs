// Compile a single-file exhibition copy. No package install or network required.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {panorama} from './panorama.mjs'
const at=path=>new URL(path,import.meta.url)
const read=path=>readFileSync(at(path),'utf8').replaceAll('\r\n','\n')
const scripts=['engine','portraits','folio','ui'].map(name=>read(name+'.mjs')).join('\n')
if(/<\/script/i.test(scripts)) throw Error('Unexpected script closing tag')
const demo=read('demo.template.html')
  .replace('/* STYLE */',()=>read('studio.css'))
  .replace('<!--SCENE-->',panorama)
  .replace('// COMPONENTS',()=>scripts)
mkdirSync(at('docs/'),{recursive:true})
writeFileSync(at('Snowshift.html'),demo)
writeFileSync(at('docs/index.html'),demo)
writeFileSync(at('docs/.nojekyll'),'')
console.log('Built the offline edition and Pages demo.')
