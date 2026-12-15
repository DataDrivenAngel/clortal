import * as T from 'three'
import {names,number} from './campaign.js'

const PI=Math.PI
const group=()=>new T.Group()
const panelPose={
  W:z=>[-6.9,z,PI/2], E:z=>[6.9,z,-PI/2],
  N:x=>[x,-10.9,0], S:x=>[x,10.9,PI]
}

// Only the current test's equipment lives in the shared lab shell.
// Static draws are merged separately from moving pads, bridges and the iris.
export function buildLab(root,level,lab,kit){
 const {box,quad,rod,ring,put,glow,light,shadow,lit,label,mount,batch,
   metal,ink,white,silver,amber,ceramic,haloMap,starMat,moonMat,stripes,tiles}=kit
 const {plan,pads,bridges}=lab
 const rig=group(),deck=group()
 root.add(rig);rig.add(deck)
 const accent=lit(plan.color),hex='#'+accent.color.getHexString()
 const tag=(s,size=140,color=hex)=>label(s,color,size,true,'#0c1a20')
 const title=number(level)+'   /   '+names[level-1].toUpperCase()
 light(plan.color,82,16,-2,5,-4,rig)
 light(0xffecd5,68,16,2,6,6,rig)
 light(plan.color,46,13,0,-2,0,rig)
 for(const side of [-1,1]){
  const end=put(group(),0,0,side*11,deck)
  if(side>0)end.rotation.y=PI
  quad(tag('AXIOM   /   '+number(level),125),0,8.91,.18,4,.74,end)
  if(!plan.eye||side>0)quad(label(number(level),'#24373b',246),0,6,.1,11,3.36,end)
  if(side>0){
   const x=plan.sequence?-1.4:0
   quad(label(plan.poster[0],'#e4eeed',155),x,2.42,.15,5.85,1.23,end)
   quad(label(plan.poster[1],hex,82,true),x,1.64,.15,5.35,1.3,end)
  }
  const wall=put(group(),side*6.99,0,0,deck)
  wall.rotation.y=-side*PI/2
  for(const y of [4.5,7.42])box(accent,0,y,.43,11,.046,.04,wall)
  for(const x of [-7.95,7.95]){
   // Backlit server bays flank the observation gallery.
   box(ink,x,6,.09,3.7,3.04,.22,wall)
   for(let k=0;k<12;k++){
    const y=4.73+k*.23
    box(metal,x,y,.24,3.5,.15,.16,wall)
    box(k%3?accent:white,x-1.5,y,.34,.22,.068,.025,wall)
    const len=.1+1.55*(.5+.5*Math.sin(k*11+level+x))
    box(accent,x+1.5-len/2,y,.34,len,.035,.025,wall)
   }
  }
  quad(tag(title,95),0,6,.47,6.5,.92,wall)
  for(let z=-9;z<=9;z+=3){
   box(metal,side*6.7,-3.5,z,.36,6,.48,deck)
   box(accent,side*6.45,-3.5,z,.06,6,.16,deck)
  }
 }
 box(lit(0x081318),0,-6,0,14,.1,22,deck)
 for(let x=-6;x<=6;x+=2){
  rod(metal,x,-4.5,0,.22,22,deck,'z')
  box(accent,x,-4.25,0,.08,.08,22,deck)
  for(let z=-9;z<11;z+=4)glow(plan.color,x,-3.6,z,5,5,deck,.48)
 }
 for(const [id,{bounds,panel}] of Object.entries(plan.islands)){
  const [l,r,f,b]=bounds,w=r-l,d=b-f,x=(l+r)/2,z=(f+b)/2
  const nx=Math.round(w/2),nz=Math.round(d/2)
  box(ink,x,-1.88,z,w,3.75,d,deck)
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
   quad(tiles[(i+j)%2],l+(i+.5)*w/nx,0,f+(j+.5)*d/nz,w/nx,d/nz,deck,-PI/2)
  for(const [px,pz,a,width] of [[l,z,PI/2,d],[r,z,-PI/2,d],[x,f,0,w],[x,b,PI,w]]){
   if(Math.abs(px)===7||Math.abs(pz)===11)continue
   const edge=put(group(),px,0,pz,deck)
   edge.rotation.y=a
   quad(stripes,0,.012,.13,width,.26,edge,-PI/2)
   box(metal,0,-.16,0,width,.3,.12,edge)
   box(accent,0,-.11,-.08,width,.06,.05,edge)
   for(let i=.38;i<width;i+=1.65){
    box(metal,i-width/2,-1.97,-.04,.2,3.45,.19,edge)
    box(accent,i-width/2,-.7,-.15,.08,.6,.035,edge)
   }
  }
  if(panel){
   const [wall,offset,sign]=panel
   const [px,pz,a]=panelPose[wall](offset)
   mount(deck,px,pz,a,id,id+'   /   '+sign)
   const marker=put(group(),px,0,pz,deck)
   marker.rotation.y=a
   for(const side of [-1,1])box(accent,1.78*side,2,.09,.058,3.8,.07,marker)
   quad(label(sign,hex,156,true),0,.018,1.13,2.76,.6,marker,-PI/2)
  }
 }
 for(const pad of pads){
  const {x,z,kind,name}=pad
  const top=pad.top=put(group(),x,0,z,rig)
  const state=pad.light=lit(0xff7739)
  shadow(x,.02,z,4.3,4.3,deck)
  rod(ink,x,.055,z,1.33,.11,deck,'y',48)
  ring(silver,1.29,.034,x,.11,z,deck,PI/2)
  rod(metal,0,.126,0,1.2,.155,top,'y',48)
  rod(ink,0,.207,0,.96,.012,top,'y',48)
  ring(state,1.08,.061,0,.207,0,top,PI/2)
  ring(state,.86,.018,0,.216,0,top,PI/2)
  const icon=kind==='star'?starMat:kind==='moon'?moonMat:label(kind==='mass'?'1 KG':'OFF','#ffffff',215)
  quad(icon,0,.224,0,1.24,kind==='star'||kind==='moon'?1.24:.69,top,-PI/2)
  const sign=tag(name,165,'#fff2db')
  for(const side of [-1,1]){
   quad(sign,x,.028,z+side*1.56,2.47,.44,deck,-PI/2).rotateZ(side<0?PI:0)
   // Narrow indicator fins remain visible behind a seated cube.
   box(state,x+side*1.2,.16,z,.085,.22,.49,deck)
  }
 }
 for(const bridge of bridges){
  const [l,r,f,b]=bridge.bounds,x=(l+r)/2,z=(f+b)/2,d=b-f
  const span=bridge.mesh=put(group(),x,0,z,rig)
  const lamp=bridge.lamp=lit(0xff8941)
  const text=bridge.link?bridge.link.split('').join(' + '):'BOTH PADS'
  const plaque=tag(text,156,'#ffdfad')
  for(const side of [-1,1]){
   const post=put(group(),x,0,z+side*d/2,deck)
   if(side<0)post.rotation.y=PI
   box(ink,0,.02,0,3.12,.055,.37,post)
   quad(plaque,0,.058,.02,2,.34,post,-PI/2)
   for(const j of [-1,1]){
    box(metal,j*1.49,.19,0,.16,.39,.38,post)
    box(lamp,j*1.49,.4,0,.15,.046,.36,post)
   }
  }
  box(ink,0,-.078,0,3.04,.15,d,span)
  for(let i=0;i<12;i++){
   const pz=(i-5.5)*d/12
   box(metal,0,-.01,pz,2.98,.05,d/12-.03,span)
   for(const j of [-1,1])box(lamp,j*1.33,.021,pz,.18,.03,d/12-.06,span)
  }
  for(const side of [-1,1])box(lamp,side*1.5,0,0,.046,.08,d,span)
  quad(plaque,0,.026,0,2.1,.55,span,-PI/2)
  span.visible=false
  batch(span)
 }
 if(plan.eye){
  const eye=lab.eye=put(group(),0,5.85,-10.47,rig)
  lab.iris=put(group(),0,0,.43,eye)
  lab.eyeLight=lit(0xff6846)
  for(const [r,depth,mat] of [[1.72,.02,ink],[1.51,.13,metal],[1.38,.23,ink],[1,.31,silver]])
   rod(mat,0,0,depth,r,.11,eye,'z',64)
  for(let i=0;i<36;i++){
   const a=i*PI/18
   box(i%3?metal:accent,1.56*Math.cos(a),1.56*Math.sin(a),.21,.15,.045,.04,eye).rotation.z=a
  }
  ring(lab.eyeLight,1.24,.075,0,0,.3,eye)
  rod(ink,0,0,0,.64,.09,lab.iris,'z',64)
  ring(lab.eyeLight,.48,.08,0,0,.07,lab.iris)
  rod(white,.18,.18,.09,.115,.01,lab.iris,'z')
  glow(plan.color,0,0,.16,3,3,lab.iris,.35)
  for(const side of [-1,1]){
   for(const y of [-.18,.18])rod(metal,side*4,y,.04,.09,5,eye,'x')
   quad(tag(side===1?'REC  ●':'AUDIT',128),side*3,0,.27,2,.58,eye)
  }
 }
 batch(deck)
 // Shared surface materials and textures belong to the renderer.
 const shared=new Set([metal,ink,white,silver,amber,starMat,moonMat,stripes,ceramic,...tiles])
 lab.dispose=()=>{
  rig.removeFromParent()
  const materials=new Set(),geometries=new Set()
  rig.traverse(o=>{
   if(o.isMesh)geometries.add(o.geometry)
   if(o.material&&!shared.has(o.material))materials.add(o.material)
  })
  for(const geo of geometries)geo.dispose()
  for(const mat of materials){
   if(mat.map&&mat.map!==haloMap)mat.map.dispose()
   mat.dispose()
  }
 }
}
