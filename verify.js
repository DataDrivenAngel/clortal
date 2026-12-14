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
 check(all.length===18&&all.every(b=>b?.duration>2),'audio decode')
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
 await wait(1000*Math.max(first.end-ac.currentTime+.12,0))
 update()
 check(speaking?.id==='instructions','caption queue')
 play(true)
 check(!speaking,'restart')
 return '18 clips decoded. Intro, pause, mute, resume, caption transition and restart passed. Voice peak '+peak
}
window.endingTest=()=>speaking?.source?.buffer?speaking.id:null
