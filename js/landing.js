/* Stone height and painted ripples are in board units. Both renderers share one stamp. */
(function(root){
  "use strict";
  const tau=Math.PI*2, span=4.6, duration=.68;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const fallTime=capture=>capture ? .214 : .154;
  function pose(age,capture){
    const fall=fallTime(capture),time=age-fall,high=capture?1.44:1.02;
    const down=clamp(age/fall),bounce=clamp(time/.092);
    // One small ballistic rebound. Slow the first cracks, then rejoin the
    // original film clock before the first scale reaches the fish.
    const lift=high*(1-down*down)+.055*4*bounce*(1-bounce);
    const impact=capture&&time>0?time*(1-.71*clamp(1-time/.62)**3):time;
    return {landed:time>=0,lift,impact,shadow:1-.37*lift/high};
  }

  // Stable angles keep the same paint droplets visible from one frame to the next.
  const grains=Array.from({length:48},(_,i)=>{
    const a=i*2.39996;
    return {x:Math.cos(a),z:Math.sin(a),d:(i*.3717)%1,w:(i*.8293)%1};
  });
  function wave(age,white,capture){
    const delay=capture ? .074 : 0;
    const t=clamp((age-delay)/(duration-delay));
    const fade=1-t*t*(3-2*t),u=1-(1-t)**2;
    return {t,fade,u,radius:.45+u*(white?1.64:1.38)};
  }
  function draw(c,age,x,z,white,capture){
    const n=c.canvas.width;
    c.clearRect(0,0,n,n);
    c.save();c.translate(n/2,n/2);c.scale(n/span,n/span);
    c.beginPath();c.rect(-4.94-x,-4.94-z,9.88,9.88);c.clip();
    const {t,fade,u,radius}=wave(age,white,capture);
    const light=white?"#edffff":"#fff1ac",edge=white?"#4ff2ee":"#ffc35a";
    const halo=c.createRadialGradient(0,0,radius*.27,0,0,radius+.21);
    halo.addColorStop(0,"transparent");
    halo.addColorStop(.65,white?"#3ae4e788":"#e1982d89");
    halo.addColorStop(1,"transparent");
    c.globalAlpha=.86*fade;c.fillStyle=halo;c.fillRect(-2.3,-2.3,span,span);
    c.lineCap="round";

    function arc(r,start,end,width,col,alpha){
      c.globalAlpha=clamp(alpha);c.lineWidth=width;c.strokeStyle=col;
      c.beginPath();c.arc(0,0,r,start,end);c.stroke();
    }
    if(white){
      // Separate leading and trailing crests, with a dark trough for pale ground.
      for(const [r,k] of [[radius,1],[.38+u*1.17,.74],[.33+u*.78,.46]]){
        arc(r,0,tau,.093,"#164762",fade*.58*k);
        arc(r+.014,0,tau,.057,edge,fade*k);
        arc(r+.03,.21+t,2.93+t,.025,light,fade*k);
        arc(r+.03,3.31+t,5.99+t,.027,light,fade*k);
      }
    }else{
      // A brush edge with uneven absorption, broken foil and a fine inner line.
      c.beginPath();
      for(let i=0;i<=120;i++){
        const a=tau*i/120;
        const r=radius*(1+.046*Math.sin(7*a+t)+.026*Math.sin(17*a)+.019*Math.sin(37*a));
        c.lineTo(r*Math.cos(a),r*Math.sin(a));
      }
      c.closePath();c.fillStyle="#082128";c.globalAlpha=.56*fade;c.fill();
      c.globalAlpha=.84*fade;c.strokeStyle="#db9e36";c.lineWidth=.042;c.stroke();
      // Drag the edge along the grain, leaving gaps between the gold strokes.
      for(let i=0;i<35;i++){
        const a=i*2.4+.14*u;
        const r=radius*(.82+.22*grains[i].d);
        arc(r,a,a+.055+.32*grains[i].w,.012+.024*grains[i].w,edge,fade*.75);
      }
      for(let i=0;i<9;i++){
        const a=i*tau/9-.38*t;
        arc(radius*(.91+.04*Math.sin(4*i)),a,a+.16+.27*(i%3)/2,.029,light,fade);
      }
      arc(.4+u*.78,0,tau,.031,edge,fade*.89);
    }
    for(const g of grains){
      const range=radius*(.72+.49*g.d);
      c.globalAlpha=fade*(.43+.56*g.w);
      c.fillStyle=g.d>.45?light:edge;
      c.beginPath();c.arc(g.x*range,g.z*range,(.015+g.w*.031)*(1-t),0,tau);c.fill();
    }
    if(capture&&age<.22){
      const a=age/.22;
      for(let i=0;i<16;i++){
        const g=grains[i];
        const r=.39+(1.36+g.d*.42)*(1-a)**2;
        c.globalAlpha=(1-a)*.94;c.strokeStyle=g.w>.4?light:edge;c.lineWidth=.026+g.d*.027;
        c.beginPath();c.moveTo(g.x*r,g.z*r);
        c.quadraticCurveTo(g.x*(r+.19)-g.z*.04,g.z*(r+.19)+g.x*.04,
          g.x*(r+.4)-g.z*.21,g.z*(r+.4)+g.x*.21);
        c.stroke();
      }
    }
    c.restore();
  }
  const api={span,duration,fallTime,pose,wave,draw};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.QiLanding=api;
})(globalThis);
