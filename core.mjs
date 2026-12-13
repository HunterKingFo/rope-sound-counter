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
// Seconds. A rope strike and the following footfall can both pass PeakGate.
const MIN_BEAT = 0.26, MAX_BEAT = 1.40, EPS = 1e-6;
export class Round {
  constructor(seconds) {
    this.seconds = seconds;
    this.started = null;
    this.count = 0;
    this.pending = [];
    this.period = null;
    this.last = -Infinity;
  }
  impact(t) {
    if (!Number.isFinite(t) || (this.started !== null && t >= this.started + this.seconds)) return;
    const gap = t - this.last;
    if (gap < MIN_BEAT - EPS) return;

    if (this.period !== null) {
      // Ignore an early second peak without moving the expected next beat.
      if (gap < this.period * 0.65 - EPS) return;
      if (gap <= Math.min(MAX_BEAT, this.period * 1.5) + EPS) {
        this.period += 0.35 * (gap - this.period);
        this.last = t;
        this.count++;
        return;
      }
      // Lost cadence: confirm the next run, never infer jumps across the gap.
      this.period = null;
    }

    if (gap > MAX_BEAT + EPS) this.pending = [];
    this.last = t;
    this.pending.push(t);
    if (this.pending.length < 3) return;
    const [a, b, c] = this.pending;
    if (Math.max(b - a, c - b) > 1.6 * Math.min(b - a, c - b) + EPS) {
      this.pending.shift();
      return;
    }
    this.started ??= a;
    this.period = (c - a) / 2;
    this.count += 3;
    this.pending = [];
  }
  remaining(t) {
    return this.started === null ? this.seconds : Math.max(0, this.seconds - (t - this.started));
  }
}
export function calibration(noise,jumps){
 const pct=(a,p)=>[...a].sort((x,y)=>x-y)[Math.floor((a.length-1)*p)];
 if(noise.length<20||jumps.length<5)return null;
 const floor=pct(noise,.95),weak=pct(jumps,.20),gap=weak-floor;
 if(gap<7)return {gap,ok:false};
 const db=clamp(Math.max(floor+5,weak-9),-62,-14);
 return {gap,ok:true,db,sensitivity:sensitivityFor(db)};
}
