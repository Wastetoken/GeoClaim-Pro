export const tiers = [
  {label:'Eco',ratio:.8,error:12,cache:45,requests:4},
  {label:'Balanced',ratio:1.25,error:5,cache:85,requests:6},
  {label:'Detail',ratio:2,error:2,cache:150,requests:10}
];
export function initialTier(){
  const n=navigator as Navigator & {deviceMemory?:number,connection?:{saveData:boolean}};
  if(n.connection?.saveData || (n.deviceMemory??8)<=4 || (n.hardwareConcurrency||8)<=4)return 0;
  return matchMedia('(pointer: coarse)').matches || innerWidth*innerHeight>3000000 ? 1:2;
}
export class Governor {
  slow=0; fast=0; cooldown=0;
  constructor(public tier:number){}
  sample(p90:number,now:number){
    if(now<this.cooldown)return this.tier;
    this.slow=p90>25?this.slow+1:0;
    this.fast=p90<17?this.fast+1:0;
    if(this.slow>=2 || this.fast>=5){
      this.tier=Math.max(0,Math.min(2,this.tier+(this.slow?-1:1)));
      this.slow=this.fast=0;
      this.cooldown=now+4000;
    }
    return this.tier;
  }
}
