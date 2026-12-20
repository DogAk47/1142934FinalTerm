/* Timings use the existing opening and closing clocks, including pause and skip. */
(function(root){
  "use strict";
  const tau=2*Math.PI;
  const mix=(a,b,t)=>a+(b-a)*t;
  function ease(a,b,x){
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  }
  // Return to the live island first, then register its *ground plane* to
  // the exact CSS-pixel grid used to draw the final painting.
  function settle(q){
    const fit=ease(.33,1.11,q);
    const lift=ease(0,.46,q)*(1-fit);
    return {lift,fit,ink:ease(1.11,1.925,q)};
  }
  function frame(grid,w,h,eye,fov){
    const cx=grid.x+4*grid.space,cy=grid.y+4*grid.space;
    return {zoom:2*eye*Math.tan(fov*Math.PI/360)*grid.space/h,
      offsetX:1-2*cx/w,offsetY:2*cy/h-1};
  }

  // Rasterize only the visible menu lettering once. Each mote travels from
  // a real brush stroke into the opening shot, even with a saved-game row.
  function lettering(container){
    const pane=container.closest(".screen").getBoundingClientRect();
    const mask=document.createElement("canvas");
    const scale=Math.min(1,1280/pane.width);
    mask.width=Math.ceil(pane.width*scale);mask.height=Math.ceil(pane.height*scale);
    const c=mask.getContext("2d",{willReadFrequently:true});
    c.scale(scale,scale);c.textBaseline="middle";
    const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT);
    const range=document.createRange();
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      if(!n.textContent.trim())continue;
      const css=getComputedStyle(n.parentElement);
      c.font=css.fontWeight+" "+css.fontSize+" "+css.fontFamily;
      for(let i=0;i<n.length;i++){
        if(!n.data[i].trim())continue;
        range.setStart(n,i);range.setEnd(n,i+1);
        const b=range.getBoundingClientRect();
        if(b.width>0)c.fillText(n.data[i],b.left-pane.left,b.top-pane.top+b.height/2);
      }
    }
    const {data}=c.getImageData(0,0,mask.width,mask.height),points=[];
    let seed=701;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=3;i<data.length;i+=4)if(data[i]>52){
      const j=(i-3)/4;
      points.push([j%mask.width/mask.width,Math.floor(j/mask.width)/mask.height,rnd(),rnd()]);
    }
    const stride=Math.max(1,Math.ceil(points.length/2200));
    return points.filter((_,i)=>i%stride===0);
  }
  function dissolve(c,w,h,t,points){
    if(!points||t>=.96)return;
    const unit=Math.max(1.1,Math.min(w,h)*.00265);
    c.save();c.globalCompositeOperation="lighter";
    for(const [x,y,a,b] of points){
      const k=ease(.055+.16*b,.57+.39*a,t),scatter=Math.sin(k*Math.PI);
      const u=w*mix(x,.5+.12*Math.cos(a*tau),k)+h*.13*scatter*(a-.38);
      const v=h*(mix(y,.41+.095*Math.sin(a*tau),k)-scatter*(.08+.19*b));
      const r=unit*(.72+.48*b+scatter*a);
      c.fillStyle=a<.29?"#ffe4a5":"#ffb545";c.globalAlpha=(1-k)*(.63+.28*a);
      c.fillRect(u,v,r*(1+1.71*scatter),r);
    }
    c.restore();
  }

  // Irregular capillary front, expanding from the last surviving stone.
  // Both images share coordinates before the first fibre becomes visible.
  function wash(c,sheet,x,y,t){
    if(t<=0)return;
    const {image,width,height}=sheet;
    if(t>=1){c.drawImage(image,0,0,width,height);return;}
    const reach=Math.hypot(Math.max(x,width-x),Math.max(y,height-y));
    const size=reach*t*1.16,brush=Math.min(1,Math.min(width,height)/720);
    const edge=new Path2D(),spray=new Path2D();
    let seed=1846,rough=0;
    for(let i=0;i<=720;i++){
      const a=tau*i/720;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      rough=rough*.72+seed/4294967296-.5;
      const r=size*(1+.041*Math.sin(5*a+.72)+.016*Math.sin(23*a)+.025*Math.cos(11*a))+
        Math.min(size*.05,9*brush)*rough;
      const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
      if(i)edge.lineTo(px,py);else edge.moveTo(px,py);
      if(i%3===1){
        const d=Math.min(height*.061,size*.12)*(.53+.48*Math.sin(357*a));
        const bx=px+d*Math.cos(a),by=py+d*Math.sin(a);
        spray.moveTo(bx,by);spray.arc(bx,by,.71+1.41*(1+Math.sin(a*163)),0,tau);
      }
    }
    edge.closePath();
    c.save();
    c.lineJoin="round";c.fillStyle="#ffe5a7ce";c.fill(spray);
    c.strokeStyle="#1b333c86";c.lineWidth=25*brush;c.stroke(edge);
    c.strokeStyle="#f6e1b793";c.lineWidth=13*brush;c.stroke(edge);
    c.strokeStyle="#fff0b3";c.lineWidth=4*brush;c.stroke(edge);
    c.clip(edge);
    c.drawImage(image,0,0,width,height);
    c.lineWidth=38*brush;c.strokeStyle="#2543481e";c.stroke(edge);
    c.lineWidth=14*brush;c.strokeStyle="#27434b4f";c.stroke(edge);
    c.lineWidth=5*brush;c.strokeStyle="#072c33b8";c.stroke(edge);
    c.restore();
  }

  // The same ink fish that flank the result leave the sheet and swim to
  // the two moving heads on the title screen. No extra input lock or timer.
  function homeward(host,sheet,art){
    const layer=document.createElement("canvas");
    layer.className="return-water";layer.setAttribute("aria-hidden","true");
    const w=host.clientWidth,h=host.clientHeight,scale=Math.min(1.5,devicePixelRatio||1);
    layer.width=Math.round(w*scale);layer.height=Math.round(h*scale);
    const c=layer.getContext("2d");c.scale(scale,scale);
    host.appendChild(layer);
    const start=performance.now();
    const finish=()=>layer.remove();
    function draw(now,targets){
      const t=Math.max(0,(now-start)/990);
      if(t>=1)return false;
      c.clearRect(0,0,w,h);c.save();
      c.globalAlpha=1-ease(.03,.64,t);
      c.drawImage(sheet.image,0,-sheet.scroll,sheet.width,sheet.height);
      c.drawImage(sheet.areas,0,-sheet.scroll,sheet.width,sheet.height);
      c.restore();
      for(const [i,fish] of sheet.grid.fish.entries()){
        const [x,y,s,angle]=fish,[tx,ty]=targets[i];
        const u=ease(.02,.94,t),bend=(i?-1:1)*Math.sin(u*Math.PI);
        const a=mix(x,tx,u)+w*.076*bend,b=mix(y-sheet.scroll,ty,u)-Math.abs(bend)*h*.11;
        c.save();c.globalAlpha=1-ease(.53,1,t);
        for(let j=0;j<3;j++){
          const k=(t+j/3)%1,r=(.023+.13*k)*Math.min(w,h);
          c.beginPath();c.ellipse(a,b,r,r*.56,0,.5,5.86);
          c.lineWidth=1.6;c.strokeStyle=i?"#83ffffaa":"#ffe184b3";c.stroke();
        }
        const turn=Math.atan2(tx-x,-(ty-y))-angle;
        art.carp(c,a,b,s*(1+.65*u),angle+Math.atan2(Math.sin(turn),Math.cos(turn))*ease(0,.48,t),
          !!i,.37*Math.sin(t*16)*Math.abs(bend));
        c.restore();
      }
      return true;
    }
    draw(start,sheet.grid.fish);
    return {draw,finish};
  }
  const api={frame,settle,lettering,dissolve,wash,homeward};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.QiCinema=api;
})(globalThis);
