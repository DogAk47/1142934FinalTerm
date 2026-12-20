(async () => {
  "use strict";
  const root=document.getElementById("qi-journey");
  const runtime=window.QiRuntime;
  runtime.started=true;
  if(runtime.basic||!runtime.canDraw())return window.QiBasic.open();
  const get=selector=>root.querySelector(selector);
  const all=selector=>Array.from(root.querySelectorAll(selector));
  const landscape=get(".sky");
  const canvas=get(".world");
  const audioBtn=get(".voice");
  const Landing=window.QiLanding,Cinema=window.QiCinema;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const pi=Math.PI,tau=pi*2;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi));
  const ease=t=>1-Math.pow(1-clamp(t),3);
  const abc="ABCDEFGHJ";
  const point=(col,row)=>abc[col]+(9-row);
  const xOf=p=>abc.indexOf(p[0])-4;
  const zOf=p=>5-Number(p[1]);
  const seed = start => () => {
    start = (Math.imul(start,1664525) + 1013904223) >>> 0;
    return start / 4294967296;
  };
  function context(canvas, w, h, scale) {
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    const c = canvas.getContext("2d");
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    return c;
  }
  function stroke(c,x1,y1,x2,y2,color,size) {
    c.strokeStyle = color;
    c.lineWidth = size;
    c.beginPath();
    c.moveTo(x1,y1);
    c.lineTo(x2,y2);
    c.stroke();
  }
  function circle(c,x,y,r,fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fill();
  }
  function oval(c,x,y,w,h,angle,fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x,y,w,h,angle,0,tau);
    c.fill();
  }
  function haze(c,x,y,rx,ry,color) {
    c.save();
    c.translate(x,y);
    c.scale(rx,ry);
    const g = c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+"00");
    circle(c,0,0,1,g);
    c.restore();
  }
  function grain(c,w,h,count,random) {
    c.save();
    for (let i=0;i<count;i++) {
      const x=random()*w, y=random()*h;
      c.fillStyle = random()>.48 ? "#69472513" : "#fffdf029";
      c.fillRect(x,y,random()*1.7+.3,random()+.38);
      if (i%65===0) stroke(c,x,y,x+random()*10-5,y+random()*5-2.5,"#6634110c",.6);
    }
    c.restore();
  }
  function paintLandscape() {
    const rand=seed(39133);
    const c=context(landscape,1000,650,1.6);
    c.save();c.translate(0,-27);c.scale(1,1.1);
    const sky=c.createLinearGradient(0,0,65,650);
    sky.addColorStop(0,"#e2d3b6");
    sky.addColorStop(.4,"#fff3d5");
    sky.addColorStop(.77,"#e8e6d2");
    sky.addColorStop(1,"#e2dfc7");
    c.fillStyle=sky;
    c.fillRect(0,0,1000,650);
    for(let i=0;i<95;i++) haze(c,rand()*1000,rand()*650,60+rand()*180,12+rand()*75,i%2?"#bfaa8114":"#fffbee30");
    const narrow = root.clientWidth <= 580;
    const sunX=-850;
    const sunY=narrow?102:89;
    c.save();
    c.translate(sunX,sunY);
    c.scale(1,650*landscape.clientWidth/(1000*landscape.clientHeight));
    c.translate(-sunX,-sunY);
    haze(c,sunX,sunY,94,94,"#d1845037");
    circle(c,sunX,sunY,34,"#e37645");
    for(let j=0;j<38;j++) {
      const dy=rand()*66-33;
      const r=Math.sqrt(34*34-dy*dy);
      stroke(c,sunX-r,sunY+dy,sunX+r,sunY+dy,"#fae6bd22",rand()*2.3);
    }
    for(let j=0;j<11;j++) haze(c,sunX+rand()*100-50,sunY+27+rand()*26,140,rand()*8+1,"#fff4dba0");
    c.restore();
    function pine(x,y,h,ink,lean) {
      c.save();
      c.translate(x,y);
      c.scale(h/60,h/60);
      c.lineCap="round";
      const bend = t => lean*t*t+Math.sin(t*7)*1.45;
      for (let i=0;i<12;i++) stroke(c,bend(i/12),-i*5,bend((i+1)/12),-5*(i+1),ink,3.4-i*.23);
      for(let i=0;i<11;i++) {
        const t=.3+i*.067, sign=i%2===0?1:-1;
        const baseX=bend(t), baseY=-60*t;
        const tipX=baseX+sign*(.6+rand()*.7)*(24-16*t);
        const tipY=baseY-3+rand()*3;
        stroke(c,baseX,baseY,tipX,tipY,ink,1.35);
        for(let k=0;k<11;k++) {
          const px=tipX+(rand()-.5)*(23-13*t), py=tipY-rand()*4.6;
          oval(c,px,py,2+rand()*5,rand()*1.8+.65,rand()*.5-.25,ink);
        }
      }
      c.restore();
    }
    c.save();
    c.scale(1,.73);
    function ridge(knots,color,depth,roughness,trees) {
      const outline=[];
      const phases=Array.from({length:7},()=>rand()*tau);
      let seg=0;
      for(let x=0;x<=1000;x++) {
        if(x>knots[seg+1][0]) seg++;
        const [ax,ay]=knots[seg], [bx,by]=knots[seg+1];
        const t=(x-ax)/(bx-ax);
        let y=ay+(by-ay)*t;
        for(let j=0;j<phases.length;j++) y+=roughness*Math.sin(x*(.045*Math.pow(2.17,j))+phases[j])*Math.pow(.56,j);
        outline.push(y+roughness*(rand()-.5)*.35);
      }
      c.save();
      c.beginPath();
      c.moveTo(0,690);
      for(let x=0;x<=1000;x++) c.lineTo(x,outline[x]);
      c.lineTo(1000,690);
      c.closePath();
      c.clip();
      for(let x=0;x<1000;x+=2) {
        const y=outline[x];
        const g=c.createLinearGradient(x,y,x,y+depth);
        g.addColorStop(0,color+"ea");
        g.addColorStop(.34,color+"bc");
        g.addColorStop(1,color+"00");
        c.fillStyle=g;
        c.fillRect(x,y-10,2.3,depth+10);
      }
      for(let k=0;k<1550;k++) {
        const x=Math.floor(rand()*1000);
        if(x>257 && x<743) continue;
        const y=outline[x]+rand()*depth*.4-4;
        const dy=rand()*depth*.63;
        const dx=(x>500?-1:1)*(dy*(.1+rand()*.52)+10*Math.sin(x/11));
        const light=outline[Math.min(1000,x+6)]>outline[Math.max(0,x-6)];
        c.strokeStyle=light?"#fff9e712":color+"21";
        c.lineWidth=.25+rand()*rand()*8;
        c.beginPath();
        c.moveTo(x,y);
        c.bezierCurveTo(x+dx*.45,y+dy*.4,x+dx*.35,y+dy*.75,x+dx,y+dy);
        c.stroke();
      }
      c.restore();
      if(trees) {
        for(let n=0;n<160;n++) {
          const i=Math.floor(rand()*1000);
          if(i>240 && i<760) continue;
          pine(i,outline[i]+2,trees*(.13+rand()*.7),color+"cd",rand()*10-5);
        }
      }
      return outline;
    }
    ridge([[0,175],[50,228],[111,298],[220,225],[360,356],[620,315],[722,242],[788,265],[838,200],[872,223],[927,133],[954,166],[980,132],[1000,139]],"#c1c4b7",190,6,0);
    ridge([[0,276],[56,309],[98,377],[182,335],[237,281],[366,344],[646,425],[749,345],[766,368],[791,300],[823,295],[855,239],[884,281],[921,239],[947,211],[970,231],[1000,181]],"#8fa6a0",183,7.7,0);
    for(let i=0;i<45;i++) haze(c,rand()*1000,264+rand()*140,75+rand()*160,8+rand()*32,"#faf6e7a6");
    ridge([[0,347],[44,369],[82,433],[135,403],[170,415],[238,382],[380,457],[680,380],[792,412],[834,345],[882,376],[914,304],[941,315],[970,256],[1000,281]],"#60817c",197,8,9);
    for(let i=0;i<32;i++) haze(c,rand()*1000,395+rand()*95,120+rand()*156,10+rand()*24,"#fcf7e9cc");
    const templeHill=ridge([[0,424],[54,462],[93,465],[137,512],[213,464],[245,428],[370,578],[632,500],[751,578],[800,534],[844,457],[887,425],[911,415],[931,434],[957,422],[1000,389]],"#355952",193,5.3,14);
    function temple(x,y) {
      c.save();
      c.translate(x,y);
      const ink="#253e39";
      stroke(c,0,-17,0,-96,ink,1.5);
      circle(c,0,-90,2.2,ink);
      for(let i=0;i<4;i++) {
        const yy=-i*17,w=19-i*2.45;
        c.fillStyle=ink;
        c.fillRect(-w*.6,yy-19,w*1.2,19);
        c.fillStyle="#eed8a0";
        for(let j=-2;j<=2;j++) c.fillRect(w*j*.22-1,yy-10,1.7,4.5);
        c.beginPath();
        c.moveTo(-w*1.47,yy-20);
        c.quadraticCurveTo(-w*1.12,yy-11,-w*.61,yy-18);
        c.lineTo(0,yy-(i===3?33:26));
        c.lineTo(w*.61,yy-18);
        c.quadraticCurveTo(w*1.12,yy-11,w*1.47,yy-20);
        c.quadraticCurveTo(w*.91,yy-10,0,yy-13);
        c.quadraticCurveTo(-w*.91,yy-10,-w*1.47,yy-20);
        c.fillStyle=ink;
        c.fill();
      }
      c.restore();
    }
    temple(907,templeHill[907]+8);
    pine(878,templeHill[878]+12,54,"#25453f",-8);
    pine(933,templeHill[933]+8,42,"#25453f",6);
    for(let j=0;j<27;j++) haze(c,rand()*1000,494+rand()*118,120,13+rand()*38,"#f3efdeb0");
    const near=ridge([[0,493],[28,491],[63,541],[100,554],[142,607],[171,613],[230,657],[628,755],[790,670],[842,631],[896,603],[940,558],[968,550],[1000,496]],"#1e443e",202,6,22);
    for(const [x,h,l] of [[8,132,-13],[40,101,21],[72,110,-24],[96,65,19],[121,49,0],[161,32,8],[896,61,4],[928,75,-12],[954,63,9],[978,104,-17],[995,73,10]]) pine(x,near[x]+5,h,"#183d36",l);
    for (const [x,y,s] of [[574,110,7],[595,101,5.5],[616,120,8],[629,98,5],[690,85,6],[710,78,3.5]]) {
      c.beginPath();
      c.moveTo(x-s,y-s*.55);
      c.quadraticCurveTo(x-s*.48,y-s*.5,x,y+s*.17);
      c.quadraticCurveTo(x+s*.65,y-s*.68,x+s,y-s*.65);
      c.quadraticCurveTo(x+s*.25,y-s*.15,x,y+s*.5);
      c.closePath();
      c.fillStyle="#293b34";
      c.fill();
    }
    c.restore();
    const cloud=c.createLinearGradient(0,393,0,660);
    cloud.addColorStop(0,"#f8f1dc00");cloud.addColorStop(.43,"#dfdfce");
    cloud.addColorStop(1,"#c5d0be");
    c.fillStyle=cloud;c.fillRect(0,390,1000,295);
    for(let i=0;i<57;i++) haze(c,rand()*1000,430+rand()*210,140+rand()*140,12+rand()*52,i%2?"#fcf9e888":"#98a69b33");
    grain(c,1000,650,67500,rand);
    c.restore();
  }
  const Go=window.GoBoard, Life=window.GoLife, {connected,adjacent,keyOf}=Go;
  let storage=null;
  try{storage=window.localStorage;}catch{}
  const saves=window.QiShell.library(Go,storage),prefs=saves.prefs;
  window.QiShell.prime(root,saves.game);
  const acceptChoice=await window.QiPreparation.welcome(root);
  let shell=null,pausedAt=null,resizePending=false;
  const channels={};
  let interrupted=false;
  function silence(){
    const ctx=audio;
    audio=null;
    try{conductor?.dispose();}catch{}
    try{master?.disconnect();}catch{}
    try{ctx?.close?.()?.catch?.(()=>{});}catch{}
    for(const name of Object.keys(channels))delete channels[name];
    conductor=master=musicBus=pauseTone=pauseGain=performanceNode=airBuffer=playChime=filmAudio=null;
    filtered=false;nextPulse=0;
  }
  function loseSound(){
    if(interrupted)return;
    interrupted=true;sound=false;silence();
    updateSoundButton();
    shell?.notice("音訊暫時無法使用，已改為靜音。可按聲音鍵重試");
  }
  // A partially initialised sound graph must never interrupt a move or a cut.
  function optionalAudio(action){
    return (...args)=>{try{return action(...args);}catch{loseSound();}};
  }
  const setMaster=optionalAudio((level,ramp)=>{
    if(master)master.gain.setTargetAtTime(level,audio.currentTime,ramp);
  });
  const scorePosition=optionalAudio(()=>conductor?.position());
  const playStoneTone=optionalAudio((side,p)=>conductor?.stone(side,xOf(p),steps.length));
  const sampleAir=optionalAudio(()=>conductor?.sampleAir());
  const setVolumes=optionalAudio(setVolumesImpl);
  function setVolumesImpl(){
    for(const [key,node] of Object.entries(channels))
      node.gain.setTargetAtTime(prefs[key]/80,audio.currentTime,.018);
  }
  // Every cue is triggered by the same event that drives the animation.
  let audio=null,sound=true,master=null,musicBus=null,airBuffer=null;
  let pauseTone=null,pauseGain=null,filtered=false;
  function blendPause(){
    if(filtered===(pausedAt!==null))return;
    filtered=pausedAt!==null;
    const now=audio.currentTime;
    pauseTone.frequency.setTargetAtTime(filtered?520:Math.min(20000,audio.sampleRate*.46),now,filtered?.09:.072);
    pauseGain.gain.setTargetAtTime(filtered?.46:1,now,.089);
  }
  let nextPulse=0,barStep=0;
  // The new arrangement and both legacy scores are available offline.
  const picker=get(".track-picker");
  const tempoLabel=get(".tempo"),rain=window.RainScore;
  const hasScore=!!(rain&&window.QiOrchestra);
  let song="rain",conductor=null;
  let springAvailable=Boolean(window.QiSpringMP3);
  let loadingMusic=false,recording=null,performanceNode=null;
  let positionInTrack=0;
  function setTrack(key){
    song=key==="spring"&&springAvailable?"spring":key==="original"||!hasScore?"original":"rain";
    if(picker)picker.hidden=!SoundContext;
    for(const button of all("[data-bgm]")){
      button.hidden=button.dataset.bgm==="spring"&&!springAvailable||button.dataset.bgm==="rain"&&!hasScore;
      button.setAttribute("aria-pressed",String(button.dataset.bgm===song));
    }
    syncTrack();
  }
  function loadTrack(){
    if(loadingMusic||recording||!springAvailable||!audio)return;
    loadingMusic=true;
    // Keep the sound button and the board interactive during decoding.
    Promise.resolve().then(()=>{
      const src=atob(window.QiSpringMP3),bytes=new Uint8Array(src.length);
      for(let i=0;i<src.length;i++)bytes[i]=src.charCodeAt(i);
      return audio.decodeAudioData(bytes.buffer);
    }).then(buffer=>{
      recording=buffer;loadingMusic=false;syncTrack();
    }).catch(()=>{
      springAvailable=loadingMusic=false;setTrack(song==="spring"?"original":song);requestDraw();
    });
  }
  const syncTrack=optionalAudio(syncTrackImpl);
  function syncTrackImpl(){
    const active=mode==="play"||mode==="review"||(mode==="demo"&&!demoPaused);
    const countingDemo=mode==="demo"&&Go.passed(steps);
    const meter=rain?.progress(steps,demoGame);
    tempoLabel.hidden=song!=="rain"||!active||countingDemo;
    tempoLabel.textContent=meter?meter.bpm+" BPM":"";
    if(!audio||!master)return;
    if(audio.state==="closed"){loseSound();return;}
    blendPause();
    const audible=sound&&!recovering&&onscreen&&!document.hidden&&audio.state==="running";
    const running=mode==="opening"?film.running&&!!film.ref:mode==="ending"?finale&&!finale.paused&&!finale.waiting:
      mode!=="demo"||!demoPaused;
    const newScore=hasScore&&(song==="rain"||mode==="home"||mode==="setup");
    if(newScore&&!conductor)conductor=rain.create(audio,channels.music,channels.effects,channels.ambient,loseSound);
    conductor?.sync(countingDemo?"count":mode,meter,!!(newScore&&audible&&running),
      mode==="opening"?film.at:finale?.elapsed||0,
      mode==="ending"?finale?.gates.map(g=>xOf(g.p)*.15):undefined);
    const wanted=song==="spring"&&active&&!countingDemo&&audible;
    const now=audio.currentTime;
    if(!wanted){
      if(performanceNode){
        const {src,gain,start}=performanceNode;
        positionInTrack=(positionInTrack+Math.max(0,now-start))%src.loopEnd;
        gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.028);
        src.stop(now+.19);performanceNode=null;
      }
      if(mode==="home"||mode==="opening"||mode==="ending")positionInTrack=0;
      return;
    }
    if(!recording){loadTrack();return;}
    if(performanceNode)return;
    const src=audio.createBufferSource(),gain=audio.createGain();
    src.buffer=recording;src.loop=true;
    src.loopEnd=Math.min(recording.duration,16*4*60/90);
    gain.gain.value=0;gain.gain.setTargetAtTime(.308,now,.058);
    src.connect(gain);gain.connect(channels.music);
    src.onended=()=>{src.disconnect();gain.disconnect();};
    src.start(now,positionInTrack);
    performanceNode={src,gain,start:now};
  }
  const softenTrack=optionalAudio(softenTrackImpl);
  function softenTrackImpl(){
    if(!performanceNode)return;
    const g=performanceNode.gain.gain,t=audio.currentTime;
    g.cancelScheduledValues(t);g.setTargetAtTime(.168,t,.009);
    g.setTargetAtTime(.308,t+.103,.135);
  }
  for(const button of all("[data-bgm]"))button.addEventListener("click",()=>{
    setTrack(button.dataset.bgm);remember();requestDraw();
  });
  const unlockHint=get(".enable-audio");
  let lastHover=-Infinity,playChime=null;
  const menuNotes=[293.66,392,440,523.25,587.33,440,392];
  const menuHover=optionalAudio(menuHoverImpl);
  function menuHoverImpl(index){
    const now=performance.now();
    if(!sound||!prefs.effects||!onscreen||document.hidden||now-lastHover<76)return;
    if(!audio)armAudio();
    if(!audio)return;
    if(audio.state!=="running"){
      // Hover is not a user activation. Never queue a burst of locked notes.
      unlockHint.hidden=mode!=="home";
      return;
    }
    lastHover=now;
    if(!window.QiOrchestra)return;
    playChime??=window.QiOrchestra.menuChime(audio,channels.effects);
    playChime(menuNotes[index%menuNotes.length]);
  }
  unlockHint.onclick=()=>{armAudio();menuHover(1);};
  function armAudio(){
    if(!sound||!SoundContext)return;
    try{
      if(!audio){
        const ctx=audio=new SoundContext();
        ctx.addEventListener?.("statechange",()=>{
          if(audio!==ctx)return;
          if(ctx.state==="closed"){loseSound();return;}
          if(ctx.state==="running")unlockHint.hidden=true;
          syncTrack();
        });
        master=audio.createGain();master.gain.value=.65;
        const limiter=audio.createDynamicsCompressor();
        limiter.threshold.value=-12;limiter.ratio.value=5;
        master.connect(limiter);limiter.connect(audio.destination);
        pauseTone=audio.createBiquadFilter();pauseTone.type="lowpass";
        pauseTone.frequency.value=Math.min(20000,audio.sampleRate*.46);pauseTone.Q.value=-3;
        pauseGain=audio.createGain();pauseTone.connect(pauseGain);pauseGain.connect(master);
        for(const key of ["music","effects","ambient"]){
          const node=channels[key]=audio.createGain();node.gain.value=prefs[key]/80;
          node.connect(key==="effects"?master:pauseTone);
        }
        musicBus=audio.createGain();musicBus.gain.value=.48;musicBus.connect(channels.music);
        const echo=audio.createDelay(.7),feedback=audio.createGain(),soft=audio.createBiquadFilter();
        echo.delayTime.value=.376;feedback.gain.value=.283;soft.frequency.value=1700;
        musicBus.connect(echo);echo.connect(soft);soft.connect(feedback);
        feedback.connect(channels.music);feedback.connect(echo);
        const rnd=seed(8104);
        airBuffer=audio.createBuffer(1,audio.sampleRate*1.45,audio.sampleRate);
        const d=airBuffer.getChannelData(0);
        for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;
      }
      if(audio.state==="suspended"||audio.state==="interrupted"){
        const ctx=audio;
        ctx.resume()?.catch(error=>{
          if(ctx!==audio)return;
          if(error?.name==="NotAllowedError")unlockHint.hidden=mode!=="home";
          else loseSound();
        });
      }
      master.gain.setTargetAtTime(.65,audio.currentTime,.022);
      syncTrack();
    }catch{loseSound();}
  }
  const ping=optionalAudio(pingImpl);
  function pingImpl(freq,when,duration,volume,wood=false,finish=1,pan=0,music=false){
    if(!sound||!audio||!master||audio.state!=="running")return;
    const start=audio.currentTime+when,osc=audio.createOscillator(),amp=audio.createGain();
    osc.type=wood?"triangle":"sine";osc.frequency.setValueAtTime(freq,start);
    osc.frequency.exponentialRampToValueAtTime(freq*(wood?.415:finish),start+Math.min(duration*.41,wood?.052:.231));
    amp.gain.setValueAtTime(.00001,start);
    amp.gain.exponentialRampToValueAtTime(volume,start+(music?.023:wood?.0016:.007));
    amp.gain.exponentialRampToValueAtTime(.00001,start+duration);
    osc.connect(amp);
    const dest=music?musicBus:channels.effects;
    if(pan&&audio.createStereoPanner){
      const s=audio.createStereoPanner();s.pan.value=clamp(pan,-1,1);amp.connect(s);s.connect(dest);
    }else amp.connect(dest);
    osc.start(start);osc.stop(start+duration+.02);
  }
  const fizz=optionalAudio(fizzImpl);
  function fizzImpl(pitch,to,delay,duration,power,rise=.006){
    if(!sound||!audio||!master||audio.state!=="running")return;
    const at=audio.currentTime+delay,src=audio.createBufferSource(),tone=audio.createBiquadFilter(),amp=audio.createGain();
    src.buffer=airBuffer;tone.type="bandpass";tone.Q.value=.94;
    tone.frequency.setValueAtTime(pitch,at);tone.frequency.exponentialRampToValueAtTime(to,at+duration);
    amp.gain.setValueAtTime(.00001,at);amp.gain.exponentialRampToValueAtTime(power,at+rise);
    amp.gain.exponentialRampToValueAtTime(.00001,at+duration);
    src.connect(tone);tone.connect(amp);amp.connect(channels.effects);src.start(at);src.stop(at+duration+.02);
  }
  const scorePulse=optionalAudio(scorePulseImpl);
  function scorePulseImpl(){
    if(song!=="original"||mode==="demo"&&Go.passed(steps))return;
    if(!sound||!audio||audio.state!=="running"||audio.currentTime<nextPulse)return;
    const melody=[196,293.66,0,392,440,0,293.66,246.94,146.83,220,293.66,0,392,329.63,0,246.94];
    const n=barStep++%16,f=melody[n];nextPulse=audio.currentTime+.6667;
    if(n%4===0){
      ping(n<8?98:73.415,0,4.7,.107,false,1.001,-.25,true);
      ping(n<8?146.83:110,.17,3.94,.081,false,.997,.25,true);
    }
    if(f>0){
      ping(f,0,2.38,.109,false,.999,Math.sin(n*1.79)*.38,true);
      ping(f*2.007,.007,1.31,.027,false,1.001,0,true);
      ping(f*3.004,.013,.537,.013,false,1,0,true);
    }
  }
  function strikeStone(side,p){
    if(allowMotion){lastPlace.value.set(xOf(p),zOf(p));startle.value=performance.now()*.001;}
    if(!sound||!audio||audio.state!=="running")return;
    if(song==="rain"){playStoneTone(side,p);return;}

    softenTrack();
    const tone=side==="B"?545:889,pan=xOf(p)*.139;
    ping(tone,0,.104,.19,true,1,pan);ping(247,.003,.17,.109,true,1,pan);
    ping(tone*1.62,.005,.061,.085,true,1,pan);
    fizz(4820,1270,0,.078,.174,.002);
  }
  function crackCue(index,side,p){
    const f=(side==="B"?1382:1693)*(1+.123*(index%5)),pan=xOf(p)*.156;
    ping(f,0,.195,.079,true,1,pan);ping(f*1.81,.017,.144,.031,false,.85,pan);
    fizz(7600,1270,.001,.284,.236);
    if(index===0){
      ping(166,.015,.973,.23,false,.412);
      fizz(356,2580,.04,1.19,.202,.38);
    }
  }
  function swallowCue(index,total,side,pan){
    const note=[293.66,392,440,587.33,659.26,784,880,1174.66][index%8]*(side==="B"?1:1.5);
    ping(note*.80,0,.862,.127,false,1.25,pan);
    ping(note*2.012,.038,.701,.033,false,1,pan);
    fizz(1550,285,.005,.403,.119);
    if(index===total-1){
      for(const [i,ratio]of [1,1.5,2,3].entries())ping((side==="B"?196:293.66)*ratio,.085*i,2.1,.093/(1+i*.5),false,1,pan*.44);
      fizz(3300,311,.08,.96,.146,.117);
    }
  }
  const views=["slant","near","detail","above"];
  const art={height:100,petals:true,ripple:100,opacity:100,speed:100,width:116,fog:100,carpSize:100,swim:100,carpLight:100};
  const observe=get(".focus-qi");
  let attentive=false,focusTween=null;
  const insight={value:0},auraClock={value:0},auraWidth={value:1},auraFog={value:1};
  const T=window.THREE;
  const v3=(x,y,z)=>new T.Vector3(x,y,z);
  let selected=null;
  let view="slant",yaw=.245,pitch=.82,magnify=1;
  let shot=null, gl=null, drawing=null, depthProbe=null;
  let boardWidth=0, boardHeight=0, allowMotion=prefs.motion&&!reduce.matches;
  const Rendering=window.QiRendering;
  const cadence=Rendering.cadence(),wakeCadence=Rendering.cadence();
  const quality=Rendering.adaptiveQuality(1);
  let tunedTier=-1;
  const levelsOfDetail={low:0,medium:1,high:2};
  let lean3D=false;
  const detail=()=>Math.min(lean3D?1:2,prefs.quality==="auto"?quality.tier:levelsOfDetail[prefs.quality]);
  let selectedGroup=null, activeBoard={};
  const cam=new T.PerspectiveCamera(30,1,.1,95),boardDistance=28;
  const room=new T.Scene();
  const time={value:0},waterTime={value:0},sightWave={value:0};
  let waterLast=null,waterStart=0,wakingAt=null;
  const squash=value=>value*value*(3-2*value);
  const density=()=>window.devicePixelRatio||1;
  const dpr=()=>runtime.scale(boardWidth,boardHeight,prefs.quality==="low"?.8:lean3D?1:prefs.quality==="medium"?1.1:
    prefs.quality==="auto"?Math.min(1.35,Math.max(1,density()),Math.sqrt(2304000/Math.max(1,boardWidth*boardHeight))):
    Math.min(1.6,Math.max(1.2,density())));
  // Keep the marks and magnifying glass crisp while the 3D buffer changes size.
  const sceneRatio=()=>gl&&prefs.quality==="auto"?runtime.scale(boardWidth,boardHeight,
    Rendering.sceneScale(boardWidth,boardHeight,density(),detail())):dpr();
  let graphicsReady=false,canvasBound=false,recovering=false,heldForGraphics=false,cancelRecovery=null;
  const preparation=window.QiPreparation,nextAttempt=preparation.recoveryPolicy();
  const recoveryPanel=get(".graphics-hold");
  // Keep the original input element across renderer changes. A canvas bound to
  // WebGL cannot accept a second context or a different set of attributes.
  function mountSurface(surface){
    if(surface===canvas)return;
    surface.setAttribute("aria-hidden","true");
    canvas.before(surface);canvas.style.opacity="0";
  }
  function useCanvas(){
    if(drawing)return;
    const surface=canvasBound?document.createElement("canvas"):canvas;
    drawing=surface.getContext("2d");
    if(!drawing)throw new Error("Canvas 2D unavailable");
    if(surface!==canvas)surface.className="canvas-board";
    mountSurface(surface);
    surface.addEventListener("contextlost",basicRecovery,{once:true});
    root.dataset.renderer="2d";
  }
  function open3D(lean){
    const surface=canvasBound?document.createElement("canvas"):canvas;
    const options={alpha:true,premultipliedAlpha:true,antialias:!lean,stencil:!lean};
    try{
      const context=surface.getContext("webgl2",options);
      if(!context)return null;
      canvasBound=true;
      if(context.isContextLost())return null;
      const renderer=new T.WebGLRenderer({canvas:surface,context,...options});
      renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
      return renderer;
    }catch{return null;}
  }
  function attach3D(renderer,lean){
    gl=renderer;lean3D=lean;
    depthProbe=Rendering.depthProbe(renderer.getContext());
    const surface=gl.domElement;
    mountSurface(surface);
    root.dataset.renderer="webgl2";
    get(".webgl-note").textContent=lean?"目前使用 3D 畫面（降低特效負載）":"目前使用 3D 畫面";
    surface.addEventListener("webglcontextlost",contextLost);
    surface.addEventListener("webglcontextrestored",contextRestored);
    // One failed shader can issue multiple diagnostics during the same pass.
    // Never replace a renderer in the middle of a Three.js draw.
    gl.debug.onShaderError=()=>Promise.resolve().then(()=>{
      if(gl===renderer)retryGraphics(true);
    });
  }
  // Clear the previous render targets' disposal handlers while they still
  // belong to this context. The next draw recreates their GPU attachments.
  function releaseTargets(){
    if(!graphicsReady)return;
    schoolLayer?.dispose();flight?.releaseTargets();
    goldLines.dispose();goldLines.needsUpdate=true;
  }
  function detach3D(){
    depthProbe?.reset();depthProbe=null;
    const surface=gl.domElement;
    surface.removeEventListener("webglcontextlost",contextLost);
    surface.removeEventListener("webglcontextrestored",contextRestored);
    programs.abandon();
    try{releaseTargets();}catch{}
    try{gl.dispose();}catch{}
    try{if(!gl.getContext().isContextLost())gl.forceContextLoss();}catch{}
    if(surface!==canvas)surface.remove();
    gl=null;
  }
  if(!runtime.forceCanvas){
    const primary=open3D(false);
    const renderer=primary||open3D(true);
    if(renderer)attach3D(renderer,!primary);
  }
  if(!gl)useCanvas();
  function bitmap(w,h) {
    const tex=document.createElement("canvas");
    tex.width=w;tex.height=h;
    return tex;
  }
  function texture(source,srgb=true) {
    const map=new T.CanvasTexture(source);
    if(srgb) map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=gl?Math.min(8,gl.capabilities.getMaxAnisotropy()):1;
    return map;
  }
  const prelude=get(".prelude");
  let calibrating=!!gl&&prefs.quality==="auto";
  function warming(label,fraction){
    get(".prelude small").textContent=label;
    prelude.style.setProperty("--warm",fraction);
  }
  function sceneReady(name){
    if(name==="menu"||!graphicsReady)return;
    if(name==="board")film.tick=-1;
    updatePrelude();requestDraw();
  }
  let programs=preparation.create(gl,cam,sceneReady);
  function basicRecovery(error){
    if(!root.isConnected)return;
    console.warn("已切換至簡易棋盤",error);
    cancelRecovery?.();programs.abandon();
    if(graphicsReady){silence();gestures.stop();cancelComputer();}
    const resume=graphicsReady&&!demoGame&&!browsing&&["play","count","ending","result","review"].includes(mode);
    window.QiBasic.open(saves,resume);
  }
  function blockDuringRecovery(event){
    if(!recovering||!event.isTrusted||!root.isConnected)return;
    event.preventDefault();event.stopImmediatePropagation();
  }
  for(const type of ["click","pointerdown","keydown","wheel"])
    root.addEventListener(type,blockDuringRecovery,{capture:true,passive:false});
  function contextLost(event){
    event?.preventDefault();
    if(recovering||!gl||!root.isConnected)return;
    recovering=true;
    depthProbe?.reset();
    programs.abandon();
    try{releaseTargets();}catch{}
    recoveryPanel.hidden=false;
    if(graphicsReady){
      gestures.stop();tour?.clock.hold();
      heldForGraphics=pausedAt===null&&["play","review","count"].includes(mode);
      if(heldForGraphics)holdGame(true);
      if(film.running){film.ref=0;muteReel();}
      if(finale)finale.clock=null;
      syncTrack();
    }
    const lost=gl;
    cancelRecovery=preparation.visibleTimeout(5000,()=>{
      if(gl===lost&&recovering)retryGraphics(true,true);
    });
  }
  function contextRestored(){
    // Three's listener has already rebuilt its internal GL state. Reuse the
    // scene and re-upload its materials on draw, never restart the game.
    if(!recovering||!gl||!root.isConnected)return;
    if(gl.getContext().isContextLost())return;
    depthProbe=Rendering.depthProbe(gl.getContext());
    finishRecovery();
  }
  function finishRecovery(){
    cancelRecovery?.();cancelRecovery=null;
    recovering=false;recoveryPanel.hidden=true;
    programs.abandon();
    programs=preparation.create(gl,cam,sceneReady,false);
    if(!graphicsReady)return;
    film.tick=-1;
    if(heldForGraphics){heldForGraphics=false;holdGame(false);}
    updatePrelude();resize();syncTrack();requestDraw();
  }
  function switchToCanvas(manual=false){
    if(!gl||!root.isConnected)return;
    detach3D();lean3D=false;
    try{
      useCanvas();
      if(graphicsReady){streams.useCanvas();flight?.useCanvas();}
      finishRecovery();
      if(graphicsReady&&!manual&&settings.hidden)shell.notice("無法恢復立體畫面，已切換至 2D");
    }catch(problem){basicRecovery(problem);}
  }
  function retryGraphics(needsNew=false,expired=false){
    if(!gl||!root.isConnected||(recovering&&!expired))return;
    if(!expired&&gl.getContext().isContextLost()){contextLost();return;}
    const action=nextAttempt(performance.now(),needsNew);
    if(action==="retry"){
      try{gl.resetState();gl.setRenderTarget(null);gl.autoClear=true;}catch{return retryGraphics(true);}
      finishRecovery();
      return;
    }
    const spare=action==="rebuild"&&open3D(true);
    if(!spare){switchToCanvas();return;}
    detach3D();
    attach3D(spare,true);
    if(graphicsReady){
      flight?.useRenderer(spare);
      tuneEffects();
    }
    finishRecovery();
  }
  const deepWorld=new T.Scene(),pond=new T.Scene();
  const tideClock={value:0},ascent={value:0},format={value:1},seaNoise={value:null};
  makeOcean();
  const carpPair=makeCarpPair();
  async function warmScene(name,passes,paint){
    if(!gl)return;
    const batch=programs;
    if(batch.ready[name])return;
    const stop=preparation.visibleTimeout(12000,()=>{
      // Precompiling is optional. A slow batch is not evidence of a bad GPU.
      if(batch===programs&&!batch.ready[name]&&!recovering)finishRecovery();
    });
    try{await batch.prepare(name,passes,paint);}
    catch{if(batch===programs&&!recovering)retryGraphics();}
    finally{stop();}
  }
  warming("準備雙鯉",.25);
  await warmScene("menu",[[deepWorld],[pond]]);
  const rand=seed(100128);
  const num=["零","一","二","三","四","五","六","七","八","九","十","十一","十二","十三","十四","十五"];
  const shoot=()=>rand()-.5;
  const mix=(a,b,t)=>a+(b-a)*t;
  const starlight=get(".nightair"),paintSky=window.QiWeather.sky(root);
  const daylight={value:new T.Vector4(1,0,0,0)},gust={value:1};
  let light=window.QiWeather.light(0);
  function nightSky(){
    const brush=context(starlight,1000,710,1.42),rng=seed(391);
    for(let i=0;i<198;i++){
      const x=rng()*575,y=rng()*585,r=.32+rng()*.92;
      if((x<135 && y<336)||(x>433&&rng()>.23))continue;
      if(i%9===0)haze(brush,x,y,r*4,r*4,"#fff8adbd");
      circle(brush,x,y,r,i%4?"#f6fff7db":"#ffcb74ea");
    }
  }
  nightSky();
  const season={value:new T.Vector2(1,0)},surge={value:1},pulseAt={value:new T.Vector2(0,-1)};
  const grassHeight={value:1},waterSpeed={value:1};
  const changeRate={value:1},giltPower={value:1},focusWhite={value:1};
  const SIZE=136;
  const steps=[], other=s=>s==="W"?"B":"W";
  let manual=null,warningTimer=0,hoverPlace=null;
  let forbidden=new Map(),turnDetail="";
  const sideName=s=>s==="B"?"黑":"白";
  const ecology=s=>s==="B"?"松嶺":"花溪";
  function makeLayer(){
    const bytes=new Uint8Array(4*SIZE*SIZE);
    const tex=new T.DataTexture(bytes,SIZE,SIZE,T.RGBAFormat);
    tex.minFilter=tex.magFilter=T.LinearFilter;
    tex.needsUpdate=true;
    return tex;
  }
  const mapA=makeLayer(),mapB=makeLayer();
  const dataA=mapA.image.data,dataB=mapB.image.data;
  const mapUniforms={mapA:{value:mapA},mapB:{value:mapB},progress:changeRate,giltPower,focusWhite,insight,auraClock,auraWidth,auraFog};
  const kernels=Array.from({length:9},(_,i)=>[1.18, .346, .091].map(freq=>
    Float32Array.from({length:SIZE},(_,j)=>Math.exp(-(((j+.5)*16/SIZE-8-(i-4))**2)*freq))));
  function imprint(board,out){
    const b=new Float32Array(SIZE*SIZE),w=new Float32Array(SIZE*SIZE);
    const united=new Set();
    for(const p of Object.keys(board)){
      if(united.has(p))continue;
      const side=board[p],chain=connected(board,p);
      const freedom=chain.air.length;
      const health=freedom<=1?.073:freedom===2?.6:freedom===3?.85:1.05;
      const field=side==="B"?b:w;
      for(const q of chain.stones){
        united.add(q);
        const [x1,x2,x3]=kernels[4+xOf(q)],[y1,y2,y3]=kernels[4+zOf(q)];
        for(let j=0;j<SIZE;j++){
          const a=y1[j]*(2.25+.91*health),c=y2[j]*health,d=y3[j]*.24*health;
          for(let i=0;i<SIZE;i++)field[j*SIZE+i]+=x1[i]*a+x2[i]*c+x3[i]*d;
        }
      }
      for(const q of chain.air){
        const x=kernels[4+xOf(q)][0],y=kernels[4+zOf(q)][0];
        for(let j=0;j<SIZE;j++){
          const a=y[j]*health*.43;
          if(a<.0004)continue;
          for(let i=0;i<SIZE;i++)field[j*SIZE+i]+=a*x[i];
        }
      }
    }
    const k=Object.keys(board).length;
    for(let i=0;i<b.length;i++){
      const total=w[i]+b[i];
      const x=((i%SIZE)+.5)*16/SIZE-8,z=(Math.floor(i/SIZE)+.5)*16/SIZE-8;
      const dye=.53*Math.tanh(1.46*(x-1.08*Math.sin(z*.775)+.31*Math.sin(z*1.7)));
      const bias=(w[i]-b[i]+dye*.244)/(total+.244);
      out[i*4]=255*clamp(.5+.79*bias);
      out[i*4+1]=255*clamp(total/4.5+.16/(1+k));
      out[i*4+2]=255*clamp(1-Math.abs(bias)*2.2);
      out[i*4+3]=255;
    }
  }
  function sample(x,z,ratio=changeRate.value){
    const col=clamp(Math.floor((x+8)*SIZE/16),0,SIZE-1),row=clamp(Math.floor((z+8)*SIZE/16),0,SIZE-1);
    const idx=4*(col+SIZE*row);
    return mix(dataA[idx],dataB[idx],ratio)/255;
  }
  let changing=null, initialized=false,climateKey="",revision=0;
  let skyFrom=0,skyTo=0;
  function updateMap(p,delay=0){
    const key=keyOf(activeBoard);
    if(key===climateKey && initialized)return;
    climateKey=key;revision++;
    const s=changeRate.value;
    for(let i=0;i<dataA.length;i++)dataA[i]=mix(dataA[i],dataB[i],s);
    imprint(activeBoard,dataB);
    if(!initialized||!allowMotion)dataA.set(dataB);
    mapA.needsUpdate=mapB.needsUpdate=true;
    pulseAt.value.set(p?xOf(p):0,p?zOf(p):0);
    skyFrom=light.p*64;
    // The sky still follows legal placements if the entire soundtrack is missing.
    const stones=steps.reduce((n,m)=>n+Number(!!m.p),0);
    skyTo=Math.min(64,stones*(demoGame?2:1));
    changing=allowMotion&&initialized?{start:performance.now()+delay,span:1160}:null;
    if(!changing)skyFrom=skyTo;
    changeRate.value=surge.value=changing?0:1;
  }
  function progressWeather(now){
    if(changing){
      const u=allowMotion?clamp((now-changing.start)/changing.span):1;
      changeRate.value=squash(u);
      surge.value=u;
      if(u===1)changing=null;
    }
    const meeting=mode==="ending"&&finale?curves(0,launchAt,finale.elapsed):0;
    // Late in the showcase stones arrive every 280 ms. Give the sky its
    // own shorter fade so the long ripple cannot hold back the sunset.
    const sky=changing?curves(0,demoGame?195:640,now-changing.start):1;
    light=window.QiWeather.light(mix(skyFrom,skyTo,sky),meeting);
    daylight.value.set(light.dawn,light.beams,light.storm,light.dusk);
    const quiet=mode==="count"?(shot?.settling?shot.progress:1):
      mode==="demo"&&Go.passed(steps)?curves(0,.88,tour.clock.seconds-tour.countSince):0;
    gust.value=light.wind*(1-.66*quiet);
    paintSky(light,time.value,boardWidth<=580);
    grassHeight.value=art.height/100;waterSpeed.value=art.ripple/100;
    giltPower.value=attentive||!["play","demo","count","review","study"].includes(mode)?art.opacity/100:0;
  }
  const mixShader=`
    uniform float progress,giltPower,focusWhite,insight,auraClock,auraWidth,auraFog;
    uniform sampler2D mapA,mapB;
    vec3 soil(vec2 p){
      vec2 uv=clamp(p/16.+.5,.001,.999);
      return mix(texture2D(mapA,uv).rgb,texture2D(mapB,uv).rgb,progress);
    }
    float whiteAt(vec2 p){return smoothstep(.32,.68,soil(p).r);}
  `;
  function calligraphy(){
    const sheet=bitmap(1536,1536),c=sheet.getContext("2d");
    c.translate(768,768);c.scale(153.6,153.6);
    c.font="bold 0.235px Georgia,serif";c.textBaseline="middle";c.textAlign="center";
    for(let i=-4;i<=4;i++){
      c.lineJoin="round";c.strokeStyle="#ffefbe";c.lineWidth=.054;
        c.strokeText(abc[i+4],i,4.30);c.strokeText(String(5-i),-4.27,i);
        c.fillStyle="#193332";c.fillText(abc[i+4],i,4.30);c.fillText(String(5-i),-4.27,i);
    }
    return texture(sheet,false);
  }
  function fallsX(z) {
    return -1.52+.65*Math.sin(z*1.36-.65)+.38*Math.cos(z*2.4);
  }
  const frontLeft=fallsX(5);
  const frontRight=2.34;
  function forks(z){
    return frontRight+.57*Math.sin((z-5)*1.5)+.28*Math.sin((z-5)*2.73);
  }
  function splitField(){
    const N=512;
    const tile=bitmap(N,N),cx=tile.getContext("2d");
    const data=cx.createImageData(N,N);
    for(let i=0;i<N;i++){
      const z=5-i*10/(N-1);
      const d=clamp((z+1.5)*.49);
      const l=mix(.52*Math.sin(z*1.46-.36),fallsX(z),squash(d));
      const r=mix(.68+.40*Math.sin(z*1.25),forks(z),squash(d));
      for(let j=0;j<N;j++){
        const x=j*10/(N-1)-5;
        const a=Math.abs(x-l)/(.875+.19*Math.cos(z*3.1)+.38*(1-d));
        const b=Math.abs(x-r)/(.64+.11*Math.sin(z*2.46)+.34*(1-d));
        const c=Math.abs(z-.21*Math.sin(x*2.74)-.6*Math.cos(x*1.34)-.26)/(.83+.37*Math.cos(x*1.3));
        const dist=Math.min(a,b,c);
        const k=(i*N+j)*4;
        data.data[k]=clamp(dist/3)*255;
        data.data[k+1]=clamp(Math.min(a,b)/3)*255;
        data.data[k+2]=clamp(c/3)*255;
        data.data[k+3]=255;
      }
    }
    cx.putImageData(data,0,0);
    const m=texture(tile,false);
    m.flipY=false;
    return m;
  }
  const forkMap=splitField();
  const inkNames=calligraphy();
  const boardShared={...mapUniforms,weather:season,t:time,surge,pulseAt,waterSpeed,daylight,gust};
  const rockPalette={
    stone:[0x4a6364,0x764737,0x344966],
    cliff:[0x536d69,0x89523b,0x4c6998],
    grass:[0x96b654,0xe79b3d,0xdceaff],
    dark:[0x213d3e,0x5d3126,0x21304d],
    pine:[0x204e41,0x763623,0x293f5a],
    leaf:[0x508a4d,0xcd4820,0x7a9bb6],
    petals:[0xffacae,0xf45918,0xe0f3ff],
    bark:[0x533029,0x4e3025,0x4a4250],
    gilt:[0xffcc75,0xffac3d,0xffd894],
    red:[0xb62b19,0xb22919,0xb33329],
    roof:[0x275559,0x473633,0x415579],
    lamp:[0xffe697,0xffed87,0xffdc76],
    walls:[0xffe4b1,0xffcf73,0xffbb4c],
    snow:[0xfce4a6,0xffb050,0xf5fcff]
  };
  const P=rockPalette;
  function noiseTile() {
    const n=256,noise=bitmap(n,n),ctx=noise.getContext("2d");
    const pixels=ctx.createImageData(n,n);
    const random=seed(372);
    const layers=[4,8,16,32,64,128].map(size=>({size,grid:Float32Array.from({length:size*size},random)}));
    function val({size,grid},x,y) {
      const u=x*size/n, v=y*size/n, a=Math.floor(u), b=Math.floor(v);
      const m=squash(u-a), k=squash(v-b);
      const at=(i,j)=>grid[(i%size)+(j%size)*size];
      return (at(a,b)*(1-m)+at(a+1,b)*m)*(1-k)+(at(a,b+1)*(1-m)+at(a+1,b+1)*m)*k;
    }
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      let value=0,gain=.54;
      for(const layer of layers) { value+=gain*val(layer,x,y);gain*=.48; }
      const off=(y*n+x)*4;
      pixels.data[off]=clamp((value-.5)*1.55+.5)*255;
      pixels.data[off+1]=val(layers[1],x,y)*255;
      pixels.data[off+2]=val(layers[2],x,y)*255;
      pixels.data[off+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    return {noiseImage:noise,noiseBytes:pixels.data};
  }
  const {noiseImage,noiseBytes}=noiseTile(),noiseMap=texture(noiseImage,false);
  noiseMap.wrapS=noiseMap.wrapT=T.RepeatWrapping;
  seaNoise.value=noiseMap;
  function mesh(geo,mat,parent=room) {
    const item=new T.Mesh(geo,mat);
    parent.add(item);
    return item;
  }
  function lathe(profile,sides=40) {
    return new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),sides);
  }
  const finishes=["koi","flora","cloud"];
  let finish=Math.max(0,finishes.indexOf(prefs.skin));
  const gemCut={depth:100,lustre:91,ink:94,gilding:true};
  const sheen={value:.91},detailInk={value:.94},goldWire={value:1},finishID={value:0};
  function ramp(g,colors){
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function sealArt(kind,white){
    const sheet=bitmap(512,512),p=sheet.getContext("2d"),rng=seed(1077+kind*123+(white?1:0));
    p.setTransform(2,0,0,2,256,256);p.lineCap="round";p.lineJoin="round";
    const shade=(x,y,u,v,...tones)=>ramp(p.createLinearGradient(x,y,u,v),tones);
    const pool=(x,y,r,...tones)=>ramp(p.createRadialGradient(x,y,0,x,y,r),tones);
    const trace=(d,color,edge,width=1)=>{
      const s=typeof d==="string"?new Path2D(d):d;
      if(color){p.fillStyle=color;p.fill(s)}
      if(edge){p.lineWidth=width;p.strokeStyle=edge;p.stroke(s)}
      return s;
    };
    const brush=(d,edge,width=1)=>trace(d,null,edge,width);
    const leaf=shade(-88,-79,61,68,"#ac642a","#e6ad56","#fff5bc","#a55d1c","#ffdc86","#a45f2d","#ffecb3");
    const rich=white?"#ac651eff":"#f7d37b";
    const foam=white?"#cc8536a8":"#fad68ebe";
    const ink=white?"#a53921":"#ffcf77";
    const base=white?"#fff9ea":"#0b1820";
    const scatter=(x,y,dx,dy,n,rad,accent)=>{
      p.save();p.translate(x,y);
      for(let i=0;i<n;i++){
        const a=rng()*tau,d=Math.sqrt(rng()),b=.19+rad*rng()**3;
        p.globalAlpha=.18+.81*rng();
        p.fillStyle=accent;
        const xx=Math.cos(a)*dx*d,yy=Math.sin(a)*dy*d;
        p.beginPath();p.moveTo(xx-b*.79,yy);p.lineTo(xx,yy-b*.6);p.lineTo(xx+b,yy);p.lineTo(xx+.14*b,yy+b);p.closePath();p.fill();
      }
      p.restore();
    };
    p.fillStyle=kind===0?(white?pool(-24,-15,162,"#fffdf6","#fff5e8","#f4ddc6"):pool(-47,-46,180,"#182931","#07111d","#0e1f28")):
     kind===1?(white?pool(5,7,169,"#fffdfa","#faf6e7","#c6e5dc"):pool(21,-59,180,"#244954","#0d2636","#08121f")):
      white?"#e8f1ef":"#082929";
    p.fillRect(-128,-128,256,256);
    if(kind===0){
      p.save();
      if(white)p.rotate(Math.PI);
      p.scale(.965,.965);
      // A field of tiny staggered wavelets sits below the gilding.
      p.lineWidth=1.1;p.strokeStyle=white?"#b66f402c":"#78abb635";
      for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
        const x=i*31+(j%2)*15.5,y=j*13.4+3;
        if(x*x+y*y<2820||x+y<-32)continue;
        for(let k=0;k<3;k++){
          p.beginPath();p.arc(x,y,5+k*4.25,-3.03,-.11);p.stroke();
        }
      }
      const waveColor=white?"#c08a448f":"#e5b66099";
      brush("M-92 14 C-98 95 3 130 79 61 M-83 43 C-56 103 26 113 80 52 M60 -80 C98 -53 106 7 81 38",waveColor,1.06);
      brush("M-9 97 Q39 97 71 67 M69 -71 Q103 -29 87 17",rich,1.65);
      for(const [x,y,r] of [[55,-30,5.1],[70,-20,2.8],[63,-8,1.85],[41,12,2.35],[24,16,1.53],[-69,58,2.7],[-75,53,1.38]]){
        p.beginPath();p.arc(x,y,r,0,tau);p.lineWidth=1.28;p.strokeStyle=foam;p.stroke();
        circle(p,x-r*.33,y-r*.39,r*.265,rich);
      }
      scatter(56,-42,30,39,67,1.62,rich);scatter(-30,76,54,18,80,1.5,rich);
      // Bifurcated tail, long pelvic fins, and two translucent pectorals.
      const finDark=white?"#b45432":"#966525",ray=white?"#ba6038cf":"#ffe4a8df";
      const silk=shade(-60,31,37,82,...(white?["#c3421e","#e7854b","#fff4ca","#e05220","#fde4ac"]:["#aa6722","#dc9641","#ffe299","#b36420","#ffe198"]));
      trace("M-53 30 Q-28 61 13 57 C32 55 46 65 75 35 C61 65 36 77 6 74 Q29 84 47 78 C20 99 -17 81 -30 63 Q-38 52 -55 41Z",silk,rich,1.2);
      trace("M-43 33 C-11 55 14 23 50 38 C24 34 20 64 -12 57 L-41 45Z",shade(-40,33,29,57,finDark,white?"#fdca9e":"#edb15d",white?"#f1b68e":"#97612f"),rich,1.16);
      for(let i=0;i<6;i++){
        brush("M-43 "+(35+i*1.2)+" C-5 "+(59+i*3.5)+" 16 "+(30+i)+" "+(46-i*4)+" "+(38+i*2.6),ray,.7);
        brush("M-42 "+(43+i)+" Q-3 "+(67+i*6)+" "+(66-i*4)+" "+(47+i*4.7),ray,.86);
      }
      trace("M-53 -17 Q-89 -24 -78 30 Q-76 7 -51 14Z M-50 -12 C-37 12 -23 -4 -9 20 C-28 13 -40 38 -53 2Z",silk,rich,1.04);
      const wing=shade(-77,-60,-38,-6,...(white?["#b83519","#f2a47c","#fff4d1","#db6a38"]:["#cb8f48","#c6802d","#633b17","#f4c679"]));
      trace("M-12 -75 C-41 -108 -83 -61 -99 -41 Q-76 -55 -57 -44 L-16 -53Z",wing,rich,1.36);
      trace("M-19 -58 C-28 -31 -9 -27 5 -25 Q-8 4 -35 0 Q-24 -12 -44 -28 L-41 -41Z",wing,rich,1.23);
      for(let i=0;i<7;i++){
        brush("M-19 -68 Q-53 "+(-87+i*4)+" "+(-91+i*5)+" "+(-48+i*.16),ray,.76);
        brush("M-26 -43 Q"+(-10-i*2.6)+" -18 "+(-1-5.1*i)+" "+(-22+3.2*i),ray,.79);
      }
      const bodyPaint=white?shade(-51,27,-18,-76,"#ed9161","#cb3816","#f78532","#e33b18","#c12612"):
        shade(-62,15,-19,-73,"#9c5720","#e3a144","#fee5a0","#c08020","#fbe6a3");
      const fish=trace("M42 -44 C47 -34 35 -27 16 -31 Q-12 -38 -28 -16 Q-55 12 -34 43 L-45 50 C-73 31 -86 -6 -71 -40 C-51 -92 17 -91 42 -44Z",bodyPaint,white?"#b55c2b":"#ffdf8b",1.95);
      p.save();p.clip(fish);
      trace("M44 -46 C18 -69 -12 -56 -21 -43 Q-26 -11 -47 -3 Q-77 16 -36 49 Q-19 -33 36 -24Z",white?"#9d231a65":"#75350885");
      const pattern=white?"#ffeedaff":"#372617";
      trace("M-88 -2 Q-60 -17 -60 1 Q-59 15 -41 6 L-18 -26 Q-45 -38 -49 -29 Q-65 -12 -83 -27Z M-32 -92 Q-42 -61 -24 -67 C-13 -71 -9 -54 5 -65 Q9 -87 -7 -96Z M-1 -21 Q-13 -43 2 -44 Q13 -53 9 -37 L4 -23Z",pattern);
      // Curved overlapping scales follow the spine instead of a screen grid.
      p.save();p.translate(-4,-2);
      for(let i=0;i<17;i++){
        const a=-1.75-i*.122;
        for(let j=-2;j<=2;j++){
          const w=1-i*.021,t=a+(j%2?.064:0),r=57+j*7.48*w-i*.21;
          p.save();p.translate(r*Math.cos(t),r*Math.sin(t));p.rotate(t-Math.PI*.5);p.scale(w,w);
          brush("M-1 -5 Q8.2 0 -1 5",white?"#ffdaaeaa":"#663615a1",1.06);
          brush("M-1 -4.1 Q6.6 0 -1 4.1",white?"#9b230b85":"#ffe9afa8",.8);
          p.restore();
        }
      }
      p.restore();
      const forehead=white?shade(10,-68,22,-21,"#e44314","#eb5422","#bd2c10"):
        shade(-4,-71,21,-25,"#ffdfa0","#efb452","#f9d691","#bf7931");
      trace("M7 -70 Q-8 -52 5 -22 L52 -24 L50 -59Z",forehead,finDark,1.4);
      trace("M12 -60 Q22 -62 25 -55 Q28 -44 16 -46 Q8 -51 12 -60Z",white?"#ffdbb2":"#73411d");
      brush("M-39 49 C-75 19 -73 -64 -14 -61",white?"#ffeed5":"#ffefae",2.1);
      brush("M-42 45 C-69 15 -65 -34 -43 -46",finDark,1.12);
      brush("M5 -66 Q-2 -53 7 -34 M25 -65 Q40 -50 39 -42",white?"#ffe6c4":"#fff2b5",1.24);
      p.restore();
      for(const [x,y]of [[30,-52],[20,-33]]){
        circle(p,x,y,4.85,"#fbe4a4");circle(p,x+.4,y,3.21,"#170f0b");circle(p,x+.95,y-1.1,1,"#fdfbf0");
      }
      brush("M37 -34 Q51 -30 45 -17 M41 -41 Q57 -35 64 -45",ink,1.38);
      scatter(-61,-35,17,27,95,1,white?"#fff8b8":"#fff8c1");
      p.restore();
    }
    if(kind===1){
      if(!white){
        // A bronze moon behind wet ink peaks and a wind-shaped pine.
        circle(p,34,-41,34,pool(23,-60,52,"#ffedaf","#eab868","#c78039"));
        p.save();p.clip(new Path2D("M0 -41 A34 34 0 1 0 68 -41 A34 34 0 1 0 0 -41"));
        scatter(33,-38,36,38,440,1.7,"#fff9ba99");
        for(let i=0;i<12;i++)stroke(p,1, -64+5*i,68,-64+5*i,"#e3923b6c",.68);
        p.restore();
        for(let band=0;band<3;band++){
          p.beginPath();p.moveTo(-123,79);
          for(let x=-126;x<=126;x+=1.7){
            const y=band*16-12+Math.sin(x*.064+band*2.16)*15+Math.sin(x*.129+band)*6+Math.sin(x*.02+band*4)*15+rng()*3;
            p.lineTo(x,y);
          }
          p.lineTo(126,125);p.lineTo(-126,125);p.closePath();
          p.fillStyle=shade(0,-40+band*15,0,54+band*17,["#58817e","#1c474e","#0b1e2c"][band],["#1d434d","#55706a","#214244"][band]);p.fill();
        }
        for(let i=0;i<92;i++){
          const x=rng()*185-87,y=3+rng()*67;
          stroke(p,x,y,x+rng()*30,y,i%3?"#c8ddd442":"#efb664ad",.15+rng()*1.08);
        }
        trace("M-104 55 Q-30 9 -11 55 Q11 74 30 66 Q79 42 121 47 L122 125 L-111 124Z","#061620");
        brush("M-92 45 Q-41 24 -12 53 C30 103 42 49 112 49 M-52 39 Q-22 36 -13 53",leaf,1.5);
        for(const [x,y,h]of [[87,15,27],[99,2,44],[73,18,35],[53,31,31]]){
          for(let j=0;j<8;j++) {
            const yy=y+j*h/8,w=(j+3)*.81;
            trace("M"+x+" "+(yy-h/4)+"l"+w+" "+(h/2.86)+"q"+(-w)+" "+(-h*.064)+" "+(-w*2)+" 0Z","#071920c8");
          }
        }
        const bough="M-74 65 C-64 50 -17 55 -37 24 C-50 8 -28 -4 -38 -31 Q-48 -44 -58 -47 L-62 -55 Q-35 -44 -31 -38 Q-33 -57 -12 -72 L-25 -49 Q-27 -31 -25 -16 Q-4 -41 7 -36 L23 -42 Q12 -30 -1 -30 Q-16 -23 -22 -9 Q-34 6 -22 23 Q-12 44 -24 54 L-54 70Z";
        trace(bough,shade(-49,-15,-18,-7,"#8b511f","#fcc67e","#754318","#ffce73"),"#f5ba6e",1.2);
        brush("M-52 56 Q-15 47 -38 18 Q-46 11 -34 -7 L-31 -31 M-35 35 Q-31 13 -68 -3 M-21 41 Q-20 19 18 13 M-30 -39 Q-20 -45 -16 -58",leaf,2.2);
        brush("M-56 62 Q-29 52 -25 39 L-33 20 M-31 27 Q-37 8 -32 -6 M-36 -20 L-37 -8 M-49 57 L-31 46","#281903",1.66);
        function needles(x,y,w,h){
          p.save();p.translate(x,y);p.rotate(rng()*.22-.12);
          for(let i=0;i<11;i++){
            const dx=(i/10-.5)*w*1.8,dy=-Math.sqrt(Math.max(0,1-dx*dx/(w*w)))*h*.6+rng()*3;
            oval(p,dx,dy,w*(.12+rng()*.23),h*(.43+rng()*.32),rng()*.5,"#0a2729");
            for(let j=0;j<15;j++){
              const a=-2.91+rng()*2.74,r=h*(.4+rng()*.52);
              stroke(p,dx,dy+h*.26,dx+r*Math.cos(a)*1.3,dy+r*Math.sin(a),j%5?"#bd8b40":"#ffe69c",.62+rng()*.82);
            }
          }
          p.restore();
        }
        for(const a of [[-17,-66,27,10],[-43,-52,34,13],[-35,-31,20,9],[-63,-22,24,12],[12,-34,25,9],[1,-19,20,9],[-70,0,24,10],[-62,14,21,9],[12,11,26,9],[-17,9,16,6],[6,24,14,7]])needles(...a);
        scatter(-13,63,52,9,130,2.5,leaf);
        brush("M13 80 Q35 82 70 59 M34 67 L73 56 M-6 93 Q18 85 22 87 M53 -3 Q83 -8 87 -5",leaf,1.1);
        brush("M53 -4 Q76 -10 85 -9 M62 -21 Q73 -18 91 -20 M-6 -51 Q21 -48 28 -51","#ffeeb4b3",1.05);
        for(const [x,y,d]of [[-62,-71,9],[5,-81,7],[19,-89,5]]){
          p.save();p.translate(x,y);p.scale(d,d);brush("M-1 -.38 Q-.4 -.5 0 0 Q.3 -.51 1 -.58 Q.41 -.3 .06 .16 L-.08 .18 Q-.45 -.28 -1 -.38",leaf,.1);p.restore();
        }
      }else{
        for(let i=0;i<22;i++){
          const r=rng()*53, x=rng()*158-79, y=rng()*47+21;
          oval(p,x,y,r,.22+rng()*.9,0,i%6?"#829d9361":"#d9a24ba2");
        }
        for(const [x,y,w,h,a]of [[-36,50,57,15,-.21],[57,42,31,11,.15],[-84,22,27,8,.05],[36,64,30,7,-.12]]){
          p.save();p.translate(x,y);p.rotate(a);p.scale(w,h);
          const petal=trace("M-.12 -.08 L.23 -.99 C-.44 -1.36 -1.12 -.59 -.96 .15 Q-1.11 .84 -.46 .96 C-.06 1.38 .74 .91 1 .2 Q1 -.39 .44 -.83 Z",
            shade(-.1,-.98,.2,.84,"#497c76","#71a89b","#bed0a4"),"#8c7d41",.027);
          p.clip(petal);
          for(let k=0;k<18;k++){
            const a=k*tau/18;stroke(p,-.12,-.08,1.2*Math.cos(a),1.2*Math.sin(a),"#e6d5a6",.021);
          }
          p.restore();
        }
        brush("M-7 74 Q-18 50 0 14 M-8 65 Q23 42 71 -24","#558879",2.27);
        const petal=(x,y,w,h,a,spine,deep,lit)=>{
          p.save();p.translate(x,y);p.rotate(a);p.scale(w,h);
          const blade="M0 0 C-1 .01 -1.33 -.57 "+spine+" -1 C"+(.52+spine)+" -.62 1.59 -.18 0 0Z";
          const s=trace(blade,shade(-.09,0,.14,-1,"#e3bcae",lit,"#fff9e6",deep),"#c17756",.022);
          p.clip(s);
          for(let i=-8;i<=8;i++){
            const d=i/9;
            brush("M0 0 Q"+(d*1.18+spine*.54)+" -.34 "+(spine+d*.087)+" -1",i%4?"#c4675344":"#fffcdd",.014);
          }
          p.restore();
        };
        petal(63,-11,10,31,.46,.16,"#c02a3f","#f6cfb4");petal(63,-10,6,20,.15,.16,"#c62a41","#ecb386");
        for(const a of [[-20,14,25,82,-.46,-.2],[16,14,28,81,.58,.14],[-8,20,30,87,.05,.11],[-6,21,26,77,-1.06,-.04],[5,22,28,76,1.02,-.08],[3,20,26,74,.42,.31],[-4,22,23,69,-.49,-.28]]){
          petal(...a,"#d12947","#ffe2dd");
        }
        oval(p,-1,10,18,7,0,"#d99329");
        for(let i=0;i<51;i++){
          const a=i*2.4,s=rng(),x=-1+Math.cos(a)*s*21,y=7+Math.sin(a)*s*6-rng()*15;
          stroke(p,-2,19,x,y,"#d99122",1.6);circle(p,x,y,1.4+rng(),i%3?"#ffd550":"#bf4926");
        }
        for(const a of [[-4,29,21,70,-1.38,-.28],[0,28,23,72,1.39,.08],[-4,30,28,51,-1.01,-.13],[3,30,25,53,1.05,.13],[0,30,23,34,-.01,.15]]){
          petal(...a,"#e55460","#ffb7b7");
        }
        scatter(40,-54,38,32,96,2,"#ce973c");
        scatter(-46,54,35,19,84,1.4,"#e7ac56");
        for(const [x,y,w]of [[40,75,4],[59,74,2],[-6,87,7],[-73,-31,4.5],[-67,-42,2]]){
          oval(p,x,y,w,.48*w,-.28,"#e78f8d");
        }
      }
    }
    if(kind===2){
      // Warp the colour bands twice, then break them into translucent fibres.
      const N=512,grain=noiseBytes;
      const frame=p.createImageData(N,N),pixels=frame.data;
      function noise(x,y){
        const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y;
        const a=4*((X&255)+256*(Y&255)),b=4*(((X+1)&255)+256*(Y&255));
        return ((grain[a]*(1-u)+grain[b]*u)*(1-v)+(grain[(a+1024)&262143]*(1-u)+grain[(b+1024)&262143]*u)*v)/255;
      }
      for(let r=0,i=0;r<N;r++)for(let col=0;col<N;col++,i+=4){
        const x=col*.27,y=r*.24+white*110,swirl=noise(x,y)-.5,z=noise(y,175-x)-.5;
        const w=noise(x+36*z+5*swirl,y+23*swirl-13*z)-.5;
        const a=x*.092+y*.136+swirl*2.7+w*1.26;
        const f=.6+.22*Math.sin(a)+.14*Math.sin(3.21*a+w)+.038*Math.cos(a*10+z)+.046*Math.cos(a*21);
        const core=Math.exp(-.38*((col/256-1)**2+(r/256-1)**2));
        const l=clamp((f*.87-.35+swirl*.68+.22*noise(3*x,y*.8))*(2.19-core*1.6));
        const small=rng()*4;
        if(!white){
          pixels[i]=4+l*18+small;pixels[i+1]=13+l*72+small;pixels[i+2]=21+l*71+small;
        }else{
          pixels[i]=211+l*45+small;pixels[i+1]=231+l*22+small;pixels[i+2]=237+l*13+small;
        }
        pixels[i+3]=255;
      }
      p.putImageData(frame,0,0);
      for(let j=0;j<6;j++){
        p.save();p.rotate(.6+Math.PI*(j%2)+.13*j);
        const edge=76+(j/2)*11;
        const xStart=-105+rng()*48;
        let wave=0;
        for(let i=0;i<162;i++){
          const x=xStart+i*1.1,y=edge-x*x*.0032+Math.sin(x*.069+j)*5+wave;
          const last=wave;wave=wave*.91+rng()*2.3-1.15;
          stroke(p,x,y,x+1.3,y+wave-last,white?"#e4f7ffc6":"#a1edf948",.32+rng()*1.15);
          if(rng()<.33)circle(p,x,y+(rng()-.5)*15,.22+rng(),white?"#adecfa96":"#abfded66");
        }
        p.restore();
      }
      if(!white){
        scatter(29,85,57,19,160,1.72,"#f5ca6bce");
        scatter(-79,-44,22,33,89,1.61,"#f8cd77df");
      }else{
        scatter(-37,-86,45,16,144,1.63,"#fffceb");
        scatter(80,49,23,31,124,1.5,"#f8ffff");
      }
    }
    if(kind!==2){
      scatter(0,0,111,111,130,.89,white?"#bb8b4f91":"#f2c363b0");
    }
    return sheet;
  }
  const minerals=window.QiMinerals;
  const inclusions=minerals.patterns(bitmap,seed(7313)),mineralAtlas={value:texture(inclusions,false)};
  const stoneLibrary=[];
  function stones(kind){
    if(stoneLibrary[kind]){
      const pair=stoneLibrary[kind];
      if(!gl)for(const side of ["B","W"])pair[side].plain??=makeGoIcon(pair[side].img,side,kind,true);
      return pair;
    }
    const pair={};
    for(const side of ["B","W"]){
      const img=sealArt(kind,side==="W");
      pair[side]={img,col:texture(img,false),icon:makeGoIcon(img,side,kind),
        plain:gl?null:makeGoIcon(img,side,kind,true)};
    }
    return stoneLibrary[kind]=pair;
  }
  function makeGoIcon(img,side,kind,plain=false){
    const white=side==="W",icon=bitmap(352,352),p=icon.getContext("2d");
    p.translate(176,176);p.scale(1.33,1.33);p.beginPath();
    for(let i=0;i<=180;i++){
      const a=tau*i/180,r=kind===1?123.6+3.9*Math.cos(8*a):127;
      p.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    p.closePath();p.clip();
    if(plain){
      p.fillStyle=side==="W"?(kind===2?"#e7f1f4":"#fbf5e8"):(kind===2?"#162f34":"#101c23");
      p.fillRect(-128,-128,256,256);
    }else p.drawImage(img,-128,-128,256,256);
    minerals.icon(p,inclusions,white);
    p.fillStyle=ramp(p.createRadialGradient(-31,-32,15,-3,-6,135),["#fffded0a","#00000000","#080c1400","#030d1618","#081017b2"]);
    p.fillRect(-128,-128,256,256);
    p.fillStyle=ramp(p.createRadialGradient(25,38,51,13,29,131),[white?"#f4ffff00":"#a2faff00","#ffffff01",kind===2?"#afffe760":"#ffe17640","#fff1d408"]);
    p.fillRect(-128,-128,256,256);
    if(kind!==2){
      p.strokeStyle=ramp(p.createLinearGradient(-80,-80,80,67),white?["#945129","#ffdc8a","#dba971","#ca7121","#ffecad"]:["#a86c1b","#f9cf83","#995f1b","#f5d589","#bb7a27"]);
      p.lineWidth=kind?2.4:3.3;
      p.save();p.scale(.903,.903);p.stroke();
      p.restore();
      p.beginPath();p.arc(0,0,kind?109:112,0,tau);p.stroke();
    }
    p.save();p.translate(-64,-73);p.rotate(-.61);p.scale(1,.4);
    p.fillStyle=ramp(p.createRadialGradient(0,0,0,0,0,56),[white?"#ffffff":"#ffffffcc","#dafbff70","#ffffff00"]);
    p.fillRect(-56,-56,112,112);p.restore();
    p.strokeStyle="#fff8e3af";p.lineWidth=2.1;p.beginPath();p.arc(0,0,123,3.19,4.37);p.stroke();
    return icon;
  }
  let pairsPainted=false;
  function paintPairs(){
    if(pairsPainted)return;
    pairsPainted=true;
    for(const [k,b]of all("[data-finish]").entries()){
      const c=b.querySelector("canvas"),p=c.getContext("2d");
      p.clearRect(0,0,c.width,c.height);
      for(const side of ["B","W"]){
        const x=side==="B"?7:128,y=side==="B"?5:15;
        const img=stones(k)[side].icon;
        p.save();p.shadowColor="#030908de";p.shadowBlur=11;p.shadowOffsetY=7;
        p.drawImage(img,x,y+6,125,109);p.restore();p.drawImage(img,x,y,125,109);
      }
    }
  }
  function paintFallbackGo(c,body,x,y,r,p){
    const side=body.material.uniforms.white.value?"W":"B";
    const icon=stones(finish)[side].icon;
    const d=r*2.08,h=d*(.31+.69*Math.sin(pitch)),scale=clamp(gemCut.depth*.01,.8,1.22);
    c.save();c.translate(x,y);c.shadowColor="#060f18da";c.shadowOffsetY=r*.17;c.shadowBlur=r*.29;
    c.drawImage(icon,-d*.5,-h*.5,d,h);
    c.shadowColor="transparent";
    c.translate(0,-r*Math.cos(pitch)*.16*scale);
    c.scale(1,h/d);c.rotate(-yaw);c.drawImage(icon,-d/2,-d/2,d,d);
    const at=idxOf(p),selectedHere=arenaPieces.get(p)?.rim.visible;
    if(byQi.value){
      const q=scaleOfView.value,level=strengthTexels[at]/255;
      const amount=Math.max(selectedHere&&selected?1:0,level);
      c.globalAlpha=(1-amount)*(.82-q*q*.62)*(finish===2?.57:1);
      c.drawImage(stones(finish)[side].plain,-d/2,-d/2,d,d);c.globalAlpha=1;
    }
    // A moving window glint and a warm transmitted rim for Canvas mode.
    c.save();c.rotate(yaw*.56);
    c.beginPath();c.arc(0,0,r*.967,0,tau);c.clip();
    const rim=c.createLinearGradient(-r,-r,r,r);
    rim.addColorStop(0,"rgba(162,227,246,"+(.14+.14*light.dawn)+")");
    rim.addColorStop(.5,"#c5e6e300");
    rim.addColorStop(1,"rgba(255,160,65,"+(.045+.4*light.dusk)+")");
    c.fillStyle=rim;c.fillRect(-r,-r,2*r,2*r);
    c.rotate(-yaw*.5);c.scale(1,.52);
    haze(c,(-.44+.36*Math.sin(yaw))*r,-.92*r,.52*r,.42*r,side==="W"?"#fffef870":"#ebf6ff76");
    c.restore();
    if(selectedHere||strengthTexels[at+2]){
      c.lineWidth=Math.max(.87,r*.038);c.beginPath();c.arc(0,0,r,0,tau);
      c.strokeStyle=strengthTexels[at+2]?"#ffb35d":"#b3fff4";c.stroke();
    }
    if(strengthTexels[at+2]){
      c.rotate(at*.47);c.globalAlpha=.88+.11*Math.sin(time.value*5);
      c.drawImage(fissures.fallback,-r,-r,r*2,r*2);
    }
    c.restore();
  }
  function polishShape(kind,level){
    const {sides,rows}=Rendering.stoneSegments(level,kind===1);
    const controls=[
      [[0,-.19],[.14,-.18],[.29,-.154],[.39,-.116],[.448,-.066],[.462,-.033],[.464,-.006],[.459,.024],[.441,.058],[.404,.099],[.349,.131],[.265,.156],[.162,.173],[0,.183]],
      [[0,-.19],[.16,-.187],[.23,-.175],[.339,-.144],[.407,-.101],[.451,-.062],[.463,-.02],[.462,.017],[.451,.060],[.425,.095],[.389,.126],[.334,.148],[.25,.162],[.125,.174],[0,.178]],
      [[0,-.19],[.10,-.186],[.22,-.167],[.303,-.144],[.39,-.107],[.429,-.081],[.457,-.043],[.464,.002],[.456,.057],[.422,.114],[.361,.162],[.278,.203],[.19,.226],[.08,.241],[0,.244]]
    ][kind];
    const curve=new T.SplineCurve(controls.map(([x,y])=>new T.Vector2(x,y)));
    const geo=new T.LatheGeometry(curve.getPoints(rows),sides);
    if(kind===1){
      const pos=geo.attributes.position;
      for(let n=0;n<pos.count;n++){
        const x=pos.getX(n),y=pos.getY(n),z=pos.getZ(n);
        const a=Math.atan2(x,z),r=Math.min(1,Math.hypot(x,z)/.46),v=Math.cos(8*a);
        const q=1+(v-1)*.021*r*r;
        pos.setXYZ(n,x*q,y+v*.008*r**3,z*q);
      }
      geo.computeVertexNormals();
      const N=geo.attributes.normal,stride=rows+1;
      for(let i=0;i<stride;i++){
        const j=N.count-stride+i,m=v3().fromBufferAttribute(N,i).add(v3().fromBufferAttribute(N,j)).normalize();
        N.setXYZ(i,m.x,m.y,m.z);N.setXYZ(j,m.x,m.y,m.z);
      }
      for(let i=0;i<N.count;i+=stride){N.setXYZ(i,0,-1,0);N.setXYZ(i+rows,0,1,0)}
    }
    geo.computeBoundingSphere();
    return geo;
  }
  // Share one mesh per finish and detail level across all 81 intersections.
  const profiles=finishes.map(()=>[]);
  function stoneShape(kind,level){
    return profiles[kind][level]??=polishShape(kind,level);
  }
  let stoneLevel=0,stoneGeo=stoneShape(finish,stoneLevel);
  const boardFaces=new WeakMap();
  function sharedGeometry(source){
    const geometry=new T.BufferGeometry();
    for(const [name,attribute] of Object.entries(source.attributes))geometry.setAttribute(name,attribute);
    if(!source.boundingSphere)source.computeBoundingSphere();
    geometry.boundingSphere=source.boundingSphere;
    return geometry;
  }
  function movingStones(move,geometry){
    arenaPieces.get(move.p).body.geometry=geometry;
    for(const p of move.removed)arenaPieces.get(p).body.geometry=geometry;
  }
  function visibleStoneFaces(){
    if(!settledShadows)return null;
    let cache=boardFaces.get(stoneGeo);
    if(!cache){
      const source=stoneGeo.index.array;
      const index=new T.BufferAttribute(new source.constructor(source.length),1);
      index.setUsage(T.DynamicDrawUsage);
      // A landing stone and rotating captures still need the full profile.
      const whole=sharedGeometry(stoneGeo).setIndex(stoneGeo.index);
      cache={index,whole,select:Rendering.stoneFaces(stoneGeo.attributes.position.array,source),eye:v3(),height:0};
      boardFaces.set(stoneGeo,cache);
    }
    if(cache.height!==profileHeight.value||!cache.eye.equals(cam.position)){
      cache.eye.copy(cam.position);cache.height=profileHeight.value;
      cache.count=cache.select(cache.index.array,cache.eye,cache.height);
      cache.index.clearUpdateRanges();
      cache.index.addUpdateRange(0,cache.count);
      cache.index.needsUpdate=true;
    }
    return cache;
  }
  const lastPlace={value:new T.Vector2(50,50)},startle={value:-100},shatterAt={value:-100},thinAir={value:0};
  const profileHeight={value:1};
  const strengthTexels=new Uint8Array(9*9*4);
  const fissures=window.QiArt.fracture(T),fractureAt={value:-100};
  let previousInlay=null;
  const strengthMap=new T.DataTexture(strengthTexels,9,9,T.RGBAFormat);
  const byQi={value:1},adjusted={value:-100},scaleOfView={value:0};
  const motifButton=get(".respond");
  const pairCenter={x:.5,z:0,fromX:.5,fromZ:0,toX:.5,toZ:0,at:-10};
  const idxOf=p=>4*((zOf(p)+4)*9+xOf(p)+4);
  function updateInlayField(){
    const newPosition=previousInlay!==activeBoard;
    if(newPosition){
      previousInlay=activeBoard;
      fractureAt.value=allowMotion&&manual?manual.start*.001+manual.drop:-100;
    }
    const visited=new Set();
    let best=Infinity,focusX=.5,focusZ=0;
    for(const p of Object.keys(activeBoard)){
      if(!visited.has(p)){
        const group=connected(activeBoard,p),air=group.air.length;
        const intensity=!attentive?29:air===1?255:air===2?159:air===3?74:air===4?29:14;
        for(const s of group.stones){
          visited.add(s);
          const i=idxOf(s);
          strengthTexels[i+1]=!attentive||!allowMotion||!initialized?intensity:strengthTexels[i]||intensity;
          strengthTexels[i]=selected&&group.stones.includes(selected)?255:intensity;
          const danger=attentive&&air===1&&!counting()&&!["ending","result"].includes(mode)?255:0;
          if(newPosition)strengthTexels[i+3]=strengthTexels[i+2];
          strengthTexels[i+2]=danger;
          if(!attentive||!manual&&!newPosition)strengthTexels[i+3]=danger;
        }
      }
      const x=xOf(p)+.5,z=zOf(p),right=point(xOf(p)+5,4+z);
      if(x<=4&&activeBoard[right]&&activeBoard[right]!==activeBoard[p]){
        const score=(x-.5)**2+z*z;
        if(score<best){focusX=x;focusZ=z;best=score;}
      }
    }
    for(let i=0;i<81;i++)if(!activeBoard[point(i%9,Math.floor(i/9))]){
      const j=i*4,former=manual?.move.removed.includes(point(i%9,Math.floor(i/9)));
      strengthTexels[j]=strengthTexels[j+1]=former?255:0;
      strengthTexels[j+2]=strengthTexels[j+3]=former?255:0;
    }
    adjusted.value=allowMotion&&initialized?performance.now()*.001:-100;
    strengthMap.needsUpdate=true;reflectPosition();
    if(focusX!==pairCenter.toX||focusZ!==pairCenter.toZ||!initialized){
      pairCenter.fromX=pairCenter.x;pairCenter.fromZ=pairCenter.z;
      pairCenter.toX=focusX;pairCenter.toZ=focusZ;
      pairCenter.at=adjusted.value+(manual?.meal?.follow ? .83 : 0);
    }
  }
  const stoneShader=`
    uniform sampler2D ornament,marble,pressureField,faultMap;
    uniform float byQi,transitionTime,viewPower,fractureAt,showThreat;
    uniform float white,heat,finishKind,metal,showInk,gloss,clock,rested,breakTime,atari;
    uniform vec2 lastPos;
    uniform vec3 glow;
    ${minerals.finish}
    varying vec3 vn,ve,local;
    varying vec2 loc;
    float lineBand(float v,float w,float feather){
      return 1.-smoothstep(w,w+feather,abs(v));
    }
    void main(){
      vec3 n=normalize(vn),e=normalize(ve);
      vec2 p=local.xz/.464;
      float r=length(p);
      float angle=atan(p.y,p.x+.000001);
      float roll=fract(sin(dot(loc,vec2(22.24,5.13)))*267.41);
      float jade=step(1.5,finishKind), botany=step(.5,finishKind)-jade;
      float rot=(roll-.5)*mix(.42,5.8,jade);
      vec2 uv=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p;
      vec2 st=uv*vec2(.5,-.5)+.5;
      float pupil=max(.003,.5*(length(dFdx(p))+length(dFdy(p))));
      float closer=smoothstep(.014,.059,pupil);
      float up=smoothstep(-.013,.079,local.y);
      float F=pow(clamp(1.-dot(n,e),0.,1.),2.);
      vec3 R=reflect(-e,n);
      vec3 light=normalize(vec3(-.47,.75,.5));
      float inc=max(0.,dot(n,light));
      float sky=smoothstep(-.02,.93,R.y);
      float fres=smoothstep(.19,1.,F);
      float radius=r*(1.+botany*.021*(1.-cos(8.*angle))*r*r);
      vec3 raw=texture2D(ornament,st).rgb;
      vec3 fine=texture2D(marble,st*2.6+roll).rgb;
      float gleam=sin(clock*2.6-3.8*radius+roll*.82);
      float age=clock-rested;
      float jump=(1.-step(.05,distance(lastPos,loc)))*step(0.,age)*(1.-smoothstep(.18,.91,age));
      float etch=clamp(heat*1.46,0.,1.);
      vec4 field=texture2D(pressureField,(loc+4.5)/9.);
      float level=mix(field.g,field.r,smoothstep(0.,.38,clock-transitionTime));
      float wound=showThreat*mix(field.a,field.b,smoothstep(.0,.115,clock-fractureAt-.081*r));
      float alert=max(etch*atari,wound);
      float pulse=alert*(.5+.5*sin(4.25*clock));
      float split=clock-breakTime;
      float flash=step(0.,split)*(1.-smoothstep(.048,.285,split))*etch;
      float engaged=max(level,max(etch*.08,jump));
      float quiet=mix(.214,.39,viewPower)+.44*smoothstep(.56,1.,viewPower);
      float reveal=mix(1.,mix(quiet,1.,engaged),byQi);
      float read=clamp(showInk*reveal*(1.-(.41+.05*botany)*closer)+.04*etch+.76*jump+.19*alert,0.,1.);
      float stoneCoat=up*(1.-smoothstep(.909,1.,radius));
      vec3 base=mix(vec3(.029,.063,.089),vec3(.992,.963,.90),white);
      base=mix(base,mix(vec3(.047,.112,.151),vec3(.949,.967,.924),white),botany);
      base=mix(base,mix(vec3(.025,.11,.123),vec3(.914,.952,.966),white),jade);
      vec3 paint=mix(base,raw,mix(read,.43+.57*reveal,jade)*stoneCoat);
      float dim=.49+.51*smoothstep(-.19,.065,local.y);
      float fill=.59+.374*inc+.07*sky-.043*white;
      float under=mix(.84,1.,white)+.04*(fine.r-.5);
      paint*=mix(fill,1.,.16*white)*dim;
      paint+=(1.-white)*sky*vec3(.049,.071,.08)*under;
      float shimmer=pow(.5+.5*cos(13.*uv.x+4.5*uv.y+R.y*5.5+fine.r),3.);
      float goldBase=mix(max(raw.r-raw.b,0.),max(raw.r-raw.g-.06,0.),white);
      float gold=clamp(goldBase*2.57,0.,1.)*(1.-jade)*read*stoneCoat;
      vec3 alloy=mix(vec3(1.,.77,.34),vec3(1.,.69,.38),white);
      paint+=gold*(vec3(.143,.142,.069)*shimmer+alloy*(.086*sky+.016+.13*gleam*heat))*(1.-.58*white);
      float lightSide=.5+.5*dot(normalize(p+vec2(.001)),normalize(vec2(-.51,-.88)));
      float outerWire=lineBand(radius-.934,.0095,.007+.44*pupil);
      float innerWire=lineBand(radius-.865,.003,.004+.4*pupil);
      float lip=lineBand(local.y+.010,.0021,.006+.08*pupil);
      float lineArt=outerWire*.87+innerWire*(.25+.62*botany)+lip*.68;
      float bright=.5+.5*cos(angle*4.+.54*R.x+roll*1.4);
      float shine=bright*.385+.86*lightSide+.48*shimmer;
      vec3 leaf=mix(vec3(.37,.182,.06),vec3(1.,.866,.526),min(1.,.16+shine*.81));
      leaf+=vec3(1.,.94,.72)*pow(bright,19.)*.42;
      float wire=metal*clamp(lineArt,0.,1.)*(1.-jade)*smoothstep(-.08,-.015,local.y)*(.53+.47*reveal);
      paint=mix(paint,leaf*dim,wire*(1.-.43*closer)*(.94-.26*white));
      vec3 crystal=mix(vec3(.12,.92,.78),vec3(.37,.69,.79),white);
      float edge=lineBand(radius-.843,.042,.152);
      float ray=pow(clamp(dot(normalize(uv+vec2(.001)),normalize(vec2(.64,.77))),0.,1.),4.);
      paint+=jade*crystal*(.026+.192*edge*(.33+.61*ray+fine.g*.44)+fres*.39)*(.76-.47*white);
      paint+=jade*vec3(.87,.95,.94)*(.076+.15*ray)*sky*(1.-.62*white);
      float shell=pow(1.-max(dot(n,e),.0),2.25);
      float border=pow(max(0.,dot(n,normalize(vec3(.26,.65,-.52)))),9.);
      vec3 hot=mix(vec3(1.,.716,.338),vec3(.76,.91,1.),white);
      paint+=hot*(.224*fres+.231*border)*(.79-.2*jade);
      // A soft overhead reflection, a sharper strip along the left shoulder and a water bounce.
      float boxR=length((R.xy-vec2(-.49,.681))*vec2(1.29,1.78));
      float box=(1.-smoothstep(.055,.34,boxR))*smoothstep(-.02,.23,R.z);
      float source=pow(max(0.,dot(n,normalize(light+e))),57.);
      float sheenLine=lineBand(R.y+.224*R.x-.534,.017,.084)*smoothstep(.21,.72,-R.x);
      float glint=pow(max(0.,dot(R,normalize(vec3(-.39,.84,.25)))),188.);
      float flood=pow(max(0.,dot(R,normalize(vec3(.844,-.25,-.55)))),11.);
      float satin=.93-.31*botany+.07*jade;
      vec3 reflection=vec3(.895,.955,1.)*(.295*source+.28*box+.227*sheenLine+.49*glint);
      reflection+=vec3(.67,.88,1.)*(.29*flood+.38*shell);
      polish(paint,p,n,e,R,roll,radius,up,fres,1.-closer,read,alert);
      paint+=reflection*gloss*satin*(1.-.63*white);
      paint+=glow*heat*(.012+F*.44);
      paint+=vec3(1.,.61,.235)*lineBand(radius-.922,.004,.018)*up*(.19*alert+.71*pulse);
      paint+=gold*hot*pulse*.21;
      paint+=jade*vec3(.28,.66,.66)*pulse*edge*.25;
      paint+=mix(vec3(1.,.78,.33),vec3(1.,.66,.33),white)*(gold*.88+wire*.54+.062)*jump;
      paint+=hot*lineBand(radius-age*1.88,.012,.114)*jump*.29;
      paint+=vec3(1.,.754,.37)*flash*(gold*1.6+wire+.18);
      if(wound>.001){
        float angle2=roll*6.28;
        vec2 cracks=mat2(cos(angle2),sin(angle2),-sin(angle2),cos(angle2))*p;
        vec3 seam=texture2D(faultMap,.5+.5*cracks).rgb;
        float intensity=up*wound,beat=.54+.46*sin(5.43*clock+roll*.17);
        paint=mix(paint,mix(base,paint,.47),intensity*.77);
        paint+=vec3(.65,.083,.012)*intensity*(.25+.27*beat)*seam.r;
        paint=mix(paint,vec3(.22,.024,.016),intensity*min(1.,1.56*seam.g));
        vec3 coal=mix(vec3(1.,.49,.063),vec3(.94,.178,.028),white);
        paint=mix(paint,coal+vec3(.21,.32,.081)*beat,intensity*min(1.,1.7*seam.b));
        paint=mix(paint,vec3(1.,.28,.07),intensity*lineBand(r-.935,.035,pupil)*(.62+.36*beat));
      }
      gl_FragColor=vec4(paint,1.);
      #ifdef ON_TABLE
        gl_FragColor.a=1.-smoothstep(.91,1.,radius)*mix(.21,.092,white)*(1.-.8*wire);
      #endif
    }`;
  const stoneShell=`
    vec3 shell=position;
    shell.y=(position.y+.19)*depthScale-.19;`;
  function stoneMaterial(white) {
    return new T.ShaderMaterial({uniforms:{
       heat:{value:0},glow:{value:new T.Color(0x49e9dd)},white:{value:white?1:0},
       daylight,mineralAtlas,marble:{value:noiseMap},ornament:{value:stones(finish)[white?"W":"B"].col},
       pressureField:{value:strengthMap},byQi,transitionTime:adjusted,viewPower:scaleOfView,
       faultMap:{value:fissures.texture},fractureAt,showThreat:{value:1},
       metal:goldWire,gloss:sheen,showInk:detailInk,clock:time,finishKind:finishID,
       lastPos:lastPlace,rested:startle,breakTime:shatterAt,atari:thinAir,depthScale:profileHeight
      },vertexShader:`varying vec3 vn,ve,local;
        varying vec2 loc;
        uniform float depthScale;
        void main(){
          local=position;
          ${stoneShell}
          vec4 mv=modelViewMatrix*vec4(shell,1.);
          loc=modelMatrix[3].xz;
          vn=normalMatrix*(normal/vec3(1.,depthScale,1.));
          ve=-mv.xyz;gl_Position=projectionMatrix*mv;
        }`,fragmentShader:stoneShader});
  }
  const normalStones={B:stoneMaterial(false),W:stoneMaterial(true)};
  const litStones={B:stoneMaterial(false),W:stoneMaterial(true)};
  // Only live pieces transmit the board colour through their thin lip.
  // Keep depth and stencil writes so plants, trails and hints stay occluded.
  for(const mat of [...Object.values(normalStones),...Object.values(litStones)]){
    mat.defines.ON_TABLE=1;
    mat.blending=T.CustomBlending;mat.blendSrc=T.SrcAlphaFactor;
    mat.blendDst=T.OneMinusSrcAlphaFactor;mat.blendSrcAlpha=T.OneFactor;
  }
  const arenaPieces=new Map();
  const boardCache=Rendering.boardCache(cam);
  // Write only the opaque core ahead of the water and board. The thin lip
  // of every finish still needs the original colours behind it for blending.
  function createStoneDepth(){
    const material=new T.ShaderMaterial({
      colorWrite:false,uniforms:{depthScale:profileHeight},
      // A small positive bias keeps the prepass behind the visible stone
      // when the GPU rounds instanced and uniform matrix products differently.
      polygonOffset:true,polygonOffsetUnits:8,
      vertexShader:`varying vec3 local;
        uniform float depthScale;
        void main(){
          local=position;
          ${stoneShell}
          vec4 mv=instanceMatrix*vec4(shell,1.);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`varying vec3 local;
        void main(){
          if(length(local.xz)>.392)discard;
          gl_FragColor=vec4(0.);
        }`
    });
    const batch=new T.InstancedMesh(stoneGeo,material,Go.points.length);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.renderOrder=-40;batch.visible=false;batch.frustumCulled=false;
    room.add(batch);
    return batch;
  }
  const stoneDepth=gl?createStoneDepth():null;
  const depthMatrix=new T.Matrix4(),depthFrustum=new T.Frustum();
  function invalidateBoard(){
    depthProbe?.cancel();
    boardCache.invalidate();
    if(stoneDepth)stoneDepth.visible=false;
  }
  function updateStoneDepth(changed,spacing){
    if(manual||(mode!=="play"&&mode!=="review")||!Rendering.stoneDepthAllowed(settledShadows,stoneLevel,spacing)){
      stoneDepth.visible=false;
      return;
    }
    if(!changed&&stoneDepth.visible&&stoneDepth.geometry===stoneGeo)return;
    stoneDepth.geometry=stoneGeo;stoneDepth.count=0;
    depthFrustum.setFromProjectionMatrix(depthMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(const {body} of arenaPieces.values()){
      if(!body.visible)continue;
      body.updateMatrixWorld(true);
      if(!depthFrustum.intersectsObject(body))continue;
      // Use the same model-view multiplication as Three's colour pass.
      depthMatrix.multiplyMatrices(cam.matrixWorldInverse,body.matrixWorld);
      stoneDepth.setMatrixAt(stoneDepth.count++,depthMatrix);
    }
    stoneDepth.instanceMatrix.needsUpdate=true;
    stoneDepth.visible=stoneDepth.count>0;
  }
  const shadeCanvas=bitmap(128,128),shadeCtx=shadeCanvas.getContext("2d");
  haze(shadeCtx,64,64,63,63,"#161710ba");
  const occlusion=shadeCtx.createRadialGradient(61,58,0,61,58,60);
  occlusion.addColorStop(0,"#020711fa");occlusion.addColorStop(.53,"#04101ae9");
  occlusion.addColorStop(.74,"#11202b62");occlusion.addColorStop(1,"#0e1f2a00");
  circle(shadeCtx,61,58,60,occlusion);
  const shadeMat=new T.MeshBasicMaterial({map:texture(shadeCanvas),transparent:true,depthWrite:false});
  const shadeGeo=new T.PlaneGeometry(1.32,1.26);
  // Stable stones occupy the front of the batch. A falling stone and any
  // captured stones use the remaining slots until the next settled board.
  const shadows=new T.InstancedMesh(shadeGeo,shadeMat,Go.points.length);
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  shadows.frustumCulled=false;shadows.renderOrder=1;shadows.count=0;room.add(shadows);
  const shadowStamp=new T.Object3D();
  shadowStamp.rotation.x=-Math.PI/2;
  let settledShadows=0;
  function addShadow(p,size=1){
    shadowStamp.position.set(xOf(p)+.042,.006,zOf(p)+.072);
    shadowStamp.scale.setScalar(size);
    shadowStamp.updateMatrix();
    shadows.setMatrixAt(shadows.count++,shadowStamp.matrix);
  }
  function preparePieces() {
    const points=Array.from({length:81},(_,i)=>point(i%9,Math.floor(i/9)));
    for(const p of points) {
      const body=mesh(stoneGeo,normalStones.W);
      body.position.set(xOf(p),.19,zOf(p));
      arenaPieces.set(p,{body});
    }
  }
  const pathMap=makeLayer(),plantPixels=256;
  const shelterBytes=new Uint8Array(plantPixels*plantPixels);
  const shelterMap=new T.DataTexture(shelterBytes,plantPixels,plantPixels,T.RedFormat);
  shelterMap.minFilter=shelterMap.magFilter=T.LinearFilter;
  const shared={...boardShared,field:{value:noiseMap},gardenMask:{value:shelterMap},pathMask:{value:pathMap}};
  function painted(uniforms,vertexShader,fragmentShader,extra={}){
    return new T.ShaderMaterial({uniforms:{...shared,...uniforms},vertexShader,fragmentShader,...extra});
  }
  const uvVertex=`varying vec2 vUv;
    void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const climateShader=mixShader+`
    uniform vec2 weather,pulseAt;
    uniform vec4 daylight;
    uniform float gust;
    uniform sampler2D gardenMask,pathMask;
    float corridor(vec2 at){return texture2D(gardenMask,clamp(at*.1+.5,.001,.999)).r;}
    uniform sampler2D field;
    uniform float t,surge,waterSpeed;
    vec3 pigment(vec3 green,vec3 amber,vec3 blue){
      return green*weather.x+amber*max(0.,1.-weather.x-weather.y)+blue*weather.y;
    }
    float cloud(vec2 p){return texture2D(field,p).r;}
    float lens(float d,float width){return 1.-smoothstep(0.,width,abs(d));}
  `;
  const sources=Array.from({length:81},()=>new T.Vector2(50,50));
  const sourceCount={value:0},sourceBloom={value:1};
  const schoolLayer=gl?new T.WebGLRenderTarget(1024,1024,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter}):null;
  const blackBack={value:new T.Vector2()},whiteBack={value:new T.Vector2()};
  const ripplePaper=bitmap(768,768),ripplePen=ripplePaper.getContext("2d");
  const goldLines=new T.CanvasTexture(ripplePaper);
  goldLines.generateMipmaps=false;goldLines.minFilter=T.LinearFilter;goldLines.magFilter=T.LinearFilter;
  const wakes={value:goldLines},swimVeil={value:0};
  const passage={value:Array.from({length:10},()=>new T.Vector2())};
  const swimEnergy={value:new T.Vector2()},lakeOpacity={value:1};
  const drawGrid={value:1},awakenField={value:0};
  // The board samples the nearest reflected stone along a shallow view
  // ray. The 9x9 map changes only on contact, capture or replay.
  const mirrorCells=new Uint8Array(81);
  const stoneField=new T.DataTexture(mirrorCells,9,9,T.RedFormat);
  const mirrorInk=bitmap(512,256),mirrorPrint=texture(mirrorInk,false);
  const waterHit={value:new T.Vector4(0,0,0,0)};
  function reflectPosition(){
    const board=manual&&!manual.landed?steps.at(-2)?.board||{}:activeBoard;
    for(const [i,p] of Go.points.entries())mirrorCells[i]=board[p]==="B"?128:board[p]==="W"?255:0;
    stoneField.needsUpdate=true;
  }
  const boardSurface=painted({drawGrid,awakenField,waterHit,t:waterTime,sightWave,
      stoneField:{value:stoneField},mirrorPrint:{value:mirrorPrint},watershed:{value:forkMap},letters:{value:inkNames},
      scaleLayer:{value:schoolLayer?.texture||null},blackBack,whiteBack,swimEnergy,lakeOpacity,wakes,swimVeil},uvVertex,
    climateShader+`
    varying vec2 vUv;
    uniform sampler2D watershed,letters,scaleLayer,wakes,stoneField,mirrorPrint;
    uniform vec4 waterHit;
    uniform float drawGrid,awakenField,sightWave;
    uniform float swimVeil;
    uniform vec2 blackBack,whiteBack,swimEnergy;
    uniform float lakeOpacity;
    void main(){
      vec2 table=(vUv*2.-1.)*vec2(5.,-5.);
      vec2 pos=abs(table);
      // Bend the submerged layer at the same radius as the painted crest.
      // The coordinates of the grid and the picking plane never move.
      vec2 impact=table-waterHit.xy;
      float travel=length(impact)-waterHit.z;
      float slope=(lens(travel-.056,.12)-.79*lens(travel+.102,.102))*waterHit.w;
      float swell=length(table)-drawGrid*7.1+.43;
      float liquid=slope+.84*awakenField*sin(swell*7.)*lens(swell,1.06);
      vec2 bend=impact/(length(impact)+.001)*liquid*.112;
      vec2 p=table+bend;
      float shore=max(pos.x,pos.y);
      float clock=t*waterSpeed;
      vec3 nz=texture2D(field,p*.078).rgb;
      vec3 small=texture2D(field,p*.37).rgb;
      float sand=cloud(p*1.72);
      float grain=cloud(p*3.27);
      vec3 flow=texture2D(field,p*.24+vec2(.01*clock,-.028*clock)).rgb;
      float surf=(small.g-.5)*.136+(sand-.5)*.028+(flow.b-.5)*.032;
      vec3 energy=soil(p+.142*(small.gb-.5));
      vec2 flume=texture2D(pathMask,p/16.+.5).rg;
      float s=mix(mix(energy.r,soil(p).r,.89),flume.r,.98*flume.g)+.12*surf;
      float white=smoothstep(.446,.554,s);
      float boundary=lens(s-.50,.048);
      float wv=lens(s-.5,.18);
      float k=clamp(.29*nz.r+.32*small.r+.26*sand+.13*grain,0.,1.);
      vec2 dp=(vec2(small.g,small.b)-.5)*.009+(nz.gb-.5)*.009;
      vec3 dist=3.*texture2D(watershed,vUv+dp).rgb;
      float edge=dist.r+(sand-.5)*.13+(grain-.49)*.075+(small.r-.5)*.2;
      float level=.76+.34*energy.y+.21*nz.g;
      float wet=1.-smoothstep(level-.066,level+.051,edge);
      vec3 lawn=mix(vec3(.53,.62,.29),vec3(.925,.955,.661),k);
      float flowers=smoothstep(.67,.82,sand*grain);
      lawn=mix(lawn,vec3(1.,.683,.714),flowers);
      vec3 bank=vec3(.92,.858,.608)+vec3(.32)*(k-.5);
      vec3 pink=mix(lawn,bank,1.-smoothstep(level+.025,level+.47,edge));
      float branch=smoothstep(-.3,.21,dist.g-dist.b);
      vec2 current=mix(vec2(0.,clock*.22),vec2(sign(p.x)*clock*.24,0.),branch);
      vec3 rip=texture2D(field,(p-current)*.46+small.gb*.078).rgb;
      vec3 wave=texture2D(field,(p+current*.32)*vec2(.16,.651)+rip.gb*.075).rgb;
      float rings=lens(.52-rip.g+wave.b*.078,.052)*.62+lens(.51-wave.b,.066)*.38;
      float wd=smoothstep(.0,1.21,edge+.18*(nz.r-.5));
      vec3 brook=mix(vec3(.02,.413,.47),vec3(.4,.90,.76),wd*.72+flow.r*.34);
      brook+=vec3(.16,.14,.14)*rings+vec3(.18)*(rip.r-.4);
      brook+=vec3(.45,.46,.39)*lens(wave.r-.63,.056)*smoothstep(.48,.83,rip.r);
      pink=mix(pink,brook,wet);
      pink+=vec3(.56,.58,.46)*lens(edge-level+.035,.119)*(.33+.71*wave.g);
      pink+=vec3(.52,.56,.41)*lens(edge-level+.19,.042)*smoothstep(.4,.62,rip.b);
      float lines=small.b*.06+nz.b*.66+small.r*.17+grain*.035;
      float detail=fract(lines*11.34);
      float facets=.63*k+.22*small.b+.15*floor(nz.g*9.)/9.;
      vec3 ink=mix(vec3(.041,.104,.152),vec3(.21,.51,.432),facets);
      ink+=vec3(.007,.083,.064)*step(.49,detail)*.47;
      ink=mix(ink,vec3(.31,.598,.235),smoothstep(.54,.85,facets)*.61);
      ink-=vec3(.035,.05,.047)*smoothstep(.66,.86,small.g);
      float trail=lens(detail-.53,.032)*smoothstep(.35,.71,flow.b);
      ink+=vec3(.39,.27,.084)*trail;
      float vein=lens(edge-.42,.046)*smoothstep(.24,.76,flow.g);
      ink+=vec3(.61,.36,.081)*vein;
      ink+=vec3(.23,.19,.04)*smoothstep(.65,.78,sand*grain);
      vec3 col=mix(ink,pink,white);
      col*=.825+.175*(1.-smoothstep(3.7,5.05,shore));
      float activity=smoothstep(.014,.12,abs(s-.5)+length(vec2(dFdx(s),dFdy(s)))*5.);
      col+=vec3(.22,.178,.071)*boundary*giltPower*activity*corridor(p);
      col+=vec3(.045,.09,.065)*wv*(1.-white)*giltPower*corridor(p);
      col=mix(col,vec3(.012,.039,.068)+col*vec3(.40,.51,.54),insight);
      col+=.06*(grain-.51);
      // The opening wave belongs to the water, below stones, plants and grid lines.
      if(sightWave>0.){
        float crest=length(table)-7.35*sightWave;
        float glow=lens(crest,.106)+.34*lens(crest+.28,.065)+.32*lens(crest,.52);
        col+=mix(vec3(.94,.71,.26),vec3(.42,1.,.87),white)*glow*.64*sin(3.14159*sightWave);
      }
      float radius=length(p-pulseAt);
      float ring=lens(radius-surge*8.,.72)*sin(surge*3.14159);
      col+=.32*ring*mix(vec3(.66,.40,.08),vec3(.47,.67,.59),white);
      vec2 water=texture2D(field,p*.17+vec2(-.024*t,.039*t)).gb-.5;
      float shine=texture2D(field,.46*p+.17*water-vec2(t*.028,t*.074)).r;
      // Refract the submerged fish in two crossed wave fields.
      vec2 crossWave=texture2D(field,p*vec2(.31,.72)+vec2(-.039*t,.024*t)).rg-.5;
      vec2 q=vUv+.0034*water+.00165*(small.rg-.5)+.0027*crossWave*gust+bend*vec2(.1,-.1);
      vec4 koi=texture2D(scaleLayer,q);
      float shade=texture2D(scaleLayer,q+vec2(-.008,.021)).a;
      float ds=length(p-blackBack),dt=length(p-whiteBack);
      float glide=1.-smoothstep(.75,2.41,min(ds,dt));
      vec3 cool=mix(vec3(.011,.076,.117),vec3(.006,.183,.214),white);
      float facing=pow(1.-abs(shine-.5),12.);
      float body=clamp(koi.a,0.,1.);
      float tide=clamp(.15+.69*glide+.2*shade,0.,1.)*lakeOpacity;
      col=mix(col,cool+col*.15,tide);
      col*=1.-swimVeil*.272;
      col+=vec3(.045,.116,.102)*facing*glide;
      vec4 foam=texture2D(wakes,q);
      col+=foam.rgb*foam.a*lakeOpacity;
      col+=glide*(.024+.042*shine)*vec3(.21,.58,.73);
      col+=vec3(1.,.59,.125)*(.056+.41*swimEnergy.x)*exp(-ds*1.33);
      col+=vec3(.21,.89,1.)*(.066+.36*swimEnergy.y)*exp(-dt*1.43);
      float caustic=lens(.52-shine+water.y*.21,.046);
      vec3 carpColor=koi.rgb*(.97+.06*shine)+vec3(.06,.19,.193)*caustic*body*.69;
      col=col*(1.-body*.988*lakeOpacity)+carpColor*lakeOpacity;
      // Light falls across the water below the grid, leaving every line legible.
      float swathe=sin(p.x*1.34+p.y*.58+clock*.4+flow.r*2.);
      float scatter=pow(1.-abs(crossWave.x+.22*water.y),13.);
      float reflected=lens(p.x-2.73+.34*p.y+crossWave.x*.81,1.68)*scatter;
      float reflective=max(wet,glide*.82)*(1.-insight*.81);
      col=mix(col,col*vec3(.81,.94,1.05)+vec3(.033,.061,.075),daylight.x);
      col+=vec3(.14,.119,.051)*daylight.y*smoothstep(.13,.95,swathe);
      col*=1.-daylight.z*(.13+.12*flow.g)*vec3(1.,.56,.27);
      col=mix(col,col*vec3(1.06,.84,.68)+vec3(.086,.031,.012),daylight.w);
      col+=reflective*(.32*reflected+.063*scatter)*mix(vec3(.74,.98,1.),vec3(1.,.71,.24),daylight.w);
      col+=daylight.w*reflective*vec3(.58,.27,.052)*reflected;
      col+=vec3(.21,.26,.23)*liquid;
      vec2 ray=(cameraPosition.xz-table)/max(3.,cameraPosition.y);
      vec2 mirror=table-.207*ray+crossWave*.042+water*.036+bend;
      vec2 cell=floor(mirror+.5);
      float code=texture2D(stoneField,(cell+4.5)/9.).r;
      if(code>.25&&max(abs(cell.x),abs(cell.y))<4.5){
        vec2 local=mirror-cell;
        local-=ray*dot(ray,local)*.069/(1.+.14*dot(ray,ray));
        vec2 uv=clamp(.5+local*vec2(1.,-1.),.005,.995);
        vec3 reflection=texture2D(mirrorPrint,vec2((step(.8,code)+uv.x)*.5,uv.y)).rgb;
        float weight=(1.-smoothstep(.36,.501,length(local)))*(.21+.29*reflective);
        col=mix(col,reflection*.79+col*.21,weight*(1.-.63*insight));
      }
      p=table;
      vec2 grid=abs(fract(p+.5)-.5);
      float d=min(grid.x,grid.y);
      float aa=max(.005,.51*fwidth(p.x)+.27*fwidth(p.y));
      float legal=1.-smoothstep(4.013,4.013+aa,shore);
      float width=.014+.006*smoothstep(3.92,3.986,shore);
      float inkLine=(1.-smoothstep(width-aa*.81,width+aa*.62,d))*legal;
      float gilt=(1.-smoothstep(width+.009-aa,width+.014+aa,d))*legal;
      float star=min(length(p),length(abs(p)-vec2(2.,2.)));
      inkLine=max(inkLine,1.-smoothstep(.068,.068+aa,star));
      gilt=max(gilt,1.-smoothstep(.083,.083+aa,star));
      float lightField=smoothstep(.436,.49,s)*(1.-smoothstep(.54,.92,insight));
      vec3 back=mix(vec3(.06,.139,.155),vec3(1.,.97,.75),lightField);
      vec3 line=mix(vec3(.98,.89,.62),vec3(.028,.091,.106),lightField);
      float frontier=drawGrid*7.1-.43-length(p);
      float brushed=smoothstep(-.23,.34,frontier);
      col=mix(col,back,gilt*(.68-.52*body)*brushed);
      col=mix(col,line,inkLine*(.97-.717*body)*brushed);
      col=mix(col,vec3(.992,.86,.525),.78*lens(shore-4.51,.021)*brushed);
      vec4 letter=texture2D(letters,vUv);
      float lead=lens(frontier,.735)*awakenField;
      col+=lead*(vec3(1.,.68,.205)*(.33+1.5*gilt)+vec3(.53,.91,1.)*(.12+.38*inkLine));
      col+=vec3(.97,.825,.563)*lens(star,.19)*awakenField*brushed;
      gl_FragColor=vec4(mix(col,letter.rgb,letter.a*brushed),1.);
    }`);
  const ground=mesh(new T.PlaneGeometry(10,10),boardSurface);
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-.004;
  let routeStamp="",rivers=[],previousTick=-1;
  const measure=SIZE/16,cut=SIZE/2-.5;
  const fraction=x=>x-Math.floor(x);
  const curves=(lo,hi,a)=>squash(clamp((a-lo)/(hi-lo)));
  const forwardLength=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  let bedsKey="",beds=[],understory=[];
  // Use the same list to place plants and mask the current around them.
  function gardenAir(){
    if(selectedGroup?.alive)return selectedGroup.eyes.slice(0,2);
    return selectedGroup?.air||[];
  }
  function refreshBeds(){
    const air=gardenAir();
    const key=activeSide+(selectedGroup?.alive?"alive":"-")+air.slice().sort().join("");
    if(bedsKey===key)return;
    bedsKey=key;
    const scale=1.063*(air.length===1?1.2:1);
    const leafRadius=selectedGroup?.alive ? .55 : (activeSide==="W"?.365:.302)*scale+.022;
    if(!understory.length){
      understory=groves.filter(g=>g[5]===-2).map(([, ,x,,z])=>({x,z,r:.219,tiny:true}));
    }
    beds=understory.concat(air.map(p=>({x:xOf(p),z:zOf(p),r:leafRadius,tiny:false})));
    shelterBytes.fill(255);
    const factor=plantPixels/10;
    for(const bed of beds){
      const {x,z,r}=bed;
      const skirt=bed.tiny?.106:.155;
      const px=(x+5)*factor-.5,pz=(z+5)*factor-.5;
      const bound=Math.ceil((r+skirt+.084)*factor);
      for(let v=Math.max(0,Math.floor(pz-bound));v<=Math.min(plantPixels-1,pz+bound);v++){
        for(let u=Math.max(0,Math.floor(px-bound));u<=Math.min(plantPixels-1,px+bound);u++){
          const k=v*plantPixels+u;
          const gap=Math.hypot(u-px,v-pz)/factor-r;
          shelterBytes[k]=Math.min(shelterBytes[k],Math.floor(255*curves(.043,.043+skirt,gap)));
        }
      }
    }
    shelterMap.needsUpdate=true;
  }
  function reach(x,z,skipTiny=false){
    let space=3;
    for(const bed of beds){
      if(skipTiny&&bed.tiny)continue;
      const dx=bed.x-x,dz=bed.z-z;
      if(Math.abs(dx)>space+bed.r||Math.abs(dz)>space+bed.r)continue;
      space=Math.min(space,Math.sqrt(dx*dx+dz*dz)-bed.r);
    }
    return space;
  }
  function bendAroundPlants(ratio){
    // The signed contour is pushed to the outside of the swept canopy.
    for(const bed of beds){
      const f=fieldAt(bed.x,bed.z);
      bed.sign=bed.tiny||Math.abs(f)>13?(f<0?-1:1):(activeSide==="W"?1:-1);
      bed.free=bed.r+(bed.tiny?.136:.205);
    }
    for(const {x,z,sign,free,tiny} of beds){
      const i0=x*measure+cut,j0=z*measure+cut;
      const lo=Math.ceil((free+.47)*measure);
      for(let j=Math.max(0,Math.floor(j0-lo));j<=Math.min(SIZE-1,j0+lo);j++){
        for(let i=Math.max(0,Math.floor(i0-lo));i<=Math.min(SIZE-1,i0+lo);i++){
          const d=Math.hypot(i-i0,j-j0)/measure;
          if(d>free+.46)continue;
          const k=i+j*SIZE;
          const guard=(free-d)*(tiny?372:299);
          if(sign*isoBuffer[k]<guard)isoBuffer[k]=sign*clamp(guard,-127.5,127.5);
        }
      }
    }
    const pixels=pathMap.image.data;
    for(let i=0;i<isoBuffer.length;i++){
      if(Math.abs(isoBuffer[i])<1e-5)isoBuffer[i]=.0001;
      pixels[4*i]=Math.round(isoBuffer[i]+127.5);
      const delta=Math.abs(pixels[4*i]-mix(dataA[4*i],dataB[4*i],ratio));
      pixels[4*i+1]=Math.round(255*curves(.75,6,delta));
    }
    pathMap.needsUpdate=true;
  }
  const canSee=(x,z)=>{
    const ex=Math.round(x),ez=Math.round(z);
    let d=1.1;
    for(let u=ex-1;u<=ex+1;u++)for(let v=ez-1;v<=ez+1;v++){
      if(Math.abs(u)>4||Math.abs(v)>4||!activeBoard[point(u+4,v+4)])continue;
      d=Math.min(d,Math.hypot(x-u,z-v));
    }
    return curves(.405,.94,d);
  };
  const isoBuffer=new Float32Array(SIZE*SIZE);
  function fieldAt(x,z){
    const a=x*measure+cut,b=z*measure+cut;
    const i=Math.floor(a),j=Math.floor(b),k=j*SIZE+i;
    const row0=mix(isoBuffer[k],isoBuffer[k+1],a-i);
    const row1=mix(isoBuffer[k+SIZE],isoBuffer[k+SIZE+1],a-i);
    return mix(row0,row1,b-j);
  }
  function fieldRoutes(ratio){
    const nodes=new Map(),lines=[];
    for(let i=0;i<isoBuffer.length;i++){
      const v=mix(dataA[4*i],dataB[4*i],ratio)-127.5;
      isoBuffer[i]=Math.abs(v)<.0001?.0001:v;
    }
    bendAroundPlants(ratio);
    function edge(n,step){
      const key=n*2+(step===1?0:1);
      if(nodes.has(key))return nodes.get(key);
      const f=isoBuffer[n]/(isoBuffer[n]-isoBuffer[n+step]);
      const p={x:((n%SIZE)+(step===1?f:0)-cut)/measure,z:(Math.floor(n/SIZE)+(step===SIZE?f:0)-cut)/measure,links:[],seen:false};
      nodes.set(key,p);return p;
    }
    function join(a,b){a.links.push(b);b.links.push(a);}
    const m=Math.ceil(cut-4.49*measure),last=SIZE-1-m;
    for(let j=m;j<last;j++)for(let i=m;i<last;i++){
      const k=j*SIZE+i,ll=k+SIZE;
      const pa=isoBuffer[k],pb=isoBuffer[k+1],pc=isoBuffer[ll+1],pd=isoBuffer[ll];
      if((pa>0)===(pb>0)&&(pa>0)===(pc>0)&&(pa>0)===(pd>0))continue;
      const list=[];
      if(pa*pb<0)list.push(edge(k,1));
      if(pb*pc<0)list.push(edge(k+1,SIZE));
      if(pc*pd<0)list.push(edge(ll,1));
      if(pa*pd<0)list.push(edge(k,SIZE));
      if(list.length===2)join(...list);
      else if(list.length===4){
        if(pa*pc>pb*pd){join(list[0],list[1]);join(list[2],list[3]);}
        else{join(list[0],list[3]);join(list[1],list[2]);}
      }
    }
    function travel(start){
      if(start.seen)return;
      let curr=start,prev=null;
      const vertices=[];
      while(curr&&!curr.seen){
        vertices.push(curr);curr.seen=true;
        const next=curr.links.find(n=>n!==prev);
        prev=curr;curr=next;
      }
      const loop=curr===start;
      if(vertices.length<4)return;
      let orient=0;
      for(let i=1;i<vertices.length;i++){
        const p=vertices[i-1],q=vertices[i],dx=q.x-p.x,dz=q.z-p.z;
        orient+=fieldAt(p.x-dz,p.z+dx)-fieldAt(p.x+dz,p.z-dx);
      }
      if(orient<0)vertices.reverse();
      let data=vertices;
      for(let pass=0;pass<3;pass++){
        data=data.map((e,i,all)=>{
          if(!loop&&(i===0||i===all.length-1))return e;
          const a=all[(i+all.length-1)%all.length],b=all[(i+1)%all.length];
          return {x:.24*(a.x+b.x)+e.x*.52,z:.24*(a.z+b.z)+e.z*.52};
        });
      }
      if(loop)data.push(data[0]);
      let len=0;
      const lengths=[0];
      for(let i=1;i<data.length;i++){
        len+=forwardLength(data[i-1],data[i]);lengths.push(len);
      }
      if(len<.48)return;
      const count=Math.max(9,Math.ceil(len*17)),pts=[];
      let k=1;
      for(let i=0;i<=count;i++){
        const s=i*len/count;
        while(k<lengths.length-1&&lengths[k]<s)k++;
        const u=clamp((s-lengths[k-1])/Math.max(1e-6,lengths[k]-lengths[k-1]));
        const x=mix(data[k-1].x,data[k].x,u),z=mix(data[k-1].z,data[k].z,u);
        const clear=canSee(x,z);
        const fade=loop?1:curves(0,.34,Math.min(s,len-s));
        pts.push({x,z,s,clear,fade});
      }
      const index=i=>loop?(i+count)%count:clamp(i,0,count);
      for(let i=0;i<=count;i++){
        const p=pts[i],a=pts[index(i-2)],b=pts[index(i+2)];
        const size=Math.max(.0001,forwardLength(a,b));
        p.nx=(a.z-b.z)/size;p.nz=(b.x-a.x)/size;
        const twist=Math.hypot((a.x+b.x)*.5-p.x,(a.z+b.z)*.5-p.z);
        const margin=reach(p.x,p.z);
        const widthLimit=.28+.72*curves(.065,.55,margin);
        p.span=Math.min(widthLimit,(.53+p.clear*.47)/(1+twist*17));
        p.fade*=curves(-.02,.098,margin);
      }
      lines.push({len,count,pts,loop});
    }
    for(const node of nodes.values())if(node.links.length===1)travel(node);
    for(const node of nodes.values())travel(node);
    return lines.sort((a,b)=>b.len-a.len);
  }
  function onLine(line,d){
    const f=clamp(d/line.len,0,.99999999)*line.count;
    const k=Math.floor(f),q=f-k,a=line.pts[k],b=line.pts[k+1];
    return {x:mix(a.x,b.x,q),z:mix(a.z,b.z,q),nx:mix(a.nx,b.nx,q),nz:mix(a.nz,b.nz,q),s:d,
      clear:mix(a.clear,b.clear,q),fade:mix(a.fade,b.fade,q),span:mix(a.span,b.span,q)};
  }
  function buildRibbons(){
    let head=0,index=0;
    for(const line of rivers){
      const closed=line.loop?1:0;
      for(let i=0;i<=line.count;i++){
        if(head+4>maxKnots*4)break;
        const p=line.pts[i];
        for(let j=0;j<4;j++){
          const side=j<2?-1:1,edge=j%2===0?-1:1;
          ribbonPos.setXYZ(head,p.x,p.clear,p.z);
          ribbonUp.setXYZW(head,p.nx,p.nz,side,edge);
          ribbonPath.setXYZW(head,p.s,line.len,p.span*p.fade,closed);
          if(i>0&&j%2===1){
            const a=head-5,b=head-4,c=head-1,d=head;
            ribbonIndices[index++]=a;ribbonIndices[index++]=b;ribbonIndices[index++]=c;
            ribbonIndices[index++]=c;ribbonIndices[index++]=b;ribbonIndices[index++]=d;
          }
          head++;
        }
      }
    }
    for(const attr of [ribbonPos,ribbonUp,ribbonPath,ribbonGeometry.index]){
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,attr===ribbonGeometry.index?index:head*attr.itemSize);
      attr.needsUpdate=true;
    }
    ribbonGeometry.setDrawRange(0,index);
    ribbon.visible=index>0;
  }
  const maxKnots=5400;
  const ribbonGeometry=new T.BufferGeometry();
  const ribbonPos=new T.BufferAttribute(new Float32Array(maxKnots*12),3).setUsage(T.DynamicDrawUsage);
  const ribbonUp=new T.BufferAttribute(new Float32Array(maxKnots*16),4).setUsage(T.DynamicDrawUsage);
  const ribbonPath=new T.BufferAttribute(new Float32Array(maxKnots*16),4).setUsage(T.DynamicDrawUsage);
  const ribbonIndices=new Uint16Array(maxKnots*12);
  ribbonGeometry.setAttribute("position",ribbonPos);
  ribbonGeometry.setAttribute("across",ribbonUp);
  ribbonGeometry.setAttribute("route",ribbonPath);
  ribbonGeometry.setIndex(new T.BufferAttribute(ribbonIndices,1).setUsage(T.DynamicDrawUsage));
  const ribbonShader=painted({},climateShader+`
    attribute vec4 across,route;
    varying vec2 currentPoint;
    varying vec4 glyph;
    varying vec3 breath;
    void main(){
      float clear=position.y;
      float s=route.x;
      float len=route.y;
      float signFlow=across.z;
      float edge=across.w;
      float cycles=mix(1.60,floor(len/3.92+.5)*6.2831853/len,route.w);
      float a=cycles*s-auraClock*1.09+.31*sin(cycles*s*2.+auraClock*.87);
      float w=sin(a*.5+1.7*auraClock);
      float turn=cos(a);
      float twist=.046*sin(auraClock*1.65+cycles*s*2.);
      float phase=s-signFlow*auraClock*1.02;
      float count=max(1.,floor(len/3.8+.5));
      float period=mix(3.8,len/count,route.w);
      float foot=phase/period+signFlow*.23;
      float tip=exp(-pow(12.0*abs(fract(foot+.5)-.5),2.));
      float wave=sin(phase*4.2+signFlow*1.92);
      float size=route.z*auraWidth*(1.01+insight*.29);
      float center=signFlow*(.047+.115*turn+.019*wave)+twist;
      float stripe=(.295+.052*wave+.039*tip+.043*w)*size;
      float offset=center*size+edge*stripe;
      float raise=.089+.065*signFlow*sin(a)+.027*w+.057*tip;
      vec3 p=vec3(position.x,.032+max(.0,raise)*route.z*(.51+.86*clear),position.z);
      p.y+=max(0.,edge*signFlow)*(.037+.083*clear)*(.58+.4*wave)*route.z;
      p.y+=insight*(.07+.099*clear)*(.68+.31*wave)*route.z;
      p.xz+=across.xy*offset;
      glyph=vec4(edge,phase,foot,signFlow);
      currentPoint=p.xz;
      breath=vec3(clear,route.z,length(p.xz-pulseAt));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,climateShader+`
      varying vec4 glyph;
      varying vec2 currentPoint;
      varying vec3 breath;
      void main(){
        float flowSign=glyph.w;
        float white=step(.0,flowSign);
        float u=glyph.x;
        float phase=glyph.y;
        float head=fract(glyph.z+.5)-.5;
        float tip=exp(-abs(head)*29.);
        float wake=exp(-abs(head+.081*flowSign)*9.);
        vec2 drift=vec2(phase*.201,u*.32+white*.27+auraClock*.056);
        vec3 n=texture2D(field,drift).rgb;
        float noise2=cloud(drift*vec2(1.92,2.65)+.118*n.gb);
        float filament=cloud(vec2(drift.x*1.37,drift.y*6.56)+n.gb*.16+noise2*.038);
        float q=u+.081*sin(phase*5.6+flowSign*2.)+.18*(n.g-.5)+.079*(noise2-.5);
        float d=abs(q);
        float core=1.-smoothstep(.066,.269+.13*wake,d);
        float vein=lens(d-.222-.08*wake,.069);
        float ripples=lens(d-.398-.123*(n.g-.5),.067)*smoothstep(.22,.68,n.r);
        float wisps=(1.-smoothstep(.13,.94,d))*smoothstep(.28,.74,filament)*(.45+.85*noise2);
        vec3 silk=mix(vec3(.021,.047,.092),vec3(1.,1.,.93),white);
        vec3 shade=mix(vec3(.020,.237,.244),vec3(.085,.775,.90),white);
        vec3 fire=mix(vec3(1.,.64,.172),vec3(.43,.99,.99),white);
        vec3 beam=mix(vec3(1.,.924,.659),vec3(.924,1.,1.),white);
        vec3 pigment=mix(shade,fire,.29+.45*filament);
        pigment=mix(pigment,silk,core);
        pigment=mix(pigment,fire,clamp(.93*vein+.48*ripples,0.,1.));
        float line=lens(q-.033*sin(phase*4.),.053);
        float shine=white*.43+.175*filament+tip*.59;
        pigment+=beam*(vein*.235+ripples*.31+shine*line*.47);
        pigment=mix(pigment,beam,tip*core*.88);
        float burst=lens(breath.z-surge*8.,1.15)*sin(3.14159*surge);
        pigment+=burst*fire*.5;
        float opacity=max(core,.84*vein)+.49*ripples+wisps*.53*auraFog;
        opacity+=tip*(1.-smoothstep(.04,.78,d))*.33;
        opacity*=.84+.11*breath.x+.08*insight;
        opacity*=smoothstep(0.,.23,breath.y)*(1.-smoothstep(.72,.98,abs(u)));
        gl_FragColor=vec4(pigment*(.97+.065*giltPower),clamp(opacity*giltPower,0.,.97)*corridor(currentPoint));
      }`,{side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false});
  const ribbon=mesh(ribbonGeometry,ribbonShader);
  ribbon.frustumCulled=false;ribbon.renderOrder=3.2;
  const specksGeometry=new T.BufferGeometry();
  const glints=new T.BufferAttribute(new Float32Array(480*3),3).setUsage(T.DynamicDrawUsage);
  const gleams=new T.BufferAttribute(new Float32Array(480*3),3).setUsage(T.DynamicDrawUsage);
  specksGeometry.setAttribute("position",glints);specksGeometry.setAttribute("flash",gleams);
  const diam={value:1};
  const pearls=new T.Points(specksGeometry,painted({diam},climateShader+`
    uniform float diam;
    attribute vec3 flash;
    varying vec3 v;
    void main(){
      v=vec3(flash.xy,flash.z*corridor(position.xz));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=diam*(4.+flash.y*10.)*(1.+.23*insight)*27./max(gl_Position.w,7.);
    }`,climateShader+`
    varying vec3 v;
    void main(){
      vec2 d=gl_PointCoord-.5;
      float r=length(d);
      float normal=1.-smoothstep(.053,.165,r);
      float glint=exp(-r*7.)*.93;
      float light=normal+.76*glint;
      vec3 color=mix(vec3(1.,.66,.15),vec3(.18,.953,1.),v.x);
      color=mix(color,vec3(1.,.98,.84),normal);
      gl_FragColor=vec4(color,clamp(giltPower*v.z*light,0.,1.));
    }`,{depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
  pearls.frustumCulled=false;pearls.renderOrder=5;room.add(pearls);
  function middle(p,dir,t){
    const a=1.6*p.s-t*1.09+.31*Math.sin(3.2*p.s+t*.87);
    const wave=Math.sin((p.s-dir*t*1.02)*4.2+dir*1.92);
    const shift=(dir*(.047+.115*Math.cos(a)+.019*wave)+.046*Math.sin(t*1.65+3.2*p.s))*p.span*p.fade*auraWidth.value*(1.01+insight.value*.29);
    return [p.x+p.nx*shift,.092+(.077+.069*dir*Math.sin(a)+.129*insight.value)*p.clear,p.z+p.nz*shift];
  }
  function emitGlints(t){
    let used=0;
    for(const line of rivers){
      const count=Math.min(236,Math.floor(line.len*8.6));
      for(let i=0;i<count&&used<480;i++){
        const a=fraction(i*.75487766+.41),b=fraction(i*.56984029+.012),k=fraction(i*.3938493+.632);
        const dir=i%2===0?1:-1;
        const u=fraction(b+t*dir*(.69+.645*k)/line.len);
        const p=onLine(line,u*line.len);
        if(!p.fade)continue;
        const life=fraction(t*(.38+.26*k)+a);
        const radiance=Math.sin(life*Math.PI);
        const [x,y,z]=middle(p,dir,t);
        const dx=(Math.cos(6.283*b+life*2.6)*.27+dir*.08)*life;
        if(reach(x+dx*p.nx,z+dx*p.nz)<.094)continue;
        glints.setXYZ(used,x+dx*p.nx,y+life*life*(.22+.65*k+insight.value*.43),z+dx*p.nz);
        gleams.setXYZ(used,dir>0?1:0,a*a,radiance*p.fade*(.55+.48*p.clear));used++;
      }
    }
    glints.needsUpdate=true;gleams.needsUpdate=true;specksGeometry.setDrawRange(0,used);
    diam.value=clamp(boardWidth/840,.58,1.2)*sceneRatio()*magnify;
  }
  const veils=mesh(ribbonGeometry,painted({},climateShader+`
    attribute vec4 across,route;
    varying vec2 currentPoint;
    varying vec4 veil;
    varying float waviness;
    void main(){
      float f=(across.w+1.)*.5;
      float n=across.z;
      float s=route.x;
      float ride=s-n*1.05*auraClock;
      float a=s*1.89-auraClock*n+.58*sin(s*2.44+auraClock*.82);
      float eddy=sin(a+f*1.05+.6*acos(.4*n));
      float h=.51+.26*sin(ride*2.08)+.13*cos(ride*3.14+1.54);
      float drift=.23*sin(ride*2.35+f*3.+n)+.094*sin(auraClock*1.6-2.11*ride);
      float clear=position.y;
      float shove=n*(.084+.22*f+.37*f*h)+.11*eddy+f*drift;
      vec3 p=position;
      p.xz+=across.xy*shove*route.z*auraWidth;
      p.y=.051+route.z*(f*(.26+1.03*h)*(.85+.36*clear+.44*insight)+.048*eddy);
      p.y+=.087*(.5+.5*eddy)*route.z;
      veil=vec4(ride,f,n,route.z);
      currentPoint=p.xz;
      waviness=clear;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,climateShader+`
      varying vec4 veil;
      varying vec2 currentPoint;
      varying float waviness;
      void main(){
        float v=veil.y;
        vec2 coord=vec2(veil.x*.186,v*.41-.072*auraClock+veil.z*.48);
        vec3 a=texture2D(field,coord).rgb;
        vec3 b=texture2D(field,coord*1.64+.21*a.gb).rgb;
        float fine=cloud(coord*vec2(1.4,4.72)+b.rg*.32);
        float phase=v+.23*(a.b-.47)+.18*(b.g-.54)+.17*sin(veil.x*1.96+2.4*v)+.06*(fine-.5);
        float near=lens(phase-.28,.077);
        float strand=lens(phase-.46,.025)*smoothstep(.17,.64,fine);
        float textureWeight=smoothstep(.31,.77,.37*a.r+.33*b.r+.30*fine);
        float w=step(0.,veil.z);
        vec3 dark=mix(vec3(.012,.044,.075),vec3(.38,.91,.91),w);
        vec3 rim=mix(vec3(1.,.654,.193),vec3(.976,1.,.977),w);
        vec3 col=mix(dark,rim,clamp(near*.94+strand+.11*fine,0.,1.));
        float air=(.43+.28*insight)*textureWeight;
        air+=(near*.34+strand*.52)*(.29+b.r);
        air*=smoothstep(.0,.1,v)*(1.-smoothstep(.34,1.,v))*(.59+.41*waviness);
        gl_FragColor=vec4(col,clamp(air*giltPower*auraFog*veil.w*1.38,0.,.78)*corridor(currentPoint));
      }`,{side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}));
  veils.frustumCulled=false;veils.renderOrder=4.35;
  const vortexVertex=`
    uniform float auraClock,hand,tide,insight;
    varying vec2 currentPoint;
    varying vec2 vortexUV;
    void main(){
      vec2 p=position.xy;
      float radius=length(p);
      float v=sin(atan(p.y,p.x+.00001)*2.+hand*1.9*auraClock+radius*7.);
      vortexUV=p;
      vec3 q=vec3(p.x,.041+.225*p.y+.058*v*radius+.083*(1.-radius),-p.y);
      currentPoint=(modelMatrix*vec4(q,1.)).xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`;
  const vortexInk=climateShader+`
    uniform float hand,tide;
    varying vec2 currentPoint;
    varying vec2 vortexUV;
    mat2 turn(float a){
      float c=cos(a),s=sin(a);
      return mat2(c,s,-s,c);
    }
    void main(){
      vec2 p=vortexUV;
      float r=length(p);
      float spin=auraClock*1.06*hand;
      float swirl=spin+.144*sin(1.173*spin);
      vec2 q=turn(swirl)*p;
      q.y*=hand;
      vec2 m=turn(r*r*2.13)*q;
      float fog=cloud(m*.55+vec2(.0,.086*auraClock));
      float fiber=cloud(m*1.39+fog*.029);
      float trail=sin(atan(q.y,q.x+.00001)*2.+r*11.3+.57*fog);
      float R=.312;
      float shaft=.024*sin(7.*q.x+1.75*spin)+.019*(fiber-.5);
      float flank=length(vec2(abs(q.x)-R,q.y));
      float halfTone=q.x>0.?max(q.y+shaft,R-flank):min(q.y+shaft,flank-R);
      float w=smoothstep(-.044,.044,halfTone);
      vec3 ink=vec3(.012,.039,.077)+vec3(.026,.139,.159)*fog;
      vec3 frost=mix(vec3(.69,.97,.954),vec3(1.,.996,.897),fog);
      float depth=clamp(.4+.79*fog,0.,1.);
      vec3 color=mix(ink,frost,w);
      vec3 line=mix(vec3(1.,.698,.275),vec3(.35,.97,.934),w);
      float feather=.112*(fiber-.51)+.042*sin(12.*r+spin)+.079*trail;
      float rad=r+feather*smoothstep(.36,.78,r);
      float body=1.-smoothstep(.513,.78,rad);
      float crest=lens(halfTone,.057);
      float rim=lens(rad-.59,.083)*(.56+.3*fog);
      float curl=lens(rad-.74-.039*trail,.027)*(.57+.46*trail);
      float filament=lens(rad-.82,.018)*smoothstep(.17,.75,fiber);
      color=mix(color,line,clamp(crest*.62+rim+curl+filament,0.,1.));
      color+=vec3(1.,.89,.58)*.23*crest;
      float dot=lens(flank-.083,.046);
      vec3 dotColor=mix(vec3(.995,.976,.783),vec3(.009,.042,.063),w);
      color=mix(color,dotColor,1.-smoothstep(.069,.104,flank));
      color+=vec3(.98,.715,.27)*dot*.23;
      float glow=(1.-smoothstep(.56,.97,r))*(.43+.48*fog);
      color=mix(color,line,smoothstep(.59,.86,r));
      float opacity=.935*body+curl*.77+.56*filament+.26*glow;
      gl_FragColor=vec4(color,clamp(opacity*tide*giltPower,0.,.984)*(1.-smoothstep(.85,.998,r))*corridor(currentPoint));
    }`;
  const pools=[1,-1].map(hand=>{
    const fade={value:1};
    const material=painted({hand:{value:hand},tide:fade},vortexVertex,vortexInk,
      {side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
    const portal=mesh(new T.PlaneGeometry(2,2,20,20),material);
    portal.renderOrder=4.61;portal.frustumCulled=false;
    return {hand,portal,fade,target:null,center:null,jump:0};
  });
  // These transparent passes all multiply their alpha by giltPower.
  const currentLayer=new T.Group();
  currentLayer.add(ribbon,veils,pearls,...pools.map(p=>p.portal));
  currentLayer.visible=false;room.add(currentLayer);
  let eddySelection="";
  function selectEddies(){
    const blocked=gardenAir().map(p=>[xOf(p),zOf(p)]);
    eddySelection=blocked.join("|");
    const taken=[];
    for(const pool of pools){
      let best=null,value=-1e9;
      for(const line of rivers){
        if(line.len<1.32)continue;
        for(let i=0;i<line.count;i+=2){
          const pt=line.pts[i];
          if(pt.clear<.9||pt.span<.53||pt.fade<.9)continue;
          const {x,z}=pt;
          const outer=4.29-Math.max(Math.abs(x),Math.abs(z));
          if(outer<.49||taken.some(a=>forwardLength(a,pt)<3.4))continue;
          let space=Math.min(1.06,outer+.24,reach(x,z)-.044);
          for(const p of Object.keys(activeBoard))space=Math.min(space,Math.hypot(xOf(p)-x,zOf(p)-z)-.435);
          if(space<.43)continue;
          const gridClear=Math.hypot(x-Math.round(x),z-Math.round(z));
          const continuity=pool.target?Math.exp(-forwardLength(pool.target,pt)*2.81):0;
          const score=space*3.45+pt.span*.41+1.16*gridClear-.14*Math.abs(x)-.35*Math.abs(z-2.82*pool.hand)+.35*continuity;
          if(score>value){best={x,z,r:clamp(space*1.16,.52,1.02)};value=score;}
        }
      }
      if(best)taken.push(best);
      if(best&&pool.center&&forwardLength(pool.center,best)>1.45)pool.jump=1;
      pool.target=best;
      if(!pool.center||!allowMotion)pool.center=best&&{...best};
    }
  }
  function driftEddies(dt){
    const key=gardenAir().map(p=>[xOf(p),zOf(p)]).join("|");
    if(key!==eddySelection)selectEddies();
    for(const pool of pools){
      const {portal,target,hand}=pool;
      if(!target){portal.visible=false;pool.center=null;continue;}
      const k=allowMotion?1-Math.exp(-dt*16):1;
      if(pool.jump>.8){pool.center={...target};pool.jump=.796;}
      pool.jump=allowMotion?Math.max(0,pool.jump-dt*2.92):0;
      const pos=pool.center;
      for(const a of ["x","z","r"])pos[a]=mix(pos[a],target[a],k);
      const focus=hand===1?1:insight.value;
      const clock=auraClock.value;
      const size=(.922+.148*insight.value+.052*Math.sin(clock*2.35+hand))*pos.r*(hand===1?1:.824);
      portal.position.set(pos.x,.18+.066*insight.value+.024*Math.sin(clock+hand),pos.z);
      const roomToTurn=Math.max(0,reach(pos.x,pos.z)-.058);
      portal.scale.setScalar(Math.min(size,roomToTurn*1.31)*(1-.29*pool.jump));
      const hover=hoverPlace&&Math.hypot(xOf(hoverPlace)-pos.x,zOf(hoverPlace)-pos.z)<.9;
      pool.fade.value=focus*(1.-pool.jump)*(hover?.17:1)*curves(.21,.394,roomToTurn);
      portal.visible=pool.fade.value>.035;
    }
  }
  function paintEddies(c,unit){
    for(const {hand,portal,fade} of pools){
      if(!portal.visible)continue;
      const {x,y,z}=portal.position;
      const loc=project(x,y+.12,z);
      const r=unit*portal.scale.x*.605;
      c.save();c.translate(...loc);c.scale(r,r*(.46+.54*Math.sin(pitch)));
      c.globalAlpha=clamp(fade.value*giltPower.value);
      haze(c,0,0,1.68,1.68,"#79eedeee");
      c.rotate(hand*auraClock.value*1.059);
      for(let j=0;j<2;j++){
        c.rotate(Math.PI);
        const edge=j?"#a1ffff":"#ffcb67",col=j?"#fdfbf0":"#092131";
        c.beginPath();c.arc(0,0,1,0,Math.PI);c.arc(-.5,0,.5,Math.PI,Math.PI*2);c.arc(.5,0,.5,Math.PI,Math.PI*2,true);
        c.fillStyle=col;c.fill();
        c.strokeStyle=edge;c.lineWidth=.057;c.stroke();
      }
      circle(c,-.5,0,.144,"#0b1822");circle(c,.5,0,.144,"#fdfcf3");
      c.restore();
    }
  }
  function setSight(value,instant=false){
    attentive=value;sightWave.value=0;
    observe.setAttribute("aria-pressed",String(value));
    root.classList.toggle("aware",value);
    focusTween=instant||!allowMotion?null:{at:performance.now(),start:insight.value,end:value?1:0};
    if(!focusTween)insight.value=value?1:0;
  }
  function changeSight(on){
    gestures.stop();
    setSight(on);
    selected=null;
    updateSelection();
    if(audio&&sound){ping(attentive?493.88:329.63,0,1.32,.035);ping(attentive?740:220,.109,1.93,.025);}
    remember();requestDraw();
  }
  observe.addEventListener("click",()=>{
    if(mode==="demo")tour.auto=false;
    changeSight(!attentive);
  });
  function evolveCurrents(now){
    if(focusTween){
      const d=allowMotion?clamp((now-focusTween.at)/690):1;
      insight.value=mix(focusTween.start,focusTween.end,squash(d));
      sightWave.value=focusTween.end&&d<1?d:0;
      if(d===1)focusTween=null;
    }
    const dt=previousTick<0?0:clamp((now-previousTick)*.001,0,.105);
    previousTick=now;
    if(allowMotion)auraClock.value+=dt*art.speed/100;
    if(["play","study","review","demo","count"].includes(mode))giltPower.value=attentive?art.opacity*.01*insight.value:0;
    auraWidth.value=art.width*.01;auraFog.value=art.fog*.01;
    const ratio=changeRate.value;
    refreshBeds();
    currentLayer.visible=giltPower.value>0;
    if(!currentLayer.visible)return;
    const stamp=revision+"-"+Math.round(ratio*150)+"-"+bedsKey;
    if(routeStamp!==stamp){
      routeStamp=stamp;rivers=fieldRoutes(ratio);
      if(gl)buildRibbons();
      selectEddies();
    }
    if(gl)emitGlints(auraClock.value);
    driftEddies(dt);
  }
  function drawCurrentsOnCanvas(c){
    const t=auraClock.value;
    const center=project(0,0,0),east=project(1,0,0);
    const sc=Math.hypot(east[0]-center[0],east[1]-center[1]);
    c.save();c.lineJoin="round";c.lineCap="round";
    if(insight.value>0){
      const verts=[[-5,-5],[5,-5],[5,5],[-5,5]];
      c.beginPath();verts.forEach(([x,z],i)=>{const xy=project(x,0,z);if(i)c.lineTo(...xy);else c.moveTo(...xy);});
      c.closePath();c.fillStyle="rgba(2,15,29,"+(insight.value*.44)+")";c.fill();
    }
    for(const line of rivers)for(const dir of [-1,1]){
      const glow=dir===1?"#5cf9ff":"#ffb83c",core=dir===1?"#fffbee":"#0a1930";
      const w=sc*auraWidth.value*(1+insight.value*.33);
      c.beginPath();
      for(let i=0;i<=line.count;i++){
        const pt=project(...middle(line.pts[i],dir,t));
        if(!i)c.moveTo(...pt);else c.lineTo(...pt);
      }
      for(const [size,opacity,color] of [[.29,.21,glow],[.168,.85,glow],[.11,.985,core]]){
        c.globalAlpha=clamp(opacity*giltPower.value);c.strokeStyle=color;c.lineWidth=Math.max(.4,w*size);c.stroke();
      }
      for(let i=0;i<line.len*1.74;i++){
        const u=fraction(.7711*i+.47*dir+t*dir/line.len);
        const p=onLine(line,u*line.len);
        const loc=middle(p,dir,t),a=Math.sin(2*t+i*2.78)*.5+.5;
        const [x,y]=project(loc[0]+p.nx*.17*a,loc[1]+a*.31,loc[2]+p.nz*.17*a);
        c.globalAlpha=clamp((.44+.56*a)*giltPower.value)*p.fade;
        haze(c,x,y,w*.16,w*.16,glow+"ad");circle(c,x,y,w*.036,dir===1?"#efffff":"#ffe6aa");
      }
    }
    c.restore();
    paintEddies(c,sc);
  }
  const V=[], S=[], A=[], I=[], K=[], groves=[];
  const nocturne = new Map([[P.stone,0x314965],[P.cliff,0x335266],[P.grass,0x438366],[P.dark,0x102c43],
    [P.pine,0x133735],[P.leaf,0x308675],[P.petals,0xf7b64a],[P.bark,0x503a32],[P.red,0xa53521],
    [P.roof,0x254955],[P.walls,0xfaa539],[P.lamp,0xffcc3d],[P.gilt,0xffbb45]]);
  const tintCache=new Map();
  function components(c){
    if(!tintCache.has(c)) tintCache.set(c,[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]);
    return tintCache.get(c);
  }
  let rise=0,bend=0,drift=0;
  function tri(a,b,c,pal,light=1,center=null,snow=0){
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
    let nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x;
    let length=Math.hypot(nx,ny,nz)||1;
    if(center && (a[0]-center[0])*nx+(a[1]-center[1])*ny+(a[2]-center[2])*nz<0) length=-length;
    nx/=length;ny/=length;nz/=length;
    const key=clamp(-.67*nx+.71*ny-.22*nz);
    const shade=(.745+.325*key+.094*ny-.064*nx)*light;
    const cover=snow*squash(clamp((ny-.06)*1.64));
    const sun=components(pal[0]),autumn=components(pal[1]),snowfall=components(pal[2]);
    const summerShade=shade*(1+.038*key);
    const winterShade=.74*shade+.075+.093*Math.max(0,nz);
    for(const pt of [a,b,c]){
      V.push(...pt);
      S.push(sun[0]*summerShade,sun[1]*shade,sun[2]*shade);
      const dark=components(nocturne.get(pal)||0xd2b14c);
      const rim=glowSide(pal)?1.5:1;
      A.push(dark[0]*shade*rim,dark[1]*shade*rim,dark[2]*shade*rim);
      const glow=pal===P.walls||pal===P.lamp||pal===P.gilt;
      I.push(mix(snowfall[0],.72,cover)*winterShade*(glow?1.4:.75),mix(snowfall[1],.875,cover)*winterShade*(glow?1.09:.9),mix(snowfall[2],1.,cover)*winterShade*(glow?.67:1.02));
      K.push(rise,bend,drift);
    }
  }
  function glowSide(pal){return pal===P.walls||pal===P.gilt||pal===P.lamp;}
  function surface(a,b,c,d,pal,light,center,snow=0){
    tri(a,b,d,pal,light,center,snow);tri(b,c,d,pal,light,center,snow);
  }
  function cube(x,y,z,w,h,d,pal,shine=1){
    const center=[x,y,z];
    const pts=Array.from({length:8},(_,i)=>[x+((i&1)-.5)*w,y+(((i>>1)&1)-.5)*h,z+(((i>>2)&1)-.5)*d]);
    for(const [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[1,5,7,3],[0,2,6,4],[2,3,7,6],[0,4,5,1]])
      surface(pts[a],pts[b],pts[c],pts[d],pal,shine,center,.65);
  }
  function twig(a,b,ra,rb,pal,sides=6,shade=1){
    const axis=v3(...b).sub(v3(...a)).normalize();
    const D=axis.clone().cross(Math.abs(axis.y)<.77?v3(0,1,0):v3(1,0,0)).normalize();
    const E=D.clone().cross(axis).normalize();
    const s=[],r=[];
    for(let i=0;i<sides;i++){
      const q=D.clone().multiplyScalar(Math.cos(i*tau/sides)).addScaledVector(E,Math.sin(i*tau/sides));
      s.push(v3(...a).addScaledVector(q,ra).toArray());
      r.push(v3(...b).addScaledVector(q,rb).toArray());
    }
    for(let i=0;i<sides;i++){
      const next=(i+1)%sides;
      surface(s[i],r[i],r[next],s[next],pal,shade,a,.21);
      if(rb>.002)tri(b,r[i],r[next],pal,shade,a,.65);
    }
  }
  const ico=new T.IcosahedronGeometry(1).attributes.position;
  function stone(x,y,z,sx,sy,sz,pal,light=1,angle=0,snow=.8){
    const u=Math.cos(angle),v=Math.sin(angle),center=[x,y,z];
    const pp=i=>{
      const a=ico.getX(i)*sx,b=ico.getY(i)*sy,c=ico.getZ(i)*sz;
      return [x+a*u-c*v,y+b,z+a*v+c*u];
    };
    for(let i=0;i<ico.count;i+=3) tri(pp(i),pp(i+1),pp(i+2),pal,light+shoot()*.11,center,snow);
  }
  function cliff(x,z,rx,rz,top,bottom,rough=1,moss=true){
    const sides=7+Math.floor(rand()*3);
    const axis=rand()*tau;
    const factors=Array.from({length:sides},()=>1+shoot()*.32);
    const center=[x,(top+bottom)*.5,z];
    let last=null;
    const length=top-bottom;
    for(const [level,radius] of [[0,.14],[.23,.63],[.56,.91],[.90,1],[.974,.9],[1,.69]]){
      const h=bottom+length*level;
      const q=(1-level)*.45;
      const strip=factors.map((f,i)=>{
        const theta=axis+i*tau/sides;
        const j=f*radius*(1+shoot()*.15*rough);
        return [x+rx*(Math.cos(theta)*j+q*Math.cos(axis)),h+shoot()*.11*rough,z+rz*(Math.sin(theta)*j+q*Math.sin(axis))];
      });
      if(last)for(let i=0;i<sides;i++){
        const j=(i+1)%sides;
        const hue=level===1 && moss?P.grass:level===.974&&moss?P.pine:i%3?P.cliff:P.stone;
        surface(last[i],last[j],strip[j],strip[i],hue,(.56+level*.44)*(1+shoot()*.25),center,.96);
      }
      last=strip;
    }
    for(let i=0;i<sides;i++)tri(last[i],last[(i+1)%sides],[x,top+.027,z],moss?P.grass:P.stone,1+shoot()*.15,center,1);
  }
  function pine(x,y,z,h,lean=.15) {
    const a=[x,y,z],b=[x+h*lean*.4,y+.49*h,z-h*.05],c=[x+h*lean,y+.94*h,z];
    twig(a,b,h*.049,h*.038,P.bark,6);
    twig(b,c,h*.039,h*.018,P.bark,5);
    const n=h>1?8:5;
    for(let i=0;i<n;i++){
      const t=i/n,theta=2.42*i+x+z;
      const d=h*(.336-.18*t),off=h*lean*(.43+t*.5),yy=y+h*(.43+.52*t);
      const base=[x+off,yy,z-.04*h];
      const tip=[base[0]+Math.cos(theta)*d,base[1]+h*(.06+rand()*.08),base[2]+Math.sin(theta)*d];
      twig(base,tip,h*.018,h*.009,P.bark,4);
      const size=h*(.31-.14*t);
      bend=h*.017;
      stone(tip[0],tip[1],tip[2],size,.32*size,.76*size,P.pine,.94+shoot()*.15,theta,1);
      stone(tip[0],tip[1]+h*.054,tip[2],size*.85,.32*size,.73*size,P.leaf,.89+shoot()*.2,theta,1);
      bend=0;
    }
    stone(c[0],c[1]+h*.04,c[2],.25*h,.106*h,.2*h,P.leaf,1.06,lean,1);
  }
  function flowering(x,y,z,h,lean,variant=0){
    const a=[x,y,z], b=[x+lean*h*.29,y+h*.38,z+.044*h],c=[x+lean*h*.85,y+h*.61,z];
    twig(a,b,h*.071,h*.051,P.bark);
    twig(b,c,h*.051,h*.045,P.bark);
    const bloom=variant?[0xffcdd0,0xff9622,0xd6e8f8]:P.petals;
    const deep=variant?[0xf48a8e,0xd1470f,0x879abc]:[0xed6580,0xba2e14,0x6d83a4];
    for(let j=0;j<8;j++){
      const root=j<3?b:c,theta=j*2.4+z;
      const scale=.64+.36*rand();
      const size=h*(.24+rand()*.08);
      const reach=j===7?.02:h*(.29+rand()*.17);
      const end=[root[0]+Math.cos(theta)*reach+h*.17*lean,root[1]+(.11+.26*rand())*h*scale,root[2]+Math.sin(theta)*reach];
      const mid=[mix(root[0],end[0],.66),mix(root[1],end[1],.26),mix(root[2],end[2],.66)];
      twig(root,mid,.034*h,.023*h,P.bark,5);
      twig(mid,end,.027*h,.015*h,P.bark,5);
      bend=h*.023;
      stone(...end,size*1.16,size*.6,size*.9,deep,.95,theta,.9);
      for(let i=0;i<10;i++){
        const phi=i*2.4+j,offset=size*(.25+rand()*.8);
        const r=size*(.24+rand()*.31);
        const X=end[0]+Math.cos(phi)*offset,Z=end[2]+Math.sin(phi)*offset;
        const H=end[1]+size*(.78-offset*.56/size+shoot()*.74);
        stone(X,H,Z,r*1.22,r*.88,r,rand()>.17?bloom:deep,1.06+shoot()*.27,phi,1);
        if(i%2===0) stone(X+.2*r,H+.59*r,Z+.24*r,r*.47,r*.54,r*.77,[0xffe7d2,0xffb82f,0xf9ffff],1.05,phi,1);
      }
      bend=0;
    }
  }
  function lantern(x,y,z,s=1){
    twig([x,y,z],[x,y+.45*s,z],.081*s,.052*s,P.dark,5);
    cube(x,y+.48*s,z,.30*s,.072*s,.3*s,P.roof);
    cube(x,y+.60*s,z,.193*s,.217*s,.193*s,P.lamp,1.26);
    twig([x,y+.71*s,z],[x,y+.827*s,z],.24*s,.041*s,P.roof,5,1.28);
    stone(x,y+.84*s,z,.058*s,.079*s,.058*s,P.gilt);
  }
  function pagoda(x,y,z,scale){
    const pt=(a,h,c)=>[x+a*scale,y+h*scale,z+c*scale];
    const tube=(a,b,r,s,pal,n=6,l=1)=>twig(pt(...a),pt(...b),r*scale,s*scale,pal,n,l);
    const slab=(Y,W,H,palette,s=1)=>cube(...pt(0,Y,0),W*scale,H*scale,W*scale,palette,s);
    slab(.05,1.57,.10,P.stone);slab(.14,1.42,.11,P.walls);
    slab(.20,1.37,.066,P.roof);slab(.245,1.35,.044,P.gilt);
    function roof(base,width,h){
      const corners=[[1,1],[-1,1],[-1,-1],[1,-1],[1,1]];
      const ridge=(k,u,r)=>{
        const a=mix(corners[k][0],corners[k+1][0],u),b=mix(corners[k][1],corners[k+1][1],u);
        const lift=.237*Math.pow(Math.abs(2*u-1),3.4)*r*r;
        return [a*width*r,base+h*(1-r)*(1-r)+width*(lift+.067*Math.pow(r,8)),b*width*r];
      };
      for(let k=0;k<4;k++){
        for(let j=0;j<12;j++){
          let u=j/12, v=(j+1)/12;
          for(let i=0;i<5;i++){
            const lo=i*.2,hi=(i+1)*.2;
            const a=ridge(k,u,lo),b=ridge(k,u,hi),c=ridge(k,v,hi),d=ridge(k,v,lo);
            surface(pt(...a),pt(...b),pt(...c),pt(...d),P.roof,j%2?1.19:.94,pt(0,base-.6,0),.79);
            if(j===0) tube(a,b,.017,.017,P.gilt,4,1.32);
          }
          const a=ridge(k,u,1),b=ridge(k,v,1);
          tube(a,b,.032,.032,P.gilt,4,1.04);
          a[1]-=.053;b[1]-=.053;tube(a,b,.037,.037,P.red,4);
        }
        const tip=ridge(k,0,1);
        tube([tip[0],tip[1]-.19,tip[2]],tip,.006,.008,P.bark,4);
        stone(...pt(tip[0],tip[1]-.205,tip[2]),.041*scale,.057*scale,.041*scale,P.lamp,1.35);
      }
    }
    for(let j=0;j<4;j++){
      const base=.265+j*.73,rad=.63-j*.083;
      const h=j===0?.69:.65;
      slab(base+.035,rad*2.13,.092,P.red);
      slab(base+.085,rad*2.13,.045,P.gilt,1.03);
      slab(base+.36,rad*1.41,.54,P.walls,1.07);
      for(let dir=0;dir<4;dir++){
        const side=(u,v,hh)=>[Math.cos(dir*tau/4)*u+Math.sin(dir*tau/4)*v,hh,Math.cos(dir*tau/4)*v-Math.sin(dir*tau/4)*u];
        for(let k=-2;k<=2;k++){
          const x=rad*.41*k,z=rad*(k%2===0?.84:.725);
          tube(side(x,z,base+.07),side(x,z,base+h),k%2===0?.046:.022,k%2===0?.04:.022,P.red,5,1.14);
        }
        for(const yy of [.16,.248,.55])tube(side(-rad*.89,rad*.856,base+yy),side(rad*.89,rad*.856,base+yy),.024,.023,yy===.248?P.gilt:P.red,4);
      }
      slab(base+h-.08,rad*2.14,.11,P.red);
      slab(base+h,rad*2.18,.04,P.dark);
      roof(base+h-.045,rad*1.55,j===3?.64:.47);
    }
    tube([0,3.5,0],[0,4.24,0],.061,.003,P.gilt,8,1.27);
    for(let i=0;i<4;i++)stone(...pt(0,3.6+i*.115,0),(.118-i*.016)*scale,.055*scale,(.118-i*.016)*scale,P.gilt,1.33);
  }
  cube(0,-.63,0,9.992,1.23,9.992,P.dark);
  for(let side=0;side<4;side++){
    const a=side*tau/4;
    for(let j=0;j<=20;j++){
      const dx=j*.482-4.83;
      const pos=4.83+shoot()*.26;
      const x=dx*Math.cos(a)+pos*Math.sin(a),z=pos*Math.cos(a)-dx*Math.sin(a);
      const inWay=side===0&&(Math.abs(x-frontLeft)<1.05||Math.abs(x-frontRight)<.84);
      if(inWay) continue;
      const size=.42+rand()*.39,top=.03+rand()*.11+(side===0?0:rand()*.22);
      cliff(x,z,size,size*(.75+.4*rand()),top,-(1.86+rand()*1.93),.98,true);
      if(side===0 || Math.abs(dx)>3.87) {
        stone(x,top,z,size*.74,.09+rand()*.105,size*.54,P.grass,1.02,rand()*tau,1);
        for(let k=0;k<4;k++){
          stone(x+shoot()*.82,top+.05+rand()*.135,z+.13+shoot()*.46,.103+rand()*.19,.116+rand()*.12,.162,k===2?P.leaf:P.pine,.95+rand()*.27,rand()*tau,1);
        }
      }
    }
  }
  for(const [x,z,rx,rz,h] of [[-5.67,-.52,1.37,2.32,.56],[-5.68,2.44,1.14,1.83,.39],
      [-5.32,-3.21,1.6,1.77,.84],[-2.52,-5.4,2.4,1.11,.37],[.79,-5.5,1.78,1.2,.25],
      [4.18,-5.17,1.64,1.15,.35],[5.73,-2.06,1.6,2.07,.74],[5.56,.17,.97,1.53,.32],[5.71,2.6,1.15,1.53,.49]]){
    cliff(x,z,rx,rz,h,-2.6-rand(),1,true);
  }
  const summits=[[-5.6,-2.41,1.04,1.1,3.24],[-6.54,-1.49,.7,.78,2.38],[-5.1,-3.79,.84,1.07,2.38],
    [-4.12,-5.13,.84,1,1.82],[-3.28,-5.53,.98,1,2.47],[-2.21,-5.52,.79,1.15,1.47],
    [1.65,-5.64,.91,1,.99],[3.5,-5.41,.92,.95,1.91],[4.3,-5.31,.78,.97,1.62],
    [5.56,-4.62,.86,1.13,2.35],[6.43,-3.98,.67,1.28,1.8],[6.7,-.73,.67,.79,1.33]];
  for(const [i,[x,z,w,d,h]] of summits.entries()){
    rise=1;
    cliff(x,z,w,d,h,-2.41,1.6,true);
    for(let j=0;j<7;j++){
      const a=j*.89+i,r=.68+rand()*.37;
      const u=x+Math.cos(a)*w*r,v=z+Math.sin(a)*d*r;
      if(Math.abs(u)<4.97 && Math.abs(v)<4.97)continue;
      const k=h*(.35+.58*rand());
      cliff(u,v,w*(.21+.37*rand()),d*(.28+.26*rand()),k,-1-rand()*1.32,1.1,j%3!==1);
      if(j%3===0) pine(u,k,v,.37+rand()*.51,.28*shoot());
    }
    if(i%3!==1) pine(x,h,z,.62+rand()*.45,.39*Math.cos(i));
    rise=0;
  }
  // Only the solid island rim and summits are candidates for early depth.
  const ridgeVertices=V.length/3;
  pagoda(5.64,.76,-2.31,.945);
  for(let k=0;k<10;k++) {
    const s=k/10;
    const x=5.22+.29*s,z=-.48-.99*s;
    cube(x,.22+s*.55,z,.69,.12,.151,P.stone,1.63);
  }
  for(const args of [[-6.01,.56,.076,1.87,-.52],[-5.04,.34,3.59,.94,.27],[-6.06,.35,2.19,1.33,-.16],
                  [4.85,.49,-3.65,1.87,.04],[6.21,.76,-2.64,1.07,.51],[5.66,.26,1.29,1.07,.39],
                  [2.54,.31,-4.96,1.25,-.14],[-1.77,.23,-5.22,1.38,.19],[-4.83,.43,-1.57,1.28,-.21],
                  [5.13,.33,3.69,.85,.16],[-3.98,.14,4.85,.73,-.32],[3.89,.13,4.87,.73,.13]]) pine(...args);
  function anchored(x,y,z,n,make){
    const start=V.length/3;
    make();groves.push([start,V.length/3,x,y,z,n]);
  }
  function blackPine(x,y,z,h,lean){
    const base=[x,y,z],elbow=[x+lean*h*.29,y+h*.48,z+.04*h],top=[x+lean*h,y+h*.92,z+.021*h];
    twig(base,elbow,.058*h,.043*h,P.bark,6,1.3);
    twig(elbow,top,.047*h,.017*h,P.bark,6,1.41);
    const n=h>1?10:6;
    for(let i=0;i<n;i++){
      const t=i/n,theta=i*2.31+.45;
      const size=h*(.249-.113*t);
      const x0=x+h*lean*(.21+.85*t),y0=y+h*(.378+.55*t);
      const tip=[x0+Math.cos(theta)*size*1.33,y0+.104*h,z+Math.sin(theta)*size*1.25];
      twig([x0,y0,z],tip,h*.023,h*.013,P.bark,4,1.6);
      bend=.019*h;
      stone(...tip,size*1.3,size*.43,size*.88,P.pine,1.1,theta);
      stone(tip[0],tip[1]+size*.20,tip[2],size*1.28,size*.41,size*.91,P.leaf,1.16,theta);
      if(h>1)for(let j=0;j<3;j++){
        const angle=j*tau/3+theta;
        stone(tip[0]+Math.cos(angle)*size*.66,tip[1]+size*.31,tip[2]+Math.sin(angle)*size*.55,size*.61,size*.42,size*.52,P.leaf,1.17+shoot()*.35,angle);
      }
      bend=0;
    }
    stone(...top,h*.224,h*.092,h*.213,P.leaf,1.39);
    stone(top[0],top[1]+h*.063,top[2],h*.129,h*.067,h*.133,P.leaf,1.54);
  }
  function pairedGrove(x,y,z,h,lean,variant=0){
    anchored(x,y,z,1,()=>flowering(x,y,z,h,lean,variant));
    anchored(x,y,z,-1,()=>{
      blackPine(x,y,z,h*1.17,lean*1.23);
      pine(x-.21*h,y-.04,z+.18*h,.64*h,-.28);
      stone(x+.135*h,y+.11*h,z,.19*h,.23*h,.164*h,P.stone,1.68);
    });
  }
  pairedGrove(-5.57,.57,-.47,1.47,-.046,1);
  pairedGrove(-5.54,.39,2.99,1.25,-.43,0);
  pairedGrove(5.74,.37,1.02,1.23,.36,1);
  pairedGrove(3.18,.36,-5.29,1.14,.23,0);
  for(const args of [[-5.64,.53,1.34,1.97,-.32,0],[-6.76,1.01,-.99,.99,-.32,1],[-1.95,.51,-5.16,1.07,-.31],
      [1.26,.36,-5.34,1.44,.17,1],[5.36,.61,-.97,1.59,.52,0],[5.64,.49,2.75,1.46,.36,1],
      [-5.05,.16,4.12,.98,-.53,1],[4.15,.13,5.05,.81,.35,0]]) pairedGrove(...args);
  for(const [x,y,z,s] of [[5.71,.32,-.24,.92],[4.83,.32,-.24,.91],[-5.39,.41,3.33,.92],[-3.34,.138,4.88,.72],[3.32,.13,4.97,.77],[.19,.16,4.99,.62]])lantern(x,y,z,s);
  for(let i=0;i<176;i++){
    const a=i%4*tau/4,d=4.83+rand()*.58,l=shoot()*9.82;
    const x=l*Math.cos(a)+d*Math.sin(a),z=d*Math.cos(a)-l*Math.sin(a);
    if(z>4.51 && (Math.abs(x-frontLeft)<1 || Math.abs(x-frontRight)<.86))continue;
    if(Math.abs(x)<4.56 && Math.abs(z)<4.56)continue;
    const s=.05+rand()*.14;
    stone(x,.16+rand()*.13,z,s,.08+rand()*.11,s,i%5?P.leaf:P.petals,1.23,rand()*tau,1);
  }
  for(const [x,z,r,tall] of [[-6.06,-.82,.9,.7],[-5.89,2.94,.48,.51],[6.37,1.56,.5,.42],[-5.71,-4.88,.94,.65],[3.04,-5.38,.46,.58]]){
    for(let i=0;i<14;i++){
      const s=.13+rand()*.21;
      stone(x+shoot()*r*1.85,tall+rand()*.17,z+shoot()*r*1.44,s,.18,s*.83,i%5?P.leaf:P.petals,1.1+shoot()*.22,i,1);
    }
  }
  for(const [x,z,w,d,h] of summits){
    rise=1;
    for(let i=0;i<9;i++){
      const theta=i*.783+x,r=.62*rand(),s=.066+rand()*.175;
      stone(x+w*Math.cos(theta)*r,h+.035,z+d*Math.sin(theta)*r,s,.089+rand()*.073,.77*s,i%2?P.leaf:P.pine,1.23,theta,1);
    }
    rise=0;
  }
  for(const [x,w] of [[frontLeft,1.17],[frontRight,.87]]){
    for(let j=0;j<7;j++){
      const u=(j/6-.5)*2*w;
      cliff(x+u,4.85,.32,.27,-.06-rand()*.15,-2.74-rand()*.75,1.36,false);
    }
  }
  for(let i=0;i<V.length;i+=3){
    const x=V[i],z=V[i+2],y=V[i+1],r=Math.max(Math.abs(x),Math.abs(z));
    if(r<.5 || y< -3)continue;
    const wall=4.565+.056*Math.sin(3.75*(x+z))+.041*Math.cos(3.95*x-7.25*z);
    if(r<wall){
      V[i]=x*wall/r;V[i+2]=z*wall/r;
    }
    if(z>4.18 && y>0 && z<5.17 && Math.abs(x)<4.67)V[i+2]+=Math.min(y*.86,.52)*clamp((5.3-z)*2.51);
  }
  function miniPine(x,z,h){
    twig([x,0,z],[x,h*.72,z],h*.083,h*.051,P.bark,5);
    for(let i=0;i<3;i++){
      const r=(.39-i*.069)*h,a=(.20+i*.21)*h;
      twig([x,a,z],[x,a+.44*h,z],r,.002,i===0?P.pine:P.leaf,7,1.39+i*.19);
    }
    stone(x,h*.984,z,.04,.044,.039,P.gilt,1.5);
  }
  const tinyFloraStart=V.length/3;
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const x=col-3.5,z=row-3.5;
    if(Math.max(Math.abs(x),Math.abs(z))<1.49)continue;
    if(Math.max(Math.abs(x),Math.abs(z))>3 || (row*3+col*5)%4===0){
      const seedling=rand();
      if(seedling<.27)continue;
      anchored(x,0,z,-2,()=>{
        const h=.21+rand()*.208;
        stone(x,.056,z,.20,.094,.14,P.stone,1.34,.24);
        stone(x-.095,.065,z-.112,.092,.114,.117,P.grass,1.46,.8);
        if(seedling>.51)miniPine(x+.039,z-.03,h);
        else stone(x+.02,.09,z,.107,.19,.081,P.cliff,1.81);
      });
      anchored(x,0,z,2,()=>{
        for(let i=0;i<4;i++){
          const a=i*tau*.25+.4,s=.058+.062*rand();
          stone(x+Math.cos(a)*.087,.049,z+Math.sin(a)*.097,s,.054,s*.84,P.leaf,1.21,a);
        }
        for(let i=0;i<6;i++){
          const a=i*tau/6;
          stone(x+Math.cos(a)*.071,.129,z+Math.sin(a)*.063,.065,.051,.052,P.petals,1.13+rand()*.21,a);
        }
        stone(x,.136,z,.052,.044,.052,P.gilt,1.31);
      });
    }
  }
  const homes=new Float32Array(4*V.length/3);
  for(const [a,b,x,y,z,mode] of groves)for(let i=a;i<b;i++){
    homes[4*i]=x;homes[4*i+1]=y;homes[4*i+2]=z;homes[4*i+3]=mode;
  }
  const landscapeGeo=new T.BufferGeometry();
  for(const [name,arr] of Object.entries({position:V,spring:S,autumn:A,winter:I,movement:K})){
    landscapeGeo.setAttribute(name,new T.Float32BufferAttribute(arr,3));arr.length=0;
  }
  landscapeGeo.setAttribute("origin",new T.BufferAttribute(homes,4));
  const garden=mesh(landscapeGeo,painted({scaleHeight:grassHeight,passage,swimVeil},
    mixShader+`
    uniform float t,scaleHeight,gust;
    uniform vec2 passage[10];
    attribute vec3 spring,autumn,movement;
    attribute vec4 origin;
    varying vec3 colorOut,place;
    varying float sunlight;
    void main(){
      vec3 p=position;
      float w=whiteAt(abs(origin.w)>.1?origin.xz:p.xz);
      if(abs(origin.w)>.1){
        float size=origin.w>0.?w:1.-w;
        if(abs(origin.w)>1.75){
          float clearance=8.;
          for(int j=0;j<10;j++)clearance=min(clearance,length(origin.xz-passage[j]));
          size*=.81*smoothstep(.493,1.076,clearance);
        }
        p=origin.xyz+(p-origin.xyz)*size;
      }
      float delta=sin(t*1.5+p.y+p.x*1.3)+.61*sin(2.41*t+p.z*2.15+p.y);
      float flutter=.24*sin(t*4.28+p.x*5.1+p.y*5.)+.15*cos(t*5.17-p.z*4.);
      p.x+=(delta+flutter)*movement.y*gust;
      p.z+=movement.y*(sin(p.z*2.3+t)+.29*flutter)*gust;
      p.y+=movement.y*flutter*.56*gust;
      float height=mix(1.,scaleHeight*(1.08-.49*w),movement.x);
      p.y*=p.y>0.?height:1.;
      place=p;sunlight=w;
      colorOut=mix(autumn,spring,w);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,climateShader+`
      varying vec3 colorOut,place;
      varying float sunlight;
      uniform float swimVeil;
      void main(){
        vec2 uv=vec2(place.x+place.z*.76,place.y);
        float n=cloud(uv*vec2(.39,.15));
        float rough=cloud(uv*vec2(1.23,.39));
        vec3 col=colorOut*(.884+.15*n+.088*rough);
        float mist=1.-smoothstep(-3.10,-.56,place.y-.35*n);
        vec3 glow=mix(vec3(.12,.275,.35),vec3(.905,.916,.82),sunlight);
        col+=vec3(.028,.072,.093)*(1.-sunlight)*smoothstep(.3,3.3,place.y);
        float crown=smoothstep(-.3,2.,place.y);
        float cloudShade=cloud(place.xz*.109+vec2(-.025*t,.013*t));
        col+=daylight.x*vec3(-.018,.037,.072);
        col+=daylight.y*crown*vec3(.12,.092,.044)*smoothstep(.33,.7,cloudShade);
        col*=1.-daylight.z*vec3(.39,.24,.09)*(.44+.85*cloudShade);
        col=mix(col,col*vec3(1.15,.86,.66)+vec3(.147,.047,.008)*crown,daylight.w);
        glow=mix(glow,vec3(.99,.69,.4),daylight.w*.68);
        gl_FragColor=vec4(mix(col,glow,mist*.93)*(1.-insight*.42)*(1.-.39*swimVeil),1.);
      }`,{side:T.DoubleSide,forceSinglePass:true}));
  function createGardenView(){
    const geometry=sharedGeometry(landscapeGeo),{position,movement}=geometry.attributes;
    geometry.setIndex(new T.BufferAttribute(new Uint32Array(position.count),1).setUsage(T.DynamicDrawUsage));
    const select=Rendering.gardenFaces(T,position.array,movement.array,groves);
    const frustum=new T.Frustum(),matrix=new T.Matrix4(),previous=new T.Matrix4();
    let last=-1,clipped=false,blending=false;
    return ()=>{
      // Keep both endpoints during growth. Avoid streaming a different
      // index every frame during close camera moves and capture tracking.
      const growing=changeRate.value!==1;
      const close=magnify>1.35&&grassHeight.value===1&&Math.abs(gust.value)<=2.25;
      if(close&&(shot||gestures.active||gestures.moving||focusTween||manual?.meal||(magnify>2.95&&changing)))return landscapeGeo;
      if(close)matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      const changed=last!==revision||clipped!==close||(close&&!previous.equals(matrix));
      if(changed||blending!==growing){
        if(close){previous.copy(matrix);frustum.setFromProjectionMatrix(matrix);}
        const index=geometry.index,count=select(index.array,dataB,SIZE,close?frustum:null,growing?dataA:null);
        // For one fixed field and frustum, the settled set is a subset
        // of the growing set. Equal sizes mean no second upload is needed.
        if(count&&(changed||count!==geometry.drawRange.count)){
          index.clearUpdateRanges();index.addUpdateRange(0,count);index.needsUpdate=true;
        }
        geometry.setDrawRange(0,count);
        last=revision;clipped=close;blending=growing;
      }
      return geometry;
    };
  }
  const visibleGarden=gl?createGardenView():null;
  function createRidgeDepth(){
    // Share the original attributes, deformation and uniforms. A separate
    // draw range leaves the colour pass and the ending's garden untouched.
    const geometry=sharedGeometry(landscapeGeo);
    geometry.setDrawRange(0,ridgeVertices);
    const material=new T.ShaderMaterial({
      uniforms:garden.material.uniforms,vertexShader:garden.material.vertexShader,
      fragmentShader:"void main(){gl_FragColor=vec4(0.);}",
      colorWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:8
    });
    const depth=mesh(geometry,material);
    depth.renderOrder=-35;depth.frustumCulled=false;depth.visible=false;
    return depth;
  }
  const ridgeDepth=gl?createRidgeDepth():null;
  function drawDepthPath(stones,hills){
    const faces=visibleStoneFaces(),full=stoneGeo.index;
    garden.geometry=visibleGarden();
    if(faces){
      if(manual)movingStones(manual.move,faces.whole);
      stoneGeo.setIndex(faces.index);
      stoneGeo.setDrawRange(0,faces.count);
    }
    const eligible=stoneDepth.visible;
    stoneDepth.visible=stones;ridgeDepth.visible=hills;
    try{gl.render(room,cam);}
    finally{
      garden.geometry=landscapeGeo;
      if(faces){
        stoneGeo.setIndex(full);
        stoneGeo.setDrawRange(0,Infinity);
        if(manual)movingStones(manual.move,stoneGeo);
      }
      // Preserve the cached instance buffer. Scene transitions draw this
      // same room independently of the optional depth passes.
      stoneDepth.visible=eligible;ridgeDepth.visible=false;
    }
  }
  function renderBoard(changed,steady,warming=false){
    // Project a grid interval at the board centre into actual buffer pixels.
    const spacing=gl.domElement.height*cam.projectionMatrix.elements[5]/(2*boardDistance);
    if(!warming)updateStoneDepth(changed,spacing);
    const wide=magnify<=1.35&&spacing>=48;
    const hills=wide&&(warming||(!manual&&(mode==="play"||mode==="review")));
    const angle=wide?(pitch>1.24?1:0):2;
    return depthProbe.draw(detail()*3+angle,stoneDepth.visible,hills,steady,drawDepthPath,warming);
  }
  preparePieces();
  const mistVertex=`
    varying vec2 coord;
    uniform float clock, seed, height, danger;
    uniform vec2 drift;
    void main(){
      float t=uv.y;
      float wave=clock*(.85+.74*danger)+seed;
      float s=mix(.18,.97,sqrt(t));
      float spin=t*3.+wave*.44;
      vec3 q=position;
      q.xz=vec2(cos(spin),sin(spin))*position.x*s*1.58;
      q.xz+=drift*t*(.73+sin(wave*.86+t*4.)*.16);
      q.xz+=vec2(.155*sin(wave+t*7.),.149*cos(wave*1.21+t*6.5))*smoothstep(0.,.4,t);
      q.xz+=vec2(.066*sin(2.*wave-t*10.),.045*cos(wave+t*13.))*t;
      q.y=.035+t*height*(.93+.065*sin(wave));
      coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`;
  const mistFragment=`
    uniform sampler2D field;
    uniform float clock,seed,danger,density;
    varying vec2 coord;
    void main(){
      float t=coord.y;
      float speed=clock*(.154+.128*danger);
      vec2 k=vec2(coord.x*.39+seed*.21,coord.y*.51-speed);
      vec3 a=texture2D(field,k+vec2(.071*clock,0.)).rgb;
      vec3 b=texture2D(field,k*1.85+.195*a.gb+vec2(0.,-speed*.7)).rgb;
      float fiber=texture2D(field,k*vec2(5.2,1.64)+a.rg*.19+b.br*.1).r;
      float s=(coord.x-.5)*2.+(a.b-.5)*(.37+.53*t)+(b.r-.5)*.46;
      float inside=1.-smoothstep(.05,1.,abs(s));
      float feather=sin(3.14159*coord.x);
      float v=(.50*a.r+.28*b.r+.22*fiber);
      float breath=mix(.77,1.,.5+.5*sin(clock*2.1+seed));
      float fade=(1.-smoothstep(.29,1.,t))*smoothstep(0.,.08,t);
      float strand=1.-smoothstep(.00,.17,abs(s+(b.g-.5)*.4));
      float opacity=feather*inside*fade*(1.52*v+.25*strand)*density*breath;
      vec3 dark=mix(vec3(.025,.265,.29),vec3(.55,.092,.018),danger);
      vec3 mid=mix(vec3(.094,.81,.73),vec3(.99,.39,.058),danger);
      vec3 bright=mix(vec3(.87,1.,.94),vec3(1.,.93,.54),danger);
      vec3 col=mix(dark,mid,smoothstep(.28,.61,v));
      col=mix(col,bright,clamp(.86*strand*pow(fiber,.35)+.20*(1.-t)+.23*smoothstep(.47,.68,v),0.,1.));
      gl_FragColor=vec4(col,clamp(opacity,0.,.88));
    }`;
  const mistGeo=new T.PlaneGeometry(1,1,9,42);
  const vaporMat=(id,layer)=>new T.ShaderMaterial({
    uniforms:{
      clock:time,field:{value:noiseMap},seed:{value:id*1.46+layer*1.57},
      height:{value:1},drift:{value:new T.Vector2()},density:{value:1},danger:{value:0}
    },
    vertexShader:mistVertex,fragmentShader:mistFragment,
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false
  });
  function waterfall(x,z,width,drop,angle=0) {
    const rapids=painted({t:waterTime,span:{value:width},drop:{value:drop}},climateShader+`
      uniform float span,drop;
      varying vec2 fuv;
      varying float dew;
      void main(){
        float a=uv.x-.5,v=1.-uv.y;
        float water=whiteAt(modelMatrix[3].xz);
        dew=water;
        float pour=.34+.66*water;
        vec3 p=vec3(a*span*pour*(1.+.078*sin(4.3*v+1.)+.177*v*v),
           .013-drop*pow(max(0.,(v-.12)/.88),1.75)*(.54+.46*water),-.125+v*1.83-.64*v*v);
        p.z+=(.071*sin(24.*a+3.*v)+.061*sin(29.*a+v*8.))*smoothstep(.04,.29,v);
        p.x+=.021*sin(v*5.+a*4.+t*waterSpeed)*(1.-weather.y);
        fuv=vec2(a,v);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,climateShader+`
        varying vec2 fuv;
        varying float dew;
        void main(){
          float u=fuv.x,v=fuv.y;
          float clock=t*waterSpeed*(1.-weather.y);
          vec2 p=vec2(u*1.35,v*.93-clock*.49);
          float strand=cloud(p*vec2(1.6,.51));
          float grain=cloud(p*vec2(4.,.86)+vec2(.1,.6));
          float fine=cloud(p*vec2(7.8,1.23)+vec2(.15,-clock*.51));
          float river=.5*strand+.34*grain+.16*fine;
          float ice=1.-dew;
          float halo=smoothstep(.38,.51,abs(u));
          float f=smoothstep(.27,.81,river+.092*v+.063*halo);
          vec3 left=mix(vec3(.015,.36,.35),vec3(.03,.157,.216),ice);
          vec3 mid=mix(vec3(.086,.73,.677),vec3(.18,.455,.562),ice);
          vec3 light=mix(vec3(.92,.997,.99),vec3(.69,.876,.88),ice);
          vec3 paint=mix(mix(left,mid,smoothstep(.06,.57,f)),light,smoothstep(.40,.88,f));
          paint+=.17*halo+.05*grain+.015*smoothstep(.48,.52,fine)+.14*lens(v-.12,.067);
          float trail=1.-smoothstep(.49,.99,v-.12*(strand-.5));
          float alpha=trail*(1.-smoothstep(.41,.505,abs(u)+.073*(fine-.5)))*(.90+.10*grain)*smoothstep(.0,.082,v);
          gl_FragColor=vec4(paint,alpha);
        }`,{transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false});
    const fall=mesh(new T.PlaneGeometry(1,1,42,34),rapids);
    fall.position.set(x,0,z);fall.rotation.y=angle;fall.frustumCulled=false;fall.renderOrder=2;
  }
  waterfall(frontLeft,5,1.94,4.62);
  waterfall(frontRight,5,1.48,3.97);
  waterfall(-5,.6,1.42,3.87,-Math.PI/2);
  waterfall(5,.08,1.48,3.9,Math.PI/2);
  const lowMistMat=painted({},uvVertex,climateShader+`
    uniform mat4 modelMatrix;
    varying vec2 vUv;
    void main(){
      vec2 uv=vUv;
      float n=cloud(vec2(uv.x*1.7-t*.015,uv.y*.72+t*.008));
      float m=cloud(vec2(uv.x*3.+t*.027,uv.y*.97));
      float a=1.-smoothstep(.16,.51,length((uv-.5)*vec2(1.,1.06))+(n-.49)*.28);
      vec3 col=mix(vec3(.36,.604,.66),vec3(.944,.99,.93),whiteAt(modelMatrix[3].xz));
      col=mix(col,vec3(1.,.84,.64),daylight.w*.52);
      gl_FragColor=vec4(col,a*(.20+.55*n+.22*m+.13*daylight.x));
    }`,{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const lowMist=[],plumes=[];
  const puffPaper=bitmap(96,96);
  haze(puffPaper.getContext("2d"),48,48,48,48,"#efffffbe");
  const foamMist=new T.MeshBasicMaterial({map:texture(puffPaper),transparent:true,opacity:.46,depthWrite:false});
  const puffPlane=new T.PlaneGeometry(1,1);
  for(const x of [frontLeft,frontRight])for(let i=0;i<5;i++){
    const puff=mesh(puffPlane,foamMist);
    puff.renderOrder=4;plumes.push({puff,x,i});
  }
  const lanternGlows=[];
  const glowMap=bitmap(128,128);
  const glowCtx=glowMap.getContext("2d");
  haze(glowCtx,64,64,64,64,"#fb7317bc");
  haze(glowCtx,64,64,39,40,"#ffc858c4");
  haze(glowCtx,64,64,7,6,"#fff3c2ff");
  const glowLayer=new T.MeshBasicMaterial({map:texture(glowMap),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(const [x,y,z,w] of [[5.715,1.44,-1.73,1.32],[5.68,2.06,-1.83,1.18],[5.67,2.78,-1.9,1.03],[5.695,3.46,-1.99,.78],
    [5.71,.88,-.11,.65],[4.83,.88,-.11,.63],[-5.39,.96,3.45,.67],[-3.34,.58,5.35,.67],[3.32,.57,5.43,.62],[.19,.55,5.46,.5]]){
    const g=mesh(new T.PlaneGeometry(w,w),glowLayer);
    g.position.set(x,y,z);g.renderOrder=6;lanternGlows.push(g);
  }
  for(const [x,y,z,w,h] of [[-4.7,-2.74,5.82,9.68,1.9],[3.17,-3.11,5.98,9.14,2.7],[-6.67,-1.28,2.86,6.6,1.37],[6.63,-1.4,3.94,6.72,1.62],[-1.1,-3.43,6.33,11.6,3.16]]){
    const spray=mesh(new T.PlaneGeometry(w,h),lowMistMat);
    spray.position.set(x,y,z);spray.renderOrder=3;lowMist.push(spray);
  }
  const drifting=new T.BufferGeometry();
  const cloudGrains=Array.from({length:420},()=>[rand(),rand(),rand()]);
  drifting.setAttribute("position",new T.Float32BufferAttribute(cloudGrains.flat(),3));
  const particleScale={value:1};
  const breeze=new T.Points(drifting,painted({intensity:particleScale},climateShader+`
    uniform float intensity;
    varying float style,twirl,alpha,localSun;
    void main(){
      float id=position.x+position.y*.01;
      float rate=.061+.059*position.z;
      float tick=fract(position.y+t*rate);
      float shift=sin(position.x*69.+t*1.51)*.39*gust+t*.47+tick*1.43+daylight.z*1.3;
      vec3 p=vec3(mod(position.x*19.+shift,19.)-9.5,5.87-8.61*tick,position.z*13.-6.5);
      float white=whiteAt(p.xz);
      localSun=white;
      p.y=mix(-.1+3.91*fract(position.y+t*rate*.58)+.36*sin(t*1.3+id*291.),p.y,white);
      float center=1.-smoothstep(3.74,5.3,max(abs(p.x),abs(p.z)));
      style=fract(position.y*329.);
      twirl=t*(.81+style*2.4)+position.z*777.+gust*sin(t*2.3+position.z*14.);
      alpha=(1.-.77*center)*step(fract(id*951.),.72-white*.29);
      alpha*=mix(.59+.41*sin(t*2.1+id*53.),smoothstep(.0,.21,tick)*(1.-smoothstep(.82,1.,tick)),white);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(intensity*(3.7+4.1*style)*(1.63-.62*white),1.6,21.);
    }`,climateShader+`
      varying float style,twirl,alpha,localSun;
      void main(){
        vec2 q=gl_PointCoord-.5;
        q=mat2(cos(twirl),-sin(twirl),sin(twirl),cos(twirl))*q;
        float r=length(q*vec2(1.,1.4+.44*sin(twirl*1.35)));
        float distance=length(q);
        vec3 petal=mix(vec3(1.,.37,.45),vec3(1.,.91,.87),style);
        vec3 glow=mix(vec3(1.,.52,.016),vec3(1.,1.,.68),1.-smoothstep(.04,.22,distance));
        float fire=(1.-smoothstep(.0,.50,distance))*.56+1.-smoothstep(.052,.13,distance);
        gl_FragColor=vec4(mix(glow,petal,localSun),mix(fire,1.-smoothstep(.21,.49,r),localSun)*alpha);
      }`,{depthWrite:false,transparent:true}));
  breeze.frustumCulled=false;breeze.renderOrder=12;room.add(breeze);
  const rings=painted({},uvVertex,climateShader+`
    varying vec2 vUv;
    void main(){
      vec2 p=vUv-.5;
      float r=length(p)*2.;
      float q=fract(t*.55);
      float ripple=lens(r-(.35+.63*q),.028)*(1.-q);
      float border=lens(r-.36,.12);
      vec3 color=mix(vec3(.99,.49,.04),vec3(.025,.8,.79),focusWhite);
      vec3 gold=vec3(1.,.94,.54);
      vec3 col=mix(color,gold,border*.69+ripple);
      float alpha=clamp(.92*(1.-smoothstep(.32,.78,r))+ripple,0.,1.);
      gl_FragColor=vec4(col,alpha);
    }`,{depthWrite:false,transparent:true});
  function makeLotus(){
    const pts=[],shade=[];
    const group=new T.BufferGeometry();
    for(let level=0;level<2;level++){
      const count=level?6:8;
      for(let i=0;i<count;i++){
        const a=i*tau/count+level*.42;
        const v=(r,w,h,tint)=>[[r*Math.cos(a)-w*Math.sin(a),h,r*Math.sin(a)+w*Math.cos(a)],tint];
        const root=v(.016,0,.031,0),tip=level?v(.187,0,.32,.91):v(.365,0,.21,.92);
        const m=level?.15:.22, b=level?.20:.102;
        const l=v(m,-.104,b,.53),r=v(m,.104,b,.66),body=v(m-.03,0,b-.044,.16);
        for(const q of [root,l,body,body,l,tip,root,body,r,body,tip,r]){
          pts.push(...q[0]);shade.push(q[1]);
        }
      }
    }
    group.setAttribute("position",new T.Float32BufferAttribute(pts,3));
    group.setAttribute("petal",new T.Float32BufferAttribute(shade,1));
    return group;
  }
  const flowerGeo=makeLotus();
  const wilt={value:0};
  const flowerMat=painted({wilt},`attribute float petal;varying float tone;
    uniform float wilt,auraClock;
    void main(){
      vec3 p=position;
      float sway=sin(auraClock*1.9+modelMatrix[3].x*1.4+modelMatrix[3].z);
      p.xz*=1.+petal*(.075*sway+.16*wilt);
      p.y+=petal*(.037*sway-.115*wilt);
      tone=petal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    climateShader+`varying float tone;
      uniform float wilt;
      void main(){
        vec3 tip=vec3(1.,.32,.59);
        vec3 c=mix(vec3(1.,1.,.81),tip,smoothstep(.29,.98,tone));
        c=mix(c,vec3(.76,.41,.25),wilt*.69);
        gl_FragColor=vec4(c,1.);
      }`,{side:T.DoubleSide});
  const pollen=new T.MeshBasicMaterial({color:0xffce28});
  const heart=new T.SphereGeometry(.087,9,7);
  const groupSize=81;
  const needles=new T.BufferGeometry();
  const needlesPos=[],needlesCol=[];
  for(let j=0;j<3;j++){
    const h=.115+j*.143,w=.277-j*.048;
    for(let i=0;i<8;i++){
      const a=i*tau/8,b=(i+1)*tau/8;
      needlesPos.push(Math.sin(a)*w,h,Math.cos(a)*w,
        .033,h+.291-j*.023,.0,Math.sin(b)*w,h,Math.cos(b)*w);
      const s=.89+.18*Math.sin(a*2.1)+j*.18;
      needlesCol.push(.035*s,.25*s,.18*s,.35*s,.75*s,.42*s,.019*s,.15*s,.12*s);
      const tip=1.036;
      needlesPos.push(Math.sin(a)*w,h,Math.cos(a)*w,Math.sin(b)*w,h,Math.cos(b)*w,Math.sin(b)*w*tip,h-.033,Math.cos(b)*w*tip);
      needlesCol.push(1,.75,.22,.98,.51,.069,.99,.77,.43);
    }
  }
  needles.setAttribute("position",new T.Float32BufferAttribute(needlesPos,3));
  needles.setAttribute("color",new T.Float32BufferAttribute(needlesCol,3));
  const pineTip=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const stoneTip=new T.MeshBasicMaterial({color:0xffd26c});
  const seedRing=new T.PlaneGeometry(1.58,1.58);
  const springs=Array.from({length:groupSize},()=>{
    const stem=new T.Group();room.add(stem);
    const lily=mesh(flowerGeo,flowerMat,stem);
    const shining=mesh(seedRing,rings,stem);
    shining.rotation.x=-Math.PI/2;shining.renderOrder=4;
    const inner=mesh(heart,pollen,stem);inner.position.y=.277;
    const pine=mesh(needles,pineTip,stem);
    const amber=mesh(heart,stoneTip,stem);
    amber.scale.setScalar(.693);amber.position.y=.703;
    return {stem,lily,inner,pine,amber};
  });
  // Preserve the visible plant silhouettes from every camera position, including canopy tips.
  const keepForeground={
    stencilWrite:true,stencilFunc:T.EqualStencilFunc,stencilRef:0,
    stencilFuncMask:1,stencilWriteMask:255,stencilFail:T.KeepStencilOp,
    stencilZFail:T.KeepStencilOp,stencilZPass:T.KeepStencilOp
  };
  if(gl){
    ground.renderOrder=-30;
    garden.renderOrder=-20;
    const solid=[garden.material,flowerMat,pollen,pineTip,stoneTip,...Object.values(normalStones),...Object.values(litStones)];
    for(const material of solid){
      Object.assign(material,{stencilWrite:true,stencilFunc:T.AlwaysStencilFunc,
        stencilRef:1,stencilWriteMask:255,stencilFail:T.KeepStencilOp,stencilZFail:T.KeepStencilOp,stencilZPass:T.ReplaceStencilOp});
    }
    for(const obj of [ribbon,veils,pearls,breeze,...pools.map(e=>e.portal)])Object.assign(obj.material,keepForeground);
  }
  let activeSide="W";
  const markerLight=bitmap(128,128),lightPen=markerLight.getContext("2d");
  haze(lightPen,64,64,63,63,"#ffffff81");
  lightPen.strokeStyle="#ffffffe0";lightPen.lineWidth=3;
  lightPen.beginPath();lightPen.arc(64,64,43,0,tau);lightPen.stroke();
  const accents=new T.MeshBasicMaterial({map:texture(markerLight),transparent:true,depthWrite:false,opacity:.62});
  const rim=new T.PlaneGeometry(1.40,1.4);
  for(const obj of arenaPieces.values()){
    const glow=mesh(rim,accents);
    glow.rotation.x=-Math.PI/2;glow.position.set(obj.body.position.x,.013,obj.body.position.z);
    glow.renderOrder=2;obj.rim=glow;
  }
  const gardenPair=window.QiArt.pair(T,room,p=>[xOf(p),zOf(p)]);
  const streams=window.QiBreath.createStreams(T,room,xOf,zOf,!!gl);
  let bloomAt=-100,rescueAt=-100,atariAt=-100;
  function restoration(t){
    return allowMotion&&attentive?clamp((t-rescueAt)/1.32):1;
  }
  function flow(t,scale){
    const air=gardenAir(),alive=!!selectedGroup?.alive;
    const weak=air.length===1&&!alive&&!!selectedGroup?.stones.length;
    thinAir.value=weak?1:0;
    const white=activeSide==="W";
    const breathing=attentive&&selectedGroup?.stones.length>0&&!counting()&&!manual?.meal;
    const relief=restoration(t),rush=breathing?Math.sin(relief*pi):0;
    const dry=weak?(allowMotion?curves(0,.86,t-atariAt):1):0;
    wilt.value=dry;
    const pulse=!alive&&air.length===2?3.65:1.67;
    // Hold one string in focus through rapid exchanges, including the stone's descent.
    const sustained=mode==="demo"&&tour.auto&&!!showcase.subject(steps.length);
    if(sustained)scale=1;
    const shown=breathing&&(sustained||!manual||manual.landed);
    streams.update(shown?selectedGroup:null,selectedPoint,t,insight.value*scale,relief,.398*profileHeight.value);
    if(!white&&air.length&&!alive){
      const pos=needles.getAttribute("position");
      for(let j=0;j<pos.count;j++){
        const k=j*3,h=needlesPos[k+1];
        pos.setX(j,needlesPos[k]+h*h*(.058*Math.sin(t*pulse+3*h+needlesPos[k+2]*5)+dry*.235));
        pos.setY(j,h*(1-.18*dry)+.014*Math.sin(t*2.4+j*.27));
      }
      pos.needsUpdate=true;
      pineTip.color.setRGB(1,.98-.48*dry,1-.66*dry);
    }
    gardenPair(alive?air:null,activeSide,t,allowMotion?t-bloomAt:10);
    sourceBloom.value=scale;
    sourceCount.value=air.length;
    focusWhite.value=white?1:0;
    for(let i=0;i<springs.length;i++){
      const {stem,lily,inner,pine,amber}=springs[i];
      const p=air[i];stem.visible=Boolean(p)&&!(alive&&gl);
      if(!p)continue;
      sources[i].set(xOf(p),zOf(p));
      stem.position.set(xOf(p),.031,zOf(p));
      const wave=t*pulse+i*1.74;
      const strength=weak?1-dry*(.35-.045*Math.sin(t*5.43)):1+.12*rush;
      const opening=alive?1.25*ease((t-bloomAt-.13*i)/.84):1;
      stem.scale.setScalar(scale*(1+.062*Math.sin(wave))*strength*opening);
      stem.scale.y*=1-.37*dry+.22*rush;
      lily.rotation.y=.14*Math.cos(wave*.5)+i;
      lily.rotation.z=.32*dry+.06*Math.sin(wave);
      inner.position.y=.277-.057*dry;
      lily.position.y=.017+.027*Math.sin(wave);
      lily.visible=inner.visible=white;
      pine.visible=amber.visible=!white;
      amber.position.y=.707+.067*Math.sin(wave*1.21);
      pine.rotation.z=.07*Math.sin(wave*.81)-dry*.27;
      amber.position.x=.235*dry;
      amber.position.y*=1-.18*dry;
    }
    const tint=weak?0xff5732:rush>.18?0x78ffbd:white?0x85fff6:0xffbb4c;
    for(const m of Object.values(litStones)){
      m.uniforms.heat.value=(.56+.14*Math.sin(2.43*t))*scale;
      m.uniforms.glow.value.setHex(tint);
    }
    accents.color.setHex(tint);
    accents.opacity=scale*(weak ? .17+.09*Math.sin(t*5.43) : .48+.12*Math.sin(t*2.3));
    for(const mist of lowMist)mist.quaternion.copy(cam.quaternion);
    foamMist.color.setRGB(.77+.23*light.dusk,.96-.23*light.dusk,1-.49*light.dusk);
    for(const {puff,x,i} of plumes){
      const phase=fraction(t*.49+i*.2+(x>0?.33:0));
      const width=(.84+phase*1.32)*Math.sin(pi*phase)**.46;
      puff.quaternion.copy(cam.quaternion);
      puff.scale.set(width*1.33,width*.72,1);
      puff.position.set(x+.47*Math.sin(i*8+t*.82)+phase*.32*light.wind,-2.08+phase*1.39,5.68+phase*.28);
    }
    for(const g of lanternGlows)g.quaternion.copy(cam.quaternion);
    glowLayer.opacity=(.17+.56*(1-sample(5.6,-2.3))+.34*light.dusk)*(.92+.064*Math.sin(t*3.1));
    breeze.visible=art.petals;
  }
  const shapeKeys=[
    [0,.004,.011,-.032],[.009,.062,.048,-.02],[.031,.117,.092,-.01],
    [.074,.177,.137,-.003],[.119,.212,.174,0],[.172,.246,.203,.002],
    [.221,.263,.219,.004],[.282,.279,.241,.008],[.369,.281,.249,.01],
    [.472,.264,.23,.011],[.56,.231,.199,.008],[.674,.174,.149,.001],
    [.76,.13,.112,-.006],[.858,.089,.076,-.005],[.939,.065,.057,.0],
    [.978,.056,.051,.002],[1,.009,.027,.0]
  ];
  function carpProfile(u,i){
    let k=0;while(k+2<shapeKeys.length&&shapeKeys[k+1][0]<u)k++;
    const a=shapeKeys[Math.max(0,k-1)],b=shapeKeys[k],d=shapeKeys[k+1],e=shapeKeys[Math.min(shapeKeys.length-1,k+2)];
    const h=d[0]-b[0],v=clamp((u-b[0])/h),s=v*v;
    const m=h*(d[i]-a[i])/(d[0]-a[0]),n=h*(e[i]-b[i])/(e[0]-b[0]);
    return mix(b[i],d[i],s*(3-2*v))+v*(1-v)*((1-v)*m-v*n);
  }
  const backbone=Array.from({length:232},()=>new Float32Array(12));
  const qpoint=new Float32Array(3);
  function skinPoint(u,q,h,d=0){
    const n=clamp(7+120*u,1,backbone.length-2.01),i=Math.floor(n),b=backbone[i],a=backbone[i+1],s=n-i;
    for(let j=0;j<3;j++){
      const p=b[j]+q*b[j+3]+h*b[j+6]+d*b[j+9];
      qpoint[j]=p+s*(a[j]+q*a[j+3]+h*a[j+6]+d*a[j+9]-p);
    }
    return qpoint;
  }
  function makeCarpPair(){
    const koiVertex=`
    varying vec3 nCam,viewer;
    varying vec2 skinUV;
    varying float lakeHeight;
    void main(){
      skinUV=uv;
      lakeHeight=position.y;
      vec4 p=modelViewMatrix*vec4(position,1.);
      nCam=normalMatrix*normal;
      viewer=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`;
    const koiCommon=`
    uniform float white,fade,beat,charge,harvest;
    varying vec3 nCam,viewer;
    varying vec2 skinUV;
    varying float lakeHeight;
    float sat(float x){return clamp(x,0.,1.);}
    float hash21(vec2 q){
      vec3 p=fract(vec3(q.xyx)*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float wash(vec2 p){
      vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
      return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),q.x),
        mix(hash21(i+vec2(0.,1.)),hash21(i+1.),q.x),q.y);
    }
    float line(float d,float width){
      float aa=max(fwidth(d)*.65,.00001);
      return 1.-smoothstep(max(0.,width-aa),width+aa,abs(d));
    }
    float spec(vec3 n,vec3 v,vec3 key,float p){
      return pow(sat(dot(n,normalize(normalize(key)+v))),p);
    }
  `;
    const koiSkin=koiCommon+`
    void main(){

      float u=skinUV.x,theta=(skinUV.y-.5)*6.2831853;
      float latitude=abs(theta),side=sin(theta);
      vec3 n=normalize(nCam),view=normalize(viewer);
      float up=cos(theta),light=sat(dot(n,normalize(vec3(-.54,.79,.74))));
      float viewDot=sat(dot(n,view)),rim=pow(1.-viewDot,2.);
      vec2 st=vec2(u*6.05,theta*.654);
      float paper=wash(st*24.1),silk=wash(st*4.83+2.3);
      float mottled=.59*wash(st*2.91+5.7)+.26*wash(st*7.28)+.15*paper;
      float under=smoothstep(1.15,2.85,latitude);
      vec3 shadow=mix(vec3(.017,.04,.069),vec3(.279,.494,.552),white);
      vec3 sun=mix(vec3(.094,.181,.241),vec3(1.03,.994,.928),white);
      vec3 base=mix(shadow,sun,sat(.076+.416*light+.467*viewDot+.116*(mottled-.48)));
      base+=mix(vec3(-.006,-.017,-.012),vec3(.057,.028,.005),white)*under;
      vec3 ink=mix(vec3(.006,.015,.034),vec3(.086,.168,.214),sat(.6*light+.31*viewDot));
      base=mix(base,ink,(1.-white)*(.44+.29*silk));
      // Wet shiroji, vermilion islands, and irregular gold leaf on the ink carp.
      float d0=length(vec2((u-.149-.024*side)/.084,(theta+.24)/.963));
      float d1=length(vec2((u-.371+.044*side)/.102,(theta-.383)/1.14));
      float d2=length(vec2((u-.618-.054*side)/.097,(theta+.61)/1.05));
      float d3=length(vec2((u-.789+.031*side)/.04,(theta-.096)/.72));
      float boundary=min(min(d0,d1),min(d2,d3))-(mottled-.5)*1.07-(paper-.5)*.085;
      float rouge=1.-smoothstep(.866,1.029,boundary);
      float gilded=.63*wash(st*3.33+vec2(5.7,11.53))+.22*wash(st*8.74)+.15*paper;
      float gold=smoothstep(.586,.733,gilded+.113*rouge+.071*(1.-smoothstep(.14,.58,latitude))-.081);
      gold*=smoothstep(.024,.088,u)*(1.-smoothstep(1.26,1.96,latitude));
      float foil=mix(gold,smoothstep(.68,.793,gilded)*.46,white);
      float shine=sat(.13+.35*light+.43*viewDot+.41*(silk-.5)+.18*(paper-.5));
      vec3 honey=mix(vec3(.405,.163,.034),vec3(1.16,.836,.385),shine);
      vec3 red=mix(vec3(.52,.049,.022),vec3(1.036,.323,.141),shine);
      red+=vec3(.07,.033,.013)*silk;
      base=mix(base,red,white*rouge);
      base=mix(base,honey,foil);
      // Each scale catches its own light along the curved free margin.
      float skin=smoothstep(.21,.275,u)*(1.-smoothstep(.862,.983,u));
      float row=theta*3.94,stagger=mod(floor(row+.5),2.)*.5;
      float across=fract(row+.5)-.5;
      float s=u*25.7+.29*side+stagger+.042*silk;
      float scallop=s+.965*across*across;
      float dist=fract(scallop+.5)-.5;
      float tilt=hash21(vec2(floor(scallop+.5),floor(row+.5)));
      float pearl=.02+.98*pow(sat(tilt+.105*cos(beat*.681+u*14.+theta*5.)),5.);
      float ridge=line(dist,.025+.028*tilt);
      float scallopShadow=line(dist-.105,.064);
      float detail=1.-smoothstep(.21,.71,fwidth(s));
      vec3 edging=mix(vec3(.266,.44,.49),vec3(1.,.766,.315),sat(.35*foil+pearl));
      base*=1.-skin*detail*(.13*scallopShadow+.035*(1.-tilt));
      base+=skin*detail*(ridge*mix(.6,.264,white)*edging*(.39+.61*tilt)+
        .199*pearl*vec3(.91,.83,.61)*sat(.89-dist)*(.22+ridge));
      float flicker=skin*pow(tilt,11.)*pow(sat(1.-abs(dist+.06)),8.);
      base+=vec3(.77,.605,.245)*flicker*detail;
      // Subtle cheeks, operculum, nostrils and the split upper lip.
      float lid=u-(.18+.049*pow(sat(latitude/1.57),.78)-.04*smoothstep(1.1,1.88,latitude));
      float gill=smoothstep(.47,.88,latitude)*(1.-smoothstep(1.46,2.06,latitude));
      base*=1.-gill*(.31*line(lid,.0043)+.102*line(lid-.012,.009));
      base+=gill*line(lid+.006,.0037)*vec3(.39,.267,.104);
      base+=.075*vec3(1.,.425,.236)*gill*exp(-330.*lid*lid);
      float pore=length(vec2((u-.048)*8.9,(latitude-.65)*.64));
      base*=1.-.61*(1.-smoothstep(.024,.066,pore));
      base=mix(base,mix(vec3(.61,.36,.134),vec3(1.,.615,.461),white),.62*(1.-smoothstep(.002,.014,u)));
      float tip=1.-smoothstep(.018,.051,u);
      base+=tip*vec3(.061,.031,.019);
      // Long satin reflection plus a much smaller moving specular highlight.
      float key=spec(n,view,vec3(-.64,.86,.93),54.);
      float key2=spec(n,view,vec3(.31,-.64,1.02),137.);
      float wet=pow(sat(1.-abs(dot(reflect(-view,n),normalize(vec3(.45,.87,.26)))-.46)),8.);
      base+=(key*.33+key2*.24+.077*wet)*vec3(.89,.953,1.)*(.43+.62*mottled);
      base+=rim*mix(vec3(1.08,.804,.315),vec3(.512,.721,.746),white);
      base+=vec3(.067,.203,.242)*(1.-white)*(1.-gold)*pow(1.-viewDot,1.21);
      base*=1.-.174*white*(1.-viewDot);
      base+=vec3(.98,.67,.23)*line(boundary-1.04,.024)*.16*white;
      base+=.065*vec3(.48,.77,.96)*spec(n,view,vec3(.5,1.,.04),7.);
      // Small lateral eyes set into the head, with a narrow iridescent iris.
      vec2 eye=vec2((u-.103)*8.28,(latitude-1.04)*.852);
      eye.y+=eye.x*.18;
      float r=length(eye*vec2(.83,1.));
      float outline=1.-smoothstep(.119,.193,r);
      base*=1.-.34*outline;
      vec3 iris=mix(vec3(.10,.034,.005),vec3(1.,.696,.215),sat(.48+eye.x*1.93+2.1*eye.y));
      iris=mix(iris,vec3(.012,.02,.028),1.-smoothstep(.068,.085,r));
      iris*=1.-.86*smoothstep(.101,.126,r);
      iris+=vec3(1.)*(1.-smoothstep(.012,.033,length(eye+vec2(.032,.036))));
      base=mix(base,iris,1.-smoothstep(.125,.135,r));
      base+=vec3(.59,.43,.19)*line(r-.146,.012)*(1.-smoothstep(-.012,.049,eye.y));
      float wave=sin(28.*u-5.*beat+2.1*theta);
      vec3 shineTone=mix(vec3(1.,.676,.188),vec3(.204,.834,1.),white);
      float chip=smoothstep(.74,.92,tilt)*skin;
      base+=shineTone*(.68*harvest*chip+.53*charge*(.18+chip+.56*smoothstep(.3,1.,wave)*skin));
      base+=shineTone*(.49+.14*charge)*rim;
      gl_FragColor=vec4(base,fade);
    }`;
  const finPaint=koiCommon+`
    uniform float typeId;
    void main(){

      float u=skinUV.x,v=skinUV.y;
      float tail=1.-step(.5,typeId);
      float w=mix(v,abs(2.*v-1.),tail);
      float across=mix(13.,24.,tail)*v;
      float f=fract(across),toRay=abs(f-.5);
      float turn=.5+.5*cos(6.283*(across+.146*sin(u*5.+beat*.63)));
      float ridge=line(toRay,.043);
      float hair=line(fract(across*3.)-.5,.041);
      float fine=1.-smoothstep(.18,.72,fwidth(across));
      float fall=sin(3.14159*clamp(v,0.,1.));
      float edge=min(1.-v,v);
      float thin=1.-smoothstep(.003,.026,edge);
      float tip=1.-smoothstep(.931,.999,u);
      float curl=.5+.5*sin(12.8*v+u*2.5-.54*beat);
      float shimmer=.5+.5*sin(across*2.19+sin(u*8.)*.65+beat*.91);
      float slope=abs(dot(normalize(nCam),normalize(viewer)));
      vec3 black=mix(vec3(.024,.061,.097),vec3(.194,.339,.389),.23+.47*curl+.19*turn);
      vec3 milk=mix(vec3(.386,.749,.791),vec3(1.,.957,.861),.29+.526*curl+.104*turn);
      vec3 tint=mix(black,milk,white);
      float tracery=pow(1.-clamp(2.*toRay,0.,1.),4.)*.32+.16*hair;
      vec3 gold=mix(vec3(1.,.565,.15),vec3(1.,.847,.471),shimmer);
      vec3 edgeTone=mix(gold,mix(vec3(.884,1.,1.),vec3(1.,.863,.559),shimmer),white);
      float strength=.25+.33*shimmer+.38*smoothstep(.35,.99,u);
      tint+=edgeTone*fine*(.61*ridge+1.14*tracery)*strength;
      tint=mix(tint,edgeTone,.865*thin+.528*(1.-tip));
      tint+=.24*edgeTone*pow(1.-abs(2.*v-1.),4.)*(1.-white)*u;
      tint+=edgeTone*.18*line(edge-.067,.012);
      tint+=edgeTone*pow(1.-slope,2.)*.37;
      tint+=.041*turn;
      float root=mix(.41,1.,smoothstep(.005,.119,u));
      float alpha=root*(.86-.43*pow(u,1.4)+.101*curl+.39*thin+.18*fine*ridge);
      alpha+=.096*(1.-white);
      if(typeId>2.5)alpha*=.75;
      if(typeId>3.5){alpha=.94-.36*u;tint=mix(gold,vec3(1.,.884,.647),white);}
      gl_FragColor=vec4(tint,fade*sat(alpha));
    }`;

    function carpGrid(n,m){
      const meshGeo=new T.BufferGeometry(),size=(n+1)*(m+1);
      const points=new T.BufferAttribute(new Float32Array(size*3),3);
      const uv=new T.BufferAttribute(new Float32Array(size*2),2);
      const index=[];
      for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        const id=i*(m+1)+j;uv.setXY(id,i/n,j/m);
        if(i===n||j===m)continue;
        index.push(id,id+1,id+m+1,id+1,id+m+2,id+m+1);
      }
      meshGeo.setIndex(index);meshGeo.setAttribute("uv",uv);
      meshGeo.setAttribute("position",points.setUsage(T.DynamicDrawUsage));
      if(gl)meshGeo.setAttribute("normal",new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage));
      return {meshGeo,n,m,points,uv};
    }
    function lattice(n,m,kind,dir,uniforms){
      const grid=carpGrid(n,m);
      const far=gl&&kind>0&&kind<4?carpGrid(Math.round(n*.64),Math.round(m*.68)):null;
      const mat=new T.ShaderMaterial({
        uniforms:{...uniforms,typeId:{value:kind}},vertexShader:koiVertex,
        fragmentShader:kind===0?koiSkin:finPaint,transparent:true,depthWrite:kind===0,
        side:kind===0?T.FrontSide:T.DoubleSide,forceSinglePass:true
      });
      const object=mesh(grid.meshGeo,mat,pond);object.frustumCulled=false;
      object.renderOrder=kind===0?1:kind===1?2:kind===4?4:3;
      return {object,...grid,kind,dir,far};
    }
    function butterflyCarp(white){
      const uniforms={white:{value:white?1:0},fade:{value:0},beat:{value:0},charge:{value:0},harvest:{value:0}};
      const parts=[lattice(63,36,0,0,uniforms),lattice(36,52,1,0,uniforms),
        lattice(28,14,3,0,uniforms)];
      for(const side of [-1,1]){
        parts.push(lattice(33,23,2,side,uniforms),lattice(21,14,2,side*2,uniforms),
          lattice(23,2,4,side,uniforms));
      }
      return {parts,uniforms,white};
    }
    return [butterflyCarp(false),butterflyCarp(true)];
  }
  // Both fish share the same rest shape. Keep the static local coordinates
  // separate from the moving spine and evaluate fin motion once per row.
  const carpForms=new Map();
  function carpForm(n,m,kind,dir){
    const key=[n,m,kind,dir].join("/");
    if(carpForms.has(key))return carpForms.get(key);
    const base=new Float64Array(4*(n+1)*(m+1));
    const pelvic=Math.abs(dir)===2,side=Math.sign(dir),fan=pelvic?.53:1;
    const tail=kind===1?Array.from({length:m+1},(_,j)=>{
      const v=j/m,q=2*v-1,z=Math.abs(q);
      return {q,len:.277+.471*z**1.15+.097*Math.sin(z*3.21)+.009*q+
          .012*Math.sin(q*10)+.005*Math.cos(v*tau*9+.21)+.085*z**9,
        sinQ:Math.sin(3*q),cosQ:Math.cos(3*q),sinFold:Math.sin(tau*v*12),cosFold:Math.cos(tau*v*12),
        sinTip:Math.sin(v*13),cosTip:Math.cos(v*13)};
    }):null;
    let k=0;
    for(let i=0;i<=n;i++){
      const u=i/n,open=Math.sin(pi*u)**.832;
      const qa=kind===0?carpProfile(u,1):0,qb=kind===0?carpProfile(u,2):0,shift=kind===0?carpProfile(u,3):0;
      for(let j=0;j<=m;j++){
        const v=j/m,q=2*v-1;
        let along=u,lateral,alt,longitudinal=0;
        if(kind===0){
          const a=tau*(v-.5);
          lateral=qa*Math.sin(a);alt=shift+qb*Math.cos(a);
        }else if(kind===1){
          along=.923+tail[j].len*(.7*u+.3*u*u);
          lateral=q*(.046+.254*Math.sin(u*pi*.834)+.282*u);
          alt=(.132*q*q-.09)*u;
        }else if(kind===2){
          along=(pelvic?.576:.241)+(pelvic?.108:.226)*u**1.27;
          lateral=side*((pelvic?.113:.19)+((1-(1-u)**2.72)*.296-.04*u**3+.159*open*q)*fan);
          longitudinal=(pelvic?.236:.483)*(.049+.709*u**1.23-.116*open*q+.032*v);
          alt=(pelvic?-.124:-.073)+fan*(-.032*u+.06*q*open+.008*Math.sin(v*46));
        }else if(kind===3){
          along=.289+.475*u+.119*v*(.52+.48*u);
          const height=v*Math.sin(u*pi)**.58;
          lateral=height*.094;
          alt=carpProfile(along,2)*.961-.034+height*(.191-.073*u+.014*Math.cos(u*46));
        }else{
          along=.021+.092*u*u+(v-.5)*.0052*(1-u);
          lateral=dir*(.069+.168*(1-(1-u)**1.67))+(v-.5)*.012*(1-u*.89);
          alt=-.044-.045*Math.sin(3.62*u);
        }
        base[k++]=along;base[k++]=lateral;base[k++]=alt;base[k++]=longitudinal;
      }
    }
    function bend(beat,out){
      const tipS=Math.sin(beat*.51),tipC=Math.cos(beat*.51);
      let k=0,id=0;
      for(let i=0;i<=n;i++){
        const u=i/n;
        let dx=0,dy=0,spread=0,waveS=0,waveC=0,foldS=0,foldC=0;
        if(kind===1){
          spread=.065*Math.sin(u*pi+beat*.78)*u;
          dx=.12*Math.sin(beat-.43-3.25*u)*u;
          const wave=beat-.69-u*4.6,fold=tau*.086*Math.sin(u*5+beat);
          waveS=.084*u*Math.sin(wave);waveC=.084*u*Math.cos(wave);
          foldS=.018*(.21+.79*u)*Math.sin(fold);foldC=.018*(.21+.79*u)*Math.cos(fold);
        }else if(kind===2){
          const flap=fan*u*Math.sin(beat-u*3.08+.43*side);
          dx=side*.077*flap;dy=.074*flap;
        }else if(kind===3){
          spread=.032*Math.sin(u*8.2+beat)*Math.sin(pi*u)**.58;
        }else if(kind===4){
          dx=dir*u*.028*Math.cos(beat-u*4.5);dy=u*.018*Math.cos(beat+u*3);
        }
        for(let j=0;j<=m;j++){
          const along=base[k++];
          let lateral=base[k++]+dx,alt=base[k++]+dy;
          if(kind===1){
            const t=tail[j];
            lateral+=t.q*spread;
            alt+=waveS*t.cosQ+waveC*t.sinQ+foldS*t.cosFold+foldC*t.sinFold+
              .037*u*(tipS*t.cosTip+tipC*t.sinTip);
          }else if(kind===3)lateral+=spread*j/m;
          if(kind===1||kind===2)lateral*=1.089;
          const xyz=skinPoint(along,lateral,alt,base[k++]);
          out[id++]=xyz[0];out[id++]=xyz[1];out[id++]=xyz[2];
        }
      }
    }
    carpForms.set(key,bend);
    return bend;
  }
  function warpPart(part,beat,distant=false){
    const grid=distant&&part.far||part;
    const {meshGeo,n,m,points}=grid;
    if(part.object.geometry!==meshGeo)part.object.geometry=meshGeo;
    grid.bend??=carpForm(n,m,part.kind,part.dir);
    grid.bend(beat,points.array);
    points.needsUpdate=true;
    if(gl){
      const normal=meshGeo.attributes.normal;
      Rendering.carpNormals(points.array,meshGeo.index.array,normal.array);
      normal.needsUpdate=true;
    }
  }
  function brushCarp(c,fish,pose){
    const {white,opacity}=pose,h=boardHeight;
    const gold=white?"#a3edec":"#efc269";
    c.save();c.lineCap="round";c.lineJoin="round";
    function rib(part,u,v){
      const id=Math.round(u*part.n)*(part.m+1)+Math.round(v*part.m);
      const attr=part.points;
      return project(attr.getX(id),attr.getY(id),attr.getZ(id));
    }
    function trace(a,fill,color,w){
      c.beginPath();c.moveTo(...a[0]);
      for(let i=1;i<a.length;i++)c.lineTo(...a[i]);
      if(fill){c.fillStyle=fill;c.closePath();c.fill();}
      if(color){c.lineWidth=w;c.strokeStyle=color;c.stroke();}
    }
    function strip(part,v,start=0,end=1){
      const out=[];
      for(let i=0;i<=part.n;i++)out.push(rib(part,mix(start,end,i/part.n),v));
      return out;
    }
    for(const part of fish.parts.slice(1)){
      if(part.kind===3)continue;
      if(part.kind===4){c.globalAlpha=.94*opacity;trace(strip(part,.5),null,gold,h*.0014);continue;}
      const form=[...strip(part,0)];
      for(let j=1;j<part.m;j++)form.push(rib(part,1,j/part.m));
      form.push(...strip(part,1).reverse());
      c.globalAlpha=.78*opacity;
      trace(form,white?"#bee5e8":"#16303d",gold,h*.0026);
      for(let j=0;j<=part.m;j+=part.kind===1?2:1){
        c.globalAlpha=opacity*(.23+.52*Math.sin(4.62*j)**6);
        trace(strip(part,j/part.m),null,white?"#fff9ea":"#edb363",h*(j%5?.0011:.0027));
      }
    }
    const body=fish.parts[0];
    const at=(u,q)=>rib(body,u,.5+q*.228);
    const form=[...strip(body,.25),...strip(body,.75).reverse()];
    const gradient=c.createRadialGradient(...at(.38,0),0,...at(.38,0),h*.361*pose.size);
    const swatch=white?["#fffdf7","#fff5e4","#eff9f8","#dceae4","#b9dedf"]:["#293d4c","#122a31","#121d2c","#09151c","#162933"];
    for(const [index,colour]of swatch.entries())gradient.addColorStop(index/4,colour);
    c.globalAlpha=opacity;trace(form,gradient,gold,.003*h);
    c.save();c.clip();
    const markings=white?[[.142,-.25,.08,.68],[.352,.31,.11,.54],[.558,-.48,.067,.54],[.76,.21,.043,.49]]:
      [[.168,-.26,.056,.35],[.361,.53,.067,.31],[.562,-.13,.07,.32],[.721,.5,.055,.38]];
    for(const [m,q,rx,ry]of markings){
      const p=[];
      for(let j=0;j<32;j++){
        const a=tau*j/32,d=1+.18*Math.cos(a*5+q*9)+.093*Math.sin(a*11);
        p.push(at(m+rx*d*Math.cos(a),q+ry*d*Math.sin(a)));
      }
      trace(p,white?"#e84a26":"#cf9c44");
    }
    for(let j=0;j<19;j++)for(let k=-4;k<=4;k++){
      const u=.236+.035*j+.013*(k%2),v=.188*k,seed=fibres[(j*9+k+4)%199][1];
      const p=[];
      for(let i=0;i<=6;i++)p.push(at(u+.023*Math.sin(pi*i/6),v+(i/6-.5)*.191));
      c.globalAlpha=opacity*(.14+.48*seed);
      trace(p,null,white?(seed>.65?"#fffad9":"#ae9e87"):(seed>.65?"#ffd490":"#508491"),h*.00131);
      if(seed>.91)circle(c,...at(u,v),h*.003,white?"#fff":"#ffcc6e");
    }
    for(const side of [-1,1]){
      c.globalAlpha=opacity;
      const [x,y]=at(.101,side*.776),r=h*.0025*pose.size;
      circle(c,x,y,r*1.11,"#d9a65a");circle(c,x,y,r*.813,"#101619");circle(c,x-r*.23,y-r*.33,r*.26,"#fff");
    }
    c.restore();c.restore();
  }
  const lightSeed=seed(42884),fibres=Array.from({length:244},()=>Array.from({length:4},lightSeed));
  const waterCam=new T.OrthographicCamera(-5,5,5,-5,.1,22);
  waterCam.position.set(0,10,0);waterCam.up.set(0,0,-1);waterCam.lookAt(0,0,0);
  const shimmer=get(".glimmer");
  let pen=null,previousSwim=-1;
  const catches=all(".fish-count"),collectors=all(".catch");
  const leftWater=[[-3.72,-.62],[-3.97,-2.42],[-3.09,-3.654],[-1.22,-3.74],[-.324,-3.19],
    [-.59,-2.38],[-2.154,-2.32],[-3.04,-1.325],[-2.94,.35],[-2.4,1.24],[-1.13,1.94],[-.56,3.295],
    [-1.64,3.75],[-3.33,3.52],[-3.915,2.21],[-3.68,1.03]];
  const rightWater=[[1.15,-3.61],[.19,-2.995],[.865,-2.42],[2.02,-2.23],[2.805,-1.44],
    [3.48,-.16],[3.79,1.94],[3.256,3.31],[1.812,3.82],[.423,3.39],[.58,2.686],[1.981,2.696],
    [3.21,2.2],[3.99,.74],[3.91,-1.86],[3.50,-3.27],[2.72,-3.77]];
  // Arc length, not elapsed frames, spaces the ribs. Each flank is banked
  // along the spline, with a travelling wave increasing towards the tail.
  const routes=[leftWater,rightWater].map(points=>{
    const route=new T.CatmullRomCurve3(points.map(([x,z])=>v3(x,0,z)),true);
    route.arcLengthDivisions=820;
    const len=route.getLength(),n=1536;
    const samples=Array.from({length:n},(_,j)=>route.getPointAt(j/n));
    function look(s){
      const k=fraction(s/len)*n;
      return samples[Math.floor(k)%n];
    }
    function at(s,out){
      const k=fraction(s/len)*n,i=Math.floor(k);
      return out.lerpVectors(samples[i%n],samples[(i+1)%n],k-i);
    }
    return {len,at,look};
  });
  const swimmers=carpPair.map((fish,i)=>({
    fish,i,side:i?"W":"B",distance:i?-.72:-.43,cycle:i*2.58,reach:0,grow:.898,
    charge:0,total:0,shown:0,baseline:.87,count:0,rev:-1,water:routes[i],body:[],
    head:v3(),shoulder:v3(),tail:v3(),follow:v3(),bend:v3(),normal:v3()
  }));
  const swimmerName=side=>side==="B"?"墨金鯉":"朱白鯉";
  function countCaptures(){
    const count={B:0,W:0};
    for(const m of steps)count[m.side]+=m.removed.length;
    return count;
  }
  function updateFishStats(){
    const score=countCaptures();
    for(const f of swimmers){
      const lane=+(f.side==="W");
      const route=routes[lane];
      if(f.water!==route){
        f.distance=f.distance/f.water.len*route.len;f.water=route;
      }
      f.total=score[f.side];
      if(f.rev!==revision){
        let controlled=0;
        for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
          const v=sample(x,z,1);
          controlled+=f.i?v:1-v;
        }
        f.baseline=.856+.39*controlled/81;
        f.rev=revision;
      }
    }
  }
  function fishSize(f,count){
    return (f.baseline+.491*(1-Math.exp(-count*.34)))*art.carpSize*.01;
  }
  function displayHarvest(f,n,hit){
    if(f.shown!==n){
      catches[f.i].textContent="提 "+n+" 子";
      f.shown=n;
    }
    if(f.receiving!==hit){
      f.receiving=hit;
      collectors[f.i].classList.toggle("receiving",hit);
    }
  }
  function intakePoint(f){
    let peak=-Infinity,best=.8;
    const blocked=Object.keys(activeBoard).map(p=>[xOf(p),zOf(p)]);
    for(let k=0;k<115;k++){
      const d=.66+k*Math.min(12.8,f.water.len)/115;
      let rating=-.31*d;
      for(const u of [0,.21,.42,.65,.91,1.22,1.56]){
        const a=f.water.look(f.distance+d-2.14*f.grow*u);
        let space=1.6;
        for(const [x,z]of blocked)space=Math.min(space,(x-a.x)**2+(z-a.z)**2);
        const owns=sample(a.x,a.z,1);
        rating+=(u<.75?2.41:1)*clamp(space,.02,1.05)+.496*(f.i?owns:1-owns);
        rating-=.27*Math.abs(a.z-1.52);
      }
      if(rating>peak){peak=rating;best=d;}
    }
    return best;
  }
  // A petal traverses real board space. Surface rings stay on the water
  // texture, beneath grid lines, stones and the foreground vegetation.
  const petalPaper=bitmap(80,48),petalPen=petalPaper.getContext("2d");
  const blush=petalPen.createLinearGradient(0,0,72,24);
  blush.addColorStop(0,"#d1316a");blush.addColorStop(.45,"#ff96aa");blush.addColorStop(1,"#fff5de");
  petalPen.fillStyle=blush;petalPen.beginPath();petalPen.moveTo(1,24);
  petalPen.bezierCurveTo(21,15,48,-16,77,15);petalPen.lineTo(68,22);
  petalPen.bezierCurveTo(92,32,56,68,1,24);petalPen.fill();
  const petalShape=new T.PlaneGeometry(.32,.19,8,4),verts=petalShape.attributes.position;
  for(let i=0;i<verts.count;i++)verts.setZ(i,verts.getX(i)**2*1.6+verts.getY(i)**2*2);
  const petal=mesh(petalShape,new T.MeshBasicMaterial({map:texture(petalPaper),side:T.DoubleSide,
    transparent:true,alphaTest:.08,depthWrite:false,forceSinglePass:true}));
  petal.renderOrder=5;petal.visible=false;
  const landings=[[1.47,-1.54],[-2.45,1.47],[2.46,2.56],[-1.49,-3.48]];
  let pondTime=0,landing=null;
  function driftPetal(active){
    const age=pondTime%5.9;
    petal.visible=active&&art.petals&&age<4.38;
    landing=null;
    if(!petal.visible)return;
    const [x,z]=landings[Math.floor(pondTime/5.9)%landings.length];
    const air=1-clamp(age/2.47),wet=Math.max(0,age-2.47);
    const drift=.27*Math.sin(air*3.8*pi)*Math.sqrt(air);
    const span=curves(0,.43,age)*(1-curves(3.45,4.38,age));
    petal.scale.setScalar(span);
    petal.position.set(x-air*(1.26+.44*light.wind)+drift+.126*wet,
      .025+air*(2.5+.18*Math.cos(age*7))+.008*Math.sin(8*wet),
      z+.49*air*Math.cos(air*9)+.077*Math.sin(2*wet));
    petal.rotation.set(-pi/2+.88*Math.sin(13*air)*Math.sqrt(air),.51*air,age*1.25+air*4);
    if(wet>0)landing={x,z,age:wet};
  }
  function waterRings(c,projected,x,z,age,scale,color){
    if(age<0||age>=1.85)return;
    c.save();
    if(projected){
      const [a,b]=project(x,.01,z),[rx,ry]=project(x+1,.01,z),[dx,dy]=project(x,.01,z+1);
      c.transform(rx-a,ry-b,dx-a,dy-b,a,b);
    }else c.translate(x,z);
    c.strokeStyle=color;c.lineCap="round";
    for(let i=0;i<3;i++){
      const t=(age-i*.21)/1.43;
      if(t<=0||t>=1)continue;
      const r=(.053+.85*(1-(1-t)**1.67))*scale;
      c.lineWidth=.028-.015*t;c.globalAlpha=.87*(1-t)**1.38;
      const a=2.1*i+age*.56;
      c.beginPath();c.arc(0,0,r,a,a+4.1);c.stroke();
      c.beginPath();c.arc(0,0,r,a+4.47,a+5.89);c.stroke();
    }
    for(let i=0;i<5&&age<.48;i++){
      const a=i*2.42,r=scale*(.06+.65*age),size=.031*(1-age/.48);
      c.globalAlpha=.84;circle(c,r*Math.cos(a),r*Math.sin(a),size,color);
    }
    c.restore();
  }
  function surfaceDetails(c,projected){
    if(landing)waterRings(c,projected,landing.x,landing.z,landing.age,.89,"#ffefde");
    for(const f of swimmers)if(f.bubble){
      waterRings(c,projected,f.bubble.x,f.bubble.z,f.bubble.age,1.15,f.i?"#cbffff":"#ffeca5");
    }
  }
  function moveSpine(f,distant=false){
    const size=f.grow,beat=f.cycle,w=f.water,along=2.05*size;
    for(let i=0;i<backbone.length;i++){
      const u=(i-7)/120,s=f.distance-u*along,p=w.at(s,f.follow),q=w.at(s+.088,f.bend);
      const a=Math.atan2(q.z-p.z,q.x-p.x),m=fraction(s/w.len);
      const fin=(.018+.157*curves(.12,.99,u)+.102*curves(.96,1.8,u))*size;
      const side=fin*Math.sin(beat-u*5.2)+.065*Math.cos(12.566*m+beat*.31);
      const rib=backbone[i];
      rib[0]=p.x-side*Math.sin(a);
      rib[1]=.048+.031*Math.sin(beat-u*3.)+(f.lift||0)*.238*(1-curves(0,.53,u));
      rib[2]=p.z+side*Math.cos(a);
    }
    for(let j=1;j<backbone.length-1;j++){
      const prev=backbone[j-1],next=backbone[j+1],rib=backbone[j],u=(j-7)/120;
      const a=Math.atan2(next[2]-prev[2],next[0]-prev[0]);
      const x=Math.cos(a),z=Math.sin(a),roll=.229*Math.sin(beat*.64-u*1.7);
      const co=Math.cos(roll),si=Math.sin(roll);
      const width=size*1.28*(1+.11*(f.lift||0)*Math.exp(-((u-.22)**2)/.009));
      rib[3]=-z*co*width;rib[4]=si*size;rib[5]=x*co*width;
      rib[6]=z*si*size;rib[7]=co*size;rib[8]=-x*si*size;
      rib[9]=x*size;rib[10]=0;rib[11]=z*size;
    }
    for(let i=0;i<23;i++){
      const v=backbone[7+Math.round(i*8.3)];
      if(!f.body[i])f.body[i]=v3();
      f.body[i].set(v[0],.022,v[2]);
    }
    f.head.copy(f.body[0]);f.shoulder.copy(f.body[5]);f.tail.copy(f.body[15]);
    for(let k=0;k<5;k++){
      const point=f.body[k*5];passage.value[5*f.i+k].set(point.x,point.z);
    }
    const {uniforms,parts}=f.fish;
    uniforms.charge.value=f.charge;uniforms.harvest.value=1-Math.exp(-.28*f.count);
    uniforms.beat.value=beat;uniforms.fade.value=1;
    for(const part of parts)warpPart(part,beat,distant);
    (f.i?whiteBack:blackBack).value.set(f.shoulder.x,f.shoulder.z);
    swimEnergy.value.setComponent(f.i,f.charge);
  }
  // Paint narrow wakes in pond coordinates. The grid, stones and the
  // garden are all drawn after this layer, so they can occlude it.
  function drawWakes(){
    const c=ripplePen,n=ripplePaper.width,scale=n/10;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,n,n);
    c.save();c.translate(n*.5,n*.5);c.scale(scale,scale);
    c.lineCap="round";c.lineJoin="round";c.globalCompositeOperation="lighter";
    for(const f of swimmers){
      const t=f.cycle,sz=f.grow,color=f.i?"#2adadf":"#ff9c29",glint=f.i?"#cefffc":"#ffde87";
      const a=v3(),b=v3();
      for(let i=0;i<20;i+=3){
        const p=f.body[i];
        c.globalAlpha=.21+.18*f.charge;
        haze(c,p.x,p.z,sz*.865,sz*.85,color+"c7");
      }
      const along=(u,s,j)=>{
        const d=f.distance-2.05*sz*u,p=f.water.at(d,a),q=f.water.at(d+.065,b);
        const angle=Math.atan2(q.z-p.z,q.x-p.x);
        const sway=(.018+.14*curves(.12,.91,u)+.115*curves(.94,1.7,u))*Math.sin(t-5.2*u);
        const shift=sz*(sway+s*(.26+.134*Math.sin(pi*u*.76+j*.242)+.042*j+.079*Math.sin(5.41*u+j*.76+t*.437)));
        return [p.x-Math.sin(angle)*shift,p.z+Math.cos(angle)*shift];
      };
      for(const s of [-1,1])for(let j=0;j<8;j++){
        const front=.017+.059*j+.043*Math.sin(t*.86+j*9.);
        const rear=1.61+.426*Math.cos(j*3.21+t*.27)+.085*j;
        const start=along(front,s,j),end=along(rear,s,j);
        const g=c.createLinearGradient(...start,...end);
        g.addColorStop(0,color+"00");g.addColorStop(.33,j%2?glint:color);
        g.addColorStop(.61,color+"c2");g.addColorStop(1,color+"00");
        c.globalAlpha=(.175+.224*Math.cos(j*27.)**2+.21*f.charge);
        c.strokeStyle=g;c.lineWidth=j===3?.037:.013;
        c.beginPath();
        for(let i=0;i<=52;i++){
          const p=along(mix(front,rear,i/52),s,j);
          if(i)c.lineTo(...p);else c.moveTo(...p);
        }
        c.stroke();
      }
      for(let i=0;i<86;i++){
        const [x,y,v,q]=fibres[108*f.i+i],u=fraction(x+.042*t);
        const p=along(.11+1.99*u,i%2?1:-1,12*y);
        c.globalAlpha=Math.sin(pi*u)**.59*(.4+.53*q);
        const r=(.007+.028*v**4)*sz;
        circle(c,...p,r,glint);
        if(i%4===0)haze(c,...p,.127,.127,color+"a7");
      }
      for(let j=0;j<3;j++){
        const v=fraction(.247*t+j/3);
        f.water.at(f.distance-.405-1.38*v,a);
        c.globalAlpha=Math.sin(pi*v)*.34;
        c.strokeStyle=j===1?glint:color;c.lineWidth=.014;
        c.beginPath();c.arc(a.x,a.z,(.12+.858*v)*sz,.42*j+t*.04,tau-.63+t*.04);c.stroke();
      }
    }
    surfaceDetails(c,false);
    c.restore();goldLines.needsUpdate=true;
  }
  function prepareSchool(now,meal,distant=false){
    const dt=previousSwim<0||!allowMotion||mode==="demo"&&demoPaused?0:clamp((now-previousSwim)*.001,0,.062);
    const firstFrame=previousSwim<0;
    previousSwim=now;
    const active=allowMotion&&["play","demo","review","study"].includes(mode);
    if(active)pondTime+=dt;
    driftPetal(active);
    for(const f of swimmers){
      // Keep the HUD glow flag boolean. An undefined toggle force flips it every frame.
      const taking=meal?.side===f.side;
      let acc=0,hit=0,intake=0,display=f.total;
      const phase=(pondTime+8+5.5*f.i)%11;
      const breathe=active&&!meal&&phase<2.38;
      f.lift=breathe?curves(0,.52,phase)*(1-curves(.85,1.69,phase)):0;
      const speed=(1.041+.31*Math.sin(f.cycle*.234+f.i))*art.swim*.01*(1-.83*f.lift);
      if(taking&&allowMotion){
        const {t,events}=meal;
        let absorbed=0;
        for(const e of events){
          if(t>=e.arrival)absorbed++;
          const passed=t-e.arrival;
          acc+=curves(-.02,.19,passed);
          hit+=curves(-.116,.03,passed)*(1-curves(.051,.457,passed));
        }
        const first=events[0].arrival,last=events.at(-1).arrival;
        f.count=f.total-events.length+acc;
        display=f.total-events.length+absorbed;
        const lunge=clamp((t+.151)/(first+.027));
        intake=curves(.075,.846,t)*(1-curves(last,last+.57,t));
        const progress=squash(lunge);
        f.distance=meal.origin+meal.length*progress+.264*Math.max(0,t-first+.124)+.469*Math.max(0,t-last);
        f.cycle=meal.beat+5.42*(t+.24)+progress*4.87;
        f.charge=clamp(.235*intake+.735*hit);
      }else{
        f.charge=0;f.count=f.total;
        if(allowMotion){
          f.distance+=dt*speed;f.cycle+=dt*(3.37+speed*.83);
        }
      }
      const target=fishSize(f,f.count)+clamp(hit)*.055;
      f.grow=firstFrame||!allowMotion?target:mix(f.grow,target,1-Math.exp(-dt*(taking?14:5)));
      displayHarvest(f,display,taking&&f.charge>.12);
      moveSpine(f,distant);
      if(!breathe||phase<.52)f.bubble=null;
      else{
        // Pin the ripple to the point where the mouth broke the surface.
        f.bubble??={x:f.head.x,z:f.head.z};
        f.bubble.age=phase-.52;
      }
    }
    lakeOpacity.value=(1-.39*insight.value)*art.carpLight*.01;
    swimVeil.value=meal?curves(-.107,.312,meal.t)*(1-curves(meal.duration-.742,meal.duration,meal.t)):0;
    if(gl){
      // Keep the fish and plant openings in step. Only the trailing wakes
      // can lag a frame on a still, distant board.
      if(firstFrame)wakeCadence.reset();
      if(wakeCadence.due(now,distant?15:60))drawWakes();
      gl.setRenderTarget(schoolLayer);
      gl.clear(true,true,true);
      gl.render(pond,waterCam);
      gl.setRenderTarget(null);
    }
  }
  function fishInInk(c){
    for(const f of swimmers){
      const p=project(f.shoulder.x,0,f.shoulder.z),h=boardHeight;
      c.save();c.globalAlpha=.84*lakeOpacity.value;
      haze(c,...p,.18*h,.139*h,"#0143559d");
      haze(c,...p,.135*h,.092*h,f.i?"#17f4f676":"#efb24f84");
      brushCarp(c,f.fish,{size:f.grow,white:!!f.i,opacity:.95*lakeOpacity.value});
      c.restore();
    }
  }
  // Folded scales, each with a curved lip, radial rays and growth rings.
  const fanShape=new T.PlaneGeometry(2,2,14,10);
  const fanPoints=fanShape.attributes.position;
  for(let i=0;i<fanPoints.count;i++){
    const u=fanPoints.getX(i),v=fanPoints.getY(i)*.5+.5;
    const a=u*.862,r=.295+v*1.61+.028*Math.sin(15.*u)*v*v;
    fanPoints.setXYZ(i,Math.sin(a)*r*.694,r*Math.cos(a)-.946,.28*v*v*(1-u*u)+.016*Math.cos(20*u));
  }
  fanShape.computeVertexNormals();
  const fanMaterial=new T.ShaderMaterial({
    uniforms:{pearl:{value:0},beat:time},side:T.DoubleSide,
    vertexShader:`
      varying vec2 vUv;varying vec3 nor;
      void main(){
        vUv=uv;nor=normalMatrix*mat3(instanceMatrix)*normal;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vUv;varying vec3 nor;
      uniform float pearl,beat;
      void main(){
        vec3 n=normalize(nor);
        float u=2.*vUv.x-1.,v=vUv.y;
        float edge=min(1.-v,.55*(1.-abs(u)));
        float fine=pow(.5+.5*cos(42.*v+1.71*u),5.);
        float seam=pow(.5+.5*cos(58.*u),6.);
        float spec=pow(abs(dot(n,normalize(vec3(-.43,.39,.86)))),9.);
        float light=abs(dot(n,normalize(vec3(.16,.57,.758))));
        vec3 dark=mix(vec3(.275,.104,.037),vec3(.018,.24,.34),pearl);
        vec3 tone=mix(vec3(1.,.66,.166),vec3(.31,.934,.94),pearl);
        vec3 lip=mix(vec3(1.,.954,.69),vec3(.935,1.,1.),pearl);
        vec3 base=mix(dark,tone,.07+.52*light+.22*v+.22*seam+.19*fine);
        base+=lip*(1.26*spec+.242*fine+.21*seam);
        base=mix(base,lip,1.-smoothstep(.035,.109,edge));
        gl_FragColor=vec4(base,1.);
      }`
  });
  const finsBatch=new T.InstancedMesh(fanShape,fanMaterial,224);
  finsBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  finsBatch.frustumCulled=false;finsBatch.visible=false;room.add(finsBatch);
  const modelScale=new T.Object3D();
  function collectScales(move){
    const side=move.side,f=swimmers[+(side==="W")];
    const rnd=seed(81125+23*steps.length+101*(xOf(move.p)+4));
    const n=move.removed.length,events=[],pieces=[];
    const step=Math.min(.185,.97/Math.max(1,n-1));
    const count=Math.min(24,Math.floor(208/n));
    for(const [i,p]of move.removed.entries()){
      const start=.057+Math.min(.338,i*.066);
      const arrival=1.166+i*step;
      const x=xOf(p),z=zOf(p);
      events.push({p,x,z,start,arrival,cracked:false,absorbed:false});
      for(let j=0;j<count;j++){
        const a=tau*((j+.56*rnd())/count)+i;
        const exterior=(j%4===0),r=.93+1.24*rnd()+(exterior?.694:0);
        const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
        const launch=start+.028+.125*rnd(),end=arrival-.178+.255*rnd();
        pieces.push({
          launch,end,x,z,dx,dz,a,high:(exterior?3.8:2.33)+1.43*rnd(),turn:rnd()-.5,
          size:exterior?.198+.114*rnd():.056+.121*rnd(),index:i,ray:j,
          rib:2+Math.floor(rnd()*8),spin:.48+rnd()*1.43,angle:0,rad:0,
          anchor:v3(),trail:Array.from({length:10},()=>v3()),v:0
        });
      }
    }
    return {side,f,origin:f.distance,beat:f.cycle,length:intakePoint(f),
      events,pieces,t:-.236,duration:events.at(-1).arrival+.964,phase:"",follow:true};
  }
  function scalePath(j,f,v,out){
    const h=f.body[j.rib],u=1-v;
    const curl=Math.sin(pi*v),swing=j.turn*3.26*Math.sin(pi*2*v)*curl;
    const dx=h.x-j.x,dz=h.z-j.z;
    const length=Math.max(.1,Math.hypot(dx,dz)),along=v*v*(3-2*v);
    out.set(j.x+dx*along+2.73*v*u*u*j.dx-dz*swing/length,
      mix(.363,.031,v)+j.high*v*u*(2.15+1.49*u)+.353*Math.sin(2*pi*v)*curl,
      j.z+dz*along+2.73*v*u*u*j.dz+dx*swing/length);
    return out;
  }
  function bendScales(meal){
    finsBatch.visible=false;finsBatch.count=0;
    if(!meal||meal.t<0||!allowMotion)return;
    const {t,pieces,f}=meal;
    fanMaterial.uniforms.pearl.value=f.i;
    for(const j of pieces){
      const v=j.v=(t-j.launch)/(j.end-j.launch);
      j.rad=0;
      if(v<=0||v>=1.009)continue;
      const p=scalePath(j,f,v,j.anchor);
      const r=j.rad=j.size*(.37+.63*curves(0,.161,v))*(1-curves(.75,1.011,v));
      if(r<=.0002)continue;
      j.angle=j.a+tau*j.spin*v;
      for(let k=0;k<10;k++)scalePath(j,f,Math.max(.0,v-k*.0117),j.trail[k]);
      if(!gl)continue;
      modelScale.position.copy(p);modelScale.scale.set(r*.839,r*1.191,r);
      modelScale.quaternion.copy(cam.quaternion);
      modelScale.rotateZ(j.angle);modelScale.rotateX(1.048*Math.sin(10*v+j.spin*8.));
      modelScale.rotateY(v*6.87+j.turn*3.);modelScale.updateMatrix();
      finsBatch.setMatrixAt(finsBatch.count++,modelScale.matrix);
    }
    finsBatch.instanceMatrix.needsUpdate=true;finsBatch.visible=finsBatch.count>0;
  }
  function ringAt(c,x,z,y,radius,color,thickness,alpha,clock=0){
    if(radius<.006||alpha<.016)return;
    c.globalAlpha=clamp(alpha);c.strokeStyle=color;c.lineWidth=thickness;
    c.beginPath();
    for(let i=0;i<=66;i++){
      const a=tau*i/66,d=radius*(1+.019*Math.sin(a*9+clock));
      const p=project(x+d*Math.cos(a),y,z+d*Math.sin(a));
      if(i)c.lineTo(...p);else c.moveTo(...p);
    }
    c.stroke();
  }
  function shimmerAt(c,x,y,size,color,alpha){
    c.globalAlpha=clamp(alpha);
    haze(c,x,y,size*2.05,size*2.05,color+"b3");
    stroke(c,x-2.67*size,y,x+2.67*size,y,"#fffed2",.163*size);
    stroke(c,x,y-1.21*size,x,y+1.21*size,"#fffed2",.20*size);
    circle(c,x,y,size*.351,"#fffcec");
  }
  function breakLight(c,meal,unit){
    const {t,events,f}=meal,bright=f.i?"#c5fffe":"#ffe4a5",color=f.i?"#64effe":"#ffb039";
    for(const [i,e] of events.entries()){
      const v=t-e.start;
      if(v<-.051||v>.721)continue;
      const [x,y]=project(e.x,.43,e.z);
      const surge=curves(-.056,.027,v)*(1-curves(.04,.253,v));
      const flash=clamp(1-v/.296);
      c.globalAlpha=surge*.74;
      haze(c,x,y,unit*.937,unit*.89,color+"ef");
      haze(c,x,y,unit*2.12,unit*.076,bright+"d8");
      shimmerAt(c,x,y,unit*.273,bright,surge);
      if(v<.156){
        c.strokeStyle=bright;c.lineWidth=Math.max(1,unit*.037);
        for(let j=0;j<6;j++){
          const a=j*1.047+i*3.343;
          c.globalAlpha=flash;c.beginPath();c.moveTo(x,y);
          for(let k=1;k<=4;k++){
            const b=a+.269*Math.cos(i+j*k*7.8);
            c.lineTo(x+Math.cos(b)*unit*.1*k,y+.75*Math.sin(b)*unit*.1*k);
          }
          c.stroke();
        }
      }
      if(v<0)continue;
      for(const lag of [0,.094]){
        const progress=clamp((v-lag)/.501);
        ringAt(c,e.x,e.z,.038,.32+1.32*ease(progress),lag?bright:color,unit*.028,.64*(1-progress),t*19);
      }
      for(let j=0;j<32;j++){
        const [a,b,r,k]=fibres[(j+53*i)%224],ad=a*tau,life=clamp(v/(.32+b*.408));
        if(life>=1)continue;
        const reach=(.75+2.71*k)*life,vel=1.51+4.19*r;
        const [px,py]=project(e.x+reach*Math.cos(ad),.388+vel*life*(1-life),e.z+reach*Math.sin(ad));
        c.globalAlpha=(1-life)*(.53+.45*b);
        circle(c,px,py,unit*(.011+.033*k),j%2===0?bright:color);
      }
    }
  }
  function lightFlight(c,meal,unit){
    const {t,pieces,f}=meal;
    const tone=f.i?"#37dfef":"#f1a134",bright=f.i?"#e6ffff":"#fff3c8";
    c.lineJoin="round";c.lineCap="round";
    for(const j of pieces){
      if(j.rad<.001)continue;
      const world=j.anchor,[x,y]=project(world.x,world.y,world.z),r=j.rad*unit;
      const p=j.trail.at(-1),xy=project(p.x,p.y,p.z);
      const flare=curves(0,.12,j.v)*(1-curves(.906,1,j.v));
      const grad=c.createLinearGradient(x,y,...xy);
      grad.addColorStop(0,bright);grad.addColorStop(.34,tone+"df");grad.addColorStop(1,tone+"00");
      c.globalAlpha=.77*flare;c.strokeStyle=grad;c.lineWidth=Math.max(.56,r*.241);
      c.beginPath();
      for(const [k,v]of j.trail.entries()){
        const q=project(v.x,v.y,v.z);
        if(k)c.lineTo(...q);else c.moveTo(...q);
      }
      c.stroke();
      c.globalAlpha=flare*.41;
      haze(c,x,y,r*2.58,r*2.58,tone+"cb");
      if(!gl){
        c.save();c.translate(x,y);c.rotate(j.angle);c.scale(.41+.62*Math.abs(Math.sin(j.v*7+j.spin)),1);
        c.beginPath();c.moveTo(0,r);c.lineTo(-r,-r*.5);c.quadraticCurveTo(0,-r*1.59,r,-r*.5);
        c.closePath();c.fillStyle=tone;c.globalAlpha=.98;c.fill();
        c.strokeStyle=bright;c.lineWidth=Math.max(.72,r*.157);c.stroke();
        stroke(c,0,r,0,-r*.8,bright,.82);c.restore();
      }
      if(j.ray%4===0){
        const shine=Math.sin(j.spin*7+t*7.56)**6;
        shimmerAt(c,x,y,r*.635,bright,shine*flare);
      }
    }
  }
  function drinkLight(c,meal,unit){
    const {t,events,f}=meal;
    const tone=f.i?"#44e2ff":"#ffa824",edge=f.i?"#c8ffff":"#ffe49c";
    for(const [i,e]of events.entries()){
      const progress=clamp((t-e.arrival+.104)/.723);
      if(progress===0||progress===1)continue;
      const p=f.body[4+i%4],[x,y]=project(p.x,.055,p.z);
      const surge=curves(0,.19,progress)*(1-curves(.25,.94,progress));
      c.globalAlpha=surge*.467;
      haze(c,x,y,unit*.99,unit*.564,tone+"ce");
      haze(c,x,y,unit*1.652,unit*.042,edge+"ed");
      shimmerAt(c,x,y,unit*.205,tone,surge*.69);
      const radius=.26+ease(progress)*(i===events.length-1?2.13:1.145);
      ringAt(c,p.x,p.z,.012,radius,edge,unit*.021,(1-progress)*.85,16*t+i);
      for(let n=0;n<16;n++){
        const [a,b,d,h]=fibres[(n+7*i)%231];
        const q=progress*tau*.17+a*tau,dist=radius*d;
        const [sx,sy]=project(p.x+Math.cos(q)*dist,.083+Math.sin(progress*pi)*h*.93,p.z+Math.sin(q)*dist);
        c.globalAlpha=surge*.845;
        circle(c,sx,sy,unit*(.015+.024*b),n%2?edge:tone);
      }
    }
  }
  function paintedSpray(meal){
    const c=pen;
    c.clearRect(0,0,boardWidth,boardHeight);
    if(!meal||!allowMotion)return;
    const l=project(0,0,0),r=project(1,0,0),unit=Math.hypot(l[0]-r[0],l[1]-r[1]);
    c.save();c.globalCompositeOperation="lighter";
    breakLight(c,meal,unit);lightFlight(c,meal,unit);drinkLight(c,meal,unit);c.restore();
  }
  const presets={slant:[.174,.825,1.075],above:[0,1.55,1.158],near:[.217,.894,2.95],detail:[-.124,.981,5.71]};
  function placeCamera(motion=0,paper=null,fit=0) {
    const small=boardWidth<=580||boardWidth<boardHeight*1.14;
    const meal=manual?.meal;
    const track=meal&&meal.follow&&allowMotion?curves(-.23,.658,meal.t)*(1-curves(meal.duration-.712,meal.duration,meal.t)):0;
    const target=track?curves(.30,meal.events[0].arrival+.161,meal.t):0;
    const a=yaw+motion*.009-.136*track;
    const closeAmt=squash(clamp((magnify-1.28)/1.6))*(1-track), macro=squash(clamp((magnify-2.95)/2.76))*(1-track);
    const centerT=allowMotion?squash(clamp((performance.now()*.001-pairCenter.at)/.58)):1;
    pairCenter.x=mix(pairCenter.fromX,pairCenter.toX,centerT);
    pairCenter.z=mix(pairCenter.fromZ,pairCenter.toZ,centerT);
    scaleOfView.value=.5*(closeAmt+macro);
    const dx=pairCenter.x*macro-(tour?.focus||0)*.76+(track?track*mix(xOf(manual.move.p)*.6,meal.f.shoulder.x*.676,target):0);
    const dz=-.08*closeAmt+(.093+pairCenter.z)*macro+(track?track*mix(zOf(manual.move.p)*.6,meal.f.shoulder.z*.752,target):0);
    const radius=boardDistance;
    const rise=mix(pitch,.918,.58*track);
    const y=Math.sin(rise)*radius,dist=Math.cos(rise)*radius;
    cam.position.set(Math.sin(a)*dist+dx,y,Math.cos(a)*dist+dz);
    cam.lookAt(dx,.23*closeAmt+.36*track*(1-target),dz);
    cam.aspect=boardWidth/boardHeight;
    const frameHeight=small?Math.max(15.63/cam.aspect,15.43):13.39;
    const localZoom=1+insight.value*(small?.132:.183)*(1-clamp((magnify-1)*2.15))*(1.-.53*clamp(2*(pitch-1)));
    const zoom=mix(magnify*localZoom,small?1.615:1.524,track);
    if(gl&&mode!=="ending")useStoneLevel(Rendering.stoneDetail(zoom,stoneLevel));
    cam.zoom=2*radius*Math.tan(cam.fov*Math.PI/360)*zoom*(1+motion*.017)/frameHeight;
    const targetGrid=paper&&Cinema.frame(paper.grid,boardWidth,boardHeight,radius,cam.fov);
    if(targetGrid)cam.zoom=mix(cam.zoom,targetGrid.zoom,fit);
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    const offset=(1-clamp((pitch-.93)*1.9))*(1-clamp((magnify-1)*3.3));
    cam.projectionMatrix.elements[8]-=(small?0:.054)*offset*(1-insight.value);
    cam.projectionMatrix.elements[9]+=(small?.057:.009)*offset;
    if(targetGrid){
      const m=cam.projectionMatrix.elements;
      m[8]=mix(m[8],targetGrid.offsetX,fit);
      m[9]=mix(m[9],targetGrid.offsetY,fit);
    }
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    landscape.style.transform="translate3d("+(-yaw*2.4)+"%,"+((pitch-.80)*.8)+"%,0)";
    particleScale.value=clamp(boardWidth/830,.55,1.18)*sceneRatio();
    root.classList.toggle("magnified",magnify>1.24||track>.36);
    root.classList.toggle("high",pitch>1.24||view==="custom"&&(Math.abs(yaw)>.32||pitch>.91));
  }
  function project(x,y,z) {
    const p=v3(x,y,z).project(cam);
    return [(1+p.x)*boardWidth/2,(1-p.y)*boardHeight/2];
  }
  const backing=bitmap(1,1);
  const openPixels=bitmap(1,1),waterLayer=bitmap(1,1);
  // While moving, paint the fine lines and coordinate labels at display
  // resolution, using the same projection and plant mask as the stones.
  function drawMovingGrid(c){
    c.save();
    c.lineWidth=Math.max(.85,boardHeight*cam.zoom*.00165);
    c.lineCap="round";
    function inkAt(x,z){
      const sun=squash(clamp((fieldAt(x,z)/255+.067)/.129));
      return "rgb("+mix(237,15,sun)+","+mix(208,15,sun)+","+mix(139,15,sun)+")";
    }
    function line(x,z,dx,dz){
      const a=project(x,0,z),b=project(x+8*dx,0,z+8*dz);
      const gradient=c.createLinearGradient(...a,...b);
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let i=0;i<=32;i++){
        const u=x+dx*i/4,v=z+dz*i/4,[px,py]=project(u,0,v);
        gradient.addColorStop(clamp(Math.hypot(px-a[0],py-a[1])/length),inkAt(u,v));
      }
      c.strokeStyle=gradient;
      c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
    }
    function label(x,z){
      const [a,b]=project(x,0,z),[u,v]=project(x+.1,0,z),[p,q]=project(x,0,z+.1);
      c.save();
      c.transform((u-a)*10,(v-b)*10,(p-a)*10,(q-b)*10,a,b);
      c.drawImage(inkNames.image,(x+5)*153.6-32,(z+5)*153.6-32,64,64,-32/153.6,-32/153.6,64/153.6,64/153.6);
      c.restore();
    }
    for(let i=-4;i<=4;i++){
      line(i,-4,0,1);line(-4,i,1,0);
      label(i,4.30);label(-4.27,i);
    }
    for(const [x,z] of [[0,0],[-2,-2],[-2,2],[2,-2],[2,2]]){
      c.fillStyle=inkAt(x,z);c.beginPath();
      for(let i=0;i<=16;i++)c.lineTo(...project(x+.077*Math.cos(tau*i/16),0,z+.077*Math.sin(tau*i/16)));
      c.fill();
    }
    c.restore();
  }
  function flowBehindFoliage(c,moving){
    const w=drawing.canvas.width,h=drawing.canvas.height;
    if(waterLayer.width!==w || waterLayer.height!==h){waterLayer.width=w;waterLayer.height=h;}
    const ink=waterLayer.getContext("2d");
    ink.setTransform(1,0,0,1,0,0);
    ink.globalCompositeOperation="source-over";
    ink.clearRect(0,0,w,h);
    ink.save();
    ink.scale(w/boardWidth,h/boardHeight);
    if(moving)drawMovingGrid(ink);
    fishInInk(ink);surfaceDetails(ink,true);
    ink.save();ink.globalAlpha=.29*Math.cos(pitch);
    for(const [i,p] of Go.points.entries()){
      if(!mirrorCells[i])continue;
      const x=xOf(p),z=zOf(p),[cx,cy]=project(x,-.19,z);
      const [rx,ry]=project(x+.47,-.19,z);
      const r=Math.hypot(rx-cx,ry-cy),h=r*(.38+.61*Math.sin(pitch));
      const shift=.018*r*Math.sin(4*waterTime.value+x*3+z);
      ink.drawImage(mirrorInk,mirrorCells[i]===255?256:0,0,256,256,cx-r+shift,cy-h,2*r,2*h);
    }
    ink.restore();
    if(sightWave.value>0){
      const r=7.35*sightWave.value,opacity=Math.sin(pi*sightWave.value);
      ink.save();
      ringAt(ink,0,0,.01,r,"#8affd6",10,.20*opacity);
      ringAt(ink,0,0,.01,r,"#fff1a9",2.2,.9*opacity);
      ringAt(ink,0,0,.01,r-.28,"#b8ffef",1.2,.55*opacity);
      ink.restore();
    }
    if(giltPower.value>0)drawCurrentsOnCanvas(ink);
    if(contact)paintContact(ink);
    ink.restore();
    ink.globalCompositeOperation="destination-in";
    ink.drawImage(openPixels,0,0,w,h);
    c.drawImage(waterLayer,0,0,boardWidth,boardHeight);
  }
  let oldAngle="",terrainData=null,refinement=null,previewTerrain=false;
  // Camera motion changes the projection, not the garden in world space.
  // Only rebuild the vertices and triangle colours when the season changes.
  let cpuGarden=null;
  function gardenModel(){
    const attr=landscapeGeo.attributes;
    const geo=attr.position.array,ss=attr.spring.array,aa=attr.autumn.array,move=attr.movement.array;
    const key=[revision,changeRate.value,grassHeight.value].join("|");
    if(cpuGarden?.key===key)return cpuGarden;
    cpuGarden??={world:new Float32Array(geo.length),xy:new Float32Array(geo.length),
      colors:new Uint8ClampedArray(geo.length/3)};
    const {world,colors}=cpuGarden;
    cpuGarden.key=key;
    for(let i=0;i<geo.length;i+=3){
      const at=i/3*4,behavior=homes[at+3];
      let x=geo[i],z=geo[i+2],y=geo[i+1];
      const sunAmount=sample(behavior?homes[at]:x,behavior?homes[at+2]:z);
      if(behavior){
        const scale=squash(clamp(((behavior>0?sunAmount:1-sunAmount)-.32)/.36));
        x=mix(homes[at],x,scale);y=mix(homes[at+1],y,scale);z=mix(homes[at+2],z,scale);
      }
      if(y>0&&move[i])y*=grassHeight.value*(1.08-.49*sunAmount);
      world[i]=x;world[i+1]=y;world[i+2]=z;
    }
    for(let n=0;n<geo.length;n+=9){
      const haze=clamp((-(geo[n+1]+geo[n+4]+geo[n+7])/3-.64)*.48);
      const ratio=squash(clamp((sample(geo[n],geo[n+2])-.32)/.36));
      colors[n/3]=255*mix(mix(aa[n],ss[n],ratio),mix(.12,.89,ratio),haze);
      colors[n/3+1]=255*mix(mix(aa[n+1],ss[n+1],ratio),mix(.275,.92,ratio),haze);
      colors[n/3+2]=255*mix(mix(aa[n+2],ss[n+2],ratio),mix(.35,.81,ratio),haze);
    }
    return cpuGarden;
  }
  // At most one moving and one settled set, also across viewport changes.
  const terrainBuffers=[null,null];
  function* cpuIsland(w,h,greenness,frost,moving,incremental=false){
    const ctx=backing.getContext("2d");
    const dry=1-greenness-frost;
    const slot=+moving;
    const prior=terrainBuffers[slot]?.output;
    if(prior?.width!==w||prior.height!==h){
      terrainBuffers[slot]={output:ctx.createImageData(w,h),matte:ctx.createImageData(w,h),depths:new Float32Array(w*h)};
    }
    const {output,matte,depths}=terrainBuffers[slot],pixels=output.data;
    pixels.fill(0);matte.data.fill(0);depths.fill(100);
    const blend=(g,a,b)=>g*greenness+a*dry+b*frost;
    const matrix=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    const m=matrix.elements;
    const inv=matrix.clone().invert().elements;
    if(!terrainData)terrainData=[forkMap.image,noiseImage,inkNames.image].map(img=>img.getContext("2d").getImageData(0,0,img.width,img.height).data);
    const [water,natural,letters]=terrainData;
    const eye=cam.position;
    const elev=eye.y;
    const bright=blend(1.04,1.02,.87);
    let deadline=performance.now()+11;
    for(let j=0;j<h;j++){
      if(incremental&&j%16===0&&performance.now()>=deadline){
        yield;
        deadline=performance.now()+11;
      }
      const sy=1-2*(j+.5)/h;
      for(let i=0;i<w;i++){
        const sx=2*(i+.5)/w-1;
        const iw=inv[3]*sx+inv[7]*sy+inv[11]+inv[15];
        const U=inv[0]*sx+inv[4]*sy+inv[8]+inv[12]-eye.x*iw;
        const B=inv[1]*sx+inv[5]*sy+inv[9]+inv[13]-elev*iw;
        const C=inv[2]*sx+inv[6]*sy+inv[10]+inv[14]-eye.z*iw;
        const x=eye.x-elev*U/B,z=eye.z-elev*C/B;
        if(Math.abs(x)>=5||Math.abs(z)>=5) continue;
        const k=i+j*w;
        depths[k]=m[3]*x+m[11]*z+m[15];
        const uv=((Math.floor(x*71)&255)+256*(Math.floor(z*71)&255))*4;
        const q=natural[uv]/255-.5;
        let dist=water[4*(Math.floor((5-z)*51.2)*512+Math.floor((x+5)*51.2))]/85+q*.21;
        const fieldValue=fieldAt(x,z)/255+.5+.047*q;
        const day=squash(clamp((fieldValue-.433)/.129));
        const wet=clamp((.04+greenness+frost*.92-dist)*12+.55);
        const glint=natural[uv+1]/255;
        const grain=q*.42+.88+natural[uv+2]/1590;
        const bank=clamp(3.67-dist*2.65);
        let r=blend(162+bank*69,239,188)*grain,g=blend(193+13*bank,164-17*bank,219)*grain,b=blend(96+44*bank,82,244)*grain;
        const waterL=dist*66+glint*27;
        r=mix(r,blend(7,14,40)+waterL,wet);
        g=mix(g,blend(119,101,97)+waterL*1.14,wet);
        b=mix(b,blend(117,103,158)+waterL,wet);
        const glimmer=Math.abs(fieldValue-.5)<.046?69:0;
        r=mix(38*grain+glimmer,r,day);g=mix(82*grain+glimmer,g,day);b=mix(76*grain+glimmer*.35,b,day);
        const shore=Math.abs(.04+greenness+frost*.92-dist)<.042?day*48:0;
        const p=k*4;
        pixels[p+3]=255;matte.data[p+3]=255;
        if(moving){
          pixels[p]=bright*(r+shore);pixels[p+1]=bright*(g+shore);pixels[p+2]=bright*(b+shore);
          continue;
        }
        let alpha=0;
        const close=Math.max(Math.abs(x),Math.abs(z));
        const inked=drawGrid.value===1?1:clamp(1.8*(drawGrid.value*7.1-.316-Math.sqrt(x*x+z*z)));
        if(close<4.015&&inked>0){
          const edge=Math.min(Math.abs(x-Math.round(x)),Math.abs(z-Math.round(z)));
          alpha=clamp((.023-edge)*34+.26);
          if(Math.min(x*x+z*z,(Math.abs(x)-2)**2+(Math.abs(z)-2)**2)<.006)alpha=1;
        }
        const mark=4*(Math.floor((5+z)*153.6)*1536+Math.floor((5+x)*153.6));
        const label=letters[mark+3]*inked/255,line=alpha*inked;
        pixels[p]=mix(mix(bright*(r+shore),mix(237,15,day),line),letters[mark],label);
        pixels[p+1]=mix(mix(bright*(g+shore),mix(208,15,day),line),letters[mark+1],label);
        pixels[p+2]=mix(mix(bright*(b+shore),mix(139,15,day),line),letters[mark+2],label);
      }
    }
    if(incremental&&performance.now()+6>=deadline){
      yield;
      deadline=performance.now()+11;
    }
    const {world,xy,colors}=gardenModel();
    for(let i=0;i<world.length;i+=3){
      if(incremental&&i%49152===0&&performance.now()>=deadline){
        yield;
        deadline=performance.now()+11;
      }
      const x=world[i],y=world[i+1],z=world[i+2];
      const depth=m[3]*x+m[7]*y+m[11]*z+m[15];
      xy[i]=(.5+.5*(x*m[0]+y*m[4]+z*m[8]+m[12])/depth)*w;
      xy[i+1]=(.5-.5*(x*m[1]+y*m[5]+z*m[9]+m[13])/depth)*h;
      xy[i+2]=depth;
    }
    for(let n=0;n<world.length;n+=9){
      if(incremental&&n%18432===0&&performance.now()>=deadline){
        yield;
        deadline=performance.now()+11;
      }
      const x0=xy[n],y0=xy[n+1],x1=xy[n+3],y1=xy[n+4],x2=xy[n+6],y2=xy[n+7];
      const l=Math.max(0,Math.floor(Math.min(x0,x1,x2))),r=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2)));
      const t=Math.max(0,Math.floor(Math.min(y0,y1,y2))),b=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));
      const u=x1-x0,v=y1-y0,e=x2-x0,f=y2-y0,den=u*f-v*e;
      if(Math.abs(den)<.18||l>r||t>b)continue;
      const R=colors[n/3],G=colors[n/3+1],B=colors[n/3+2];
      for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
        const X=i-x0+.5,Y=j-y0+.5;
        const a=(X*f-e*Y)/den,c=(u*Y-X*v)/den;
        if(a<0||c<0||a+c>1)continue;
        const k=i+j*w;
        const depth=xy[n+2]+a*(xy[n+5]-xy[n+2])+c*(xy[n+8]-xy[n+2]);
        if(depth>depths[k])continue;
        depths[k]=depth;
        matte.data[k*4+3]=0;
        const p=k*4;
        pixels[p]=R;pixels[p+1]=G;pixels[p+2]=B;pixels[p+3]=255;
      }
    }
    // Commit colour and occlusion together, only after all rows are ready.
    if(backing.width!==w||backing.height!==h){
      backing.width=openPixels.width=w;backing.height=openPixels.height=h;
    }
    ctx.putImageData(output,0,0);
    openPixels.getContext("2d").putImageData(matte,0,0);
  }
  function paintWithoutGL(c,t){
    const w=season.value.x,ice=season.value.y;
    const canPreview=film.done&&drawGrid.value===1&&mode!=="ending";
    const moving=canPreview&&!!(gestures.rotating||gestures.moving||shot||manual||focusTween||changing);
    const state=[boardWidth,boardHeight,revision,bedsKey,Math.round(changeRate.value*9),art.height,drawGrid.value,
      ...cam.matrixWorldInverse.elements,cam.zoom,cam.projectionMatrix.elements[8],cam.projectionMatrix.elements[9]].join("|");
    const terrain=(preview,gradual=false)=>{
      const scale=!film.done&&film.running?Math.min(.93,581/boardWidth):
        Rendering.terrainScale(boardWidth,boardHeight,preview,detail());
      return cpuIsland(Math.max(1,Math.round(boardWidth*scale)),Math.max(1,Math.round(boardHeight*scale)),w,ice,preview,gradual);
    };
    if(state!==oldAngle){
      // Never finish a high-resolution frame for an obsolete camera or move.
      oldAngle=state;refinement=null;
      previewTerrain=canPreview&&(moving||previewTerrain);
      terrain(previewTerrain).next();
      if(previewTerrain&&!moving)requestDraw();
    }else if(previewTerrain&&!moving){
      // Keep the aligned preview playable while refining the stationary view.
      refinement??=terrain(false,true);
      if(refinement.next().done){previewTerrain=false;refinement=null;}
      else requestDraw();
    }
    c.drawImage(backing,0,0,boardWidth,boardHeight);
    c.save();c.globalCompositeOperation="source-atop";
    const wash=c.createLinearGradient(0,boardHeight,boardWidth,0);
    wash.addColorStop(0,"rgba(9,42,90,"+(.21*light.storm+.11*light.dawn)+")");
    wash.addColorStop(1,"rgba(255,147,41,"+(.28*light.dusk+.085*light.beams)+")");
    c.fillStyle=wash;c.fillRect(0,0,boardWidth,boardHeight);c.restore();
    for(const [a,spread] of [[frontLeft,1.71],[frontRight,1.3]]){
      for(let j=0;j<31;j++){
        const dx=(j/30-.5)*spread*(.34+.66*sample(a,5));
        const start=project(a+dx,0,4.97),mid=project(a+dx,-.39,5.53),end=project(a+dx,-3.73+.36*Math.sin(j*1.93+waterTime.value*(1-ice)),5.93);
        const flow=c.createLinearGradient(...start,...end);
        flow.addColorStop(0,ice>.6?"#85bced":"#5fcbb6");flow.addColorStop(.34,j%3?"#d6fff6eb":"#86cded");flow.addColorStop(1,"#fafbf400");
        c.strokeStyle=flow;c.lineWidth=Math.max(1.1,boardWidth*.005*spread);
        c.beginPath();c.moveTo(...start);c.quadraticCurveTo(...mid,...end);c.stroke();
      }
    }
    for(const {puff} of plumes){
      const {x,y,z}=puff.position;
      const [cx,cy]=project(x,y,z),[rx,ry]=project(x,y+puff.scale.y,z);
      const r=Math.hypot(rx-cx,ry-cy);
      if(r>.1)haze(c,cx,cy,r*1.27,r*.7,light.dusk>.43?"#ffe2bf6b":"#e1ffff6b");
    }
    flowBehindFoliage(c,previewTerrain);
    if(petal.visible){
      const {x,y,z}=petal.position,[cx,cy]=project(x,y,z),[rx,ry]=project(x+.32,y,z);
      const w=petal.scale.x*Math.hypot(rx-cx,ry-cy);
      c.save();c.translate(cx,cy);c.rotate(-petal.rotation.z);
      c.scale(1,.32+.68*Math.abs(Math.sin(petal.rotation.x)));
      c.drawImage(petalPaper,-w/2,-w*.3,w,w*.6);c.restore();
    }
    if(preview.visible){
      const {x,y,z}=preview.position;
      const [cx,cy]=project(x,y,z),[sx,sy]=project(x+.04,.01,z+.07);
      const [rx,ry]=project(x+.47,y,z),r=Math.hypot(rx-cx,ry-cy);
      const h=r*(.31+.69*Math.sin(pitch));
      c.save();haze(c,sx,sy,r*1.32,h*1.28,"#160d0799");
      c.globalAlpha=.56;c.drawImage(stones(finish)[toPlay()].icon,cx-r,cy-h,2*r,2*h);c.restore();
    }
    const ordered=Array.from(arenaPieces.entries()).filter(([,s])=>s.body.visible)
      .sort((a,b)=>project(xOf(a[0]),0,zOf(a[0]))[1]-project(xOf(b[0]),0,zOf(b[0]))[1]);
    for(const [p,{body}] of ordered) {
      const [x,y]=project(xOf(p),body.position.y,zOf(p));
      const unit=project(xOf(p)+.461,body.position.y,zOf(p));
      const r=Math.hypot(unit[0]-x,unit[1]-y)*body.scale.x;
      if(r<.2) continue;
      paintFallbackGo(c,body,x,y,r,p);
    }
    for(const {stem} of springs)if(stem.visible){
      const pt=stem.position;
      const [x,y]=project(pt.x,.15,pt.z);
      const s=Math.abs(project(pt.x+.35,.15,pt.z)[0]-x)*stem.scale.x;
      c.save();c.translate(x,y);c.scale(s,s*(.47+.53*Math.sin(pitch))*(stem.scale.y/(stem.scale.x||1)));
      c.rotate(wilt.value*.29);
      haze(c,0,0,2.3,2.3,activeSide==="W"?"#36f7c8ff":"#ffab19ff");
      if(activeSide==="B"){
        c.fillStyle="#633618";c.fillRect(-.08,-.58,.16,1.03);
        for(let i=0;i<3;i++){
          c.fillStyle=(wilt.value>.5?["#553512","#855125","#bc7543"]:["#124539","#277e52","#4aab6d"])[i];
          const b=.27-i*.49,w=.82-i*.14;
          c.beginPath();c.moveTo(-w,b);c.lineTo(0,b-.98);c.lineTo(w,b);c.fill();
        }
        circle(c,0,-1.83,.21,"#ffcc4a");c.restore();continue;
      }
      c.rotate(Math.sin(t)*.15);
      for(let i=0;i<8;i++){
        c.rotate(tau/8);
        oval(c,0,.51,.32,.57,0,wilt.value>.5?"#c47653":"#ffbabc");oval(c,0,.39,.21,.45,0,"#fff7ec");
      }
      circle(c,0,0,.315,"#ffb52d");c.restore();
    }
    const grains=(90+ice*158)*(detail()===2?1:.55);
    if(art.petals)for(const [i,[u,v,d]]of cloudGrains.entries()){
      if(i>grains)break;
      const x=(u+t*.028)%1*boardWidth,y=(v+t*.095)%1*boardHeight;
      c.globalAlpha=.55+d*.25;
      oval(c,x,y,boardWidth*.0028,boardWidth*.0017,t+v*tau,sample(x/boardWidth*16-8,y/boardHeight*14-7)>.5?"#ffadb6":"#ffcb44");
    }
    c.globalAlpha=1;
  }
  function renderFallback(t,burstProgress) {
    const c=drawing;
    c.clearRect(0,0,boardWidth,boardHeight);
    paintWithoutGL(c,t);
  }
  const resignBtn=get(".resign");
  const ghostMat={};
  for(const color of ["B","W"]){
    const m=stoneMaterial(color==="W");
    m.transparent=true;m.depthWrite=false;
    m.fragmentShader=m.fragmentShader.replace("vec4(paint,1.)","vec4(paint,.56)");
    ghostMat[color]=m;
  }
  const preview=mesh(stoneGeo,ghostMat.B);
  const previewShadow=mesh(shadeGeo,shadeMat.clone());
  previewShadow.material.opacity=.72;
  previewShadow.rotation.x=-pi/2;previewShadow.renderOrder=1;
  preview.renderOrder=1.5;preview.visible=previewShadow.visible=false;

  // Project a single reusable patch onto the table. Depth and stencil protect
  // the stones and plants, even at a low viewing angle.
  const imprintCanvas=bitmap(384,384),imprintPen=imprintCanvas.getContext("2d");
  const imprintTexture=texture(imprintCanvas);
  imprintTexture.generateMipmaps=false;imprintTexture.minFilter=T.LinearFilter;
  const imprintPlane=mesh(new T.PlaneGeometry(Landing.span,Landing.span),
    new T.MeshBasicMaterial({map:imprintTexture,transparent:true,depthWrite:false,...keepForeground}));
  imprintPlane.rotation.x=-pi/2;imprintPlane.visible=false;
  let contact=null,rejected=null;
  function updateContact(now){
    if(!contact)return;
    const age=Math.max(0,((contact.hold??now)-contact.start)*.001);
    if(!allowMotion||age>=Landing.duration){
      contact=null;imprintPlane.visible=false;waterHit.value.w=0;
      return;
    }
    const {x,z,white,capture}=contact;
    if(age===contact.age)return;
    contact.age=age;
    const {radius,fade}=Landing.wave(age,white,capture);
    waterHit.value.set(x,z,radius,fade*(capture?1.25:1));
    Landing.draw(imprintPen,age,x,z,white,capture);
    if(gl){
      imprintTexture.needsUpdate=true;
      imprintPlane.position.set(x,.013,z);imprintPlane.visible=true;
    }
  }
  function paintContact(c){
    const {x,z}=contact,half=Landing.span/2;
    const [cx,cy]=project(x,.013,z),[rx,ry]=project(x+1,.013,z),[dx,dy]=project(x,.013,z+1);
    c.save();c.transform(rx-cx,ry-cy,dx-cx,dy-cy,cx,cy);
    c.drawImage(imprintCanvas,-half,-half,Landing.span,Landing.span);c.restore();
  }
  function tuneStones(){
    sheen.value=gemCut.lustre*.01;goldWire.value=gemCut.gilding?1:0;
    detailInk.value=gemCut.ink*.01;profileHeight.value=gemCut.depth*.01;
    requestDraw();
  }
  function useStoneLevel(level){
    const shape=stoneShape(finish,level);
    if(shape===stoneGeo)return;
    stoneLevel=level;
    preview.geometry=stoneGeo=shape;
    for(const {body} of arenaPieces.values())body.geometry=shape;
  }
  function chooseFinish(key){
    finish=Math.max(0,finishes.indexOf(key));finishID.value=finish;
    useStoneLevel(stoneLevel);
    const reflections=mirrorInk.getContext("2d");
    reflections.clearRect(0,0,512,256);
    for(const [i,key] of ["B","W"].entries())reflections.drawImage(stones(finish)[key].icon,256*i,0,256,256);
    mirrorPrint.needsUpdate=true;
    for(const mat of [normalStones,litStones,ghostMat]){
      for(const color of ["B","W"])mat[color].uniforms.ornament.value=stones(finish)[color].col;
    }
    for(const b of all("[data-finish]"))b.setAttribute("aria-pressed",String(b.dataset.finish===finishes[finish]));
    for(const [i,gem] of duelSkin.entries()){
      gem.geometry=stoneShape(finish,2);
      gem.material.uniforms.ornament.value=stones(finish)[i?"W":"B"].col;
    }
    tuneStones();
  }
  for(const b of all("[data-finish]")){
    b.addEventListener("click",()=>{
      if(finishes[finish]===b.dataset.finish)return;
      chooseFinish(b.dataset.finish);
      if(audio&&sound){
        const f=[440,392,587.33][finish];
        ping(f,0,.54,.046,false,1,-.2);ping(f*1.5,.066,.72,.031,false,1,.2);
      }
      remember();
    });
  }
  motifButton.addEventListener("click",()=>{
    byQi.value=1-byQi.value;motifButton.setAttribute("aria-pressed",String(Boolean(byQi.value)));
    requestDraw();remember();
  });
  // The live game, automatic demonstration and move viewer all consume Go.move snapshots.
  const showcase=window.QiShowcase;
  let mode="home",demoGame=false,demoPaused=false,tour=null,score=null;
  let completed=null,browsing=null;
  let record=[],resigned=null,dead=new Set(),selectedPoint=null,lastSnapshot="";
  const passButton=get(".pass"),settings=get(".settings"),scrub=get(".scrub");
  const toPlay=()=>Go.turn(steps);
  const playable=()=>!recovering&&programs.ready.board&&["play","review","count","study"].includes(mode)&&settings.hidden;
  let studyName="danger",recommendation=new Set(),analysis=Life.inspect({});
  const counting=()=>mode==="count"||mode==="study"&&studyName==="count";
  function assess(useSuggestion){
    recommendation=Life.suggest(Go.position(steps)).dead;
    if(useSuggestion)dead=new Set(recommendation);
  }
  const hasChanges=()=>dead.size!==recommendation.size||[...dead].some(p=>!recommendation.has(p));
  const levels={easy:"入門",normal:"標準",hard:"進階"};
  const levelNotes={easy:"練習提子與救棋，落子變化較多",normal:"推演雙方各一手，兼顧攻守與圍地",hard:"推演三手，尋找反擊與連續攻勢"};
  let difficulty=window.GoOpponent.defaultLevel,human="B",computer=null,thinking=null;
  const opponent=window.GoOpponent.createPlayer();
  let spread=0,spreadFrom=0,spreadAt=0,menuBlend=1,menuFrom=1;
  const computerTurn=()=>mode==="play"&&computer===toPlay();

  function configureMatch(){
    for(const b of all("[data-human]")){
      const side=b.dataset.human,c=b.querySelector("canvas"),ctx=c.getContext("2d");
      b.setAttribute("aria-pressed",String(side===human));
      ctx.clearRect(0,0,c.width,c.height);
      ctx.drawImage(stones(finish)[side].icon,0,0,c.width,c.height);
    }
    for(const b of all("[data-level]"))b.setAttribute("aria-pressed",String(b.dataset.level===difficulty));
    get(".level-note").textContent=levelNotes[difficulty];
    get(".match-note").textContent=(human==="B"?"你執黑先下":"你執白後下")+" · 黑滿 "+Go.blackTarget+" 子勝";
  }
  function cancelComputer(){
    opponent.stop();
    thinking=null;
  }
  function tickComputer(now){
    if(!computerTurn()||manual||!settings.hidden||gestures.active)return;
    if(!thinking){
      thinking={readyAt:Math.max(now+520,allowMotion?bloomAt*1000+1580:0)};
    }
    // Keep the original pacing even if the worker has already chosen a point.
    if(thinking.point===undefined)thinking.point=opponent.poll(steps,difficulty);
    if(thinking.point!==undefined&&now>=thinking.readyAt){
      const p=thinking.point;
      thinking=null;
      playMove(p,true);
    }
  }
  let paperReturn=null;
  const showMode=next=>{
    resetTiming();invalidateBoard();
    gestures.stop();
    if(paperReturn&&next!=="home"){paperReturn.finish();paperReturn=null;}
    shell?.immerse(false);
    if(next==="home")shell?.resume(saves.game);
    if(next!=="ending")root.classList.remove("ink-arrival");
    if(next!=="demo"){
      tour=null;
      root.classList.remove("demo-count");
    }
    cancelComputer();
    if(mode==="setup"||next==="setup"){spreadFrom=spread;menuFrom=menuBlend;spreadAt=performance.now();}
    mode=next;root.dataset.mode=mode;
    updatePrelude();
    syncTrack();
    if(allowMotion&&(mode==="play"||mode==="demo"||mode==="count"))prepareMusic("ending");
    root.classList.toggle("in-cinema",["home","setup","opening","ending","demo","result"].includes(mode));
    for(const [i,el] of all(".player-name").entries()){
      const side=i===0?"B":"W";
      el.textContent=computer?(side===computer?"電腦":"你"):sideName(side)+"棋";
    }
    for(const el of all("[data-show]"))el.hidden=!el.dataset.show.split(" ").includes(mode);
    shell?.fullButtons();
    get(".qi-progress div").style.width="0";
    if(next==="ending"||next==="opening"){
      get(".skip").textContent=next==="ending"?"跳過終局":"跳過開場";
      get(".play").textContent="暫停";
    }
    syncControls();
  };
  function syncControls(){
    const acting=manual?.move.side||toPlay();
    collectors.forEach((el,i)=>{
      const side=i?"W":"B";
      el.classList.toggle("active",mode==="play"&&acting===side);
      el.classList.toggle("ponder",computerTurn()&&!manual&&computer===side);
    });
    for(const b of all("[data-view]"))b.setAttribute("aria-pressed",String(b.dataset.view===view));
    resignBtn.disabled=!!manual;
    passButton.disabled=!!manual||computerTurn();
    get(".turn").classList.toggle("thinking",computerTurn()&&!manual);
    get(".demo-stop").textContent=demoPaused?"繼續":"暫停";
    if(mode==="demo")progress(tour.clock.seconds/showcase.end);
    if(mode==="review"){
      scrub.max=record.length;scrub.value=steps.length;
      get(".prev").disabled=steps.length===0;get(".next").disabled=steps.length===record.length;
    }
  }
  function stopMotion(){
    cancelComputer();bloomAt=rescueAt=atariAt=-100;
    gestures.stop();manual=shot=contact=rejected=null;waterHit.value.w=0;
    hoverPlace=null;preview.visible=previewShadow.visible=imprintPlane.visible=false;
    startle.value=shatterAt.value=-100;
    clearTimeout(warningTimer);
  }
  function showTally(){
    get(".tally-b").textContent="黑 "+score.totals.B+" 子";
    get(".tally-w").textContent="白 "+score.totals.W+" 子";
    const shared=get(".tally-shared");
    shared.hidden=!score.neutral;
    shared.textContent=score.neutral?"◇ 公氣 "+score.neutral+" 點，各得 "+score.half+" 子":"";
  }
  function updateSelection(){
    invalidateBoard();syncTrack();
    clearTimeout(warningTimer);warningTimer=0;noHover();
    const last=steps.at(-1),resolved=mode==="ending"||mode==="result";
    activeBoard=resolved?score.board:Go.position(steps);
    forbidden=mode==="play"&&!manual&&!computerTurn()?Go.forbiddenPoints(steps):new Map();
    analysis=Life.inspect(activeBoard);
    const changes=attentive&&last?.p&&!counting()&&!resolved?Life.changes(steps.at(-2)?.board||{},activeBoard):null;
    const lives=changes?.born.find(g=>g.side===last.side);
    const danger=changes?.threatened.find(g=>g.side!==last.side)||changes?.threatened[0];
    const saved=changes?.rescued.find(g=>g.side===last.side);
    const target=lives||saved||(last?.removed.length?null:danger);
    const staged=mode==="demo"&&attentive&&tour.auto?showcase.subject(steps.length):null;
    const focus=selected||staged||target?.stones[0]||last?.p;
    selectedGroup=attentive&&!counting()&&!resolved?analysis.at[focus]||null:null;
    selectedPoint=!counting()&&!resolved?selected||last?.p:null;
    activeSide=activeBoard[focus]||toPlay();
    let title=(mode==="demo"?"示範 · ":"")+sideName(toPlay())+"棋"+(steps.length?"落子":"先行");
    let detail=last?.p?sideName(last.side)+"棋 "+last.p:
      mode==="demo"?"全局 34 手 · 第 11 手提子":"點空交叉點落子 · 黑滿 "+Go.blackTarget+" 子勝";
    if(Go.isPass(last))detail=sideName(last.side)+"棋虛手，再虛手即數子";
    if(selectedGroup){
      const {stones,air}=selectedGroup;
      const info=sideName(activeSide)+" "+focus+" · "+stones.length+" 子 "+air.length+" 氣";
      detail=info+(air.length===1?"　叫吃 "+air[0]:"");
    }
    if(last?.removed.length&&!selected){
      detail=sideName(last.side)+" "+last.p+" 提 "+last.removed.length+" 子 · "+swimmerName(last.side)+"成長";
      if(manual?.meal){title=sideName(last.side)+"棋落子　"+last.p;detail="提取 "+last.removed.length+" 子";}
    }
    if(mode==="play"&&steps.length&&!manual?.meal){
      title=manual?sideName(last.side)+"棋落子 · 第 "+steps.length+" 手":
        "輪到"+sideName(toPlay())+"棋 · 第 "+(steps.length+1)+" 手";
    }
    if(mode==="play"&&computer&&!manual?.meal){
      if(manual){
        title=(last.side===computer?"電腦":"你")+"下在 "+last.p;
      }else{
        title=computerTurn()?"電腦思考中 · "+sideName(computer)+"棋":"輪到你 · "+sideName(toPlay())+"棋";
        if(!last)detail=levels[difficulty]+"對手 · "+(computerTurn()?"黑棋先行":"點空交叉點落子");
        else if(Go.isPass(last))detail=computerTurn()?"你已虛手，等待電腦回應":"電腦虛手，再虛手即數子";
        else if(!selected)detail="第 "+steps.length+" 手 · "+detail;
      }
    }
    if(mode==="review"){
      title="棋譜 · "+steps.length+" / "+record.length;
      if(!last)detail="開局";
      else if(last.pass&&!selected)detail=sideName(last.side)+"棋虛手";
    }
    if(last?.resume&&!selected)detail=sideName(last.side)+"棋虛手 · 爭議續弈由"+sideName(last.resume)+"方先下";
    if(mode==="study"&&!attentive&&!counting()){
      title="死活示範 · "+get('[data-study="'+studyName+'"]').textContent;
      detail="開啟「觀氣」查看棋串與眼位";
    }
    const notice=get(".turn");
    notice.dataset.event="";
    if(selectedGroup?.alive&&!manual?.meal){
      const [a,b]=selectedGroup.eyes;
      notice.dataset.event="alive";
      detail=sideName(activeSide)+"棋雙眼成活 · "+a+"、"+b;
      if(mode==="study"){
        title=activeSide==="B"?"雙松成林 · 黑棋活":"雙蓮綻放 · 白棋活";
        detail=a+"、"+b+" 是兩個獨立眼位";
      }
    }else if(selectedGroup?.air.length===1&&!manual?.meal){
      notice.dataset.event="danger";
      const liberty=selectedGroup.air[0];
      detail=sideName(activeSide)+"棋被叫吃 · 最後一氣 "+liberty;
      if(mode==="study"&&studyName==="danger"){
        title="白棋被叫吃 · 只剩一氣";detail="點橙圈 "+liberty+"，救出三顆白子";
      }
    }else if(saved&&selectedGroup===saved&&mode!=="study"&&!manual?.meal){
      notice.dataset.event="alive";
      detail=sideName(saved.side)+"棋脫險 · "+saved.stones.length+" 子共 "+saved.air.length+" 氣";
    }else if(mode==="study"&&studyName==="danger"&&!selected&&selectedGroup){
      title="白棋脫險 · "+selectedGroup.air.length+" 氣";
      detail="C5 連回三子，裂紋消退";
    }
    get(".tally").hidden=!counting();
    if(counting()){
      score=Go.score(activeBoard,dead);
      const changed=hasChanges();
      get(".suggest").disabled=!changed;
      notice.dataset.event=dead.size?"dead":"";
      title=changed?"已改判 · 移除 "+dead.size+" 子":dead.size?"建議移除 "+dead.size+" 顆死子":"未找到明確死子";
      detail=dead.size?"紅叉為死子 · 點棋串可修改":"請確認死活，點棋串可標記";
      if(attentive&&analysis.living.length){
        const markedLive=analysis.living.some(g=>dead.has(g.stones[0]));
        detail=markedLive?"標記包含雙眼活棋，請再次確認":"雙眼活棋 "+analysis.living.length+" 串 · 點棋串可修改";
      }
      if(mode==="study")detail=dead.has("E5")?"點 E5，保留整串並比較分數":"點棋串可改判，重播可還原";
      if(mode==="count"){
        get(".confirm span").textContent=computer?"確認終局":sideName(toPlay())+"方確認";
        get(".confirm").disabled=!!computer&&changed;
        if(computer&&changed)detail="與電腦判定不同 · 請還原或爭議續弈";
      }
      showTally();
    }
    if(mode==="demo"){
      const index=showcase.chapter(tour.clock.seconds,steps.length);
      const chapter=showcase.shots[index];
      const hidden=!attentive&&(index===1||index===2);
      const chapterName=hidden?"落子":chapter.title;
      if(tour.chapter!==chapterName){
        tour.chapter=chapterName;
        get(".chapter span").textContent=chapter.number;
        get(".chapter b").textContent=chapterName;
        if(allowMotion)get(".chapter").animate?.([
          {opacity:0,transform:"translateY(-9px)"},{opacity:1,transform:"translateY(0)"}
        ],{duration:410,easing:"ease-out"});
      }
      title=chapterName+" · 第 "+steps.length+" 手";
      if(!last)title="一鍵展示 · 九路圍棋";
      detail=hidden?"按「觀氣」查看氣脈與叫吃":chapter.line;
      if(index===1&&selectedGroup)detail=sideName(activeSide)+" "+focus+" · 剩 "+selectedGroup.air.length+" 氣　"+(activeSide==="B"?"松為黑氣":"蓮為白氣");
      if(index===4){
        detail=attentive&&selectedGroup?
          sideName(activeSide)+"棋 "+selectedGroup.stones.length+" 子相連 · 共 "+selectedGroup.air.length+" 氣":
          "黑白交鋒，棋盤逐漸填滿";
      }
      if(last?.pass&&index!==5)detail="黑棋虛手，輪到白棋";
      if(index===5){
        score=Go.score(activeBoard,dead);
        root.classList.add("demo-count");
        get(".tally").hidden=false;
        showTally();
      }
    }
    get(".turn .pearl").classList.toggle("black",(["review","study"].includes(mode)?activeSide:mode==="demo"?last?.side||"B":manual?.move.side||toPlay())==="B");
    if(forbidden.size)detail+=" · 禁著 "+forbidden.size+" 處";
    turnDetail=detail;
    get(".title").textContent=title;get(".detail").textContent=detail;
    const excluded=Array.from(forbidden,([p,reason])=>p+" 禁著，"+reason+"。").join("");
    canvas.setAttribute("aria-label","九路棋盤。"+title+"。"+detail+"。"+excluded);
    shadows.count=0;
    for(const [p,{body,rim}] of arenaPieces){
      const color=activeBoard[p];
      body.visible=Boolean(color);
      rim.visible=Boolean(color&&selectedGroup?.stones.includes(p));
      if(!color)continue;
      body.material=rim.visible?litStones[color]:normalStones[color];
      body.position.set(xOf(p),.19,zOf(p));body.scale.setScalar(1);body.rotation.set(0,0,0);
      if(gl&&p!==manual?.move.p)addShadow(p);
    }
    settledShadows=shadows.count;
    if(gl&&manual)addShadow(manual.move.p);
    shadows.instanceMatrix.needsUpdate=true;
    updateMap(last?.p||null,manual?manual.drop*1000:0);
    updateFishStats();updateInlayField();syncControls();requestDraw();
  }
  function hint(message){
    clearTimeout(warningTimer);
    get(".detail").textContent=message;
    warningTimer=setTimeout(()=>{
      warningTimer=0;
      get(".detail").textContent=forbidden.has(hoverPlace)?blockedDetail(hoverPlace):turnDetail;
    },1850);
  }
  function blockedDetail(p){return p+" 禁著 · "+forbidden.get(p);}
  function playMove(p,byComputer=false){
    if(manual||!["demo","play","study"].includes(mode))return;
    if(computerTurn()!==byComputer||!settings.hidden)return;
    const next=Go.move(steps,p);
    if(typeof next==="string"){
      hint(forbidden.has(p)?blockedDetail(p):next);
      if(forbidden.has(p)){
        if(allowMotion)rejected={p,start:performance.now()};
        const pan=xOf(p)*.14;
        ping(164,0,.16,.068,true,1,pan);
        ping(110,.034,.20,.041,false,.71,pan);
        requestDraw();
      }
      return;
    }
    selected=null;rejected=null;steps.push(next);
    if(next.pass){
      ping(next.side==="B"?293.66:440,0,1.05,.11);
      if(mode==="play"&&Go.passed(steps)){
        assess(true);
        showMode("count");goToView("above",true);
      }
    }else{
      manual={start:performance.now(),move:next,drop:Landing.fallTime(next.removed.length>0),landed:false,meal:null};
      const transition=Life.changes(steps.at(-2)?.board||{},next.board);
      manual.born=transition.born.some(g=>g.side===next.side);
      manual.warn=transition.threatened.length>0;
      manual.saved=transition.rescued.some(g=>g.side===next.side);
      const landing=manual.start*.001+manual.drop;
      atariAt=manual.warn&&allowMotion?landing:-100;
      rescueAt=manual.saved&&attentive&&allowMotion?landing+(next.removed.length?2.2:0):-100;
      bloomAt=manual.born&&allowMotion?landing:-100;
      if(next.removed.length){
        activeBoard=next.board;manual.meal=collectScales(next);
        if(allowMotion)shatterAt.value=landing+.044;
      }
    }
    updateSelection();remember();
  }
  resignBtn.addEventListener("click",()=>{
    if(mode!=="play"||manual||!settings.hidden)return;
    const side=computer?human:toPlay();
    shell.ask(sideName(side)+"棋認輸後，"+sideName(other(side))+"棋中盤勝，這局將無法續弈。",()=>{
      resigned=side;startEnding();
    },"確認認輸","確定認輸");
  });
  passButton.addEventListener("click",()=>playMove(null));
  get(".suggest").addEventListener("click",()=>{
    if(mode!=="count")return;
    dead=new Set(recommendation);updateSelection();remember();
  });
  function settleDispute(first){
    if(mode!=="count")return;
    Go.resume(steps,first);
    dead.clear();recommendation.clear();score=null;selected=null;
    showMode("play");updateSelection();remember();
  }
  get(".resume").addEventListener("click",()=>{
    if(mode!=="count")return;
    if(!computer){
      shell.ask("保留盤上所有棋子，由主張有爭議的棋串為死棋的一方先下。",settleDispute,"死活爭議","白先下",true);
      return;
    }
    const point=Go.points.find(p=>dead.has(p)!==recommendation.has(p));
    const first=point&&!dead.has(point)?computer:human;
    const reason=point?"對 "+point+" 棋串的死活判定不同。":"若你認為仍有未標示的死棋，請以實戰解決。";
    shell.ask(reason+"由主張死棋的"+sideName(first)+"方先下。",()=>settleDispute(first),"爭議續弈","繼續對局");
  });
  get(".confirm").addEventListener("click",()=>{
    if(mode!=="count"||!settings.hidden)return;
    if(computer){
      if(!hasChanges())startEnding();
      return;
    }
    const second=sideName(other(toPlay()))+"方";
    const summary="移除 "+dead.size+" 顆死子後，黑 "+score.totals.B+" 子、白 "+score.totals.W+" 子，"+sideName(score.winner)+"棋勝。";
    shell.ask(summary+"同意後即定局，有爭議請取消並續弈。",()=>startEnding(),second+"覆核",second+"同意");
  });
  function tickDemo(now){
    if(demoPaused)return;
    const t=tour.clock.advance(now);
    if(allowMotion){
      const {focus,sweep,overhead}=showcase.camera(t);
      yaw=.174-.13*focus-.32*sweep-.174*overhead;
      pitch=.825+.225*focus+.13*sweep+.685*overhead;
      magnify=1.075+.36*focus+.045*sweep+.083*overhead;
      tour.focus=focus;
    }
    progress(clamp(t/showcase.end));
    if(tour.auto&&!tour.seen&&t>=showcase.sight){
      tour.seen=true;
      changeSight(true);
    }
    if(manual)return;
    if(steps.length===Go.demo.length){
      if(t>=showcase.end&&t-tour.countSince>=1.86)startEnding();
      return;
    }
    if(t<showcase.moves[steps.length])return;
    if(steps.length===Go.demo.length-1){
      tour.countSince=t;
      // Draw the first counting frame now, together with the new score panel.
      cadence.reset();
      if(tour.auto)setSight(false);
    }
    playMove(Go.demo[steps.length]);
  }
  get(".demo-stop").addEventListener("click",()=>{
    demoPaused=!demoPaused;tour.clock.hold();
    const now=performance.now();
    for(const event of [manual,contact]){
      if(!event)continue;
      if(demoPaused)event.hold=now;
      else if(event.hold!=null){event.start+=now-event.hold;event.hold=null;}
    }
    syncTrack();syncControls();requestDraw();
  });
  get(".jump").addEventListener("click",()=>{
    if(tour.auto)setSight(false,true);
    stopMotion();steps.splice(0,steps.length,...Go.replay(Go.demo));startEnding();
  });
  function reviewAt(index){
    stopMotion();selected=null;
    steps.splice(0,steps.length,...record.slice(0,clamp(index,0,record.length)));
    if(steps.at(-1)?.p&&Life.changes(steps.at(-2)?.board||{},Go.position(steps)).born.length)
      bloomAt=allowMotion?performance.now()*.001:-100;
    initialized=false;updateSelection();initialized=true;
  }
  function enterReview(number){
    get(".back").lastChild.textContent=browsing?"返回藏棋閣":"返回結果";
    showMode("review");view="above";[yaw,pitch,magnify]=presets.above;
    reviewAt(number);
  }
  get(".review").addEventListener("click",()=>enterReview(record.length));
  get(".prev").addEventListener("click",()=>reviewAt(steps.length-1));
  get(".next").addEventListener("click",()=>reviewAt(steps.length+1));
  scrub.addEventListener("input",()=>reviewAt(+scrub.value));
  function returnToArchive(){
    home(false);archive.open(true);
  }
  get(".back").addEventListener("click",()=>{
    if(browsing){returnToArchive();return;}
    steps.splice(0,steps.length,...record);showResult();
  });
  get(".replay").addEventListener("click",()=>startEnding(true));
  get(".again").addEventListener("click",()=>{
    if(allowMotion)paperReturn=Cinema.homeward(root,resultView.liftFish(),window.QiPainting);
    home();
  });
  get(".rematch").addEventListener("click",()=>{
    if(browsing){returnToArchive();return;}
    if(demoGame){home(false);newGame();return;}
    restartMatch();
  });
  function restartMatch(){
    const computerSide=computer;
    home(false);computer=computerSide;enterBoard();
  }
  function holdGame(hold){
    if(!["play","review","count"].includes(mode))return;
    resetTiming();
    if(hold){
      pausedAt=performance.now();noHover();gestures.stop();opponent.stop();
      waterStart=waterTime.value;root.classList.add("paused");
    }else if(pausedAt!==null){
      const delay=performance.now()-pausedAt;
      for(const event of [manual,contact,rejected,changing,shot])if(event)event.start+=delay;
      if(focusTween)focusTween.at+=delay;
      if(bloomAt>=0)bloomAt+=delay*.001;
      if(atariAt>=0)atariAt+=delay*.001;
      if(rescueAt>=0)rescueAt+=delay*.001;
      if(thinking)thinking.readyAt+=delay;
      previousSwim=previousTick=-1;pausedAt=null;
      wakingAt=waterLast=performance.now();root.classList.remove("paused");
      if(resizePending)resize();
    }
    syncTrack();requestDraw();
  }
  function progress(fraction){get(".qi-progress div").style.width=(100*clamp(fraction)).toFixed(2)+"%";}
  function nextScene(name,caption){
    const el=get(".scene"),label=name+caption;
    if(el.dataset.label===label)return;
    el.dataset.label=label;el.textContent=name;
    const note=document.createElement("span");note.textContent=caption;el.appendChild(note);
  }
  // Marks are projected in world space so they follow every permitted camera angle.
  // Gold motes rise at the edge of the player's field of view. Restore
  // the string from the saving stone outwards, using the board projection.
  function markFlow(c,unit){
    const t=auraClock.value,power=insight.value;
    if(!power)return;
    c.save();
    c.globalCompositeOperation="lighter";
    const total=[36,64,93][detail()];
    for(let i=0;i<total;i++){
      const [a,b,d,r,v]=dust[i+180];
      const h=fraction(b+t*(.047+.064*d));
      const x=(a+.013*Math.sin(t*.8+r*11))*boardWidth;
      const y=(1-h)*boardHeight;
      const glint=.43+.57*Math.pow(.5+.5*Math.cos(t*2.04+d*26),3);
      const size=clamp(unit*.145,4,11)*(.47+r*1.13);
      const fade=Math.sin(pi*h)*(.36+.53*v)*power*glint;
      sparkDot(c,x,y,size,1,fade);
      if(d>.81)streak(c,x,y,size*.65,size*.059,"#ffe593",fade);
    }
    const u=restoration(time.value);
    if(selectedGroup&&u>0&&u<1){
      const p=selectedPoint||selectedGroup.stones[0];
      const [x,y]=project(xOf(p),.38,zOf(p));
      c.globalAlpha=.89*Math.sin(pi*u);c.strokeStyle="#b0ffdb";c.lineWidth=Math.max(1.2,unit*.042);
      c.beginPath();c.ellipse(x,y,unit*(.2+u*1.74),unit*(.2+u*1.74)*Math.sin(pitch),0,0,tau);c.stroke();
      const buds=selectedGroup.air;
      for(let i=0;i<Math.min(28,buds.length*6);i++){
        const a=buds[i%buds.length],v=clamp(u*1.35-.35*dust[i][0]);
        const [bx,by]=project(xOf(a),.15+v*.81,zOf(a));
        sparkDot(c,mix(x,bx,v),mix(y,by,v)-unit*Math.sin(v*pi)*dust[i][1],unit*.26,0,Math.sin(pi*v));
      }
    }
    c.restore();
    streams.fallback(c,project,unit);
  }
  function markLiberties(c,unit){
    const t=time.value,marked=new Set();
    c.save();
    for(const g of analysis.atari){
      const p=g.air[0];
      if(marked.has(p)||!p)continue;
      marked.add(p);
      const [x,y]=project(xOf(p),.045,zOf(p));
      const beat=.5+.5*Math.cos(t*5.43);
      c.save();c.translate(x,y);c.scale(1,Math.max(.57,Math.sin(pitch)));
      const r=unit*(.39+.029*beat);
      c.lineCap="round";
      c.strokeStyle="#42150e";c.lineWidth=Math.max(3,.096*unit);
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
      c.strokeStyle="#ff783e";c.lineWidth=Math.max(1.85,.055*unit);c.stroke();
      c.rotate(t*.51);
      for(let j=0;j<4;j++){
        c.rotate(pi*.5);c.fillStyle="#ffe9a6";c.strokeStyle="#6c2411";c.lineWidth=1;
        const a=r*.89;
        c.beginPath();c.moveTo(a-r*.28,0);c.lineTo(a+r*.13,r*.137);
        c.lineTo(a+r*.13,-r*.137);c.closePath();c.stroke();c.fill();
      }
      c.restore();
    }
    if(selectedGroup?.alive){
      const white=activeSide==="W",age=allowMotion?t-bloomAt:10;
      for(const [i,p] of selectedGroup.eyes.slice(0,2).entries()){
        const u=age-.13*i;if(u<0)continue;
        const top=white ? .42 : 1.12;
        const [x,y]=project(xOf(p),.019+top*ease(u/1.09),zOf(p));
        const q=Math.sin(clamp(u/1.83)*pi);
        const light=white?"#b9ffff":"#ffe399";
        c.save();c.globalCompositeOperation="lighter";
        c.globalAlpha=(white ? .26 : .45)+.34*q;
        haze(c,x,y,unit*(.23+.31*q),unit*(.23+.31*q),light+"ad");
        streak(c,x,y,unit*(.36+.87*q),unit*.025,light,.91);
        if(!gl){
          for(let k=0;k<24;k++){
            const a=k*2.18+u,b=fraction(k*.474+t*.436);
            const [x1,y1]=project(xOf(p)+Math.sin(a)*.47,b*(.9+q),zOf(p)+Math.cos(a)*.47);
            circle(c,x1,y1,unit*.032,light);
          }
        }
        c.restore();
      }
    }
    c.restore();
  }
  // A small, screen-facing prohibition sign stays legible even on a tilted board.
  function markForbidden(c,unit){
    if(!forbidden.size)return;
    c.save();c.lineCap="round";
    for(const p of forbidden.keys()){
      const [x,y]=project(xOf(p),.027,zOf(p));
      const blocked=rejected?.p===p;
      const active=blocked||p===hoverPlace;
      const t=blocked?clamp((performance.now()-rejected.start)/310):1;
      const r=clamp(unit*.198,6,15)*(active?1.22:1)*(1-.23*Math.sin(pi*t)*Math.sin(tau*t));
      if(blocked){
        c.beginPath();c.arc(x,y,r*(1.25+.93*ease(t)),0,tau);
        c.strokeStyle="#ffad7e";c.lineWidth=2;c.globalAlpha=1-t;c.stroke();c.globalAlpha=1;
      }
      circle(c,x,y,r+1.45,"#461716");
      circle(c,x,y,r+.48,"#ffdb9b");
      circle(c,x,y,r-.53,active?"#e14324":"#b93121");
      if(active){
        c.lineWidth=1.3;c.strokeStyle="#ffe5a3";
        c.beginPath();c.arc(x,y,r+3.1,-2.7,1.95);c.stroke();
      }
      const w=Math.max(1.35,r*.187),d=.455*r;
      c.strokeStyle="#fff3d8";c.lineWidth=w;
      c.beginPath();c.arc(x,y,.658*r,0,tau);c.stroke();
      stroke(c,x-d,y-d,x+d,y+d,"#fff3d8",w);
    }
    c.restore();
  }
  function markLastStone(c,unit){
    if((manual&&!manual.landed)||!["play","review","demo","study"].includes(mode))return;
    const last=steps.findLast(m=>m.p);
    if(!last)return;
    const {body}=arenaPieces.get(last.p);
    const [x,y]=project(body.position.x,body.position.y+.192*profileHeight.value,body.position.z);
    const r=clamp(.122*unit,3.25,14);
    c.save();c.translate(x,y);c.scale(1,Math.max(.81,Math.sin(pitch)));
    c.beginPath();c.arc(0,0,r,0,tau);
    c.lineWidth=Math.max(2.9,r*.56);c.strokeStyle=last.side==="W"?"#6c401b":"#1d1711";c.stroke();
    c.lineWidth=Math.max(1.35,r*.29);c.strokeStyle="#f1bc58";c.stroke();
    c.beginPath();c.arc(0,0,r,pi*1.04,pi*1.66);c.strokeStyle="#fff5c9";c.stroke();
    c.restore();
  }
  function drawMarks(){
    const c=pen,mid=project(0,0,0),right=project(1,0,0);
    const unit=Math.hypot(mid[0]-right[0],mid[1]-right[1]);
    c.save();
    if(attentive&&!counting()&&mode!=="result"){
      markFlow(c,unit);
      if(!manual||manual.landed)markLiberties(c,unit);
    }
    if(mode==="play")markForbidden(c,unit);
    if(mode==="demo"&&Go.passed(steps))drawAreas(c,curves(0,.71,tour.clock.seconds-tour.countSince));
    if(counting()){
      drawAreas(c,shot?.settling?curves(0,.89,shot.progress):1);
      if(attentive)for(const g of analysis.living){
        if(dead.has(g.stones[0]))continue;
        for(const p of g.eyes.slice(0,2)){
          const [x,y]=project(xOf(p),.075,zOf(p));
          c.strokeStyle="#173c31";c.lineWidth=3.7;
          c.beginPath();c.arc(x,y,.21*unit,0,tau);c.stroke();
          c.strokeStyle="#abffbf";c.lineWidth=1.9;c.stroke();
        }
      }
      for(const s of dead){
        const [x,y]=project(xOf(s),.38,zOf(s)),r=unit*.235;
        for(const slope of [-1,1]){
          stroke(c,x-r,y-r*slope,x+r,y+r*slope,"#330c0b",5);
          stroke(c,x-r,y-r*slope,x+r,y+r*slope,"#ff7255",2.6);
        }
      }
    }else markLastStone(c,unit);
    c.restore();
  }
  function drawAreas(c,fraction){
    const cell=boardHeight*(boardWidth<=580?.011:.014);
    c.save();c.globalAlpha=clamp(fraction);
    for(const {p,side,stone}of score.wave){
      if(stone||dead.has(p))continue;
      const [x,y]=project(xOf(p),.04,zOf(p));
      c.fillStyle=side==="B"?"#ffc86b":"#a3fff9";c.strokeStyle="#0b2631";c.lineWidth=1.2;
      c.fillRect(x-cell/2,y-cell/2,cell,cell);c.strokeRect(x-cell/2,y-cell/2,cell,cell);
    }
    for(const p of score.shared||[]){
      if(dead.has(p))continue;
      const [x,y]=project(xOf(p),.04,zOf(p));
      c.save();c.translate(x,y);c.rotate(pi/4);
      c.beginPath();c.rect(-cell*.4,-cell*.4,cell*.8,cell*.8);
      c.strokeStyle="#0b2631";c.lineWidth=2.9;c.stroke();
      c.strokeStyle="#f7f0db";c.lineWidth=1.15;c.stroke();c.restore();
    }
    c.restore();
  }
  function goToView(key,settling=false) {
    gestures.stop();noHover();
    if(manual?.meal)manual.meal.follow=false;
    view=key;
    // A camera move requested inside the settings sheet starts at resume.
    shot={start:pausedAt??performance.now(),from:[yaw,pitch,magnify],to:presets[key],settling,duration:settling?940:570};
    syncControls();requestDraw();
  }
  function trialFrame(now){
    const {start,move,meal}=manual,actor=move.side;
    const age=allowMotion?((manual.hold??now)-start)*.001:10;
    const {impact,landed,lift,shadow:shadowScale}=Landing.pose(age,!!meal);
    const {body}=arenaPieces.get(move.p);
    body.position.y=.19+lift;
    if(gl){
      shadows.count=settledShadows;
      addShadow(move.p,shadowScale);
    }
    if(!manual.landed&&landed){
      manual.landed=true;reflectPosition();
      if(allowMotion)contact={x:xOf(move.p),z:zOf(move.p),white:actor==="W",capture:!!meal,start:now,hold:manual.hold};
      strikeStone(actor,move.p);
      if(attentive&&manual.born){
        const tonic=actor==="B"?293.66:392;
        [1,1.5,2,2.5].forEach((ratio,j)=>ping(tonic*ratio,.07+.108*j,1.38,.062,false,1,j%2?.27:-.27));
      }else if(attentive&&manual.saved){
        [293.66,440,587.33].forEach((hz,i)=>ping(hz,.073*i,1.06,.045/(1+.44*i),false,1.006));
      }else if(attentive&&manual.warn){
        ping(183.5,.024,.34,.085,false,.55);fizz(4800,870,.012,.165,.115);
      }
      if(song!=="rain"&&!meal)ping(actor==="B"?195.998:493.88,.05,1.1,.043);
    }
    if(meal){
      meal.t=impact;
      const last=meal.events.at(-1).arrival;
      if(allowMotion){
        const state=impact<.045?"fall":impact<.69?"break":impact<last+.094?"absorb":"grown";
        if(state!==meal.phase){
          meal.phase=state;
          const name=swimmerName(actor),n=move.removed.length;
          if(state!=="fall"){
            get(".title").textContent=sideName(actor)+"棋 · "+move.p+" 提"+(num[n]??n)+"子";
            get(".detail").textContent=state==="break"?"棋子碎裂，化為"+(actor==="B"?"金鱗":"銀鱗"):state==="absorb"?name+"吸收鱗片":name+"長大了";
          }
        }
      }
      for(const [i,e]of meal.events.entries()){
        const obj=arenaPieces.get(e.p),elapsed=impact-e.start;
        const v=curves(-.014,.165,elapsed);
        obj.body.visible=v<.999;
        obj.body.material=litStones[other(actor)];
        obj.body.position.set(e.x,.19+.682*v*v,e.z);
        obj.body.scale.setScalar(1-v);obj.body.rotation.set(v*1.37,.225*v,i*.108*v);
        if(gl&&v<.26)addShadow(e.p,1-v);
        if(elapsed>=0&&!e.cracked){
          e.cracked=true;
          if(i<8&&(allowMotion||i===0))crackCue(i,actor,e.p);
        }
        if(impact>=e.arrival&&!e.absorbed){
          e.absorbed=true;
          if(i===meal.events.length-1||allowMotion&&i<6)
            swallowCue(i,meal.events.length,actor,meal.f.shoulder.x*.173);
        }
      }
    }
    if(gl)shadows.instanceMatrix.needsUpdate=true;
    const settle=mode==="demo" ? .074 : .103;
    if(impact>(meal?meal.duration:settle)){manual=null;updateSelection();}
    return {birth:ease((impact+.016)/.213),impulse:meal?Math.sin(pi*clamp(impact/.42)):0};
  }
  let raf=0,onscreen=true,lastFrame=-1,lastRate=0;
  const archiveBox=get(".archive");
  archiveBox.addEventListener("close",requestDraw);
  function resetTiming(){
    depthProbe?.cancel();
    lastFrame=-1;
    cadence.reset();wakeCadence.reset();quality.reset();
  }
  const film={at:0,running:false,done:false,ref:0,idle:0,tick:-1,preparing:null,keep:false,advance:null,part:-1,staged:false};
  const playFilm=get(".play"),skipFilm=get(".skip");
  const filmCuts=[0,1.05,1.58,2.52,3.24,4.105];
  const cutAt=t=>filmCuts.reduce((n,b,j)=>t>=b?j:n,0);

  const glass=get(".waterlight");
  const reelStyle={sparkle:100,spray:100,drift:100,kick:100,volume:90};
  const dice=seed(84053),dust=Array.from({length:620},()=>[dice(),dice(),dice(),dice(),dice(),dice(),dice()]);
  const writeFace='"DFKai-SB","Kaiti TC","BiauKai","STKaiti","Noto Serif TC","PMingLiU",serif';
  const seaGold="#ffc769",seaMint="#82faff";
  const goldFlake=bitmap(80,80),mistFlake=bitmap(80,80);
  for(const flake of [goldFlake,mistFlake]){
    const p=flake.getContext("2d"),warm=flake===goldFlake;
    haze(p,40,40,40,40,warm?"#ffb13784":"#51e4f76c");
    haze(p,40,40,18,18,warm?"#ffbf50a6":"#65defcb6");
    circle(p,40,40,6,warm?"#fff6b9":"#ebffff");
  }
  const grainSurface=bitmap(382,277);
  grain(grainSurface.getContext("2d"),382,277,24089,seed(99671));
  const drops=Array.from({length:3},(_,k)=>{
    const img=bitmap(112,112),p=img.getContext("2d");
    const fill=ramp(p.createRadialGradient(53,50,12,56,56,50),["#00172200","#b6ffff0a","#04233023","#4a97aa72","#c2ffffa0"]);
    circle(p,56,56,50,fill);p.save();p.translate(56,56);p.rotate(.36*k-.36);
    p.strokeStyle="#ddffffe8";p.lineCap="round";p.lineWidth=2.9;
    p.beginPath();p.arc(0,0,46,2.87,4.75);p.stroke();
    p.beginPath();p.arc(0,0,43,.19,1.24);p.stroke();
    oval(p,-22,-30,13,5.4,-.62,"#ffffffee");
    circle(p,-36,-10,2.1,"#f9ffeb");oval(p,10,35,14,3.7,-.34,"#9bf7ffbd");
    p.restore();return img;
  });
  let underPen=null;
  function sizeFilm(){
    underPen=context(glass,boardWidth,boardHeight,Math.min(1.32,dpr()));
    film.tick=-1;
  }
  function sparkDot(c,x,y,r,warm=1,alpha=1){
    if(r<.01||alpha<=0)return;
    c.globalAlpha=clamp(alpha);c.drawImage(warm?goldFlake:mistFlake,x-r,y-r,r*2,r*2);
  }
  function crescent(c,x,y,r,start,stop,color,weight){
    c.beginPath();c.arc(x,y,r,start,stop);c.lineWidth=weight;c.strokeStyle=color;c.stroke();
  }
  function verticalSeal(c,x,y,w,letters){
    c.save();c.translate(x,y);c.rotate(-.064);
    c.fillStyle="#a63318";c.fillRect(-w*.50,-w*.9,w,1.8*w);
    c.strokeStyle="#ffd296";c.lineWidth=.039*w;c.strokeRect(-.442*w,-.83*w,.884*w,1.66*w);
    c.textAlign="center";c.textBaseline="middle";c.font=w*.73+"px "+writeFace;c.fillStyle="#fff2d6";
    for(let i=0;i<2;i++)c.fillText(letters[i],0,(i-.5)*.77*w);
    c.restore();
  }
  // Keep the brush strokes and their shadows in a single transparent stamp.
  // The opening can enlarge and fade it without rerasterising the gold type.
  let titleStamp=null;
  function filmTitle(c,t){
    const w=boardWidth,h=boardHeight;
    const amount=1-curves(.026,.31,t);
    if(amount<=0)return;
    const n=Math.min(h*.148,w*(.134-.112*menuOffset(t))),cy=.481*h;
    c.save();c.translate(w*(.5+menuOffset(t)),cy);const breath=1+.185*(1-amount);
    c.scale(breath,breath);c.globalAlpha=amount;
    haze(c,0,0,1.51*n,n*3.56,"#001323ca");
    if(!titleStamp){
      const size=Math.max(128,Math.ceil(n*dpr()*1.2));
      titleStamp=bitmap(2*size,5*size);
      const stamp=titleStamp.getContext("2d",{willReadFrequently:true});
      stamp.translate(size,2.5*size);
      paintTitle(stamp,size);
    }
    c.drawImage(titleStamp,-n,-2.5*n,n*2,n*5);
    c.restore();
  }
  function paintTitle(c,n){
    c.textBaseline="middle";c.textAlign="center";
    const letters="一氣之間";
    for(let i=0;i<4;i++){
      c.save();c.translate([-.027,.017,-.043,.033][i]*n,(i-1.59)*n*.946);
      c.rotate([-.112,.053,-.052,.031][i]);c.scale([1.24,1.03,1.06,.97][i],[1.2,1.13,.98,1.08][i]);
      c.font=n+"px "+writeFace;
      const g=ramp(c.createLinearGradient(-.34*n,-.34*n,.35*n,.49*n),["#e3ba69","#ffefc0","#ffffee","#ffd890","#c98c43"]);
      c.fillStyle=g;c.shadowColor="#00111a";c.shadowBlur=n*.125;c.shadowOffsetY=n*.026;
      c.fillText(letters[i],0,0);c.shadowBlur=0;c.lineWidth=n*.011;c.strokeStyle="#fff4c99a";c.strokeText(letters[i],0,0);
      c.restore();
    }
    verticalSeal(c,n*.632,n*1.62,n*.317,"九路");
  }
  function framing(c,depth){
    if(depth<=0)return;
    const w=boardWidth,h=boardHeight;
    c.save();c.translate(w/2,h/2);c.scale(w,h);
    c.globalAlpha=clamp(depth);
    const v=c.createRadialGradient(0,-.055,.26,0,0,.698);
    v.addColorStop(0,"#010d1e00");v.addColorStop(.57,"#010d1e25");v.addColorStop(1,"#000819b5");
    c.fillStyle=v;c.fillRect(-.5,-.5,1,1);c.restore();
  }
  function paleFlash(c,alpha,tone="#fff4d3"){
    if(alpha<=0)return;
    c.save();c.globalAlpha=clamp(alpha);c.fillStyle=tone;c.fillRect(0,0,boardWidth,boardHeight);c.restore();
  }
  function streak(c,x,y,w,h,light,amount=1){
    if(amount<=0)return;
    c.save();c.globalCompositeOperation="lighter";c.globalAlpha=clamp(amount);
    haze(c,x,y,w,h,light+"ee");haze(c,x,y,w*.24,h*6,light+"b2");haze(c,x,y,w*.7,h*.37,"#fff8dffe");c.restore();
  }
  function makeOcean(){
    const bottom=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{noise:seaNoise,elapsed:tideClock,rising:ascent,aspect:format},
      depthWrite:false,depthTest:false,
      vertexShader:`varying vec2 coord;
        void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`varying vec2 coord;
      uniform sampler2D noise;
      uniform float elapsed,rising,aspect;
      float n(vec2 p){return texture2D(noise,p).r;}
      void main(){
        float t=elapsed;
        vec2 q=vec2((coord.x-.5)*aspect,1.-coord.y);
        vec2 s=q-vec2(0.,.5);
        vec2 a=s*.88+vec2(t*.019,-t*.041);
        vec3 f=texture2D(noise,a).rgb;
        vec2 b=s*vec2(1.,1.12)+(f.gb-.5)*.072;
        float d=length(b),phi=atan(b.y,b.x);
        float m=n(b*1.94+vec2(-.031*t,.074*t));
        float v=n(b*.75+vec2(.05*t,f.r*.12));
        vec3 col=mix(vec3(.006,.041,.099),vec3(.016,.231,.263),.6*(1.-q.y)+.28*m);
        vec3 az=vec3(.028,.355,.391),au=vec3(.316,.206,.043);
        float eddy=n(vec2(d*.63+phi*.022-.004*t,d*4.2+.095*v));
        float jet=smoothstep(.45,.99,eddy);
        float ring=exp(-pow(abs(d-.38)*6.,2.));
        col+=mix(au,az,smoothstep(-.40,.43,q.x))*(.11+.43*ring+.23*jet)*(.2+.9*m);
        col*=.68+.36*smoothstep(.036,.34,d);
        float current=phi+2.3*d-1.4*t;
        float foam=.5+.5*cos(current*2.);
        col+=ring*vec3(.068,.226,.241)*pow(foam,6.)*(.4+.5*m);
        float dist=q.y+.164;
        float x=(q.x-.21)/dist;
        vec2 surface=vec2(q.x/(.14+q.y),.169/(.091+q.y));
        vec3 skew=texture2D(noise,vec2(.24,.54)*surface+vec2(.04*t,-.04*t)).rgb;
        float da=n(.94*surface+skew.gb*.16-t*.04);
        float db=n(.69*surface-skew.gb*.14+t*.076);
        float ripples=pow(clamp(1.-abs(da-db)*1.8,0.,1.),9.);
        float torch=exp(-1.51*x*x);
        float top=exp(-q.y*10.);
        float thin=n(vec2(x*.52+.019*t,.33+.006*t));
        float broad=n(vec2(x*.182-.017*t,.76+.019*t));
        float shafts=(.04+pow(thin,4.)*1.19+.6*broad*broad)*exp(-1.40*q.y)*(.24+.81*torch);
        col+=vec3(.17,.685,.663)*shafts*(.45+.7*f.r);
        col+=vec3(.31,.74,.731)*exp(-q.y*6.3)*(.42+.52*skew.r+.42*ripples);
        col+=vec3(.878,.958,.806)*(top*torch*(.47+1.28*ripples)+top*pow(ripples,2.)*.73);
        col+=vec3(.44,.73,.742)*exp(-8.*abs(q.x-.21+.27*q.y)-2.17*q.y)*(.37+.76*shafts);
        float sheen=n(b*2.+.19*vec2(f.g,f.b)+.044*t);
        float web=pow(1.-abs(sheen-m),26.);
        col+=vec3(.045,.116,.112)*web*ring;
        col+=vec3(.06,.21,.28)*rising*(.26+.64*m+.43*ripples);
        gl_FragColor=vec4(col,1.);
      }`
    }),deepWorld);
    bottom.frustumCulled=false;
  }
  const seaPose=[[],[]];
  function swimIntro(f,i,t,clock){
    const tight=curves(1.,1.84,format.value);
    const launch=curves(.51,1.17,t);
    const beat=clock*5.82+i*1.92+launch*3.13;
    const spin=t*1.82+.89*launch;
    const size=1.36+.13*tight;
    const angle=-2.19+spin+i*pi;
    const rx=1.859+.534*tight,rz=1.77+.035*tight;
    const flat=(.16+.47*launch);
    for(let j=0;j<backbone.length;j++){
      const p=backbone[j],u=(j-7)/120;
      const a=angle-u*(1.57-.17*tight);
      const kick=(.028+.12*curves(.09,.87,u)+.133*curves(.85,1.76,u))*Math.sin(beat-5.92*u);
      const lift=curves(.37,1.24,t-.19*u);
      const rad=1-.25*lift;
      p[0]=Math.cos(a)*(rx*rad+kick)+.087*Math.cos(2*a+clock)+(i?1:-1)*spread;
      p[1]=.043*Math.sin(4*a-clock)-.29*Math.cos(a)*flat+lift*(.39+1.19*launch)+.12*Math.sin(beat*.9-2.9*u);
      p[2]=Math.sin(a)*(rz*rad+kick)+.033*Math.sin(beat-4*u)-lift*1.798;
    }
    for(let j=1;j<backbone.length-1;j++){
      const p=backbone[j],l=backbone[j-1],r=backbone[j+1];
      let x=r[0]-l[0],y=r[1]-l[1],z=r[2]-l[2];
      const len=Math.hypot(x,y,z)||1;x/=len;y/=len;z/=len;
      const h=Math.max(.00001,Math.hypot(x,z)),ax=-z/h,az=x/h;
      const bx=-x*y/h,by=h,bz=-z*y/h;
      const roll=.245*Math.sin(beat*.57-(j-7)*.018)+.292*Math.sin(angle-j*.008);
      const cr=Math.cos(roll)*size,sr=Math.sin(roll)*size;
      p[3]=(ax*cr+bx*sr)*1.18;p[4]=by*sr;p[5]=(az*cr+bz*sr)*1.18;
      p[6]=bx*cr-ax*sr;p[7]=by*cr;p[8]=bz*cr-az*sr;
      p[9]=x*size;p[10]=y*size;p[11]=z*size;
    }
    for(let j=0;j<38;j++){
      const b=backbone[7+j*5],q=seaPose[i][j]||(seaPose[i][j]=v3());
      q.set(b[0],b[1],b[2]);
    }
    f.uniforms.fade.value=1;f.uniforms.beat.value=beat;f.uniforms.charge.value=.105+.34*launch;
    f.uniforms.harvest.value=.384;
    for(const p of f.parts)warpPart(p,beat);
  }
  function currentsAtDepth(c,t,clock){
    const w=boardWidth,h=boardHeight;
    c.save();c.globalCompositeOperation="lighter";
    for(let k=0;k<2;k++){
      const arr=seaPose[k],path=arr.map(v=>project(v.x,v.y,v.z)),tint=k?seaMint:seaGold;
      for(let l=0;l<2;l++){
        const [x,y]=path[6+l*19];
        c.globalAlpha=l?.3:.17;haze(c,x,y,h*.19,h*.16,tint+"7a");
      }
      for(let j=0;j<26;j++){
        const [a,b,d,r,s,m]=dust[j+k*53];
        const from=Math.floor(3+14*a);
        const at=k?1:-1,mark=j%2?1:-1;
        c.lineWidth=h*(.00052+.00141*d*d);
        c.strokeStyle=j%4===0?"#fff6ce":tint;
        c.globalAlpha=(.126+.37*b*b)*reelStyle.drift*.01;
        c.beginPath();
        for(let k2=from;k2<38;k2++){
          const [x,y]=path[k2],next=path[Math.min(37,k2+1)],prev=path[k2-1];
          const an=Math.atan2(next[1]-prev[1],next[0]-prev[0]);
          let width=(.095*(1-k2/37)+.035*r+Math.sin(k2*.31+clock*3.31+m)*.013)*h;
          width+=h*.048*s*s;
          const v=mark*width,ox=x-v*Math.sin(an),oy=y+v*Math.cos(an);
          if(k2===from)c.moveTo(ox,oy);else c.lineTo(ox,oy);
        }
        c.stroke();
      }
      for(let j=0;j<94;j++){
        const [a,b,d,r,s,m]=dust[j+110*k];
        const q=fraction(a+clock*(.16+.24*b));
        const ix=q*34+2,idx=Math.floor(ix);
        const x=mix(path[idx][0],path[idx+1][0],ix-idx),y=mix(path[idx][1],path[idx+1][1],ix-idx);
        const wide=h*(.053+.086*q);
        sparkDot(c,x+(b-.5)*wide*2,y+(d-.5)*wide*2,h*(.003+.016*m**3),!k,Math.sin(pi*q)*(.22+.8*r));
      }
    }
    c.restore();
  }
  function seaAir(c,t,clock){
    const w=boardWidth,h=boardHeight,z=curves(.43,1.2,t);
    c.save();
    for(let i=0;i<258;i++){
      const [a,b,d,r,s,m]=dust[i];
      const cx=(a-.5)*(1+.49*z)+.5,cy=fraction(b-(.025+.068*r*r)*clock+.845*z*(.4+.6*b));
      const x=w*cx+h*.011*Math.sin(3*clock+s*13),y=h*cy;
      const pulse=(.54+.44*Math.sin(2.8*clock+d*31))*(.49+.51*r);
      if(i<58){
        const rad=h*(.00142+.015*s**4)*(1+.77*z);
        c.globalAlpha=clamp(.23+.51*m);
        c.drawImage(drops[i%3],x-rad,y-rad,rad*2,rad*2);
      }else{
        sparkDot(c,x,y,h*(.0029+.012*d**3),a<.52||m<.28,pulse);
      }
    }
    c.globalCompositeOperation="lighter";
    for(let j=0;j<53;j++){
      const [a,b,d,r]=dust[j];
      const u=.37+.47*a,skew=(u-.649)*2.31-.24;
      const drift=.08*Math.sin(b*32+clock*.44);
      const length=h*(.25+.72*d);
      const slope=c.createLinearGradient(0,0,0,length);
      slope.addColorStop(0,"#c9fff5c2");slope.addColorStop(1,"#78e0fa00");
      c.fillStyle=slope;c.globalAlpha=(.024+r*.089)*(1+.72*z);c.beginPath();
      c.moveTo(w*u,0);c.lineTo(w*u+.012*h*a,0);
      c.lineTo(w*u+(skew+drift+.044*r)*length,length);c.lineTo(w*u+(skew+drift)*length,length);c.fill();
    }
    c.restore();
  }
  function menuOffset(t){
    if(root.classList.contains("portrait"))return 0;
    return .134*menuBlend*(1-curves(0,.62,t));
  }
  function shootWater(t,drift){
    const w=boardWidth,h=boardHeight,aspect=w/h;
    const spacing=mode==="setup"?1.18*curves(1.13,1.68,aspect):0;
    const blend=allowMotion?curves(0,420,performance.now()-spreadAt):1;
    spread=mix(spreadFrom,spacing,blend);
    menuBlend=mix(menuFrom,mode==="setup"||(mode==="opening"&&computer)?0:1,blend);
    const rise=curves(.52,1.26,t),beat=t+drift;
    const dive=curves(0,.40,t)*(1-curves(.40,1.05,t));
    const radius=11.8-1.6*dive,theta=.144+.19*Math.sin(t*3.32)+.15*rise+.126*dive;
    const size=Math.max(5.69+2.2*menuOffset(t),(6.42+26*menuOffset(t))/aspect)*(1-.265*rise-.092*t-.12*dive);
    cam.position.set(.177*Math.sin(t*5.21),Math.cos(theta)*radius,Math.sin(theta)*radius);
    cam.up.set(.073-.46*rise,0,-1).normalize();cam.lookAt(0,.21*rise,-.69*rise);
    cam.aspect=aspect;cam.zoom=2*radius*Math.tan(cam.fov*pi/360)/size;
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    cam.projectionMatrix.elements[8]-=menuOffset(t)*2;
    tideClock.value=beat;ascent.value=rise;format.value=aspect;
    for(let j=0;j<2;j++)swimIntro(carpPair[j],j,t,beat);
    if(gl){
      gl.autoClear=false;gl.clear(true,true,true);gl.render(deepWorld,cam);gl.clearDepth();gl.render(pond,cam);gl.autoClear=true;
    }else{
      const water=ramp(drawing.createLinearGradient(0,0,0,h),["#5acce3","#0c535d","#04303d","#041729"]);
      drawing.fillStyle=water;drawing.fillRect(0,0,w,h);haze(drawing,w*.65,0,h*.47,h*.37,"#ccfff5c3");
      for(let i=0;i<2;i++)brushCarp(drawing,carpPair[i],{size:1.23,white:i===1,opacity:1});
    }
    currentsAtDepth(pen,t,beat);seaAir(pen,t,beat);
    framing(pen,1);if(mode!=="setup")filmTitle(pen,t);
    if(mode==="opening")Cinema.dissolve(pen,w,h,t,film.motes);
  }
  const crossing=1.117;
  function waterBreak(c,t){
    if(t<.826||t>1.99)return;
    const w=boardWidth,h=boardHeight;
    const speed=curves(.835,1.138,t),rise=clamp((t-1.023)/.876);
    const glow=curves(.927,1.133,t)*(1-curves(1.133,1.327,t));
    c.save();
    if(t<crossing){
      c.globalCompositeOperation="lighter";
      c.globalAlpha=.23+.71*speed;haze(c,w*.565,-h*.16,w*.63,h*(.34+.99*speed),"#8fecefe3");
      for(let i=0;i<155;i++){
        const [a,b,d,r,s]=dust[i],dir=a*2-1;
        const x=w*.535+dir*w*(.05+.68*speed),y=h*(.35+b)*speed;
        c.globalAlpha=speed*(.18+.5*d);
        stroke(c,x,y,x+dir*h*(.02+.09*r),y+h*.22*s,"#acfbff",h*(.0006+.002*d));
      }
      c.globalCompositeOperation="source-over";
    }else{
      const lift=clamp((t-crossing)/.441);
      const surface=x=>{
        const k=x/w;
        return h*(-.25+1.63*lift-.16*Math.cos(k*tau)+.036*Math.sin(k*23+lift*11)+.024*Math.cos(k*51-lift*13)+.006*Math.sin(k*193+37*lift));
      };
      if(lift<1){
        const y=surface(w*.47);
        const g=ramp(c.createLinearGradient(0,y-h*.14,0,y+h*.67),["#f4fffe","#7be0db","#24869b","#0d4f64","#073342","#082333"]);
        const trace=(dy,f,filled)=>{
          c.beginPath();
          for(let j=0;j<=200;j++){
            const x=w*j/200;
            const v=dy+surface(x)+h*f*(Math.sin(.012*x+dy*.132+lift*9)+.41*Math.cos(.061*x+lift*11));
            if(j)c.lineTo(x,v);else c.moveTo(x,v);
          }
          if(filled){c.lineTo(w,h+3);c.lineTo(0,h+3);c.closePath();}
        };
        c.save();trace(0,0,true);c.fillStyle=g;c.fill();c.clip();
        for(let i=0;i<76;i++){
          const [a,b,d,r]=dust[i];
          const dy=h*(a*a*.92);
          trace(dy,.015+.034*b,false);
          c.globalAlpha=(.19+.47*r)*Math.max(.14,1.-a*1.4);
          c.strokeStyle=i%4?"#e6ffff":"#239a97";c.lineWidth=h*(.001+.012*d*d);c.stroke();
        }
        c.restore();
        c.globalAlpha=.82;trace(.003*h,.003,false);c.strokeStyle="#ffffe9";c.lineWidth=h*.017;c.stroke();
        for(let i=0;i<255;i++){
          const [a,b,d,r,s]=dust[i],x=a*w,y=surface(x)+h*(.061*d-.12*s**4-.011);
          oval(c,x,y,h*(.001+.022*r*r),h*(.0014+.008*b**3),-.44+.71*a,i%3?"#f4fffaad":"#8ee4d9a3");
        }
      }
      // Short-lived arcs launch in a cone. Each bead falls back at its own depth.
      for(let i=0;i<Math.round(317*reelStyle.spray/100);i++){
        const [a,b,d,r,s,m,v]=dust[i],u=rise-.109*b;
        if(u<0)continue;
        const sign=i%2?1:-1,ground=.68+.14*d;
        const x=w*(.5+sign*(.105+.36*b+u*(.05+.28*m)));
        const y=h*(ground-(.8+2.34*d)*u+u*u*(1.75+.58*m));
        const rad=h*(.0019+.0032*r+.0125*s**8)*(1+.44*Math.sin(u*4.15));
        c.globalAlpha=(1-curves(.37,.942,u))*(.43+.55*m);
        if(v>.69)c.drawImage(drops[i%3],x-rad,y-rad,2*rad,2*rad);
        else oval(c,x,y,rad,rad*(1+1.5*Math.abs(1-3*u)),sign*.24,i%4?"#f6fffc":"#a7f5ff");
      }
    }
    c.restore();
    paleFlash(c,glow*.87,"#dffffa");streak(c,w*.55,h*.36,w*.85,h*.034,"#a5faff",glow);
  }
  function paintRidge(k){
    const b=bitmap(1360,372),p=b.getContext("2d"),rnd=seed(5611+k*315);
    for(let i=0;i<540;i++){
      const x=rnd()*1470-55,peak=1-Math.exp(-Math.pow((x-678)/421,2));
      const y=201-84*peak+30*Math.cos(x*.021+k)+16*Math.sin(x*.036+14*k)+31*(rnd()-.44);
      const width=26+rnd()**2*147,height=23+rnd()*69;
      haze(p,x,y,width,height,k===0?"#81dadc49":k===1?"#ffedd863":"#b7d4d565");
      haze(p,x+11,y-height*.14,width,height*.7,k===2?"#fff9e37a":"#fffff673");
    }
    const g=ramp(p.createLinearGradient(0,108,0,338),["#f3fff900","#e8f7f0d9","#d8f1e7f9","#c9dfdf"]);
    p.fillStyle=g;p.fillRect(0,108,1360,264);
    return b;
  }
  function islandCamera(t){
    const aspect=boardWidth/boardHeight;
    const up=curves(1.231,2.434,t),pan=clamp((t-1.18)/1.6);
    const duel=curves(2.39,2.959,t)*(1-curves(3.255,3.924,t)),pull=curves(3.348,4.13,t);
    const settle=curves(4.122,5,t),impact=clamp((t-3.202)/.551);
    const shock=impact>0?Math.exp(-6.7*impact)*Math.sin(impact*38)*.063*reelStyle.kick*.01:0;
    const closing=curves(3.265,3.89,t);
    const zoom0=Math.max(14.66/aspect,12.3)-1.58*up;
    const small=boardWidth<=580||aspect<1.14;
    const dest=small?Math.max(15.63/aspect,15.43):13.39;
    const finishH=dest/presets.slant[2];
    const h=mix(mix(zoom0,Math.max(10.76,11.34/aspect),closing)-duel*.78,finishH,settle);
    const angle=mix(mix(-.64+.96*pan+.175*up,-.192,pull),presets.slant[0],settle)+shock*.29;
    const tilt=mix(mix(.064+.476*up-.27*duel,1.393,pull),presets.slant[1],settle)-shock;
    const eye=mix(23,28,settle);
    const side=-.47*(1-up)+.6*duel,high=7.94*(1-up)+.341*up+2.18*duel;
    const x=side*(1-pull),y=high*(1-pull),z=1.39*(1-up);
    cam.up.set(.052*(1-up)+duel*.08+shock*.23,1,0).normalize();
    cam.position.set(x+eye*Math.sin(angle)*Math.cos(tilt),y+eye*Math.sin(tilt),z+eye*Math.cos(angle)*Math.cos(tilt));
    cam.lookAt(x,y,z);
    cam.aspect=aspect;cam.zoom=2*eye*Math.tan(cam.fov*pi/360)/h*(1+shock*.63);
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    const offset=(1-clamp((presets.slant[2]-1)*3.3))*settle;
    cam.projectionMatrix.elements[8]-=(small?0:.054)*offset;
    cam.projectionMatrix.elements[9]+=(small?.057:.009)*offset;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    landscape.style.transform="translate3d("+(-angle*3.65)+"%,"+((1-up)*-1.36)+"%,0) scale("+(1+.106*(1-up)+duel*.046)+")";
    particleScale.value=clamp(boardWidth/830,.55,1.18)*sceneRatio();
    return {up,pan,duel,pull,settle};
  }
  function cloudBank(c,k,left,top,width,height,alpha){
    if(alpha<=0)return;
    c.save();c.globalAlpha=clamp(alpha);c.drawImage(ridges[k],left,top,width,height);
    if(top+height<boardHeight){
      c.fillStyle="#c9dfdf";c.fillRect(left,Math.floor(top+height),width,boardHeight-top-height+1.5);
    }
    c.restore();
  }
  // Layered mountain silhouettes recede at different rates as the camera clears the surface.
  function paintCrag(k){
    const sheet=bitmap(1460,654),p=sheet.getContext("2d"),rnd=seed(22467+k*654);
    const band=new Float32Array(sheet.width);
    for(const side of [-1,1]){
      const warm=side===1;
      let left=warm?727:0,right=warm?1460:733;
      const ink=warm?["#a09670","#526e67","#163d38"][k]:["#3e737b","#234c61","#092439"][k];
      const mist=warm?"#e2dfc9":"#81adb6";
      const spikes=Array.from({length:19},()=>[730+side*(82+624*rnd()),22+199*rnd(),11+57*rnd()]);
      const track=Array.from({length:8},(_,i)=>[14/Math.pow(1.55,i),4+4.1*i,6.28*rnd()]);
      for(let x=left;x<right;x++){
        const extent=clamp(Math.abs(x-730)/537);
        let v=410+34*k-extent*(111-9*k),spike=0;
        for(const [cx,height,width]of spikes){
          const ratio=Math.abs(x-cx)/width;
          spike=Math.max(spike,height*Math.exp(-.91*ratio**1.45));
        }
        for(const [amp,freq,a]of track)v+=amp*Math.cos(x/freq+a);
        band[x]=clamp(v-spike*extent+rnd()*5+Math.cos(1.13*x)*3.1,77,555);
      }
      const silhouette=new Path2D();
      silhouette.moveTo(left,620);
      for(let x=left;x<right;x++)silhouette.lineTo(x,band[x]);
      silhouette.lineTo(right,631);silhouette.closePath();
      p.save();p.clip(silhouette);
      p.fillStyle=ramp(p.createLinearGradient(0,105,0,546),[ink,ink,ink+"b4",mist+"76",mist+"17"]);
      p.fillRect(0,0,1460,647);
      for(let j=0;j<2863;j++){
        const x=Math.floor(left+(right-left)*rnd()),y=band[x]+rnd()*24;
        const h=(9+rnd()**2*172)*(.5+Math.abs(Math.cos(.05*x)));
        p.globalAlpha=.068+.112*rnd();
        const g=p.createLinearGradient(x,y,x,y+h);const shade=rnd()<.61?ink:mist;
        g.addColorStop(0,shade);g.addColorStop(1,shade+"00");
        stroke(p,x,y,x+side*(h*.112+3*Math.sin(x*.04)),y+h,g,.39+rnd()*3.8);
      }
      p.restore();
      p.save();p.globalAlpha=.39;
      for(let j=0;j<100;j++){
        const x=Math.floor(left+(right-left)*rnd()),y=band[x],h=3+rnd()*13;
        if(y>344)continue;
        const top=y-h;
        stroke(p,x,top,x,y+2,ink,.97);
        for(let k=1;k<=5;k++){
          const s=h*k*.06;
          oval(p,x,top+h*k*.158,s,s*.56,-.2,ink);
        }
      }
      p.restore();
    }
    return sheet;
  }
  const ridges=[],crags=[];
  function prepareMountain(i){
    ridges.push(paintRidge(i));
    crags.push(paintCrag(i));
  }
  function paintCrags(c,t,pan,pull){
    if(t<1.11||t>3.91)return;
    const w=boardWidth,h=boardHeight;
    c.save();
    const appear=curves(1.115,1.652,t);
    for(let i=0;i<3;i++){
      const u=curves(1.119+.065*i,1.594+.088*i,t);
      const width=w*(1.034+.052*i+pan*(.084+i*.053));
      const height=h*(.942+.046*i);
      c.globalAlpha=(i===0?.71:.94)*(1-pull)*(.52+.48*u);
      c.drawImage(crags[i],(w-width)*.5+.025*w*Math.sin(i*2.4+.8*t),h*(.118*(1-u)+.022*i+.036*pan),width,height);
    }
    c.globalAlpha=appear*(1-curves(1.99,2.82,t));
    for(let i=0;i<9;i++){
      const [a,b,d]=dust[i+29];
      const x=w*(.36+.38*a+.18*(t-1.6)),y=h*(.107+.208*b-.108*(t-1.62));
      const r=h*(.005+.014*d),lift=.24+.41*Math.sin(14*t+22*d);
      c.save();c.translate(x,y);c.rotate(-.17-.09*b);
      c.beginPath();c.moveTo(-r,-lift*r);
      c.quadraticCurveTo(-r*.42,-r*.19,0,0);c.quadraticCurveTo(.25*r,-r*.33,r,-lift*r);
      c.quadraticCurveTo(.395*r,-lift*r*.17,.05*r,.111*r);c.quadraticCurveTo(-.32*r,-lift*r*.068,-r,-lift*r);
      c.fillStyle=x>w*.51?"#243632":"#fff0ca";c.fill();c.restore();
    }
    c.restore();
  }
  function island(t){
    const w=boardWidth,h=boardHeight;
    const {up,pan,duel,pull,settle}=islandCamera(t);
    waterTime.value=time.value=t+4.35;waterLast=null;
    const surface=curves(3.86,4.884,t);
    drawGrid.value=surface;awakenField.value=curves(3.87,4.04,t)*(1-curves(4.641,4.99,t));
    progressWeather(t*1000);giltPower.value*=.04+.96*curves(3.74,4.474,t);
    changeRate.value=1;surge.value=1;previousTick=-1;
    auraClock.value=1.91+t*art.speed*.01;
    evolveCurrents(1000*t+1000);
    // Reuse the live fish rig below the glassy grid so the camera can land on the playable scene.
    for(const f of swimmers){
      f.distance=(f.i?-1.771:-1.31)+t*.885;
      f.cycle=f.i*2.58+3.52*t;
      f.count=0;f.grow=fishSize(f,0);f.charge=0;
      moveSpine(f);
    }
    lakeOpacity.value=curves(3.89,4.76,t)*art.carpLight*.01;swimVeil.value=0;
    flow(time.value,1);bendScales(null);
    if(gl){
      if(lakeOpacity.value>0){
        drawWakes();gl.setRenderTarget(schoolLayer);gl.clear(true,true,true);gl.render(pond,waterCam);gl.setRenderTarget(null);
      }
      gl.render(room,cam);
    }else{
      const savePitch=pitch,saveYaw=yaw,saveZoom=magnify;
      pitch=.48+.68*pull-.33*settle;yaw=.1+t*.013;magnify=1.04;
      renderFallback(t,0);
      pitch=savePitch;yaw=saveYaw;magnify=saveZoom;
    }
    const washes=underPen;
    washes.save();
    const x=w*(.609+.025*Math.sin(t*3)),y=h*(.31-up*.178);
    washes.globalCompositeOperation="lighter";
    washes.globalAlpha=(1-pull)*(.89-.45*up);
    haze(washes,x,y,w*.34,h*.46,"#ffcd74d5");
    for(let j=0;j<33;j++){
      const [a,b,d,r]=dust[j];washes.globalAlpha=.12*(1-pull)*d;
      washes.beginPath();washes.moveTo(x,y);
      const to=w*(a*1.83-.44)+h*.12*Math.sin(t+3*a);
      washes.lineTo(to,h*1.16);washes.lineTo(to+h*.115*r,h*1.16);washes.fillStyle="#fff6cc";washes.fill();
    }
    washes.restore();
    paintCrags(washes,t,pan,pull);
    cloudBank(washes,0,w*(-.23-.34*pan),h*.35,w*1.81,h*.78,(1-pull)*.59);
    cloudBank(washes,1,w*(-.53+.31*pan),h*.437+h*.185*up,w*1.62,h*.78,1-pull);
    const drift=clamp((t-1.1)/1.7),off=1-curves(2.24,2.96,t);
    cloudBank(pen,2,w*(-.41+.29*drift),h*(.305+.35*up),w*1.6,h*.6,.67*off);
    cloudBank(pen,1,w*(-.11-.26*drift),h*(.321+.346*up),w*1.61,h*.71,.74*off);
    pen.save();
    for(let i=0;i<87;i++){
      const [a,b,d,r,s,m]=dust[i],f=curves(1.42,1.99,t)*(1-curves(2.524,2.92,t));
      if(f<=0)break;
      const x=w*(.5+(.28+.33*r)*(i%2?-1:1))+h*.21*Math.sin(d*21+t)*b;
      const y=h*(.55+.48*s)-h*up*(.12+.77*m);
      const size=h*(.0015+.011*b**4);
      pen.globalAlpha=f*(.47+.52*d);oval(pen,x,y,size,size*.46,t*(2+4*r)+a*8,i%3?"#ffb088":"#ffdb71");
    }
    pen.restore();
    const shade=duel*.54+.37*curves(3.137,3.62,t)*(1-curves(3.75,4.61,t));
    washSky(shade);
    framing(pen,(.43+.56*duel)*(1-settle));
  }
  const strikeTime=3.221;
  const relics=new T.Scene(),relicCam=new T.PerspectiveCamera(25,1,.1,18);
  const duelSkin=[false,true].map(white=>{
    const mat=stoneMaterial(white);
    mat.uniforms.byQi={value:0};mat.uniforms.viewPower={value:1};
    mat.uniforms.lastPos={value:new T.Vector2(-12,12)};
    mat.uniforms.atari={value:0};mat.uniforms.showInk={value:1};
    mat.uniforms.showThreat.value=0;
    mat.uniforms.gloss={value:.91};mat.uniforms.heat.value=.035;
    const gem=mesh(stoneShape(finish,2),mat,relics);gem.frustumCulled=false;
    return gem;
  });
  const dusk=new T.Scene(),darken=new T.MeshBasicMaterial({color:0x02121f,transparent:true,opacity:0,depthWrite:false,depthTest:false});
  const duskCam=new T.OrthographicCamera(-1,1,1,-1,.1,5);
  duskCam.position.z=1;mesh(new T.PlaneGeometry(2,2),darken,dusk);
  function washSky(amount){
    if(amount<=0)return;
    if(!gl){paleFlash(drawing,amount,"#011328");return;}
    paleFlash(underPen,amount,"#031120");
    darken.opacity=amount;
    gl.autoClear=false;gl.render(dusk,duskCam);gl.autoClear=true;
  }
  function relicPose(i,t){
    const a=boardWidth/boardHeight,side=i?1:-1;
    const fly=curves(2.36,2.988,t),slow=curves(2.893,3.186,t),drive=clamp((t-3.072)/.149)**2.62;
    const meet=1-curves(3.244,3.355,t);
    const r=mix(.008,Math.min(.192,.185*a),fly)*meet;
    const d=mix(a*.3+.093,.118+.022*a,fly)-.056*slow;
    const sx=side*(r+d*(1-drive));
    const sy=side*(.176*(1-fly)+.038*(1-drive))*(1-drive)+Math.sin(fly*pi)*(.22*i-.097);
    const rz=side*(1.39*(1-fly)-.112+.14*drive);
    const rx=1.089+.32*slow+.18*(1-drive)*Math.cos(i*1.97+fly*5.31)-2.45*(1-fly);
    const ry=side*(.195+.73*(1-fly)+.37*slow+.38*drive);
    return {x:sx,y:sy,r,z:side*.21*(1-fly),rz,rx,ry};
  }
  function relicTails(c,t){
    const w=boardWidth,h=boardHeight;
    const alpha=curves(2.372,2.678,t)*(1-curves(3.171,3.39,t));
    if(alpha<=0)return;
    c.save();c.lineCap="round";
    for(let i=0;i<2;i++){
      const s=i?1:-1,light=i?seaMint:seaGold,pose=relicPose(i,t),x=w*.5+pose.x*h,y=h*(.5-pose.y),r=pose.r*h;
      const reach=Math.max(.26*h,(i?w-x:x)+.246*h);
      const path=(q,b)=>[
        x+s*(r*(1.-b*b*.46)+q*reach),
        y+b*Math.sqrt(.25+.75*q)*Math.min(h*.23,r*1.88)+s*h*(.153*Math.sin(5.74*q-.51)*q+.34*q*q)
      ];
      for(let j=0;j<68;j++){
        const [a,b,d,m,l,f]=dust[j+97*i];
        const broad=j<9;
        c.globalCompositeOperation=broad?"source-over":"lighter";
        c.globalAlpha=alpha*(broad?.056+.125*m:.12+.5*l);
        c.strokeStyle=broad?(i?"#c6fcff":"#07121c"):(j%4===0?"#fff8df":light);
        c.lineWidth=h*(broad?.034+.114*a:.00046+.0036*d**4);
        c.beginPath();
        const sway=(a-.5)*(broad?.93:1.87);
        for(let n=0;n<34;n++){
          const q=n/33,freq=7.14*(q+.11*t)+b*3.14;
          let [px,py]=path(q,sway+.35*Math.sin(freq+f*1.56+t*3.2)*(.1+q));
          if(n)c.lineTo(px,py);else c.moveTo(px,py);
        }
        c.stroke();
      }
      c.globalCompositeOperation="lighter";
      for(let j=0;j<145;j++){
        const [a,b,d,m,g]=dust[j+i*170],q=fraction(a-t*(.45+.841*d)),[px,py]=path(q,(b-.5)*2.5);
        sparkDot(c,px,py,h*(.004+.026*g**3),!i,alpha*(.26+.74*m));
      }
      c.globalAlpha=alpha*.57;
      haze(c,x+s*r*.91,y,r*.67,r*.91,light+"82");
      c.globalAlpha=alpha*.77;
      crescent(c,x,y,r*1.012,(i?-.47:.53)*pi,(i?.34:1.34)*pi,light,h*.0018);
      shimmerAt(c,x+s*r*.888,y+(-.27+.49*Math.cos(6*t))*r,r*.113,light,alpha*.8);
    }
    c.restore();
  }
  function flyStones(t){
    if(t<2.356||t>3.352)return;
    const w=boardWidth,h=boardHeight;
    relicCam.position.set(0,0,.5/Math.tan(12.5*pi/180));relicCam.aspect=w/h;
    relicCam.updateProjectionMatrix();relicCam.updateMatrixWorld(true);
    for(const [i,obj]of duelSkin.entries()){
      const p=relicPose(i,t),q=1-p.z/relicCam.position.z;
      obj.scale.setScalar(Math.max(.0001,p.r/.464)*q);
      obj.position.set(p.x*q,p.y*q,p.z);obj.rotation.set(p.rx,p.ry,p.rz,"ZXY");
      obj.material.uniforms.heat.value=.035+.38*curves(3.01,3.22,t);
      obj.material.uniforms.glow.value.setHex(i?0x8afff2:0xffc441);
      if(!gl){
        const r=p.r*h,img=stones(finish)[i?"W":"B"].icon;
        drawing.save();drawing.translate(w*.5+p.x*h,(.5-p.y)*h);drawing.rotate(p.rz);
        drawing.scale(1,.54+.46*Math.abs(Math.sin(p.rx)));
        drawing.shadowBlur=r*.21;drawing.shadowColor="#0009";drawing.drawImage(img,-r,-r,r*2,r*2);drawing.restore();
      }
    }
    if(gl){gl.autoClear=false;gl.clearDepth();gl.render(relics,relicCam);gl.autoClear=true;}
    relicTails(pen,t);
  }
  function cometBloom(c,t){
    const w=boardWidth,h=boardHeight;
    const x=.5*w,y=h*.5;
    const strike=t-strikeTime;
    const pre=curves(3.043,3.227,t),flight=curves(3.15,3.273,t);
    if(t<3.035||t>4.28)return;
    const u=clamp(strike/.915);
    const flash=pre*(1-curves(.016,.207,strike));
    c.save();c.translate(x,y);
    if(flight>0){
      const r=h*(.031+ease(strike/.704)*.714);
      c.save();c.globalCompositeOperation="lighter";
      c.globalAlpha=flight*.63*(1-u);
      for(let j=0;j<6;j++){
        const z=r*(1+.026*j);
        crescent(c,0,0,z,-pi*.26+2*j,pi*.83+2*j,j%3?"#fff4b4":"#76f7ff",h*(j===0?.010:.0017));
      }
      c.restore();
    }
    const spray=reelStyle.sparkle/100;
    for(let j=0;j<Math.floor(390*spray);j++){
      const [a,b,d,m,v,n,s]=dust[j],time=clamp((strike-m*.104)/(d*.44+.55));
      if(time<=.0001||time>.996)continue;
      const ang=a*tau+.128*Math.sin(12*a);
      const th=ang+.247*time*(d-.5),dist=h*(1.38*v**1.7+.264)*ease(time);
      const dx=dist*Math.cos(th),dy=dist*Math.sin(th)+time*time*h*.369;
      const speed=Math.min(.72,1.26*(1-time)**4)*(.87+.15*m);
      if(j%8===0){
        c.globalCompositeOperation="source-over";
        c.globalAlpha=.83*(1-time);const thick=h*(.002+.02*m**3)*(1-.41*time);
        oval(c,dx,dy,thick*(1+.7*speed),thick,th,Math.cos(ang)<0?"#01101d":"#f5eedb");
      }else{
        c.globalCompositeOperation="lighter";
        const color=Math.cos(ang)<-.09?"#ffd27b":s<.31?"#ffe492":"#bfffff";
        c.globalAlpha=clamp((.14+b)*(1-time**2));
        stroke(c,dx,dy,dx*(1-.46*speed*v),dy-(dy-time*time*h*.29)*.46*speed*v,color,h*(.00067+.0043*b**5));
        if(j%3===0)sparkDot(c,dx,dy,h*(.008+.024*m**4),s>.41,1-time);
      }
    }
    c.restore();
    if(flash>.002){
      const power=flash*reelStyle.kick*.01;
      streak(c,x,y,h*(.3+flight*.96),h*.023,"#ffb953",power);
      streak(c,x,y,h*.018,h*.894,"#ffe6b4",power);
      c.save();c.globalCompositeOperation="lighter";c.globalAlpha=clamp(power);
      haze(c,x,y,h*(.15+.69*flight),h*(.14+.48*flight),"#ffd06fed");
      c.restore();paleFlash(c,power*flight*.93);
    }
  }
  const dyad=bitmap(760,760);
  function lacquerSun(){
    const p=dyad.getContext("2d");p.save();p.translate(380,380);p.scale(3.44,3.44);
    p.shadowColor="#ffe3a1";p.shadowBlur=11;
    circle(p,0,0,100,ramp(p.createRadialGradient(-41,-46,4,0,0,113),["#274153","#101f2b","#03131c","#082c35"]));
    p.shadowBlur=0;p.lineWidth=.84;p.strokeStyle="#ffe0a1";
    p.fillStyle=ramp(p.createLinearGradient(-27,-96,49,98),["#fff9e2","#fffdf2","#f6edcc","#beded9","#ebfff3"]);
    p.beginPath();p.moveTo(0,-100);p.arc(0,0,100,-pi/2,pi/2);p.arc(0,50,50,pi/2,-pi/2);p.arc(0,-50,50,pi/2,-pi/2,true);
    p.fill();p.stroke();
    p.save();p.clip();p.globalAlpha=.34;
    for(let j=0;j<136;j++){
      const [a,b,d,r]=dust[j];
      crescent(p,0,-50,7+84*a,b*tau,b*tau+d*.7,"#bd975e",.1+.74*r);
    }
    p.restore();
    for(let j=0;j<125;j++){
      const [a,b,d,r]=dust[j+100];p.globalAlpha=.21+.48*r;
      const rad=47*a;
      crescent(p,0,50,rad,b*tau,b*tau+d*.7,"#ecc16a",.15+.48*d);
    }
    p.globalAlpha=1;
    circle(p,0,-50,16.7,"#c49d52");circle(p,0,-50,15.5,"#fffde7");circle(p,0,50,16.8,"#b9843b");circle(p,0,50,15.4,"#04121e");
    crescent(p,0,0,100,0,tau,"#fff4b5",1.12);crescent(p,0,0,103,0,tau,"#ffbd51",.56);
    p.restore();
  }
  lacquerSun();
  function twoSpirits(c,t){
    if(t<3.257||t>4.204)return;
    const w=boardWidth,h=boardHeight,u=t-3.257;
    const travel=curves(.031,.411,u),settle=curves(.314,.876,u);
    const alpha=curves(.001,.11,u)*(1-curves(.786,.92,u));
    const angle=-1.96+travel*3.063+2.93*settle+u*.914;
    const xy=project(0,.013,0),x=mix(w*.5,xy[0],settle),y=mix(h*.5,xy[1],settle);
    const r=h*(.084+.153*ease(u/.241))*(1-.955*settle**1.42);
    const slant=1-.17*Math.sin(pi*settle);
    c.save();c.translate(x,y);c.scale(1,slant);
    const spiral=1-curves(.48,.906,u);
    c.globalAlpha=alpha*.89;haze(c,0,0,r*2.18,r*1.96,"#ffe18c8c");
    for(let i=0;i<2;i++){
      c.save();c.rotate(angle+pi*i);
      const current=i?"#dcfffb":"#ffcf77";
      for(let j=0;j<48;j++){
        const [a,b,d,e,f]=dust[j+i*151];
        const brush=j<14;
        c.globalCompositeOperation=brush?"source-over":"lighter";
        c.lineWidth=r*(brush?.052+.166*e:.002+.019*b**3);
        c.lineCap="round";
        c.strokeStyle=brush?(i?"#071827":"#fff4d3"):(j%5?current:"#faffff");
        const strength=alpha*spiral*(brush?.51:.28+.49*f);
        c.globalAlpha=strength;
        c.beginPath();
        const reach=(.62+1.86*d)*(1+.53*(1-travel))*Math.min(1,1.6*spiral);
        for(let n=0;n<=56;n++){
          const v=n/56;
          const q=-pi*.462+v*(2.15+.44*b)+.24*a;
          const rad=r*(.58+.66*v+reach*v*v+.31*e*Math.sin(3.14*v)+.043*Math.sin(7*q+32*a+5*u));
          const sx=rad*Math.cos(q),sy=rad*Math.sin(q);
          if(n===0)c.moveTo(sx,sy);else c.lineTo(sx,sy);
          if(n>0&&n%4===0){
            c.lineWidth=r*(brush?.052+.166*e:.002+.019*b**3)*(1.18-.94*v);
            c.globalAlpha=strength*(1-.95*v**2);
            c.stroke();c.beginPath();c.moveTo(sx,sy);
          }
        }
        c.stroke();
      }
      c.globalCompositeOperation="lighter";
      for(let j=0;j<106;j++){
        const [a,b,d,e,g]=dust[j+i*188];
        const q=(a*2.69+.962*e+1.53*u)%(1.71*pi),rad=r*(1.12+.51*q+.83*b);
        sparkDot(c,Math.cos(q)*rad,Math.sin(q)*rad,r*(.025+.151*d**4),!i,(.24+.74*g)*spiral*alpha);
      }
      c.restore();
    }
    c.save();c.globalCompositeOperation="lighter";c.rotate(-angle*.76);
    c.globalAlpha=.7*alpha;
    crescent(c,0,0,r*1.139,0,tau,"#ffe2a5",r*.008);
    crescent(c,0,0,r*1.29,0,tau,"#ffc361",r*.008);
    for(let i=0;i<72;i++){
      c.rotate(pi/36);
      if(i%9===0){
        c.save();c.translate(1.297*r,0);c.rotate(pi*.25);c.fillStyle="#ffe5a3";c.fillRect(-r*.036,-r*.036,r*.072,r*.072);c.restore();
      }
      const tip=i%3===0?1.273:1.224;
      stroke(c,1.18*r,0,tip*r,0,i%9===0?"#ffdb77":"#fff9e5",r*(i%3===0?.013:.006));
    }
    c.restore();
    c.rotate(angle);
    c.globalAlpha=alpha;c.drawImage(dyad,-1.105*r,-1.105*r,2.21*r,2.21*r);
    c.restore();
    streak(c,x,y,r*1.97,r*.016,"#ffd495",alpha*.52);
  }
  function firstLines(c,t){
    if(t<3.978)return;
    const h=boardHeight,w=boardWidth,p=project(0,0,0);
    const v=clamp((t-4.036)/.944),flash=curves(3.99,4.153,t)*(1-curves(4.159,4.485,t));
    streak(c,p[0],p[1],w*.63,h*.019,"#ffdc98",flash);
    c.save();c.globalCompositeOperation="lighter";
    const a=curves(4.,4.122,t)*(1-curves(4.534,4.961,t));
    for(let i=0;i<4;i++)ringAt(c,0,0,.08,7.31*ease(v*.895)-i*.19,i%2?"#ffcc66":"#e4ffff",h*(i===1?.007:.0021),a*(.77-i*.13),t*3);
    const phase=drawGrid.value*7.1-.43;
    // Threads of water draw inward and bead at each emerging intersection.
    for(let i=-4;i<=4;i++)for(let z=-4;z<=4;z++){
      const bead=clamp((phase-Math.hypot(i,z)+1.07)/1.12);
      if(bead>0&&bead<1){
        const gap=1-bead,hue=(i+z)%2!==0;
        const centre=project(i,.038,z);
        for(const side of [-1,1]){
          const x=i+side*gap*(.61-.33*hue),y=z+side*gap*(.28+.33*hue);
          const tip=project(x,.043+.34*Math.sin(pi*bead),y);
          c.globalAlpha=.53*a*Math.sin(pi*bead);
          stroke(c,...centre,...tip,hue?"#beffff":"#ffc769",h*.0026);
          sparkDot(c,...tip,h*.017,!hue,a*Math.sin(pi*bead));
        }
      }
      const d=Math.hypot(i,z);
      if(phase<d-.02)continue;
      const point=project(i,.053,z),hot=Math.max(0,1-(phase-d)/1.48);
      c.globalAlpha=a*.76;
      if(i<4&&phase>=Math.hypot(i+1,z))stroke(c,...point,...project(i+1,.053,z),"#ffd582",h*.0016);
      if(z<4&&phase>=Math.hypot(i,z+1))stroke(c,...point,...project(i,.053,z+1),"#ffd582",h*.0016);
      if(hot>0)shimmerAt(c,...point,h*(.0032+.0074*hot),"#ffe382",a*hot*.91);
    }
    for(let i=0;i<183;i++){
      const [d,r,f,b,m]=dust[i],u=clamp(v*1.46-.53*b);
      const rad=(.745+5.58*f)*ease(u);
      const p=project(Math.cos(d*tau)*rad,.23+Math.sin(pi*u)*r*3.06,Math.sin(d*tau)*rad);
      sparkDot(c,p[0],p[1],h*(.006+.019*m**3),b>.34,Math.sin(pi*u)*a);
    }
    c.restore();
  }
  let filmAudio=null;
  const muteReel=optionalAudio(muteReelImpl);
  function muteReelImpl(){
    if(!audio||!filmAudio)return;
    const was=filmAudio;filmAudio=null;
    const t=audio.currentTime;
    was.gain.cancelScheduledValues(t);was.gain.setTargetAtTime(.00001,t,.009);
    setTimeout(()=>was.disconnect(),85);
  }
  const beginScore=optionalAudio(beginScoreImpl);
  function beginScoreImpl(position){
    muteReel();
    if(song==="rain"){syncTrack();return;}
    if(!audio||!sound||!master||!airBuffer)return;

    const group=audio.createGain(),start=audio.currentTime+.016;
    group.gain.value=.82*reelStyle.volume/100;group.connect(channels.music);filmAudio=group;
    const send=audio.createGain(),d=audio.createDelay(1),fade=audio.createGain(),soft=audio.createBiquadFilter();
    send.gain.value=.33;d.delayTime.value=.237;fade.gain.value=.38;soft.frequency.value=1880;
    send.connect(d);d.connect(soft);soft.connect(group);soft.connect(fade);fade.connect(d);
    function cue(at,f,to,length,amplitude,attack=.006,place=0,mode="sine",wet=.52){
      if(at+.019<position)return;
      const from=start+Math.max(at-position,0),toTime=from+length;
      const v=audio.createGain();
      v.gain.setValueAtTime(.00001,from);
      v.gain.exponentialRampToValueAtTime(Math.max(amplitude,.0001),from+attack);
      v.gain.exponentialRampToValueAtTime(.00001,toTime);
      let src,rate;
      if(mode==="air"){
        src=audio.createBufferSource();src.buffer=airBuffer;src.loop=true;
        const filter=audio.createBiquadFilter();filter.type="bandpass";filter.Q.value=.78;src.connect(filter);filter.connect(v);rate=filter.frequency;
      }else{
        src=audio.createOscillator();src.type=mode;src.connect(v);rate=src.frequency;
      }
      rate.setValueAtTime(f,from);rate.exponentialRampToValueAtTime(to,from+length*(mode==="air"?.87:mode==="triangle"?.174:.58));
      const pan=audio.createStereoPanner?audio.createStereoPanner():audio.createGain();
      if(pan.pan)pan.pan.value=place;
      v.connect(pan);pan.connect(group);
      if(wet>0){const g=audio.createGain();g.gain.value=wet;pan.connect(g);g.connect(send);}
      src.start(from);src.stop(toTime+.018);
    }
    function harp(at,f,level,pos=0){
      cue(at,f*1.005,f,1.96,level,.009,pos);
      cue(at,f*2.008,f*2.002,.69,level*.31,.004,pos);
      cue(at+.017,f*3.004,f*3.021,1.16,level*.126,.012,pos);
    }
    function boom(at,weight,bass){
      cue(at,bass*2.79,bass,.81,.43*weight,.005,0,"triangle",.13);
      cue(at,bass*1.36,bass*.81,1.71,.33*weight,.008,0,"sine",.1);
      cue(at,bass*4.24,bass*1.925,.66,.159*weight,.009,.025,"sine",.57);
      cue(at,1700,230,.391,.23*weight,.003,0,"air");
    }
    const dice=seed(8544);
    // Submerged resonance, rising air and droplets breaking the surface.
    cue(position,82.4,73.42,Math.max(.245,5.24-position),.071,.072,0,"sine",.12);
    cue(0,159,451,1.404,.25,.551,0,"air");harp(.012,293.66,.152,-.41);harp(.39,440,.132,.46);
    for(let i=0;i<15;i++){
      const hz=279+dice()*490;
      cue(.008+dice()*.957,hz,hz*(1.23+dice()*.63),.092+dice()*.102,.015+dice()*.026,.011,dice()*1.68-.84);
    }
    cue(.52,121,5681,.88,.417,.614,-.17,"air");cue(1.097,5149,291,.92,.317,.014,.22,"air");
    boom(1.13,.7,66);harp(1.236,587.33,.102,.35);
    for(let i=0;i<18;i++)cue(1.163+.493*dice(),1100+dice()*2620,190+dice()*393,.081+.218*dice(),.032+dice()*.021,.007,dice()*1.84-.92,"air");
    cue(1.35,100,76,1.8,.14,.5,-.32,"sine");
    cue(1.48,95,394,1.55,.256,.33,0,"air");boom(1.69,.58,50);
    harp(1.74,220,.123,-.17);harp(1.965,293.66,.136,0);harp(2.203,369.99,.129,.31);
    cue(2.312,199,3120,.602,.28,.319,-.74,"air");cue(2.422,245,3400,.602,.28,.339,.74,"air");
    cue(2.52,210,73.4,.71,.172,.311,0,"sine",.21);
    cue(2.87,130,1700,.33,.167,.272,0,"air",.04);
    // Stone on stone. A dry ceramic contact before the low drum and suspended bronze harmonics.
    boom(strikeTime,1.43,53);
    cue(strikeTime,2015,763,.177,.255,.0014,0,"triangle");
    cue(strikeTime,7931,2023,.461,.36,.002,0,"air");
    cue(strikeTime+.024,617,184,1.55,.271,.077,0,"air");
    for(const [j,hz] of [146.83,293.66,437.66,592.92,882.14,1459].entries()){
      cue(strikeTime+j*.015,hz,hz*.997,2.2-j*.162,.215/(1+.63*j),.012,-.28+.11*j);
    }
    cue(3.61,2300,323,.78,.218,.36,.15,"air");
    boom(4.096,.72,73.41);
    for(const [i,f]of [293.66,369.99,440,554.37,587.33,739.99,880,1108.73,1174.66].entries()){
      harp(4.095+.079*i,f,.097-.0056*i,(i%2?.37:-.44));
    }
    harp(4.809,293.66,.143);cue(4.82,146.83,146.83,2.08,.121,.015);
    setTimeout(()=>{if(filmAudio===group){filmAudio=null;group.disconnect();}},Math.max(850,7800-position*1000));
  }
  function stageOpening(){
    if(film.staged)return;
    invalidateBoard();
    if(manual)stopMotion();
    clearTimeout(warningTimer);gestures.stop();shot=null;noHover();
    for(const p of arenaPieces.values())p.body.visible=p.rim.visible=false;
    shadows.count=settledShadows=0;
    activeBoard={};selectedGroup=null;activeSide="B";initialized=false;
    updateMap(null);updateFishStats();reflectPosition();initialized=true;
    focusTween=null;insight.value=0;startle.value=shatterAt.value=-100;
    film.staged=true;
  }
  function clearLayers(){
    underPen.clearRect(0,0,boardWidth,boardHeight);pen.clearRect(0,0,boardWidth,boardHeight);
    if(!gl)drawing.clearRect(0,0,boardWidth,boardHeight);
  }
  function drawFilm(t,drift=0){
    stageOpening();
    clearLayers();

    if(t<crossing)shootWater(t,drift);
    else {
      island(t);
      flyStones(t);cometBloom(pen,t);twoSpirits(pen,t);firstLines(pen,t);
    }
    waterBreak(pen,t);
    if(t<4.654){
      pen.save();pen.globalAlpha=.34*(1-curves(4.181,4.654,t));pen.drawImage(grainSurface,0,0,boardWidth,boardHeight);pen.restore();
    }
  }
  function showFilm(now){
    if(film.running&&!openingReady()){
      nextScene("一氣之間","準備開場");
      if(allowMotion&&now-film.tick>=40){film.tick=now;film.idle+=.016;drawFilm(0,film.idle);}
      if(allowMotion)requestDraw();
      return;
    }
    if(film.running){
      if(!film.ref){
        film.ref=now;film.advance=runtime.filmClock();beginScore(film.at);
      }
      film.at=clamp(film.advance(film.at,(now-film.ref)*.001,scorePosition()),0,5);
      film.ref=now;
      if(film.at>=5){enterBoard(false);return;}
    }
    const idle=allowMotion&&film.at===0&&!film.running;
    if(idle&&film.tick>0&&now-film.tick<40){requestDraw();return;}
    if(idle&&film.tick>0)film.idle+=Math.min(.052,(now-film.tick)*.001)*.39;
    film.tick=now;
    drawFilm(film.at,film.idle);
    if(paperReturn){
      const heads=seaPose.map(([p])=>project(p.x,p.y,p.z));
      if(!allowMotion||!paperReturn.draw(now,heads)){paperReturn.finish();paperReturn=null;}
    }
    syncMovie();
    if(film.running||idle)requestDraw();
  }
  // A single frame loop drives the title, board, and end sequence.
  const names=["雙鯉","破水","浮島","對撞","兩儀","開盤"];
  function syncMovie(){
    if(film.done||mode==="home"||mode==="setup")return;
    if(!openingReady()){
      playFilm.textContent=film.running?"暫停":"繼續";
      nextScene("一氣之間","準備開場");return;
    }
    const key=cutAt(film.at);
    if(film.part!==key){
      film.part=key;
      nextScene(names[key],demoGame?"全局示範":computer?levels[difficulty]+" · 你執"+sideName(human):"雙人對弈");
    }
    playFilm.textContent=film.running?"暫停":"繼續";
    progress(film.at/5);
  }
  function home(save=true){
    root.classList.add("returning");
    if(browsing){
      ({human,difficulty,lastSnapshot}=browsing);
      browsing=null;save=false;
    }
    completed=null;
    muteReel();stopMotion();releaseFish();finale=null;steps.length=0;record=[];resigned=null;dead.clear();
    setSight(false,true);
    demoGame=demoPaused=false;computer=null;score=null;selected=null;selectedPoint=null;
    petal.visible=false;pondTime=0;landing=null;
    for(const f of swimmers){f.lift=0;f.bubble=null;}
    Object.assign(film,{at:0,ref:0,part:-1,done:false,staged:false,running:false,tick:-1,idle:0});
    clearLayers();drawGrid.value=1;awakenField.value=0;
    previousTick=previousSwim=-1;cam.up.set(0,1,0);view="slant";[yaw,pitch,magnify]=presets.slant;
    showMode("home");if(save)remember();requestDraw();
  }
  function enterBoard(skipped=true){
    if(skipped)muteReel();
    film.motes=null;
    Object.assign(film,{at:5,done:true,running:false,ref:0,tick:-1,part:-1,staged:false});
    drawGrid.value=1;awakenField.value=0;
    cam.up.set(0,1,0);previousSwim=previousTick=-1;clearLayers();initialized=false;
    setSight(attentive,true);
    if(demoGame)tour={clock:showcase.clock(),auto:true,seen:false,focus:0,chapter:-1,countSince:0};
    showMode(demoGame?"demo":"play");updateSelection();initialized=true;
    placeCamera();remember();requestDraw();
  }
  function holdFilm(){
    film.running=false;film.ref=0;muteReel();syncTrack();syncMovie();requestDraw();
  }
  function startOpening(automatic){
    if((mode!=="home"&&mode!=="setup")||!settings.hidden)return;
    film.motes=allowMotion?Cinema.lettering(get(mode==="setup"?".match-panel":".main-menu")):null;
    computer=mode==="setup"?other(human):null;
    demoGame=automatic;armAudio();showMode("opening");
    stageOpening();
    if(!allowMotion){enterBoard();return;}
    film.ref=0;film.running=true;film.tick=-1;
    const pending=prepareMusic("opening");
    film.preparing=pending;
    pending?.then(()=>{
      if(film.preparing===pending){film.preparing=null;requestDraw();}
    });
    syncMovie();requestDraw();
  }
  const prepareMusic=optionalAudio(prepareMusicImpl);
  function prepareMusicImpl(scene){
    if(!sound||song!=="rain"||!conductor)return null;
    const ctx=audio;
    if(ctx?.state!=="running")return null;
    return runtime.bounded(conductor.prepare(scene),2500,()=>{if(audio===ctx)loseSound();});
  }
  function openMatch(){
    difficulty=window.GoOpponent.defaultLevel;
    showMode("setup");configureMatch();requestDraw();
    get('[data-human="'+human+'"]').focus({preventScroll:true});
  }
  get(".versus").addEventListener("click",openMatch);
  for(const b of all("[data-human]"))b.addEventListener("click",()=>{
    human=b.dataset.human;configureMatch();ping(human==="B"?293.66:440,0,.49,.066);
  });
  for(const b of all("[data-level]"))b.addEventListener("click",()=>{
    difficulty=b.dataset.level;configureMatch();ping({easy:392,normal:493.88,hard:587.33}[difficulty],0,.46,.052);
  });
  function leaveMatch(){
    showMode("home");get(".versus").focus({preventScroll:true});requestDraw();remember();
  }
  get(".return-home").addEventListener("click",leaveMatch);
  function newGame(){
    const pending=saves.game;
    if(pending&&!pending.result&&pending.length){
      shell.ask("開始新局將取代第 "+pending.length+" 手的存檔。",()=>startOpening(false));
    }else startOpening(false);
  }
  get(".ai-start").addEventListener("click",newGame);
  get(".start").addEventListener("click",newGame);
  get(".demo").addEventListener("click",()=>startOpening(true));
  playFilm.addEventListener("click",()=>{
    if(mode==="opening"){
      if(film.running){holdFilm();return;}
      film.ref=0;film.running=true;film.tick=-1;syncMovie();
    }else if(mode==="ending"){
      finale.paused=!finale.paused;finale.clock=null;
      playFilm.textContent=finale.paused?"繼續":"暫停";
      syncTrack();
    }
    requestDraw();
  });
  function skipMovie(){
    if(mode==="opening")enterBoard();
    else if(mode==="ending")showResult(true);
  }
  // Short, legal positions make the effects accessible without disturbing a match.
  function study(name,restored=false){
    stopMotion();releaseFish();muteReel();clearLayers();noHover();
    studyName=name;computer=null;demoGame=false;if(!restored)dead.clear();selected=null;
    recommendation.clear();score=null;record=[];resigned=null;finale=null;
    Object.assign(film,{at:5,done:true,running:false,ref:0,tick:-1,part:-1,staged:false});
    drawGrid.value=1;awakenField.value=0;
    cam.up.set(0,1,0);previousSwim=previousTick=-1;setSight(attentive,true);
    view="custom";yaw=name==="count"?0:.071;pitch=name==="count"?1.53:1.009;
    magnify=name==="count"?1.26:name==="danger"?1.97:1.69;
    if(!restored){
      const list=Life.examples[name];
      steps.splice(0,steps.length,...Go.replay(name==="count"?list:list.slice(0,-1)));
    }
    showMode("study");
    for(const b of all("[data-study]"))b.setAttribute("aria-pressed",String(b.dataset.study===name));
    if(name==="count")assess(!restored);
    initialized=false;
    if(restored||name==="count"){updateSelection();if(!restored)remember();}
    else playMove(Life.examples[name].at(-1));
    initialized=true;placeCamera();requestDraw();
  }
  get(".study-start").addEventListener("click",()=>study("danger"));
  for(const b of all("[data-study]"))b.addEventListener("click",()=>study(b.dataset.study));
  get(".study-again").addEventListener("click",()=>study(studyName));
  get(".study-exit").addEventListener("click",()=>home());
  skipFilm.addEventListener("click",skipMovie);
  document.addEventListener("keydown",e=>{
    if(!root.isConnected||recovering||e.key!=="Escape"||!settings.hidden||e.repeat)return;
    if(root.classList.contains("immersive"))shell.immerse(false);
    else if(browsing&&(mode==="review"||mode==="result"))returnToArchive();
    else if(mode==="setup")leaveMatch();
    else if(mode==="study"||mode==="demo")home();
    else if(mode==="play"||mode==="count")shell.pause();
    else if(mode==="opening"||mode==="ending")skipMovie();
    else return;
    e.preventDefault();
  });
  const launchAt=1.22;
  let flight=null,finale=null;
  function releaseFish(){
    if(finale?.mounted){flight.mount(false);finale.mounted=false;}
    cam.up.set(0,1,0);previousSwim=-1;
  }
  function seedsOfWinner(){
    const cells=score.wave.filter(p=>!p.stone&&p.side===score.winner);
    // Grow the winning garden on real territory only. Leave breathing room between trees.
    const chosen=[];
    for(const {p} of cells)if(!adjacent(p).some(n=>chosen.includes(n)))chosen.push(p);
    return chosen.slice(0,22);
  }
  function evaluateRecord(){
    const board=Go.position(record);
    return resigned?Go.resignation(board,resigned):Go.score(board,dead);
  }
  function ensureFlight(){
    if(!flight)flight=window.createFlight({T,cam,gl,canvas,mesh,v3,clamp,tau,squash,mix,curves,backbone,pi,ground,garden,stoneMaterial,stoneShader,arenaPieces,insight,time,surge,noiseMap,seed,project,skinPoint,haze,fraction,circle,carpPair,warpPart,brushCarp,bitmap,stroke,abc,oval,xOf,zOf,Go,pond,streak,dust,dpr:sceneRatio});
    flight.setReflectionScale(.5+.25*detail());
    return flight;
  }
  function startEnding(replay=false){
    stopMotion();muteReel();selected=null;
    finale=null;
    if(!replay){
      record=steps.slice();
      if(!demoGame){
        const endedAt=Date.now();
        completed={endedAt,id:window.crypto?.randomUUID?.()||endedAt+"-"+Math.random().toString(36).slice(2)};
      }
    }
    score=evaluateRecord();
    showMode("ending");initialized=false;updateSelection();initialized=true;
    focusTween=null;sightWave.value=0;
    if(!allowMotion){finale=null;showResult(true);return;}
    // The underwater replay copies the board geometry before its first frame.
    if(gl)useStoneLevel(2);
    prepareEnding();
    const gates=ensureFlight().setPosition(record,score);
    const pending=prepareMusic("ending");
    const last=record.slice().reverse().find(m=>m.p&&score.board[m.p]===m.side)?.p;
    finale={
      clock:null,advance:runtime.filmClock(),elapsed:0,paused:false,mounted:false,waiting:true,pending,gates,last,
      start:[yaw,pitch,magnify],lift:insight.value,
      end:launchAt+flight.duration,run:launchAt+flight.duration+1.94,
      beds:seedsOfWinner(),cue:0
    };
    const current=finale;
    pending?.then(()=>{
      if(current===finale){current.pending=null;requestDraw();}
    });
    if(!programs.ready.board||!programs.ready.ending||pending)nextScene("一局將盡","準備雙鯉");
    else endingLabel();
    syncTrack();
    remember();requestDraw();
  }
  function endingLabel(){
    nextScene("一局將盡",resigned?sideName(resigned)+"棋認輸":finale.last?"末手 "+finale.last:"雙方虛手");
  }
  function setVictoryGarden(){
    selectedGroup={stones:[],air:finale?.beds||seedsOfWinner()};
    activeSide=score.winner;
  }
  const resultView=window.createResult(root,{
    review:enterReview,
    bindHover:(button,i)=>shell.bindHover(button,i),
    notice:message=>shell.notice(message),
    stamp(delay){
      ping(181,delay,.19,.137,true);
      ping(86,delay+.014,.44,.094,false,.63);
      ping(552,delay+.008,.079,.042,true);
    }
  });
  function showResult(fresh=false){
    stopMotion();releaseFish();clearLayers();selected=null;selectedPoint=null;
    view="slant";[yaw,pitch,magnify]=presets.slant;
    showMode("result");setSight(attentive,true);
    initialized=false;updateSelection();initialized=true;setVictoryGarden();
    const {winner}=score;
    const won=resultView.show(record,score,computer,demoGame,fresh&&allowMotion);
    if(browsing)get(".rematch span").textContent="藏棋閣";
    get(".out-note").textContent=(demoGame?"示範":computer?(winner===computer?"電腦勝":"你贏了"):"終局")+" · "+record.length+" 手";
    canvas.setAttribute("aria-label",won);
    if(fresh&&sound&&audio&&(song!=="rain"||!allowMotion)){
      const key=winner==="B"?196:293.66;
      [1,1.5,2,3].forEach((r,i)=>ping(key*r,.085*i,2.5,.09/(i+1)));
    }
    remember();requestDraw();
  }
  const endCues=[
    [0,()=>{ping(98,0,1.29,.21,false,.56);ping(587.33,.03,1,.084,true);}],
    [.66,()=>{fizz(390,3360,0,1.09,.28,.29);ping(220,0,.84,.074,false,2);}],
    [launchAt+.1,()=>{fizz(1880,431,.04,.83,.42,.023);ping(73,0,1.4,.21,false,.74);}],
    [launchAt+.86,()=>{[196,293.66,440,587.33,880].forEach((n,j)=>ping(n,.116*j,1.28,.064,false,1.061,Math.sin(j)*.66));}],
    [launchAt+1.86,()=>{ping(1174.66,0,1.45,.085);fizz(1500,350,0,.97,.19,.38);}],
    [launchAt+2.73,()=>{fizz(6700,425,0,1.41,.52,.072);ping(123,.08,1.4,.31,false,.34);fizz(780,2100,.19,.77,.47,.05);}],
    [launchAt+3.63,()=>{[146.83,220,293.66,440].forEach((n,j)=>ping(n,.071*j,2.18,.11));}],
    [launchAt+4.5,()=>{fizz(1000,4970,0,1.03,.095,.3);ping(659.26,.13,1.42,.073);}]
  ];
  function pulseGates(t){
    const c=pen,h=boardHeight;
    c.save();c.globalCompositeOperation="lighter";
    for(const gate of finale.gates){
      const [x,y]=project(gate.x,.09,gate.z);
      const tone=gate.side==="W"?"#7bfff9":"#ffc356";
      const u=clamp(t);
      c.globalAlpha=Math.sin(u*pi)*.93;
      // Trace each live string at its actual intersections as the water returns.
      for(const p of gate.chain.stones){
        const [sx,sy]=project(xOf(p),.38,zOf(p));
        const distance=Math.hypot(xOf(p)-gate.x,zOf(p)-gate.z);
        const wave=Math.sin(pi*clamp((u-distance*.057)*1.75));
        if(wave<.01)continue;
        c.save();c.globalAlpha*=wave;
        if(distance===1)stroke(c,sx,sy,x,y,tone,h*.004);
        haze(c,sx,sy,h*.038,h*.038,tone+"98");
        circle(c,sx,sy,h*.005,tone);c.restore();
      }
      haze(c,x,y,h*.105,h*.105,tone+"89");
      for(let j=0;j<3;j++){
        c.strokeStyle=tone;c.lineWidth=h*.003;
        c.beginPath();c.arc(x,y,h*(.023+.15*fraction(u+.33*j)),0,tau);c.stroke();
      }
    }
    c.restore();
  }
  function showEnding(now){
    const s=finale;
    if(!allowMotion){showResult(true);return;}
    if(s.waiting){
      if(!programs.ready.board||!programs.ready.ending||s.pending)return;
      s.waiting=false;endingLabel();syncTrack();
    }
    if(!s.paused&&s.clock!==null)
      s.elapsed=s.advance(s.elapsed,(now-s.clock)*.001,scorePosition());
    s.clock=now;
    const t=s.elapsed,white=score.winner==="W";
    if(t>=s.run){showResult(true);return;}
    while(s.cue<endCues.length&&t>=endCues[s.cue][0]){
      const cue=endCues[s.cue++];
      if(song!=="rain")cue[1]();
    }
    clearLayers();progress(t/s.run);
    const locations="黑 "+s.gates[0].p+"　白 "+s.gates[1].p;
    if(t>=launchAt&&t<s.end){
      if(!s.mounted){flight.mount(true);s.mounted=true;}
      const u=t-launchAt;
      if(u<2.44)nextScene("雙鯉凌霄","旋升");
      else nextScene("雙鯉歸局",locations);
      flight.draw(pen,u,boardWidth,boardHeight);
      if(u>2.83)pulseGates((u-2.83)/1.04);
    }else{
      const returning=t>=s.end,q=returning?t-s.end:t;
      if(s.mounted){releaseFish();setVictoryGarden();}
      const k=curves(0,1.08,q);
      const top=[0,1.569,boardWidth<=580?1.228:1.205];
      const paper=returning?resultView.stage(record,score,computer,demoGame):null;
      const {fit,ink,lift}=Cinema.settle(q);
      if(returning){
        yaw=.118*lift;pitch=mix(top[1],pi/2-.000001,fit)-.385*lift;
        magnify=top[2]-.134*lift;
      }else [yaw,pitch,magnify]=s.start.map((v,i)=>mix(v,top[i],k));
      insight.value=returning?0:s.lift*(1-k);
      waterTime.value=time.value=now*.001;waterLast=null;progressWeather(now);evolveCurrents(now);
      prepareSchool(now,null);placeCamera(0,paper,fit);
      flow(time.value,returning?ease((q-.073)/.62)*(1-curves(.74,1.23,q)):0);
      bendScales(null);
      if(gl)gl.render(room,cam);else renderFallback(time.value,0);
      if(returning){
        if(!ink)nextScene(s.beds.length?(white?"千蓮盛放":"萬松齊鳴"):"一局落定",sideName(score.winner)+"棋 · "+ecology(score.winner));
        drawAreas(pen,1-curves(0,.55,q));pulseGates(.49+.51*clamp(q/.74));
        const c=pen,h=boardHeight;
        c.save();c.globalCompositeOperation="lighter";
        for(const [a,b,d,e]of dust.slice(0,162)){
          const x=(a+.08*Math.sin(3*q+d*7))*boardWidth,y=(b-q*(.14+.28*e))*h;
          c.globalAlpha=(1-k)*curves(0,.3,q)*.92;
          circle(c,x,y,h*(.0012+.004*d),white?"#ffdbea":"#ffe89b");
        }
        c.restore();
        if(q>.84)root.classList.add("ink-arrival");
        if(ink>0){
          nextScene("落墨成卷",s.last?"末手 "+s.last:"一局落定");
          const p=s.last||"E5",g=paper.grid;
          Cinema.wash(pen,paper,g.x+(xOf(p)+4)*g.space,g.y+(zOf(p)+4)*g.space,ink);
        }
      }else{
        drawAreas(pen,curves(.07,.62,t));
        if(t>.33){nextScene("兩地相應",locations);pulseGates((t-.33)/.95);}
        if(s.last&&t<.8){
          const [x,y]=project(xOf(s.last),.39,zOf(s.last));
          const r=boardHeight*(.036+.15*t);
          haze(pen,x,y,r,r,"#ffd98488");
        }
      }
    }
    // Build the seeded ink sheet in small batches before the fish return.
    if(!s.paused&&t>.16&&t<s.end)resultView.prepare(record,score,computer,demoGame);
    if(!s.paused)requestDraw();
  }
  // A resize or return from replay invalidates the title (tick = -1).
  // Otherwise the modal can reuse the last composited frame indefinitely.
  function covered(){return mode==="home"&&archiveBox.open&&film.tick>=0;}
  function requestDraw() {
    if(!raf&&!calibrating&&!recovering&&onscreen&&!document.hidden&&root.isConnected&&!covered())raf=requestAnimationFrame(render);
  }
  function waitForFrame(now,rate){
    if(!allowMotion||cadence.due(now,rate))return false;
    requestDraw();return true;
  }
  function render(now){
    raf=0;
    if(recovering||calibrating)return;
    try{paintFrame(now);}
    catch(error){
      if(gl)retryGraphics();
      else basicRecovery(error);
    }
  }
  function startFrame(){
    // A buffer resize clears the canvas. Only apply changes immediately before
    // a real draw, never on a skipped frame, while paused or over a dialog.
    if(tunedTier!==detail()){
      tuneEffects();
      if(gl)programs.resize(boardWidth,boardHeight,sceneRatio());
    }
    return performance.now();
  }
  function recordFrame(now,started,rate){
    if(prefs.quality==="auto"&&allowMotion&&lastFrame>=0&&lastRate===rate)
      quality.sample(now-lastFrame,performance.now()-started,rate);
    lastFrame=now;lastRate=rate;
  }
  function paintFrame(now){
    if(!onscreen||document.hidden||!root.isConnected||covered())return;
    if(pausedAt!==null){
      if(!programs.ready.board)return;
      // Freeze the match immediately. Only the shader and waterfall clocks coast to a stop.
      if(allowMotion){
        const u=clamp((now-pausedAt)/510);
        waterTime.value=waterStart+.17*(1-(1-u)**3);
        if(gl)gl.render(room,cam);else renderFallback(time.value,0);
        if(u<1)requestDraw();
      }
      return;
    }
    if(!programs.ready.menu&&mode!=="result")return;
    if(!film.done){
      if(!film.running||!openingReady())showFilm(now);
      else if(!waitForFrame(now,60)){
        const start=startFrame();
        showFilm(now);
        if(film.running)recordFrame(now,start,60);
      }
      return;
    }
    if(!programs.ready.board&&!["ending","result"].includes(mode))return;
    if(mode==="ending"){
      if(finale.paused||finale.waiting)showEnding(now);
      else if(!waitForFrame(now,60)){
        const start=startFrame();
        showEnding(now);
        if(mode==="ending")recordFrame(now,start,60);
      }
      return;
    }
    if(mode==="result"){
      if(resultView.draw(now,allowMotion))requestDraw();
      return;
    }
    if(mode==="demo"){tickDemo(now);if(mode!=="demo")return;}
    if(computerTurn())tickComputer(now);
    const animated=shot||manual||contact||focusTween||rejected||gestures.active||gestures.moving||
      (mode==="demo"&&!demoPaused);
    const rate=animated?60:30;
    if(waitForFrame(now,rate))return;
    const started=startFrame();
    gestures.glide(now);
    if(shot) {
      const k=allowMotion?window.QiInteraction.ease(clamp((now-shot.start)/shot.duration)):1;
      shot.progress=k;
      [yaw,pitch,magnify]=shot.from.map((n,i)=>n+(shot.to[i]-n)*k);
      if(k===1) {shot=null;remember();}
    }
    const dynamics=manual?trialFrame(now):{birth:1,impulse:0};
    updateContact(now);
    if(rejected&&(!allowMotion||now-rejected.start>=310))rejected=null;
    const clock=allowMotion?now*.001:3.8;
    time.value=clock;
    if(waterLast===null||!allowMotion)waterTime.value=clock;
    else waterTime.value+=clamp(now-waterLast,0,105)*.001*(wakingAt===null?1:squash(clamp((now-wakingAt)/360)));
    waterLast=now;
    progressWeather(now);
    evolveCurrents(now);
    const meal=manual?.meal;
    prepareSchool(now,meal,!animated&&magnify<=1.24&&allowMotion);
    placeCamera(dynamics.impulse);
    flow(clock,dynamics.birth);
    bendScales(meal);
    const changed=boardCache.update();
    if(gl){
      renderBoard(changed,allowMotion&&!animated&&!changing&&!changed&&!attentive&&!computerTurn());
    }else renderFallback(clock,0);
    const moving=!!animated||attentive||(mode!=="play"&&mode!=="review");
    const blocked=forbidden.has(hoverPlace)?hoverPlace:null;
    if(boardCache.needsMarks(moving,blocked,profileHeight.value)){
      paintedSpray(meal);drawMarks();
    }
    gestures.paint(shimmer,drawing?.canvas||gl?.domElement);
    if(mode==="play"||(mode==="demo"&&!demoPaused)||mode==="review")scorePulse();
    recordFrame(now,started,rate);
    if(manual||shot||changing||focusTween||allowMotion||(mode==="demo"&&!demoPaused)||(computerTurn()&&settings.hidden))requestDraw();
  }
  function resize() {
    // A resize clears both canvases. Keep the frozen frame until drawing resumes.
    if(recovering||pausedAt!==null){resizePending=true;return;}
    resizePending=false;resetTiming();
    const rect=canvas.getBoundingClientRect();
    if(!root.isConnected||rect.width<1||rect.height<1)return;
    if(mode==="result"||mode==="ending")resultView.invalidate();
    root.classList.toggle("portrait",matchMedia("(max-aspect-ratio: 1/1)").matches);
    const last=boardWidth;
    if(last!==rect.width||boardHeight!==rect.height)depthProbe?.reset();
    boardWidth=Math.max(1,rect.width);boardHeight=Math.max(1,rect.height);
    pen=context(shimmer,boardWidth,boardHeight,dpr());
    boardCache.invalidate();
    sizeFilm();
    if(gl){
      try{programs.resize(boardWidth,boardHeight,sceneRatio());}
      catch{retryGraphics();return;}
    }else drawing=context(drawing.canvas,boardWidth,boardHeight,dpr());
    if(programs.ready.board&&(last===0 || (last<=580)!==(boardWidth<=580)))paintLandscape();
    placeCamera();requestDraw();
  }
  function identify(e){
    const box=canvas.getBoundingClientRect();
    const pointer=new T.Vector2((e.clientX-box.left)/box.width*2-1,1-2*(e.clientY-box.top)/box.height);
    const ray=new T.Raycaster();ray.setFromCamera(pointer,cam);
    const spot=v3(0,0,0);
    for(const height of [.19,0]){
      if(!ray.ray.intersectPlane(new T.Plane(v3(0,1,0),-height),spot))continue;
      const x=Math.round(spot.x),z=Math.round(spot.z);
      if(Math.abs(x)>4||Math.abs(z)>4||Math.hypot(spot.x-x,spot.z-z)>(height?.43:.56))continue;
      const p=point(x+4,z+4);
      if(!height || activeBoard[p])return p;
    }
    return null;
  }
  function pick(e){
    if(manual||!playable()||computerTurn())return;
    const p=identify(e);if(!p)return;
    if(counting()){
      Go.toggleGroup(activeBoard,dead,p);updateSelection();remember();return;
    }
    if(mode==="study"&&studyName==="danger"&&p==="C5"&&!activeBoard[p]){
      playMove(p);return;
    }
    if(!activeBoard[p]){if(mode==="play")playMove(p);return;}
    if(!attentive){hint(p+" 已有棋子 · 開啟「觀氣」查看棋串");return;}
    selected=selected===p?null:p;updateSelection();
  }
  function noHover(){
    if(forbidden.has(hoverPlace)&&!warningTimer)get(".detail").textContent=turnDetail;
    hoverPlace=null;preview.visible=previewShadow.visible=false;canvas.classList.remove("onspot","forbidden");requestDraw();
  }
  canvas.addEventListener("pointermove",e=>{
    if(mode!=="play"||computerTurn()||!playable()||e.pointerType==="touch"||gestures.active||gestures.moving||manual||shot)return;
    const p=identify(e);
    if(!p||activeBoard[p]){if(hoverPlace)noHover();return;}
    if(p===hoverPlace)return;
    if(hoverPlace)noHover();
    hoverPlace=p;
    if(forbidden.has(p)){
      clearTimeout(warningTimer);warningTimer=0;
      canvas.classList.add("forbidden");
      get(".detail").textContent=blockedDetail(p);requestDraw();return;
    }
    canvas.classList.add("onspot");preview.visible=previewShadow.visible=true;
    previewShadow.position.set(xOf(p)+.042,.006,zOf(p)+.072);
    preview.material=ghostMat[toPlay()];preview.position.set(xOf(p),.238,zOf(p));requestDraw();
  });
  canvas.addEventListener("pointerleave",noHover);
  canvas.addEventListener("pointerdown",noHover);
  const gestures=window.QiInteraction.mount(canvas,{
    enabled:playable,motion:()=>allowMotion,draw:requestDraw,save:remember,pick,
    canPick:()=>playable()&&!manual&&!computerTurn()&&!shot,
    target(e){
      const p=identify(e);
      if(!p)return null;
      const blocked=forbidden.has(p),occupied=activeBoard[p];
      const kind=blocked?"blocked":occupied||mode!=="play"?"point":toPlay();
      const label=p+(blocked?" · 禁著":occupied?" · "+sideName(occupied)+"棋":"");
      return {p,kind,label};
    },
    stone:side=>stones(finish)[side].icon,
    project:p=>project(xOf(p),activeBoard[p] ? .19 : 0,zOf(p)),
    get:()=>[yaw,pitch,magnify],
    set(a,b,size){yaw=a;pitch=b;magnify=size;},
    begin(){
      shot=null;noHover();
      if(manual?.meal)manual.meal.follow=false;
      if(view!=="custom"){view="custom";syncControls();}
    }
  });
  for(const b of all("[data-view]")) b.addEventListener("click",()=>goToView(b.dataset.view));
  let SoundContext;
  try{SoundContext=window.AudioContext||window.webkitAudioContext;}catch{}
  if(!SoundContext){
    audioBtn.hidden=true;
    for(const el of all(".master-sound,[data-volume]"))el.disabled=true;
    get(".audio-status").hidden=false;
  }
  function updateSoundButton(){
    if(!SoundContext)sound=false;
    audioBtn.setAttribute("aria-pressed",String(sound));
    audioBtn.setAttribute("aria-label",sound?"關閉配樂與音效":"開啟配樂與音效");
    audioBtn.querySelector("span").textContent=sound?"有聲":"靜音";
    shell?.audio(sound);
    if(!sound)unlockHint.hidden=true;
    if(!sound)setMaster(.00001,.008);
    syncTrack();
  }
  function updateVisibility(){
    if(!root.isConnected)return;
    resetTiming();
    const active=!document.hidden&&onscreen;
    if(!active){gestures.stop();tour?.clock.hold();opponent.stop();}
    if(!active&&film.running)holdFilm();
    if(finale)finale.clock=null;
    previousSwim=-1;
    setMaster(active&&sound?.65:.00001,.016);
    syncTrack();
    if(active)requestDraw();
  }
  function handleGesture(e){
    // Some embedded browsers report a zero-size frame before the host measures it.
    if(!onscreen){onscreen=true;updateVisibility();}
    if(!audioBtn.contains(e.target))armAudio();
  }
  root.addEventListener("pointerdown",handleGesture,true);
  root.addEventListener("click",handleGesture,true);
  audioBtn.addEventListener("click",()=>{
    interrupted=false;sound=!sound;
    if(sound){
      armAudio();if(audio&&film.done&&song!=="rain"){ping(392,0,1.36,.067);ping(587.33,.1,1.46,.053);}
      if(film.running&&film.ref)beginScore(film.at);
    }
    if(!sound)muteReel();
    updateSoundButton();remember();
  });
  // Store coordinates, never meshes or derived scores. The record must replay legally when restored.
  function savePreferences(){
    saves.preferences({skin:finishes[finish],sound:!SoundContext||interrupted?prefs.sound:sound,respond:!!byQi.value,track:song,human:browsing?.human??human});
  }
  let storageWarned=false;
  function remember(){
    savePreferences();
    if(browsing||mode==="opening"||mode==="demo"||mode==="study"&&!window.openai)return;
    const done=["ending","review","result"].includes(mode);
    const moves=done?record:steps;
    const snapshot={
      modelContent:{...(done?completed:null),qi:"qi-journey",rules:"tw-9-43",resigned:done?resigned:null,mode:done?"result":mode,study:mode==="study"?studyName:null,turn:moves.length,skin:finishes[finish],sound,attentive,demo:demoGame,computer,difficulty,winner:done?score.winner:null},
      privateContent:{moves:moves.map(m=>m.p),restarts:Go.resumptions(moves),dead:[...dead],respond:!!byQi.value,view,human,track:song,trackVersion:2}
    };
    const packed=JSON.stringify(snapshot);
    if(packed===lastSnapshot||packed.length>14500)return;
    lastSnapshot=packed;
    try{window.openai?.setWidgetState?.(snapshot)?.catch?.(()=>{});}catch{}
    if(!demoGame&&!["study","home","setup"].includes(mode)){
      const stored=saves.keep(snapshot);
      if(!stored&&!storageWarned)shell?.notice("此局暫存於分頁中，關閉後可能無法續局");
      storageWarned=!stored;
    }
  }
  function restore(snapshot,fromMenu=false){
    const saved=snapshot?.modelContent,data=snapshot?.privateContent;
    if(saved?.qi!=="qi-journey"||!Array.isArray(data?.moves))return false;
    const packed=JSON.stringify(snapshot);
    if(!fromMenu&&packed===lastSnapshot)return true;
    let replay;
    try{replay=Go.replay(data.moves,data.restarts);}catch{return false;}
    if(saved.resigned!=null&&(saved.mode!=="result"||!["B","W"].includes(saved.resigned)||Go.passed(replay)))return false;
    resigned=saved.resigned||null;
    completed=saved.mode==="result"&&saved.id?{id:saved.id,endedAt:saved.endedAt}:null;
    lastSnapshot=packed;stopMotion();releaseFish();muteReel();finale=null;
    steps.splice(0,steps.length,...replay);selected=null;
    computer=!saved.demo&&["B","W"].includes(saved.computer)?saved.computer:null;
    difficulty=Object.hasOwn(levels,saved.difficulty)?saved.difficulty:window.GoOpponent.defaultLevel;
    human=computer?other(computer):data.human==="W"?"W":"B";
    demoGame=!!saved.demo&&saved.mode==="result";dead=new Set((Array.isArray(data.dead)?data.dead:[]).filter(s=>Go.position(steps)[s]));
    if(!fromMenu){
      byQi.value=data.respond===false?0:1;
      setTrack(data.trackVersion===2||data.track==="original"?data.track:"rain");
      motifButton.setAttribute("aria-pressed",String(!!byQi.value));
      chooseFinish(saved.skin);sound=saved.sound!==false;updateSoundButton();
    }
    setSight(!!saved.attentive,true);
    if(saved.mode==="home"||saved.mode==="setup"){
      home(false);if(saved.mode==="setup")openMatch();return true;
    }
    if(saved.mode==="study"&&Object.hasOwn(Life.examples,saved.study)){
      study(saved.study,true);return true;
    }
    view=views.includes(data.view)?data.view:"slant";[yaw,pitch,magnify]=presets[view];
    film.done=true;film.running=false;film.staged=false;clearLayers();drawGrid.value=1;awakenField.value=0;
    if(saved.mode==="result"&&(Go.passed(steps)||resigned)){
      record=steps.slice();score=evaluateRecord();showResult();
      if(fromMenu&&!saved.rules)shell.notice("舊棋譜已按臺灣九路規則重新數子");
    }else{
      if(Go.passed(steps))assess(!Array.isArray(data.dead));
      showMode(Go.passed(steps)?"count":"play");
      initialized=false;updateSelection();initialized=true;placeCamera();
    }
    return true;
  }
  window.addEventListener("openai:set_globals",e=>{
    const value=e.detail?.globals?.widgetState;
    if(value&&JSON.stringify(value)!==lastSnapshot)restore(value);
  });
  function tuneEffects(){
    const tier=detail(),pool=[512,768,1024][tier],size=[384,512,768][tier];
    tunedTier=tier;
    if(gl)get(".webgl-note").textContent=prefs.quality==="auto"?
      "3D · 自動（"+["流暢","均衡","精緻"][tier]+"）":lean3D?"目前使用 3D 畫面（降低特效負載）":"目前使用 3D 畫面";
    schoolLayer?.setSize(pool,pool);
    flight?.setReflectionScale(.5+.25*tier);
    if(ripplePaper.width!==size){
      goldLines.dispose();
      ripplePaper.width=ripplePaper.height=size;
      goldLines.needsUpdate=true;
    }
    art.petals=tier>0;
    drifting.setDrawRange(0,tier===2?cloudGrains.length:Math.floor(cloudGrains.length*.55));
    wakeCadence.reset();
  }
  function applyGraphics(){
    depthProbe?.reset();
    allowMotion=prefs.motion&&!reduce.matches;
    quality.restart();tuneEffects();
    resize();savePreferences();prepareEnding();
  }
  get(".use-canvas").onclick=()=>switchToCanvas(true);
  const changeMotion=()=>{applyGraphics();shell.sync();};
  if(reduce.addEventListener)reduce.addEventListener("change",changeMotion);
  else reduce.addListener?.(changeMotion);
  document.addEventListener("visibilitychange",updateVisibility);
  if(window.IntersectionObserver)new IntersectionObserver(entries=>{
    const entry=entries.at(-1);
    if(!entry.isIntersecting && (!entry.boundingClientRect.height||!entry.boundingClientRect.width))return;
    onscreen=entry.isIntersecting;updateVisibility();
  }).observe(root);
  if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
  else{
    window.addEventListener("resize",resize);
    window.addEventListener("orientationchange",resize);
    new MutationObserver(resize).observe(root,{attributes:true,attributeFilter:["data-mode"]});
  }
  window.addEventListener("pageshow",e=>{if(e.persisted){resize();updateVisibility();}});
  shell=window.QiShell.mount(root,{
    prefs,hold:holdGame,graphics:applyGraphics,motion:()=>allowMotion,paintPairs,
    reset:()=>goToView("slant"),
    summary:()=> (computer?"人機 · "+levels[difficulty]:"雙人對弈")+"　"+steps.length+" 手　"+
      (mode==="count"?"數子中":sideName(toPlay())+"棋行棋"),
    continueGame(){
      if(saves.game&&restore(saves.game.snapshot,true))return;
      shell.notice("無法讀取上局棋譜");
    },
    restart:restartMatch,
    retire(){
      remember();home();
      if(!saves.persisted)shell.notice("瀏覽器無法寫入存檔，本次可從主選單續局");
    },
    volume(){setVolumes();savePreferences();},
    sample(key){
      if(!sound||!audio)return;
      if(key==="ambient")sampleAir();
      else ping(key==="music"?392:587,0,.53,.087,key==="effects",1,0,key==="music");
    },
    hover:menuHover
  });
  const archive=window.QiArchive.mount(root,{
    saves,levels,bindHover:shell.bindHover,exportRecord:resultView.exportRecord,
    openGame(item,film){
      browsing={human,difficulty,lastSnapshot};
      if(!restore(item.snapshot,true)){
        browsing=null;archive.open(true);shell.notice("棋譜無法讀取");return;
      }
      if(film)startEnding(true);
      else enterReview(record.length);
    }
  });
  root.addEventListener("click",e=>{
    const b=e.target.closest("button");
    if(!b||b.disabled||b.matches(".voice,.master-sound,[data-finish],.focus-qi,.pass,[data-level],[data-human]"))return;
    if(b.matches(".open-archive,.archive-review,.review,.open-rules")){
      ping(293.66,0,.43,.042);ping(587.33,.062,.61,.028);
    }else if(b.matches(".scroll-entry,.prev,.next")){
      ping(246.94,0,.1,.049,true,.78);fizz(1750,580,0,.105,.02,.028);
    }else if(b.closest(".export-row")||b.matches(".archive-png,.archive-sgf")){
      ping(659.25,0,.36,.032);ping(880,.067,.48,.022);
    }else if(b.matches(".replay,.archive-film,.demo,.start,.ai-start")){
      ping(146.83,0,.44,.061,true);ping(220,.051,.48,.036);
    }else if(b.matches(".archive-close,.archive-back,.archive-leave,.sheet-back,.close,.back,.again,.pause-open")){
      ping(392,0,.32,.038,false,.75);
    }else if(b.closest(".views")){
      ping(523.25,0,.22,.028,false,1.12);
    }else if(b.closest(".main-menu,.tools,.settings,.outro,.match-panel")){
      ping(440,0,.26,.033,true);
    }
  },true);
  function updatePrelude(){
    if(calibrating)return;
    const menu=["home","setup","opening"].includes(mode);
    prelude.hidden=mode==="result"||(menu?programs.ready.menu:programs.ready.board);
    root.classList.toggle("initializing",!programs.ready.menu);
    if(!prelude.hidden)get(".prelude small").textContent=menu?"準備棋具":"準備棋盤";
  }
  // The soft edges of these three HUD gradients only need one rasterisation.
  // Match the original CSS farthest-corner ellipse, including the offset highlight.
  function prepareHud(){
    function shade(sheet,x,y,stops){
      const c=sheet.getContext("2d",{willReadFrequently:true});
      c.setTransform(sheet.width,0,0,sheet.height,0,0);
      c.translate(x,y);
      const rx=Math.SQRT2*Math.max(x,1-x),ry=Math.SQRT2*Math.max(y,1-y);
      c.scale(rx,ry);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      for(const [s,color] of stops)g.addColorStop(s,color);
      c.fillStyle=g;c.fillRect(-1,-1,2,2);
    }
    shade(get(".sight-veil"),.5,.53,[[.3,"#02132600"],[.53,"#02132630"],[.79,"#010e1c88"],[1,"#010916be"]]);
    // Complex SVG strokes can otherwise be rasterised on the very first move.
    // Keep the original vector as a fallback if local image decoding is blocked.
    for(const svg of all(".catch svg.inlay")){
      const source=svg.cloneNode(true),image=new Image();
      source.setAttribute("color",getComputedStyle(svg).color);
      source.setAttribute("width","276");source.setAttribute("height","168");
      image.onload=()=>{
        const decal=bitmap(276,168);
        decal.getContext("2d",{willReadFrequently:true}).drawImage(image,0,0);
        decal.className="inlay";decal.setAttribute("aria-hidden","true");
        svg.replaceWith(decal);
      };
      image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(source));
    }
    for(const [side,stops] of [
      ["black",[[0,"#86857a"],[.24,"#29363e"],[.63,"#050c0d"],[1,"#493723"]]],
      ["white",[[.05,"#fffffe"],[.33,"#f9f2e9"],[.81,"#ccbd9d"],[1,"#ae8f60"]]]
    ]){
      const sheet=bitmap(80,80);
      shade(sheet,.33,.22,stops);
      root.style.setProperty("--"+side+"-pearl","url("+sheet.toDataURL()+")");
    }
  }
  let flightRequested=false;
  // Starting the film is user-driven. While the camera is still underwater,
  // finish any outstanding preparation before scheduling the first note.
  function openingReady(){
    return programs.ready.board&&!film.preparing;
  }
  function prepareEnding(){
    if(!gl||!allowMotion||flightRequested||(!programs.ready.board&&!programs.parallel))return;
    flightRequested=true;
    warmScene("ending",()=>ensureFlight().passes());
  }
  async function prepareBoardArt(){
    const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0));
    for(let i=0;i<3;i++){
      await yieldTask();
      prepareMountain(i);
    }
    await yieldTask();
    paintLandscape();
    if(!allowMotion||!gl||recovering)return;
    await yieldTask();
    if(!gl||recovering)return;
    resultView.warmLayout();
    await yieldTask();
    if(!gl||recovering)return;
    try{
      Landing.draw(imprintPen,.19,0,0,false,false);
      gl.initTexture(imprintTexture);
      for(const f of swimmers)moveSpine(f);
      drawWakes();gl.initTexture(goldLines);
    }catch(error){
      console.warn("水紋將在首次使用時繪製",error);
    }
  }
  async function prepareScenes(){
    if(!gl){
      for(let i=0;i<3;i++)prepareMountain(i);
      return;
    }
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
    const board=warmScene("board",[[room],[pond,schoolLayer],[relics],[dusk]],prepareBoardArt());
    // Submit the opening and board first. Yield to input before constructing
    // the night scene, while its shaders can still overlap the board batch.
    if(programs.parallel){
      await new Promise(resolve=>setTimeout(resolve,0));
      prepareEnding();
    }
    await board;
    prepareEnding();
  }
  // The menu accepts the last early selection through welcome(). Do not let
  // its first move, soundtrack or opening clock start during measurement.
  async function assessDisplay(){
    const renderer=gl,batch=programs;
    const width=boardWidth,height=boardHeight;
    const valid=()=>root.isConnected&&!document.hidden&&onscreen&&!recovering&&gl===renderer&&
      programs===batch&&boardWidth===width&&boardHeight===height&&mode==="home"&&prefs.quality==="auto";
    if(!renderer||!width||!height||!valid()||!batch.ready.board)return;
    warming("調整畫質",.72);
    stageOpening();
    const tier=await Rendering.calibrate(renderer.getContext(),now=>{
      time.value=waterTime.value=now*.001;
      prepareSchool(now,null);placeCamera();
      flow(time.value,1);bendScales(null);
      return renderBoard(false,true,true);
    },valid,part=>prelude.style.setProperty("--warm",.72+part*.28));
    previousTick=previousSwim=-1;waterLast=null;
    if(!valid())return;
    quality.restart(tier);tuneEffects();resize();
  }
  tuneEffects();prepareHud();graphicsReady=true;resize();
  human=prefs.human==="W"?"W":"B";
  sound=prefs.sound!==false;chooseFinish(prefs.skin);
  byQi.value=prefs.respond===false?0:1;
  motifButton.setAttribute("aria-pressed",String(!!byQi.value));
  setTrack(prefs.track);updateSoundButton();
  [yaw,pitch,magnify]=presets.slant;
  if(calibrating){
    warming("準備棋盤",.45);
    // The board already owns a foreground-only preflight deadline. Measure
    // only after that batch so shader compilation is outside the samples.
    await prepareScenes().catch(basicRecovery);
    if(root.isConnected){
      try{await assessDisplay();}catch(error){console.warn("略過畫質測試",error);}
    }
    calibrating=false;
    if(!root.isConnected)return;
  }else prepareScenes().catch(basicRecovery);
  if(!restore(window.openai?.widgetState)){showMode("home");requestDraw();}
  acceptChoice();
})().catch(error=>{
  console.warn("遊戲初始化失敗，改用簡易棋盤",error);
  window.QiBasic.open();
});
