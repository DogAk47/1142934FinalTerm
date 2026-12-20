const test=require("node:test");
const assert=require("node:assert/strict");
const go=require("../js/go.js");
const music=require("../js/score.js");

test("the clock counts legal placements, not turns, captures, or remaining stones",()=>{
  const moves=go.replay(["C1","B1","B2","A2","A3",null]);
  assert.equal(music.progress(moves).bpm,63.75);
  assert.equal(typeof go.move(moves,"B1"),"string");
  const played=go.move(moves,"A1");
  assert.equal(played.removed.length,2);
  moves.push(played);
  assert.deepEqual(music.progress(moves),{placed:6,step:6,bpm:64.5,stage:0});
  moves.pop();
  assert.equal(music.progress(moves).bpm,63.75);
  moves.pop();
  assert.equal(music.progress(moves).bpm,63.75);
});

test("five exact tempo bands, bounded at placement 64 even in very long games",()=>{
  const placements=[];
  for(let i=0;i<=165;i++){
    const s=music.progress(placements);
    assert.equal(s.bpm,60+.75*Math.min(64,i));
    assert.equal(s.stage,Math.min(4,Math.floor(i/16)));
    placements.push({p:"E5"});
  }
});

test("reviewing the demonstration uses its 32 played points and ignores both passes",()=>{
  const moves=go.replay(go.demo);
  for(const n of [34,33,32,10,11,24,0,8,16,17,2,31,1,34]){
    const view=moves.slice(0,n);
    const placed=Math.min(32,n);
    assert.equal(music.progress(view,true).bpm,60+1.5*placed);
    assert.equal(music.progress(view,true).stage,Math.floor(placed/8));
    assert.equal(music.progress(view).bpm,60+.75*placed);
  }
});

test("score events stay within their audio beat, vary across phrases and retain pitch at different speeds",()=>{
  const lengths=[];
  for(let stage=0;stage<5;stage++){
    const shapes=new Set(),events=[];
    for(let beat=0;beat<192;beat++){
      const line=music.beatEvents(beat,stage);
      for(const e of line){
        assert.equal(Math.floor(e.beat),beat%8);
        assert.ok(e.v>0&&e.v<=1&&Math.abs(e.pan)<=1&&e.key>0&&e.len>0);
        assert.ok(Number.isFinite(e.bend));
        assert.ok(["qin","glass","reed","bow","drum","rim"].includes(e.kind));
      }
      const play=s=>{
        const notes=[];
        music.perform({play:(kind,t,k)=>{assert.ok(t>=3&&t<3+s);notes.push([kind,k]);}},beat,stage,3,s);
        return notes;
      };
      assert.deepEqual(play(1),play(60/108));
      events.push(...line);
      if(beat%8===7)shapes.add(JSON.stringify(events.splice(0)));
    }
    assert.ok(shapes.size>=6);
    const notes=Array.from({length:96},(_,i)=>music.beatEvents(i,stage)).flat();
    assert.equal(notes.some(e=>e.kind==="drum"),stage>=2);
    assert.ok(notes.some(e=>e.kind==="qin")&&notes.some(e=>e.kind==="glass"));
    lengths.push(notes.length);
  }
  for(let i=1;i<lengths.length;i++)assert.ok(lengths[i]>lengths[i-1]);
});

test("free-time opening and fish impacts share the visual timestamps, with no retrigger after seeking",()=>{
  function cue(scene,offset=0){
    const notes=[],water=[];
    const group={play:(kind,t,key,v,d,pan)=>notes.push({kind,t,key,pan}),
      wash:(t,d,f,to,v,pan)=>water.push({t,pan})};
    music.cinema(group,scene,10,offset,[-.6,.15]);
    return {hits:notes.filter(e=>e.kind==="stone"),water,notes};
  }
  assert.equal(cue("opening").hits[0].t,13.221);
  const {hits,water,notes}=cue("ending");
  const ascent=notes.filter(e=>e.t>=12.2&&e.t<13.4);
  assert.equal(ascent.filter(e=>e.kind==="jade").length,1);
  assert.ok(ascent.some(e=>e.kind==="wind"));
  assert.ok(!ascent.some(e=>e.kind==="glass"));
  assert.equal(hits.length,2);
  for(const [i,hit] of hits.entries()){
    assert.ok(Math.abs(hit.t-(10+1.22+2.83+.123*i))<1e-8);
    assert.equal(hit.pan,[-.6,.15][i]);
    assert.ok(water.some(w=>w.t===hit.t&&w.pan===hit.pan));
    assert.ok(notes.some(n=>n.kind==="water"&&Math.abs(n.t-hit.t-.049)<1e-8&&n.pan===hit.pan));
  }
  const resume=cue("ending",4.1);
  assert.equal(resume.hits.length,1);
  assert.ok([...resume.notes,...resume.water].every(e=>e.t>=14.1));
  assert.equal(cue("ending",6.56).hits.length,0);
});

