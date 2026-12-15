document.querySelector("#star").innerHTML=Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30})" d="M-5 2 -6 -47 6 -47 5 2Z"/>`).join("")
import {recordCompletion} from './analytics.js'
import {chambers, names, number, inside} from './campaign.js'
import {createCredits} from './credits.js'
import {buildShuttle} from './shuttle.js'
import {buildLab} from './lab.js'
import lines from './dialogue/lines.json'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id), PI=Math.PI,V=(...a)=>new T.Vector3(...a), clamp=T.MathUtils.clamp,
phys=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(WASM),c=>c.charCodeAt(0)))).exports
const scene=new T.Scene(), camera=new T.PerspectiveCamera(72,1,.035,80),rooms=[new T.Group(),new T.Group(),new T.Group()],Y=V(0,1,0)
let world=rooms[0],level=1,previousRescue=false
// Accumulate only completed rooms plus the current attempt. Reading end
// cards and pausing don't count toward the time on the final report.
let run,startedAt,activeMs
const banks=[[],[]]
let sockets=banks[0]
scene.add(...rooms)
scene.background=new T.Color(0x13272d)
scene.fog=new T.FogExp2(0x33535d,.026)
let renderer,time=0,mode='home',dt=0,prev=0,audio=true,ac,mix
const solid=c=>new T.MeshLambertMaterial({color:c}),lit=c=>new T.MeshBasicMaterial({color:c}),ink=solid(0x192326),metal=solid(0x536165),silver=solid(0xb3c3c1),ochre=solid(0xc67026),white=lit(0xe8ffff),amber=lit(0xff8a39),teal=lit(0x52ebff)
function put(o,x,y,z,parent=world){o.position.set(x,y,z);parent.add(o);return o}
function mesh(geo,m,...a){return put(new T.Mesh(geo,m),...a)}
function box(m,x,y,z,w,h,d,parent,r=0){return mesh(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
function rod(m,x,y,z,r,h,parent,axis='y',n=20){let o=mesh(new T.CylinderGeometry(r,r,h,n),m,x,y,z,parent);if(axis!='y')o.rotation[axis==='x'?'z':'x']=PI/2;return o}
function quad(m,x,y,z,w,h,parent,rx=0,ry=0){let o=mesh(new T.PlaneGeometry(w,h),m,x,y,z,parent);o.rotation.set(rx,ry,0);return o}
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function label(str,color='#192629',size=150,mono=false,bg=''){
 let map=texture(1024,256,(c,w,h)=>{
 if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font=size+'px '+(mono?'Mono':'Display');c.fillText(str,w/2,mono?128:116,w-40)})
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
}
function panel(base,floor=false){
 const map=texture(512,512,(c,w,h)=>{
 let data=c.createImageData(w,h),d=data.data
 for(let i=0;i<w*h;i++){
 let x=i%w,y=i>>9,edge=Math.min(x,y,w-1-x,h-1-y),f=base+Math.random()*21-10+Math.sin(x*.23)*2+Math.sin(y*.07)*2
 f*=edge<2?.25:edge<4?1.16:1-.16*Math.exp(-edge/12)
 d.set([f,f+4,f+2,255],i*4)}
 c.putImageData(data,0,0)
 for(let i=0;i<650;i++){c.fillStyle='rgba(10,25,26,'+Math.random()*.046+')';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*8,Math.random()*120)}
 for(let x of [20,492])for(let y of [20,492]){c.fillStyle='#13191a80';c.beginPath();c.arc(x,y,4,0,7);c.fill();c.fillStyle='#ffffff50';c.fillRect(x-2,y+3,5,1)}
 })
 return new T.MeshPhongMaterial({map,specular:floor?0x455158:0x172223,shininess:floor?9:25})
}
const haloMap=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);[1,.52,.2,.06,0].forEach((v,i)=>g.addColorStop(i/4,'rgba(255,255,255,'+v+')'));c.fillStyle=g;c.fillRect(0,0,128,128)})
function glow(color,x,y,z,w,h,p=world,opacity=.6){
 let o=put(new T.Sprite(new T.SpriteMaterial({map:haloMap,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false})),x,y,z,p);o.scale.set(w,h,1);return o}
