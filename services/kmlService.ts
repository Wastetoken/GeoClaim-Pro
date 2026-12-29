
import { MineLocation, LocalityType, CoordStatus } from '../types';


const detectType = (name: string, desc: string): LocalityType => {
  const full = (name + desc).toLowerCase();
  
  // Specific data source detection
  if (full.includes('mindat')) return 'mine';
  if (full.includes('paleobiodb') || full.includes('pbdb')) return 'paleobiodb';
  
  // General feature detection
  if (full.includes('mine') || full.includes('prospect') || full.includes('quarry') || full.includes('shaft')) return 'mine';
  if (full.includes('museum')) return 'museum';
  if (full.includes('settlement') || full.includes('town')) return 'settlement';
  if (full.includes('park') || full.includes('reserve') || full.includes('forest')) return 'protected';
  if (full.includes('meteorite')) return 'meteorite';
  if (full.includes('erratic')) return 'erratic';
  if (full.includes('formation') || full.includes('outcrop') || full.includes('unit')) return 'geology';
  if (full.includes('mountain') || full.includes('peak') || full.includes('ridge')) return 'geography';
  
  return 'other';
};

const detectMiningInfo = (name: string, desc: string) => {
  const full = (name + desc).toLowerCase();
  let method = "Not Specified";
  let deposit = "In Situ Locality";

  if (full.includes('placer') || full.includes('alluvial') || full.includes('gravel')) {
    deposit = "Placer/Alluvial";
    method = "Sluicing/Panning/Dredging";
  } else if (full.includes('shaft') || full.includes('lode') || full.includes('vein')) {
    deposit = "Lode/Vein";
    method = "Hardrock/Underground";
  } else if (full.includes('pit') || full.includes('quarry') || full.includes('surface')) {
    method = "Open-Pit/Quarry";
    deposit = "Bulk Surface Deposit";
  }
  return { method, deposit };
};

type Cell = [number,number,number,number,number];
type Row = [number,number,string,string];
let catalog: Promise<Cell[]> | undefined;
const cache = new Map<string,Row[]>();
async function get(path:string,signal?:AbortSignal){
  const r=await fetch('/regions/'+path,{signal});
  if(!r.ok) throw Error('Region unavailable');
  return r;
}
export async function region(map:any,signal:AbortSignal){
  catalog ??= get('index.json').then(r=>r.json()).catch(e=>{catalog=undefined;throw e});
  const cells=await catalog;
  const bounds=map.getBounds().pad(.05);
  const shift=(x:number)=>360*Math.round((bounds.getCenter().lng-x)/360);
  const visible=cells.filter(([x,y])=>bounds.intersects([[y,x+shift(x+2)],[y+4,x+4+shift(x+2)]]));
  const sites:MineLocation[]=[];
  if(map.getZoom()<7 || visible.length>32) return {sites, overview:visible.map(([x,y,n,a,b])=>({n,x:a+shift(a),y:b}))};
  await Promise.all(visible.map(async ([x,y])=>{
    const key=x+'_'+y+'.bin';
    let rows=cache.get(key);
    if(!rows){
      const r=await get(key,signal);
      rows=await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).json() as Row[];
      if(cache.size>=12) cache.delete(cache.keys().next().value!);
      cache.set(key,rows);
    }
    rows.forEach(([lng,lat,name,description],i)=>{
      lng+=shift(lng);
      if(!bounds.contains([lat,lng]))return;
      const {method,deposit}=detectMiningInfo(name,description);
      sites.push({id:key+':'+i,name,description,coordinates:{lat,lng},type:detectType(name,description),status:'direct',miningMethod:method,depositType:deposit});
    });
  }));
  return {sites,overview:[]};
}
