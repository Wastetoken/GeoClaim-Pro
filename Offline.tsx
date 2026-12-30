import React,{useEffect,useState} from 'react';
import L from 'leaflet';

const storage='geoclaim-field-v1',key='geoclaim.trips.1';
type Area={id:string,lat:number,lng:number,zoom:number,name:string,relief:boolean,bounds:number[][]};
function read():Area[]{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
export function startArea(){
 const a=read()[0];
 return a&&!navigator.onLine ? a:null;
}
async function putFile(cache:Cache,path:string){
 if(await cache.match(path))return;
 const response=await fetch(path,{signal:AbortSignal.timeout(30000)});
 if(!response.ok||response.headers.get('content-type')?.includes('text/html'))throw Error('File unavailable');
 const data=await response.blob();
 if(path.endsWith('.bin'))await new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))).json();
 if(path.endsWith('.json'))JSON.parse(await data.text());
 await cache.put(path,new Response(data));
}
// Terrarium RGB tiles encode heights in metres. Shade the cached area locally.
async function shade(cache:Cache,id:string,x:number,y:number){
 const c=document.createElement('canvas');c.width=c.height=768;
 const g=c.getContext('2d',{willReadFrequently:true})!;
 for(let j=0;j<3;j++){
  await Promise.all([0,1,2].map(async i=>{
   const r=await fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/'+(x+i)+'/'+(y+j)+'.png',{signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error();
   const tile=await createImageBitmap(await r.blob());
   g.drawImage(tile,i*256,j*256);tile.close();
  }));
 }
 const image=g.getImageData(0,0,768,768),p=image.data;
 const h=new Float32Array(768*768);
 for(let n=0;n<h.length;n++)h[n]=p[n*4]*256+p[n*4+1]+p[n*4+2]/256-32768;
 for(let n=0;n<h.length;n++){
  const slope=(h[n%768===767?n:n+1]-h[n%768===0?n:n-1]+h[Math.min(n+768,h.length-1)]-h[Math.max(n-768,0)])/100;
  const light=1+Math.tanh(slope)*.63;
  const rock=Math.min(1,Math.max(0,h[n]/4000));
  p[n*4]=(67+rock*105)*light;p[n*4+1]=(101+rock*59)*light;p[n*4+2]=(95+rock*43)*light;p[n*4+3]=255;
 }
 g.putImageData(image,0,0);
 const blob=await new Promise<Blob>((ok,fail)=>c.toBlob(b=>b?ok(b):fail()));
 await cache.put(id,new Response(blob));
}
export default function Offline({map,close,online}:{map:any,close:()=>void,online:boolean}){
 const [areas,update]=useState(read),[preview,view]=useState<Area|null>(()=>startArea());
 const [message,say]=useState(''),[busy,work]=useState(false);
 useEffect(()=>{
  if(!preview||!preview.relief)return;
  let layer:any,url='',active=true;
  caches.open(storage).then(c=>c.match(preview.id)).then(async r=>{
   const blob=await r?.blob();
   if(!active||!blob)return;
   url=URL.createObjectURL(blob);
   layer=L.imageOverlay(url,preview.bounds,{zIndex:5,attribution:'Shaded relief · AWS Terrain Tiles'}).addTo(map.current);
  });
  return ()=>{active=false;layer?.remove();if(url)URL.revokeObjectURL(url)};
 },[preview]);
 useEffect(()=>{if(!online&&areas.length){
  const a=areas.find(v=>L.latLngBounds(v.bounds).contains(map.current.getCenter()));
  if(a)view(a);
 }},[online]);
 async function prepare(history=false){
  if(!navigator.serviceWorker?.controller||!window.caches)return say('Offline mode needs HTTPS and a finished install. Reload online and try again.');
  const m=map.current,{lat,lng}=m.getCenter();
  if(!history&&(Math.abs(lat)>84||Math.abs(lng)>179.6))return say('Move away from the map edge.');
  work(true);say('Saving…');
  try{
   const cache=await caches.open(storage);
   if(history){
    for(const file of ['districts','publications','maps','lore','sanborn'])await putFile(cache,'/history/'+file+'.json');
    const entries=await (await cache.match('/history/districts.json'))!.json();
    for(const [i,r] of entries.entries()){
      say('Saving newspaper '+(i+1)+' of '+entries.length);await putFile(cache,r.ocr);await putFile(cache,r.pdf);
    }
    say('Collection, scans and lore saved. Live searches need internet.');return;
   }
   const center=m.project([lat,lng],11);
   const x=Math.floor(center.x/256)-1,y=Math.floor(center.y/256)-1;
   const nw=m.unproject([x*256,y*256],11),se=m.unproject([(x+3)*256,(y+3)*256],11);
   const bounds=[[se.lat,nw.lng],[nw.lat,se.lng]];
   const id='/field-relief/'+x+'-'+y;
   const cells=await (await fetch('/regions/index.json')).json();
   for(const [a,b] of cells){
    if(L.latLngBounds(bounds).pad(.6).intersects([[b,a],[b+4,a+4]]))await putFile(cache,'/regions/'+a+'_'+b+'.bin');
   }
   let relief=!!await cache.match(id);
   if(!relief){
    say('Preparing shaded terrain…');
    try{await shade(cache,id,x,y);relief=true}catch{relief=false}
   }
   const area={lat,lng,bounds,zoom:Math.max(m.getZoom(),13),id,relief,name:lat.toFixed(4)+', '+lng.toFixed(4)};
   const list=[area,...areas.filter(v=>v.id!==id)];
   localStorage.setItem(key,JSON.stringify(list));update(list);view(area);
   m.setView([lat,lng],area.zoom);
   say(relief?'Saved localities and relief. Verify in airplane mode.':'Localities saved. Relief unavailable. Retry online.');
  }catch{say('Save incomplete. Check signal and storage, then retry.')}finally{work(false)}
 }
 async function clear(){
  if(!confirm('Clear all offline areas and scans? Saved pins and notes will stay.'))return;
  await caches.delete(storage);localStorage.removeItem(key);update([]);view(null);say('Offline downloads removed.');
 }
 return <><strong>Offline trips</strong>
 <button disabled={busy||!online} onClick={()=>prepare()}>Save area around center</button>
 <button disabled={busy||!online} onClick={()=>prepare(true)}>Save history · 15 MB</button>
 <p role="status">{message}</p>
 {areas.map(a=><button key={a.id} onClick={()=>{view(a);map.current.setView([a.lat,a.lng],a.zoom);close()}}>{a.name} · {a.relief?'Relief':'Points only'}</button>)}
 {preview&&<button onClick={()=>view(null)}>Hide saved relief</button>}
 <small>Limited area, no streets or satellite. Open a saved area before heading out.</small>
 <button disabled={busy} onClick={clear}>Clear offline downloads</button></>
}
