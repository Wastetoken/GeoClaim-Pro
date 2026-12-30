import React,{useEffect,useRef,useState} from 'react';
import {Deck,MapView,LightingEffect,AmbientLight,DirectionalLight} from '@deck.gl/core';
import {TerrainLayer} from '@deck.gl/geo-layers';
import {ScatterplotLayer} from '@deck.gl/layers';
import {_TerrainExtension} from '@deck.gl/extensions';
import {Governor,initialTier,tiers} from './quality';
import {MineLocation} from './types';

const textures={
  Satellite:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  Topographic:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
  Relief:undefined
};
const extension=new _TerrainExtension();
export default function Terrain({map,sites,close,inspect}:{map:any,sites:MineLocation[],close:()=>void,inspect:(s:MineLocation)=>void}){
  const host=useRef<HTMLDivElement>(null),deck=useRef<Deck<MapView>|null>(null);
  const [mode,setMode]=useState('Auto'),[tier,setTier]=useState(initialTier);
  const [backend,setBackend]=useState('Detecting GPU'),[error,setError]=useState('');
  const [surface,setSurface]=useState<keyof typeof textures>('Satellite'),[factor,setFactor]=useState(1);
  const [ready,setReady]=useState(false),[loaded,setLoaded]=useState(false);
  const [fallback,setFallback]=useState(false),[timing,setTiming]=useState('');
  const [sun,light]=useState(315)
  const [controls,expand]=useState(false)
  const [orbit,spin]=useState(false)
  const moving=useRef(false);
  const view=useRef({longitude:map.getCenter().lng,latitude:map.getCenter().lat,zoom:Math.min(15,Math.max(9,map.getZoom()-1)),pitch:52,bearing:-22,minZoom:6,maxZoom:16,maxPitch:72});
  const [height,setHeight]=useState<number|null>(null);
  const coverage=React.useMemo(()=>new Map<string,{west:number,east:number,south:number,north:number}>(),[tier,factor,surface,fallback])
  const [version,update]=useState(0)
  const pending=useRef(0)
  useEffect(()=>{
    setLoaded(false)
    return ()=>{clearTimeout(pending.current);pending.current=0}
  },[coverage])
  function refreshPins(){
    if(!pending.current)pending.current=window.setTimeout(()=>{
      pending.current=0
      update(v=>v+1)
    },350)
  }
  const [showPins,togglePins]=useState(true);
  const [center,setCenter]=useState([view.current.longitude,view.current.latitude]);
  const settle=useRef<number>(0);
  const altitude=useRef(0);
  function sync(){
    clearTimeout(settle.current);
    settle.current=window.setTimeout(()=>{
      const {longitude,latitude,zoom}=view.current;
      map.setView([latitude,longitude],Math.round(zoom+1),{animate:false});
      setCenter(prev=>prev[0]===longitude&&prev[1]===latitude?prev:[longitude,latitude]);
    },450);
  }
  useEffect(()=>{
    if(!ready)return;
    const [x,y]=center;
    const u=(x+180)/360*2048;
    const v=(1-Math.asinh(Math.tan(y*Math.PI/180))/Math.PI)*1024;
    const img=new Image();
    setHeight(null);
    img.crossOrigin='anonymous';
    img.onload=()=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=1;
      const ctx=canvas.getContext('2d')!;
      ctx.drawImage(img,Math.floor((u%1)*256),Math.floor((v%1)*256),1,1,0,0,1,1);
      const [r,g,b]=ctx.getImageData(0,0,1,1).data;
      altitude.current=r*256+g+b/256-32768;
      setHeight(Math.round(altitude.current));
      change({position:[0,0,Math.max(0,altitude.current)*factor]});
    };
    img.onerror=()=>setHeight(null);
    img.src='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/'+((Math.floor(u)%2048+2048)%2048)+'/'+Math.floor(v)+'.png';
    return ()=>{img.onload=img.onerror=null};
  },[ready,center,factor]);
  useEffect(()=>{
    if(!ready)return
    const a=sun*Math.PI/180
    const effect=new LightingEffect({
      ambient:new AmbientLight({intensity:0.95,color:[224,237,255]}),
      sunlight:new DirectionalLight({intensity:1.75,color:[255,243,217],direction:[-Math.sin(a),-Math.cos(a),-.72]})
    })
    deck.current?.setProps({effects:[effect]})
  },[sun,ready])
  useEffect(()=>{
    if(!orbit||!ready)return
    let id=0,last=performance.now()
    const frame=(now:number)=>{
      if(!document.hidden&&!moving.current)change({bearing:(view.current.bearing+Math.min(60,now-last)*.006)%360})
      last=now
      id=requestAnimationFrame(frame)
    }
    id=requestAnimationFrame(frame)
    return ()=>cancelAnimationFrame(id)
  },[orbit,ready])
  function switchBackend(){
    setReady(false);setLoaded(false);setBackend('Starting WebGL2');setError('');setFallback(true);
  }
  useEffect(()=>{
    if(loaded||fallback||backend==='WebGL2')return;
    const timer=setTimeout(switchBackend,15000);
    return ()=>clearTimeout(timer);
  },[loaded,fallback,backend]);
  function leave(){
    const v=view.current;
    map.setView([v.latitude,v.longitude],Math.round(v.zoom+1),{animate:false});
    close();
  }
  useEffect(()=>{
    let active=true;
    const canvas=document.createElement('canvas');
    host.current!.appendChild(canvas);
    const fail=(e:any)=>{
      if(!active)return;
      console.warn(e);
      if(!fallback)switchBackend();
      else setError('3D unavailable on this device. Return to the 2D map.');
    };
    try{
      deck.current=new Deck({
        canvas,views:new MapView({repeat:false}),initialViewState:view.current,
        controller:{touchRotate:true,inertia:!matchMedia('(prefers-reduced-motion: reduce)').matches},
        deviceProps:fallback?{type:'webgl'}:{},
        onDeviceInitialized:d=>{if(active)setBackend(d.type==='webgpu'?'WebGPU':'WebGL2')},
        onLoad:()=>{if(active)setReady(true)},
        onError:fail,
        onInteractionStateChange:s=>{moving.current=!!(s.isDragging||s.isZooming||s.isRotating||s.isPanning)},
        onViewStateChange:({viewState}:any)=>{view.current={...view.current,...viewState};sync()},
        getTooltip:({object})=>object?.name?{text:object.name}:null
      });
    } catch(e){fail(e)}
    return ()=>{active=false;clearTimeout(settle.current);deck.current?.finalize();deck.current=null;canvas.remove()};
  },[fallback]);
  useEffect(()=>{
    if(!ready)return;
    const q=tiers[tier];
    const terrain=new TerrainLayer({
      id:'relief-'+surface+'-'+factor+'-'+tier,
      elevationData:'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
      elevationDecoder:{rScaler:256*factor,gScaler:factor,bScaler:factor/256,offset:-32768*factor},
      lodStrategy:"coverage",refinementStrategy:'best-available',
      material:{ambient:.58,diffuse:.64,shininess:8,specularColor:[0,0,0]},
      texture:textures[surface],color:surface==='Relief'?[202,194,170]:[255,255,255],meshMaxError:q.error,
      zoomOffset:tier===0?-2:tier===1?-1:0,tileSize:256,minZoom:0,maxZoom:14,maxCacheSize:q.cache,maxRequests:q.requests,
      loadOptions:{worker:false},operation:'terrain+draw',
      onTileLoad:(tile:any)=>{
        if(!tile.content?.[0])return
        coverage.set(tile.id,tile.bbox)
        setLoaded(true)
        refreshPins()
      },
      onTileUnload:(tile:any)=>{coverage.delete(tile.id);refreshPins()},
      onTileError:()=>setError('Elevation tile unavailable. Check coverage or connection.')
    } as any);
    const bounds=Array.from(coverage.values())
    const covered=showPins?sites.filter(({coordinates:{lng,lat}})=>bounds.some(b=>lng>=b.west&&lng<=b.east&&lat>=b.south&&lat<=b.north)):[]
    const pins=new ScatterplotLayer<MineLocation>({
      id:'localities',data:covered,getPosition:s=>[s.coordinates.lng,s.coordinates.lat,5],
      getFillColor:[255,179,30],getLineColor:[30,24,10],stroked:true,lineWidthMinPixels:1.5,
      radiusUnits:'pixels',visible:showPins,getRadius:4,pickable:true,extensions:[extension],terrainDrawMode:'offset',
      onClick:({object})=>{if(object){leave();inspect(object)}}
    } as any);
    deck.current?.setProps({useDevicePixels:Math.min(devicePixelRatio,q.ratio),layers:loaded?[terrain,pins]:[terrain]});
  },[ready,tier,surface,factor,sites,showPins,loaded,version,coverage]);
  useEffect(()=>{
    if(!ready||!loaded||mode!=='Auto')return;
    const governor=new Governor(tier);
    let prev=0,start=0,id=0,frames:number[]=[],ignore=performance.now()+2000;
    const reset=()=>{ignore=performance.now()+1000;prev=start=0;frames=[]};
    function tick(t:number){
      id=requestAnimationFrame(tick);
      if(document.hidden||t<ignore||!moving.current){prev=0;return}
      if(prev){frames.push(t-prev);start+=t-prev}
      prev=t;
      if(start>=1500){
        frames.sort((a,b)=>a-b);
        const p=frames[Math.floor(frames.length*.9)];
        setTiming(Math.round(p)+' ms p90');
        const next=governor.sample(p,t);
        if(next!==tier){setTier(next);return}
        frames=[];start=0
      }
    }
    id=requestAnimationFrame(tick);
    window.addEventListener('resize',reset);
    return ()=>{cancelAnimationFrame(id);window.removeEventListener('resize',reset)};
  },[mode,ready,tier,loaded]);
  function change(delta:object){
    view.current={...view.current,...delta};
    deck.current?.setProps({initialViewState:view.current});
    if("zoom" in delta)sync();
  }
  return <section className="terrain">
    <div ref={host} className="absolute inset-0"/>
    <div className="tray">
      <button onClick={leave}>← 2D map</button>
      <button aria-pressed={orbit} onClick={()=>spin(!orbit)}>{orbit?'Stop orbit':'Orbit'}</button>
      <button onClick={()=>change({bearing:0})}>North ↑</button>
      <button onClick={()=>expand(!controls)} aria-expanded={controls}>Terrain settings</button>
      {controls&&<>
      <label>Sun {sun}° <input type="range" min="0" max="360" step="5" value={sun} onChange={e=>light(+e.target.value)}/></label>
      {!fallback&&backend==='WebGPU'&&<button onClick={switchBackend}>Use WebGL2</button>}
      <select aria-label="Surface"  value={surface} onChange={e=>setSurface(e.target.value as keyof typeof textures)}>{Object.keys(textures).map(t=><option key={t}>{t}</option>)}</select>
      <select aria-label="Quality" value={mode} onChange={e=>{setMode(e.target.value);setTiming('');setTier(e.target.value==='Auto'?initialTier():tiers.findIndex(t=>t.label===e.target.value))}}>{['Auto',...tiers.map(t=>t.label)].map(t=><option key={t}>{t}</option>)}</select>
      <label>Height ×{factor} <input aria-label="Height" type="range" min="1" max="3" step=".5" value={factor} onChange={e=>setFactor(+e.target.value)}/></label>
      <button onClick={()=>togglePins(!showPins)}>{showPins?'Hide pins':'Show pins'}</button>
      </>}
      <button onClick={()=>change({bearing:view.current.bearing+30})}>Rotate</button>
      <button onClick={()=>change({pitch:view.current.pitch>55?20:view.current.pitch+15})}>Tilt</button>
      <button onClick={()=>change({zoom:Math.min(16,view.current.zoom+1)})}>+</button>
      <button onClick={()=>change({zoom:Math.max(6,view.current.zoom-1)})}>−</button>
    </div>
    <div className="readout">{backend} · {tiers[tier].label} {timing} · {error||(!loaded?'Loading elevation…':'Drag to pan · Two fingers or right-drag to rotate')}<br/>{coverage.size} terrain tiles · AWS · Esri & contributors · {height===null?'':height+' m at center'}</div>
  </section>
}
