import fs from 'node:fs'
import {build} from 'esbuild'
const read=p=>fs.readFileSync(p,'utf8'), data=p=>fs.readFileSync(p).toString('base64')
const voiceData=Object.fromEntries(Object.keys(JSON.parse(read('dialogue/lines.json'))).map(id=>[id,data('dialogue/'+id+'.mp3')]))
let code=(await build({stdin:{contents:read('game.js')+(process.env.QA?read('verify.js'):''),resolveDir:process.cwd()},write:false,bundle:true,minify:true,define:{VOICE_DATA:JSON.stringify(voiceData),WASM:JSON.stringify(data('physics.wasm'))}})).outputFiles[0].text
const font=(name,w)=>data('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+w+'-normal.woff2')
const thirdParty=['three','@fontsource/barlow-condensed','@fontsource/ibm-plex-mono'].map(n=>read('node_modules/'+n+'/LICENSE'))
const licenses=[read('LICENSE'),'Third-party licenses\n',...thirdParty].join('\n')
const preview=read('index.html').match(/<!-- Shared link preview -->.*?<!-- End shared link preview -->/s)
if(!preview)throw new Error('Missing shared link preview in index.html')
const html=read('index.in')
  .replace('COVER',data('cover.jpg'))
  .replace('BARLOW',font('barlow-condensed',800))
  .replace('PLEX',font('ibm-plex-mono',500))
  .replace('<!-- LINK_PREVIEW -->',()=>preview[0])
  .replace('SCRIPT_HERE',()=>code.replaceAll('</script','<\\/script'))
  .replace('LICENSES',()=>licenses)
fs.writeFileSync(process.env.QA?'qa.html':'Alignment-Testing.html',html)
