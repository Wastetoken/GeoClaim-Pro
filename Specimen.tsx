let referenceCache:Promise<Record<string,string>>|undefined
import React,{useEffect,useState} from 'react'
import {catalog} from './services/mineralService'
import references from './photos.json'
export function Specimen({name,url}:{name:string,url:string}){
 const [paths,set]=useState<string[]>([])
 const [pos,go]=useState(0)
 const [failed,fail]=useState(false)
 const [offline,warn]=useState(false)
 const [visible,show]=useState(false)
 const ref=React.useRef<HTMLElement>(null)
 useEffect(()=>{
  const observer=new IntersectionObserver(([e])=>{if(e.isIntersecting){show(true);observer.disconnect()}},{rootMargin:'160px'})
  observer.observe(ref.current!)
  return ()=>observer.disconnect()
 },[])
 useEffect(()=>{if(visible)catalog(name).then(set).catch(()=>warn(true))},[visible,name])
 const [fallback,alternate]=useState((references as Record<string,string>)[name.toLowerCase()])
 useEffect(()=>{if(visible&&!fallback){referenceCache??=fetch('/photos/references.json').then(r=>r.json());referenceCache.then(d=>alternate(d[name.toLowerCase()])).catch(()=>{referenceCache=undefined})}},[visible,name,fallback])
 const original=paths.length?'https://www.mindat.org/'+paths[pos]:''
 const src=visible&&(failed||!original?fallback:original)
 return <article ref={ref} className="specimen">
 <div>{src?<img key={src} decoding="async" referrerPolicy="no-referrer" src={src} alt={name} onError={e=>{if(src===original)fail(true);else e.currentTarget.hidden=true}}/>:<span>{offline?'Catalog offline':original?'Preview blocked':'Reference mineral'}</span>}</div>
 <h4><a href={url} target="_blank" rel="noreferrer">{name} ↗</a></h4>
 {src===fallback&&fallback&&<a target="_blank" rel="noreferrer" href={'https://commons.wikimedia.org/wiki/File:'+fallback.split('/').at(-1)!.replace(/^\d+px-/,'')}>Commons example · credits ↗</a>}
 {original&&<footer><button disabled={paths.length<2} aria-label={'Previous '+name} onClick={()=>{go((pos+paths.length-1)%paths.length);fail(false)}}>‹</button>
 <a href={original} target="_blank" rel="noreferrer">List {pos+1}/{paths.length} ↗</a>
 <button disabled={paths.length<2} aria-label={'Next '+name} onClick={()=>{go((pos+1)%paths.length);fail(false)}}>›</button></footer>}
 </article>
}
export function PhotoBrowser(){
 const modal=React.useRef<HTMLDialogElement>(null)
 const [names,set]=useState<string[]>([])
 const [term,find]=useState('')
 const [error,warn]=useState(false)
 const [limit,more]=useState(12)
 const matches=names.filter(n=>n.includes(term.trim().toLowerCase()))
 async function open(){
  modal.current?.showModal()
  if(names.length)return
  warn(false)
  try{set(await (await fetch('/photos/names.json')).json())}catch{warn(true)}
 }
 return <><button className="gold" onClick={open}>Photo library</button>
 <dialog ref={modal} className="library">
 <header><input type="search" placeholder="Find a mineral" aria-label="Find a mineral" value={term} onChange={e=>{find(e.target.value);more(12)}}/><button onClick={()=>modal.current?.close()}>Close ×</button></header>
 <p>{error?'Library unavailable':matches.length+' labels'} · Arrows browse original links. Commons examples are separate reference photos.</p>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{matches.slice(0,limit).map(n=><Specimen key={n} name={n} url={'https://www.mindat.org/search.php?search='+encodeURIComponent(n)}/>)}</div>
 {limit<matches.length&&<button className="gold" onClick={()=>more(limit+12)}>Show more</button>}
 </dialog></>
}
