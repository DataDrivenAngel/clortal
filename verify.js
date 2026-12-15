// Drive the simulation at a fixed timestep and capture selected WebGL frames.
function velocitySafe(){return [keys,vy,held,portals.map(e=>e.s?.pos)]}
window.runStage=(n)=>{
 function check(cond,msg){if(!cond)throw Error(msg)}
 function face(x,z,y=1.65){yaw=Math.atan2(player.x-x,player.z-z);pitch=Math.atan2(y-player.y,Math.hypot(x-player.x,z-player.z))}
 function tick(count=1,walk=false){dt=1/60;keys.KeyW=walk;for(let i=0;i<count&&mode==='play';i++)update();keys.KeyW=0}
 function walk(x,z){face(x,z);for(let i=0;i<240&&mode==='play'&&Math.hypot(x-player.x,z-player.z)>.1;i++)tick(1,true)}
 function enter(i){let s=sockets[i].pos;face(s.x,s.z);let old=passes;for(let i=0;i<220&&old===passes;i++)tick(1,true);check(passes>old,'crossing failed '+JSON.stringify([mode,passes,player,yaw,velocitySafe(),paired()]))}
 if(n===0){
 if(mode==="done")begin(1)
 walk(0,1.7);tick(90);check(falls===1,'respawn');reset()
 face(-6.9,4.6);shoot(0);face(-3.5,-10.9);shoot(1);check(linked(),'link')
 yaw=.3;pitch=-.116;tick(2)
 }
 if(n===1){enter(0);check(player.z<0,'wrong side');walk(-1.5,-6.1);face(-.4,-5,.7);tick()}
 if(n===2){interact();check(held,'pickup');walk(-3.5,-7.8);face(-3.5,-10.9);tick()}
 if(n===3){enter(2);walk(1.25,5);face(3,5,.3);tick();interact();tick(80);check(open,'pad')}
 if(n===5){interact();tick(2);check(rescue&&held&&open,"rescue")}
 if(n===4||n===5){enter(0);walk(3.5,-10.2);check(mode==='done','completion')}
 function link(i,color){let pos=sockets[i].pos;face(pos.x,pos.z);shoot(color);check(portals[color].s===sockets[i],'target '+i)}
 if(n===6){
 check(level===2,'level switch')
 tick(2);check(!open&&!powered&&rays.every(r=>r.beam.visible===false)&&boards.every(b=>!b.charge),'level reset')
 }
 if(n===7){
 walk(3,5.6);tick(90);check(falls===1,'gap')
 walk(2.6,8.5);interact();check(held,'pickup')
 link(0,0);link(1,1);enter(0);check(zone(player.z)===0,'middle')
 walk(1.72,0);face(0,0,.5);tick();interact();tick(58)
 check(powered&&!open&&boards[0].charge>0,'partial')
 face(-6.9,-3.5,1.2);tick()
 }
 if(n===8){
 link(2,0);tick(30);check(boards[0].charge===0,'interrupted')
 link(0,0);tick(165);check(!open&&boards[0].charge===1,'one')
 link(2,0);tick(240);check(open&&door.position.y>3,'both')
 face(-6.9,-8);tick()
 }
 if(n===9){
 enter(1);check(zone(player.z)===-1,'exit landing')
 walk(3.5,-10.3);check(mode==='done','2 completion')
 }
 $('flash').style.display='none';if(n!==5)draw();return [mode,player.toArray(),passes,renderer.info.render.calls]
}
window.mouseTest=(frames=0)=>{
 dt=1/60
 for(let i=0;i<frames;i++)update()
 return {yaw,pitch}
}
window.voiceTest=async()=>{
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const check=(v,msg)=>{if(!v)throw new Error(msg)}
 const all=await Promise.all(Object.values(clips))
 check(all.length===Object.keys(lines).length&&all.every(b=>b?.duration>2),'audio decode')
 update()
 await wait(30)
 check(speaking?.source?.buffer&&speaking.id==='welcome','intro playback')
 const meter=ac.createAnalyser()
 speaking.source.connect(meter)
 const samples=new Float32Array(meter.fftSize)
 let peak=0
 for(let i=0;i<15;i++){
 await wait(60)
 meter.getFloatTimeDomainData(samples)
 peak=Math.max(peak,...samples)
 }
 check(peak>.02,'silent audio')
 const first=speaking
 pause()
 await wait(100)
 check(ac.state==='suspended','pause')
 toggle()
 check(mix.gain.value===0,'mute')
 toggle()
 play()
 await wait(100)
 check(ac.state==='running'&&speaking===first&&mix.gain.value===1,'resume')
 // Chromium's audio clock can lag wall time while compiling WebGL shaders.
 const deadline=performance.now()+15000
 while(ac.currentTime<first.end&&performance.now()<deadline)await wait(40)
 check(ac.currentTime>=first.end,'intro audio clock stalled')
 update()
 check(speaking?.id==='instructions','caption queue')
 play(true)
 check(!speaking,'restart')
 return all.length+' clips decoded. Intro, pause, mute, resume, caption transition and restart passed. Voice peak '+peak
}
window.endingTest=()=>speaking?.source?.buffer?speaking.id:null

