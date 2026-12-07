"use strict";
// Original instrumental composition, generated locally: "Mint Flow", 84 BPM.
// No external recording, network dependency, or licensed music.
function makeMintMusic(ctx){
  const sr=24000, beat=60/84, bars=16, n=Math.round(sr*beat*4*bars);
  const wave=new Float32Array(n), tau=2*Math.PI;
  const hz=m=>440*Math.pow(2,(m-69)/12);
  const add=(start,duration,midi,amp,kind)=>{
    const f=hz(midi), st=Math.round(start*sr), len=Math.round(duration*sr);
    for(let j=0;j<len;j++){
      const t=j/sr, remaining=duration-t, p=tau*f*t;
      let e,y;
      if(kind==="pad"){
        e=Math.min(1,t/.38,remaining/.65);
        y=.65*Math.sin(p)+.18*Math.sin(p*1.003)+.10*Math.sin(2*p)+.04*Math.sin(3*p);
      }else if(kind==="bass"){
        e=Math.min(1,t/.035,remaining/.15)*Math.exp(-t*.65);
        y=.85*Math.sin(p)+.15*Math.sin(2*p);
      }else{
        e=Math.min(1,t/.012,remaining/.12)*Math.exp(-t*3.4);
        y=.72*Math.sin(p)+.17*Math.sin(2*p)*Math.exp(-t*3)+.06*Math.sin(3*p)*Math.exp(-t*5);
      }
      wave[(st+j)%n]+=amp*Math.max(0,e)*y;
    }
  };
  const harmony=[
    [38,54,57,61,64], [35,54,57,62,66],
    [43,55,59,62,66], [45,52,57,59,64]
  ];
  const patterns=[
    [69,73,76,73],[66,69,74,69],
    [67,71,74,78],[69,71,76,71]
  ];
  let noise=8173;
  const random=()=>{noise=(Math.imul(noise,1664525)+1013904223)>>>0;return noise/4294967296*2-1};
  function perc(start,kick,amp){
    const st=Math.round(start*sr),d=kick?.22:.085,len=Math.round(d*sr);
    let prev=0;
    for(let j=0;j<len;j++){
      const t=j/sr;let y;
      if(kick){y=Math.sin(tau*(48*t+34*(1-Math.exp(-t*25))/25))*Math.exp(-t*19)}
      else{const a=random();y=(a-prev)*.55*Math.exp(-t*52);prev=a}
      wave[(st+j)%n]+=amp*y*Math.min(1,t/.004,Math.max(0,(d-t)/.012));
    }
  }
  for(let b=0;b<bars;b++){
    const c=harmony[b%4], start=b*4*beat;
    for(const m of c.slice(1))add(start,4*beat+.42,m,.052,"pad");
    add(start,1.7*beat,c[0],.10,"bass");
    add(start+2*beat,1.45*beat,c[0]+12,.057,"bass");
    const notes=patterns[b%4], offsets=[.5,1.5,2.75,3.5];
    for(let k=0;k<4;k++){
      const m=notes[(k+(b>=8?1:0))%4];
      add(start+offsets[k]*beat,.72*beat,m,k===0?.082:.058,"pluck");
      add(start+(offsets[k]+.75)*beat,.65*beat,m,.013,"pluck");
    }
    perc(start,true,.070);perc(start+2*beat,true,.052);
    for(let j=1;j<8;j+=2)perc(start+j*.5*beat,false,.014);
  }
  let peak=0;for(const v of wave)peak=Math.max(peak,Math.abs(v));
  const scale=.68/Math.max(peak,.01);
  for(let i=0;i<n;i++)wave[i]*=scale;
  const buffer=ctx.createBuffer(1,n,sr);
  buffer.getChannelData(0).set(wave);
  return buffer;
}
class HipMusic{
  constructor(){this.enabled=true;this.volume=.35;this.offset=0;this.source=null;this.ctx=null;this.buffer=null;this.master=null;this.startedAt=0}
  setVolume(value){this.volume=Math.max(0,Math.min(1,value));if(this.master){this.master.gain.setTargetAtTime(this.volume*.5,this.ctx.currentTime,.025)}}
  start(ctx){
    if(!this.enabled||this.source||!ctx)return;
    if(this.ctx!==ctx){this.ctx=ctx;this.buffer=makeMintMusic(ctx);this.master=ctx.createGain();this.master.gain.value=this.volume*.5;this.master.connect(ctx.destination);this.offset=0}
    const source=ctx.createBufferSource(),fade=ctx.createGain(),now=ctx.currentTime;
    source.buffer=this.buffer;source.loop=true;source.connect(fade);fade.connect(this.master);
    fade.gain.setValueAtTime(0,now);fade.gain.linearRampToValueAtTime(1,now+.09);
    this.startedAt=now;this.source=source;this.fade=fade;
    source.onended=()=>{source.disconnect();fade.disconnect()};
    try{source.start(now,this.offset%this.buffer.duration)}catch(e){this.source=null;source.disconnect();fade.disconnect();throw e}
  }
  stop(reset=false){
    if(this.source){
      const source=this.source,fade=this.fade,now=this.ctx.currentTime;
      this.offset=(this.offset+Math.max(0,now-this.startedAt))%this.buffer.duration;
      this.source=null;this.fade=null;
      fade.gain.cancelScheduledValues(now);fade.gain.setValueAtTime(fade.gain.value,now);fade.gain.linearRampToValueAtTime(0,now+.04);
      try{source.stop(now+.045)}catch{}
    }
    if(reset)this.offset=0;
  }
}
