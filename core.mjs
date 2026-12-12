export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const thresholdFor=s=>-14-0.48*s;
export const sensitivityFor=db=>clamp(Math.round((-14-db)/.48),0,100);
export class PeakGate{
  constructor(){this.last=-Infinity;this.high=false}
  ingest(t,db,threshold){
    if(db<threshold-4)this.high=false;
    if(db<threshold||this.high)return false;
    this.high=true;
    if(t-this.last<.16)return false;
    this.last=t;return true;
  }
}
export class Round{
 constructor(seconds){this.seconds=seconds;this.armedAt=null;this.started=null;this.count=0;this.pending=[]}
 impact(t){
   if(this.started!==null){if(t<this.started+this.seconds)this.count++;return}
   const prev=this.pending.at(-1);
   if(prev!==undefined&&t-prev<.20)return;
   if(prev!==undefined&&t-prev>1.40)this.pending=[];
   this.pending.push(t);
   if(this.pending.length>=3){
     const [a,b,c]=this.pending.slice(-3);
     if(Math.max(b-a,c-b)>2.5*Math.min(b-a,c-b)){this.pending=this.pending.slice(-2);return}
     this.started=a;this.count=3;
   }
 }
 remaining(t){return this.started===null?this.seconds:Math.max(0,this.seconds-(t-this.started))}
}
export function calibration(noise,jumps){
 const pct=(a,p)=>[...a].sort((x,y)=>x-y)[Math.floor((a.length-1)*p)];
 if(noise.length<20||jumps.length<5)return null;
 const floor=pct(noise,.95),weak=pct(jumps,.20),gap=weak-floor;
 if(gap<7)return {gap,ok:false};
 const db=clamp(Math.max(floor+5,weak-9),-62,-14);
 return {gap,ok:true,db,sensitivity:sensitivityFor(db)};
}
