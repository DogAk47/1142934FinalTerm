/* Pointer gestures belong to the board, never the movie or the settings dialog. */
(function(root){
  "use strict";
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const zoom=x=>clamp(x,1,5.71);
  const ease=k=>k*k*k*(10+k*(6*k-15));
  // Integrate an exponentially decaying angular velocity in seconds.
  function coast(speed,dt){
    const next=speed*Math.exp(-10*dt);
    return {distance:(speed-next)/10,speed:Math.abs(next)<.012?0:next};
  }
  function damp(value,goal,dt){
    const next=goal+(value-goal)*Math.exp(-15*dt);
    return Math.abs(next-goal)<.001?goal:next;
  }
  function mount(canvas,actions){
    const points=new Map(),lens=canvas.parentElement.querySelector(".loupe");
    const label=lens.querySelector("span"),glass=lens.querySelector("canvas"),c=glass.getContext("2d");
    let drag=null,pinch=null,aim=null,desired=null,vx=0,vy=0,last=0;
    const distance=()=>{
      const [a,b]=points.values();
      return Math.max(12,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    };
    function hide(){aim=null;lens.hidden=true;}
    function stop(){
      const redraw=drag?.rotate||pinch||vx||vy||desired!==null;
      hide();points.clear();drag=pinch=desired=null;vx=vy=0;
      canvas.classList.remove("rotating");
      if(redraw)actions.draw();
    }
    function locate(e){
      const target=actions.target(e);
      if(!target){hide();return;}
      const box=canvas.getBoundingClientRect();
      const x=e.clientX-box.left,y=e.clientY-box.top;
      aim=target;lens.hidden=false;
      const w=lens.offsetWidth,h=lens.offsetHeight;
      lens.style.left=clamp(x-w/2,5,box.width-w-5)+"px";
      lens.style.top=clamp(y>=h+48?y-h-48:y+55,4,box.height-h-4)+"px";
      label.textContent=target.label;
      lens.dataset.kind=target.kind;
      actions.draw();
    }
    // WebGL's default framebuffer is readable during this frame only.
    function paint(overlay,surface=canvas){
      if(!aim)return;
      const [x,y]=actions.project(aim.p),crop=glass.clientWidth/(2*1.85);
      c.fillStyle="#103739";c.fillRect(0,0,glass.width,glass.height);
      for(const layer of [surface,overlay]){
        const sx=layer.width/canvas.clientWidth,sy=layer.height/canvas.clientHeight;
        c.drawImage(layer,(x-crop)*sx,(y-crop)*sy,2*crop*sx,2*crop*sy,0,0,glass.width,glass.height);
      }
      if(aim.kind==="B"||aim.kind==="W"){
        c.save();c.globalAlpha=.83;
        const size=glass.width*.41;
        c.drawImage(actions.stone(aim.kind),(glass.width-size)/2,(glass.height-size)/2,size,size);
        c.restore();
      }
    }
    function update(yaw,pitch,size){
      actions.set(clamp(yaw,-.76,.76),clamp(pitch,.38,1.55),size);
    }
    function glide(now){
      if(!vx&&!vy&&desired===null)return;
      const dt=clamp((now-last)/1000,0,.12);last=now;
      const [a,b,size]=actions.get();
      if(!actions.motion()){
        update(a,b,desired??size);vx=vy=0;desired=null;return;
      }
      const x=coast(vx,dt),y=coast(vy,dt);
      vx=x.speed;vy=y.speed;
      const mag=desired===null?size:damp(size,desired,dt);
      if(mag===desired)desired=null;
      update(a+x.distance,b+y.distance,mag);
    }
    function setZoom(value){
      if(desired===null)last=performance.now();
      desired=zoom(value);actions.begin();actions.draw();
    }
    canvas.addEventListener("wheel",e=>{
      if(!actions.enabled()||e.ctrlKey||e.metaKey||points.size||!e.deltaY)return;
      e.preventDefault();
      const scale=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
      setZoom((desired??actions.get()[2])*Math.exp(clamp(-e.deltaY*scale*.00155,-.38,.38)));
    },{passive:false});
    canvas.addEventListener("pointerdown",e=>{
      if(!actions.enabled()||e.button!==0||(!e.isPrimary&&!points.size))return;
      try{canvas.setPointerCapture?.(e.pointerId);}catch{ /* The contact may already have ended. */ }
      points.set(e.pointerId,e);
      vx=vy=0;desired=null;
      if(points.size>1){
        hide();drag=null;
        if(points.size===2)pinch={distance:distance(),size:actions.get()[2]};
        return;
      }
      const [yaw,pitch]=actions.get(),touch=e.pointerType==="touch";
      drag={x:e.clientX,y:e.clientY,yaw,pitch,touch,down:e.timeStamp,prev:e.timeStamp,
        dx:0,dy:0,vx:0,vy:0,rotate:false,pick:actions.canPick()};
      if(touch&&drag.pick)locate(e);
    });
    canvas.addEventListener("pointermove",e=>{
      if(!points.has(e.pointerId))return;
      points.set(e.pointerId,e);
      if(pinch){
        if(points.size===2)setZoom(pinch.size*distance()/pinch.distance);
        return;
      }
      if(!drag)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.rotate){
        const held=drag.touch&&drag.pick&&e.timeStamp-drag.down>=220;
        if(held||Math.hypot(dx,dy)<(drag.touch?9:4)){
          if(drag.touch&&drag.pick)locate(e);
          return;
        }
        hide();drag.rotate=true;
        canvas.classList.add("rotating");actions.begin();
      }
      const sx=-2.9/canvas.clientWidth,sy=2.1/canvas.clientHeight;
      const dt=clamp(e.timeStamp-drag.prev,8,120)/1000;
      drag.vx=.35*drag.vx+.65*clamp((dx-drag.dx)*sx/dt,-2.1,2.1);
      drag.vy=.35*drag.vy+.65*clamp((dy-drag.dy)*sy/dt,-1.6,1.6);
      drag.prev=e.timeStamp;drag.dx=dx;drag.dy=dy;
      update(drag.yaw+dx*sx,drag.pitch+dy*sy,actions.get()[2]);actions.draw();
    });
    canvas.addEventListener("pointerup",e=>{
      if(!points.delete(e.pointerId))return;
      if(pinch){
        if(!points.size){pinch=null;canvas.classList.remove("rotating");actions.draw();}
        return;
      }
      const end=drag;drag=null;hide();canvas.classList.remove("rotating");
      if(!end)return;
      if(end.rotate){
        if(actions.motion()&&e.timeStamp-end.prev<95){vx=end.vx;vy=end.vy;last=performance.now();}
        actions.save();actions.draw();
      }else if(end.pick&&actions.canPick())actions.pick(e);
    });
    for(const type of ["pointercancel","lostpointercapture"])
      canvas.addEventListener(type,e=>{if(points.has(e.pointerId))stop();});
    window.addEventListener("blur",stop);
    return {stop,paint,glide,get active(){return points.size>0;},
      get aim(){return aim?.p||null;},
      get rotating(){return !!(drag?.rotate||pinch);},
      get moving(){return !!(vx||vy||desired!==null);}};
  }
  const api={mount,coast,damp,zoom,ease};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.QiInteraction=api;
})(globalThis);
