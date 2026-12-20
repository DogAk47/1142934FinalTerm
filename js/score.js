// 雨落棋亭 · a score for two voices and a changing pulse.
(function (root) {
  "use strict";
  // Tempo belongs to the record: time spent thinking, prisoners and liberties
  // never enter this calculation. Review and undo use only the visible prefix.
  function progress(moves,demo=false){
    const placed=moves.reduce((n,m)=>n+Number(!!m.p),0);
    const step=Math.min(64,placed*(demo?2:1));
    return {placed,step,bpm:60+step*.75,stage:Math.floor(step/16)};
  }
  // Written two-bar exchanges in D. Negative inflections slide up into a note.
  // Each entry: beat, MIDI pitch, touch, gate (seconds), optional bend in cents.
  const voices={
    question:[[0,50,.84,2.65],[1.56,57,.58,1.8,-194],[2.34,60,.43,1.64],[3.19,55,.54,2.8,62]],
    echo:[[.08,45,.61,2.8],[1.97,50,.48,2.5],[2.58,53,.32,1.6,-85]],
    turn:[[0,48,.62,2.1],[.84,55,.49,1.42],[1.57,57,.7,1.9,114],[3.12,50,.54,2.31]],
    held:[[0,43,.7,2.9],[1.74,50,.47,2.16],[2.21,55,.49,2.54,-181]],
    step:[[0,50,.74,1.43],[.81,57,.44,.71],[1.23,60,.58,1.1,-170],[2.49,55,.52,.9],[3.17,57,.71,1.7,68]],
    close:[[0,50,.74,.87],[.56,53,.39,.62],[.78,55,.48,.54],[1.29,57,.66,1.36,-172],[2.93,48,.57,.95],[3.49,55,.42,1.35]],
    run:[[0,45,.81,1.1],[.52,50,.53,.59],[1,55,.39,.44],[1.32,57,.58,.92,-96],[2.52,60,.46,.78],[2.93,57,.62,.69],[3.5,55,.48,.94]],
    space:[[0,38,.82,3.16],[2.57,50,.51,2.53]],
    // High reply, with a different contour from the plucked line.
    reflection:[[0,69,.52,2.74],[.93,67,.28,2.2],[2.46,62,.42,2.3]],
    jade:[[0,72,.48,2.5],[.45,69,.58,1.83],[1.79,65,.42,1.8],[2.48,67,.39,2.2,-53]],
    pool:[[.09,62,.52,2.74],[1.49,57,.32,2.31],[2.87,60,.37,2.59]],
    rising:[[0,62,.53,1.64],[.68,65,.39,1.49],[1.18,67,.47,.95],[1.84,69,.47,2.2]],
    moon:[[.23,74,.37,2.58],[1.66,69,.3,1.76],[2.53,67,.33,1.35],[3.13,65,.43,1.5]],
    sigh:[[0,69,.48,1.24,-48],[1.12,67,.47,.64],[1.74,65,.47,.85],[2.43,62,.55,2.48,-63]],
    wind:[[0,62,.58,1.79,-53],[1.98,60,.41,1.04],[3.01,57,.47,1.52]],
    late:[[.03,57,.42,1.92,-72],[1.83,60,.38,1.51],[2.49,62,.54,2.23,-106]],
    arc:[[0,65,.46,1.53],[.66,67,.32,.82],[1.06,69,.55,1.76,-83],[3.11,62,.42,1.74]],
    falling:[[0,72,.35,1.33],[.64,67,.47,2.23],[2.54,62,.42,1.85]],
    across:[[0,62,.54,2.41,-92],[2.24,57,.43,2.05,58]],
    quiet:[[0,69,.36,2.83]],
    rest:[]
  };
  const pairs=[
    ["question","reflection"],["echo","quiet"],["turn","sigh"],["space","rest"],
    ["held","jade"],["question","wind"],["turn","pool"],["space","quiet"],
    ["step","jade"],["held","wind"],["close","rising"],["echo","moon"],
    ["run","sigh"],["step","moon"],["close","reflection"],["space","rising"]
  ];
  const order=[
    [0,3,1,5,7,2,3,4,6,1,0,7],
    [0,6,5,4,1,8,7,2,9,3,4,5],
    [8,2,4,10,11,5,6,9,12,1,0,7],
    [10,13,9,12,0,14,8,11,6,4,12,15],
    [12,10,8,13,14,9,12,15,10,4,8,5]
  ];
  const drums=[
    [[0,1],[3.51,.36],[5.02,.63]],
    [[0,.61],[1.69,.35],[4,.84],[6.53,.4],[7.52,.36]],
    [[.02,.88],[1.54,.47],[2.92,.59],[4.48,.68],[7.19,.39]],
    [[0,.78],[.79,.32],[2.49,.57],[3.97,.87],[5.49,.4],[5.96,.66],[7.5,.51]],
    [[0,.97],[.53,.37],[1.44,.47],[2.79,.68],[3.57,.38],[4.02,.72],[5.51,.6],[6.03,.83],[7.05,.37],[7.55,.41]]
  ];
  const rim=[.76,2.5,3.71,5.24,6.78,7.76];
  const roots=[38,38,36,33,43,38,36,38,38,43,38,45,33,38,38,38];
  const shorten=[1,1,.84,.76,.66];
  const responses=["late","falling","arc","across","wind","quiet","pool","jade","sigh"];
  function phrase(stage,index){
    const seq=order[stage],cycle=Math.floor(index/seq.length);
    // Reroute the question and change the answering musician on later passes.
    const id=seq[(index+5*cycle)%seq.length];
    const [black,reply]=pairs[id];
    const vary=cycle>0&&reply!=="rest"&&(cycle+index)%4!==0;
    const white=vary?responses[(index+2*cycle)%responses.length]:reply;
    const line=[];
    const lift=stage>=3?.97:1;
    function add(kind,beat,key,v,len,pan,bend=0){
      line.push({kind,beat,key,v,len,pan,bend});
    }
    const back=stage===0&&index%3===1;
    const breathe=(index%5===3&&stage<4)||(stage===4&&index%7===5);
    const turn=index%4===2;
    const answerAt=[5.09,4.22,3.99,3.77,3.56][stage];
    for(const [b,k,v,len,slide] of voices[black]){
      if(back&&b>0)continue;
      add("qin",b*shorten[stage],k,v*lift,len*shorten[stage],-.29,slide);
    }
    if(!back){
      const type=["sigh","wind","across","late","arc"].includes(white)?"reed":"glass";
      for(const [b,k,v,len,slide] of voices[white]){
        const t=answerAt+b*(stage===0?.9:stage>=3?.77:1);
        if(t<7.91)add(type,t,k,v,len*shorten[stage],.32,slide);
      }
    }
    if(stage>=1&&id!==3){
      add("qin",.039,roots[id],.47,2.6,-.04);
      if(!breathe)add("qin",4.49,roots[id]+12,.31,1.9,-.14);
    }
    if(stage>=2){
      if(!breathe){
        const k=roots[id];
        add("bow",.012,k,.23+.077*stage,stage===2?3.8:3,-.34);
        if(stage>=3)add("bow",.46,k+7,.34,2.54,.42);
        add("bow",3.86,[41,43,36,45][index%4],.25+.061*stage,2.94,.14);
        if(stage===4)add("bow",4.14,[48,50,43,52][index%4],.32,2.5,-.22);
      }
      const pattern=breathe?0:stage===2?index%2:stage===3?2+index%2:4-index%2;
      for(const [b,intensity] of drums[pattern]){
        const low=intensity>.58;
        add("drum",b,low?65:91,intensity*(.44+.071*stage),1.6,low?-.03:.16);
      }
      if(!breathe)for(let i=0;i<stage-1;i++){
        const at=rim[(i*2+index)%rim.length];
        add("rim",at,turn?312:374,.25+.055*i,.27,.33);
      }
    }
    if(stage>=3&&!breathe){
      // The low reply comes closer to the end of its partner's phrase.
      add("qin",3.265,roots[id]+7,.46,.8,-.11);
      add("qin",6.58,50,.42,.8,-.27);
      if(stage===4){
        add("qin",6.96,53,.31,.52,-.24);
        add("qin",7.48,57,.56,.72,-.13,-156);
      }
      if(turn||stage===4)add("reed",.4,turn?57:62,.32,1.76,.19,-32);
    }
    return line.sort((a,b)=>a.beat-b.beat);
  }
  function beatEvents(beat,stage){
    const index=Math.floor(beat/8),cell=beat%8;
    return phrase(stage,index).filter(e=>Math.floor(e.beat)===cell);
  }
  function perform(group,beat,stage,time,seconds){
    let i=0;
    for(const e of beatEvents(beat,stage)){
      // Preserve the written swing. A near-silent touch should also sound softer.
      const variant=(beat+i++)%3;
      group.play(e.kind,time+(e.beat%1)*seconds,e.key,e.v,e.len,e.pan,e.bend,variant);
    }
  }

  // Material, resonance (or water take), level, length, optional delay.
  // A gesture has one main contact. Secondary layers are friction, air or water.
  const cues={
    tap:      [["wood",390,.132,.14]],
    start:    [["wood",238,.23,.20],["stone",605,.14,.11,.012]],
    flip:     [["wood",528,.125,.103],["wind",1230,.019,.16]],
    open:     [["wood",325,.151,.19],["wind",1070,.028,.37]],
    close:    [["wood",288,.112,.12],["wind",620,.020,.24]],
    export:   [["jade",922,.076,.32],["wood",352,.092,.13]],
    view:     [["wind",948,.051,.32]],
    sideB:    [["stone",506,.38,.16]],
    sideW:    [["stone",805,.35,.15]],
    easy:     [["wood",452,.137,.14]],
    normal:   [["wood",357,.16,.16]],
    hard:     [["wood",272,.18,.19],["stone",685,.12,.075,.009]],
    koi:      [["water",1,.074,.46],["jade",725,.098,.39]],
    flora:    [["wood",315,.15,.16],["wind",940,.029,.39]],
    cloud:    [["wind",680,.029,.52],["jade",819,.073,.52,.061]],
    sound:    [["wind",910,.029,.33],["wood",355,.109,.14,.022]],
    preview:  [["stone",624,.53,.17],["wood",342,.125,.2,.003]],
    blocked:  [["stone",324,.4,.117],["wood",218,.168,.105,.016]],
    passB:    [["wood",268,.184,.185],["wind",615,.036,.49]],
    passW:    [["wood",398,.15,.157],["wind",806,.033,.52]],
    inhale:   [["wind",-990,.086,.65],["water",2,.058,.38,.193]],
    exhale:   [["wind",718,.079,.65]],
    danger:   [["wood",195,.204,.16,.034],["wind",1410,.037,.23,.026]],
    rescue:   [["water",0,.133,.55,.047],["wind",868,.034,.61,.023]],
    aliveB:   [["jade",636,.151,.77,.074],["wind",802,.035,.64,.022]],
    aliveW:   [["jade",789,.146,.79,.071],["water",1,.091,.57,.037]],
    stamp:    [["wood",175,.27,.207],["stone",528,.18,.09,.009]],
    winB:     [["wood",193,.239,.21],["jade",586,.141,.76,.043],["wind",570,.040,.69]],
    winW:     [["wood",211,.203,.21],["jade",726,.144,.76,.042],["water",2,.091,.58]]
  };
  function gesture(group,name,at,pan=0,take=0){
    for(const [kind,key,level,length,delay=0] of cues[name]){
      group.play(kind,at+delay,key,level,length,pan,0,take);
    }
  }

  // Keep the original sixteen-beat motif at 90 BPM, played on muted strings.
  const originalLine=[55,62,0,67,69,0,67,59,57,52,0,62,59,0,55,0];
  function originalBeat(group,beat,at){
    const n=beat%16,key=originalLine[n];
    if(n%4===0)group.play("qin",at,n<8?43:38,.43,2.3,-.25);
    if(key)group.play(n%4===3?"glass":"qin",at+.037,key,n%4===0?.33:.41,1.46,.14,0,beat%3);
    if(n===5||n===13)group.play("wood",at+.065,282,.071,.16,-.13);
  }

  function playStone(group,time,side,x,serial){
    const variant=(serial+Math.abs(Math.round(x)))%3;
    group.play("stone",time,(side==="B"?528:791)+variant*11,.76,.17,x*.12,0,variant);
  }

  async function decode(ctx,data){
    const input=atob(data),out=new Uint8Array(input.length);
    for(let i=0;i<out.length;i++)out[i]=input.charCodeAt(i);
    return ctx.decodeAudioData(out.buffer);
  }
  async function layers(ctx){
    const [mist,surge]=await Promise.all(["mist","surge"].map(k=>decode(ctx,root.RainAudio[k])));
    return {mist,surge};
  }
  // Free time for the opening. The leap, apex and splashes share the flight
  // timeline. Each fish lands in the stereo position of its actual board point.
  function cinema(group,scene,origin,offset=0,landing=[-.4,.4]){
    function note(t,kind,key,volume,length,pan=0,bend=0){
      if(t>=offset)group.play(kind,origin+t,key,volume,length,pan,bend);
    }
    function water(t,duration,start,end,gain,pan=0){
      if(t>=offset)group.wash(origin+t,duration,start,end,gain,pan);
    }
    if(scene==="opening"){
      water(.01,2.42,480,2600,.072,-.36);
      note(.07,"bow",38,.53,3.17);
      note(.35,"qin",50,.73,2.5,-.25);
      note(1.13,"qin",57,.53,1.8,-.2,-190);
      note(1.69,"qin",60,.39,1.4,-.14);
      note(2.31,"glass",67,.51,1.75,.32,-55);
      water(2.26,1,450,3100,.11,.24);
      note(3.221,"stone",558,.98,.16);
      note(3.221,"drum",59,.83,1.81);
      note(3.249,"qin",43,.74,1.73,-.14);
      water(3.222,1.04,4900,460,.135,-.08);
      note(4.095,"glass",69,.46,1.15,.34);
      note(4.63,"glass",62,.4,1.08,.21);
      return;
    }
    note(.02,"qin",38,.95,2.7,-.09);
    note(.34,"glass",57,.58,1.8,landing[0]);
    note(.69,"glass",62,.49,1.9,landing[1]);
    water(.36,.95,190,1830,.141);
    note(1.22,"drum",58,.92,1.77);
    water(1.22,.81,3700,750,.174,-.41);
    water(1.343,1.07,4600,1460,.143,.42);
    note(1.22,"bow",38,.66,2.51,-.41);
    note(1.475,"bow",45,.51,2.1,.37);
    note(1.26,"qin",50,.82,1.67,-.29);
    note(1.73,"qin",57,.65,1.06,-.19,-180);
    note(2.04,"qin",60,.58,.88,-.12);
    note(2.31,"qin",55,.63,.96,-.03);
    note(2.34,"reed",67,.56,1.13,.27,-124);
    // Rise on a continuous breath, with one jade glint at the crest.
    note(2.23,"wind",-960,.148,.72,-.38);
    note(2.57,"wind",-1320,.115,.72,.44);
    note(2.98,"jade",816,.141,.78,.17);
    water(2.17,1.23,490,2960,.093);
    // A breath at the crest, then two independently located impacts.
    for(const [i,x] of landing.entries()){
      const t=4.05+.123*i;
      note(t,"drum",i?87:54,i?.68:1,1.85,x*.48);
      note(t,"stone",i?813:532,.53,.13,x);
      note(t+.049,"water",i,.157,.58,x);
      water(t,.28,6300,1600,.41,x);
      water(t+.014,1.24,1650,280,.29,x);
      water(t+.12,.91,4300,810,.129,-x);
      note(t+.22,"glass",i?69:62,.56,2.59,x);
    }
    note(4.08,"bow",38,.5,2.9,-.31);
    note(4.25,"bow",57,.29,2.55,.37);
    note(5.07,"qin",50,.64,2.61,-.24);
    note(5.32,"glass",67,.46,1.91,.38);
    note(5.83,"glass",62,.53,1.61,.24,-48);
    water(5.49,1.49,1800,410,.084);
  }

  // A short look-ahead on the audio clock keeps rendering independent of the
  // canvas frame rate. Every transport owns all of its future notes.
  function create(ctx,dest,effects=dest,ambient=dest,onError=()=>{}){
    const make=root.QiOrchestra.orchestra(ctx,dest);
    // Collect the actual cue list so the cache follows changes to the music.
    // Prefer the worker. On restricted devices, yield between uncached notes.
    const preparing=new Map();
    function prepare(scene){
      if(preparing.has(scene))return preparing.get(scene);
      const clips=[];
      cinema({wash(){},play(kind,at,key,level){
        if(!make.cached(kind,key,level))clips.push([kind,key,level]);
      }},scene,0);
      if(!clips.length)return null;
      const work=(async()=>{
        for(const args of clips){
          if(disposed)return;
          const pending=make.prefetch?.(...args);
          if(pending)await pending;
          if(disposed)return;
          if(!make.cached(...args)){
            await new Promise(resolve=>setTimeout(resolve,0));
            if(!disposed)make.prepare(...args);
          }
        }
      })().finally(()=>preparing.delete(scene));
      preparing.set(scene,work);
      return work;
    }
    const gain=1.8;
    let gestures=null,take=0,track="rain";
    let pulse=null,bed=null,foley=null,film=null,sounds=null,level=null,disposed=false;
    let section="",meter=progress([]),beat=0,next=0,timer=null,origin=0;
    // Predict just a few beats of PCM, never actual note times or moves.
    // perform() uses the identical accent, pitch and variation when it plays.
    const preview={play(kind,at,key,level,len,pan,bend,variant){
      make.prefetch(kind,key,level,variant);
    }};
    function anticipate(){
      if(!make.prefetch||!pulse)return;
      for(let i=0;i<3;i++){
        if(track==="original"){originalBeat(preview,beat+i,0);continue;}
        perform(preview,beat+i,meter.stage,0,1);
        // A move can switch phrases just before the next scheduled beat.
        if(meter.stage<4&&meter.step%16>=12)perform(preview,beat+i,meter.stage+1,0,1);
      }
    }
    function schedule(){
      if(!pulse)return;
      const now=ctx.currentTime;
      if(next<now-.04)next=now+.024; // never catch up with a burst
      if(next>now+.19)return;
      const seconds=track==="original"?60/90:60/meter.bpm;
      if(track==="original")originalBeat(pulse,beat++,next);
      else perform(pulse,beat++,meter.stage,next,seconds);
      next+=seconds;anticipate();
    }
    function stopBeats(){
      if(timer!==null){clearInterval(timer);timer=null;}
      pulse?.stop(ctx.currentTime,.083);pulse=null;
    }
    function startBeats(delay){
      pulse=make(gain);next=ctx.currentTime+delay;anticipate();
      schedule();timer=setInterval(()=>{
        try{schedule();}catch{dispose();onError();}
      },32);
    }
    function startLayer(){
      if(!sounds||!bed||level)return;
      const now=ctx.currentTime;
      const offset=Math.max(0,now-origin);
      level=bed.track(sounds.mist,now,offset,0,section==="count"?.128:.199,true,.62);
    }
    function startSurge(){
      if(!sounds||section!=="ending"||!film)return;
      const time=Math.max(origin,ctx.currentTime);
      const offset=time-origin;
      if(offset<6.95)film.track(sounds.surge,time,offset,7.01-offset,.48,false,.032);
    }
    layers(ctx).then(decoded=>{
      if(!disposed){sounds=decoded;startLayer();startSurge();}
    }).catch(()=>{ /* The live instruments can still play without an MP3 decoder. */ });
    function sync(mode,progression,enabled,offset=0,landing,selection="rain"){
      const old=meter;meter=progression;
      const nextSection=enabled?mode:"";
      const isBoard=["play","demo","review"].includes(nextSection);
      const isFilm=nextSection==="opening"||nextSection==="ending";
      const changed=track!==selection;
      track=selection;
      if(mode==="home"||mode==="opening")beat=0;
      if(section===nextSection&&!(changed&&isBoard)){
        // Coalesce rapid jumps through the game tree and cancel stale notes.
        if(isBoard&&(old.placed>meter.placed||
            (section==="review"&&old.placed!==meter.placed))){
          stopBeats();beat=Math.floor(meter.step/8)*8;startBeats(.275);
        }else if(isBoard&&old.stage!==meter.stage)anticipate();
        return;
      }
      section=nextSection;
      stopBeats();
      film?.stop();film=null;
      foley?.stop();foley=null;
      if(section==="study"||isBoard||isFilm)foley=make(gain,effects);
      const now=ctx.currentTime;
      if(isFilm){
        film=make(gain);origin=now+.015-offset;
        cinema({wash:foley.wash,play:(kind,...args)=>{
          (["stone","wind","water","jade"].includes(kind)?foley:film).play(kind,...args);
        }},section,origin,offset,landing);
        startSurge();
      }
      if(isBoard||["count","opening","home","setup"].includes(section)){
        if(!bed){
          bed=make(gain,ambient);
          if(!isFilm)origin=now;
          startLayer();
        }else if(level){
          level.cancelScheduledValues(now);
          level.setTargetAtTime(section==="count"?.128:.199,now,.25);
        }
      }else{
        bed?.stop(now,.13);bed=level=null;
      }
      if(isBoard&&track!=="spring"){
        if(section==="review")beat=Math.floor(meter.step/8)*8;
        startBeats(.21);
      }
    }
    function stone(side,x,serial){
      if(!foley)return;
      const t=ctx.currentTime+.003;
      playStone(foley,t,side,x,serial);
      pulse?.damp(t);
    }
    function effect(name,pan=0,delay=0){
      if(disposed)return;
      gestures??=make(1,effects);
      gesture(gestures,name,ctx.currentTime+delay,pan,take++%3);
    }
    function previewMusic(){
      const preview=make(gain);
      preview.play("qin",ctx.currentTime,50,.48,1.15);
      preview.stop(ctx.currentTime+1.18);
    }
    function position(){
      if(!film||ctx.state!=="running")return null;
      return Math.max(0,ctx.currentTime-origin);
    }
    function sampleAir(){
      if(!sounds||bed)return;
      const preview=make(gain,ambient);
      preview.track(sounds.mist,ctx.currentTime,4,1.15,.25,false,.05);
      preview.stop(ctx.currentTime+1.16);
    }
    function dispose(){
      disposed=true;clearInterval(timer);timer=null;make.dispose?.();gestures?.stop();
      pulse=bed=foley=film=sounds=level=null;
    }
    return {sync,stone,effect,previewMusic,position,sampleAir,prepare,dispose};
  }
  root.RainScore={progress,beatEvents,perform,originalBeat,gesture,playStone,layers,cinema,create};
  if(typeof module==="object"&&module.exports)module.exports=root.RainScore;
})(globalThis);
