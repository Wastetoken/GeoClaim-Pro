const cache=new Map<number,Promise<Record<string,string[]>>>()
export async function catalog(name:string){
 const key=name.trim().toLowerCase()
 const id=Array.from(key).reduce((n,c)=>(n*31+c.charCodeAt(0))%256,0)
 if(!cache.has(id))cache.set(id,fetch('/photos/'+id+'.json').then(r=>{
   if(!r.ok)throw Error()
   return r.json()
 }).catch(()=>{cache.delete(id);throw Error()}))
 const part=await cache.get(id)!
 return Object.hasOwn(part,key)?part[key]:[]
}
