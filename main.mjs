import {clamp,thresholdFor,PeakGate,Round,calibration} from "./core.mjs?v=2";
const $=x=>document.getElementById(x);
let seconds=60, mode="idle", ctx,stream,mic,node,wake,round,gate=new PeakGate(),calGate,base=0,samples=[],jumps=[],calStart=0,calFloor=-65,proposal,count=0,raf=0,pending=false,displayPeak=-100;
const fmt=s=>{s=Math.ceil(Math.max(0,s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const threshold=()=>thresholdFor(+$("sensitivity").value)+($("extraLow").checked?8:0);
const scale=db=>clamp((db+80)/80*100,0,100)+"%";
function showThreshold(){
 $("sv").textContent=$("sensitivity").value;$("db").textContent=threshold().toFixed(1)+" dBFS";$("marker").style.left=scale(threshold());
}
try{
 const v=localStorage.getItem("ropeSensitivity");
 if(v!==null)$("sensitivity").value=v;
 $("extraLow").checked=localStorage.getItem("ropeExtraLow")==="1";
}catch{}
showThreshold();
function resetTest(){
 gate=new PeakGate();round=new Round(Infinity);
 $("teststate").textContent="試跳計數：0。連跳三下確認節奏，從第一下算起。";
}
function changeSensitivity(){
 showThreshold();
 if(mode==="test")resetTest();
 try{
   localStorage.setItem("ropeSensitivity",$("sensitivity").value);
   localStorage.setItem("ropeExtraLow",$("extraLow").checked?"1":"0");
 }catch{}
}
$("sensitivity").oninput=$("extraLow").onchange=changeSensitivity;
function controls(){
 const busy=mode!=="idle"||pending;
 for(const b of $("times").querySelectorAll("button"))b.disabled=busy;
 for(const id of ["ready","test","cal"])$(id).disabled=busy;
 $("stop").disabled=mode==="idle"||pending;
 $("extraLow").disabled=$("sensitivity").disabled=pending||mode==="quiet"||mode==="calibrate"||mode==="round";
}
$("times").onclick=e=>{
 const b=e.target.closest("[data-seconds]");if(!b||mode!=="idle"||pending)return;
 seconds=+b.dataset.seconds;$("timer").textContent=fmt(seconds);
 for(const x of $("times").querySelectorAll("button")){x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",x===b)}
};
async function lock(){try{wake=await navigator.wakeLock?.request("screen")}catch{}}
async function start(which){
 if(pending||mode!=="idle")return;
 pending=true;controls();$("apply").hidden=true;
 const status=which==="round"?$("runstate"):$("teststate");
 status.textContent="正在開啟麥克風…";status.classList.remove("warning");
 try{
   if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext)throw new Error("請使用 HTTPS 網頁，並在 Android Chrome 裡打開。");
   ctx=new AudioContext();await ctx.resume();
   stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   await ctx.audioWorklet.addModule("./meter.js");
   mic=ctx.createMediaStreamSource(stream);
   const hp=ctx.createBiquadFilter();hp.type="highpass";hp.frequency.value=130;
   node=new AudioWorkletNode(ctx,"impact-meter");const mute=ctx.createGain();mute.gain.value=0;mic.connect(hp).connect(node).connect(mute).connect(ctx.destination);
   mode=which;gate=new PeakGate();base=ctx.currentTime;displayPeak=-100;pending=false;
   if(which==="round"){round=new Round(seconds);$("timer").textContent=fmt(seconds);$("count").textContent=0;$("minus").hidden=$("plus").hidden=true;status.textContent="正在等第一下繩聲。連跳三下確認節奏後，從第一下開始算。";}
   if(which==="test")resetTest();
   if(which==="quiet"){samples=[];jumps=[];status.textContent="環境取樣 3 秒：現在先不要跳，也先不要說話。"}
   node.port.onmessage=e=>hear(e.data);
   for(const tr of stream.getTracks())tr.onended=()=>{if(mode!=="idle")end("麥克風已中斷，請重新準備。")};
   controls();void lock();tick();
 }catch(e){
   end();status.textContent=e.name==="NotAllowedError"?"麥克風未獲准。請允許此網站使用麥克風，再重試。":("無法開始收音："+e.message);
   status.classList.add("warning");
 }
}
function hear({clock:t,db}){
 displayPeak=Math.max(displayPeak,db);
 if(mode==="quiet"){if(t-base>.15)samples.push(db);return}
 if(mode==="calibrate"){
   if(calGate.ingest(t,db,calFloor))jumps.push(db);
   $("teststate").textContent="現在跳 10 下。已偵測 "+jumps.length+" 下；完成後可按停止。";
   if(jumps.length>=10)finishCal();return
 }
 if((mode!=="test"&&mode!=="round")||!gate.ingest(t,db,threshold()))return;
 round.impact(t);
 if(mode==="test"&&round.started!==null)$("teststate").textContent="試跳計數："+round.count+"。調整靈敏度會重新計數。";
 if(mode==="round"){$("count").textContent=round.count;if(round.started!==null)$("runstate").textContent="計時中。停跳時時間繼續，恢復節奏後再計數。"}
}
function tick(){
 if(mode==="idle")return;
 const t=ctx.currentTime;displayPeak=Math.max(-100,displayPeak-1.4);$("peak").style.width=scale(displayPeak);
 if(mode==="quiet"&&t-base>=3){
   const s=[...samples].sort((a,b)=>a-b);
   if(s.length<20){end("收不到足夠聲音，請重試。");return}
   calFloor=Math.max(-68,s[Math.floor((s.length-1)*.95)]+5);
   calGate=new PeakGate();calStart=t;mode="calibrate";
   $("teststate").textContent="環境取樣完成。現在跳 10 下，最好不要同時說話。";
 }
 if(mode==="calibrate"&&t-calStart>=22){finishCal();return}
 if(mode==="round"){
   const left=round.remaining(t);$("timer").textContent=fmt(left);
   if(round.started!==null&&left<=0){end(null,true);return}
 }
 raf=requestAnimationFrame(tick);
}
function finishCal(){
 const got=calibration(samples,jumps);end();
 if(!got?.ok){$("teststate").textContent="沒有量到足夠清楚的繩聲。把手機移近一點（仍放在繩子掃不到的位置），或換安靜的地方再測。";return}
 proposal=got.sensitivity;$("apply").hidden=false;
 $("teststate").textContent="建議 "+proposal+"／100（"+thresholdFor(proposal).toFixed(1)+" dBFS），環境與較弱繩聲相差約 "+got.gap.toFixed(0)+" dB。套用會切回一般靈敏度。";
}
function end(note=null,beep=false){
 const old=mode,c=ctx;mode="idle";pending=false;cancelAnimationFrame(raf);
 if(node)node.port.onmessage=null;
 stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});stream=null;
 if(wake){void wake.release().catch(()=>{});wake=null;}
 $("peak").style.width="0%";
 if(old==="round"){
   count=round.count;$("count").textContent=count;$("minus").hidden=$("plus").hidden=false;
   $("runstate").textContent=note||(beep?"時間到！估計跳了 "+count+" 下。":round.started===null?"已停止，未偵測到連續繩聲。":"已停止，估計跳了 "+count+" 下。");
 }
 if(old==="test")$("teststate").textContent=note||("試跳結束：計到 "+round.count+" 下。");
 if((old==="quiet"||old==="calibrate")&&note)$("teststate").textContent=note;
 if(c&&c.state!=="closed"){
   if(beep){const o=c.createOscillator(),g=c.createGain();const t=c.currentTime;o.frequency.value=740;g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(g).connect(c.destination);o.start();o.stop(t+.3);o.onended=()=>void c.close();}
   else void c.close();
 }
 ctx=null;node=null;mic=null;controls();
}
$("ready").onclick=()=>void start("round");$("test").onclick=()=>void start("test");$("cal").onclick=()=>void start("quiet");
$("stop").onclick=()=>mode==="calibrate"?finishCal():end(mode==="quiet"?"已取消校正。":null);
$("apply").onclick=()=>{$("extraLow").checked=false;$("sensitivity").value=proposal;changeSensitivity();$("apply").hidden=true;$("teststate").textContent="已套用一般靈敏度。再自由試跳 20 下，比對頁面與人工點數。";};
for(const [id,delta] of [["plus",1],["minus",-1]])$(id).onclick=()=>{$("count").textContent=count=Math.max(0,count+delta);$("runstate").textContent="已手動修正為 "+count+" 下。"};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&mode!=="idle")end("頁面離開前景，已停止收音。")});
controls();
