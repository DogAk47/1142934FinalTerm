// Browser-local game slot and presentation controls for 一氣之間.
(function(root){
  "use strict";
  const saveKey="go.1142934.journey.v1",prefKey=saveKey+".options",archiveKey=saveKey+".archive";
  const capacity=20;
  const defaults={music:80,effects:80,ambient:70,quality:"auto",motion:true};
  function read(storage,key){
    try{return JSON.parse(storage?.getItem(key)||"null");}catch{return null;}
  }
  function write(storage,key,value){
    try{
      if(!storage)return false;
      storage.setItem(key,JSON.stringify(value));return true;
    }catch{return false;}
  }
  // Validate by replay. Never let a demonstration or an exercise occupy the game slot.
  function inspect(go,snapshot){
    const saved=snapshot?.modelContent,coords=snapshot?.privateContent?.moves;
    if(saved?.qi!=="qi-journey"||saved.demo||!Array.isArray(coords)||
      !["play","count","result"].includes(saved.mode))return null;
    if(!coords.every(p=>p===null||typeof p==="string"))return null;
    try{
      const steps=go.replay(coords,snapshot.privateContent.restarts);
      const resigned=saved.resigned;
      if(resigned!=null&&(!["B","W"].includes(resigned)||saved.mode!=="result"||go.passed(steps)))return null;
      if(saved.mode!=="play"&&!go.passed(steps)&&!resigned)return null;
      return {snapshot,board:go.position(steps),turn:go.turn(steps),length:steps.length,
        result:saved.mode==="result",count:go.passed(steps),ai:["B","W"].includes(saved.computer)};
    }catch{return null;}
  }
  // The shelf only stores moves. Rebuild the result under the same rules as a live game.
  function entry(go,item){
    if(!item?.result)return null;
    const {modelContent:m,privateContent:d}=item.snapshot;
    const dead=d.dead??[];
    if(!Array.isArray(dead)||dead.some(p=>typeof p!=="string"||!Object.hasOwn(item.board,p)))return null;
    const score=m.resigned?go.resignation(item.board,m.resigned):go.score(item.board,new Set(dead));
    const dated=Number.isSafeInteger(m.endedAt)&&m.endedAt>0&&m.endedAt<8.64e15;
    // Legacy snapshots have neither a match ID nor a date. Ignore differences in saved views.
    const level=item.ai&&["easy","normal"].includes(m.difficulty)?m.difficulty:"hard";
    const id=typeof m.id==="string"&&m.id?m.id:JSON.stringify([d.moves,d.restarts||{},dead,m.computer,m.resigned,level]);
    return {...item,id,score,endedAt:dated?m.endedAt:null};
  }
  function library(go,storage){
    const legacy=read(storage,saveKey);
    let game=inspect(go,legacy);
    const model=legacy?.modelContent,details=legacy?.privateContent;
    const initial=read(storage,prefKey)||{skin:model?.skin,sound:model?.sound,respond:details?.respond,
      track:details?.trackVersion===2||details?.track==="original"?details.track:"rain",
      human:details?.human};
    const prefs={...defaults,...(initial&&typeof initial==="object"&&!Array.isArray(initial)?initial:{})};
    for(const key of ["motion","sound","respond","sight"])if(typeof prefs[key]!=="boolean")prefs[key]=true;
    for(const k of ["music","effects","ambient"])
      if(!Number.isFinite(prefs[k])||prefs[k]<0||prefs[k]>100)prefs[k]=defaults[k];
    if(!["low","medium","high","auto"].includes(prefs.quality))prefs.quality=defaults.quality;
    let persisted=!!game,previous="",archivePersisted=!!storage;
    const shelf=[],stored=read(storage,archiveKey);
    if(Array.isArray(stored)){
      for(const row of stored){
        const item=entry(go,inspect(go,row));
        if(item&&!shelf.some(x=>x.id===item.id))shelf.push(item);
        if(shelf.length===capacity)break;
      }
    }
    function collect(current){
      const item=entry(go,current);
      if(!item||shelf.some(x=>x.id===item.id))return;
      shelf.unshift(item);shelf.length=Math.min(shelf.length,capacity);
      archivePersisted=write(storage,archiveKey,shelf.map(x=>x.snapshot));
    }
    collect(game);
    return {prefs,capacity,get game(){return game;},get persisted(){return persisted;},
      get archive(){return shelf.slice();},get archivePersisted(){return archivePersisted;},
      preferences(values){
        Object.assign(prefs,values);
        const packed=JSON.stringify(prefs);
        if(packed!==previous&&write(storage,prefKey,prefs))previous=packed;
      },
      keep(snapshot){
        const current=inspect(go,snapshot);
        if(!current)return false;
        game=current;persisted=write(storage,saveKey,snapshot);
        collect(game);
        return persisted;
      }
    };
  }

  // Draw the actual position, including captures, in the title menu.
  function thumbnail(button,game){
    button.hidden=!game;
    if(!game)return;
    const side=game.turn==="B"?"黑":"白";
    const state=game.result?"已終局":game.count?"待數子":side+"棋行棋";
    button.querySelector("b").textContent=game.result?"上局棋譜":"繼續對局";
    button.querySelector("small").textContent=(game.ai?"人機":"雙人")+" · "+game.length+" 手 · "+state;
    const ctx=button.querySelector("canvas").getContext("2d");
    ctx.clearRect(0,0,144,144);
    ctx.fillStyle="#d9b477";ctx.fillRect(0,0,144,144);
    ctx.lineWidth=1.4;ctx.strokeStyle="#3b241bcb";
    for(let i=0;i<9;i++){
      const n=12+15*i;
      ctx.beginPath();ctx.moveTo(12,n);ctx.lineTo(132,n);ctx.moveTo(n,12);ctx.lineTo(n,132);ctx.stroke();
    }
    for(const [p,s] of Object.entries(game.board)){
      ctx.fillStyle=s==="B"?"#08171e":"#fff9df";
      ctx.beginPath();ctx.arc(12+"ABCDEFGHJ".indexOf(p[0])*15,12+(9-Number(p[1]))*15,7.3,0,Math.PI*2);ctx.fill();
    }
  }

  const paths={
    crest:"M12 1 23 12 12 23 1 12Z M7 6v12m10-12v12M6 7h12M6 17h12 M9 12l3-3 3 3-3 3Z",
    single:"M11 21H3V3H21V11 M3 9H21 M3 15H10 M9 3V21 M15 3V10 M22 17a5 4.4 0 1 1-10 0 5 4.4 0 1 1 10 0Z M15 16q.5-1 2-1",
    pair:"M14 8a6 5 0 1 1-12 0 6 5 0 0 1 12 0ZM2 8v2c0 3 3 5 6 5m14 0a6 5 0 1 1-12 0 6 5 0 0 1 12 0Zm-12 0v2c0 6 12 6 12 0v-2",
    stones:"M2 8a6 4 0 1 1 12 0 6 4 0 1 1-12 0Zm8 8a6 4 0 1 1 12 0 6 4 0 1 1-12 0Z",
    leaf:"M2 21l14-13M5 18Q.5 8 13 6q6-1 8-4 0 20-16 16Zm6-6v-2m-3 5 6-1",
    book:"M2 4q6 0 10 3 4-3 10-3v14q-6 0-10 3-4-3-10-3ZM12 7v14M5 9l4 1M5 12l4 1M19 9l-4 1",
    film:"M4 6q8-2 16 0v12q-8 2-16 0ZM2 4v16M22 4v16M10 9v6l5-3Z",
    play:"M6 4v16l13-8Z",
    settings:"M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
    expand:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
    shrink:"M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6",
    sound:"M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14",
    quiet:"M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6",
    eye:"M1 12Q12-3 23 12 12 27 1 12Zm8 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
    hide:"M2 10q10 11 20 0M4 13l-2 3m7-1-.8 4m7-4 .8 4m4-6 2 3",
    pause:"M5.5 5.5 8 3l2.5 2.5L10 19l-2 2-2-2ZM13.5 5.5 16 3l2.5 2.5L18 19l-2 2-2-2Z",
    close:"M5 5l14 14M5 19 19 5",
    flag:"M5 21V3m-2 18h5M5 5q4-3 9 0 4 2 7-.5L18 10l2.5 4q-3 2-7-.25Q9 11 5 14M8 6.5V11",
    count:"M3 4h17v7M3 4v16h9M3 9h17M3 15h8M9 4v16M15 4v7M13 17l3 3 6-7",
    record:"M4 3h15a2 2 0 0 1 2 2v11h-4M5 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h13a2 2 0 0 1-1-2v-3H5a2 2 0 0 0-2 2M7 7h4m-4 4h4m4-4h2m-2 4h2",
    picture:"M3 4h18v16H3ZM4 17l6-7 5 6 2-2 4 4M16.5 7a1.6 1.6 0 1 0 .01 3.2A1.6 1.6 0 0 0 16.5 7Z",
    previous:"M6 5v14M18 5l-8 7 8 7",
    next:"M18 5v14M6 5l8 7-8 7",
    reset:"M4 4v6h6M4 10a8.4 8.4 0 1 1 .5 5",
    home:"m2 11 10-8 10 8M5 9v12h14V9M10 21v-7h4v7",
    pass:"M3 13h14l-5-5m5 5-5 5M4 9a9 9 0 1 1 2 10",
    back:"M20 12H4m7-7-7 7 7 7"
  };
  function icon(el,name){
    el.dataset.icon=name;
    el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
  }
  function prime(root,game){
    for(const i of root.querySelectorAll("[data-icon]"))icon(i,i.dataset.icon);
    thumbnail(root.querySelector(".continue-game"),game);
  }
  function mount(root,actions){
    const get=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
    const dialog=get(".settings"),prefs=actions.prefs;
    let task=null,back="",section="",timer=0;
    function notice(text){
      const out=get(".notice");
      out.textContent=text;out.hidden=false;
      clearTimeout(timer);timer=setTimeout(()=>out.hidden=true,2800);
    }
    function toggleFull(){
      try{
        const result=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
        result?.catch(()=>notice("此視窗無法切換全螢幕"));
      }catch{notice("此視窗無法切換全螢幕");}
    }
    function fullButtons(){
      const full=!!document.fullscreenElement;
      for(const b of all(".fullscreen")){
        b.hidden=!document.fullscreenEnabled||(b.dataset.show&&!b.dataset.show.split(" ").includes(root.dataset.mode));
        icon(b.querySelector("i"),full?"shrink":"expand");
        b.title=b.querySelector("span").textContent=full?"退出全螢幕":"全螢幕";
        b.setAttribute("aria-label",b.title);
      }
    }
    document.addEventListener("fullscreenchange",fullButtons);fullButtons();
    for(const b of all(".fullscreen"))b.addEventListener("click",toggleFull);
    function category(key){
      if(key==="stone")actions.paintPairs();
      for(const el of all("[data-tab]"))el.setAttribute("aria-pressed",String(el.dataset.tab===key));
      for(const page of all("[data-page]"))page.hidden=page.dataset.page!==key;
    }
    function show(page,heading,prior=""){
      const initial=dialog.hidden;
      section=page;back=prior;
      get("#sheet-title").textContent=heading;
      get(".sheet-back").hidden=!prior;
      get(".break-panel").hidden=page!=="pause";
      get(".confirm-reset").hidden=page!=="check";
      get(".options").hidden=page!=="options";
      if(initial){
        dialog.hidden=false;window.QiRuntime.openDialog(dialog);actions.hold(true);
      }
      dialog.dataset.sheet=page;dialog.scrollTop=0;
      get(page==="pause"?".continue-play":page==="check"?".keep":"[data-tab][aria-pressed=true]").focus({preventScroll:true});
    }
    function close(){
      if(dialog.hidden)return;
      task=null;back=section="";
      dialog.close();dialog.hidden=true;actions.hold(false);
    }
    function pause(){
      get(".pause-state").textContent=actions.summary();
      show("pause","對局暫停");
    }
    function ask(text,action,title="重新開局",label="確認開局",chooseSide=false){
      task=action;get(".confirm-reset p").textContent=text;
      get(".choose-black").hidden=!chooseSide;
      get(".discard").textContent=label;
      show("check",title,section==="pause"?"pause":"");
    }
    function options(key="stone"){
      category(key);show("options","遊戲設定",section==="pause"?"pause":"");
    }
    function cancel(){if(back==="pause"){task=null;pause();}else close();}
    get(".close").onclick=close;
    get(".sheet-back").onclick=cancel;get(".keep").onclick=cancel;
    get(".choose-black").onclick=()=>{const action=task;close();action?.("B");};
    get(".discard").onclick=()=>{
      const action=task, side=get(".choose-black").hidden?undefined:"W";
      close();action?.(side);
    };
    dialog.addEventListener("cancel",e=>{e.preventDefault();cancel();});
    dialog.addEventListener("click",e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancel();
    });
    get(".pause-open").onclick=pause;
    get(".continue-play").onclick=close;
    get(".restart").onclick=()=>ask("將清空本局棋譜，保留雙方棋色與棋力設定。",actions.restart);
    get(".save-home").onclick=()=>{close();actions.retire();};
    get(".gear").onclick=get(".pause-settings").onclick=()=>options();
    get(".open-gear").onclick=()=>options("stone");
    get(".open-rules").onclick=()=>options("rules");
    get(".detail-view").addEventListener("click",close);
    get(".continue-game").onclick=actions.continueGame;
    for(const b of all("[data-tab]"))b.onclick=()=>category(b.dataset.tab);
    get(".reset-view").onclick=actions.reset;
    function immerse(value){
      root.classList.toggle("immersive",value);
      get(".show-ui").hidden=!value;
      get(".immerse").setAttribute("aria-pressed",String(value));
    }
    get(".immerse").onclick=()=>immerse(true);
    get(".show-ui").onclick=()=>immerse(false);
    function sync(){
      root.classList.toggle("still",!actions.motion());
      const duration=actions.motion()?40:28;
      get(".demo small").textContent=duration+" 秒";
      get(".demo").title="一鍵展示全局，約 "+duration+" 秒";
      for(const b of all("[data-quality]"))b.setAttribute("aria-pressed",String(b.dataset.quality===prefs.quality));
      get(".quality-note").textContent={
        low:"降低渲染解析度，關閉飄落的花瓣，適合效能有限的電腦。",
        medium:"適度降低渲染解析度，保留花瓣與水面動態。",
        high:"完整渲染棋子紋樣、水光與飄落的花瓣。",
        auto:"開啟時測試繪圖效能，遊戲中自動調整解析度、水紋與倒影。"
      }[prefs.quality];
      get(".motion-toggle").setAttribute("aria-pressed",String(actions.motion()));
      get(".motion-note").textContent=matchMedia("(prefers-reduced-motion: reduce)").matches?
        "系統已要求減少動態，將略過過場動畫。":"關閉動態效果可略過開場與終局動畫。";
      get(".motion-toggle").disabled=matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    for(const b of all("[data-quality]"))b.onclick=()=>{
      prefs.quality=b.dataset.quality;actions.graphics();sync();
    };
    get(".motion-toggle").onclick=()=>{prefs.motion=!prefs.motion;actions.graphics();sync();};
    for(const input of all("[data-volume]")){
      const key=input.dataset.volume;
      const display=()=>input.nextElementSibling.textContent=input.value+"%";
      input.value=prefs[key];display();
      input.oninput=()=>{prefs[key]=Number(input.value);display();actions.volume();};
      input.onchange=()=>actions.sample(key);
    }
    get(".master-sound").onclick=()=>get(".voice").click();
    function audio(enabled){
      const b=get(".voice");
      b.title=b.getAttribute("aria-label");
      icon(b.querySelector("i"),enabled?"sound":"quiet");
      get(".master-sound").setAttribute("aria-pressed",String(enabled));
    }
    let rippleAt=-Infinity,rippleX=0,rippleY=0;
    root.addEventListener("pointermove",e=>{
      const board=e.target.matches(".world")&&["play","count","review","study"].includes(root.dataset.mode);
      if(!root.animate||(!board&&root.dataset.mode!=="home")||!dialog.hidden||!actions.motion()||
        e.pointerType!=="mouse"||e.buttons||e.target.closest("button,dialog"))return;
      const now=performance.now();
      if(now-rippleAt<130||Math.hypot(e.clientX-rippleX,e.clientY-rippleY)<28)return;
      rippleAt=now;rippleX=e.clientX;rippleY=e.clientY;
      const water=root.getBoundingClientRect(),ring=document.createElement("span");
      ring.className=board?"water-ring trace":"water-ring";ring.setAttribute("aria-hidden","true");
      ring.style.left=(rippleX-water.left)+"px";ring.style.top=(rippleY-water.top)+"px";
      root.appendChild(ring);
      ring.animate([
        {transform:"translate(-50%,-50%) scale(.16)",opacity:board?.3:.72},
        {transform:"translate(-50%,-50%) scale(1)",opacity:0}
      ],{duration:780,easing:"ease-out"}).onfinish=()=>ring.remove();
    },{passive:true});
    function bindHover(b,i){
      b.addEventListener("pointerenter",e=>{
        if(e.pointerType!=="mouse"||e.buttons||b.disabled)return;
        b.style.setProperty("--water-x",e.offsetX+"px");
        b.style.setProperty("--water-y",e.offsetY+"px");
        actions.hover(i);
      });
      b.addEventListener("focus",()=>{if(window.CSS?.supports?.("selector(:focus-visible)")&&b.matches(":focus-visible"))actions.hover(i);});
    }
    all(".main-menu button,.match-panel button,.settings button,.archive button,.tools button,.export-row button,.outro button,.guide button").forEach(bindHover);
    sync();
    return {pause,close,ask,immerse,notice,sync,audio,fullButtons,bindHover,
      resume:game=>thumbnail(get(".continue-game"),game)};
  }
  const api={library,inspect,prime,mount};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.QiShell=api;
})(globalThis);