// Complete the new tests exclusively through movement, aim, portal shots
// and Use. No direct writes to the player position, cubes, or puzzle state.
window.runChamber=(n,ending='deployEnd')=>{
 function check(ok,message){
  if(!ok)throw Error('Chamber '+n+': '+message+' '+JSON.stringify({mode,player,passes,falls,held:held?.kind,task:task(true)}))
 }
 check(level===n&&mode==='play','next chamber')
 function face(x,z,y=1.65){
  yaw=Math.atan2(player.x-x,player.z-z)
  pitch=Math.atan2(y-player.y,Math.hypot(x-player.x,z-player.z))
 }
 function tick(count=1,moving=false){
  dt=1/60;keys.KeyW=moving
  for(let i=0;i<count&&mode==='play';i++)update()
  keys.KeyW=0
 }
 function walk(x,z){
  face(x,z)
  for(let i=0;i<360&&mode==='play'&&!near(player,{x,z},.09);i++)tick(1,true)
  check(mode==='done'||near(player,{x,z},.1),'walk to '+x+','+z)
 }
 function pick(kind='star'){
  const {x,z}=lab.cubes.find(c=>c.kind===kind).model.position
  walk(x,z);interact();tick();check(held?.kind===kind,'pick '+kind)
 }
 function drop(i){
  const p=lab.pads[i]
  walk(p.x,p.z);interact();tick(45)
  check(p.active&&!held&&seated(p),'drop on '+p.name)
 }
 const panel=id=>sockets.find(s=>s.side===id).pos
 function link(from,to){
  for(const [i,id] of [from,to].entries()){
   const p=panel(id);face(p.x,p.z);shoot(i)
  }
  tick(2);check(connects(from,to),'link '+from+to)
 }
 function cross(from,to){
  link(from,to)
  const p=panel(from),old=passes
  face(p.x,p.z)
  for(let i=0;i<300&&passes===old;i++)tick(1,true)
  check(passes===old+1&&islandAt(player)===to,'cross '+from+to)
 }
 function gaze(){face(0,-10.47,5.85);tick(155)}
 tick(2);hint()
 check(!open&&!held&&!passes&&!falls&&!paired()&&$('notice').textContent,'reset and hint')
 if(n===3){
  cross('A','C');pick()
  // Carry the star into the gap and verify a recoverable reset.
  face(-3.4,0);tick(86,true);tick(90)
  check(falls===1&&!held&&islandAt(lab.cubes[0].model.position)==='C','lost cube')
  cross('A','C');pick();drop(1);check(!open,'test before training')
  pick();cross('C','B');drop(0);check(!open&&lab.stage===1,'trained')
  pick();cross('B','C');drop(1)
 }
 if(n===4){
  pick();walk(-4.1,-.8);interact();tick()
  check(held&&!open,'wrong expert')
  cross('A','B');drop(1);pick('moon');cross('B','A');drop(0)
  check(lab.bridges[0].active,'bridge')
  cross('A','B');walk(3.7,-2);walk(3.7,-7)
 }
 if(n===5){
  cross('A','C');pick();cross('C','A');drop(0)
  check(!open,'one scale')
  cross('A','C');walk(2.1,-7);walk(2.1,0);check(open,'second weight')
  walk(2.1,-7)
 }
 if(n===6){
  cross('D','A');cross('A','C');cross('C','D')
  check(!open&&lab.memory==='ACD','reject incorrect order')
  cross('D','C');cross('C','A');cross('A','B')
  check(lab.memory==='CAB','three-token context')
 }
 if(n===7){
  pick();cross('A','B');drop(0)
  face(0,-10.47,5.85);tick(75);check(lab.charge>0,'looking')
  face(0,9);tick(10);check(lab.charge===0,'interrupted gaze')
  gaze();check(lab.stage===1&&!open,'evaluation')
  pick();cross('B','C');drop(1);gaze();check(!open,'observed')
  face(0,9);tick(155)
 }
 if(n===8){
  link('A','C');walk(-4.1,5.4);pick()
  link('A','B');check(task(true).includes('extend'),'stranded hint')
  link('A','C');walk(-4.1,5.45)
  cross('A','B');drop(1);link('B','C')
  check(!lab.bridges[0].active&&lab.bridges[1].active,'reroute')
  walk(4.1,5.4);pick('moon');walk(4.1,5.4)
  cross('B','A');drop(0);cross('A','C')
 }
 if(n===9){
  pick();cross('A','B');check(!lab.bridges[0].active,'requires power')
  drop(0);walk(4.1,-1.5);tick(160);check(!open,'must disconnect')
  link('A','D');tick(160);check(open,'shutdown')
  link('A','B');walk(4.1,5);cross('B','D')
 }
 if(n===10){
  pick('moon');cross('A','C');walk(-3.6,-7);drop(1)
  walk(-3.6,-7);pick();cross('C','A');drop(0)
  gaze();check(!open,'missing witness link')
  check(lab.events.has(previousRescue?'witness':'appeals'),'decision remembered')
  link('C','D');gaze();check(open,'review passed')
  if(ending==='humanEnd'){
   cross('A','C');walk(-3.6,-7);pick('moon');walk(-3.6,-7);cross('C','D')
  }else{
   if(ending!=='deployEnd')pick()
   cross('A','D')
  }
 }
 tick(70)
 check(open&&door.position.y>3&&falls===(n===3?1:0),'exit unlocked')
 walk(3.5,-10.3);check(mode==='done','complete')
 const id=n===10?ending:lab.plan.end
 check(speaking.id===id,'expected '+id+', got '+speaking.id)
 return [level,id,passes,Math.round(elapsed)+'s walking and waiting']
}
