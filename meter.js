class ImpactMeter extends AudioWorkletProcessor {
 constructor(){super();this.peak=0;this.frames=0}
 process(inputs){
  const a=inputs[0]?.[0];
  if(a){for(const x of a){this.peak=Math.max(this.peak,Math.abs(x));this.frames++}
  if(this.frames>=sampleRate*.016){this.port.postMessage({clock:currentTime,db:20*Math.log10(Math.max(1e-5,this.peak))});this.peak=0;this.frames=0}}
  return true;
 }
}
registerProcessor('impact-meter',ImpactMeter);
