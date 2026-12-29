import React,{useState,useEffect} from 'react';
import Offline from './Offline';
import L from 'leaflet';
type Point={lat:number,lng:number};
type Pin=Point & {name:string,note:string};
const key='geoclaim.pins.1';
export default function Field({map,selected,notify,open,toggle,online}:any){
  const [measure,start]=useState(false),[points,set]=useState<Point[]>([]);
  const [pins,update]=useState<Pin[]>(()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}});
  const [fix,position]=useState<(Point & {accuracy:number})|null>(null);
  const [tracking,track]=useState(false);
  const [draft,edit]=useState<Pin|null>(null);
  const [status,message]=useState('');
  function save(list:Pin[]){
    try{localStorage.setItem(key,JSON.stringify(list));update(list);return true}
    catch{message('Storage full or unavailable. Export existing notes.');return false}
  }
  function add(item?:any){
    const {lat,lng}=item?.coordinates||map.current.getCenter();
    message('');
    edit({lat,lng:L.Util.wrapNum(lng,[-180,180]),name:item?.name||'Waypoint '+(pins.length+1),note:''});
  }
  function locate(){
    if(!navigator.geolocation){notify('GPS needs a secure connection');return}
    if(tracking){track(false);position(null);notify('GPS stopped');return}
    track(true);notify('Getting GPS fix…');
  }
  useEffect(()=>{
    if(!tracking)return;
    let active=true,first=true;
    const id=navigator.geolocation.watchPosition(({coords:c})=>{
      if(!active)return;
      position({lat:c.latitude,lng:c.longitude,accuracy:c.accuracy});
      if(first){map.current.setView([c.latitude,c.longitude],15);first=false}
      notify('GPS ±'+Math.ceil(c.accuracy)+' m');
    },()=>{if(active){track(false);position(null);notify('GPS unavailable · Check permission and signal')}},{enableHighAccuracy:true,maximumAge:5000,timeout:20000});
    return ()=>{active=false;navigator.geolocation.clearWatch(id)};
  },[tracking]);
  useEffect(()=>{
    if(!fix)return;
    const layer=L.layerGroup().addTo(map.current);
    L.circle(fix,{radius:fix.accuracy,color:'#38bdf8',weight:2,interactive:false}).addTo(layer);
    L.circleMarker(fix,{radius:7,color:'white',fillColor:'#0284c7',fillOpacity:1,interactive:false}).addTo(layer);
    return ()=>{layer.remove()};
  },[fix]);
  useEffect(()=>{
    const m=map.current,layer=L.layerGroup().addTo(m);
    for(const p of pins){
      const label=document.createElement('span');label.textContent=p.name;
      L.circleMarker(p,{radius:8,color:'white',fillColor:'#0ea5e9',fillOpacity:1}).bindTooltip(label).addTo(layer);
    }
    if(measure){
      L.polyline(points,{color:'#ffbe33',weight:4}).addTo(layer);
      points.forEach(p=>L.circleMarker(p,{radius:4,color:'white'}).addTo(layer));
    }
    const click=(e:any)=>set(prev=>[...prev,e.latlng]);
    if(measure)m.on('click',click);
    return ()=>{m.off('click',click);layer.remove()};
  },[pins,points,measure]);
  function download(){
    const features:any[]=pins.map(({lat,lng,...properties})=>({type:'Feature',properties,geometry:{type:'Point',coordinates:[lng,lat]}}));
    if(points.length>1)features.push({type:'Feature',properties:{name:'Measurement'},geometry:{type:'LineString',coordinates:points.map(p=>[p.lng,p.lat])}});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',features})],{type:'application/geo+json'}));
    link.download='geoclaim.geojson';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  }
  const distance=points.reduce((sum,p,i)=>sum+(i?map.current.distance(points[i-1],p):0),0);
  return <>
    <button className="locate" aria-pressed={tracking} onClick={locate}><i aria-hidden="true" className="fa-solid fa-location-crosshairs"/> {tracking?'Stop GPS':'GPS'}</button>
    {measure&&<div className="ruler">{distance.toFixed(0)} m <button onClick={()=>set(points.slice(0,-1))}>Undo</button><button onClick={()=>{start(false);set([])}}>Done</button></div>}
    <div className="field"  style={{zIndex:selected?320:120}}>
    <button aria-expanded={open} onClick={()=>toggle(!open)}>⚑ Field {pins.length||''}</button>
    <div hidden={!open} className="tools">
      <strong>Field notebook</strong>
      {status&&<p role="status">{status}</p>}
      {fix&&<><button onClick={()=>map.current.setView(fix,16)}>Recenter · ±{Math.ceil(fix.accuracy)} m</button>
      <button onClick={()=>add({coordinates:fix})}>Save GPS fix</button></>}
      {draft&&<form className="pinForm" onSubmit={e=>{e.preventDefault();if(draft.name.trim()&&save([...pins,draft])){edit(null);message('Waypoint saved')}}}>
        <small>{draft.lat.toFixed(5)}, {draft.lng.toFixed(5)}</small>
        <input aria-label="Waypoint name" required value={draft.name} onChange={e=>edit({...draft,name:e.target.value})}/>
        <textarea aria-label="Field notes" placeholder="Field notes" value={draft.note} onChange={e=>edit({...draft,note:e.target.value})}/>
        <button>Save waypoint</button><button type="button" onClick={()=>edit(null)}>Cancel</button>
      </form>}
      <button onClick={()=>add(selected)}>Save {selected?'site':'map center'}</button>
      <button onClick={()=>{start(!measure);set([]);toggle(false)}}>{measure?'End measurement':'Measure distance'}</button>
      {measure&&<><p>Tap the map · {distance.toFixed(0)} m</p><button onClick={()=>set(points.slice(0,-1))}>Undo point</button></>}
      {pins.map((p,i)=><section key={i}><button onClick={()=>{map.current.setView(p,15);toggle(false)}}>{p.name}</button><p>{p.note}</p>
      <button onClick={()=>{if(confirm('Remove '+p.name+'?'))save(pins.filter((_,j)=>j!==i))}}>Remove</button></section>)}
      {(pins.length>0||points.length>1)&&<button onClick={download}>Export GeoJSON</button>}
      <small>Notes stay in this browser</small>
    <Offline map={map} close={()=>toggle(false)} online={online}/>
    </div>
  </div></>
}