test("short gestures use only the five materials, with one jade resonance at most",()=>{
  const names=["tap","start","flip","open","close","export","view","sideB","sideW","easy","normal","hard",
    "koi","flora","cloud","sound","preview","blocked","passB","passW","inhale","exhale","danger","rescue",
    "aliveB","aliveW","stamp","winB","winW"];
  const {bank,samples}=testBank();
  const durations={wood:.21,jade:.8,water:.58,wind:.72,stone:.178};
  const used=new Set();
  for(const name of names){
    const notes=[];
    music.gesture({play:(...args)=>notes.push(args)},name,3,-.25,2);
    assert.ok(notes.length>=1&&notes.length<=3,name);
    assert.ok(notes.filter(n=>n[0]==="jade").length<=1,name);
    for(const [kind,t,key,level,len,pan,bend,take] of notes){
      assert.ok(t>=3&&t<=3.2&&Number.isFinite(key)&&level>0&&level<1,name);
      assert.ok(len>0&&len<=durations[kind],name);
      assert.deepEqual([pan,bend,take],[-.25,0,2]);
      used.add(kind);
      bank.prepare(kind,key,level);
    }
  }
  assert.deepEqual(used,new Set(Object.keys(durations)));
  for(const d of samples){
    assert.ok(d.length<=24000*.8&&d.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
    assert.ok(d.some(x=>Math.abs(x)>.1));
    assert.ok(d[0]===0&&d.at(-1)===0);
  }
  bank.dispose();
});

test("the original tune repeats after sixteen beats on plucked strings and wood",()=>{
  const cycle=start=>Array.from({length:16},(_,i)=>{
    const notes=[];
    music.originalBeat({play:(kind,t,key)=>{
      assert.ok(["qin","glass","wood"].includes(kind)&&t>=2&&t<2.1);
      notes.push([kind,key]);
    }},i+start,2);
    return notes;
  });
  const motif=cycle(0);
  assert.deepEqual(cycle(16),motif);
  assert.deepEqual(motif.map(beat=>beat.find(([kind,k])=>kind!=="wood"&&k>=50)?.[1]||0),
    [55,62,0,67,69,0,67,59,57,52,0,62,59,0,55,0]);
});

// Exercise the same local worker payload and the synchronous fallback without
// needing sound hardware. A single cache entry must contain identical PCM.
function testBank(Worker){
  const {readFileSync}=require("node:fs"),vm=require("node:vm");
  const samples=[],scope={
    Worker,Float32Array,
    Blob:class{constructor(parts){this.source=parts.join("");}},
    URL:{createObjectURL:blob=>blob.source,revokeObjectURL(){}},
    setTimeout,clearTimeout
  };
  vm.runInNewContext(readFileSync(require.resolve("../js/instruments.js"),"utf8"),scope);
  const ctx={
    sampleRate:24000,
    createConvolver:()=>({connect(){}}),
    createGain:()=>({connect(){},gain:{}}),
    createBuffer(n,frames){
      const d=new Float32Array(frames);
      if(n===1)samples.push(d);
      return {getChannelData:()=>d};
    }
  };
  return {bank:scope.QiOrchestra.orchestra(ctx,{}),samples,ctx,captureSounds:scope.QiOrchestra.captureSounds};
}

test("captured stones use bounded, short sound buffers even without a stereo panner",()=>{
  const {ctx,captureSounds,samples}=testBank();
  const output={},voices=[];
  let attached=0;
  const route={
    connect(dest){this.dest=dest;attached++;},
    disconnect(){attached--;}
  };
  ctx.currentTime=2;
  ctx.createGain=()=>({...route,gain:{}});
  ctx.createBufferSource=()=>({...route,playbackRate:{},start(t){this.at=t;voices.push(this);}});
  const cue=captureSounds(ctx,output);
  cue("break","B",-.42);
  cue("feed","B",.32);
  assert.ok(voices[1].at>voices[0].at,"reduced motion separates splash from impact");
  ctx.currentTime=4;
  cue("foam","W",.1);
  assert.equal(voices[2].at,4);
  assert.notDeepEqual(samples[1],samples[2]);
  for(let n=0;n<12;n++){
    for(const kind of ["land","break","chip","foam","feed"])cue(kind,n%2?"W":"B",0);
  }
  assert.ok(samples.length<=11);
  for(const d of samples){
    assert.ok(d.length<=.6*ctx.sampleRate);
    assert.ok(d.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
    assert.ok(d.some(x=>Math.abs(x)>.5));
    assert.ok(d[0]===0&&d.at(-1)===0);
  }
  for(const src of voices){
    assert.equal(src.dest.dest,output);
    assert.ok(src.dest.gain.value>0&&src.dest.gain.value<1);
    src.onended();
  }
  assert.equal(attached,0);
});

test("background notes use the same PCM as live synthesis and coalesce duplicate requests",async()=>{
  let terminated=false;
  const {bank,samples}=testBank(class{
    constructor(source){
      this.scope={postMessage:data=>this.onmessage({data})};
      require("node:vm").runInNewContext(source,{self:this.scope,Float32Array});
    }
    postMessage(data){queueMicrotask(()=>this.scope.onmessage({data}));}
    terminate(){terminated=true;}
  });
  const original=testBank();
  const voices=[["bow",45,.51],["reed",67,.56],["qin",50,.71],["drum",65,.61],
    ["wood",268,.184],["jade",789,.146],["water",2,.058],["wind",-990,.086]];
  for(const args of voices){
    const job=bank.prefetch(...args);
    assert.ok(job);assert.equal(job,bank.prefetch(...args));
    await job;
    assert.equal(bank.cached(...args),true);
    bank.prepare(...args);original.bank.prepare(...args);
  }
  assert.equal(samples.length,voices.length);
  assert.deepEqual(samples,original.samples);
  bank.dispose();assert.equal(terminated,true);
});

test("blocked workers and termination during a pending note leave normal playback available",async()=>{
  for(const Worker of [undefined,class{constructor(){throw Error("restricted");}},class{postMessage(){}terminate(){}}]){
    const {bank}=testBank(Worker);
    const args=["stone",528,.7];
    const job=bank.prefetch(...args);
    bank.dispose();await job;
    assert.equal(bank.cached(...args),false);
    bank.prepare(...args);
    assert.equal(bank.cached(...args),true);
  }
});
