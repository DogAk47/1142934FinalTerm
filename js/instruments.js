// 雨落棋亭 · physical and modal voices. Render short impulses on demand,
// then play them on the Web Audio clock. Nothing here needs a plug-in at run time.
(function instruments(root,background) {
  "use strict";
  const RATE=24000, TAU=Math.PI*2;
  function noise(seed){
    let x=seed|0;
    return ()=>{x=(Math.imul(1664525,x)+1013904223)|0;return x/2147483648;};
  }
  const hz=note=>440*2**((note-69)/12);
  function resonator(freq,seconds){
    const r=Math.exp(-1/(seconds*RATE)),a=2*r*Math.cos(TAU*freq/RATE),b=-r*r;
    let x=0,y=0;
    const norm=Math.sin(TAU*freq/RATE);
    return v=>{const u=a*x+b*y+norm*v;y=x;x=u;return u;};
  }
  // Two polarizations of the same string. A shorter, harder stroke excites
  // more upper partials. The delay compensates for the loss filter's phase.
  function plucked(d,pitch,force,variant,rng){
    const f=hz(pitch),p=RATE/f;
    for(let string=0;string<2;string++){
      const period=p*(string?1.0017:1);
      const n=Math.ceil(period),excite=new Float32Array(n);
      const contact=.178+variant*.042-.052*force;
      let smooth=0;
      for(let i=0;i<n;i++){
        const u=i/n;
        smooth+= (.14+force*.49)*(rng()-smooth);
        excite[i]=smooth*.74+(u<contact?u/contact:(1-u)/(1-contact))-.5;
      }
      let prev=0;
      const ring=new Float32Array(d.length);
      const damp=.47-.23*force, delay=period-damp;
      const loss=Math.exp(-1/(f*(string?.46:.93+.47*force)));
      for(let i=0;i<ring.length;i++){
        let v;
        if(i<n){
          v=excite[i]-.53*excite[(i+Math.round(n*contact))%n];
        }else{
          const pos=i-delay,j=Math.floor(pos),fract=pos-j;
          const a=ring[j]+fract*(ring[j+1]-ring[j]);
          v=loss*((1-damp)*a+damp*prev);
          prev=a;
        }
        ring[i]=v;d[i]+=v*(string?.275:1);
      }
    }
    const wood=[resonator(112,.019),resonator(237,.012),resonator(437,.008),resonator(911,.005)];
    const nail=resonator(2430,.00092);
    let dc=0,last=0,body=0;
    for(let i=0;i<d.length;i++){
      const t=i/RATE;
      dc+=.0102*(d[i]-dc);
      const x=d[i]-dc,edge=x-last;last=x;
      body+=(.2+.3*force)*(x-body);
      const scrape=t<.08?rng()*(.32*Math.exp(-t*245)+.032*Math.exp(-t*49)):0;
      const v=edge+scrape;
      d[i]=.65*x+.36*body+.035*wood[0](v)+.054*wood[1](v)+
           .047*wood[2](v)+.036*wood[3](v)+.14*nail(scrape);
    }
  }

  // A touched harmonic and a breathier sustained reply have separate onsets.
  function overtones(d,pitch,force,flute,rng){
    const f=hz(pitch),wind=resonator(f*2,.0012);
    let air=0;
    if(!flute){
      // Each exponentially fading partial is a second-order oscillator.
      // Advance it recursively instead of evaluating sin/exp per audio sample.
      const partials=[[1,.78,1.52],[2.003,.23,2.08],[3.0014,.32,2.79],
        [4.027,.14,3.5],[6.019,.16*force,5.2],[7.011,.087*force,8],[1.004,.17,.92,.4]];
      for(const [ratio,weight,decay,phase=0] of partials){
        const w=TAU*f*ratio/RATE,r=Math.exp(-decay/RATE),a=2*r*Math.cos(w),b=r*r;
        let u=weight*Math.sin(phase),v=weight*Math.sin(phase-w)/r;
        for(let i=0;i<d.length;i++){
          d[i]+=phase?u*Math.min(1,6*i/RATE):u;
          const next=a*u-b*v;v=u;u=next;
        }
      }
      for(let i=0;i<.19*RATE;i++){
        air+=.28*(rng()-air);
        d[i]+=wind(air)*.22*Math.exp(-66*i/RATE);
      }
      return;
    }
    for(let i=0;i<d.length;i++){
      const t=i/RATE,x=TAU*f*t;
      air+=.28*(rng()-air);
      const fade=Math.min(1,t/.125)*Math.exp(-t*.61);
      const vib=Math.min(1,Math.max(0,(t-.21)*1.8));
      const a=x-.73*Math.exp(-t*21)+vib*.23*Math.sin(30*t+.4*Math.sin(7*t));
      d[i]=(.84*Math.sin(a)+.21*Math.sin(2*a+.18*Math.cos(11*t))+
            .109*force*Math.sin(3*a)+.032*Math.sin(a*4-.27))*
            fade*(.9+.08*Math.sin(6*t)+.035*Math.sin(19*t))+
            wind(air)*(.069*Math.exp(-t*10)+.019*fade);
    }
  }

  // Three slightly unsynchronised players. Their higher partials bloom later.
  function bowed(d,pitch){
    for(const [j,drift] of [-.0042,.0012,.0055].entries()){
      const rate=TAU*hz(pitch)*(1+drift)/RATE;
      let x=j*2.14;
      for(let i=0;i<d.length;i++){
        const t=i/RATE,rise=Math.min(1,t/(.65+j*.1));
        x+=rate*(1+.0022*Math.sin((27+j)*t+j));
        const a=Math.sin(x),c=2*Math.cos(x),b=c*a;
        const h3=c*b-a,h4=c*h3-b,h5=c*h4-h3,h7=c*(c*h5-h4)-h5;
        d[i]+=rise*(.82+.15*Math.sin(t*2+j))*(a-.46*b+.32*h3+
            rise*(.22*h4-.21*h5+.114*h7));
      }
    }
  }
  function percussion(d,kind,f,force,rng){
    const wood=kind==="rim", stone=kind==="stone";
    const modes=stone?[[1,.018,1],[1.42,.011,.6],[2.64,.009,.58],[4.08,.006,.38],[.38,.043,.48]]:
      wood?[[1,.045,.8],[1.62,.027,.46],[2.31,.012,.34],[4.12,.011,.21]]:
      [[1,.48,.86],[1.54,.26,.53],[2.23,.166,.39],[2.66,.20,.2],[3.48,.1,.21],[5.22,.055,.125]];
    for(const [ratio,decay,level] of modes){
      let gain=level,phase=0,fall=1;
      const drift=stone?.15:wood?.064:.43;
      const retain=Math.exp(-1/(RATE*decay)), slide=Math.exp(-1/(RATE*(stone?.0014:.032)));
      for(let i=0;i<d.length;i++){
        phase+=TAU*f*ratio*(1+drift*fall)/RATE;
        d[i]+=gain*Math.sin(phase);gain*=retain;fall*=slide;
      }
    }
    const skin=resonator(stone?2140:wood?720:264,.0017);
    let a=0;
    for(let i=0;i<d.length;i++){
      const t=i/RATE;
      a+=(stone?.83:wood?.33:.124)*(rng()-a);
      const grit=stone?1.1*Math.exp(-t*505):wood?.92*Math.exp(-t*133):.41*Math.exp(-t*48);
      d[i]+=(a+skin(a)*.68)*grit*(.6+.55*force);
    }
  }

  // Excite a short wooden cavity or the denser, inharmonic modes of jade.
  // Contact, grain and resonance all come from the same strike.
  function contact(d,jade,f,rnd){
    const modes=jade?
      [[.47,.036,.24],[1,.155,.68],[1.038,.089,.24],[1.78,.111,.48],[2.65,.07,.31],[4.13,.025,.16]]:
      [[.56,.029,.39],[1,.021,.92],[1.67,.012,.61],[2.87,.009,.57],[4.54,.005,.32]];
    const taps=Math.ceil(.009*RATE);
    let grain=0;
    for(let i=0;i<taps;i++){
      grain+=.73*(rnd()-grain);
      d[i]=grain*Math.exp(-i/(RATE*.00135));
    }
    for(const [ratio,decay,weight] of modes){
      const hz=f*ratio*(1+.012*rnd()),retain=Math.exp(-1/(RATE*decay));
      const a=2*retain*Math.cos(TAU*hz/RATE),b=-retain*retain;
      const end=Math.min(d.length,Math.ceil(7*decay*RATE));
      let y=0,x=Math.sin(TAU*hz/RATE)*weight*(1+.23*rnd());
      for(let i=0;i<end;i++){
        const next=a*x+b*y;
        d[i]+=x;y=x;x=next;
      }
    }
    // A pair of quiet, early reflections in the wooden pavilion.
    const near=419,far=887;
    for(let i=d.length-1;i>=near;i--)d[i]+=.11*d[i-near]+(i>=far?.054*d[i-far]:0);
  }

  // Filtered air changes colour with the gesture. A negative key draws
  // the breath in, a positive one lets it trail away.
  function breeze(d,key,rnd){
    const cutoff=Math.abs(key)*TAU/RATE;
    const cavity=resonator(Math.abs(key)*.44,.0022);
    let soft=0,base=0,flutter=0,veil=0;
    for(let i=0;i<d.length;i++){
      const u=i/d.length,x=key<0?1-u:u;
      const energy=Math.min(1,x*5.7)*(1-x)**2;
      flutter+=.002*(rnd()-flutter);
      const flow=cutoff*(.35+.76*energy);
      soft+=flow*(rnd()-soft);veil+=flow*(soft-veil);
      base+=.036*(veil-base);
      d[i]=energy*(veil-base+.23*cavity(soft))*(1+6*flutter);
    }
  }

  // The surface rustles in little clusters. Leave the deeper, rising
  // air pockets to the fish so a rescue never sounds like feeding.
  function ripple(d,size,rnd){
    const unit=()=>.5+.5*rnd();
    const roll=resonator(184+size*47,.004);
    let low=0,last=0;
    for(let i=0;i<d.length;i++){
      const t=i/RATE;
      low+=.14*(rnd()-low);last+=.03*(low-last);
      d[i]=(.44*roll(low)+.43*(low-last))*Math.min(1,t*22)*Math.exp(-t*8);
    }
    for(let j=0;j<52;j++){
      const start=Math.floor((.009+unit()**1.65*.38)*RATE);
      const ring=resonator(540+size*178+2260*unit()**2,.002+.007*unit());
      const level=(.018+.18*unit())*(1-start/d.length)**3;
      const end=Math.min(d.length,start+1450);
      for(let i=start;i<end;i++)d[i]+=ring(i===start?level:0);
    }
  }

  function lengthOf(kind){
    const seconds={qin:3.42,glass:3.4,reed:3.8,bow:4.6,drum:1.87,rim:.4,stone:.178,
      wood:.21,jade:.8,wind:.72,water:.58}[kind];
    return Math.floor(RATE*seconds);
  }
  function sample(ctx,kind,key,force,variant){
    const buffer=ctx.createBuffer(1,lengthOf(kind),RATE);
    renderSample(buffer.getChannelData(0),kind,key,force,variant);
    return buffer;
  }
  function renderSample(d,kind,key,force,variant){
    const rnd=noise(99473*key+variant*2137+Math.round(12*force));
    if(kind==="water")ripple(d,key,rnd);
    else if(kind==="wood"||kind==="jade")contact(d,kind==="jade",key,rnd);
    else if(kind==="wind")breeze(d,key,rnd);
    else if(kind==="qin")plucked(d,key,force,variant,rnd);
    else if(kind==="bow")bowed(d,key);
    else if(kind==="glass"||kind==="reed")overtones(d,key,force,kind==="reed",rnd);
    else percussion(d,kind,key,force,rnd);
    const attack=(kind==="qin"?.0015:kind==="glass"?.005:kind==="reed"?.028:kind==="stone"?.0003:
      kind==="wood"||kind==="jade"?.0004:.001)*RATE;
    const tail=Math.min(.09*RATE,d.length/5);
    let peak=0;
    for(let i=0;i<d.length;i++){
      d[i]*=Math.min(1,i/attack,(d.length-1-i)/tail);
      peak=Math.max(peak,Math.abs(d[i]));
    }
    const scale=.91/Math.max(.01,peak);
    for(let i=0;i<d.length;i++)d[i]*=scale;
  }
  if(background){
    root.onmessage=({data:{id,kind,key,strength,variant}})=>{
      const pcm=new Float32Array(lengthOf(kind));
      renderSample(pcm,kind,key,strength,variant);
      root.postMessage({id,pcm},[pcm.buffer]);
    };
    return;
  }

  // Early reflections and a diffuse, darker tail. Send level varies by depth.
  function chamber(ctx){
    const rate=ctx.sampleRate,n=Math.floor(rate*2.6);
    const ir=ctx.createBuffer(2,n,rate),rnd=noise(969);
    for(let j=0;j<2;j++){
      const d=ir.getChannelData(j);let y=0;
      for(let i=Math.round((.037+.004*j)*rate);i<n;i++){
        const t=i/rate-.036;
        y+=.36*(rnd()-y);
        d[i]=y*Math.min(t/.083,1)*Math.exp(-t*2.42);
      }
      for(const [time,v] of [[.021,1.1],[.043,.94],[.062,-.78],[.102,.65]])
        d[Math.round((time+j*.005)*rate)]+=v;
    }
    return ir;
  }

  function orchestra(ctx,dest) {
    const rack=new Map();
    const reverb=ctx.createConvolver();
    reverb.buffer=chamber(ctx);
    const wet=ctx.createGain();wet.gain.value=1.22;
    reverb.connect(wet);wet.connect(dest);
    function voice(kind,key,volume,variant){
      const strength=volume<.32?.2:volume<.66?.53:.91;
      if(kind==="glass"||kind==="reed")variant=0;
      const id=kind==="bow"?"bow/"+key:kind+"/"+key+"/"+strength+"/"+variant;
      return {id,strength,variant};
    }
    function remember(id,buffer){
      if(rack.has(id))rack.delete(id);
      else if(rack.size>=112)rack.delete(rack.keys().next().value);
      rack.set(id,buffer);
      return buffer;
    }
    function clip(kind,key,volume,take){
      const {id,strength,variant}=voice(kind,key,volume,take);
      return remember(id,rack.get(id)||sample(ctx,kind,key,strength,variant));
    }
    // The same offline synthesizer runs in a single worker. Playback never
    // waits for a prediction. A missing clip still uses the original path.
    const jobs=new Map();
    let worker=null,disabled=typeof Worker!=="function",watchdog=0;
    function stopWorker(){
      disabled=true;clearTimeout(watchdog);
      worker?.terminate();worker=null;
      for(const job of jobs.values())job.finish();
      jobs.clear();
    }
    function watch(){
      clearTimeout(watchdog);
      if(jobs.size)watchdog=setTimeout(stopWorker,1400);
    }
    function startWorker(){
      // A blob URL also works when index.html was opened directly from a ZIP
      // extraction. Only this function's own static source is used.
      const url=URL.createObjectURL(new Blob(["(",instruments.toString(),")(self,true);"],{type:"text/javascript"}));
      try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
      worker.onerror=worker.onmessageerror=e=>{e.preventDefault();stopWorker();};
      worker.onmessage=({data:{id,pcm}})=>{
        const job=jobs.get(id);
        if(!job)return;
        try{
          if(!rack.has(id)){
            const buffer=ctx.createBuffer(1,pcm.length,RATE);
            buffer.getChannelData(0).set(pcm);
            remember(id,buffer);
          }
          jobs.delete(id);job.finish();watch();
        }catch{stopWorker();}
      };
    }
    group.prefetch=(kind,key,volume,take=0)=>{
      if(disabled)return;
      const {id,strength,variant}=voice(kind,key,volume,take);
      if(rack.has(id))return;
      if(jobs.has(id))return jobs.get(id).promise;
      if(jobs.size>=24)return;
      try{
        if(!worker)startWorker();
        let finish;
        const promise=new Promise(resolve=>{finish=resolve;});
        jobs.set(id,{promise,finish});
        if(jobs.size===1)watch();
        worker.postMessage({id,kind,key,strength,variant});
        return promise;
      }catch{stopWorker();}
    };
    group.dispose=stopWorker;
    // Use one group per transport for fast cancellation of all scheduled voices.
    function group(mix=1,output=dest){
      const dry=ctx.createGain(),send=ctx.createGain(),nodes=new Set();
      dry.gain.value=send.gain.value=mix;
      dry.connect(output);
      if(output===dest)send.connect(reverb);
      function route(src,amp,pan,depth){
        const p=ctx.createStereoPanner?.()||ctx.createGain();
        if(p.pan)p.pan.value=pan;
        src.connect(amp);amp.connect(p);p.connect(dry);
        let effect;
        if(depth&&output===dest){
          effect=ctx.createGain();effect.gain.value=depth;p.connect(effect);effect.connect(send);
        }
        nodes.add(src);
        src.onended=()=>{nodes.delete(src);src.disconnect();amp.disconnect();p.disconnect();effect?.disconnect();};
      }
      function play(kind,at,key,level,duration=2.55,pan=0,bend=0,variant=0){
        const isDrum=kind==="drum",qin=kind==="qin",glass=kind==="glass",reed=kind==="reed";
        const src=ctx.createBufferSource();
        src.buffer=clip(kind,key,level,variant);
        const v=ctx.createGain();
        const lift={qin:.343,glass:.19,reed:.173,bow:.205,drum:.642,rim:.192,stone:.435,
          wood:1,jade:1,water:1,wind:1}[kind];
        const len=Math.min(duration,src.buffer.duration);
        const vol=level*lift;
        v.gain.setValueAtTime(vol,at);
        const release=Math.min(len*.5,kind==="bow"?.68:reed?.34:qin?.17:.091);
        v.gain.setValueAtTime(vol,at+len-release);
        v.gain.linearRampToValueAtTime(0,at+len);
        if(qin||glass||reed){
          const base=variant?1.3:-1.3;
          src.detune.setValueAtTime(bend||base+(qin?6:0),at);
          if(bend){
            const delay=Math.min(len*.18,.087);
            src.detune.setValueAtTime(bend,at+delay);
            src.detune.exponentialRampToValueAtTime(Math.sign(bend)*1.5,at+Math.min(len*.61,.31));
          }else src.detune.linearRampToValueAtTime(base,at+.071);
          if(qin&&len>.48){
            // Light left-hand inflection after the attack, not a permanent vibrato.
            src.detune.linearRampToValueAtTime(-4,at+.44);
            for(let i=0;i<5;i++)src.detune.linearRampToValueAtTime(base+(i%2?-4:7),at+.57+i*.114);
          }
        }
        route(src,v,pan,kind==="bow"?.51:reed?.63:glass?.71:qin?.37:isDrum?.32:kind==="stone"?.066:.17);
        src.start(at);src.stop(at+len+.006);
      }
      function wash(at,duration,from,to,power,pan=0){
        const b=ctx.createBuffer(1,Math.ceil(duration*RATE),RATE);
        const d=b.getChannelData(0),random=noise(412+Math.round(from));
        for(let i=0;i<d.length;i++){
          const u=i/d.length;
          d[i]=random()*Math.sin(Math.PI*u)**1.7;
        }
        const src=ctx.createBufferSource(),tone=ctx.createBiquadFilter();
        src.buffer=b;tone.type="bandpass";tone.Q.value=.81;
        tone.frequency.setValueAtTime(from,at);tone.frequency.exponentialRampToValueAtTime(to,at+duration);
        const gain=ctx.createGain();gain.gain.value=power;
        const p=ctx.createStereoPanner?.()||ctx.createGain();if(p.pan)p.pan.value=pan;
        src.connect(tone);tone.connect(gain);gain.connect(p);p.connect(dry);
        nodes.add(src);
        src.onended=()=>{nodes.delete(src);src.disconnect();tone.disconnect();gain.disconnect();p.disconnect();};
        src.start(at);
      }
      function track(buffer,at,off,length,level,loop=false,fade=.09){
        const src=ctx.createBufferSource(),amp=ctx.createGain();
        src.buffer=buffer;src.loop=loop;
        amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(level,at+fade);
        route(src,amp,0,0);
        src.start(at,off%buffer.duration);
        if(length>0){
          amp.gain.setValueAtTime(level,at+Math.max(fade,length-.42));
          amp.gain.linearRampToValueAtTime(0,at+length);src.stop(at+length+.005);
        }
        return amp.gain;
      }
      function damp(time,ratio=.84){
        for(const a of [dry.gain,send.gain]){
          a.cancelScheduledValues(time);a.setTargetAtTime(mix*ratio,time,.011);
          a.setTargetAtTime(mix,time+.066,.083);
        }
      }
      function stop(at=ctx.currentTime,duration=.05){
        for(const a of [dry.gain,send.gain]){
          a.cancelScheduledValues(at);a.setTargetAtTime(0,at,Math.max(.002,duration*.2));
        }
        for(const node of nodes)node.stop(at+duration);
        // Disconnect each group when the last scheduled node is silent.
        const tidy=()=>{dry.disconnect();send.disconnect();};
        if(!nodes.size)tidy();
        else for(const node of nodes)node.addEventListener("ended",()=>{if(!nodes.size)tidy();},{once:true});
      }
      return {play,wash,track,damp,stop};
    }
    // Populate the same bounded cache used by play(), without scheduling a voice.
    group.prepare=(kind,key,level)=>{clip(kind,key,level,0);};
    group.cached=(kind,key,level)=>rack.has(voice(kind,key,level,0).id);
    return group;
  }
  // Short ceramic chime with the felted knock of a wooden striker. Cache the
  // five pitches separately so hovering doesn't allocate a bank of oscillators.
  function menuChime(ctx,output){
    const clips=new Map();
    let current=null;
    function release(){
      if(!current)return;
      current.gain.setTargetAtTime(0,ctx.currentTime,.012);
      current=null;
    }
    function play(hz){
      if(!clips.has(hz)){
        const b=ctx.createBuffer(1,Math.round(.44*RATE),RATE);
        const d=b.getChannelData(0),rng=noise(Math.round(hz*431));
        const click=resonator(1440,.0027);
        for(const [ratio,duration,volume] of [[.5,.046,.046],[1,.089,.104],[2.013,.081,.052],[2.74,.041,.026],[4.17,.018,.023],[5.34,.013,.011]]){
          const fall=Math.exp(-1/(RATE*duration)),angle=TAU*hz*ratio/RATE;
          let phase=0,amp=volume;
          for(let i=0;i<d.length;i++){
            d[i]+=Math.sin(phase)*amp;phase+=angle;amp*=fall;
          }
        }
        for(let i=0;i<d.length;i++){
          const grain=rng();
          d[i]+=(.018*grain+.03*click(grain))*Math.exp(-i/(.007*RATE));
          d[i]*=Math.min(1,i/32,(d.length-1-i)/700);
        }
        clips.set(hz,b);
      }
      release();
      const node=ctx.createBufferSource(),level=current=ctx.createGain();
      node.buffer=clips.get(hz);node.connect(level);level.connect(output);
      // A click in the same gesture replaces a pending hover.
      node.start(ctx.currentTime+.045);
      node.onended=()=>{node.disconnect();level.disconnect();if(current===level)current=null;};
    }
    play.release=release;
    return play;
  }
  // Small impacts arrive irregularly. Each chip or bubble dies away in
  // milliseconds, so a capture has texture without spelling out a melody.
  function scatter(d,kind,take){
    const foam=kind==="foam",water=foam||kind==="feed";
    const drift=foam?.17:water?.365:0;
    const rnd=noise(7951+take*199+(water?911:0));
    const unit=()=>.5+.5*rnd();
    function grain(at,hz,decay,level){
      const start=Math.round(at*RATE),span=decay*RATE;
      const end=Math.min(d.length,start+Math.ceil(6*span));
      const step=TAU*hz/RATE,damping=Math.exp(-1/span);
      let phase=0,amp=1;
      for(let i=start;i<end;i++){
        // Air pockets change size as they escape the surface.
        phase+=step*(1-drift*amp);
        d[i]+=Math.sin(phase)*level*amp*Math.min(1,(i-start)/(water?36:7));
        amp*=damping;
      }
    }
    if(water){
      // Only the last intake disturbs the deeper water.
      if(!foam){
        grain(.006,164+68*unit(),.027,.22);
        grain(.024+.017*unit(),416+122*unit(),.014,.54);
        grain(.058+.038*unit(),575+270*unit(),.011,.39);
      }
      for(let n=0;n<127;n++){
        const at=.494*unit(),size=unit();
        const env=foam?Math.min(1,at*7)*Math.exp(-at*6):Math.min(1,at*16)*Math.exp(-at*4.9);
        grain(at,(foam?840:405)+1810*size**2,.004+.009*(1-size),
          (.08+.28*unit())*(1-.30*size)*env);
      }
    }else{
      // A shell breaking against wood, then the quieter chips bouncing.
      for(let n=0;n<12;n++){
        const at=n?.011+.212*unit()**1.25:0;
        const f=n?750+1560*unit():420+136*unit(),v=n?.63*unit()*Math.exp(-at*9):1;
        grain(at,f,.010,v*.73);
        grain(at,f*1.71,.006,v*.58);
        grain(at,f*2.84,.004,v*.37);
      }
    }
    let low=0,body=0,peak=0;
    for(let i=0;i<d.length;i++){
      const t=i/RATE;
      low+=(water?.17:.47)*(rnd()-low);body+=.05*(low-body);
      const wash=water?(foam?.18:.57)*Math.min(1,t*(foam?11:23))*Math.exp(-t*7):
        1.08*Math.exp(-t*160)+.33*Math.min(1,t*26)*Math.exp(-t*12);
      d[i]=(d[i]+(low-body)*wash)*Math.min(1,i/12,(d.length-1-i)/480);
      peak=Math.max(peak,Math.abs(d[i]));
    }
    for(let i=0;i<d.length;i++)d[i]/=peak;
  }

  function captureSounds(ctx,output){
    const clips=new Map();
    const variants={shell:0,foam:0,feed:0};
    let lastBreak=-1;
    return function play(kind,side,pan){
      const landing=kind==="land",shell=kind==="break"||kind==="chip";
      const name=shell?"shell":kind;
      const take=landing?Number(side==="W"):variants[name]++%3;
      const id=name+take;
      if(!clips.has(id)){
        const b=landing?sample(ctx,"stone",take?791:528,.91,0):
          ctx.createBuffer(1,Math.round(RATE*(shell?.34:.58)),RATE);
        if(!landing)scatter(b.getChannelData(0),name,take);
        clips.set(id,b);
      }
      const src=ctx.createBufferSource(),v=ctx.createGain(),p=ctx.createStereoPanner?.();
      src.buffer=clips.get(id);
      const soft=kind==="chip"||kind==="foam";
      src.playbackRate.value=(soft?1.12:1)*(side==="W"?1.035:.98);
      v.gain.value=landing?.57:soft?.12:shell?.31:.28;
      src.connect(v);
      if(p){p.pan.value=Math.max(-1,Math.min(1,pan));v.connect(p);p.connect(output);}
      else v.connect(output);
      src.onended=()=>{src.disconnect();v.disconnect();p?.disconnect();};
      // Reduced motion can deliver both events in the same frame.
      const now=ctx.currentTime;
      if(kind==="break")lastBreak=now;
      src.start(kind==="feed"?Math.max(now,lastBreak+.12):now);
    };
  }
  root.QiOrchestra={orchestra,menuChime,captureSounds};
})(globalThis);
