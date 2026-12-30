import React,{useState,useEffect} from 'react'
import L from 'leaflet'
export const sma='https://gis.blm.gov/arcgis/rest/services/lands/BLM_Natl_SMA_Cached_with_PriUnk/MapServer'
const mlrs='https://nlsdbpubgis.blm.gov/arcgishub/rest/services/HUB/BLM_Natl_MLRS_Mining_Claims_Not_Closed/FeatureServer/0'
const agencies:Record<string,string>={BLM:'Bureau of Land Management',FS:'US Forest Service',USFS:'US Forest Service',PVT:'Private / unclassified',NPS:'National Park Service',ST:'State',FWS:'Fish and Wildlife Service',BIA:'Bureau of Indian Affairs'}
export function Land({map,point}:{map:any,point?:any}){
 const [surface,label]=useState(''),[claims,list]=useState<any[]>([]),[status,say]=useState('')
 useEffect(()=>{
  const group=L.layerGroup().addTo(map)
  let abort:AbortController,timer:number
  function update(){
   abort?.abort();clearTimeout(timer);group.clearLayers()
   label('Looking up surface manager…');say('Checking MLRS…');list([])
   const {lat,lng}=(point||map.getCenter())
   if(!point&&map.getZoom()<10){label('Zoom in to check land');say('');return}
   const {signal}=abort=new AbortController()
   const params={geometry:lng+','+lat,geometryType:'esriGeometryPoint',inSR:'4326',spatialRel:'esriSpatialRelIntersects',outSR:'4326'}
   async function query(base:string,args:Record<string,string>){
    const r=await fetch(base+'/query?'+new URLSearchParams({...params,...args}),{signal})
    const d=await r.json()
    if(!r.ok||!Array.isArray(d.features)||signal.aborted)throw Error()
    return d
   }
   timer=window.setTimeout(()=>{
    if(!point)L.circle([lat,lng],{radius:2000,interactive:false,color:'#67e8f9',weight:2,dashArray:'5 5',fillOpacity:.03}).addTo(group)
    query(sma+'/1',{f:'json',outFields:'ADMIN_AGENCY_CODE,ADMIN_UNIT_NAME',returnGeometry:'false'}).then(d=>{
     label(d.features.map(({attributes:a}:any)=>[agencies[a.ADMIN_AGENCY_CODE]||a.ADMIN_AGENCY_CODE,a.ADMIN_UNIT_NAME].filter(Boolean).join(' · ')).join(' / ')||'Surface unknown')
    }).catch(()=>{if(!signal.aborted)label('Surface service unavailable')})
    query(mlrs,{f:'geojson',distance:'2000',units:'esriSRUnit_Meter',outFields:'CSE_NAME,CSE_NR,CSE_DISP',returnGeometry:point?'false':'true',geometryPrecision:'5',resultRecordCount:'50'}).then(d=>{
      list(d.features.map((x:any)=>x.properties))
      say(d.features.length+' of up to 50 returned · 2 km')
      if(!point)L.geoJSON(d,{style:{color:'#ffbe45',weight:2,fillOpacity:.18},onEachFeature:(f,l)=>{
       const el=document.createElement('b');el.textContent=f.properties.CSE_NAME+' · '+f.properties.CSE_NR;l.bindPopup(el)
      }}).addTo(group)
    }).catch(()=>{if(!signal.aborted)say('MLRS service unavailable')})
   },350)
  }
  update();if(!point)map.on('moveend',update)
  return ()=>{clearTimeout(timer);abort?.abort();map.off('moveend',update);group.remove()}
 },[map,point])
 return <section className={point?'land':'land landFloat'}>
 <strong>BLM · {point?'Site':'Map center'}</strong><p>{surface}</p>
 <details><summary>MLRS · {status}</summary>
 <p>Gold outlines show approximate claim areas where available. Includes cases not closed.</p>
 {claims.map((a,i)=><p key={i}>{a.CSE_NAME} · {a.CSE_NR} · {a.CSE_DISP}</p>)}</details>
 <small>Access and mineral rights unverified. <a href="https://mlrs.blm.gov/" target="_blank" rel="noreferrer">Check MLRS ↗</a></small>
 </section>
}
