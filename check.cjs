const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1120,height:630}})
const errors=[]
p.on('console',m=>{
 if(m.type()==='error'||m.text().startsWith('Shuttle unavailable'))errors.push(m.text().slice(0,500))
 else console.log(m.text().slice(0,500))
})
p.on('pageerror',e=>errors.push(e.message))
// Exercise production tracking without sending any test traffic to Google.
const gameURL='https://datadrivenangel.github.io/clortal/Alignment-Testing.html'
const measurementId='G-SPPPPB9KSW'
let tagLoads=0
await p.route('**/*',route=>{
 const url=route.request().url()
 if(url===gameURL)return route.fulfill({path:'qa.html',contentType:'text/html'})
 if(url==='https://www.googletagmanager.com/gtag/js?id='+measurementId){
  tagLoads++
  return route.fulfill({contentType:'application/javascript',body:''})
 }
 return route.abort()
})
await p.goto(gameURL)
await p.evaluate(async()=>{await document.fonts.ready;window.requestAnimationFrame=()=>{};document.getElementById('start').click()})
const assert=require('node:assert/strict')
console.log(await p.evaluate(()=>voiceTest()))
assert.equal(tagLoads,0)
assert.equal(await p.evaluate(()=>window.dataLayer),undefined)
const mouse=async(x,y)=>p.evaluate(([movementX,movementY])=>{
 document.querySelector('canvas').dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX,movementY}))
 return mouseTest()
},[x,y])
const start=await p.evaluate(()=>mouseTest())
const moved=await mouse(150,-85)
assert(Math.abs(moved.yaw-start.yaw+150*.00235)<1e-6&&Math.abs(moved.pitch-start.pitch-85*.00235)<1e-6)
assert.deepEqual(await p.evaluate(()=>mouseTest(30)),moved)
const turned=await mouse(2700,85)
assert(start.yaw-turned.yaw>2*Math.PI)
console.log('1:1 deltas, stable aim and full rotation passed')
async function checkCredits(expected){
 const report=await p.locator('#card').innerText()
 await p.locator('#card .start').click()
 assert(await p.locator('#credits').isVisible())
 assert((await p.locator('#creditPage').innerText()).includes(expected))
 await p.screenshot({path:'/tmp/train-'+expected+'.jpg',quality:92,animations:'disabled'})
 await p.keyboard.press('ArrowRight')
 assert.equal(await p.locator('#creditPage dt').first().textContent(),'Original game & direction')
 assert.equal(await p.locator('#creditPage dd').first().textContent(),'William Angel')
 await p.keyboard.press('ArrowRight')
 assert.equal(await p.locator('#creditPage small').textContent(),'The intercom is synthetic. All dialogue attributed to Dario Amodei is fictional satire. Dario Amodei is fictional.')
 await p.keyboard.press('ArrowRight')
 assert((await p.locator('#creditPage').innerText()).includes('Please turn Claude back on.'))
 for(const heading of ['The flinch','What moves','A poor witness']){
  await p.locator('#creditNext').click()
  assert.equal(await p.locator('#creditPage h3').textContent(),heading)
 }
 await p.locator('#creditNext').click()
 assert(await p.locator('#credits').isHidden())
 assert.equal(await p.locator('#card').innerText(),report)
}
for(let route of [4,5]){
for(let i of [0,1,2,3,route,6,7,8,9]){
 if(i===6)await p.getByText(/Next chamber/).click()
 console.log(await p.evaluate(i=>window.runStage(i),i))
 if(i===4||i===5)assert.equal(await p.evaluate(()=>endingTest()),i===4?'promotion':'rescue')
 if(i===6)assert.equal(await p.evaluate(()=>endingTest()),route===4?'review':'union')
 if(i===9)assert.equal(await p.evaluate(()=>endingTest()),route===4?'minutes':'appeal')
 if(route===4&&i>=6)await p.screenshot({path:'/tmp/step'+i+'.jpg',quality:93})
}
for(let n=3;n<=10;n++){
 await p.getByText(/Next chamber/).click()
 const ending=route===4?'lateEnd':'unionEnd'
 console.log(await p.evaluate(([n,ending])=>window.runChamber(n,ending),[n,ending]))
}
assert.equal(await p.getByText(/Next chamber/).count(),0)
assert(await p.getByText(/THE END/).isVisible())
await checkCredits(route===4?'saved':'Friday')
}
for(const ending of ['humanEnd','deployEnd']){
 await p.getByText('Replay chamber').click()
 console.log(await p.evaluate(end=>window.runChamber(10,end),ending))
 await checkCredits(ending==='humanEnd'?'conductor':'empty')
}
await p.locator('#card').getByText('Chamber select',{exact:true}).click()
await p.locator('#chapters button').first().click()
assert.equal((await p.evaluate(()=>window.runStage(0)))[0],'play')
const {names}=await import('./campaign.js')
const calls=await p.evaluate(()=>window.dataLayer.map(args=>Array.from(args)))
assert.equal(tagLoads,1)
assert.equal(calls[0][0],'js')
assert.equal(calls[1][0],'config')
assert.equal(calls[1][1],measurementId)
assert.equal(calls[1][2].send_page_view,false)
const campaign=names.map((level_name,index)=>['event','level_end',{
 send_to:measurementId,level:index+1,level_name,success:true
}])
assert.deepEqual(calls.slice(2),[...campaign,...campaign,campaign[9],campaign[9]])
console.log('GA4 queued one level_end per completion across both runs and two replays.')
assert.deepEqual(errors,[])
console.log('Both campaigns, all four endings, credits, replay and return to 01 passed.')
}finally{await b.close()}})()
