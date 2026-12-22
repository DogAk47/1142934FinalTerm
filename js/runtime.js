/* Capabilities of the current page. No device enumeration, network or persistent flags. */
(function(root){
  "use strict";
  // The film must keep moving even if a sound driver returns a frozen clock.
  // Ignore non-finite samples and old samples after a suspension. Keep short
  // quantisation gaps intact so normal sound and picture remain in sync.
  function filmClock(){
    let last=null,stale=0;
    return function advance(elapsed,delta,position){
      delta=Math.max(0,Math.min(.22,delta));
      if(!Number.isFinite(position)||position<elapsed-.12){
        last=null;stale=0;
        return elapsed+delta;
      }
      stale=last===position?stale+delta:0;
      last=position;
      return stale>.12?elapsed+delta:Math.max(elapsed,position);
    };
  }
  function bounded(promise,limit,onTimeout){
    if(!promise)return null;
    return new Promise(resolve=>{
      let finished=false;
      const finish=expired=>{
        if(finished)return;
        finished=true;clearTimeout(timer);
        try{if(expired)onTimeout?.();}finally{resolve(!expired);}
      };
      const timer=setTimeout(()=>finish(true),limit);
      Promise.resolve(promise).then(()=>finish(false),()=>finish(true));
    });
  }
  // Stay within the canvas pixel budget on very large or high-density screens.
  function scale(width,height,ratio){
    const w=Math.max(1,width),h=Math.max(1,height);
    return Math.min(ratio,4096/Math.max(w,h),Math.sqrt(8388608/(w*h)));
  }
  // A browser without a usable GPU can still offer WebGL by emulating it on the
  // processor. Match those rasterisers only, never a particular graphics card.
  const emulators=/swiftshader|llvmpipe|softpipe|swrast|basic render|software/i;
  function emulates(gl){
    try{
      if(emulators.test(gl.getParameter(gl.RENDERER)))return true;
      const info=gl.getExtension("WEBGL_debug_renderer_info");
      return !!info&&emulators.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    }catch{return false;}
  }
  const api={filmClock,bounded,scale,emulates};
  if(typeof module==="object"&&module.exports){module.exports=api;return;}
  root.QiRuntime=api;
  const query=new URLSearchParams(location.search);
  api.forceCanvas=query.get("render")==="2d";
  api.force3D=query.get("render")==="3d";
  api.basic=query.get("render")==="basic";
  function shim(target,key,fn){
    if(typeof target[key]!=="function")Object.defineProperty(target,key,{value:fn,configurable:true,writable:true});
  }
  shim(Object,"hasOwn",(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key));
  shim(Array.prototype,"at",function(index){
    index=Math.trunc(index)||0;
    if(index<0)index+=this.length;
    return index>=0&&index<this.length?this[index]:undefined;
  });
  shim(Array.prototype,"findLast",function(test,ctx){
    for(let i=this.length-1;i>=0;i--)if(test.call(ctx,this[i],i,this))return this[i];
  });
  if(!root.matchMedia)root.matchMedia=q=>({
    get matches(){
      if(q.includes("aspect-ratio"))return innerWidth<=innerHeight;
      const m=q.match(/max-width:\s*(\d+)px/);
      return !!m&&innerWidth<=Number(m[1]);
    }
  });
  // Older WebViews have dialog elements without the modal methods. Preserve the
  // same controls and cancel/close events, including keyboard dismissal.
  function fallbackDialog(box){
    let prior;
    const close=()=>{
      if(!box.hasAttribute("open"))return;
      box.removeAttribute("open");box.classList.remove("compat-dialog");
      document.removeEventListener("keydown",keys,true);
      box.dispatchEvent(new Event("close"));
      prior?.focus?.();
    };
    function keys(e){
      if(e.key==="Escape"){
        e.preventDefault();e.stopImmediatePropagation();
        if(box.dispatchEvent(new Event("cancel",{cancelable:true})))close();
      }else if(e.key==="Tab"){
        const items=Array.from(box.querySelectorAll("button:not([disabled]),input:not([disabled]),[tabindex='0']")).filter(n=>n.getClientRects().length);
        const first=items[0],last=items.at(-1);
        if(items.length&&(e.shiftKey?first:last)===document.activeElement){
          e.preventDefault();(e.shiftKey?last:first).focus();
        }
      }
    }
    box.close=close;
    box.showModal=()=>{
      prior=document.activeElement;
      box.setAttribute("open","");box.classList.add("compat-dialog");
      document.addEventListener("keydown",keys,true);
    };
  }
  for(const box of document.querySelectorAll("dialog")){
    if(!box.showModal||!box.close)fallbackDialog(box);
  }
  api.openDialog=box=>{
    try{box.showModal();}catch{fallbackDialog(box);box.showModal();}
  };
  // Without a GPU, canvases that change every frame are cheaper to fill in memory
  // than through an emulated one, which must read them back for each upload.
  api.pen=canvas=>canvas.getContext("2d",{willReadFrequently:!!api.processorOnly});
  api.canDraw=()=>{
    try{
      const c=document.createElement("canvas").getContext("2d");
      if(!c||!root.Path2D||!root.THREE||!root.PointerEvent)return false;
      c.fillRect(0,0,1,1);
      return !!c.getImageData(0,0,1,1).data[3];
    }catch{return false;}
  };
})(globalThis);
