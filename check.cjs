const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1120,height:630}})
p.on('console',m=>console.log(m.text().slice(0,500)));p.on('pageerror',console.error)
await p.setContent(require('fs').readFileSync('qa.html','utf8'))
await p.evaluate(async()=>{await document.fonts.ready;window.requestAnimationFrame=()=>{};document.getElementById('start').click()})
const assert=require('node:assert/strict')
console.log(await p.evaluate(()=>voiceTest()))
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
}
for(const ending of ['humanEnd','deployEnd']){
 await p.getByText('Replay chamber').click()
 console.log(await p.evaluate(end=>window.runChamber(10,end),ending))
}
await p.locator('#card').getByText('Chamber select',{exact:true}).click()
await p.locator('#chapters button').first().click()
assert.equal((await p.evaluate(()=>window.runStage(0)))[0],'play')
console.log('Both campaigns, all four endings, replay and return to 01 passed.')
}finally{await b.close()}})()
