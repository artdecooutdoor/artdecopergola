import {ral,ralColors,finishLabel} from './ral.js';

// Reference luminance on the dark and light frame renders, in sRGB.
const anchors = {
  'lift-sliding-doors':[50,205], 'sliding-glass-doors':[49,197],
  'vertiglass-window':[66,206], 'sun-room-systems':[80,177],
  alto:[59,158], baritone:[58,189], soprano:[64,190], tenor:[54,182]
};
const luminance=(p,i)=>.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];
async function pixels(src) {
  const img=new Image();
  img.src=src;
  await img.decode();
  const canvas=document.createElement('canvas');
  canvas.width=Math.min(1080,img.naturalWidth);
  canvas.height=Math.round(canvas.width*img.naturalHeight/img.naturalWidth);
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return ctx.getImageData(0,0,canvas.width,canvas.height);
}
function shade(base,light,model,code){
  const rgb=ral[code].slice(1).match(/../g).map(x=>parseInt(x,16));
  const out=new ImageData(base.width,base.height);
  const a=base.data,b=light?.data,p=out.data;
  p.set(a);
  const mid=code==='1013'?213:code==='9016'?227:70;
  const [low,high]=anchors[model]||[];
  const glassRoof=model==='sun-room-systems';
  const t=b?Math.max(0,Math.min(1,(luminance(rgb,0)-low)/(high-low))):0;
  for(let i=0;i<a.length;i+=4){
    if(!a[i+3])continue;
    const v=luminance(a,i);
    if(!b){
      // Louvered roof: neutralize the LED cast, retaining white highlights.
      const weight=v<mid?v/mid:Math.max(0,1-(v-mid)/(mid===70?75:255-mid));
      for(let j=0;j<3;j++)p[i+j]=v+(rgb[j]-mid)*weight;
      continue;
    }
    // The two source views share the same glass, hardware and background.
    // Blend only where their frame finishes differ, retaining local shading.
    const w=luminance(b,i);
    // The winter garden has different exposure in its white and black views.
    const mask=Math.min(1,glassRoof?(w-v-60)/28:(w-v-12)/42);
    if(glassRoof)for(let j=0;j<3;j++)p[i+j]=(a[i+j]+b[i+j])/2;
    if(mask<=0)continue;
    const relief=.55*((v-low)*(1-t)+(w-high)*t);
    for(let j=0;j<3;j++)p[i+j]=p[i+j]*(1-mask)+(rgb[j]+relief)*mask;
  }
  const canvas=document.createElement('canvas');
  canvas.width=out.width;canvas.height=out.height;
  canvas.getContext('2d').putImageData(out,0,0);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Preview unavailable'))));
}
export function finishPreview(img){
  let source,pair,request,previous;
  return async (folder,code)=>{
    const key=folder+code;
    if(request===key)return;
    request=key;
    const model=folder.split('/').at(-1);
    const path=c=>folder+'/RAL'+c+'.webp';
    const single=model==='retractable-louvered-roof';
    const first=path(single?(['9016','1013'].includes(code)?code:'8014'):'9005');
    img.style.opacity='0';
    try{
      if(first!==source){
        source=first;
        pair=Promise.all([pixels(first),single?null:pixels(path('9016'))]);
      }
      const [dark,light]=await pair;
      if(request!==key)return;
      const result=await shade(dark,light,model,code);
      if(request!==key)return;
      if(previous)URL.revokeObjectURL(previous);
      previous=URL.createObjectURL(result);
      img.src=previous;
      img.dataset.finish=code;
    }catch{
      if(request!==key)return;
      source=request=null;
      delete img.dataset.finish;
      img.src=path(code);
    }
    img.classList.add('loaded');
    img.style.opacity='1';
  };
}
export function finishBadge(code,language){
  const badge=document.createElement('span');
  badge.className='finish-badge';
  const dot=document.createElement('span');
  dot.setAttribute('aria-hidden','true');
  dot.style.cssText='display:inline-block;width:1.1em;height:1.1em;vertical-align:middle;border:1px solid #0002;border-radius:50%;margin-right:.45em';
  dot.style.backgroundColor=ral[code];
  badge.append(dot,finishLabel(code,language));
  return badge;
}
export function mountFinishes(img,swatches,label,folder){
  const show=finishPreview(img);
  let selected=ralColors[0].code;
  function update(){
    for(const btn of swatches.children){
      const active=btn.dataset.ral===selected;
      btn.classList.toggle('selected',active);
      btn.setAttribute('aria-pressed',String(active));
    }
    label.textContent=finishLabel(selected,document.documentElement.lang);
    img.alt=label.textContent;
    show(folder,selected);
  }
  swatches.replaceChildren();
  for(const c of ralColors){
    const btn=document.createElement('button');
    btn.title=finishLabel(c.code,document.documentElement.lang);btn.setAttribute('aria-label',btn.title);
    btn.type='button';btn.className='co-swatch';btn.dataset.ral=c.code;
    Object.assign(btn.style,{backgroundColor:c.hex,borderColor:c.border,color:c.text});
    const span=document.createElement('span');
    span.className='co-swatch-label';span.textContent='RAL '+c.code;
    btn.append(span);
    btn.onclick=()=>{selected=c.code;update()};
    swatches.append(btn);
  }
  update();
  return next=>{folder=next;update()};
}
