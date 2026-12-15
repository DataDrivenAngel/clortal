import * as T from 'three'

// A separate set for the ride home. The player and the carried cube stay
// untouched in Chamber 10 while the train is on screen.
export function buildShuttle({core,starMat,moonMat,amber,teal,texture,box,quad,rod,shadow,glow,put,lit,solid,batch}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.05,30)
 const car=new T.Group()
 scene.add(car)
 scene.background=new T.Color(0x07131a)
 const ink=solid(0x0a151b),rim=solid(0x475961),enamel=solid(0x97a8a2)
 const chrome=new T.MeshPhongMaterial({color:0x90a1a4,specular:0xffffff,shininess:25})
 const strip=lit(0xffdea2),gasket=solid(0x15252d)
 const canvas=(w,h,paint)=>new T.MeshBasicMaterial({map:texture(w,h,paint),transparent:true,depthWrite:false})
 const sky=canvas(2048,768,(c,w,h)=>{
  const colors=c.createLinearGradient(0,0,0,h)
  for(const [at,col] of [[0,'#092332'],[.18,'#315670'],[.36,'#95768a'],[.53,'#f39470'],[.64,'#ffca7e'],[.67,'#ee9063'],[.68,'#755770'],[1,'#0e2b40']])colors.addColorStop(at,col)
  c.fillStyle=colors;c.fillRect(0,0,w,h)
  const sx=w*.555,sy=h*.527
  const sun=c.createRadialGradient(sx,sy,25,sx,sy,310)
  sun.addColorStop(0,'#fff1af');sun.addColorStop(.22,'#ffaa5770');sun.addColorStop(1,'#ff703000')
  c.fillStyle=sun;c.fillRect(0,0,w,h)
  c.fillStyle='#fff5ca';c.beginPath();c.arc(sx,sy,52,0,Math.PI*2);c.fill()
  for(let i=0;i<750;i++){
   c.fillStyle=i%2?'#ffe2a41f':'#c15a5022'
   c.fillRect(Math.random()*w,190+Math.random()*285,Math.random()*180,Math.random()*3)
   c.fillStyle='#ffe2b6ab'
   c.fillRect(Math.random()*w,Math.random()*245,1.5,1.5)
   const y=512+Math.random()*248
   c.fillStyle='#ffa66c63'
   c.fillRect(sx+(Math.random()-.5)*(y-310)-24,y,Math.random()*49,1.6)
  }
  // A single thin contrail.
  c.strokeStyle='#fff2cf88';c.lineWidth=1.8;c.beginPath()
  c.moveTo(770,320);c.lineTo(964,267);c.stroke()
 })
 sky.transparent=false;sky.depthWrite=true
 quad(sky,0,2.5,-2.2,12,3.75,scene)
 const layers=[]
 function landscape(z,speed,paint){
  const material=canvas(2048,512,paint)
  material.map.wrapS=T.RepeatWrapping
  material.map.repeat.x=2
  layers.push({map:material.map,speed})
  quad(material,0,2.12,z,24,3,scene).renderOrder=layers.length
 }
 for(let j=0;j<3;j++)landscape(-2+j*.17,.003+j*.005,(c,w,h)=>{
  const height=x=>204+j*38+Math.sin(x*2*Math.PI*5/w+j)*19+Math.cos(x*2*Math.PI*13/w)*7+Math.sin(x*2*Math.PI*31/w)*4
  const color=['#ac6370','#674e64','#28384e'][j]
  c.fillStyle=color
  for(let x=0;x<w;x++){
   const y=height(x)-Math.random()*(j===2?12:2)
   c.fillRect(x,y,1,j===2?h:329-y)
  }
  if(j===1)for(let i=0;i<36;i++){
   const x=i*63,y=height(x)
   c.fillRect(x,y-18,3,22)
   c.fillStyle='#ffb962';c.fillRect(x,y-20,3,3);c.fillStyle=color
  }
 })
 landscape(-1.44,.057,(c,w,h)=>{
  c.fillStyle='#142839'
  for(let i=0;i<145;i++){
   const x=Math.random()*w,y=268+Math.random()*90
   c.beginPath();c.moveTo(x,y);c.lineTo(x-25,h);c.lineTo(x+25,h);c.fill()
  }
  for(const x of [132,1230]){
   c.fillRect(x,75,9,400);c.fillRect(x-28,94,64,6)
   c.fillRect(x-21,86,5,9);c.fillRect(x+20,86,5,9)
  }
  c.lineWidth=1.4;c.strokeStyle='#172537'
  for(let dy of [0,9]){
   c.beginPath();c.moveTo(-838,88+dy)
   for(const [x,y] of [[132,161],[1230,174],[2180,161]])
    c.quadraticCurveTo(x-(x===1230?549:475),y+dy,x,88+dy)
   c.stroke()
  }
 })
 // Window surround, rubber seals and the warm reflected ceiling strip.
 box(gasket,0,.43,-1.14,14,1.88,.2,car)
 box(gasket,0,4.17,-1.14,14,1.5,.2,car)
 for(const x of [-3.75,1.78]){
  box(enamel,x,2.43,-1.1,.34,2.26,.24,car,.045)
  for(const d of [-1,1])box(ink,x+.21*d,2.43,-1.1,.09,2.26,.19,car,.035)
 }
 for(const y of [1.37,3.45]){
  box(ink,0,y,-1.09,14,.14,.19,car,.04)
  box(chrome,0,y-.056,-.94,14,.045,.24,car)
 }
 box(enamel,0,3.72,-.96,14,.4,.3,car)
 box(strip,0,3.57,-.81,12,.024,.075,car)
 const reflection=canvas(1024,512,(c,w,h)=>{
  c.fillStyle='#ffeed025';c.fillRect(0,42,w,6);c.fillRect(0,60,w,2)
  c.fillStyle='#aad9ff0d'
  for(let i=0;i<95;i++)c.fillRect(Math.random()*w,0,Math.random()*9,h)
  for(let i=0;i<1000;i++){
   c.fillStyle='rgba(255,242,217,'+Math.random()*.32+')'
   c.fillRect(Math.random()*w,Math.random()*h,1+Math.random(),1+Math.random())
  }
 })
 quad(reflection,-1,2.4,-1.17,5.2,2.1,scene).renderOrder=6
 const decal=canvas(512,128,(c,w,h)=>{
  c.fillStyle='#102230d9';c.fillRect(0,0,w,h)
  c.fillStyle='#ffd093';c.font='54px Mono';c.fillText('AX  /  05:42',54,82)
 })
 quad(decal,1.04,3.14,-1.15,.86,.215,scene).renderOrder=7
 // Rows of stitched bench seats.
 const cloth=new T.MeshPhongMaterial({map:texture(512,256,(c,w,h)=>{
  c.fillStyle='#225164';c.fillRect(0,0,w,h)
  for(let i=0;i<20000;i++){
   c.fillStyle=i%2?'#101c3680':'#6bcbc02b'
   c.fillRect(Math.random()*w,Math.random()*h,2,3)
  }
  for(let i=0;i<w;i+=24){
   c.fillStyle='#193b54';c.fillRect(i,0,1,h)
   c.fillStyle='#518289';c.fillRect(i+1,0,1,h)
  }
 }),shininess:8})
 for(let i=-3;i<=2;i++){
  const x=i*1.53
  box(ink,x,.37,.02,1.53,.69,1.4,car,.06)
  box(cloth,x,.69,.01,1.51,.26,1.5,car,.105)
  box(cloth,x,1.08,-.76,1.51,.82,.24,car,.11).rotation.x=-.1
  box(rim,x,.574,.746,1.49,.04,.06,car)
  box(ink,x,1.466,-.775,1.34,.03,.07,car)
  box(chrome,x,.44,.735,.45,.035,.04,car)
 }
 for(const x of [-2.42,1.43]){
  rod(chrome,x,1.9,.41,.042,4.6,car)
  for(const y of [.39,1.02,3.48])rod(ink,x,y,.41,.062,.095,car)
  rod(chrome,x,1.02,-.17,.034,1.2,car,'z')
 }
 box(ink,0,-.04,1,14,.08,5,car)
 batch(car)
 scene.add(new T.HemisphereLight(0xe8f7ff,0x525467,1.2))
 put(new T.DirectionalLight(0xffc57c,2.2),2,3,-3,scene)
 put(new T.DirectionalLight(0x94dbff,1.16),-4,1,3,scene)
 glow(0xffae56,.68,2.39,-.97,4,3,scene,.36).renderOrder=8
 const seatShadow=shadow(0,.824,.02,2.3,1.6,scene)
 const passenger=core.clone()
 passenger.position.set(0,1.31,0);passenger.scale.setScalar(1);passenger.rotation.y=-.37
 scene.add(passenger)
 const lamp=passenger.children.find(o=>o.isPointLight)
 const halo=passenger.children.find(o=>o.isSprite)
 halo.material=halo.material.clone()
 function board(ending){
  const moon=ending==='humanEnd'
  passenger.visible=seatShadow.visible=ending!=='deployEnd'
  passenger.traverse(o=>{
   if(o.material===starMat||o.material===moonMat)o.material=moon?moonMat:starMat
   if(o.material===amber||o.material===teal)o.material=moon?teal:amber
  })
  lamp.color.setHex(moon?0x49ccff:0xff792d);halo.material.color.copy(lamp.color)
 }
 function render(renderer,t){
  const w=innerWidth,h=innerHeight,portrait=w<=h
  const vh=portrait?Math.floor(h*.43):h
  const drift=Math.sin(t*.18)
  for(const layer of layers)layer.map.offset.x=t*layer.speed
  camera.position.set(.38+drift*.18,1.89+Math.sin(t*2.1)*.01,4.57+Math.cos(t*.15)*.21)
  camera.lookAt(0,portrait?1.52:1.74,0)
  camera.rotation.z+=Math.sin(t*1.9)*.002
  camera.setViewOffset(w,vh,portrait?0:-w*.241,0,w,vh)
  renderer.setViewport(0,h-vh,w,vh)
  renderer.render(scene,camera)
  renderer.setViewport(0,0,w,h)
 }
 return {board,render}
}
