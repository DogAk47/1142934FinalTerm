/* Stage GPU programs without changing the displayed scene or starting either film clock. */
(function(root){
  "use strict";
  const nextTask=()=>new Promise(resolve=>setTimeout(resolve,0));
  // Let the browser paint the menu before creating a graphics context. Hand off
  // the first choice once, even if the player clicks during initialisation.
  async function welcome(root){
    let selected;
    const choose=e=>{
      const b=e.target.closest("button");
      if(!b||!root.contains(b))return;
      e.preventDefault();e.stopPropagation();
      selected?.classList.remove("chosen");selected=b;b.classList.add("chosen");
      root.querySelector(".prelude small").textContent="準備開啟";
    };
    root.addEventListener("click",choose,true);
    await new Promise(resolve=>{
      const timer=setTimeout(resolve,80);
      requestAnimationFrame(()=>{clearTimeout(timer);setTimeout(resolve,0);});
    });
    return ()=>{
      root.removeEventListener("click",choose,true);
      if(selected){
        selected.classList.remove("chosen");
        if(!selected.closest("[hidden]"))selected.click();
      }
    };
  }
  // Background tabs may suspend rAF and throttle timers during a perfectly
  // healthy shader compile. Only charge time when the page is visible.
  function visibleTimeout(ms,run,page=document,clock=performance){
    let timer=null,since=0;
    function cancel(){
      clearTimeout(timer);timer=null;
      page.removeEventListener("visibilitychange",update);
    }
    function update(){
      if(timer!==null){
        clearTimeout(timer);timer=null;
        ms-=Math.max(0,clock.now()-since);
      }
      if(page.hidden)return;
      if(ms<=0){cancel();run();return;}
      since=clock.now();
      timer=setTimeout(update,ms);
    }
    page.addEventListener("visibilitychange",update);
    update();
    return cancel;
  }
  // Retry a bad frame on the original renderer. A broken program or a lost
  // context that never returned needs a fresh renderer, with a bounded budget.
  function recoveryPolicy(){
    let lastRetry=-Infinity,lastRebuild=-Infinity;
    return (now,needsNew=false)=>{
      if(!needsNew&&now-lastRetry>=10000){
        lastRetry=now;
        return "retry";
      }
      if(now-lastRebuild<10000)return "canvas";
      lastRebuild=now;
      return "rebuild";
    };
  }
  function create(renderer,camera,onReady,precompile=true){
    let parallel=false;
    try{parallel=!!renderer?.extensions?.has("KHR_parallel_shader_compile");}catch{}
    const lazy=!renderer||!precompile;
    const ready={menu:lazy,board:lazy,ending:lazy};
    // The toolbar changes the viewport while board shaders are still compiling.
    // Keep drawing at the old resolution until the driver can resize without
    // draining the shader queue. Layout and pointer coordinates update immediately.
    let applied=null,pending=null,stopped=false,release;
    const cancelled=new Promise(resolve=>{release=resolve;});
    function abandon(){
      if(stopped)return;
      stopped=true;pending=null;
      ready.menu=ready.board=ready.ending=true;
      release();
    }
    function resize(width,height,ratio){
      if(!renderer||stopped)return;
      if(applied&&!ready.board){
        pending=[width,height,ratio];
        return;
      }
      if(applied&&width===applied[0]&&height===applied[1]&&ratio===applied[2])return;
      renderer.setDrawingBufferSize(width,height,ratio);
      applied=[width,height,ratio];
    }
    async function compile(scene,target=null){
      const previous=renderer.getRenderTarget();
      try{
        if(target)renderer.setRenderTarget(target);
        // Three chooses different output colour programs for the screen and water textures.
        // r160's compileAsync keeps polling material records even after
        // disposal. Submit the same passes and own the cancellable poll below.
        return renderer.compile(scene,camera);
      }finally{
        if(target)renderer.setRenderTarget(previous);
      }
    }
    async function prepare(name,build,paint){
      if(ready[name])return;
      try{
        const passes=typeof build==="function"?build():build;
        const previous=renderer.info.programs.length;
        let programs;
        if(parallel){
          const pending=passes.map(([scene,target])=>compile(scene,target));
          // Capture this batch before another scene starts submitting work.
          programs=renderer.info.programs.slice(previous);
          await Promise.race([Promise.all(pending),cancelled]);
          while(!stopped&&programs.some(program=>program.isReady?.()===false)){
            await new Promise(resolve=>setTimeout(resolve,10));
          }
          if(stopped)return;
          // Give the compositor a turn to finish earlier texture uploads.
          // A synchronous driver query here can otherwise block menu input.
          if(name!=="menu"&&typeof requestAnimationFrame==="function"){
            const frame=new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
            await Promise.race([frame,cancelled]);
          }
        }else{
          for(const [scene,target] of passes){
            await nextTask();
            if(stopped)return;
            await Promise.race([compile(scene,target),cancelled]);
            if(stopped)return;
          }
          programs=renderer.info.programs.slice(previous);
        }
        // In r160 the first lookup also synchronises shader diagnostics.
        // Resolve these once, before a move or a film uses the material.
        for(const program of programs){
          if(!parallel)await nextTask();
          if(stopped)return;
          program.getUniforms?.();program.getAttributes?.();
        }
      }catch(error){
        // A driver without working parallel compilation can still compile on first draw.
        console.warn("無法預先準備畫面，改用即時繪製",error);
      }
      if(paint)await Promise.race([paint,cancelled]);
      if(stopped)return;
      ready[name]=true;
      if(name==="board"&&pending){
        resize(...pending);
        pending=null;
      }
      onReady(name);
    }
    return {ready,prepare,parallel,resize,abandon};
  }
  const api={create,welcome,visibleTimeout,recoveryPolicy};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.QiPreparation=api;
})(globalThis);
