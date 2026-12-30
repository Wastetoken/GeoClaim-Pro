import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const index=new Map()
for(const row of readFileSync('services/Mineral-Image-List.txt','utf8').split(/\r?\n/)){
 if(!row.trim())continue
 const comma=row.indexOf(',')
 const url=row.slice(0,comma).trim()
 if(!url.startsWith('https://www.mindat.org/'))throw Error(url)
 const path=url.slice('https://www.mindat.org/'.length)
 const labels=row.slice(comma+1).split(/,\s*(?![^()]*\))/)
 if(!labels.some(x=>x.trim()))labels.push('Unlabelled')
 for(const raw of labels){
  const label=raw.trim().toLowerCase()
  for(const key of [label,label.match(/\(var:\s*([^)]+)/)?.[1]?.trim(),label.split(' (var:')[0]]){
   if(!key)continue
   if(!index.has(key))index.set(key,new Set())
   index.get(key).add(path)
  }
 }
}
const parts=Array.from({length:256},()=>Object.create(null))
for(const [key,values] of index){
 const id=Array.from(key).reduce((n,c)=>(n*31+c.charCodeAt(0))%256,0)
 parts[id][key]=[...values]
}
mkdirSync('public/photos',{recursive:true})
parts.forEach((v,i)=>writeFileSync('public/photos/'+i+'.json',JSON.stringify(v)))
console.log(index.size,[...'acanthite adularia calcite chlorargyrite gold muscovite polybasite pyrite'.split(' ')].map(n=>index.get(n)?.size))
writeFileSync('public/photos/names.json',JSON.stringify([...index.keys()].sort()))
