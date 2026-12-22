/* Kintsugi seams, miniature gardens and hand-painted board marks. */
(function(root){
  "use strict";
  const tau=Math.PI*2;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-(1-clamp(x))**3;
  function sheet(size){
    const image=document.createElement("canvas");
    image.width=image.height=size;
    return image.getContext("2d");
  }

  // Trace each side separately so the foil pinches and pools at the bends.
  // These three masks are also used to paint the Canvas fallback.
  function inlay(T){
    const paths=[
      [[54,9,3],[56,37,4],[66,50,3],[62,66,5.3],[69,79,3],[69,91,3.6],
        [78,101,4],[82,121,5],[96,129,2.8],[102,145,2.2],[101,157,4.4],
        [111,167,3],[117,183,5.7],[135,199,3.4],[139,210,4.2],[158,224,2.5],[163,254,3.8]],
      [[102,158,3.9],[122,152,2.4],[131,153,2.9],[144,145,1.8],[150,144,2],
        [164,131,4.1],[174,134,3.6],[184,129,1.9],[193,119,3],[214,115,2.8],[227,103,1.8],[255,98,3.6]],
      [[68,78,2],[54,85,1],[49,95,1.9],[33,103,1.3],[28,114,1],[9,121,.2]],
      [[193,119,2.2],[195,108,1.4],[193,98,1.65],[199,83,.7],[195,74,0]]
    ];
    function trace(extra,scale,shift){
      const shape=new Path2D();
      for(const points of paths){
        const back=[];
        for(let i=0;i<points.length;i++){
          const [x,y,w]=points[i],a=points[i-1]||points[i],b=points[i+1]||points[i];
          const dx=b[1]-a[1],dy=a[0]-b[0],len=Math.hypot(dx,dy);
          const radius=w*scale+extra*Math.min(w*.54,1);
          const left=(w*shift+radius)/len,right=(w*shift-radius)/len;
          if(i)shape.lineTo(x+dx*left,y+dy*left);
          else shape.moveTo(x+dx*left,y+dy*left);
          back.push([x+dx*right,y+dy*right]);
        }
        for(const [x,y] of back.reverse())shape.lineTo(x,y);
        shape.closePath();
      }
      return shape;
    }
    const bed=trace(2.21,1,0),leaf=trace(0,1,0),lip=trace(0,.25,.53);
    const c=sheet(256),flat=sheet(256);
    const foil=flat.createLinearGradient(84,0,151,238);
    for(const [n,tint] of [[0,"#94612b"],[.23,"#ffec9e"],[.46,"#ce9036"],[.76,"#ffe99c"],[1,"#9c622a"]]){
      foil.addColorStop(n,tint);
    }
    for(const ctx of [c,flat]){
      ctx.beginPath();ctx.arc(128,128,124,0,tau);ctx.clip();
      const gpu=ctx===c;
      if(gpu)ctx.globalCompositeOperation="lighter";
      ctx.fillStyle=gpu?"#f00":"#483420";ctx.fill(bed);
      ctx.fillStyle=gpu?"#0f0":foil;ctx.fill(leaf);
      ctx.fillStyle=gpu?"#00f":"#fff1ae";ctx.fill(lip);
    }
    return {texture:new T.CanvasTexture(c.canvas),fallback:flat.canvas};
  }

  // One hand-shaped spray of needles, shared by every branch and the 2D renderer.
  // Cut out the gaps on the GPU so the current can pass between the needles.
  function needles(){
    const c=sheet(192);
    let seed=374;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    c.translate(96,96);
    for(let j=0;j<42;j++){
      const a=j*2.4,r=(58+7.6*Math.sin(5*a))*Math.sqrt(1-j/42);
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      const light=clamp(.23+(.62-r/135)-y/280+random()*.24);
      const base=c.createRadialGradient(x-5,y-7,1,x,y,25);
      base.addColorStop(0,light>.61?"#79b383":"#389574");
      base.addColorStop(1,light>.61?"#155447":"#082f35");
      c.fillStyle=base;
      c.beginPath();c.ellipse(x,y,17+random()*4,11+random()*6,a,0,tau);c.fill();
      for(let k=0;k<32;k++){
        const ang=a+(random()-.5)*3.9,len=12+random()*21;
        const u=Math.cos(ang),v=Math.sin(ang);
        c.fillStyle=random()>.79?(light>.62?"#fcdf84":"#98daab"):
          random()>.42?(light>.54?"#54a477":"#26765d"):"#124e46";
        c.beginPath();c.moveTo(x+u*4-v*2,y+v*4+u*2);
        c.lineTo(x+u*len,y+v*len);c.lineTo(x+u*6+v*2,y+v*6-u*2);c.fill();
      }
    }
    return c.canvas;
  }

  // In board units. A bent trunk, side branches and offset shelves of foliage.
  const trunk=[[-.058,0,.055,.059],[.008,.127,.007,.044],[-.086,.266,-.015,.033],
    [-.036,.383,-.044,.025],[.092,.485,-.022,.019],[.045,.601,-.064,.012],[.089,.672,-.081,.006]];
  const branches=[
    [2,-.234,.252,.115,.223,.126,-.24],
    [3,.198,.368,.142,.218,.143,.19],
    [4,-.14,.474,-.159,.211,.147,-.2],
    [5,.062,.644,-.061,.225,.162,.07],
    [2,-.088,.303,.224,.157,.113,.25],
    [4,.229,.499,-.135,.156,.131,-.26],
    [5,-.14,.576,.025,.139,.11,.02]
  ];
  const whorls=[[8,.383,.11,.18],[6,.314,.101,.44],[5,.24,.081,.77]];
  const pads=[[.185,.093,.278,-.51],[-.211,-.061,.236,2.48]];
  const part={bark:0,crown:1,pad:2,petal:3,stamen:4};

  function sculpture(T,white,mature){
    const positions=[],texcoords=[],forms=[],indices=[];
    function point(x,y,z,u,v,id,a=0,b=0,c=0){
      positions.push(x,y,z);texcoords.push(u,v);forms.push(id,a,b,c);
    }
    function grid(rows,columns,sample){
      for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
        const k=positions.length/3;
        sample(i/rows,j/columns);
        if(i&&j)indices.push(k-columns-2,k-columns-1,k,k,k-1,k-columns-2);
      }
    }
    function twig(knots,smooth=false){
      const path=[knots[0]];
      // Round the elbows without introducing per-frame curves or extra draw calls.
      for(let i=1;i<knots.length-1;i++){
        const k=knots[i];
        if(smooth){
          for(const side of [-1,1])path.push(k.map((v,j)=>.78*v+.22*knots[i+side][j]));
        }else path.push(k);
      }
      path.push(knots[knots.length-1]);
      // Sections follow the branch tangent, including the nearly horizontal limbs.
      const axis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
      const knot=new T.Vector3(),normal=new T.Vector3();
      grid(path.length-1,mature?7:5,(t,s)=>{
        const i=Math.round(t*(path.length-1)),[x,y,z,r]=path[i];
        if(s===0){
          axis.fromArray(path[Math.min(i+1,path.length-1)]).sub(knot.fromArray(path[Math.max(0,i-1)])).normalize();
          if(!i)right.set(axis.y,-axis.x,0);
          right.addScaledVector(axis,-right.dot(axis)).normalize();
          up.crossVectors(right,axis);
        }
        const a=s*tau+.17*i;
        normal.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));
        const light=(.49-.33*normal.x+.32*normal.y-.21*normal.z)*(.58+.42*clamp(y*8));
        point(x+normal.x*r,y+normal.y*r,z+normal.z*r,s,t,part.bark,light);
      });
    }
    function roots(){
      for(let i=0;i<5;i++){
        const a=1.27*i,r=.107+.024*Math.sin(a*3);
        twig([[-.027,.061,.034,.029],
          [Math.cos(a)*r-.026,.02,Math.sin(a)*r,.022],
          [Math.cos(a+.26)*r*1.45,.011,Math.sin(a+.26)*r*1.45,.004]]);
      }
    }
    function pine(){
      twig(trunk,true);roots();
      for(let i=0;i<(mature?branches.length:4);i++){
        const [j,x,y,z,w,d,lean]=branches[i],[bx,by,bz]=trunk[j];
        twig([[bx,by,bz,.021],[bx*.45+x*.55,y-.038,bz*.45+z*.55,.014],[x,y+.082,z,.004]],true);
        // Rounded, slightly overhanging needle pads retain their profile edge-on.
        grid(mature?6:4,mature?6:4,(u,v)=>{
          const a=u*2-1,b=v*2-1,h=1-a*a-b*b;
          const plume=1.09+.083*Math.cos(7*b+i)+.07*Math.sin(8*a+i);
          point(x+a*w*plume-b*d*lean,y+.079*h+a*lean*.105+b*.041,z+b*d*plume+a*w*lean,
            u,v,part.crown,.85+.175*h+.183*y-.077*a-.083*b);
        });
      }
    }
    function lotus(){
      for(const [x,z,r,offset] of pads){
        grid(2,mature?24:15,(u,v)=>{
          const a=offset+v*5.92;
          point(x+Math.cos(a)*r*u,.018+u*u*(.022+.012*Math.sin(a*5)),z+Math.sin(a)*r*u*.86,
            u,v,part.pad);
        });
      }
      for(let j=0;j<(mature?3:2);j++){
        const [n,len,width,tilt]=whorls[j];
        for(let k=0;k<n;k++){
          const a=k*tau/n+j*.48+.054*Math.sin(11*k);
          grid(mature?8:6,4,(u,v)=>{
            const side=2*v-1,profile=Math.sin(Math.PI*u);
            const w=width*Math.pow(Math.max(0,profile),.71)*(.76+.48*u);
            const cup=(.058*side*side-.05)*profile+.044*u*u+.023*Math.sin(u*5.7)*u*u;
            point(w*side,cup,len*u*(1+.086*Math.sin(k*5+j)),u,side,
              part.petal,a,tilt+.085*Math.cos(2.7*k+j),j);
          });
        }
      }
      const n=mature?19:11;
      for(let i=0;i<n;i++){
        const a=i*2.4,r=.085*Math.sqrt((i+.5)/n);
        const tip=.19+.035*Math.sin(4.5*i);
        grid(3,4,(u,v)=>{
          const w=u===1?.002:u>.5?.015:.007;
          point(Math.cos(a)*r*(.46+.62*u)+w*Math.cos(v*tau),
            u<.5?.057+u*(tip-.093)*3:tip+(u-2/3)*.073,
            Math.sin(a)*r*(.46+.62*u)+w*Math.sin(v*tau),u,v,part.stamen);
        });
      }
    }
    if(white)lotus();else pine();
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(texcoords,2));
    g.setAttribute("form",new T.Float32BufferAttribute(forms,4));
    g.setIndex(indices);return g;
  }

  // All the petals, leaves and branches of a model share one instanced draw.
  const plantVertex=`
    attribute vec4 form;
    attribute vec4 sprout; // opening, wilt, breeze, ripple phase
    varying vec4 info;
    varying vec2 st;
    varying float dry;
    void main(){
      vec3 p=position;
      float grown=sprout.x,air=sprout.z;
      dry=sprout.y;
      st=uv;
      info=form;
      if(form.x<1.5){
        float unfurl=smoothstep(.02,.69,grown-.29*max(p.y,0.));
        p.xz*=mix(.19,1.,unfurl);
        p.x+=p.y*p.y*(air*.084+dry*.29);
        p.y*=mix(.38,1.,grown)*(1.-.23*dry);
      }else if(form.x<2.5){
        p.xz*=.65+.35*grown;
      }else if(form.x<3.5){
        float bloom=smoothstep(.105*form.w,.78+.105*form.w,grown);
        float tilt=mix(1.34,form.z,bloom*(1.-.7*dry))+.034*air;
        float reach=.015+p.z*cos(tilt)-p.y*sin(tilt);
        float y=.078+.023*form.w+p.z*sin(tilt)+p.y*cos(tilt);
        p=vec3(cos(form.y)*reach-sin(form.y)*p.x,y,sin(form.y)*reach+cos(form.y)*p.x);
        info.y=.5+.5*cos(form.y+2.1);
      }else{
        p.y*=.4+.6*smoothstep(.58,1.,grown);
      }
      if(form.x>2.5){
        p.x+=p.y*(.09*air+.38*dry);
        p.y*=1.-.41*dry;
      }
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`;
  const plantInk=`
    uniform sampler2D needles;
    varying vec4 info;
    varying vec2 st;
    varying float dry;
    void main(){
      vec3 color;
      float u=st.x,v=st.y;
      if(info.x<.5){
        float grain=sin(48.*u+1.8*sin(v*19.+u*9.));
        color=mix(vec3(.12,.079,.068),vec3(.871,.662,.394),info.y*.89+.095*grain);
      }else if(info.x<1.5){
        vec4 spray=texture2D(needles,st);
        if(spray.a<.42)discard;
        color=spray.rgb*info.y;
        color+=vec3(.222,.174,.04)*smoothstep(.38,.72,spray.g);
        color=mix(color,vec3(.86,.56,.20)*(.23+spray.g),dry*.88);
      }else if(info.x<2.5){
        float rib=pow(.5+.5*cos(98.*v+u*1.5),10.);
        color=mix(vec3(.025,.155,.143),vec3(.32,.69,.53),u*u*(.55+.15*rib-.13*sin(6.28*v)));
        color+=vec3(.29,.26,.10)*smoothstep(.94,1.,u);
      }else if(info.x<3.5){
        // The thin outer edge catches light. Pink veins fan out from the base.
        float edge=abs(v),rim=smoothstep(.73,1.,edge);
        float vein=pow(.5+.5*cos(v*(10.+4.*u)+u*1.3),9.)*smoothstep(.18,.75,u);
        float shade=.66+.238*u+.103*info.y+.021*info.w;
        color=mix(vec3(.59,.68,.65),vec3(1.,.986,.94),smoothstep(.04,.72,u));
        color=mix(color,vec3(.99,.57,.65),.54*smoothstep(.64,1.,u)+.186*vein);
        color*=shade*(1.-.058*edge);
        color+=rim*vec3(.185,.148,.141)+.076*pow(1.-edge,4.);
        color=mix(color,vec3(.70,.477,.32)*shade,dry*.55);
      }else{
        color=mix(vec3(.63,.30,.056),vec3(1.,.84,.38),smoothstep(.38,.94,u));
        color+=.085*cos(v*6.28);
      }
      gl_FragColor=vec4(color,1.);
    }`;
  const rootVertex=`
    attribute vec4 sprout;
    varying vec2 at;
    varying float phase;
    void main(){
      at=uv*2.-1.;phase=sprout.w;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`;
  const rootInk=`
    varying vec2 at;
    varying float phase;
    void main(){
      float r=length(at);
      float wet=r+.036*sin(at.x*21.+at.y*8.)+.021*cos(at.y*25.);
      float shadow=1.-smoothstep(.11,.73,wet);
      float arc=abs(r-.39-phase*.57);
      float wave=(1.-smoothstep(.008,.038,arc))*smoothstep(.0,.18,phase)*(1.-phase)*(.5+.5*sin(11.*at.x+6.*at.y));
      vec3 color=mix(vec3(.026,.101,.095),vec3(.91,.93,.77),smoothstep(.0,.16,wave));
      gl_FragColor=vec4(color,shadow*.73+wave*.39);
    }`;

  // Canvas keeps the same branch positions, staggered petals and wake.
  function paintPine(c,p,rise,mature,spray){
    const sin=Math.sin(p.angle),cos=Math.cos(p.angle);
    function project([x,y,z]){
      return [(x*cos+z*sin)*(.52+.48*p.open)+y*y*(p.sway*.075+p.dry*.21),
        (z*cos-x*sin)*(.52+.48*p.open)-y*rise*(.42+.58*p.open)];
    }
    const branch=(a,b,w)=>{
      c.strokeStyle="#412c1e";c.lineWidth=w;
      c.beginPath();c.moveTo(...project(a));c.lineTo(...project(b));c.stroke();
      c.strokeStyle="#bc945d";c.lineWidth=w*.42;c.stroke();
    };
    c.lineCap="round";
    for(let i=1;i<trunk.length;i++)branch(trunk[i-1],trunk[i],trunk[i-1][3]*1.79);
    for(let i=0;i<(mature?branches.length:4);i++){
      const [j,x,y,z,w,d]=branches[i];
      branch(trunk[j],[x,y,z],.044);
    }
    for(let i=0;i<(mature?branches.length:4);i++){
      const [,x,y,z,w,d,lean]=branches[i],pt=project([x,y,z]);
      c.save();c.translate(...pt);c.rotate(lean-p.angle*.45);
      const unfurl=.34+.66*ease((p.open-y*.27)*1.5);
      c.scale(unfurl,unfurl);
      c.drawImage(spray,-w,-d,2*w,2*d);
      if(p.dry>0){
        c.fillStyle="rgba(179,116,44,"+p.dry*.75+")";
        c.beginPath();c.ellipse(0,0,w*.82,d*.78,0,0,tau);c.fill();
      }
      c.restore();
    }
  }

  function paintLotus(c,p,rise,mature){
    c.rotate(p.angle);
    for(const [x,z,r,a] of pads){
      c.beginPath();c.moveTo(x,z);c.arc(x,z,r,a,a+5.91);c.closePath();
      c.fillStyle="#286656";c.strokeStyle="#a6bd8c";c.lineWidth=.009;c.fill();c.stroke();
    }
    c.rotate(-p.angle);
    c.translate(.013*p.sway,-rise*.104);
    for(let j=0;j<(mature?3:2);j++){
      const [n,len,w,tilt]=whorls[j];
      const bloom=ease(p.open-.105*j)*(1-.56*p.dry);
      const length=len*(.33+.67*bloom)*Math.cos(tilt*.65);
      const fill=c.createLinearGradient(0,0,0,length);
      fill.addColorStop(0,p.dry>.5?"#aa785c":"#88a69d");
      fill.addColorStop(.64,p.dry>.5?"#e7c5a0":"#fffbed");
      fill.addColorStop(1,"#eba4a4");
      for(let k=0;k<n;k++){
        c.save();c.rotate(k*tau/n+.45*j+p.angle);
        c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(-w,.21*length,-w*1.51,.63*length,0,length);
        c.bezierCurveTo(w*1.4,.62*length,w,.29*length,0,0);
        c.fillStyle=fill;c.fill();c.strokeStyle="#fff7edcc";c.lineWidth=.011;c.stroke();
        c.restore();
      }
    }
    if(p.open>.51)for(let k=0;k<13;k++){
      const a=k*2.4,r=.025*Math.sqrt(k);
      c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r,.017,0,tau);
      c.fillStyle=k%2?"#cd832e":"#f6c45c";c.fill();
    }
  }

  function batches(T,room,spray){
    const needles=new T.CanvasTexture(spray);
    const material=new T.ShaderMaterial({
      vertexShader:plantVertex,fragmentShader:plantInk,uniforms:{needles:{value:needles}},
      side:T.DoubleSide,stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp
    });
    const wet=new T.ShaderMaterial({vertexShader:rootVertex,fragmentShader:rootInk,
      transparent:true,depthWrite:false});
    const plane=new T.PlaneGeometry(1.26,1.26);
    plane.rotateX(-Math.PI/2);
    const states=new T.InstancedBufferAttribute(new Float32Array(81*4),4);
    states.setUsage(T.DynamicDrawUsage);
    function batch(g,m,capacity){
      g.setAttribute("sprout",states);
      const obj=new T.InstancedMesh(g,m,capacity);
      obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
      obj.frustumCulled=obj.visible=false;
      room.add(obj);return obj;
    }
    const shadow=batch(plane,wet,81);
    shadow.renderOrder=4;
    const plants=[false,true].map(b=>[batch(sculpture(T,b,false),material,81),batch(sculpture(T,b,true),material,2)]);
    let visible;
    const stamp=new T.Object3D();
    return (list,count,white,mature)=>{
      if(visible)visible.visible=false;
      shadow.visible=count>0;
      if(!count)return;
      visible=plants[+white][+mature];
      visible.visible=true;
      visible.count=shadow.count=count;
      for(let i=0;i<count;i++){
        const p=list[i];
        stamp.position.set(p.x,.017,p.z);
        stamp.rotation.y=p.angle;
        stamp.scale.set(p.width,p.height,p.width);
        stamp.updateMatrix();
        visible.setMatrixAt(i,stamp.matrix);
        shadow.setMatrixAt(i,stamp.matrix);
        states.setXYZW(i,p.open,p.dry,p.sway,p.phase);
      }
      states.needsUpdate=true;
      visible.instanceMatrix.needsUpdate=true;
      shadow.instanceMatrix.needsUpdate=true;
    };
  }

  function garden(T,room,xOf,zOf,webgl){
    const spray=needles();
    const draw=webgl?batches(T,room,spray):null;
    const seeds=new Map(),list=[];
    let count=0,frame=0,white=false,mature=false;
    function update(air,isWhite,alive,clock,scale,dry,rush,motion,bloomAt,yielding){
      frame++;white=isWhite;mature=alive;count=0;
      const pulse=air.length===2&&!alive?3.65:1.67;
      for(let i=0;i<air.length;i++){
        const at=air[i];
        if(!seeds.has(at)){
          const x=xOf(at),z=zOf(at);
          seeds.set(at,{x,z,seed:((x+4)*13+(z+4)*7+3)%23/23});
        }
        const p=seeds.get(at);
        if(p.frame!==frame-1||p.white!==white||p.alive!==alive){
          p.start=alive&&bloomAt>=0&&clock-bloomAt<1.5?bloomAt:clock;
          p.white=white;p.alive=alive;
        }
        p.frame=frame;
        const age=motion?clock-p.start-(alive?.13*i:.022*(i%4)):10;
        const wave=clock*pulse+tau*p.seed;
        p.open=clamp(age/(alive?1.01:.54));
        p.sway=motion?Math.sin(wave):0;
        p.phase=(clock*.53+p.seed)%1;
        p.angle=white?tau*p.seed:(alive?(i?Math.PI-.24:.14):(p.seed-.5)*1.58);
        p.dry=dry;
        const size=alive?1.04:(white?.85:.874)+p.seed*.087;
        p.width=scale*size*ease(age/.39)*(1-.15*dry+.11*rush)*(1-(yielding?.(p.x,p.z)||0));
        p.height=p.width*(white?1:alive?1.31:1.04+p.seed*.19)*(1+.03*p.sway+.18*rush);
        list[count++]=p;
      }
      draw?.(list,count,white,mature);
    }
    function fallback(c,project,pitch){
      for(let i=0;i<count;i++){
        const p=list[i];
        if(p.width<=0)continue;
        const [x,y]=project(p.x,.032,p.z),[rx,ry]=project(p.x+1,.032,p.z);
        const size=Math.hypot(rx-x,ry-y)*p.width;
        c.save();c.translate(x,y);
        c.scale(size,size*Math.max(.52,Math.sin(pitch)));
        const ink=c.createRadialGradient(0,0,0,0,0,.45);
        ink.addColorStop(0,"#041e1cdd");ink.addColorStop(1,"#03141400");
        c.fillStyle=ink;c.fillRect(-.46,-.46,.92,.92);
        c.beginPath();c.arc(0,0,.29+p.phase*.27,-1.5,1.9);
        c.strokeStyle="rgba(236,249,225,"+(.48*ease(p.phase/.18)*(1-p.phase))+")";c.lineWidth=.021;c.stroke();
        const rise=p.height/p.width*Math.cos(pitch)/Math.max(.52,Math.sin(pitch));
        if(white)paintLotus(c,p,rise,mature);
        else paintPine(c,p,rise,mature,spray);
        c.restore();
      }
    }
    return {update,fallback};
  }

  // Cached dry brush. A narrow paper edge keeps the ink distinct over dark water.
  function brush(compact=false){
    const c=sheet(160);
    c.translate(80,80);
    const stroke=new Path2D("M-74 16 Q-42 4 -13 -7 Q23 -22 51 -28 L47 -23 L64 -25 L59 -19 L72 -15 Q67 -4 67 3 Q29 3 2 10 L-28 20 L-12 12 L-60 26 L-37 16 L-65 21 L-44 12 Z");
    c.lineJoin="round";
    c.strokeStyle="#181911d9";c.lineWidth=compact?29:18;c.stroke(stroke);
    c.strokeStyle="#ffedbd";c.lineWidth=compact?19:10;c.stroke(stroke);
    const ink=c.createLinearGradient(-70,0,52,0);
    ink.addColorStop(0,"#5c5947");ink.addColorStop(.42,"#13282a");ink.addColorStop(1,"#090e16");
    c.fillStyle=ink;c.fill(stroke);
    for(let i=0;i<8;i+=compact?3:1){
      c.beginPath();c.moveTo(-64+i*4,16-i*1.49);
      c.quadraticCurveTo(-16,4-i*2,27+Math.sin(17*i)*31,-3-i*1.8);
      c.lineWidth=i===5?4.8:1.8;c.strokeStyle=i%3?"#fff2ceb0":"#10181adc";c.stroke();
    }
    return c.canvas;
  }
  // A single willow leaf on the water. The bent midrib separates two
  // differently lit planes and is still legible on a phone.
  function leaf(){
    const c=sheet(160);
    const edge=new Path2D("M23 99 C38 51 70 32 112 42 Q135 46 153 32 Q132 48 123 66 C103 106 66 118 23 99Z");
    const spine=new Path2D("M7 116 Q23 104 40 91 C70 67 106 81 148 36");
    c.lineCap="round";c.lineJoin="round";
    c.shadowColor="#041617";c.shadowBlur=7;c.shadowOffsetY=5;
    c.strokeStyle="#142321";c.lineWidth=10;c.stroke(spine);c.stroke(edge);
    c.shadowColor="transparent";
    const shade=c.createLinearGradient(20,115,132,34);
    shade.addColorStop(0,"#c08326");shade.addColorStop(.38,"#f5c54f");
    shade.addColorStop(.8,"#ffdf75");shade.addColorStop(1,"#ffffce");
    c.strokeStyle="#fff3b5";c.lineWidth=4;c.stroke(edge);c.fillStyle=shade;c.fill(edge);
    c.save();c.clip(edge);
    c.beginPath();c.moveTo(19,103);c.bezierCurveTo(74,62,104,83,151,34);
    c.lineTo(137,119);c.lineTo(18,115);c.fillStyle="#975012b8";c.fill();
    for(let i=0;i<10;i++){
      const x=28+10*i,y=101-5.49*i+Math.sin(.57*i)*-5;
      c.lineWidth=i%2?1.9:1.1;
      c.strokeStyle=i%2?"#fff7afaa":"#a45e226f";
      c.beginPath();c.moveTo(x+10,y-45);c.quadraticCurveTo(x+3,y-14,x,y);
      c.quadraticCurveTo(x+5,y+3,x+33,y+7);c.stroke();
    }
    c.restore();
    c.strokeStyle="#774218";c.lineWidth=6.2;c.stroke(spine);
    c.translate(0,-2);c.strokeStyle="#fff9c8";c.lineWidth=4;c.stroke(spine);
    return c.canvas;
  }

  // A cut 死 seal. Draw the strokes once without depending on installed fonts.
  function seal(white){
    const c=sheet(128);
    const block=new Path2D("M9 8 L48 6 56 8 114 7 Q121 8 120 17 L122 79 120 85 121 114 Q120 122 110 121 L69 120 63 122 11 120 Q6 120 7 108 L8 48 6 36Z");
    const glyph=new Path2D("M22 28 Q63 27 105 26 M48 28 Q44 49 22 67 M39 49 L61 48 Q57 83 25 103 M34 66 L48 79 M75 40 L74 90 Q73 101 84 101 L99 101 Q107 100 107 84 M101 48 Q91 61 75 67");
    const ink=c.createLinearGradient(14,4,90,118);
    ink.addColorStop(0,white?"#305556":"#fff0bf");
    ink.addColorStop(.55,white?"#142e32":"#e7c98e");
    ink.addColorStop(1,white?"#192e2c":"#f5e8c2");
    c.strokeStyle=white?"#f6dfab":"#16282a";c.lineWidth=6;c.stroke(block);
    c.fillStyle=ink;c.fill(block);
    c.strokeStyle=white?"#ffe9b1":"#172a2b";
    c.lineJoin="round";c.lineCap="square";c.lineWidth=10.2;c.stroke(glyph);
    c.lineWidth=3.3;c.strokeRect(14,14,100,100);
    c.globalCompositeOperation="destination-out";
    for(let j=1;j<=112;j++){
      const x=(j*47)%113+7,y=(j*j*19)%109+9;
      c.globalAlpha=j%6 ? .28 : .74;
      c.fillRect(x,y,1+j%4,1+j%3);
    }
    return c.canvas;
  }
  root.QiArt={inlay,garden,brush,leaf,seal};
})(globalThis);
