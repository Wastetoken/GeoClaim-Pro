import React,{useEffect,useState,useRef} from 'react';
import L from 'leaflet';
import states from './states.json';
import './history.css';
const base='https://historical1.arcgis.com/arcgis/rest/services/USGS_Historical_Topographic_Maps/ImageServer';
const key='geoclaim.history.v1';
const year=new Date().getFullYear();
type RecordItem={body?:string,tags?:string[],title:string,source:string,url:string,date:string,kind:string,excerpt:string,term?:string,pdf?:string,image?:string,ocr?:string,area?:string,state?:string,lat?:number,lng?:number,language?:string};
const lore:RecordItem[]=[
 {title:'The Lost Dutchman gold mine',source:'Arizona State Parks',state:'AZ',area:'Superstition Mountains',lat:33.46,lng:-111.48,kind:'Folklore',date:'',url:'https://azstateparks.com/lost-dutchman/explore/park-history',excerpt:'The park takes its name from a story of a hidden gold mine. The marker represents the park. The tale does not establish a mine location.'},
 {title:'Who paid for Scotty’s Castle?',source:'National Park Service',state:'CA',area:'Death Valley',lat:37.03,lng:-117.34,kind:'Disputed account',date:'',url:'https://www.nps.gov/deva/learn/historyculture/scottys-castle.htm',excerpt:'Death Valley Scotty credited secret mines for the castle. The park history identifies Albert Johnson as its financial backer.'},
 {title:'First stories of the Tower',source:'National Park Service',state:'WY',area:'Devils Tower',lat:44.59,lng:-104.71,kind:'Oral tradition',date:'',url:'https://www.nps.gov/deto/learn/historyculture/first-stories.htm',excerpt:'The park presents distinct Indigenous accounts of this sacred landscape, including a Kiowa account. Follow the source to read each tradition in context.'}
];
function highlight(text:string,word=''){
 const i=word?text.toLowerCase().indexOf(word.toLowerCase()):-1;
 return i<0?text:<>{text.slice(0,i)}<mark>{text.slice(i,i+word.length)}</mark>{text.slice(i+word.length)}</>;
}
function Reader({item,back}:{item:RecordItem,back:()=>void}){
 const [text,set]=useState(item.body||item.excerpt),[term,find]=useState(item.term||''),[zoom,scale]=useState(100);
 useEffect(()=>{if(item.ocr)fetch(item.ocr).then(r=>r.text()).then(set).catch(()=>set(item.excerpt))},[item]);
 const i=text.toLowerCase().indexOf(term.toLowerCase());
 return <><button onClick={back}>← Results</button><h2>{item.title}</h2>{item.source} · {item.date||'Undated'} · <a target="_blank" rel="noreferrer" href={item.url}>Original record ↗</a>
 <div className="histrow"><input aria-label="Find in text" placeholder="Find in text" value={term} onChange={e=>find(e.target.value)}/>{item.pdf&&<a href={item.pdf} target="_blank" rel="noreferrer">Open PDF ↗</a>}</div>
 <p>{i<0?'No match in available text':highlight(text.slice(Math.max(i-160,0),i+360),term)}</p>
 {item.body&&<pre>{highlight(text,term)}</pre>}
 {item.pdf?<iframe title="Newspaper scan" src={item.pdf}/>:item.image?<><input type="range" aria-label="Scan zoom" min="100" max="400" value={zoom} onChange={e=>scale(+e.target.value)}/><div style={{overflow:'auto',maxHeight:'56vh'}}><img alt="Archive preview" style={{maxWidth:'none',width:zoom+'%'}} src={item.image}/></div></>:null}
 {item.ocr&&<details><summary>Full page OCR · may contain errors</summary><pre>{highlight(text,term)}</pre></details>}</>
}
export default function History({map,selected,closeSite}:{map:any,selected:any,closeSite:()=>void}){
 const [open,show]=useState(false),[tab,choose]=useState('Collection'),[q,query]=useState(''),[state,region]=useState(''),[src,source]=useState('Books');
 const [until,cut]=useState(year),[local,fill]=useState<RecordItem[]>([]),[live,receive]=useState<RecordItem[]>([]);
 const [stories,books]=useState<RecordItem[]>([]);
 const [saved,store]=useState<RecordItem[]>(()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}});
 const [reader,read]=useState<RecordItem|null>(null),[msg,say]=useState(''),[markers,pins]=useState(false);
 const [caps,capitals]=useState<any>({}),[sheets,rows]=useState<any[]>([]),[sheet,apply]=useState<any>(null),[opacity,fade]=useState(.75);
 const [point,at]=useState<any>(null),[area,limit]=useState(false),[fault,warn]=useState(false);
 const [count,more]=useState(20);
 useEffect(()=>more(20),[q,state,tab,until,area]);
 const serial=useRef(0);
 useEffect(()=>{
  if(!open||local.length)return;
  Promise.all(['districts','publications','maps','sanborn','lore'].map(n=>fetch('/history/'+n+'.json').then(r=>r.json()))).then(([a,b,c,d,e])=>{books(e);fill([...a,...d,...b]);capitals(c)}).catch(()=>say('Local archive could not load.'));
 },[open]);
 function begin(){
  show(true);read(null);say('');at(selected?.coordinates||map.current.getCenter());
  if(selected){query(selected.name.split(',')[0]);choose('Search');region(Object.keys(states).find(k=>selected.name.includes(states[k]))||'');receive([])}
 }
 function move(p:any){
  closeSite();map.current.setView([p.lat,p.lng],13);show(false);
 }
 function save(next:RecordItem[]){
  try{localStorage.setItem(key,JSON.stringify(next));store(next)}catch{say('Unable to save. Check browser storage.')}
 }
 function add(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();const data=new FormData(e.currentTarget);
  const value=(k:string)=>String(data.get(k)||'').trim();
  if(!/^https?:\/\//i.test(value('url')))return say('Include a public source URL.');
  save([{title:value('title'),source:'Personal research',excerpt:value('excerpt'),url:value('url'),kind:value('kind'),state,date:value('date'),lat:point.lat,lng:point.lng},...saved]);
  choose('Saved');query('');cut(year);limit(false);say('');
 }
 useEffect(()=>{
  if(!markers)return;
  const group=L.layerGroup().addTo(map.current);
  const seen=new Set<string>();
  for(const r of [...lore,...local,...saved]){
   if(r.lat==null||r.lng==null||r.date&&+r.date.slice(0,4)>until)continue;
   const pos=r.lat+','+r.lng;if(seen.has(pos))continue;seen.add(pos);
   const label=document.createElement('span');label.textContent=r.area||r.title;
   L.marker([r.lat,r.lng],{zIndexOffset:2000,icon:L.divIcon({className:'historyPin',html:'<i class="fa-solid fa-book-open"></i>',iconSize:[32,32]})}).bindTooltip(label).on('click',()=>{
    closeSite();at(r);region('');limit(false);query(r.area||r.title);choose(lore.includes(r)?'Lore':saved.includes(r)?'Saved':'Collection');show(true);read(null);say('');
   }).addTo(group)
  }
  return ()=>{group.remove()};
 },[markers,local,saved,until]);
 useEffect(()=>{
  if(!sheet)return;
  const m=map.current;
  let layer:any;
  function draw(){
   if(layer)layer.remove();
   const bounds=m.getBounds(),size=m.getSize(),ratio=Math.min(2,2000/Math.max(size.x,size.y));
   const params=new URLSearchParams({bbox:bounds.toBBoxString(),bboxSR:'4326',imageSR:'3857',size:Math.round(size.x*ratio)+','+Math.round(size.y*ratio),format:'png32',f:'image',mosaicRule:JSON.stringify({mosaicMethod:'esriMosaicLockRaster',lockRasterIds:[sheet.OBJECTID]})});
   warn(false);
   layer=L.imageOverlay(base+'/exportImage?'+params,bounds,{opacity,attribution:'USGS HTMC via Esri'}).on('error',()=>warn(true)).addTo(m);
  }
  draw();m.on('moveend',draw);return ()=>{m.off('moveend',draw);layer.remove()};
 },[sheet]);
 useEffect(()=>{if(sheet)map.current.eachLayer((l:any)=>{if(l instanceof L.ImageOverlay)l.setOpacity(opacity)})},[opacity]);
 async function load(topo=false){
  const id=++serial.current;
  const search=q.trim()||(src==='Papers'?'mining':(states[state]||'United States')+' mining');
  say('Searching…');receive([]);rows([]);
  const params=new URLSearchParams({geometry:point.lng+','+point.lat,geometryType:'esriGeometryPoint',inSR:'4326',spatialRel:'esriSpatialRelIntersects',outFields:'OBJECTID,Map_Name,Year,Map_Scale,State',returnGeometry:'false',returnFootprints:'false',f:'json'});
  try{
   const response=await fetch(topo?base+'/query?'+params:'/api/history?'+new URLSearchParams({q:search,src,state}));
   if(!response.ok)throw Error();
   const d=await response.json();if(id!==serial.current)return;
   const records=topo?d.features.map((r:any)=>r.attributes):d;
   if(!Array.isArray(records))throw Error();
   if(topo)rows(records);else receive(records);say(records.length?'':'No records returned. Try another term.');
  }catch{if(id===serial.current)say(topo?'Sheet service unavailable. Try a capital below.':'Live archive unavailable. Indexed matches are still shown.')}
 }
 const term=encodeURIComponent(q.trim()||states[state]||'mining');
 const links={'Chronicling America':'https://www.loc.gov/collections/chronicling-america/?dl=page&q=','USGS publications':'https://pubs.usgs.gov/search?q=','National Archives':'https://catalog.archives.gov/search?q=','Internet Archive':'https://archive.org/search?query=','Sanborn maps':'https://www.loc.gov/collections/sanborn-maps/?q=','Historic photographs':'https://www.loc.gov/photos/?q=','Life histories':'https://www.loc.gov/collections/federal-writers-project/?q=','Smithsonian':'https://www.si.edu/search?edan_q=','State & local collections':'https://dp.la/search?q=','David Rumsey maps':'https://www.davidrumsey.com/luna/servlet/view/search?q='};
 const items=React.useMemo(()=>{
  if(!open)return []
  const matches=(r:RecordItem)=>!r.date||!parseInt(r.date)||parseInt(r.date)<=until
  const source=tab==='Saved'?saved:tab==='Lore'?[...lore,...stories]:local
  const words=q.trim().toLowerCase().split(/\s+/)
  const indexed=source.filter(r=>{
    if(!matches(r)||state&&r.state!==state&&!r.tags?.includes(state))return false
    if(area&&(r.lat==null||map.current.distance(point,[r.lat,r.lng])>=80000))return false
    const text=[r.area,r.excerpt,r.title,r.source,r.term,r.body].join(' ').toLowerCase()
    return words.every(w=>text.includes(w))
  }).sort((a,b)=>Number(b.lat!=null)-Number(a.lat!=null)||a.date.localeCompare(b.date))
  return tab==='Search'?[...live.filter(matches),...indexed]:indexed
 },[open,local,live,saved,stories,q,state,until,area,point,tab])
 return <>
 <button aria-label="History" className="histOpen" onClick={begin}><i className="fa-solid fa-landmark"/> History</button>
 {sheet&&<div className="sheetControl">{fault?'Sheet unavailable':(sheet.Year||'Undated')+' · '+sheet.Map_Name} <input aria-label="Map opacity" type="range" min="0" max="1" step=".05" value={opacity} onChange={e=>fade(+e.target.value)}/><button onClick={()=>apply(null)}>Remove</button></div>}
 {open&&<div className="histMask" onClick={()=>show(false)}><section role="dialog" aria-label="Historical research" className="history" onClick={e=>e.stopPropagation()}>
 <header><strong>Historical research</strong><button onClick={()=>show(false)}>Close ×</button></header>
 {reader?<Reader item={reader} back={()=>read(null)}/>:<>
 <div className="histrow tabs">{['Collection','Search','Topo maps','Lore','Saved','Add'].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>{serial.current++;choose(t);say('');if(t!=='Search')query('');receive([]);rows([]);limit(false)}}>{t}</button>)}</div>
 <div className="histrow"><select aria-label="State" value={state} onChange={e=>{region(e.target.value);rows([]);receive([]);say('');serial.current++}}><option value="">All states + DC</option>{Object.entries(states).map(([code,name])=><option key={code} value={code}>{name}</option>)}</select>
 <label><input type="checkbox" checked={markers} onChange={()=>pins(!markers)}/> History pins</label></div>
 {tab!=='Add'&&<label className="histrow">Through {until}<input aria-label="Through year" type="range" min="1750" max={year} value={until} onChange={e=>cut(+e.target.value)}/><button onClick={()=>cut(year)}>All years</button></label>}
 {tab==='Search'&&<><select aria-label="Catalog" value={src} onChange={e=>{serial.current++;source(e.target.value);receive([]);say('')}}>{['Papers','Photos','Maps','Oral histories','Books','Regional'].map((s,i)=><option key={s} value={s}>{['Chronicling America','Library of Congress photos','Library of Congress maps','Federal Writers’ Project','Internet Archive texts','Nebraska Newspapers'][i]}</option>)}</select>
 <p>{src==='Papers'?'State filters publication location.':'State filters the index. Live keyword searches are nationwide.'} Year filters the returned sample. Search terms go to the chosen provider.</p></>}
 {!['Topo maps','Add'].includes(tab)&&<form className="histrow" onSubmit={e=>{e.preventDefault();if(tab==='Search')load()}}><input type="search" placeholder="Filter by district, mine or mineral" value={q} onChange={e=>{query(e.target.value);if(tab==='Search'){serial.current++;receive([]);say('')}}}/>{tab==='Search'?<button>Search live</button>:<label><input type="checkbox" checked={area} onChange={()=>limit(!area)}/> Within 80 km</label>}</form>}
 {tab==='Collection'&&<p>District clippings and maps first, then historical publications by state. Pins indicate towns. Check scans against OCR.</p>}
 {tab==='Lore'&&<p>Includes 265 selections from Skinner’s historic anthology. State filters include text mentions and may match namesakes. These retellings contain period stereotypes. Only the three modern source summaries have area pins.</p>}
 {tab==='Saved'&&<button onClick={()=>{const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));link.download='GeoClaim-research.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)}}>Export saved records</button>}
 {msg&&<p role="status">{msg}</p>}
 {tab==='Add'?<form className="entry" onSubmit={add}><p>Save to this browser at {point.lat.toFixed(4)}, {point.lng.toFixed(4)}. Use a broad location for sensitive sites.</p>
 <input name="title" required placeholder="Story or document title"/><input type="url" name="url" required placeholder="Source URL"/><select name="kind">{['Unverified','Folklore','Oral tradition','Disputed','Documented','Corroborated'].map(t=><option key={t}>{t}</option>)}</select><input type="number" min="1" max={year} placeholder="Year, if known" name="date"/><textarea name="excerpt" required placeholder="Notes and evidence"/><button>Save locally</button></form>:tab==='Topo maps'?<>
 <p>USGS Historical Topographic Map Collection · {point.lat.toFixed(4)}, {point.lng.toFixed(4)}. Choose a sheet to overlay in 2D. Older scans may be misaligned.</p>
 <div className="histrow"><button onClick={()=>load(true)}>Find sheets here</button>{caps[state]&&<button onClick={()=>{serial.current++;at(caps[state]);rows(caps[state].rows);say('')}}>Browse {caps[state].name}</button>}<a href="https://livingatlas.arcgis.com/topoexplorer/" target="_blank" rel="noreferrer">Topo explorer ↗</a></div>
 {sheets.filter(s=>!s.Year||s.Year<=until).sort((a,b)=>a.Year-b.Year).map(s=><button key={s.OBJECTID} className="sheet" onClick={()=>{move(point);apply(s)}}>{s.Year||'Undated'} · {s.Map_Name} · 1:{s.Map_Scale} · #{s.OBJECTID}</button>)}</>:<>
 <p>{items.length} results · {tab==='Search'?'Live matches first, then local index':'Mapped records first'}</p>
 {items.slice(0,count).map((r,i)=><article key={i}><small>{r.kind} · {r.date||'Undated'} · {r.area||r.state||r.source}</small>{r.source==='Internet Archive'&&<img loading="lazy" alt="" className="cover" src={'https://archive.org/services/img/'+r.url.split('/').pop()} onError={e=>e.currentTarget.hidden=true}/>}<h2><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a></h2><p>{highlight(r.excerpt,r.term)}</p><small>{r.source} {r.language}</small>
 <div className="histrow"><button onClick={()=>read(r)}>{r.pdf||r.image?'View scan':'Read'}</button><a target="_blank" rel="noreferrer" href={r.url}>Source ↗</a>
 {r.lat!=null&&<button onClick={()=>move(r)}>Locate</button>}
 {tab==='Saved'?<button onClick={()=>save(saved.filter(s=>s!==r))}>Remove</button>:<button disabled={saved.some(s=>s.url===r.url&&s.title===r.title)} onClick={()=>save([...saved,r])}>{saved.some(s=>s.url===r.url&&s.title===r.title)?'Saved':'Save'}</button>}</div></article>)}
 {items.length>count&&<button onClick={()=>more(count+20)}>Show more</button>}
 {tab==='Search'&&<div className="histrow">{Object.entries(links).map(([name,prefix])=><a key={name} href={prefix+term+(state&&name==='Chronicling America'?'&fa=location_state:'+encodeURIComponent(states[state].toLowerCase()):'')} target="_blank" rel="noreferrer">{name} ↗</a>)}</div>}</>}
 </>}
 </section></div>}
 </>
}
