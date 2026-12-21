/* Streams follow only the orthogonal connections of the observed string. */
(function (root, create) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = create(require("./go.js"));
  else root.QiBreath = create(root.GoBoard);
})(globalThis, function (Go) {
  "use strict";
  function links(group, focus) {
    if (!group || group.stones.length < 2) return [];
    const stones = new Set(group.stones), start = stones.has(focus) ? focus : group.stones[0];
    const depth = new Map([[start,0]]), edges = [];
    for (const [p,d] of depth) {
      for (const q of Go.adjacent(p)) {
        if (!stones.has(q)) continue;
        if (!depth.has(q)) depth.set(q,d+1);
        if (depth.get(q)>d) edges.push({from:p,to:q,d});
      }
    }
    return edges;
  }
  function pace(group) {
    if (group.alive) return .63;
    return group.air.length===1 ? 2.65 : group.air.length===2 ? 1.8 : .81;
  }

  // One dynamic mesh for the entire string, raised over the stones so the
  // depth buffer still protects the silhouettes of foreground trees and petals.
  function createStreams(T, scene, xOf, zOf, webgl) {
    const limit=144, position=new Float32Array(limit*12), coords=new Float32Array(limit*12);
    const uniforms={clock:{value:0},strength:{value:0},recovery:{value:0},
      pressure:{value:0},white:{value:0},crown:{value:.39}};
    let shape,mesh,current=null,origin=null,edges=[];
    if (webgl) {
      shape=new T.BufferGeometry();
      const ix=[];
      for(let i=0;i<limit*4;i+=4)ix.push(i,i+1,i+2,i+2,i+1,i+3);
      shape.setIndex(ix);
      shape.setAttribute("position",new T.BufferAttribute(position,3).setUsage(T.DynamicDrawUsage));
      shape.setAttribute("path",new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));
      const material=new T.ShaderMaterial({
        uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
        vertexShader:`attribute vec3 path;
          uniform float crown;
          varying vec3 ribbon;
          void main(){
            ribbon=path;
            vec3 p=position;
            p.y+=crown;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader:`varying vec3 ribbon;
          uniform float clock,strength,white,recovery,pressure;
          void main(){
            float u=ribbon.x, v=ribbon.y, s=ribbon.z+u;
            float envelope=smoothstep(.1,.27,u)*(1.-smoothstep(.73,.9,u));
            float t=6.283185*(s-clock);
            float arc=sin(3.14159*u);
            float mid=.25*sin(5.9*s-2.75*clock)*arc;
            float d=abs(v-mid), aa=min(.29,max(.014,fwidth(v)*.68));
            float pulse=exp(-5.2*(1.-cos(t)));
            float twine=abs(v+.32*sin(5.9*s-2.75*clock+.55)*arc);
            float thread=1.-smoothstep(.03,.093+aa,d);
            float silk=1.-smoothstep(.02,.064+aa,twine);
            float glow=exp(-5.*d*d);
            float pearl=exp(-25.*d*d)*pulse;
            float wave=exp(-.99*abs(s-6.*recovery))*sin(3.14159*recovery);
            vec3 tint=mix(vec3(1.,.67,.185),vec3(.12,.94,.96),white);
            tint=mix(tint,vec3(.94,.754,.386),pressure);
            tint=mix(tint,vec3(.31,1.,.73),wave);
            vec3 ink=mix(vec3(.29,.12,.02),vec3(.01,.17,.235),white);
            vec3 col=mix(ink,tint,min(1.,thread+.6*silk+.4*pulse+.24*glow));
            col=mix(col,vec3(1.,1.,.86),min(1.,.39*thread+.92*pearl+wave));
            float a=min(1.,.72*glow+.35*silk+thread+.41*pulse*glow+.55*wave);
            float taper=1.-pressure*.48;
            gl_FragColor=vec4(col,a*strength*envelope*taper*(1.-smoothstep(.76*taper,taper,abs(v))));
          }`
      });
      mesh=new T.Mesh(shape,material);
      mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=6;
      scene.add(mesh);
    }
    function rebuild(group,focus) {
      current=group;origin=focus;edges=links(group,focus);
      if (!webgl) return;
      edges.forEach(({from,to,d},i)=>{
        const x=xOf(from),z=zOf(from),dx=xOf(to)-x,dz=zOf(to)-z;
        for(let k=0;k<4;k++){
          const a=(i*4+k)*3,u=k>>1,v=k%2?1:-1;
          position[a]=x+dx*u-dz*v*.17;position[a+2]=z+dz*u+dx*v*.17;
          coords[a]=u;coords[a+1]=v;coords[a+2]=d;
        }
      });
      shape.setDrawRange(0,edges.length*6);
      shape.attributes.position.needsUpdate=shape.attributes.path.needsUpdate=true;
    }
    function update(group,focus,t,alpha,revival,crown) {
      if(current!==group||origin!==focus)rebuild(group,focus);
      if(mesh)mesh.visible=!!edges.length&&alpha>0;
      if(!edges.length)return;
      uniforms.clock.value=t*pace(group);
      uniforms.strength.value=alpha;
      uniforms.white.value=group.side==="W"?1:0;
      uniforms.pressure.value=group.alive?0:group.air.length===1?1:group.air.length===2?.33:0;
      uniforms.recovery.value=revival;
      uniforms.crown.value=crown;
    }
    function fallback(c,project,unit) {
      if(webgl||!edges.length||!uniforms.strength.value)return;
      const thin=uniforms.pressure.value===1;
      const tint=thin?"#ecd190":uniforms.white.value?"#64ffef":"#ffd478";
      c.save();c.lineCap="round";c.globalAlpha=uniforms.strength.value*(thin ? .55 : 1);
      for(const {from,to} of edges){
        const [x,y]=project(xOf(from),uniforms.crown.value,zOf(from));
        const [a,b]=project(xOf(to),uniforms.crown.value,zOf(to));
        const dx=a-x,dy=b-y;
        const q=(uniforms.clock.value%1)*.64+.18;
        c.beginPath();c.moveTo(x+.18*dx,y+.18*dy);
        c.quadraticCurveTo(x+.5*dx-.1*dy,y+.5*dy+.1*dx,x+.82*dx,y+.82*dy);
        c.lineWidth=Math.max(2,unit*.083);c.strokeStyle="#172226c9";c.stroke();
        c.lineWidth=Math.max(1,unit*.039);c.strokeStyle=tint;c.stroke();
        c.beginPath();c.arc(x+q*dx-.043*dy,y+q*dy+.043*dx,Math.max(1.3,unit*.055),0,Math.PI*2);
        c.fillStyle="#fffad6";c.fill();
      }
      c.restore();
    }
    return {update,fallback,useCanvas(){webgl=false;}};
  }
  return {links,pace,createStreams};
});
