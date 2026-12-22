/* A single camera and one pair of skinned fish are shared across all three scenes.
   The board below the water, its territory texture and both paths come from the final score. */
window.createFlight=function createFlight(env){
  "use strict";
  let gl=env.gl,canvas=gl?.domElement||env.canvas;
  const {T,cam,mesh,v3,clamp,tau,squash,mix,curves,backbone,pi,ground,garden,stoneMaterial,stoneShader,arenaPieces,insight,time,surge,noiseMap,seed,project,skinPoint,haze,fraction,circle,carpPair,warpPart,brushCarp,bitmap,stroke,abc,oval,xOf,zOf,Go,pond:home,streak:beam,dust:fibres,dpr:pixelRatio}=env;
  const pond=new T.Scene(),washPass=new T.Scene(),points=Go.points,stillMode=false;
  const mouths=[new T.Vector2(-2,0),new T.Vector2(2,0)];
  let waterGates=[],echoCells=[],activeBoard={},lastPlay="E5",winner="B";
  let filmTime=0,boardWidth=0,boardHeight=0,yaw=0,pitch=0;
  const accentsFor=s=>s==="B"?["#eebb61","#ffdc91","#fff1c9"]:["#67f1eb","#9efdf6","#fffdf9"];
  const palette=()=>accentsFor(winner);

  function setPosition(record,area){
    activeBoard=area.board;winner=area.winner;
    const alive=[...record].reverse().filter(m=>m.p && activeBoard[m.p]===m.side);
    lastPlay=alive[0]?.p||"E5";
    const used=new Set();
    waterGates=["B","W"].map((side,i)=>{
      const m=alive.find(s=>s.side===side);
      const chain=Go.connected(activeBoard,m?.p);
      const free=points.filter(p=>!activeBoard[p]);
      // When both groups share their last liberty, let both fish return there.
      const options=chain.air.length?chain.air:free;
      const priority=p=>{
        const touch=Go.adjacent(p).filter(n=>chain.stones.includes(n)).length;
        return (used.has(p)?40:0)+(area.owner[p]===side?0:2)
              +Math.hypot(xOf(p)-(i?1.8:-1.8),zOf(p))-.42*touch;
      };
      const p=options.sort((a,b)=>priority(a)-priority(b))[0]||"E5";
      const x=xOf(p),z=zOf(p);
      mouths[i].set(x,z);used.add(p);
      return {p,x,z,chain,side,at:land+lagTime*i};
    });
    echoCells=area.wave.map(({p,side,stone})=>{
      const gate=waterGates[+(side==="W")],x=xOf(p),z=zOf(p);
      return {p,x,z,stone,side,gate,at:gate.at+Math.hypot(x-gate.x,z-gate.z)/6.82};
    });
    refreshPaths();copyPosition();
    return waterGates;
  }
  function mount(airborne){
    for(const fish of carpPair){
      for(const part of fish.parts){
        (airborne?pond:home).add(part.object);
        part.object.visible=true;
      }
      fish.uniforms.harvest.value=airborne?.44:0;
      fish.uniforms.charge.value=airborne?.16:0;
      fish.uniforms.fade.value=1;
    }
  }
  function kick(t,start,span){
    const p=(t-start)/span;
    return p<0||p>1?0:Math.exp(-3.63*p)*(1-p);
  }
  const launchDuration=3.85,crest=2.008,releaseAt=1.64,land=2.83,lagTime=.123;
  const peak=6.71,lakeY=0;
  function pathPoint(t,white,out=v3()){
    const sign=white?1:-1;
    const home=mouths[+white];
    const f=clamp((t-releaseAt)/(crest-releaseAt));
    let y;
    if(t<releaseAt)y=t*peak/(releaseAt+(crest-releaseAt)/2);
    else if(t<crest)y=peak-.5*(1-f)**2*(crest-releaseAt)*peak/(releaseAt+(crest-releaseAt)/2);
    else y=peak*(1-((t-crest)/(land-crest))**2);
    const spin=4.23,r=1.409+.096*Math.cos((t-releaseAt)*3.81);
    const a=-1.46+(t-releaseAt)*spin+tau;
    const cubic=(a,b,c,d,u)=>{
      const v=1-u;
      return a*v*v*v+3*b*u*v*v+3*c*u*u*v+d*u*u*u;
    };
    let x,z;
    if(t<.9){
      const u=clamp((t-.10)/.80),q=squash(u),theta=(tau-1.46+(.9-releaseAt)*spin)*u*u;
      const dist=mix(Math.hypot(home.x,home.y),r,q);
      const turn=theta+(1-q)*Math.atan2(home.y*sign,home.x*sign);
      x=dist*Math.cos(turn);z=dist*Math.sin(turn);
    }else if(t<=releaseAt){
      x=r*Math.cos(a);z=r*Math.sin(a);
    }else if(t<=crest){
      x=cubic(.1664,.942,1.534,1.949,f);
      z=cubic(-1.496,-1.41,-1.096,-.80,f);
    }else{
      const e=(t-crest)/(land-crest);
      const hx=home.x*sign,hz=home.y*sign;
      x=cubic(1.949,2.876,hx+.241,hx,e);
      z=cubic(-.80,-.139,hz,hz,e);
    }
    return out.set(sign*x,y,sign*z);
  }
  const pathCount=1440,rangeStart=-1.02,stepTime=1/300;
  const cords=Array.from({length:2},()=>({
    pts:Array.from({length:pathCount},()=>v3()),dist:new Float32Array(pathCount)
  }));
  function traceFlights(){
    for(const [id,{pts,dist}] of cords.entries()){
      for(let i=0;i<pathCount;i++){
        const p=pathPoint(rangeStart+stepTime*i,!!id,pts[i]);
        if(i>0)dist[i]=dist[i-1]+p.distanceTo(pts[i-1]);
      }
    }
  }
  const flightTime=(sec,white)=>sec-(white?lagTime:0);
  function distanceOnCurve(t,id){
    const k=clamp((t-rangeStart)/stepTime,0,pathCount-1.01),i=Math.floor(k);
    const data=cords[id].dist;
    return mix(data[i],data[i+1],k-i);
  }
  function atLength(len,id,out){
    const {pts,dist}=cords[id];
    let i=0,j=pathCount-1;
    while(i<j-1){
      const k=(i+j)>>1;
      if(dist[k]>len)j=k;else i=k;
    }
    const f=clamp((len-dist[i])/(dist[j]-dist[i]||1));
    return out.lerpVectors(pts[i],pts[j],f);
  }
  const trailPoint=v3(0,0,0),chin=v3(0,0,0),chest=v3(0,0,0);
  function routeForCarp(t,white){
    const id=white?1:0,local=flightTime(t,white);
    const swim=curves(.04,.54,local);
    const size=1.139;
    const beat=local*8.96+(white?.73:0);
    const opacity=curves(-.04,.055,local)*(1-curves(land+.19,land+.264,local));
    const head=distanceOnCurve(local,id);
    atLength(head,id,chin);atLength(head-1.72,id,chest);
    for(let i=0;i<backbone.length;i++){
      const u=(i-7)/120;
      const b=backbone[i];
      const p=atLength(head-2.223*size*u,id,trailPoint);
      const k=2.223*size*u/1.72;
      if(k>0&&k<1){
        const rigidity=Math.sin(k*pi)*(.161+.39*curves(1.76,2.19,local)*(1-curves(2.4,2.82,local)));
        p.x+=rigidity*(mix(chin.x,chest.x,k)-p.x);
        p.y+=rigidity*(mix(chin.y,chest.y,k)-p.y);
        p.z+=rigidity*(mix(chin.z,chest.z,k)-p.z);
      }
      const phi=beat-5.46*u;
      const amp=.016+.147*curves(.245,.936,u)+.073*curves(.91,1.79,u);
      const wave=amp*Math.sin(phi);
      b[0]=p.x+wave*Math.cos(2.43*local);
      b[1]=p.y+.055*Math.sin(beat*.78-u*4.23)*swim*(1-curves(2.3,2.7,local));
      b[2]=p.z+wave*Math.sin(2.43*local)+.035*Math.cos(phi);
    }
    // Transport the rib plane along the curved spine. Banking into the
    // helix leaves the back visible as each head crests and pitches down.
    for(let i=1;i<backbone.length-1;i++){
      const b=backbone[i],p=backbone[i-1],q=backbone[i+1],v=(i-7)/120;
      let x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2];
      const f=1/(Math.hypot(x,y,z)||1);
      x*=f;y*=f;z*=f;
      const flat=Math.max(.0001,Math.hypot(x,z));
      let rx=-z/flat,rz=x/flat;
      let vx=-y*rz,vy=flat,vz=y*rx;
      if(i>1){
        const r=p[3]*x+p[4]*y+p[5]*z;
        rx=p[3]-x*r;const ry=p[4]-y*r;rz=p[5]-z*r;
        const len=1/(Math.hypot(rx,ry,rz)||1);
        rx*=len;rz*=len;const normY=ry*len;
        const nx=normY*z-rz*y,ny=rz*x-rx*z,nz=rx*y-normY*x;
        const cx=cam.position.x-b[0],cy=cam.position.y-b[1],cz=cam.position.z-b[2];
        const dotR=cx*rx+cy*normY+cz*rz,dotN=cx*nx+cy*ny+cz*nz;
        const level=curves(0,4.24,Math.hypot(dotR,dotN));
        const adjust=clamp(-Math.atan2(dotR,dotN)+.166*Math.sin(beat*.61-2.07*v),-.78,.78)*level*.064;
        const co=size*Math.cos(adjust),si=size*Math.sin(adjust);
        b[3]=rx*co+nx*si;b[4]=normY*co+ny*si;b[5]=rz*co+nz*si;
        b[6]=nx*co-rx*si;b[7]=ny*co-normY*si;b[8]=nz*co-rz*si;
      }else{
        const cx=Math.sin(yaw)*Math.cos(pitch),cy=Math.sin(pitch),cz=Math.cos(yaw)*Math.cos(pitch);
        const roll=Math.atan2(-(rx*cx+rz*cz),vx*cx+vy*cy+vz*cz)+.24*Math.sin(beat*.58);
        const co=Math.cos(roll)*size,si=Math.sin(roll)*size;
        b[3]=co*rx+si*vx;b[4]=si*vy;b[5]=co*rz+si*vz;
        b[6]=co*vx-si*rx;b[7]=co*vy;b[8]=co*vz-si*rz;
      }
      b[9]=x*size;b[10]=y*size;b[11]=z*size;
    }
    return {size,opacity,beat,white,head,local};
  }
  const poolClock={value:0},lensScale={value:1},reflectionSize={value:new T.Vector2(1,1)};
  const reflectionBuffer=gl?new T.WebGLRenderTarget(384,256,{depthBuffer:true}):null;
  const surfaceMemory={value:0};
  const poolMaterial={poolClock,lensScale,gateBlack:{value:mouths[0]},gateWhite:{value:mouths[1]},surfaceMemory};
  function poolMesh(geo,vs,fs,options={},extra={}){
    const mat=new T.ShaderMaterial({
      uniforms:{...poolMaterial,...extra},vertexShader:vs,fragmentShader:fs,
      side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,...options
    });
    const object=mesh(geo,mat,pond);object.frustumCulled=false;
    return object;
  }
  const submerged=new T.PlaneGeometry(44,36,208,172);
  submerged.rotateX(-pi/2);submerged.translate(0,0,-10);
  const waveMath=`
    uniform float poolClock;
    uniform vec2 gateBlack,gateWhite;
    uniform float surfaceMemory;
    float sq(float n){return n*n;}
    float surf(vec2 pos, vec2 center, float time){
      if(time<=0.)return 0.;
      float r=distance(pos,center);
      float front=r-time*6.82;
      float ring=(.21*sin(front*7.1)+.125*cos(13.42*front))*exp(-1.54*abs(front));
      float crater=-.28*exp(-r*r*2.38)*cos(time*13.7)*exp(-4.2*time);
      return (ring+crater)*smoothstep(0.,.064,time)*exp(-time*2.33);
    }
    float surfaceY(vec2 pos){
      float l=surf(pos,gateBlack,poolClock-2.83);
      float r=surf(pos,gateWhite,poolClock-2.953);
      float q=length(pos);
      float w=.024*sin(q*6.21-poolClock*9.)+.022*sin(pos.x*3.75+pos.y*2.46+poolClock*2.8);
      w+=.014*sin(5.31*pos.x-4.67*pos.y+poolClock*1.43);
      w+=.027*cos(q*6.-4.*poolClock)*exp(-.55*poolClock);
      return (w+l+r)*(1.-.67*surfaceMemory);
    }
  `;
  // Render the very same terrain, coordinate lettering and star points
  // as in the count. Every effect stays in the board's coordinate space.
  const shallows=new T.Scene();
  const shore=garden.clone();
  shallows.add(ground.clone(),shore);
  const seabed=gl?new T.WebGLRenderTarget(384,256,{depthBuffer:true}):null;
  const censusBytes=new Uint8Array(9*9*4);
  const census=new T.DataTexture(censusBytes,9,9,T.RGBAFormat);
  census.magFilter=census.minFilter=T.NearestFilter;
  census.flipY=false;
  const sunken=new T.Group(),pebbles=[];
  pond.add(sunken);
  // Keep one shader resident even on an empty board. Reuse stone instances on replay.
  const stonePool=[];
  function submergedStone(geometry){
    const wat=stoneMaterial(false);
    wat.uniforms.visibleBoard=surfaceMemory;
    wat.fragmentShader="uniform float visibleBoard;"+stoneShader.replace("vec4(paint,1.)","vec4(mix(vec3(.052,.203,.232),paint,smoothstep(.26,.935,visibleBoard)),1.)");
    const body=mesh(geometry,wat,sunken);body.visible=false;
    stonePool.push(body);return body;
  }
  if(gl)submergedStone(arenaPieces.get("E5").body.geometry);
  function copyPosition(){
    for(const {body}of pebbles)body.visible=false;
    pebbles.length=0;censusBytes.fill(0);
    const map=new Map(echoCells.map(cell=>[cell.p,cell]));
    for(const [i,p]of points.entries()){
      const cell=map.get(p);
      if(cell){
        censusBytes[4*i]=cell.side==="W"?255:0;
        censusBytes[4*i+1]=cell.stone?255:0;
        censusBytes[4*i+2]=p===lastPlay?255:0;
        censusBytes[4*i+3]=255;
      }
      if(!activeBoard[p])continue;
      const source=arenaPieces.get(p).body,white=activeBoard[p]==="W";
      const body=stonePool[pebbles.length]||submergedStone(source.geometry);
      body.geometry=source.geometry;body.visible=true;
      const u=body.material.uniforms;
      u.white.value=white?1:0;
      u.ornament.value=source.material.uniforms.ornament.value;
      u.glow.value.setHex(white?0x66f5f0:0xffb745);
      body.position.set(source.position.x,.19,source.position.z);
      pebbles.push({cell,body});
    }
    census.needsUpdate=true;
  }
  function echoStrength(t,cell){
    const age=t-cell.at;
    return .64*curves(-.104,.012,age)*(1-curves(.02,.26,age))+.13*curves(-.03,.067,age);
  }
  function prepareReturn(t){
    const incoming=curves(2.435,2.805,t);
    const leaving=1-curves(.18,.805,t);
    const show=surfaceMemory.value=Math.max(incoming,leaving);
    sunken.visible=show>.015;
    if(!sunken.visible)return;
    insight.value=.41+.45*(1-curves(3.3,3.827,t))*curves(.02,.32,t);
    time.value=2+filmTime*1.34;
    
    surge.value=1;
    for(const {body,cell}of pebbles){
      const emergence=curves(.025,.87,show);
      const glint=echoStrength(t,cell);
      const y=mix(-.268,.19,emergence);
      body.position.y=y+.057*glint;
      body.material.uniforms.heat.value=.095+glint*(cell.side==="B"?1.35:.62);
    }
    if(!gl)return;
    if(seabed.width!==canvas.width||seabed.height!==canvas.height)seabed.setSize(canvas.width,canvas.height);
    gl.autoClear=true;gl.setRenderTarget(seabed);
    gl.render(shallows,cam);
    gl.setRenderTarget(null);
  }
  const lake=poolMesh(submerged,waveMath+`
      varying vec3 world;
      void main(){
        world=position;
        world.y=surfaceY(position.xz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,waveMath+`
      varying vec3 world;
      uniform sampler2D noisePattern,reflection,positionView,cellOwners;
      uniform vec2 screen;
      float crest(vec2 p,vec2 origin,float age,float m){
        if(age<=0.)return 0.;
        float r=distance(p,origin),d=r-6.82*age+.033*m;
        float s=exp(-23.*abs(d))+.48*exp(-15.*abs(d+.249))+.30*exp(-14.*abs(d+.773));
        return s*exp(-.99*age)*smoothstep(.0,.043,age);
      }
      void main(){
        vec2 p=world.xz;
        float t=poolClock;
        float radius=length(p);
        vec2 first=texture2D(noisePattern,p*.073+vec2(t*.026,-t*.061)).rg-.5;
        vec2 rip=texture2D(noisePattern,p*.316+.23*first+vec2(0.,t*.071)).gb-.5;
        float lace=texture2D(noisePattern,.75*p+first*.29+t*.163).r;
        vec3 n=normalize(vec3(surfaceY(p-.031*vec2(1,0))-surfaceY(p+.031*vec2(1,0)),.062,
                    surfaceY(p-.031*vec2(0,1))-surfaceY(p+.031*vec2(0,1))));
        n.xz+=.132*first+.156*rip;
        n=normalize(n);
        vec3 eye=normalize(cameraPosition-world);
        vec3 ref=reflect(-eye,n);
        float glancing=pow(max(0.,1.-abs(dot(n,eye))),2.);
        float ripple=sin(6.28*radius-8.*t+4.*rip.x);
        vec3 shallow=vec3(.035,.335,.349),deep=vec3(.005,.069,.135);
        vec3 col=mix(deep,shallow,clamp(.29+.8*first.x+.73*n.z+.24*ripple,0.,1.));
        col+=vec3(.04,.112,.142)*glancing;
        float glimmer=exp(-4.8*abs(ref.x+.12*n.x));
        float lit=smoothstep(.13,.54,ref.y+first.y*.12)*glimmer;
        col+=vec3(.16,.37,.49)*lit*.41;
        col+=vec3(.78,.85,.76)*glimmer*pow(clamp(.33+ref.y+.37*rip.x,0.,1.),12.)*.43;
        float h=smoothstep(.37,.8,lace+first.g);
        col+=vec3(.15,.43,.46)*pow(h,6.)*glancing;
        float sun=exp(-1.22*abs(p.x-gateBlack.x+.62*rip.x));
        float sky=exp(-1.22*abs(p.x-gateWhite.x-.65*rip.y));
        col+=(sun*vec3(.995,.533,.131)+sky*vec3(.055,.71,.75))*
          (.058+.147*glancing+.46*pow(max(0.,h),10.));
        float fadeOnEntry=smoothstep(2.39,2.97,t);
        col*=.86-.47*fadeOnEntry;
        col+=vec3(.012,.035,.053);
        vec4 echo=texture2D(reflection,clamp(gl_FragCoord.xy/screen+.019*n.xz+.023*rip,.002,.998));
        col+=echo.rgb*(.324+.31*glancing)*(1.-.43*fadeOnEntry);
        // The reflection remains in register with real terrain and pieces.
        vec2 pixel=gl_FragCoord.xy/screen;
        vec4 memory=texture2D(positionView,pixel);
        float edge=max(abs(p.x),abs(p.y));
        float bank=1.-smoothstep(4.52,4.82,edge);
        float quiet=max(1.-smoothstep(0.,.42,t),smoothstep(3.26,3.79,t));
        float wash=mix(.503,.94,quiet);
        vec3 beach=memory.rgb*mix(vec3(.74,.89,.96),vec3(1.),quiet);
        col=mix(col,beach,surfaceMemory*memory.a*mix(.74,wash,bank));
        vec2 cell=floor(p+.5),q=p-cell;
        float sqDist=max(abs(q.x),abs(q.y));
        float aa=clamp(.66*fwidth(p.x)+.48*fwidth(p.y),.005,.058);
        float board=1.-smoothstep(4.485,4.49,edge);
        vec4 info=texture2D(cellOwners,(cell+4.5)/9.);
        vec2 origin=mix(gateBlack,gateWhite,info.r);
        float age=t-2.83-.123*info.r-distance(cell,origin)/6.82;
        float pass=smoothstep(-.064,.018,age)*(1.-smoothstep(.026,.219,age));
        vec3 tint=mix(vec3(1.,.665,.228),vec3(.26,.956,.94),info.r);
        float ruled=min(abs(q.x),abs(q.y));
        float ink=(1.-smoothstep(.006,.014+aa,ruled))*(1.-smoothstep(4.01,4.046,edge));
        float boundary=1.-smoothstep(.0,.017+aa,abs(edge-4.518));
        float star=min(length(p),length(abs(p)-vec2(2.)));
        ink=max(ink,1.-smoothstep(.055,.087+aa,star));
        vec3 filigree=vec3(1.,.856,.596);
        float amount=surfaceMemory*board*info.a;
        col+=filigree*(.44*ink+.62*boundary)*surfaceMemory*(1.-.93*quiet);
        col*=1.-.78*amount*info.g*(1.-smoothstep(.36,.58,length(q-.038)));
        col+=tint*.14*pass*amount;
        col+=amount*info.g*tint*(.088+.74*pass)*(1.-smoothstep(.0,.051+aa,abs(length(q)-.436)));
        float target=max(0.,1.-smoothstep(.14,.23,distance(cell,origin)));
        float ahead=max((1.-smoothstep(.22,.57,t)),smoothstep(2.42,2.63,t)*(1.-smoothstep(2.84,2.96,t)));
        float halo=1.-smoothstep(.012,.033+aa,abs(length(q)-(.3+.067*sin(t*23.))));
        col+=amount*ahead*target*tint*(.85*halo+.31*exp(-dot(q,q)*13.));
        float territory=max(1.-smoothstep(.018,.285,t),smoothstep(.015,.098,age));
        float symbol=1.-smoothstep(.158,.176+aa,sqDist);
        float trim=1.-smoothstep(.113,.125+aa,sqDist);
        vec3 outer=mix(vec3(1.,.795,.39),vec3(.072,.444,.416),info.r);
        vec3 core=mix(vec3(.06,.12,.15),vec3(1.,.996,.9),info.r);
        float owned=territory*amount*(1.-info.g);
        col+=tint*(.15+.64*pass)*owned*exp(-dot(q,q)*10.);
        col=mix(col,mix(outer,core,trim),owned*symbol);
        float left=crest(p,gateBlack,t-2.83,lace+first.y);
        float right=crest(p,gateWhite,t-2.953,lace+first.x);
        col+=(left*vec3(1.12,.87,.41)+right*vec3(.43,1.,1.2))*(1.36+.56*h)*(1.-.68*quiet);
        float back=1.-smoothstep(-23.,-8.,p.y);
        col=mix(col,vec3(.072,.225,.282),back*.92);
        gl_FragColor=vec4(col,1.);
      }`,{transparent:false,depthWrite:true},{noisePattern:{value:noiseMap},reflection:{value:reflectionBuffer?.texture||null},screen:reflectionSize,
          positionView:{value:seabed?.texture||null},cellOwners:{value:census}});
  const threadVS=`
    attribute vec3 river;
    varying vec3 data;
    varying float altitude;
    void main(){
      data=river;altitude=position.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const threadFS=`
    varying vec3 data;
    varying float altitude;
    uniform float poolClock,pearl;
    void main(){
      float u=data.x,v=data.y,j=data.z;
      float silk=abs(v);
      float hot=1.-smoothstep(.01,.54,silk);
      float glint=.5+.5*cos(42.*u-j*6.5+poolClock*9.6);
      vec3 metal=mix(vec3(1.,.441,.079),vec3(.071,.788,.93),pearl);
      vec3 ice=mix(vec3(1.,.907,.506),vec3(.695,1.,1.),pearl);
      float fine=step(1.,j);
      float body=pow(1.-silk,1.65);
      float pulse=.89+.11*cos(39.*u-poolClock*10.4+j);
      float opacity=mix(.53*body,.171*body+.49*hot,fine);
      float high=pow(clamp(1.-u,0.,1.),.63)*smoothstep(.012,.168,u);
      vec3 c=mix(metal,ice,clamp(.08+.78*hot*fine+.156*glint,0.,1.));
      gl_FragColor=vec4(c,opacity*high*pulse*smoothstep(-.03,.128,altitude)*(1.-smoothstep(2.75,3.2,poolClock)));
    }`;
  function waterSilk(white){
    const count=15,N=135,index=[],positions=[],coords=[];
    const geo=new T.BufferGeometry();
    for(let j=0;j<count;j++)for(let i=0;i<=N;i++){
      const base=positions.length/3;
      for(const s of [-1,1]){positions.push(0,0,0);coords.push(i/N,s,j);}
      if(i<N)index.push(base,base+1,base+2,base+1,base+3,base+2);
    }
    const pos=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute("position",pos);geo.setAttribute("river",new T.Float32BufferAttribute(coords,3));geo.setIndex(index);
    const ribbon=poolMesh(geo,threadVS,threadFS,{blending:T.AdditiveBlending},{pearl:{value:white?1:0}});
    ribbon.renderOrder=6.5;
    const path=Array.from({length:N+1},()=>v3(0,0,0));
    const viewDir=v3(0,0,0),perp=v3(0,0,0),normal=v3(0,0,0);
    function update(t){
      ribbon.visible=t<3.202;
      const id=white?1:0,local=flightTime(t,white);
      const lead=distanceOnCurve(local,id)-2.02;
      const skirt=12.85+3*curves(1.98,2.7,t);
      for(let i=0;i<=N;i++)atLength(lead-skirt*i/N,id,path[i]);
      for(let i=0;i<=N;i++){
        const p=path[i],u=i/N,fade=Math.sin(pi*u)**.64;
        const top=path[Math.max(0,i-1)],bottom=path[Math.min(N,i+1)];
        viewDir.subVectors(cam.position,p).normalize();
        perp.subVectors(top,bottom).cross(viewDir).normalize();
        normal.crossVectors(perp,viewDir);
        for(let j=0;j<count;j++){
          const width=(j===0?.512:j<4?.079:.015+.021*(.5+.5*Math.cos(j*93)))*(.64+.43*fade);
          const a=u*13.41-j*2.39-t*2.87+.58*Math.sin(13.58*u-t*2.93+j*.39)+.31*Math.cos(36.37*u+t*3.53+j*1.81);
          const spread=(.115+.25*fade)*(j===0?.41:.81+.21*Math.sin(j*8.9)+.234*Math.sin(32.77*u+j*.96+t*3.04));
          const dy=.146*u;
          for(const s of [-1,1]){
            const q=spread*Math.sin(a)+width*s;
            const h=spread*Math.cos(a);
            pos.setXYZ(2*(j*(N+1)+i)+(s===1?1:0),
              p.x+q*perp.x+h*normal.x,p.y+q*perp.y+h*normal.y-dy,p.z+q*perp.z+h*normal.z);
          }
        }
      }
      pos.needsUpdate=true;
    }
    return {update,path};
  }
  const streamers=[waterSilk(false),waterSilk(true)];
  // Expanding water sheets roll outward, then fold back under gravity.
  // The spray is seeded per impact so the timeline is reversible.
  const splashSites=[];
  for(let i=0;i<4;i++){
    const pale=i%2===1,entry=i>=2;
    const origin=pathPoint(entry?land:0,pale);
    const moment=(entry?land:0)+(pale?lagTime:0),scale=entry?1:.53;
    splashSites.push({pale,origin,moment,scale,entry});
  }
  const crestVS=`
    uniform float poolClock,eventAt,scale,pearl;
    uniform vec3 source;
    varying vec4 sheet;
    varying vec3 vWorld;
    void main(){
      float age=max(0.,poolClock-eventAt)/(0.53+0.47*scale);
      float a=6.2831853*uv.x,v=uv.y;
      float k=a+pearl*3.13+source.z*2.1;
      float surge=smoothstep(0.,.154,age)*(1.-smoothstep(.18,.674,age));
      float crown=max(.0,sin(12.*k+.83*sin(7.*a)+.8));
      float mid=sin(19.*k+.57+age*5.)+sin(46.*k+age*7.);
      float prong=pow(crown,4.)*(.43+.312*cos(7.*k+.7));
      float rim=.384+.169*mid+.179*crown+.23*cos(5.*k+age*9.)+prong*1.085;
      float rise=surge*(1.11-.22*sin(a))*rim;
      float base=.161+1.146*(1.-exp(-4.08*age));
      float radius=base+surge*(v*v*(.41+.236*rim)-.27*v)+.141*mid*v+.081*sin(21.*k-.89*v);
      vec3 p=vec3(cos(a)*radius,-.14+(rise+.09)*v+.04*cos(31.*a+3.*v)*v,sin(a)*radius);
      p.y+=.195*surge*sin(3.14159*v);
      p.xz+=.119*v*surge*vec2(sin(23.*k+8.*age),cos(15.*k-3.*v));
      vWorld=source+p*scale;
      sheet=vec4(k,v,age,surge);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(vWorld,1.);
    }`;
  const crestFS=`
    varying vec4 sheet;
    varying vec3 vWorld;
    uniform float pearl;
    uniform sampler2D noisePattern;
    void main(){
      float a=sheet.x,v=sheet.y,age=sheet.z;
      vec2 cell=vec2(a*1.114+v*.043,v*.285-age*.65);
      vec2 n=texture2D(noisePattern,cell).rg-.5;
      float filaments=texture2D(noisePattern,cell*vec2(3.9,1.18)+.14*n).r;
      float peak=sin(a*68.+9.8*n.y+5.*v-2.*age);
      float lace=sin(52.*a+9.*v-2.*age)+sin(65.*a+2.*v+age);
      float edge=smoothstep(.91,.992,v+.09*n.y);
      float glint=smoothstep(.39,.99,abs(peak))*smoothstep(.17,.62,filaments);
      float caustic=smoothstep(.32,1.6,lace);
      float rim=edge+.52*caustic+.53*glint+.32*pow(max(sin(116.*a),0.),6.);
      vec3 water=mix(vec3(.024,.151,.277),vec3(.017,.51,.64),v);
      vec3 tint=mix(vec3(1.,.675,.269),vec3(.215,.832,1.),pearl);
      water+=tint*(.15+.49*caustic+.53*edge);
      water+=vec3(.68,.854,.899)*(.71*rim+.42*glint);
      float thin=smoothstep(.09,.82,v)*smoothstep(.4,.66,age);
      float alpha=smoothstep(.0,.04,age)*(1.-smoothstep(.41,.687,age));
      alpha*=smoothstep(-.14,.125,vWorld.y)*clamp(.21+.61*rim+.23*filaments-thin,0.,.94);
      alpha*=smoothstep(.071,.359,filaments+.28*(1.-v)-.28*thin+.3*n.y);
      gl_FragColor=vec4(water,alpha);
    }`;
  const lip=new T.PlaneGeometry(1,1,310,19);
  for(const site of splashSites){
    const {moment,origin,scale,pale}=site;
    const crown=poolMesh(lip,crestVS,crestFS,{},{
      eventAt:{value:moment},source:{value:origin},scale:{value:scale},
      pearl:{value:+pale},noisePattern:{value:noiseMap}});
    crown.renderOrder=7;site.crown=crown;
  }
  const fountainSeed=seed(41007),hollows=[],sprinkles=[];
  for(const [j,site]of splashSites.entries()){
    const {entry,moment,scale,pale,origin}=site;
    for(let i=0;i<(entry?982:215);i++){
      const a=fountainSeed()*tau;
      const delay=fountainSeed()**1.93*.193;
      const focus=i%5===0,fast=i%4===0;
      const speed=(focus?1.43:2.26)+fountainSeed()**1.4*(fast?7.67:4.12);
      const lift=(focus?7.67:3.32)+fountainSeed()*(focus?4.76:6.22);
      const k=Math.cos(a),m=Math.sin(a),size=(.72+fountainSeed()**3*3.97)*scale;
      const r=.21+delay*3.34;
      const life=scale*.46+.54;
      const x=scale*r*k,z=scale*r*m;
      hollows.push(x,0,z);
      sprinkles.push({j,x,z,vx:speed*k*scale/life,vy:lift*scale/life,vz:speed*m*scale/life,g:(21.4+fountainSeed()*9.3)*scale/(life*life),size,pale,at:moment+delay*life});
    }
  }
  const glass=new T.BufferGeometry();
  const drops=(key,writer,n)=>glass.setAttribute(key,new T.Float32BufferAttribute(sprinkles.flatMap(writer),n));
  glass.setAttribute("position",new T.Float32BufferAttribute(hollows,3));
  drops("throwVector",q=>[q.vx,q.vy,q.vz,q.g],4);
  drops("birth",q=>[q.at,q.size,+q.pale],3);
  const dropMaterial=new T.ShaderMaterial({
    uniforms:poolMaterial,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 throwVector;
      attribute vec3 birth;
      uniform float poolClock,lensScale;
      uniform vec2 gateBlack,gateWhite;
      varying vec4 hue;
      varying vec2 dir;
      void main(){
        float dt=poolClock-birth.x;
        vec3 p=position+throwVector.xyz*dt;
        p.xz+=mix(gateBlack,gateWhite,birth.z);
        p.y-=.5*throwVector.w*dt*dt;
        if(dt<0.||p.y<.008){
          gl_Position=vec4(-3.,-3.,-3.,1.);gl_PointSize=0.;return;
        }
        vec3 velocity=throwVector.xyz-vec3(0.,throwVector.w*dt,0.);
        vec3 delta=mat3(modelViewMatrix)*velocity;
        dir=normalize(delta.xy+vec2(.000001));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float speed=length(delta.xy);
        float alpha=smoothstep(.0,.1,p.y)*(1.-smoothstep(.48,.84,dt));
        float bright=clamp((birth.y-.94)/1.98,0.,1.);
        gl_PointSize=max(1.42,(birth.y*1.79+speed*.856)*lensScale*13./-mv.z);
        hue=vec4(birth.z,alpha,bright,1.+speed*.203);
      }`,
    fragmentShader:`
      varying vec4 hue;
      varying vec2 dir;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;
        vec2 q=vec2(dot(p,dir),dot(p,vec2(-dir.y,dir.x))*hue.w);
        float d=length(q);
        if(d>1.)discard;
        float edge=smoothstep(.4,.76,d);
        float fleck=pow(max(0.,1.-length(q-vec2(.38,.22))),2.);
        vec3 tint=mix(vec3(1.,.784,.466),vec3(.517,.961,1.),hue.x);
        vec3 color=tint*(.54+.35*edge)+vec3(.94)*fleck;
        gl_FragColor=vec4(color,(1.-smoothstep(.29,.978,d))*(.55+.48*hue.z)*hue.y);
      }`
  });
  const airborne=new T.Points(glass,dropMaterial);
  airborne.frustumCulled=false;airborne.renderOrder=8;pond.add(airborne);
  const surfaceInk={value:null};
  const sealPlane=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D veil;varying vec2 vUv;
      void main(){gl_FragColor=texture2D(veil,vUv);}`,
    uniforms:{veil:surfaceInk},depthWrite:false,depthTest:false,transparent:true
  }),washPass);
  sealPlane.frustumCulled=false;
  function waterWake(c,pose){
    const {beat,size,white,opacity}=pose;
    const h=boardHeight;
    const halo=white?"#7fecf6":"#ffb146",tone=white?"#cdfbf2":"#ffda89";
    c.save();
    const along=(u,q,y)=>project(...skinPoint(u,q,y));
    c.lineJoin="round";c.lineCap="round";
    c.globalAlpha=opacity*.69;
    for(let j=0;j<10;j++){
      const [x,y]=along(.07+j*.12,0,-.27);
      haze(c,x+h*.012,y+h*.026,h*.109*size,h*.099*size,"#00050aeb");
    }
    c.globalCompositeOperation="lighter";
    for(let j=0;j<8;j++){
      const [x,y]=along(.11+j*.2,.066,-.14);
      haze(c,x,y,h*.155*size,h*.158*size,halo+"40");
    }
    for(const direction of [-1,1]){
      for(let ray=0;ray<6;ray++){
        const to=1.646+ray*.029;
        const px=h*.00132;
        c.beginPath();
        for(let n=0;n<=36;n++){
          const v=n/36,u=mix(1.024,to,v);
          const drape=Math.sin(beat-.43-v*3.5)*.127*v;
          const span=.103+.32*Math.sin(v*2.4)+.128*v+.031*ray*v;
          const pt=along(u,direction*span+drape,.014+.081*Math.sin(v*4.4+ray*.41+beat));
          if(n===0)c.moveTo(...pt);else c.lineTo(...pt);
        }
        c.globalAlpha=opacity*(.14+ray*.038);
        c.strokeStyle=ray%3?halo:tone;c.lineWidth=px*(ray===2?1.43:.79);c.stroke();
      }
    }
    for(let i=0;i<29;i++){
      const [v,d,a,b]=fibres[i+11],side=i%2===0?-1:1;
      const head=.57+.6*d,last=1.45+.36*v;
      const at=u=>{
        const q=side*(.064+.46*Math.sin(u*2.39+.23)*d)+.077*Math.sin(beat-u*7+a*4);
        return along(mix(head,last,u),q,-.13+.112*Math.cos(5*u+beat+d));
      };
      const grad=c.createLinearGradient(...at(0),...at(1));
      grad.addColorStop(0,halo+"00");grad.addColorStop(.46,tone+"b5");grad.addColorStop(1,halo+"00");
      c.globalAlpha=opacity*(.21+.39*b);c.strokeStyle=grad;
      c.lineWidth=Math.max(.44,h*(.001+.0024*v**6));c.beginPath();
      for(let j=0;j<=23;j++){const p=at(j/23);if(j)c.lineTo(...p);else c.moveTo(...p);}
      c.stroke();
      const u=fraction(a+.083*beat);
      const [x,y]=at(u);
      c.globalAlpha=opacity*Math.sin(pi*u)*.81;
      circle(c,x,y,(.00064+.00272*d)*h,tone);
      if(i%3===0)haze(c,x,y,.014*h,.014*h,halo+"bd");
    }
    c.restore();
  }
  function drawCarp(c,t){
    const fishPoses=[];
    for(const fish of carpPair){
      const pose=routeForCarp(t,fish.white);
      fishPoses.push(pose);
      fish.uniforms.beat.value=pose.beat;fish.uniforms.fade.value=pose.opacity;
      for(const part of fish.parts){
        part.object.visible=pose.opacity>.006;
        if(part.object.visible)warpPart(part,pose.beat);
      }
      if(pose.opacity>.006&&pose.local>.045&&pose.local<land+.025)waterWake(c,{...pose,opacity:pose.opacity*curves(.045,.43,pose.local)*(1-curves(land-.19,land+.02,pose.local))});
    }
    if(!gl){
      for(const [j,fish]of carpPair.entries())if(fishPoses[j].opacity>.006){
        const pose=fishPoses[j];
        const p=pathPoint(clamp(pose.local,0,land),fish.white);
        c.save();
        const waterline=project(p.x,0,p.z)[1];
        if(pose.local<.58||pose.local>land-.31){
          c.beginPath();c.rect(0,0,boardWidth,Math.max(0,waterline));c.clip();
        }
        brushCarp(c,fish,pose);c.restore();
      }
      return;
    }
    // Reflect the swimmers, spray and trails. The opaque surface writes
    // depth before the fish render, hiding each part as it enters the lake.
    if(lake.visible){
      lake.visible=false;sunken.visible=false;pond.scale.y=-1;
      gl.setRenderTarget(reflectionBuffer);gl.autoClear=true;
      gl.render(pond,cam);
      gl.setRenderTarget(null);pond.scale.y=1;lake.visible=true;sunken.visible=surfaceMemory.value>.015;
      reflectionSize.value.set(canvas.width,canvas.height);
    }
    let tex=surfaceInk.value;
    if(!tex||tex.image!==c.canvas||tex.userData.extent!==c.canvas.width){
      if(tex)tex.dispose();
      tex=new T.CanvasTexture(c.canvas);
      tex.userData.extent=c.canvas.width;
      tex.colorSpace=T.NoColorSpace;tex.generateMipmaps=false;
      tex.minFilter=tex.magFilter=T.LinearFilter;
      surfaceInk.value=tex;
    }
    tex.needsUpdate=true;
    gl.autoClear=false;
    gl.render(washPass,cam);
    gl.clearDepth();gl.render(pond,cam);
    gl.autoClear=true;
    c.clearRect(0,0,boardWidth,boardHeight);
  }
  function cliffsAtNight(){
    const ridge=bitmap(1620,646),c=ridge.getContext("2d",{willReadFrequently:true}),random=seed(61016);
    function shrineOnHill(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      const dark="#08212f",gold="#ffd672";
      stroke(c,0,6,0,-137,dark,2.4);
      for(const j of [0,1,2,3,4]){
        const w=36-j*3.7,b=-j*21;
        c.fillStyle=dark;c.fillRect(-w*.54,b-14,w*1.08,25);
        for(let i=-2;i<=2;i++){
          c.fillStyle=i===1?"#fff3c9":"#f9af51";c.fillRect(i*w*.188-1,b-9,2.5,6.7);
          haze(c,i*w*.188,b-8,9,12,"#ec99264f");
        }
        c.beginPath();c.moveTo(-w,b-19);c.quadraticCurveTo(-w+5,b-9,0,b-25-(j===4?13:0));
        c.quadraticCurveTo(w-5,b-9,w,b-19);c.lineTo(w*.83,b-10);c.lineTo(-w*.83,b-10);c.closePath();
        c.fillStyle=dark;c.fill();stroke(c,-w*.81,b-9,w*.85,b-9,gold,.86);
        for(const side of [-1,1]){circle(c,side*w*.82,b-7,1.73,gold);haze(c,side*w*.82,b-7,12,12,"#fcac4d7a");}
      }
      circle(c,0,-130,2.7,gold);c.restore();
    }
    const blues=["#29647b","#1b5066","#103c4f","#09283b"];
    for(let j=0;j<4;j++){
      const pts=[];let fuzz=0;
      for(let x=0;x<=1620;x+=1.5){
        const d=Math.min(1,Math.abs(x-810)/633),m=x+j*412;
        fuzz=.944*fuzz+8.82*(random()-.51);
        const wave=.558+.216*Math.sin(m*.018)+.17*Math.sin(m*.033)+.084*Math.sin(m*.062)+.047*Math.cos(m*.13);
        const peak=(61+322*d**1.61)*wave;
        const y=429+41*j-peak*(1-.064*j)+fuzz;
        pts.push([x,y]);
      }
      const fill=c.createLinearGradient(0,191,0,604);
      fill.addColorStop(.36,blues[j]);fill.addColorStop(.94,"#216176");
      c.beginPath();c.moveTo(0,640);
      for(const [x,y]of pts)c.lineTo(x,y);
      c.lineTo(1620,646);c.closePath();c.fillStyle=fill;c.fill();
      c.strokeStyle=j===0?"#b6e4e645":"#88cbcd38";c.lineWidth=1.26;c.stroke();
      for(const [x,y]of pts){
        if(j>1&&random()<.49){
          const l=4+(4+j*4)*random()**3;
          stroke(c,x,y+1,x,y-l,blues[j],1.4);
          for(let s=1;s<=4;s++)stroke(c,x-1-l*.061*s,y-l+l*.225*s,x+l*.072*s,y-l+l*.21*s,blues[j],1.7);
        }
        if(random()>.64)stroke(c,x,y,x-52*random(),y+random()*139,"#b5f4e511",random()*4);
      }
      if(j===2){
        for(const [u,size]of [[874,.876],[832,.347],[910,.472],[249,.397]]){
          const [x,y]=pts[u];
          const foot=y-5;
          c.fillStyle="#08212f";c.beginPath();c.moveTo(x-31*size,foot-1);c.lineTo(x+29*size,foot-.5);
          c.lineTo(x+49*size,foot+49*size);c.lineTo(x+83*size,574);
          c.lineTo(x-81*size,573);c.lineTo(x-58*size,foot+35*size);c.closePath();c.fill();
          for(let n=-31;n<31;n+=2){
            const f=36+30*Math.cos(n*1.65);
            stroke(c,x+n*size,foot-1,x+size*(n-15),foot+f,"#3e667437",1.58);
          }
          for(let n=-32;n<=32;n+=5){
            const ax=x+n*size,ty=foot+Math.abs(n)*.21+10*Math.sin(n*.62);
            stroke(c,ax,ty,ax,foot+23,"#092939",2);
            for(let q=1;q<=5;q++)stroke(c,ax-q,ty+q*3,ax+q,ty+q*3,"#092939",2.9);
          }
          shrineOnHill(x,foot,size);
        }
      }
      if(j===3){
        for(const [x,y]of pts){
          if(y<470&&random()<.069){
            const h=y+random()*32+8;
            circle(c,x,h,1.69,"#ffdd94");haze(c,x,h,13,8,"#ffa7479f");
          }
        }
      }
      for(let i=0;i<36;i++)haze(c,1620*random(),420+j*33+random()*65,81+random()*234,8+random()*17,"#9fdbdd28");
    }
    const seaMist=c.createLinearGradient(0,419,0,579);
    seaMist.addColorStop(0,"#15465600");seaMist.addColorStop(1,"#123947");
    c.fillStyle=seaMist;c.fillRect(0,419,1620,227);
    return ridge;
  }
  const pagodaRidge=cliffsAtNight();
  const farLakeStars=(()=>{
    const c=bitmap(1470,770),ctx=c.getContext("2d",{willReadFrequently:true}),random=seed(9417);
    for(let j=0;j<1512;j++){
      const x=random()*1470,y=random()*770,r=.3+random()**6*1.92;
      const gold=j%4===0,highlight=gold?"#fff0a4":"#def4ff";
      if(r>1.65)haze(ctx,x,y,r*7,r*7,gold?"#ffac4663":"#77e6ff50");
      if(r>2.12){
        stroke(ctx,x,y-7,x,y+7,highlight,.77);stroke(ctx,x-5,y,x+5,y,highlight,.62);
      }
      circle(ctx,x,y,r*.74,highlight);
    }
    return c;
  })();
  function nightLake(c,t){
    const w=boardWidth,h=boardHeight;
    const upper=curves(.05,1.92,t),down=curves(2.35,3.156,t);
    const edge=clamp(project(-26*Math.sin(yaw),0,-26*Math.cos(yaw))[1],-h,h*1.2);
    const x=w*.5+h*(.012-.071*yaw),y=h*(.171+.28*upper-.31*down);
    const radius=h*(.214+.062*upper-.029*down);
    const align=curves(.21,.89,t)*(1-curves(2.48,3.06,t));
    const flash=curves(1.49,2.06,t)*(1-curves(2.13,2.49,t));
    c.save();
    const sky=c.createLinearGradient(0,Math.min(-.044*h,edge-h*.82),0,Math.max(1,edge));
    sky.addColorStop(0,"#030a1d");sky.addColorStop(.43,"#09243f");
    sky.addColorStop(.79,"#1f5e74");sky.addColorStop(.96,"#95cabe");sky.addColorStop(1,"#295e73");
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    const rayw=Math.max(w*1.24,h*1.82);
    c.globalAlpha=.86;
    c.drawImage(farLakeStars,(w-rayw)/2-yaw*w*.148,-h*.39+upper*h*.244-h*down*.21,rayw,h*1.28);
    c.globalAlpha=1;
    c.globalCompositeOperation="lighter";
    haze(c,w*.18,edge-.1*h,h*.82,h*.3,"#12abc437");
    haze(c,w*.89,edge-.17*h,h*.75,h*.36,"#e5bd7439");
    haze(c,x,y,radius*2.04,radius*1.88,"#1ebdce4b");
    c.globalAlpha=align;
    for(let i=0;i<35;i++){
      const [u,d,a,v]=fibres[72+i];
      const spread=h*.052*(.52+d);
      const dest=x+h*1.61*(u-.5)+.037*h*Math.sin(3*t+a*5);
      const g=c.createLinearGradient(x,y,dest,-.28*h);
      g.addColorStop(0,"#a7f5ff00");g.addColorStop(.51,i%2?"#86e8ff0c":"#ffe5a90d");g.addColorStop(1,"#a7f5ff00");
      c.fillStyle=g;c.beginPath();c.moveTo(x,y+.16*h);
      c.lineTo(dest,-h*.28);c.lineTo(dest+spread,-h*.28);c.closePath();c.fill();
    }
    c.globalCompositeOperation="source-over";
    const ring=radius*(.98+flash*.115);
    haze(c,x,y,ring*1.41,ring*1.41,"#f8c3624f");
    const orb=c.createRadialGradient(x,y,ring*.1,x,y,ring);
    orb.addColorStop(0,"#06213b");orb.addColorStop(.72,"#0d3b52");
    orb.addColorStop(.96,"#226778");orb.addColorStop(.995,"#ffe2a4");orb.addColorStop(1,"#fff0b1");
    circle(c,x,y,ring,orb);
    c.globalAlpha=.76*align;
    c.save();c.translate(x,y);c.scale(ring,ring);c.rotate(-.97*t+.73);
    c.beginPath();c.arc(0,0,.973,0,pi);c.arc(-.4865,0,.4865,pi,0);
    c.arc(.4865,0,.4865,pi,0,true);c.fillStyle="#4da69659";c.fill();
    // The day's two lights settle into the eyes of the rotating disc.
    const join=curves(.16,.96,t);
    for(const k of [-1,1]){
      const u=k*mix(1.61,.48,join),v=k*Math.sin(pi*join)*.33;
      const size=mix(.152,.078,join);
      c.globalAlpha=curves(0,.26,t)*(1-curves(2.48,2.96,t));
      haze(c,u,v,size*4,size*4,k<0?"#74edffb6":"#ffae41c2");
      circle(c,u,v,size,k<0?"#ddfcff":"#ffdf8d");
      if(k<0)circle(c,u+size*.29,v-size*.14,size*.87,"#135264");
    }
    c.restore();
    c.globalCompositeOperation="lighter";
    c.globalAlpha=align*(.69+.3*flash);
    const aurora=c.createRadialGradient(x,y,ring*.87,x,y,ring*1.22);
    aurora.addColorStop(0,"#ffba3a00");aurora.addColorStop(.398,"#ffd98075");aurora.addColorStop(.46,"#ffc75d83");aurora.addColorStop(1,"#f77c1300");
    circle(c,x,y,ring*1.22,aurora);
    wheel(c,x,y,ring*1.315,.222*t+.036,align*.61,1,false);
    for(let m=0;m<7;m++){
      const phi=.79*m-.492*t,d=ring*(1.056+.009*Math.sin(t+m));
      c.beginPath();c.arc(x,y,d,phi,phi+.27+.19*Math.cos(t+m));
      c.strokeStyle=m%2?"#fff6be":"#7de5f2";c.lineWidth=.00185*h;c.stroke();
    }
    const spin=2.11*t+.82;
    const glintX=x+ring*Math.cos(spin),glintY=y+ring*Math.sin(spin);
    beam(c,glintX,glintY,.28*h,.004*h,"#fabb54",.73*align);
    haze(c,glintX,glintY,.092*h,.092*h,"#ff872ec4");
    if(flash>.01){
      beam(c,x,y,.66*h,.008*h,"#ffdf82",.71*flash);haze(c,x,y,.152*h,.152*h,"#ffd55076");
    }
    c.globalCompositeOperation="source-over";
    c.globalAlpha=1;
    const rw=Math.max(1.18*w,1.72*h),rh=.759*h;
    c.save();c.translate(w*.5,edge);c.rotate(.021*Math.sin(t*2.65));
    c.drawImage(pagodaRidge,-rw*.5+.091*yaw*w,-rh*.89,rw,rh);
    c.restore();
    for(let i=0;i<18;i++){
      const [v,b,k,p]=fibres[11+i];
      haze(c,w*fraction(v+.031*t),edge-(.096+.214*k)*h,.34*h,h*(.008+b*.022),"#baf7ed11");
    }
    c.restore();
    return edge;
  }
  function silkPearls(c,t){
    const h=boardHeight,w=boardWidth;
    const gain=curves(.17,.67,t)*(1-curves(2.86,3.38,t));
    if(gain<.003)return;
    c.save();c.lineCap="round";c.globalCompositeOperation="lighter";
    for(const [j,stream]of streamers.entries()){
      const light=j?"#c2fffd":"#fff0bb",shade=j?"#22d9fb":"#ff8e1f";
      const N=stream.path.length-1;
      if(!gl){
        for(let k=0;k<18;k++){
          c.strokeStyle=k%3===1?light:shade;c.lineWidth=h*(k===0?.042:k>3?.00148:.0086);
          const ribbonLight=gain*(k>3?.52:k===0?.102:.253);
          c.globalAlpha=ribbonLight;c.beginPath();let begun=false;
          for(let i=0;i<=N;i++){
            const pt=stream.path[i],u=i/N;if(pt.y<.03){begun=false;continue;}
            const a=14.45*u-k*2.39-t*2.87,s=.07+.24*Math.sin(pi*u);
            const [x,y]=project(pt.x+s*Math.sin(a),pt.y+s*Math.cos(a),pt.z);
            if(!begun){c.moveTo(x,y);begun=true;}else c.lineTo(x,y);
            if(i%8===7){
              c.globalAlpha=ribbonLight*(1-u)**.58;c.stroke();
              c.beginPath();c.moveTo(x,y);
            }
          }
          c.stroke();
        }
      }
      for(let i=0;i<199;i++){
        const [a,v,b,n]=fibres[(i+j*47)%205];
        const r=fraction(a+.154*t),index=r*N,k=Math.floor(index);
        const m=stream.path[k],l=stream.path[k+1];
        const angle=19*a+t*1.83+v*21;
        const offset=(.115+.418*v)*(.79+.66*r);
        const y=mix(m.y,l.y,index-k)+offset*Math.cos(angle)-.71*r*b;
        if(y<0)continue;
        const p=project(mix(m.x,l.x,index-k)+Math.sin(angle)*offset,y,mix(m.z,l.z,index-k)+.55*(b-.5));
        const sz=(.00064+.0031*n**3)*h;
        if(p[0]<-10||p[0]>w+10||p[1]<-10||p[1]>h+10)continue;
        c.globalAlpha=gain*(1-r)**.68*(.46+.53*Math.cos(21*t*v+n*6)**2);
        circle(c,...p,sz,i%3?light:shade);
        if(n>.836){
          haze(c,...p,sz*9.1,sz*9.1,shade+"ad");
          if(v>.52){stroke(c,p[0]-sz*3,p[1],p[0]+sz*3,p[1],light,sz*.39);stroke(c,p[0],p[1]-sz*3.6,p[0],p[1]+sz*3.6,light,sz*.39);}
        }
      }
    }c.restore();
  }
  function inkSurface(c,t,edge){
    const w=boardWidth,h=boardHeight,y=clamp(edge,-h,h);
    if(y>h-.1)return;
    const lakePaint=c.createLinearGradient(0,y,0,h);
    lakePaint.addColorStop(0,"#164355");lakePaint.addColorStop(.24,"#116475");lakePaint.addColorStop(1,"#031d31");
    c.fillStyle=lakePaint;c.fillRect(0,y,w,h-y);
    c.save();c.globalCompositeOperation="lighter";
    for(let i=0;i<770;i++){
      const [a,m,p,q]=fibres[i%210],u=fraction(.739*i+a);
      const x=w*fraction(p+t*.044*Math.sin(i+q)),l=.4+h*.061*m*(.21+u);
      const v=y+(h-y)*u;
      c.globalAlpha=.042+.35*p**5;
      stroke(c,x,v,x+l,v+Math.sin(i+9*t)*1.073,q<.47?"#5df5ee":"#ffe997",.53+m*1.45);
    }
    c.restore();
  }
  function inkStones(c,t){
    const strength=surfaceMemory.value;
    if(strength<.022)return;
    c.save();
    const h=boardHeight;
    c.globalAlpha=strength;
    const border=[[-4.65,-4.65],[4.65,-4.65],[4.65,4.65],[-4.65,4.65]];
    c.beginPath();for(const [x,z]of border)c.lineTo(...project(x,0,z));
    c.closePath();c.fillStyle="#112e38a1";c.fill();
    c.strokeStyle="#f8ce84";c.lineWidth=h*.0024;c.stroke();
    for(let j=0;j<9;j++){
      const q=j-4,w=boardHeight*.00228;
      stroke(c,...project(-4,0,q),...project(4,0,q),"#ffe2a7c6",w);
      stroke(c,...project(q,0,-4),...project(q,0,4),"#ffe2a7c6",w);
      if(!stillMode&&h>=398){
        lettering(c,abc[j],...project(q,0,4.35),Math.max(11,h*.023),"#ffe9ba","Georgia");
        lettering(c,String(9-j),...project(-4.35,0,q),Math.max(11,h*.023),"#ffe9ba","Georgia");
      }
    }
    for(const {x,z,side,stone,at}of echoCells){
      const [px,py]=project(x,stone?.192:.061,z);
      const g=Math.abs(project(x+.454,.16,z)[0]-px);
      const black=side==="B";
      if(!stone){
        c.globalAlpha=strength*Math.max(1-curves(0,.31,t),curves(at,at+.091,t));
        c.fillStyle=black?"#0c2531":"#fffbe9";
        c.fillRect(px-g*.37,py-g*.37,g*.74,g*.74);
        c.strokeStyle=black?"#ffcd77":"#185e60";c.lineWidth=g*.081;
        c.strokeRect(px-g*.37,py-g*.37,g*.74,g*.74);
        continue;
      }
      c.globalAlpha=strength;
      const fill=c.createRadialGradient(px-.27*g,py-.46*g,0,px,py,g);
      const chips=black?["#78949a","#23363b","#0c1419","#050a0c"]:["#fff","#fffef6","#e4f5f2","#acbec0"];
      for(const [j,v]of [.0,.28,.8,1].entries())fill.addColorStop(v,chips[j]);
      haze(c,px+.02*g,py+.29*g,g*1.41,g*1.29,"#010d16d8");
      oval(c,px,py,g,g*(.41+.59*Math.sin(pitch)),0,fill);
    }
    c.restore();
  }
  function plumes(c,t){
    const h=boardHeight;
    c.save();c.globalCompositeOperation="lighter";c.lineCap="round";
    for(const {entry,origin,moment,scale,pale}of splashSites){
      const dt=(t-moment)/(.53+.47*scale);
      if(dt<0||dt>1.05)continue;
      const tone=pale?"#80f4fb":"#ffc262",fire=pale?"#5fede9":"#fe9424";
      const [x,y]=project(origin.x,.03,origin.z);
      const flash=Math.exp(-dt*8.47),power=Math.sin(pi*clamp(dt/.74))**.65;
      const r=h*scale;
      c.globalAlpha=1;
      beam(c,x,y,.64*r,.007*r,tone,flash*.91+.32*power);
      c.globalAlpha=.51*flash+.29*power;
      haze(c,x,y,r*.319,r*.151,fire+"c5");
      haze(c,x,y,r*.16,r*.104,"#efffffcd");
      c.globalAlpha=flash*.75;
      haze(c,x,y,r*.147,r*.21,tone+"c8");
      if(!gl||!entry){
        for(let j=0;j<4;j++){
          const radius=(.367+dt*(entry?6.82:3.64)-j*.253)*scale;
          if(radius<0)continue;
          c.strokeStyle=j%2?"#d7eeed":tone;c.lineWidth=(j?.0019:.0037)*r;
          c.globalAlpha=Math.exp(-1.96*dt)*(.85-j*.168);c.beginPath();
          for(let i=0;i<=99;i++){
            const a=i*tau/99;
            const coords=project(origin.x+radius*Math.cos(a),.046+.031*Math.sin(24*a),origin.z+radius*Math.sin(a));
            if(i)c.lineTo(...coords);else c.moveTo(...coords);
          }
          c.stroke();
        }
      }
      // Thin sheets separate into curved filaments before the beads fall.
      const rise=curves(0,.123,dt)*(1-curves(.176,.652,dt));
      if(rise<.006)continue;
      const base=.195+1.012*(1-Math.exp(-4.02*dt));
      for(let i=0;i<(gl?69:98);i++){
        const [k,a,p,d]=fibres[i+(pale?43:0)];
        const q=k*tau+.68,dx=Math.cos(q),dz=Math.sin(q);
        const lift=(.51+a**1.65*2.18)*rise;
        const radius=base+(.31+p*.91)*rise;
        const arc=u=>{const rr=mix(base*(.174+.52*p),radius,u**1.52)*scale;
          return project(origin.x+dx*rr,(lift*(1-(1-u)**1.185)+.03)*scale,origin.z+dz*rr);};
        const start=arc(0),stop=arc(1);
        const rim=c.createLinearGradient(...start,...stop);
        rim.addColorStop(0,fire+"00");rim.addColorStop(.34,tone+"82");
        rim.addColorStop(.69,"#e6ffffc0");rim.addColorStop(1,tone+"00");
        c.strokeStyle=rim;c.lineWidth=r*(.00104+.0039*d**4);
        c.globalAlpha=rise*(.58+.38*d);c.beginPath();c.moveTo(...start);c.quadraticCurveTo(...arc(.46),...stop);c.stroke();
        c.globalAlpha=power*.86;
        circle(c,...stop,r*(.00086+.0036*p),"#eaffff");
        if(i%5===0)haze(c,...stop,r*.022,r*.024,tone+"ac");
        if(i%3===0){
          const hit=arc(.094);
          c.globalAlpha=rise*.225;haze(c,...hit,r*.072,r*.065,"#c3f8fb9a");
        }
      }
    }
    if(!gl){
      for(const q of sprinkles){
        const dt=t-q.at;
        if(dt<0||dt>.83)continue;
        const y=dt*q.vy-.5*q.g*dt*dt;
        if(y<.01)continue;
        const gate=mouths[+q.pale];
        const [x1,y1]=project(gate.x+q.x+q.vx*dt,y,gate.y+q.z+q.vz*dt);
        c.globalAlpha=.79*(1-curves(.45,.8,dt));
        oval(c,x1,y1,q.size*h*.00126,q.size*h*.00244,Math.atan2(q.vx,q.vy-dt*q.g),q.pale?"#a2ffff":"#ffe7ac");
      }
    }
    c.restore();
  }
  // A sheet of water acquired at takeoff peels away from the turning fins.
  const sprayPerFish=954;
  const displacedWater=Array.from({length:2*sprayPerFish},(_,i)=>({
    p:v3(),v:v3(),white:i>=sprayPerFish,start:0,len:0,w:0
  }));
  function refreshPaths(){
    traceFlights();
    const spraySeed=seed(293489);
    for(const splash of splashSites)pathPoint(splash.entry?land:0,splash.pale,splash.origin);
    for(const drop of displacedWater){
      const {p,v,white}=drop;
      const start=.18+2.38*spraySeed();
      const u=.29+spraySeed()*.92,arc=distanceOnCurve(start,+white)-2.51*u;
      atLength(arc,+white,p);
      atLength(arc+.14,+white,v).sub(p).normalize();
      const a=tau*spraySeed(),dx=Math.cos(a),dz=Math.sin(a),dy=2*spraySeed()-1;
      p.x+=dx*.29;p.y+=dy*.2;p.z+=dz*.28;
      const drag=.79+spraySeed()*1.43;
      v.multiplyScalar(1.3+spraySeed()*2.46);
      v.x+=dx*drag;v.y+=dy*drag;v.z+=dz*drag;
      drop.start=start+lagTime*(+white);drop.len=.4+.426*spraySeed();drop.w=spraySeed();
    }
  }
  function flyingDew(c,t){
    if(t<.18||t>3.08)return;
    c.save();c.globalCompositeOperation="lighter";
    const h=boardHeight;
    for(const {start,p,v,white,len,w}of displacedWater){
      const age=t-start;
      if(age<=.026||age>=len)continue;
      const y=p.y+v.y*age-4.519*age*age;
      if(y<.06)continue;
      const [x1,y1]=project(p.x+v.x*age,y,p.z+v.z*age);
      if(x1<0||x1>boardWidth||y1<0||y1>h)continue;
      const life=age/len;
      const r=h*(.00058+.00265*w**5);
      c.globalAlpha=curves(.04,.25,life)*(1-curves(.49,1,life))*(.32+.59*w)*(1-curves(2.64,2.97,t));
      const tone=white?"#c2ffff":"#ffe4a1";
      const angle=Math.atan2(9.038*age-v.y,v.x);
      oval(c,x1,y1,r*1.367,r*.73,angle,tone);
      if(w>.932){
        haze(c,x1,y1,r*7.71,r*7.71,white?"#5be7ff88":"#ff9c3585");
        if(w>.985){
          stroke(c,x1-r*3.36,y1,x1+r*3.36,y1,tone,r*.28);
          stroke(c,x1,y1-r*3.8,x1,y1+r*3.8,tone,r*.29);
        }
      }
    }
    c.restore();
  }
  function lastPearl(c,t){
    if(t<3.35)return;
    const k=clamp((t-3.35)/(launchDuration-3.35)),right=winner==="W";
    const h=boardHeight,[gold,warm,bright]=accentsFor(winner);
    const gate=mouths[+right];
    const [bx,by]=project(gate.x,0,gate.y);
    const point=k=>project(mix(xOf(lastPlay),gate.x,squash(k)),.46+1.77*(1-(1-k)**1.82),mix(zOf(lastPlay),gate.y,squash(k))-.21*Math.sin(k*pi));
    const [x,y]=point(k),r=h*(.006+.005*k);
    c.save();c.globalCompositeOperation="lighter";
    c.globalAlpha=curves(0,.25,k);
    haze(c,bx,by,.144*h,.039*h,gold+"6a");
    haze(c,x,y,r*13,r*11,gold+"b9");
    haze(c,x,y,r*5,r*5,warm+"ee");
    circle(c,x,y,r,bright);beam(c,x,y,r*14,r*.285,gold,.83*k);
    for(let n=0;n<46;n++){
      const [d,f,v,m]=fibres[110+n],s=clamp(k-d*.754);
      const [u,b]=point(s);
      const a=f*tau+6.37*k;
      const spread=h*.11*d*(.58+.659*m);
      c.globalAlpha=k*(1-d*.86);
      circle(c,u+Math.cos(a)*spread,b+Math.sin(a)*spread*.27,r*(.1+.186*v),n%2?warm:bright);
    }
    c.restore();
  }
  function spiral(c,t){
    prepareReturn(t);
    poolClock.value=t;lensScale.value=pixelRatio()*boardHeight/490;
    airborne.visible=false;
    for(const site of splashSites){
      const dt=t-site.moment;
      site.crown.visible=dt>=0&&dt<.696*(.53+.47*site.scale);
      if(dt>=0&&dt<.959)airborne.visible=true;
    }
    for(const stream of streamers)stream.update(t);
    const edge=nightLake(c,t);
    if(!gl){inkSurface(c,t,edge);inkStones(c,t);}
    silkPearls(c,t);
    drawCarp(c,t);
    flyingDew(c,t);
    plumes(c,t);
    lastPearl(c,t);
  }
  const scriptFont='"DFKai-SB","BiauKai","Kaiti TC","STKaiti","PMingLiU",serif';
  const bodyFont='"Microsoft JhengHei","PingFang TC",sans-serif';
  function lettering(c,text,x,y,size,color,font=scriptFont,shadow=false){
    c.save();c.textAlign="center";c.textBaseline="middle";c.fillStyle=color;
    if(shadow){c.shadowColor="#0c1018bd";c.shadowBlur=size*.21;c.shadowOffsetY=size*.035;}
    c.font=size+"px "+font;c.fillText(text,x,y);c.restore();
  }
  function wheel(c,x,y,r,angle,alpha,flat,full){
    if(alpha<.01)return;
    const [gold,amber,white]=palette();
    c.save();c.translate(x,y);c.scale(r,r*flat);c.rotate(angle);
    c.lineCap="round";
    const arc=(r,start,end,size,shade,opacity)=>{
      c.beginPath();c.arc(0,0,r,start,end);c.lineWidth=size;c.strokeStyle=shade;c.globalAlpha=alpha*opacity;c.stroke();
    };
    if(full){
      c.save();c.rotate(-angle*2.14);
      c.globalAlpha=.5*alpha;
      circle(c,0,0,.68,"#03121f");
      c.fillStyle="#1f766e";c.beginPath();c.arc(0,0,.679,0,pi);c.arc(-.3395,0,.3395,pi,0);c.arc(.3395,0,.3395,pi,0,true);c.fill();
      arc(.67,0,tau,.003,amber,.49);
      c.globalAlpha=.47*alpha;
      circle(c,-.339,0,.056,"#051323");circle(c,.339,0,.056,"#ffcd71");
      haze(c,.339,0,.163,.163,"#ffac342a");c.restore();
    }
    for(const [rad,wt,opa]of [[.785,.003,.8],[.81,.008,.65],[.946,.005,.69],[.958,.002,.85],[1.01,.0029,.57]]){
      arc(rad,0,tau,wt,full?"#f9c36a":amber,opa);
    }
    for(let i=0;i<8;i++){
      const side=i%2===0;
      const hue=full?(i<4?"#ffbd58":"#89ede0"):amber;
      arc(.984,.044,pi*.25-.044,.009,hue,.83);
      arc(.973,.073,pi*.25-.069,.0026,white,.71);
      c.globalAlpha=alpha*.93;
      c.save();c.translate(.988,0);c.rotate(pi*.25);c.fillStyle=hue;c.fillRect(-.017,-.017,.034,.034);c.restore();
      c.rotate(pi/8);
      c.lineCap="butt";
      for(let j=0;j<3;j++){
        const q=.84+j*.035,whole=([7,3,5,1,0,4,2,6][i]&(1<<j))>0;
        c.globalAlpha=alpha*.94;
        stroke(c,q,-.085,q,whole?.085:-.015,hue,.018);
        if(!whole)stroke(c,q,.015,q,.085,hue,.018);
      }
      c.lineCap="round";
      for(const z of [-1,1]){
        c.globalAlpha=alpha*.71;
        stroke(c,.836,.128*z,.859,.189*z,hue,.006);
        stroke(c,.859,.189*z,.873,.238*z,hue,.0033);
        circle(c,.859,.189*z,.01,white);
        if(side)circle(c,.881,.278*z,.008,hue);
      }
      c.rotate(pi/8);
    }
    c.rotate(-angle*1.89);
    for(let j=0;j<144;j++){
      c.rotate(pi/72);c.globalAlpha=alpha*(j%6===0?.9:.43);
      stroke(c,1.02,0,j%12===0?1.13:j%3===0?1.062:1.039,0,j%3?amber:white,j%6?.003:.007);
    }
    c.restore();
  }
  function draw(c,poolTime,width,height){
    boardWidth=width;boardHeight=height;filmTime=poolTime;
    const compact=width<=580,aspect=width/height;
    let aimX=0,aimY=0,aimZ=0,radius=0,roll=0,span=0,lift=0,offs=0;
    cam.aspect=aspect;cam.up.set(0,1,0);
      const p=poolTime,up=curves(.04,2.13,p),dip=curves(2.24,2.995,p);
      const zoom=curves(2.18,2.86,p),level=curves(3.02,3.744,p),depart=curves(0,.735,p);
      const overhead=compact?13.1:Math.max(11.1,16.27/aspect);
      const backToBoard=Math.max(1-depart,level);
      yaw=(-.49+.75*curves(.06,2.25,p)-.347*dip)*(1-backToBoard);
      pitch=mix(1.569,.068-.119*curves(.76,1.995,p)+.886*dip,1-backToBoard);
      const follow=curves(2.34,2.705,p)*(1-curves(2.82,3.125,p));
      aimY=(.53+5.181*up-5.16*dip+.458*follow)*(1-backToBoard);
      aimZ=-.33*dip*(1-level);
      span=6.73-.73*up+1.52*zoom-.958*curves(.36,1.78,p)*(1-curves(2.17,2.68,p));
      span=mix(Math.max((7.06+1.32*dip)/aspect,span+1.53*follow),overhead,backToBoard);
      radius=mix(13.3-.9*up+6.48*dip,40,backToBoard);
      roll=(.035*Math.sin(2.65*p)-.063*Math.sin(dip*pi))*(1-backToBoard);
      lift=compact?.04*backToBoard:0;
      {
        const wave=kick(p,land,.324)+.58*kick(p,land+lagTime,.327);
        lift+=wave*.041*Math.sin(p*91);
        span*=1-.042*wave;
      }
    const distance=radius*Math.cos(pitch);
    cam.position.set(aimX+Math.sin(yaw)*distance,aimY+Math.sin(pitch)*radius,aimZ+Math.cos(yaw)*distance);
    cam.lookAt(aimX,aimY,aimZ);cam.rotateZ(roll);
    cam.zoom=2*radius*Math.tan(cam.fov*pi/360)/span;
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    cam.projectionMatrix.elements[8]-=offs;
    cam.projectionMatrix.elements[9]+=lift;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    if(gl)gl.clear(true,true,true);
    spiral(c,poolTime);
  }
  function passes(){
    // Paint a small offscreen copy of the night sky to prepare the gradient and
    // compositing paths before the camera leaves the board. No game data is used.
    const sample=bitmap(384,216);
    boardWidth=sample.width;boardHeight=sample.height;
    const c=sample.getContext("2d");
    // During the fade the disc uses a different blend path from the opaque moon.
    nightLake(c,.64);
    const probe=new T.CanvasTexture(sample);
    probe.generateMipmaps=false;probe.minFilter=T.LinearFilter;
    try{gl.initTexture(probe);}finally{probe.dispose();}
    // Only the ribbons and spray are drawn in this offscreen pass. The two fish
    // already use the same render-target format in the underwater scene.
    const reflected=new T.Scene();
    for(const item of pond.children){
      if(item!==lake&&item!==sunken)reflected.add(item.clone(false));
    }
    return [[washPass],[shallows,seabed],[reflected,reflectionBuffer],[pond]];
  }
  function setReflectionScale(scale){
    reflectionBuffer?.setSize(384*scale,256*scale);
  }
  function releaseTargets(){
    reflectionBuffer?.dispose();seabed?.dispose();
    surfaceInk.value?.dispose();surfaceInk.value=null;
  }
  function useRenderer(renderer){
    gl=renderer;canvas=renderer.domElement;
  }
  return {shadeGarden(material){shore.material=material;},setPosition,mount,draw,passes,setReflectionScale,releaseTargets,useRenderer,useCanvas(){gl=null;},duration:launchDuration};
};