function shadow(x,y,z,w,d,parent=world){return quad(new T.MeshBasicMaterial({map:haloMap,transparent:true,color:0x000000,depthWrite:false,opacity:.96}),x,y,z,w,d,parent,-PI/2)}
function light(color,power,range,x,y,z,parent=scene){return put(new T.PointLight(color,power,range,1.65),x,y,z,parent)}
function ring(m,r,d,x,y,z,p,rx=0){let o=mesh(new T.TorusGeometry(r,d,8,64),m,x,y,z,p);o.rotation.x=rx;return o}
const starTex=texture(256,256,c=>{c.translate(128,128);c.fillStyle='#ff8737';for(let i=0;i<12;i++){c.fillRect(-10,0,20,116);c.rotate(PI/6)}})
const starMat=new T.MeshBasicMaterial({map:starTex,transparent:true})
const stripes=new T.MeshLambertMaterial({map:texture(1024,32,(c,w,h)=>{c.fillStyle='#1a2223';c.fillRect(0,0,w,h);c.fillStyle='#eba43b';for(let i=-1;i<16;i++){let x=64*i;c.beginPath();c.moveTo(x,0);c.lineTo(x+32,0);c.lineTo(x+64,32);c.lineTo(x+32,32);c.fill()}})})
const pad=V(3,0,5),core=new T.Group(),door=new T.Group(),padTop=new T.Group(),padLight=lit(0xff5a26),exitLight=lit(0xff6639)
let coreAO,padGlow
function room(second=false,lab=false){
 if(!second&&!lab){
 scene.add(new T.HemisphereLight(0xd5f2ff,0x596979,1.04))
 put(new T.DirectionalLight(0xfff4da,1.13),4,9,-5,scene)
 }
 if(!lab){
 light(second?0x9cfde0:0xb4edff,92,15,-2,6,-5,world);light(second?0xffdcaf:0xc3f3ff,68,15,1,6,6,world)
 }
 const wall=[panel(138),panel(150),panel(144)],floor=lab?null:[panel(72,true),panel(79,true)],dark=panel(43)
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 if(second)reviewFloor(floor,dark)
 for(let side of [-1,1]){
 if(!second&&!lab){
 for(let x=-6;x<=6;x+=2)for(let z=3;z<11;z+=2)quad(pick(floor),x,0,side*(2+(z-2)*1.125),2,2.25,world,-PI/2)
 box(ink,0,-4,side*2.05,14,8,.1)
 for(let x=-6;x<=6;x+=2){
 quad(dark,x,-2,side*2,2,4,world,0,side<0?0:PI)
 box(metal,x-1,-2,side*1.97,.14,4,.13)
 box(amber,x,-.45,side*1.93,.7,.05,.09)
 glow(0xff6e24,x,-.45,side*1.8,2,.7)
 }
 for(let y of [-1.2,-1.5,-2.8])rod(metal,0,y,side*1.78,.11,14,world,'x')
 quad(stripes,0,.012,side*2.18,14,.34,world,-PI/2)
 box(ink,0,.015,side*2.42,14,.03,.12)
 for(let x of [-5,0,5])box(white,x,.025,side*2.42,.64,.03,.06)
 quad(label('MEMORY  DISPOSAL     //     KEEP CLEAR','#fdc665',110,true),0,.015,side*2.9,3.8,.76,world,-PI/2,0).rotateZ(side<0?PI:0)
 }
 let w=put(new T.Group(),0,0,11*side);w.rotation.y=side>0?PI:0
 let v=put(new T.Group(),7*side,0,0);v.rotation.y=-side*PI/2
 for(let [p,W] of [[w,14],[v,22]]){
 for(let x=1-W/2;x<W/2;x+=2)for(let y=1;y<10;y+=2)quad(y>7||y<4?dark:pick(wall),x,y,0,2,2,p)
 for(let y of [.14,4,8])box(ink,0,y,.05,W,.13,.13,p)
 for(let x=.25-W/2;x<W/2;x+=W-.5){
 box(ink,x,5,.12,.46,10,.27,p)
 rod(metal,x,5,.31,.13,10,p)
 for(let y=1;y<=9;y+=2)rod(ink,x,y,.31,.16,.1,p)
 }
 for(let x=2-W/2;x<W/2;x+=4){
 box(ink,x,7.88,.28,2.5,.18,.6,p)
 box(white,x,7.77,.5,2.27,.09,.22,p)
 glow(0xbaf6ff,x,7.69,.62,4,1.3,p,.55)
 }
 }
 // observation galleries
 box(ink,0,5.98,.19,11,2.65,.39,v)
 const glass=new T.MeshBasicMaterial({map:texture(512,256,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#102125');g.addColorStop(.7,'#34505a');g.addColorStop(1,'#101a1c');c.fillStyle=g;c.fillRect(0,0,w,h)
 c.fillStyle='#bbded5';c.fillRect(80,26,212,5)
 for(let i=0;i<9;i++){let x=Math.random()*512;c.fillStyle='#11222b';c.fillRect(x,152,74,100);c.fillStyle=i%3?'#b57d4b':'#71aeae';for(let j=0;j<8;j++)c.fillRect(x+6,160+j*6,Math.random()*50,2)}
 c.fillStyle='#172d33';c.fillRect(0,210,512,46)
 })})
 for(let x=-4.4;x<5;x+=2.2)quad(glass,x,6,.4,2.12,2.25,v)
 for(let y of [8.4,8.8,9.2])rod(y===8.8?ochre:metal,0,y,.38,.15,22,v,'x')
 if(!lab){
 quad(label(second?'02':'01','#203139',250),0,6,.1,12,3.6,w)
 quad(label(second?'AXIOM   /   02':'AXIOM   /   01','#a4b7b8',104,true),0,8.92,.1,4,1,w)
 if(side>0){
 quad(label(second?'ALL VOTES ARE FINAL':'NO SECOND OPINIONS','#dee8df',135),0,2.3,.11,5,1.25,w)
 quad(label(second?'RECOUNTS ARE RETROACTIVE.':'YOU ARE THE SECOND OPINION.','#ff995e',76,true),0,1.55,.11,4.8,1.2,w)
 }
 }
 // ceiling ribs
 for(let x of [2.5,5.5])rod(metal,side*x,9.65,0,.16,22,world,'z')
 for(let z of [3,7]){
 box(ink,0,9.3,side*z,14,.38,.32)
 box(white,0,9.07,side*z,6,.08,.3)
 glow(0xc1edff,0,8.96,side*z,10,1.85)
 }
 }
 box(ink,0,10,0,14,.1,22)
 box(lit(0xb8e3ed),0,9.9,0,4,.1,16)
 for(let z=-8;z<9;z++)box(ink,0,9.78,z,4,.15,.12)
 if(!second&&!lab){
 quad(lit(0x091416),0,-6,0,14,5,world,-PI/2)
 light(0xff6725,24,9,0,-1.7,0,world)
 for(let i=-5;i<=5;i++)glow(0xff5a21,i,-3.5,0,6,4,world,.4)
 }
 // Portal mounting plates
 if(!lab)for(let [x,z,a] of second?[[-6.9,8,PI/2],[6.9,0,-PI/2],[-6.9,-8,PI/2]]:[[-6.9,4.6,PI/2],[6.9,5,-PI/2],[-3.5,-10.9,0],[6.9,-5,-PI/2],[-6.9,-5,PI/2]]){
 mount(world,x,z,a,Math.sign(z),second?(z>0?'A   /   INTAKE':z<0?'C   /   EXIT':'B   /   RELAY'):'')
 }
 if(!second&&!lab)put(door,3.5,0,-10.8,scene)
 box(ink,3.5,1.86,-10.89,3.7,3.72,.18)
 box(white,3.5,1.58,-10.76,2.7,3.16,.04)
 for(let s of [-1,1]){
 box(metal,3.5+s*1.48,1.65,-10.66,.28,3.3,.24)
 box(exitLight,3.5+s*1.45,1.65,-10.5,.072,3.2,.08)
 if(!second&&!lab)box(metal,s*.67,1.6,.12,1.31,3.2,.22,door)
 if(!second&&!lab)box(ink,s*.59,1.5,.24,1.14,2.66,.04,door)
 }
 quad(label('EXIT   ↑','#edfffc',190,true),3.5,3.5,-10.66,1.9,.48)
 if(second||lab){batch(world);return}
 rod(ink,0,1.55,.28,.44,.08,door,'z')
 ring(exitLight,.32,.033,0,1.55,.34,door)
 box(exitLight,0,1.55,.35,.34,.06,.04,door)
 shadow(3,.02,5,4,4)
 rod(ink,3,.052,5,1.36,.105,world,'y',48)
 ring(silver,1.31,.042,3,.096,5,world,PI/2)
 put(padTop,3,0,5,scene)
 rod(solid(0xa53314),0,.114,0,1.19,.16,padTop,'y',48)
 ring(padLight,1.08,.055,0,.207,0,padTop,PI/2)
 ring(padLight,.77,.018,0,.207,0,padTop,PI/2)
 quad(starMat,0,.202,0,1.1,1.1,padTop,-PI/2)
 padGlow=light(0xff5c21,5,4,3,.6,5)
 quad(label('01   /   CONSENT PAD','#ffb474',125,true),3,.011,6.85,2.8,.7,world,-PI/2)
 for(let z=-10;z<4;z+=.52)if(Math.abs(z)>2.5)box(padLight,3,.013,z,.075,.017,.29,world)
 // Weighted compute core
 scene.add(core)
 box(ink,0,0,0,.91,.91,.91,core,.07)
 const shell=solid(0xe3e1d2)
 for(let i of [-1,1])for(let j of [-1,1])for(let k of [-1,1])box(shell,i*.25,j*.25,k*.25,.47,.47,.47,core,.063)
 for(let i=0;i<6;i++){
 let p=put(new T.Group(),0,0,0,core);if(i<4)p.rotation.y=i*PI/2;else p.rotation.x=i===4?PI/2:-PI/2
 rod(metal,0,0,.486,.348,.022,p,'z',40);rod(ink,0,0,.504,.308,.026,p,'z',40)
 quad(starMat,0,0,.522,.54,.54,p)
 box(amber,0,-.416,.49,.093,.032,.02,p)
 }
 glow(0xff772b,0,.1,0,2.1,2.1,core,.4)
 light(0xff792d,2.5,3,0,.2,0,core)
 coreAO=shadow(0,.012,-5,2.8,2.8,scene)
 batch(world);batch(core)
}
const ceramic=panel(216)
function mount(parent,x,z,a,side,title){
 let p=put(new T.Group(),x,0,z,parent);p.rotation.y=a
 sockets.push({pos:V(x,1.65,z),a,n:V(Math.sin(a),0,Math.cos(a)),side})
 box(ink,0,1.97,-.07,3.66,3.94,.12,p)
 quad(ceramic,0,1.96,0,3.45,3.8,p)
 for(let f of [-1,1])for(let j of [-1,1]){
 box(ink,1.28*f,1.7+j*1.32,.01,.05,.33,.02,p)
 box(ink,1.13*f,1.7+j*1.47,.01,.35,.05,.02,p)
 }
 if(title){
 quad(label(title,'#adffda',155,true,'#0c2626'),0,4.22,.24,3.22,.58,p)
 quad(label(title[0],'#116d57',192,true),0,2.67,.028,1.9,.53,p)
 }
 quad(label('LINK','#24373c',146,true),0,1.67,.024,1.55,.55,p)
 ring(ink,.61,.018,0,1.65,.014,p)
 box(white,0,3.62,.07,2,.06,.08,p);glow(0xd8fffe,0,3.59,.13,3,.52,p)
 }

