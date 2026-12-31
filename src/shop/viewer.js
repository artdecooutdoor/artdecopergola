import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {ral} from '../config/ral.js';

export function createViewer(canvas){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,120);
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const orbit=new OrbitControls(camera,canvas);
 orbit.enablePan=false;orbit.maxPolarAngle=Math.PI*.49;orbit.minPolarAngle=.08;
 orbit.enableZoom=false;
 const sun=new T.DirectionalLight(0xfff6df,2.15);
 sun.position.set(5,9,4);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:30});
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.012;
 scene.add(sun,new T.HemisphereLight(0xffffff,0xd7d6c8,1.8));
 const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.16}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const group=new T.Group();scene.add(group);
 const cube=new T.BoxGeometry(),mats=new Map();
 function mat(color,glow=false){
  const id=color+':'+glow;
  if(!mats.has(id))mats.set(id,new T.MeshStandardMaterial({color,metalness:.22,roughness:.68,emissive:glow?0xffdda0:0,emissiveIntensity:1.7}));
  return mats.get(id);
 }
 function box(w,h,d,x,y,z,m){
  const mesh=new T.Mesh(cube,m);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;
 }
 let radius=4,center=1.28;
 const pins=[...document.querySelectorAll('[data-pin]')];
 const points=pins.map(()=>new T.Vector3());
 function draw(){
  renderer.render(scene,camera);
  const placed=[];
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const projected=points.map((point,i)=>({i,v:point.clone().project(camera)})).sort((a,b)=>a.v.z-b.v.z);
  for(const {i,v} of projected){
   const pin=pins[i],x=(1+v.x)*w/2,y=(1-v.y)*h/2;
   pin.hidden=x<16||x>w-16||y<16||y>h-16||v.z>1||v.z<0||placed.some(([a,b])=>Math.hypot(x-a,y-b)<34);
   if(pin.hidden)continue;
   placed.push([x,y]);
   pin.style.left=x+'px';pin.style.top=y+'px';
  }
 }
 function fit(){
  const a=canvas.clientWidth,b=canvas.clientHeight;
  if(!a||!b)return;
  renderer.setSize(a,b,false);camera.aspect=a/b;camera.updateProjectionMatrix();
  const dist=radius*3.9/Math.min(1,camera.aspect);
  orbit.minDistance=dist*.5;orbit.maxDistance=dist*1.7;
  camera.position.sub(orbit.target).setLength(dist).add(orbit.target);orbit.update();draw()
 }
 function reset(){orbit.target.set(0,center,0);camera.position.set(5,center+4.42,7);fit()}
 orbit.addEventListener('change',draw);
 new ResizeObserver(fit).observe(canvas.parentElement);
 reset();
 for(const btn of document.querySelectorAll('[data-view]'))btn.onclick=()=>{
  if(btn.dataset.view==='reset')return reset();
  camera.position.sub(orbit.target).multiplyScalar(btn.dataset.view==='in'?.82:1.22).add(orbit.target);orbit.update()
 };
 canvas.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();const v=camera.position.clone().sub(orbit.target);
  if(e.key==='ArrowUp'||e.key==='ArrowDown')v.y+=e.key==='ArrowUp'?1:-1;
  else v.applyAxisAngle(new T.Vector3(0,1,0),e.key==='ArrowLeft'?-.18:.18);
  camera.position.copy(v.add(orbit.target));orbit.update()
 };
 return (p,open)=>{
  group.clear();
  const s=p.unit==='ft'?.3048:1,w=p.width*s,d=p.depth*s,h=p.height*s+.1225;
  const legs=[p.height,...(p.posts||Array(3).fill(p.height))].map(v=>v*s);
  const maxLeg=Math.max(...legs);
  floor.visible=!p.posts;
  const mid=h+.1225-(maxLeg+.245)/2;
  camera.position.y+=mid-center;center=mid;orbit.target.y=center;
  const frame=mat(ral[p.color]),led=mat('#fff3cd',true),roof=mat('#e6e2d7'),seal=mat('#383f3c');
  const r=Math.hypot(w/2,d/2,(maxLeg+.245)/2);
  for(const side of [-1,1]){
   const x=side*(w/2-.075),z=side*(d/2-.075);
   for(const sign of [-1,1]){
    const z0=z*sign;
    const leg=legs[(z0>0?0:2)+(x>0?1:0)],base=h-.1225-leg;
    points[(z0>0?0:2)+(x>0?1:0)].set(x,base+leg*.52,z0);
    box(.15,leg,.15,x,base+leg/2,z0,frame);
    box(.19,.05,.19,x,base+.025,z0,frame);
    box(.158,.022,.158,x,base+.08,z0,seal);
   }
   box(w,.245,.15,0,h,z,frame);box(.15,.245,d-.3,x,h,0,frame);
   box(w,.013,.155,0,h+.105,z,frame);box(.155,.013,d-.3,x,h+.105,0,frame);
   if(p.light){
    box(w-.3,.024,.032,0,h-.124,z,led);box(.032,.024,d-.3,x,h-.124,0,led);
    box(w-.3,.018,.015,0,h-.09,z-side*.08,led);
    box(.015,.018,d-.3,x-side*.08,h-.09,0,led);
   }
  }
  const blades=p.model==='louvered-pergola',n=Math.ceil((d-.32)/(blades?.18:.46)),gap=(d-.32)/n;
  for(let i=0;i<n;i++){
   if(blades){
    const z=-d/2+.16+(i+.5)*gap;
    const b=box(w-.31,.033,gap*.985,0,h+.034,z,roof);
    b.rotation.x=-open*1.38;
   }else{
    const run=gap*(1-open*.84),z=-d/2+.16+i*run;
    box(w-.31,.045,.045,0,h,z,frame);
    const drop=.027+open*.17;
    for(const sign of [-1,1]){
     const panel=box(w-.32,.012,Math.hypot(run/2,drop),0,h-drop/2,z+run*(.5+sign*.25),roof);
     panel.rotation.x=-sign*Math.atan2(drop,run/2);
    }
   }
  }
  if(p.zip){
   const mesh=mat('#62675f');mesh.transparent=true;mesh.opacity=.65;
   box(w-.3,h*.72,.015,0,h*.59,d/2-.09,mesh);
   box(w-.3,.048,.055,0,h*.23,d/2-.09,frame);
   box(w-.3,.1,.11,0,h-.17,d/2-.09,frame);
  }
  if(p.glass){
   const glass=mat('#9bc6cf');glass.transparent=true;glass.opacity=.29;
   for(const side of [-1,1]){
    const x=side*(w/2-.07);
    for(let i=0;i<4;i++){
     const step=(d-.3)/4,z=-d/2+.15+(i+.5)*step;
     box(.014,h-.16,step-.012,x,(h-.14)/2,z,glass);
     box(.025,h-.13,.017,x,(h-.13)/2,z-step/2,frame);
    }
    box(.1,.05,d-.3,x,.025,0,frame);
   }
  }
  if(Math.abs(radius-r)>.001){radius=r;fit()}else draw();
 }
}
