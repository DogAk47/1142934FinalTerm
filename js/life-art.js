/* Reusable atari fissures and two miniature gardens. No external assets. */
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

  // The material reads the three colour channels as halo, opening and
  // hot core. A second canvas reuses the paths in software rendering.
  function fracture(T){
    const path=new Path2D();
    const veins=[
      [117,142,85,121,68,126,53,100,37,97,10,68],
      [68,126,51,145,30,142,8,158],
      [117,142,136,112,127,88,152,58,144,34,159,2],
      [127,88,103,79,98,60,62,34],
      [136,112,167,118,184,96,217,88,236,61],
      [184,96,191,73,203,64,204,34],
      [117,142,141,167,164,166,185,208,213,223],
      [164,166,187,153,206,168,247,159],
      [117,142,98,175,106,196,85,216,86,251],
      [98,175,74,171,59,191,26,202]
    ];
    for(const line of veins){
      path.moveTo(line[0],line[1]);
      for(let j=2;j<line.length;j+=2)path.lineTo(line[j],line[j+1]);
    }
    const c=sheet(256),fallback=sheet(256);
    for(const ctx of [c,fallback]){
      ctx.beginPath();ctx.arc(128,128,124,0,tau);ctx.clip();
      ctx.lineCap="round";ctx.lineJoin="round";
      const gpu=ctx===c;
      if(gpu)ctx.globalCompositeOperation="lighter";
      ctx.strokeStyle=gpu?"#f00":"#ff692c";
      ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=16;ctx.lineWidth=10;ctx.stroke(path);
      ctx.shadowBlur=0;
      ctx.strokeStyle=gpu?"#0f0":"#491315";ctx.lineWidth=9.1;ctx.stroke(path);
      ctx.strokeStyle=gpu?"#00f":"#ffb34b";ctx.lineWidth=4.5;ctx.stroke(path);
    }
    const texture=new T.CanvasTexture(c.canvas);
    return {texture,fallback:fallback.canvas};
  }

  // A petal bends up along its midrib and cups at the edges. It pivots
  // about the flower's heart, so the bud can unfold one whorl at a time.
  function petal(T){
    const p=[],rgb=[],indices=[];
    for(let i=0;i<=10;i++)for(let j=0;j<=6;j++){
      const u=i/10,v=j/3-1;
      const width=Math.pow(Math.sin(Math.PI*u),.68)*.147;
      p.push(width*v,.038*Math.sin(Math.PI*u)+.081*u*u+.052*v*v*Math.sin(Math.PI*u),u*.464);
      rgb.push(1,.88-.80*u*u-.052*Math.abs(v),.67-.35*u+.13*v*v);
      if(i&&j){
        const n=i*7+j;
        indices.push(n-8,n-1,n,n,n-7,n-8);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(p,3));
    g.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    g.setIndex(indices);return g;
  }

  function bough(T){
    const pos=[],colors=[],n=24;
    function vertex(i,r,y,shade){
      const a=i*tau/n;
      pos.push(Math.cos(a)*r,y,Math.sin(a)*r);colors.push(...shade);
    }
    const dark=[.004,.036,.035],green=[.016,.23,.145],light=[.16,.66,.36],gold=[1,.65,.09];
    for(let i=0;i<n;i++){
      const r=i%2 ? .31 : .438,s=i%2 ? .438 : .31;
      const a=i%2 ? .018 : .107,b=i%2 ? .107 : .018;
      vertex(i,r,a,i%2?dark:green);vertex(i+1,s,b,i%2?green:light);vertex(i+.6,.024,.36,green);
      vertex(i,r,a,gold);vertex(i+1,s,b,gold);vertex(i,r*.72,a+.090,gold);
      vertex(i,r*.72,a+.090,gold);vertex(i+1,s,b,gold);vertex(i+1,s*.72,b+.075,green);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    return g;
  }

  function pair(T,room,position){
    const petalGeo=petal(T),pineGeo=bough(T);
    const solid={stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp};
    const skin=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...solid});
    const amber=new T.MeshBasicMaterial({color:0xffd67a,...solid});
    const bark=new T.MeshBasicMaterial({color:0x794827,...solid});
    const trunk=new T.CylinderGeometry(.038,.076,.67,8);
    const gem=new T.OctahedronGeometry(.091);
    const dust=sheet(64),gradient=dust.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,"#fff");gradient.addColorStop(.2,"#fff");
    gradient.addColorStop(.48,"#ffffff99");gradient.addColorStop(1,"#ffffff00");
    dust.fillStyle=gradient;dust.fillRect(0,0,64,64);
    const spark=new T.CanvasTexture(dust.canvas);
    const loop=new T.RingGeometry(.464,.488,80);
    const arc=new T.RingGeometry(.503,.545,36,1,.28,1.81);
    function add(parent,geometry,material){
      const m=new T.Mesh(geometry,material);parent.add(m);return m;
    }
    function build(i){
      const base=new T.Group();room.add(base);base.visible=false;
      const plant=new T.Group(),tree=new T.Group(),lotus=new T.Group();
      base.add(plant);plant.add(tree,lotus);
      add(tree,trunk,bark).position.y=.341;
      const crown=Array.from({length:5},(_,j)=>{
        const layer=add(tree,pineGeo,skin);
        layer.rotation.y=j*.76+i;
        return layer;
      });
      const petals=[];
      for(const [j,count] of [10,7,5].entries()){
        for(let k=0;k<count;k++){
          const bud=add(lotus,petalGeo,skin);
          bud.rotation.order="YXZ";bud.rotation.y=k*tau/count+.432*j;
          bud.position.y=.056+.044*j;
          bud.scale.setScalar(1-.137*j);
          petals.push({bud,j,k});
        }
      }
      const heart=add(plant,gem,amber);
      const halo=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
      const orbit=new T.Group();base.add(orbit);orbit.position.y=.04;
      for(let j=0;j<3;j++){
        const ring=add(orbit,j?arc:loop,halo);
        ring.rotation.order="YXZ";ring.rotation.x=-Math.PI/2;ring.rotation.y=j*Math.PI;
      }
      const cloud=new T.BufferGeometry();
      const xyz=new T.BufferAttribute(new Float32Array(43*3),3);
      cloud.setAttribute("position",xyz);
      const specks=new T.PointsMaterial({map:spark,transparent:true,depthWrite:false,
        blending:T.AdditiveBlending,size:.101,sizeAttenuation:true});
      const points=new T.Points(cloud,specks);points.frustumCulled=false;points.renderOrder=10;base.add(points);
      return function draw(at,white,clock,age){
        base.visible=!!at&&age>=0;
        if(!base.visible)return;
        const [x,z]=position(at);base.position.set(x,.018,z);
        const local=age-.13*i;
        const open=ease(local/1.09),pulse=Math.sin(Math.PI*clamp(local/1.93));
        tree.visible=!white;lotus.visible=white;
        plant.scale.setScalar(open*(1+.114*pulse));
        for(const [j,m] of crown.entries()){
          const growth=ease((local-.088*j)/.674);
          m.position.y=.094+j*.175*growth;
          m.scale.setScalar((1-j*.12)*growth);
        }
        for(const {bud,j,k} of petals){
          const unfurl=ease((local-j*.089-k*.013)/.929);
          bud.rotation.x=-1.49+unfurl*(1.425-.299*j)+.028*Math.sin(clock*2+k);
        }
        heart.position.y=(white ? .418 : 1.121)+.036*Math.sin(2.42*clock+i);
        heart.rotation.y=clock*1.5;heart.scale.setScalar(white?.94:.76);
        halo.color.setHex(white?0x67fff3:0xffc465);
        halo.opacity=open*(.71+.175*Math.sin(2.75*clock+i));
        orbit.rotation.y=clock*(i?-1:1)*1.1;
        orbit.scale.setScalar(open*(1+.31*pulse));
        specks.color.setHex(white?0x9bfaff:0xffcf59);
        specks.opacity=(.64+.35*pulse)*open;
        specks.size=.175+.165*pulse;
        for(let k=0;k<xyz.count;k++){
          const u=(k*.618034+clock*.53)%1;
          const a=k*2.4+u*5.18+local*(i?1:-1)*1.34;
          const r=(.483-.305*u+.108*Math.sin(k*31.9))*(1+.56*pulse);
          xyz.setXYZ(k,Math.cos(a)*r,u*(white?.88:1.37)*(1+.52*pulse),Math.sin(a)*r);
        }
        xyz.needsUpdate=true;
      };
    }
    const gardens=[build(0),build(1)];
    return (eyes,side,clock,age)=>gardens.forEach((draw,i)=>draw(eyes?.[i],side==="W",clock,age));
  }
  root.QiArt={fracture,pair};
})(globalThis);