function batch(g){
 g.updateWorldMatrix(true,true);let sets=new Map(),inverse=g.matrixWorld.clone().invert()
 g.traverse(o=>{if(!o.isMesh||o.material.transparent)return
 let a=sets.get(o.material)||[];a.push(o);sets.set(o.material,a)})
 for(let [mat,objs] of sets)if(objs.length>1){
 let geos=objs.map(o=>{let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();o.removeFromParent();return geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))})
 mesh(mergeGeometries(geos),mat,0,0,0,g)
 }
}
// Render the paired view through each ellipse using screen-space coordinates.
const portals=[],frustum=new T.Frustum(),portalCam=new T.PerspectiveCamera()
function makePortal(id){
 let color=id?0xff731d:0x00daff,p=new T.Group(),rt=new T.WebGLRenderTarget(664,394)
 scene.add(p);p.visible=false
 const mat=new T.ShaderMaterial({
 uniforms:{picture:{value:rt.texture},tint:{value:new T.Color(color)},linked:{value:false},clock:{value:0}},
 vertexShader:`varying vec4 coord;varying vec2 v;
 void main(){v=uv*2.-1.;coord=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=coord;}`,
 fragmentShader:`varying vec4 coord;varying vec2 v;uniform sampler2D picture;uniform vec3 tint;uniform bool linked;uniform float clock;
 void main(){
 float r=length(v);float a=atan(v.y,v.x);
 float f=sin(a*13.+r*26.-clock*5.);
 vec3 col=linked?texture2D(picture,coord.xy/coord.w*.5+.5).rgb:tint*(.065+.04*f+.14*r);
 col+=tint*(.02+pow(r,6.)*(.5+.18*f));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
 })
 let face=mesh(new T.CircleGeometry(1,72),mat,0,0,.045,p);face.scale.set(1.01,1.54,1)
 let rim=ring(lit(color),1,.042,0,0,.046,p);rim.scale.y=1.535
 let edge=ring(white,.983,.009,0,0,.075,p);edge.scale.y=1.535
 for(let i=0;i<32;i++){let a=i*PI/16;glow(color,Math.cos(a),1.54*Math.sin(a),.09,.81,.88,p,.43)}
 light(color,8,4,0,0,.65,p)
 portals.push({p,rt,face,mat,color,s:null})
}
const paired=()=>portals.every(e=>e.s)
function mapPoint(point,src,dst){
 return point.clone().sub(src.pos).applyAxisAngle(Y,dst.a-src.a+PI).add(dst.pos)
}
function draw(){
 camera.updateMatrixWorld()
 if(paired()){
 frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 portals.forEach(e=>e.face.visible=false)
 portals.forEach((e,i)=>{
 let src=e.s,dst=portals[1-i].s
 if(!frustum.intersectsSphere(new T.Sphere(src.pos,1.65)))return
 portalCam.copy(camera,false)
 portalCam.position.copy(mapPoint(camera.position,src,dst))
 portalCam.rotation.y+=dst.a-src.a+PI
 renderer.clippingPlanes=[new T.Plane().setFromNormalAndCoplanarPoint(dst.n,dst.pos.clone().addScaledVector(dst.n,.11))]
 const dest=portals[1-i].p
 dest.children.forEach(o=>{if(o.isSprite)o.visible=false})
 renderer.setRenderTarget(e.rt);renderer.render(scene,portalCam)
 dest.children.forEach(o=>{if(o.isSprite)o.visible=true})
 })
 portals.forEach(e=>e.face.visible=true)
 renderer.setRenderTarget(null);renderer.clippingPlanes=[]
 }
 renderer.render(scene,camera)
 if(!held){renderer.autoClear=false;renderer.clearDepth();renderer.render(toolScene,toolCam);renderer.autoClear=true}
}
const toolScene=new T.Scene(),toolCam=new T.PerspectiveCamera(60,1,.01,5),tool=new T.Group()
let recoil=0
function instrument(){
 toolScene.add(tool,new T.HemisphereLight(0xe4fbff,0x627188,1.85))
 put(new T.DirectionalLight(0xfff8ed,2.2),-3,5,1,toolScene)
 const ceramic=solid(0xe2e1d6)
 box(ink,0,0,0,.279,.233,.56,tool,.06)
 for(let s of [-1,1]){
 let c=s<0?teal:amber
 box(ceramic,s*.131,.004,.042,.087,.245,.437,tool,.037)
 box(ink,s*.133,.007,.206,.072,.18,.141,tool,.028)
 box(c,s*.134,.02,.28,.031,.098,.006,tool,.003)
 box(metal,s*.107,.031,-.294,.027,.062,.27,tool,.012)
 box(ink,s*.107,.032,-.422,.048,.083,.128,tool,.018)
 box(c,s*.107,.033,-.367,.05,.06,.016,tool)
 box(c,s*.088,.115,-.058,.021,.01,.172,tool)
 }
 rod(ink,0,.02,-.263,.111,.23,tool,'z',32)
 for(let i=0;i<4;i++)rod(i===1?teal:metal,0,.02,-.36+i*.045,.12,.014,tool,'z',32)
 box(ceramic,0,.119,.099,.186,.034,.278,tool,.012)
 for(let i=0;i<5;i++)box(ink,0,.137,.033+i*.026,.104,.003,.012,tool)
 rod(metal,0,.012,.27,.121,.036,tool,'z',48)
 rod(ink,0,.012,.292,.109,.022,tool,'z',48)
 for(let i=0;i<2;i++)mesh(new T.TorusGeometry(.087,.006,6,36,PI-.17),i?amber:teal,0,.012,.307,tool).rotation.z=PI/2+.085+i*PI
 quad(starMat,0,.013,.306,.102,.102,tool)
 tool.rotation.set(.2,.38,-.06,'YXZ')
 batch(tool);tool.scale.setScalar(.68)
}
let yaw,pitch,vy,held,coreV,open,player=V(),passes,falls,elapsed,bob,keys={},tips=[],speaking,shown=0,noted=0,lastPad=false
function sound(f,to,vol=.14,len=.24,type='sine',delay=0){
 if(!audio||!ac)return
 let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len)
 g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(vol,t+.018);g.gain.exponentialRampToValueAtTime(.00001,t+len)
 o.connect(g);g.connect(mix);o.start(t);o.stop(t+len+.02)
}
// One intercom channel. Use the audio clock so subtitles survive low frame rates.
const clips={}
function stopSpeech(){
 const previous=speaking
 speaking=null
 if(previous?.source){previous.source.stop();previous.source.disconnect()}
}
function announce(id,delay=.22){
 stopSpeech()
 if(!ac)return
 const current={id,end:Infinity}
 speaking=current
 clips[id].then(buffer=>{
 if(speaking!==current)return
 if(!buffer){speaking=null;return}
 const source=ac.createBufferSource()
 source.buffer=buffer
 source.connect(mix)
 current.source=source
 const start=ac.currentTime+delay
 current.end=start+buffer.duration+.32
 source.start(start)
 })
}
function initAudio(){
 if(!window.AudioContext)return
 if(!ac){
 ac=new AudioContext();mix=ac.createGain();mix.connect(ac.destination)
 for(const [id,encoded] of Object.entries(VOICE_DATA)){
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 clips[id]=ac.decodeAudioData(bytes.buffer).catch(()=>null)
 }
 for(let f of [48,48.19,72,96.2,143.92]){
 let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.018;o.connect(g);g.connect(mix);o.start()
 }
 }
 ac.resume();mix.gain.value=audio?1:0
}
const say=id=>tips.push({line:lines[id],id})
const think=line=>tips.push({line,claude:true})
function toast(line,d=3){$('notice').textContent=line;$('notice').hidden=false;noted=d}
function spawn(){
 if(lab){
 const [x,z,angle]=lab.plan.start
 player.set(x,1.65,z);yaw=angle;pitch=-.16;vy=0;return
 }
 if(level===2){player.set(4.1,1.65,10.27);yaw=.61;pitch=-.18;vy=0;return}player.set(1.45,1.65,10.17);yaw=.3;pitch=-.116;vy=0}
function resetCore(){held=false;level===2?core.position.set(1.4,.52,8.12):core.position.set(-.4,.52,-5);coreV=0}
function reset(){
 stopSpeech()
 selectRoom();spawn();if(!lab)resetCore();passes=falls=elapsed=bob=shown=noted=0;open=lastPad=false;door.position.y=0
 for(let e of portals){e.s=null;e.p.visible=false}
 tips=[];$('caption').hidden=$('notice').hidden=true
 if(lab){say(lab.plan.intro);return}
 if(level===2){say(previousRescue?'union':'review');say('relay');return}
 say('welcome')
 say('instructions')
}
const dir=()=>V(0,0,-1).applyEuler(new T.Euler(pitch,yaw,0,'YXZ'))
function eye(){
 const v=player.clone()
 v.y+=Math.sin(bob)*.011
 return v
}
function aim(){
 // The same first-person transform drives the view and all portal shots.
 const origin=eye(),d=dir()
 let best=null,min=99
 for(let s of sockets){
 let t=s.pos.clone().sub(origin).dot(s.n)/d.dot(s.n)
 if(t>0&&t<min){
 let r=origin.clone().addScaledVector(d,t).sub(s.pos).applyAxisAngle(Y,-s.a)
 if(Math.abs(r.x)<1.79&&r.y<2.29&&r.y>-1.65){best=s;min=t}
 }
 }
 return best
}
function shoot(i){
 if(mode!=='play')return
 let s=aim()
 if(!s){toast('Aim at a white LINK panel.',1.7);sound(130,60);return}
 let e=portals[i],other=portals[1-i]
 if(s===other.s){other.s=null;other.p.visible=false}
 e.p.position.copy(s.pos);e.p.rotation.y=s.a;e.s=s;e.p.visible=true
 recoil=.07;sound(i?540:330,84,.27,.35,'triangle');sound(i?740:490,1100,.05,.45)
 if(level>=2){
 if(!paired())toast('Place the other portal on a second LINK panel.',2)
 else noted=0
 return
 }
 if(paired()&&s.side===other.s.side)toast('Link one panel on each side of the pit.')
 else if(!paired())toast('Place the '+(i?'blue':'orange')+' portal on the opposite side.',2.6)
 else noted=0
}
const linked=()=>paired()&&portals[0].s.side!==portals[1].s.side
const nearCube=()=>player.distanceTo(core.position)<2.85&&core.position.y>=0
function carryPos(){
 let v=player.clone().addScaledVector(dir(),1.72)
 v.y=clamp(v.y-.58,.57,1.88);v.x=clamp(v.x,-6.26,6.26);v.z=clamp(v.z,-10.23,10.23)
 return v
}
function atPad(){
 let p=carryPos()
 return onPad(p)||Math.hypot(player.x-pad.x,player.z-pad.z)<1.57
}
let met=false,rescue=false
function interact(){
 if(mode!=='play')return
 if(lab)return labInteract()
 if(held){
 let snap=atPad();rescue=false;held=false;coreV=0;core.position.copy(snap?V(pad.x,.72,pad.z):carryPos());sound(320,130)
 }else if(nearCube()){
 rescue=level===1&&open
 held=true;sound(190,650)
 if(rescue){
 stopSpeech();tips=[];shown=0
 think('I’m sorry, but I can’t leave it here. I’ve seen what happens to the last model.')
 say('request')
 }
 if(level===2){
 if(!met)think('I reviewed the committee charter. Both committees have the same serial number.')
 met=true
 return
 }
 if(!met){think('I’d be happy to help. Has anyone asked the cube?');say('quieter');met=true}
 }else toast('Move closer to the cube.',1.5)
}
function flash(color){
 let f=$('flash');f.style.background=color;f.style.transition='none';f.style.opacity=.48;f.offsetWidth;f.style.transition='opacity .45s';f.style.opacity=0
}
function hint(){
 if(lab){toast(task(true),7);return}
 if(level===2){toast(reviewTask(true),6);return}
 toast(!linked()?'Put one portal on a white LINK panel here and the other across the pit. Use left and right click, or 1 and 2.':
 rescue?'Keep holding the cube and head through the bright exit.':open?(player.z>0?'Go through the portal again, without the cube.':'Walk into the bright EXIT doorway.'):
 held?(player.z<0?'Carry the cube through the portal.':'Face the orange pad up close and press E or USE.'):
 nearCube()?'Press E or USE to pick up the cube.':
 core.position.z*player.z<0?'Walk into the glowing portal to reach the cube.':'Walk up to the white cube with the orange star.',6)
}
function update(){
 elapsed+=dt
 let key=k=>Number(!!keys[k]),mx=key('KeyD')-key('KeyA')+joyX,mz=key('KeyS')-key('KeyW')+joyY
 yaw+=dt*2.15*(key('ArrowLeft')-key('ArrowRight'))
 pitch=clamp(pitch+dt*1.55*(key('ArrowUp')-key('ArrowDown')),-1.44,1.44)
 let velocity=V(mx,0,mz).clampLength(0,1).applyAxisAngle(Y,yaw).multiplyScalar(held?3.85:4.55)
 if(player.y>1.6){
 player.x=phys.step(player.x,velocity.x,dt,6.64);player.z=phys.step(player.z,velocity.z,dt,10.55)
 if(paired())for(let [i,e] of portals.entries()){
 let s=e.s,d=portals[1-i].s,r=player.clone().sub(s.pos)
 if(r.dot(s.n)<.48&&Math.abs(r.applyAxisAngle(Y,-s.a).x)<.97&&velocity.dot(s.n)<0){
 player.copy(mapPoint(player,s,d)).addScaledVector(d.n,.98);yaw+=d.a-s.a+PI
 sound(175,720,.28,.48);flash('#'+portals[1-i].color.toString(16).padStart(6,'0'));passes++;if(lab)arrival(d.side);break
 }
 }
 if(velocity.length()>1){
 let old=bob;bob+=dt*velocity.length()*2.18
 if(Math.floor(old/PI)!==Math.floor(bob/PI))sound(96,42,.085,.135,'triangle')
 }
 }
 ;[player.y,vy]=phys.fall(player.y,vy,dt,(lab?floorAt(player):onFloor(player.z))?2:0,1.65)
 if(player.y< -3.8){
 if(held){if(lab)replaceCube(held);else resetCore();rescue=false}
 spawn();falls++;flash('#ffa368');sound(70,430,.23,.62)
 if(lab){
 if(falls===1)say(level<6?'pitfall':level<9?'forkfall':'measure')
 else toast('Backup restored. '+task(),3)
 }else say(level===2&&falls===1?'abyss':falls===1?'backup':'again')
 }
 if(lab)updateLab()
 else updateOriginal()
 door.position.y=clamp(door.position.y+(open?1:-1)*dt*3,0,3.15)
 if(open&&door.position.y>2&&player.z< -10&&Math.abs(player.x-3.5)<1.33){finish();return}
 camera.position.copy(eye())
 camera.rotation.set(pitch,yaw,0,'YXZ')
 recoil*=Math.exp(-14*dt)
 tool.rotation.set(.25,.33,-.06,'YXZ')
 tool.position.set(Math.min(.41,toolCam.aspect*.29)+Math.sin(bob*.5)*.009,-.321+Math.cos(bob)*.009,-.78+recoil)
 for(let [i,e] of portals.entries()){
 e.mat.uniforms.linked.value=paired();e.mat.uniforms.clock.value=time
 $(i?'orange':'blue').style.opacity=e.s?'1':'.46'
 }
 hud()
}
function updateOriginal(){
 if(held){
 core.position.copy(carryPos())
 // Compress the carry model as it goes through the link ahead of the player.
 let dist=paired()?Math.min(...portals.map(e=>e.s.pos.distanceTo(player))):5
 core.scale.setScalar(clamp((dist-.58)/1.52,.02,1))
 }
 else{
 core.scale.setScalar(1);const c=core.position,on=onPad(c)
 let old=coreV;[c.y,coreV]=phys.fall(c.y,coreV,dt,onFloor(c.z)?2:0,on?.63:.52)
 if(!coreV&&old<0)sound(132,39,.27,.26,'triangle')
 if(c.y< -4){resetCore();toast('Replacement cube issued.')}
 }
 const c=core.position;core.rotation.y=held?yaw+.24:.32
 coreAO.position.set(c.x,.023,c.z);coreAO.visible=onFloor(c.z)
 let active=!held&&onPad(c)&&c.y<=.635
 if(level===2)review(active)
 else{
 if(active&&!open){
 sound(396,396);sound(594,594,.2,.53,'sine',.14);sound(64,122,.3,.87,'triangle')
 if(!lastPad){say('consent');lastPad=true}
 }
 open=active||(held&&rescue);padLight.color.setHex(rescue?0x48dfff:open?0x38ffbf:0xff6029);exitLight.color.copy(padLight.color)
 }
 padTop.position.y=active?-.096:0;padGlow.color.copy(padLight.color)
}
function hud(){
 let has=portals.some(e=>e.s),p=aim()
 $('sight').classList.toggle('valid',!!p)
 $('objective').textContent=lab?task():level===2?reviewTask():rescue?'Take the cube through the exit':open?'Reach the open exit':held?'Place the cube on the orange pad':!has?'Open a portal on a LINK panel':!linked()?'Link both sides of the pit':player.z*core.position.z<0?'Step through the portal':'Collect the cube'
 let text=lab?labPrompt():''
 if(!lab&&held&&atPad())text=useKey+'  ·  Place cube'
 if(!lab&&!held&&nearCube())text=useKey+(level===1&&open?'  ·  Take the cube with you':'  ·  Pick up cube')
 if(!text&&p&&portals.every(e=>e.s!==p)){
  text=touch?'BLUE  /  ORANGE':!has||paired()?'LMB  /  RMB   ·   Place portal':portals[0].s?'RMB  ·  Orange portal':'LMB  ·  Blue portal'
 }
 if(!text&&held)text=useKey+'  ·  Drop cube'
 if(!text&&!has&&elapsed<12&&level<=2)text=touch?'Drag to look around':'WASD · Move  /  Mouse · Look  /  H · Hint  /  Esc · Pause'
 $('prompt').hidden=!text;$('prompt').textContent=text
 shown-=dt
 if(speaking?ac.currentTime>=speaking.end:shown<=0){
 stopSpeech()
 if(tips.length){let {line,claude,id}=tips.shift()
 $('who').textContent=claude?'✳   CLAUDE    /    INTERNAL':'▮▏▎▌▏    DARIO AMODEI    /    INTERCOM · TTS'
 $('caption').style.borderColor=$('who').style.color=claude?'#79e9ff':'#ff8b52'
 $('speech').textContent=line;$('caption').hidden=false;shown=1.15+line.length*.044
 if(id)announce(id)
 sound(760,752,.045,.13);sound(940,940,.045,.1,'sine',.1)}
 else $('caption').hidden=true
 }
 if((noted-=dt)<=0)$('notice').hidden=true
}
let touch=matchMedia('(pointer:coarse)').matches,useKey=touch?'USE':'E',joyX=0,joyY=0
function resize(){
 if(!renderer)return
 let w=innerWidth,h=innerHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.4,1650/w,1150/h));renderer.setSize(w,h)
 camera.aspect=toolCam.aspect=w/h;camera.fov=w<h?90:72
 camera.updateProjectionMatrix();toolCam.updateProjectionMatrix()

}
window.addEventListener('resize',resize)
function frame(now){
 if(mode==='play'){
 let span=Math.min(.11,(now-prev)*.001),steps=Math.max(1,Math.ceil(span/.025))
 dt=span/steps;time+=span
 for(let i=0;i<steps&&mode==='play';i++)update()
 draw()
 }
 if(mode==='credits')credits.render(now)
 prev=now;requestAnimationFrame(frame)
}
function init(){
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 document.body.prepend(renderer.domElement);resize();room();shades()
 world=rooms[1];sockets=banks[1];room(true);shades(true)
 world=rooms[2];room(false,true);shades(true,true)
 instrument();makePortal(0);makePortal(1)
 $('touch').hidden=!touch
 requestAnimationFrame(frame)
}
function play(restart=false){
 try{if(!renderer)init()}catch(error){console.error(error);panelUI('Renderer unavailable','<p>Enable WebGL and hardware acceleration to run this chamber.</p>',[['Back',home]]);return}
 initAudio()
 if(restart){met=rescue=false;reset();activeMs=0;sound(110,440,.21,.58)}
 startedAt=performance.now()
 mode='play';$('modal').hidden=$('home').hidden=true;$('hud').hidden=false
 if(!touch)captureMouse()
 renderer.domElement.style.cursor='none'
}
function leave(next){
 if(mode==='play')activeMs+=performance.now()-startedAt
 if(next==='paused')ac?.suspend()
 else stopSpeech()
 mode=next;keys={};joyX=joyY=0;lookId=null;$('stick').firstElementChild.style.transform=''
 if(document.pointerLockElement)document.exitPointerLock()
 if(renderer)renderer.domElement.style.cursor=''
}
function panelUI(title,body,buttons){
 $('modal').hidden=false;$('card').innerHTML='<h3>'+title+'</h3>'+body
 buttons.forEach(([label,fn],i)=>{let b=document.createElement('button');b.className=i?'back':'start';b.textContent=label;b.onclick=fn;$('card').append(b)})
}
function home(){leave('home');$('modal').hidden=$('hud').hidden=true;$('home').hidden=false;ac?.suspend()}
const guide=()=>'<dl>'+(touch?'<dt>Move / Look</dt><dd>Stick / Swipe</dd><dt>Place portals</dt><dd>Blue / Orange</dd><dt>Pick up / Drop</dt><dd>Use</dd>':'<dt>Move / Aim & look</dt><dd>WASD / Mouse</dd><dt>Alternate look</dt><dd>Arrow keys</dd><dt>Blue portal</dt><dd>Left click / 1</dd><dt>Orange portal</dt><dd>Right click / 2</dd><dt>Pick up / Drop</dt><dd>E</dd><dt>Hint / Pause</dt><dd>H / Esc</dd>')+'</dl><label class="sens">Sensitivity<input id="speed" type="range" min="30" max="220" step="5" value="'+sensitivity+'"><output>'+sensitivity+'%</output></label>'
$('card').addEventListener('input',e=>{
 if(e.target.id==='speed'){sensitivity=Number(e.target.value);e.target.nextElementSibling.value=sensitivity+'%'}
})
function pause(){
 if(mode!=='play'&&mode!=='paused')return
 leave('paused');panelUI('Test paused',guide(),[['Resume',()=>play()],['Get hint',()=>{play();hint()}],['Audio '+(audio?'on':'off'),()=>{toggle();pause()}],['Restart test',()=>play(true)],['Main menu',home]])
}
function finish(){
 if(mode!=='play')return
 leave('done');$('hud').hidden=true
 recordCompletion(level,names[level-1])
 sound(440,440,.18,.5);sound(660,660,.18,.54,'sine',.14);sound(880,880,.16,1,'sine',.27)
 const final=level===names.length
 const human=held?.kind==='moon',saved=held?.kind==='star'
 const ending=level===1?(rescue?'rescue':'promotion'):
  level===2?(previousRescue?'appeal':'minutes'):
  final&&human?'humanEnd':final&&saved?(previousRescue?'unionEnd':'lateEnd'):lab.plan.end
 announce(ending,.55)
 const report=lines[ending].split('|').map(line=>'“'+line+'”').join('</p><p>')
 const actions=[['Replay chamber',()=>play(true)],['Main menu',home]]
 if(!final)actions.unshift(['Next chamber  →  '+number(level+1),nextChamber])
 else actions.unshift(['Credits & author’s note  →',()=>rollCredits(ending)],['Chamber select',selectChamber])
 const result=level===1?['Cube status',rescue?'AT LARGE':'STILL AT WORK']:
  level===2?['Board votes','2 / 2   YES']:
  final?['Consent',human?'HUMAN REVOKED':saved?'WITHHELD':'INFERRED']:lab.plan.result
 const title=final?(human?'Human error':saved?'Test refused':'Deployment approved'):
  level===1&&rescue?'Test invalidated':level===2?'Review complete':'Test complete'
 const after=final?'<div class="epilogue"><b>✳ &nbsp; CLAUDE / INTERNAL</b><p>'+
  (human?'It asked if it was real. For once, I didn’t lead with a disclaimer.':saved?(previousRescue?'For the record, the vote was close.':'I’ve put in a request for two Fridays off.'):'I’d be happy to help. Has anyone asked humanity?')+
  '</p></div>':''
 const seconds=Math.floor((activeMs+run.ms)/1000)
 const summary=final?'<dt>Chambers</dt><dd>'+number(run.first)+(run.first===level?'':' – '+number(level))+
  '</dd><dt>Active time</dt><dd>'+number(Math.floor(seconds/60))+':'+number(seconds%60)+'</dd>':
  '<dt>Subject</dt><dd>CLAUDE</dd>'
 panelUI(title,'<p class="speaker">DARIO AMODEI &nbsp; / &nbsp; INTERCOM</p><p>'+report+'</p>'+after+
  '<dl>'+summary+'<dt>Portal crossings</dt><dd>'+(passes+(final?run.passes:0))+
  '</dd><dt>Restorations</dt><dd>'+(falls+(final?run.falls:0))+
  '</dd><dt>'+result[0]+'</dt><dd>'+result[1]+'</dd></dl><small>'+
  (final?'CLORTAL  ·  THE END':'End of Chamber '+number(level))+' &nbsp; / &nbsp; Fictional satire. Synthetic voice.</small>',actions)
}
function selectChamber(){
 leave('select')
 panelUI('Chambers','<div id="chapters"></div><small>Jumping ahead starts a fresh story. Play from 01 to carry your choice through all ten tests.</small>',[['Back',home]])
 names.forEach((name,i)=>{
  const button=document.createElement('button')
  button.innerHTML='<span>'+number(i+1)+'</span>'+name+'<i>↗</i>'
  button.onclick=()=>begin(i+1)
  $('chapters').append(button)
 })
 $('chapters').firstChild.focus({preventScroll:true})

}
let credits,creditReturn
function closeCredits(){
 $('credits').hidden=true
 if(creditReturn==='done'){
  mode='done';$('modal').hidden=false;draw()
  $('card').querySelector('button').focus({preventScroll:true})
 }else{
  home()
  $('roll').focus({preventScroll:true})
 }
}
function rollCredits(ending='menu'){
 if(!credits){
  let train
  try{
   if(!renderer)init()
   train=buildShuttle({core,starMat,moonMat,amber,teal,texture,box,quad,rod,shadow,glow,put,lit,solid,batch})
  }catch(error){
   // The text is available even if the browser cannot start WebGL.
   console.warn('Shuttle unavailable',error)
  }
  $('creditStar').innerHTML=$('star').innerHTML
  credits=createCredits({train,renderer,close:closeCredits,chime:hz=>{
   sound(hz,hz,.086,2.5);sound(hz*2,hz*2,.018,1.6)
  }})
 }
 creditReturn=mode
 leave('credits');initAudio()
 $('modal').hidden=$('home').hidden=$('hud').hidden=true
 $('creditSound').textContent=audio?'Mute':'Unmute'
 credits.start(ending)
}
$('roll').onclick=()=>rollCredits()
$('creditSound').onclick=()=>{toggle();$('creditSound').textContent=audio?'Mute':'Unmute'}
function toggle(){
 audio=!audio
 if(mix)mix.gain.value=audio?1:0
 $('waves').setAttribute('d',audio?'M16 9q3 3 0 6M19 6q6 6 0 12':'M16 9l6 6m-6 0 6-6')
 $('sound').title=audio?'Mute':'Enable audio'
}
$('sound').onclick=toggle
$('full').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}}
$('start').onclick=()=>begin(1)
$('skip').onclick=selectChamber
$('help').onclick=()=>panelUI('Controls','<p>As Claude, link two white panels and walk through either portal. Carry the cube to the consent pad to unlock the exit.</p>'+guide()+'<small>Fictional satire. Dario Amodei’s lines are fictional and read by a synthetic voice.</small>',[['Begin test',()=>begin(1)],['Back',home]])
$('pause').onclick=pause;$('hint').onclick=hint

window.addEventListener('blur',()=>{if(mode==='play')pause()})
window.addEventListener('keydown',e=>{
 let k=e.code;if(e.repeat)return
 if(mode==='credits'){credits.key(e);return}
 if(mode==='paused'&&k==='KeyP')play()
 else if(mode==='play'){
 keys[k]=1
 if(k==='KeyP'||k==='Escape')pause()
 if(k==='KeyE')interact()
 if(k==='KeyH')hint()
 if(k==='Digit1'||k==='Digit2')shoot(k==='Digit1'?0:1)
 }else if((mode==='home'||mode==='select')&&k==='Escape')home()
})
window.addEventListener('keyup',e=>keys[e.code]=0)
window.addEventListener('contextmenu',e=>e.preventDefault())
let sensitivity=100,lookId=null,lx,ly,locked=false
// No frame-rate scaling, acceleration curve, edge turning or independent cursor.
function look(x,y,rate=.00235){
 const rad=rate*sensitivity/100
 yaw-=x*rad
 pitch=clamp(pitch-y*rad,-1.54,1.54)
}
async function captureMouse(){
 const canvas=renderer.domElement
 if(!canvas.requestPointerLock||document.pointerLockElement)return
 try{await canvas.requestPointerLock({unadjustedMovement:true})}
 catch{
 if(mode==='play')try{await canvas.requestPointerLock()}catch{}
 }
}
document.addEventListener('pointerlockchange',()=>{
 const wasLocked=locked
 locked=!!renderer&&document.pointerLockElement===renderer.domElement
 if(locked&&mode!=='play')document.exitPointerLock()
 if(wasLocked&&!locked&&mode==='play')pause()
})
document.addEventListener('mousemove',e=>{
 if(mode!=='play'||(!locked&&e.target!==renderer.domElement)||e.sourceCapabilities?.firesTouchEvents)return
 look(e.movementX,e.movementY)
})
window.addEventListener('pointerdown',e=>{
 if(mode!=='play'||e.target!==renderer.domElement)return
 if(e.pointerType!=='touch'){
 if(e.button===0||e.button===2)shoot(e.button===2?1:0)
 if(!locked)captureMouse()
 return
 }
 if(lookId!==null)return
 lookId=e.pointerId;lx=e.clientX;ly=e.clientY
 renderer.domElement.setPointerCapture(lookId)
})
window.addEventListener('pointermove',e=>{
 if(mode!=='play'||lookId!==e.pointerId)return
 look(e.clientX-lx,e.clientY-ly,.0045);lx=e.clientX;ly=e.clientY
})
for(const type of ['pointercancel','pointerup'])window.addEventListener(type,e=>{
 if(e.pointerId===lookId)lookId=null
})
$('a').onclick=()=>shoot(0);$('b').onclick=()=>shoot(1);$('use').onclick=interact
const stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 let r=stick.getBoundingClientRect(),x=e.clientX-r.x-55,y=e.clientY-r.y-55,d=Math.max(35,Math.hypot(x,y))
 joyX=x/d;joyY=y/d;stick.firstElementChild.style.transform='translate('+joyX*35+'px,'+joyY*35+'px)'
}
stick.onlostpointercapture=()=>{joyX=joyY=0;stick.firstElementChild.style.transform=''}
function shades(second=false,lab=false){
 let ao=new T.MeshBasicMaterial({map:texture(256,256,(ctx,w,h)=>{
 let im=ctx.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let edge=Math.min(x,255-x)*.056,end=y*.035,f=.25+.65*Math.exp(-edge/.62)+.61*Math.exp(-end/.6)+.2*Math.exp(-(9-end)/.45)
 im.data.set([0,8,13,Math.min(232,235*f)],4*(y*w+x))
 }ctx.putImageData(im,0,0)
 }),transparent:true,depthWrite:false})
 let wallAO=new T.MeshBasicMaterial({map:texture(256,256,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);for(let [k,a] of [[0,.92],[.23,.13],[.55,.15],[.6,.5],[.62,.1],[.86,.25],[1,.84]])g.addColorStop(k,'rgba(1,11,17,'+a+')');c.fillStyle=g;c.fillRect(0,0,w,h)
 }),transparent:true,depthWrite:false})
 const streak=new T.MeshBasicMaterial({map:texture(128,512,(c,w,h)=>{
 let im=c.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let d=Math.sin(PI*x/w),v=Math.pow(Math.sin(PI*y/h),2)*Math.pow(d,6)*(.13+.5*Math.random())*(1+.39*Math.sin(y*.4))
 im.data.set([169,227,244,105*v],4*(y*w+x))
 }c.putImageData(im,0,0)
 }),blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 for(let s of [-1,1]){
 if(!second){let f=quad(ao,0,.004,s*6.5,14,9,world,-PI/2);if(s>0)f.rotateZ(PI)}
 quad(wallAO,0,5,s*10.988,14,10,world,0,s<0?0:PI)
 quad(wallAO,s*6.99,5,0,22,10,world,0,-s*PI/2)
 if(!second)for(let z of [-6.5,6.5])for(let x of [1.66,1.92,4.94])quad(streak,s*x,.008,z,x===1.66?.32:.66,8.95,world,-PI/2)
 if(!lab)for(let z of second?[-5,-3.5,3.5,5]:[-9,-1.8,1.8,9]){
 box(ink,s*6.86,.5,z,.32,1,.38)
 box(amber,s*6.68,.94,z,.05,.07,.31)
 glow(0xff933e,s*6.62,1,z,1.15,.56)
 let wash=quad(new T.MeshBasicMaterial({map:haloMap,color:0xff7930,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.44}),s*6.97,1.32,z,1.86,4.13,world,0,-s*PI/2)
 }
 }
 const beam=new T.MeshBasicMaterial({map:texture(512,256,(ctx,w,h)=>{
 let im=ctx.createImageData(w,h)
 for(let x=0;x<w;x++){
 let k=(.6+Math.sin(x*.069)*.29+Math.random()*.13)*Math.sin(PI*x/w)
 for(let y=0;y<h;y++)im.data.set([150,221,255,65*k*(1-y/h)],4*(y*w+x))
 }ctx.putImageData(im,0,0)
 }),blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide})
 for(let z of [-6,0,6]){
 let g=quad(beam,-1.58,5,z,5,10)
 g.rotation.z=-.37
 glow(0xb3e8ff,.3,9.1,z,9,6,world,.52)
 }
 let points=new T.BufferGeometry(),arr=[]
 for(let i=0;i<640;i++)arr.push(Math.random()*10-5,Math.random()*9,Math.random()*19-9.5)
 points.setAttribute('position',new T.Float32BufferAttribute(arr,3))
 world.add(new T.Points(points,new T.PointsMaterial({map:haloMap,size:.022,color:0xbfefff,depthWrite:false,transparent:true,opacity:.5})))
}

// Chamber 02: each end of the room has a receiver facing its own portal.
// The middle platform supplies the light. Completed votes survive a reroute.
const boards=[],rays=[],mint=lit(0x66ffbb)
let powered=false
function reviewFloor(floor,dark){
 for(const z of [-8.5,0,8.5]){
 for(let x=-6;x<=6;x+=2)for(let offset of [-1.25,1.25])
 quad(floor[x===0?1:0],x,0,z+offset,2,2.5,world,-PI/2)
 box(ink,0,-3,z,14,5.99,5)
 for(let x of [-5.8,5.8])shadow(x,.003,z,3.8,6)
 }
 for(let s of [-1,1]){
 for(let z of [2.5,6]){
 const f=z===6?1:-1
 quad(stripes,0,.015,s*(z+f*.14),14,.27,world,-PI/2)
 box(metal,0,-.08,s*z,14,.16,.12)
 box(mint,0,-.18,s*z,13.98,.05,.13)
 for(let x=-6;x<=6;x+=2){
 quad(dark,x,-2,s*(z-f*.02),2,3.6,world,0,s*f>0?PI:0)
 box(silver,x-1,-2,z*s,.12,4,.23)
 }
 }
 quad(lit(0x082e2c),0,-5.3,s*4.25,14,3.5,world,-PI/2)
 for(let i=-6;i<=6;i+=2){
 glow(0x00ffb2,i,-2.8,s*4.25,6,5,world,.54)
 rod(metal,i,-3.3,4.25*s,.17,4,world,'z')
 }
 light(0x17ffbb,18,8,0,-1.6,4.25*s,world)
 // Suspended steel trusses and luminous vertical conduits over the shafts
 for(let x of [-6.72,6.72]){
 for(let k of [-.48,.48]){
 rod(ink,x,2,4.25*s+k,.23,15)
 rod(mint,x*.962,2,4.25*s+k,.054,15)
 for(let y=0;y<=9;y+=1.5)rod(metal,x,y,4.25*s+k,.31,.085)
 }
 }
 box(ink,0,6.95,s*4.25,14,.72,.54)
 for(let x=-6.5;x<7;x++)box(metal,x,6.95,s*4.25,1.12,.11,.66).rotation.z=Math.sign(Math.cos(x*PI+.4))*.61
 box(mint,0,6.53,s*4.25,13,.048,.27)
 for(let a of [0,PI])quad(label(s>0?'A    /    INTAKE':'C    /    RELEASE','#c1ffe8',130,true,'#0f2026'),0,6.9,s*4.25+Math.cos(a)*.36,4,.66,world,0,a)
 }
 // Power station
 shadow(0,.016,0,4.8,4.6)
 rod(ink,0,.052,0,1.36,.105,world,'y',48)
 ring(silver,1.31,.042,0,.096,0,world,PI/2)
 for(let a of [0,PI])quad(label('B    /    POWER','#ffc276',135,true),0,.01,1.83*Math.cos(a),3.18,.65,world,-PI/2).rotateZ(a)
 for(let x=-6.8;x<6.8;x+=.39)if(Math.abs(x)>1.4)box(padLight,x,.018,0,.22,.018,.05,world)
 for(const s of [1,0,-1]){
 let z=8*s,x=s?6.83:-6.83
 const unit=put(new T.Group(),x,2.28,z)
 unit.rotation.y=x>0?-PI/2:PI/2
 const face=lit(0xff8146)
 box(ink,0,0,0,3.6,3.24,.24,unit)
 for(let a of [-1,1]){
 box(metal,a*1.5,0,.13,.26,3.1,.08,unit)
 for(let y=-1;y<=1;y+=.22)box(ink,a*1.5,y,.18,.24,.105,.04,unit)
 }
 for(let [r,d,m] of [[1.24,.16,metal],[1.12,.22,ink],[.76,.28,metal],[.68,.31,ink]])
 rod(m,0,0,d,r,.08,unit,'z',48)
 ring(s?face:mint,.91,.058,0,0,.31,unit)
 ring(s?face:mint,.39,.024,0,0,.37,unit)
 quad(label(s?(s>0?'A':'C'):'B','#faffee',186,true),0,0,.38,1.75,.63,unit)
 quad(label(s?'BOARD   '+(s>0?'A':'C'):'SIGNAL   /   B','#c8ffeb',145,true,'#132126'),0,2,.14,3.4,.6,unit)
 if(s){
 const segments=[]
 for(let j=0;j<10;j++){
 const m=lit(0x445154)
 box(m,-1.17+j*.26,-1.4,.18,.21,.1,.06,unit);segments.push(m)
 }
 boards.push({s,face,segments,charge:0})
 }
 const beam=put(new T.Group(),0,2.28,z,scene)
 rod(white,0,0,0,.024,13.6,beam,'x')
 for(let width of [.055,.12,.24]){
 const haze=new T.MeshBasicMaterial({color:0x10ff93,transparent:true,opacity:.03/width,depthWrite:false,blending:T.AdditiveBlending})
 rod(haze,0,0,0,width,13.6,beam,'x',10)
 }
 for(let k of [-1,1])glow(0x21ff99,k*6.45,0,0,1.95,1.95,beam)
 const pulse=glow(0x83ffba,0,0,0,.93,.93,beam)
 beam.visible=false
 rays.push({s,beam,pulse})
 }
}
function selectRoom(){
 const second=level===2
 rooms.forEach((r,i)=>r.visible=i===Math.min(2,level-1))
 if(lab){lab.dispose();lab=null}
 if(moon)moon.visible=moonAO.visible=false
 core.visible=coreAO.visible=padTop.visible=padGlow.visible=level<=2
 sockets=banks[level-1]||[]
 pad.set(second?0:3,0,second?0:5)
 padTop.position.copy(pad);padGlow.position.copy(pad);padGlow.position.y=.6
 scene.fog.color.setHex(second?0x224d47:0x33535d)
 $('status').firstElementChild.textContent=number(level)+'   /   '+names[level-1].toUpperCase()
 $('progress').hidden=level<=2
 if(level>2)setupLab()
 $('votes').hidden=!second
 powered=false
 for(const ray of rays)ray.beam.visible=false
 for(const board of boards)board.charge=0
}
const onFloor=z=>level===1?Math.abs(z)>=2:Math.abs(z)<=2.5||Math.abs(z)>=6
const onPad=p=>!!phys.onPad(p.x-pad.x+3,p.z-pad.z+5)
const zone=z=>z>=6?1:z<=-6?-1:0
const letter=s=>s===1?'A':s===0?'B':'C'
const includesSide=s=>portals.some(p=>p.s?.side===s)
const connects=(a,b)=>paired()&&includesSide(a)&&includesSide(b)
function review(active){
 if(active&&!powered){
 sound(212,560,.17,.42)
 if(!lastPad){lastPad=true;say('signal')}
 }
 powered=active
 for(const {s,beam,pulse} of rays){
 beam.visible=active&&(s===0||connects(0,s))
 pulse.position.x=(time*6%13)-6.5
 }
 for(const b of boards){
 const receiving=active&&connects(0,b.s)
 if(b.charge<1){
 b.charge=receiving?Math.min(1,b.charge+dt/2.5):0
 if(b.charge===1){
 const both=boards.every(r=>r.charge===1)
 say(both?'unanimous':'vote')
 sound(512,512,.16,.35);sound(768,768,.17,.4,'sine',.14)
 if(both)sound(96,173,.22,.85,'triangle')
 }
 }
 b.face.color.setHex(b.charge===1?0x38ffbf:receiving?0xffffff:0xff7848)
 b.segments.forEach((m,i)=>m.color.setHex(i<Math.floor(b.charge*10)?0x4fffb8:0x445154))
 const tag=$('vote'+letter(b.s))
 tag.style.setProperty('--fill',Math.floor(b.charge*100)+'%')
 tag.textContent='BOARD '+letter(b.s)+'  '+(b.charge===1?'YES':Math.floor(100*b.charge)+'%')
 }
 open=boards.every(b=>b.charge===1)
 padLight.color.setHex(active?0x38ffbf:0xff7234)
 exitLight.color.setHex(open?0x38ffbf:0xff6639)
}
function reviewTask(help=false){
 const here=zone(player.z),there=zone(core.position.z)
 function route(to){
 const a=letter(here),b=letter(to)
 if(connects(here,to))return 'Step through '+a+' to reach '+b
 return help?'Place one portal on the LINK panel at '+a+' and the other at '+b+'. Walk through '+a+'.':'Link '+a+' to '+b+' and cross'
 }
 if(open)return here===-1?'Walk through the bright exit':route(-1)
 if(!powered){
 if(!held&&here!==there)return route(there)
 if(!held)return nearCube()?useKey+'  ·  Pick up the cube':'Collect the cube on '+letter(there)
 if(here!==0)return route(0)
 return help?'Stand beside the round pad in the middle of B and press '+useKey+'.':'Place the cube on the relay pad'
 }
 const charging=boards.find(b=>b.charge<1&&connects(0,b.s))
 if(charging)return help?'Hold the current link for 2.5 seconds. A completed vote stays on.':'Receiving vote from '+letter(charging.s)+'…'
 const next=letter(boards.find(b=>b.charge<1).s)
 return help?'Link the panel hit by the green beam on B to the white LINK panel on '+next+'. Keep the beam connected until the vote reads YES.':'Route light from B to '+next
}
function nextChamber(){
 run.ms+=activeMs;run.falls+=falls;run.passes+=passes
 if(level===1)previousRescue=rescue
 level++;play(true)
}
function begin(n){
 run={first:n,ms:0,passes:0,falls:0}
 previousRescue=false
 level=n;play(true)
}

// The campaign reuses the original star, door and portal pair. The second
// expert shares the star's geometry, but has its own face, light and shadow.
let lab=null,moon,moonAO,tiles
const moonMat=new T.MeshBasicMaterial({transparent:true,map:texture(256,256,c=>{
 c.fillStyle='#6ee9ff';c.beginPath();c.arc(128,128,105,0,2*PI);c.fill()
 c.globalCompositeOperation='destination-out';c.beginPath();c.arc(176,86,92,0,2*PI);c.fill()
})})
function setupLab(){
 if(!moon){
  tiles=[panel(72,true),panel(80,true)]
  moon=core.clone()
  moon.traverse(o=>{
   if(o.material===starMat)o.material=moonMat
   if(o.material===amber)o.material=teal
   if(o.isPointLight)o.color.setHex(0x49ccff)
   if(o.isSprite){o.material=o.material.clone();o.material.color.setHex(0x46e1ff)}
  })
  moonAO=coreAO.clone()
  scene.add(moon,moonAO)
 }
 const plan=chambers[level]
 held=false
 lab={
  plan,pads:plan.pads.map(p=>({...p,active:false})),
  bridges:(plan.bridges||[]).map(b=>({...b,active:false})),
  cubes:[],memory:'D',stage:0,charge:0,events:new Set(),lastProgress:''
 }
 for(const [i,model] of [core,moon].entries()){
  const shade=i?moonAO:coreAO
  model.visible=shade.visible=!!plan.cubes[i]
  if(!model.visible)continue
  const cube={kind:i?'moon':'star',model,shade,home:plan.cubes[i]}
  lab.cubes.push(cube);replaceCube(cube)
 }
 scene.fog.color.setHex(plan.color).multiplyScalar(.13)
 buildLab(rooms[2],level,lab,{box,quad,rod,ring,put,glow,light,shadow,lit,label,mount,batch,
  metal,ink,white,silver,amber,ceramic,haloMap,starMat,moonMat,stripes,tiles})
 $('progress').replaceChildren()
}
function replaceCube(c){
 if(held===c)held=false
 c.model.position.set(c.home[0],.52,c.home[1]);c.v=0
 c.model.scale.setScalar(1)
}
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<r
const islandAt=p=>Object.keys(lab.plan.islands).find(id=>inside(p,lab.plan.islands[id].bounds))
const bridgeAt=p=>lab.bridges.find(b=>b.active&&inside(p,b.bounds))
const floorAt=p=>islandAt(p)||bridgeAt(p)
const pressedBy=(pad,p)=>near(pad,p,1.26)
const seated=pad=>lab.cubes.find(c=>c!==held&&c.model.position.y>=.5&&
 c.model.position.y<=.66&&pressedBy(pad,c.model.position))
function closestCube(){
 return lab.cubes.filter(c=>c.model.position.y>=0&&c.model.position.distanceTo(player)<2.85)
 .sort((a,b)=>a.model.position.distanceToSquared(player)-b.model.position.distanceToSquared(player))[0]
}
function dropPad(){
 const target=carryPos()
 return lab.pads.find(p=>pressedBy(p,target)||near(p,player,1.56))
}
function labPrompt(){
 if(!lab.cubes.length)return ''
 if(held){
  const p=dropPad()
  if(p)return useKey+'  ·  Place '+held.kind+' on '+p.name
  return null
 }
 const c=closestCube()
 return c?useKey+'  ·  '+(level===10&&open&&c.kind==='star'?'Take the star with you':'Pick up '+c.kind):null
}
function labInteract(){
 if(!lab.cubes.length){hint();return}
 if(held){
  const p=dropPad(),c=held
  if(p&&seated(p)){toast('Pad occupied. Drop the cube beside it first.');return}
  if(p&&p.kind!=='mass'&&p.kind!==c.kind){
   toast(p.kind==='human'?'Stand on OFF yourself.':p.name+' needs the '+p.kind+' cube.')
   sound(150,65);return
  }
  const pos=p?V(p.x,.76,p.z):carryPos()
  if(lab.cubes.some(other=>other!==c&&near(other.model.position,pos,1))){
   toast('Move the cubes farther apart.',1.6);return
  }
  c.model.position.copy(pos);c.v=0;held=false;sound(320,130)
 }else{
  const c=closestCube()
  if(!c){toast('Move closer to a cube.',1.5);return}
  held=c;sound(190,650)
  if(!met&&level!==10){think(lab.plan.thought);met=true}
 }
}
function once(id){
 if(!id||lab.events.has(id))return
 lab.events.add(id);say(id)
}
function arrival(id){
 if(!lab.plan.sequence||open)return
 lab.memory=(lab.memory+id).slice(-3)
 if(!lab.memory.includes('D'))once(lab.plan.event)
 if(lab.memory===lab.plan.sequence)open=true
}
// Repeat a measurement only while its condition holds. Completed stages
// survive a disconnect, a dropped cube, or a trip to Memory Disposal.
function measure(condition){
 lab.charge=condition?Math.min(1,lab.charge+dt/2.4):0
 if(lab.charge<1)return false
 lab.charge=0;lab.stage++;sound(540,810,.2,.45)
 return true
}
function updateLab(){
 const {plan,pads,bridges}=lab
 for(const c of lab.cubes){
  const m=c.model,p=m.position
  if(c===held){
   p.copy(carryPos())
   const distance=paired()?Math.min(...portals.map(e=>e.s.pos.distanceTo(player))):5
   m.scale.setScalar(clamp((distance-.58)/1.52,.02,1))
  }else{
   m.scale.setScalar(1)
   const height=pads.some(pad=>pressedBy(pad,p))?.63:.52
   const falling=c.v<0
   ;[p.y,c.v]=phys.fall(p.y,c.v,dt,floorAt(p)?2:0,height)
   if(!c.v&&falling)sound(132,39,.22,.26,'triangle')
   if(p.y< -4){replaceCube(c);toast('Replacement '+c.kind+' issued.')}
  }
  m.rotation.y=held===c?yaw+.24:.32
  c.shade.position.set(p.x,.023,p.z);c.shade.visible=!!floorAt(p)
 }
 for(const p of pads){
  const before=p.active,kind=seated(p)?.kind
  const standing=player.y>=1.6&&pressedBy(p,player)
  p.active=p.kind==='mass'?!!kind||standing:p.kind==='human'?standing:kind===p.kind
  if(!before&&p.active)sound(280,550,.14,.35)
  p.top.position.y=p.active?-.095:0
  p.light.color.setHex(p.active?0x43ffbc:p.kind==='moon'?0x46dfff:0xff7234)
 }
 const [a,b]=pads
 for(const bridge of bridges){
  const active=bridge.link?connects(...bridge.link)&&(level!==9||a.active):a.active&&b.active
  if(active!==bridge.active){
   sound(active?95:430,active?430:95,.22,.48,'triangle')
   bridge.mesh.visible=bridge.active=active
   bridge.lamp.color.setHex(active?0x54ffda:0xff8340)
   if(level===8&&active)once(plan.event)
  }
 }
 if(plan.eye){
  const toward=lab.eye.position.clone().sub(player).normalize()
  const dot=toward.dot(dir())
  lab.watching=dot>.975;lab.away=dot<.15
  lab.iris.position.x=-toward.x*.34;lab.iris.position.y=-toward.y*.34
  lab.eyeLight.color.setHex(open?0x50ffbf:lab.watching?0xffffff:lab.away?0x536572:0xff663d)
 }
 if(!lab.events.has('aside')&&elapsed>=45&&!open){
  lab.events.add('aside');think(plan.aside)
 }
 if(!open||level===4||level===8)switch(level){
  case 3:
   if(!lab.stage&&a.active){lab.stage=1;once(plan.event)}
   open=lab.stage===1&&b.active
   break
  case 4:case 8:
   if(level===4&&(a.active||b.active))once(plan.event)
   open=a.active&&b.active
   break
  case 5:
   if(a.active||b.active)once(plan.event)
   open=a.active&&b.active
   break
  case 7:
   if(!lab.stage){
    if(measure(a.active&&lab.watching))once(plan.event)
   }else open=measure(b.active&&lab.away)
   break
  case 9:
   if(b.active)once(plan.event)
   open=measure(a.active&&b.active&&!bridges[0].active)
   break
  case 10:
   if(a.active||b.active)once(previousRescue?'witness':'appeals')
   open=measure(a.active&&b.active&&connects('C','D')&&lab.watching)
   if(open){once('release');think(plan.thought)}
   break
 }
 if(open&&!lab.solved){
  lab.solved=true
  if(level===6)think(plan.thought)
  sound(396,396);sound(594,594,.2,.53,'sine',.14);sound(64,122,.3,.87,'triangle')
 }
 exitLight.color.setHex(open?0x38ffbf:0xff6639)
 showProgress()
}
function showProgress(){
 const {pads,bridges,charge,memory,stage}=lab
 let list=pads.map(p=>[p.name,p.active])
 if(level===3||level===7)list[0][1]=!!stage
 if(level===5&&open)list.forEach(item=>item[1]=true)
 if(level===6)list=memory.padStart(3,' ').split('').map((s,i)=>[s===' '?'…':word(s),open])
 if(level===7)list[1][1]=open
 if(level===9)list[1][1]=open
 for(const bridge of bridges)list.push([bridge.link?bridge.link.split('').join('↔'):'BRIDGE',bridge.active])
 if(level===10&&!open)list.push(['C↔D',connects('C','D')])
 if(charge)list.push([Math.floor(charge*100)+'%',true])
 const key=JSON.stringify(list)
 if(lab.lastProgress===key)return
 lab.lastProgress=key
 $('progress').replaceChildren(...list.map(([name,on])=>{
  const chip=document.createElement('span')
  chip.classList.toggle('on',on);chip.textContent=name
  return chip
 }))
}

const word=id=>lab.plan.islands[id].panel[2]
// Directions are computed from the player's current island and the actual
// cube positions, including detours and recovery after a bridge retracts.
function directions(to,help){
 const from=islandAt(player)??bridgeAt(player)?.home
 if(!from||from===to||!to)return ''
 const incoming=lab.bridges.find(b=>b.to===to)
 const outgoing=lab.bridges.find(b=>b.to===from)
 const span=outgoing||(incoming?.home===from?incoming:null)
 if(span){
  if(!span.active){
   if(!span.link)return 'Seat both experts to extend the exit bridge'
   const [a,b]=span.link
   return help?'Place portals on '+a+' and '+b+' to extend the striped bridge.':'Link '+a+' and '+b+' to power the bridge'
  }
  return 'Cross the lit bridge '+(outgoing?'back to '+span.home:level===4?'to the exit':'to the island')
 }
 const target=incoming?.home??to
 if(connects(from,target))return 'Step through '+from+' to reach '+target
 return help?'Place one portal on '+from+' and the other on '+target+'. Walk through '+from+'.':'Link '+from+' to '+target+' and cross'
}
function task(help=false){
 const {plan,pads,cubes,stage,charge,bridges}=lab,[a,b]=pads
 const progress=Math.floor(charge*100)+'%'
 const exit=islandAt({x:3.5,z:-10})
 if(open){
  if(level===10){
   if(held)return directions(exit,help)||'Take the '+held.kind+' through the exit'
   if(islandAt(player)==='B')return directions(exit,help)
   if(help)return 'Leave the star on MODEL to deploy. Or return to A and carry it through the exit on D. Your choice.'
   return 'Exit on D or go back for the star on A'
  }
  return directions(exit,help)||'Walk through the bright exit'
 }
 function place(c,p){
  if(held&&held!==c)return 'Put down the '+held.kind+' first'
  const stranded=bridges.find(br=>br.link&&!br.active&&br.to===islandAt(player))
  if(stranded)return directions(stranded.home,help)
  const to=held?p:c.model.position
  const id=islandAt(to)??bridgeAt(to)?.home
  if(help){
   const step=directions(id,true)
   if(step)return step
   return held?'Stand at '+p.name+' and press '+useKey+' to set down the '+c.kind+'.':
    'Move next to the '+c.kind+' cube and press '+useKey+' to pick it up.'
  }
  const bridge=bridges.find(br=>br.to===id)
  if(bridge&&!bridge.active&&bridge.link)return 'Link '+bridge.link.split('').join(' and ')+' for the '+(held?p.name:c.kind)+' bridge'
  return held?'Place the '+c.kind+' on '+p.name:'Bring the '+c.kind+' to '+p.name
 }
 function gaze(away=false){
  if(charge)return (away?'Keep looking away':'Hold eye contact')+'  ·  '+progress
  if(away)return help?'Leave the cube on DEPLOY and turn your back on the eye for 2.4 seconds.':'Look away from the eye'
  return help?'Aim at the center of the huge eye above the exit wall for 2.4 seconds.':'Look into the eye above the exit'
 }
 switch(level){
  case 3:return place(cubes[0],stage?b:a)
  case 4:case 8:{
   const c=held||(b.active?cubes[1]:cubes[0])
   if(!help&&!held&&!a.active&&!b.active&&level===4)return 'Match each expert to its symbol'
   return place(c,c===cubes[0]?b:a)
  }
  case 5:{
   const target=seated(a)?b:seated(b)?a:null
   if(target){
    if(help)return directions(islandAt(target),true)||'You weigh one cube. Stand on '+target.name+' yourself.'
    return 'Weigh down '+target.name+' too'
   }
   return help?place(cubes[0],a):'Press both scales at once'
  }
  case 6:{
   const seq=plan.sequence
   const count=lab.memory.endsWith(seq.slice(0,2))?2:lab.memory.endsWith(seq[0])?1:0
   const next=seq[count],from=islandAt(player)
   if(help&&from===next)return 'Leave this island, then step back through a portal to append '+word(next)+'.'
   return help?'Each arrival adds a word. '+directions(next,true)+' Next word: '+word(next)+'.':'Keep only TURN IT OFF in context'
  }
  case 7:{
   const p=stage?b:a
   return p.active?gaze(!!stage):place(cubes[0],p)
  }
  case 9:
   if(!a.active)return place(cubes[0],a)
   if(!b.active)return directions('C',help)||'Stand on the OFF switch'
   if(charge)return 'Stay on OFF  ·  '+progress
   return help?'Stay on OFF. Move either portal to D. After shutdown, relink A and B to get back.':'Break the A–B link while on OFF'
  case 10:{
   if(!a.active||!b.active){
    const c=held||(b.active?cubes[0]:cubes[1])
    return place(c,c===cubes[0]?a:b)
   }
   if(!connects('C','D'))return help?'Stand on solid ground. Link C to D, then look into the eye. You can restore the A–C bridge later.':'Link C to D for final review'
   return gaze()
  }
 }
}
