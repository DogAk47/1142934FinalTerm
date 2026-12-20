/* Presentation budgets only. Match, camera and music keep their own clocks. */
(function(root){
  "use strict";
  // Carry fractional frames forward on 60/90/120/144 Hz displays. Never repay a
  // background tab's missed frames, and react immediately to a change of pace.
  function cadence(){
    let rate=0,next=0;
    return {
      reset(){rate=0;},
      due(now,fps){
        const step=1000/fps;
        if(rate!==fps||now>=next+step)next=now;
        else if(now+.8<next)return false;
        rate=fps;next+=step;
        return true;
      }
    };
  }
  // Start at native resolution on a typical laptop, with a bounded pixel
  // budget on scaled displays and projectors. UI text stays at CSS resolution.
  function sceneScale(width,height,density,tier){
    const pixels=Math.max(1,width*height);
    const ratio=[.82,Math.max(1,Math.min(1.15,density)),Math.max(1.2,Math.min(1.6,density))][tier];
    return Math.min(ratio,Math.sqrt([980000,1550000,2800000][tier]/pixels));
  }
  function startingTier(samples){
    // Keep the starting resolution independent of optional depth trials.
    samples=samples.filter(s=>!s.alternate);
    if(samples.length<4)return 1;
    const upper=key=>samples.map(s=>s[key]).sort((a,b)=>a-b)[Math.ceil(samples.length*.75)-1];
    const gap=upper("gap"),work=upper("work");
    if(gap>=40||work>=25)return 0;
    return gap<=22&&work<=11?2:1;
  }
  // Time the actual pond and board, including a GPU completion check when
  // supported. Never wait synchronously or enqueue many draws on a slow GPU.
  function calibrate(context,draw,valid,progress){
    return new Promise(resolve=>{
      const samples=[];
      let token=null,frame=0,issued=0,started=0,work=0,done=false,alternate=false;
      let fences=!!(context.fenceSync&&context.clientWaitSync&&context.deleteSync);
      const release=()=>{
        if(!token)return;
        try{context.deleteSync(token);}catch{}
        token=null;
      };
      function finish(tier){
        if(done)return;
        done=true;release();clearTimeout(timer);cancelAnimationFrame(frame);
        document.removeEventListener("visibilitychange",interrupt);
        resolve(tier);
      }
      const interrupt=()=>finish(1);
      const timer=setTimeout(()=>finish(valid()&&issued>=3&&samples.length<4?0:startingTier(samples)),750);
      function tick(){
        if(done)return;
        if(!valid()||document.hidden){interrupt();return;}
        if(token){
          try{
            const status=context.clientWaitSync(token,0,0);
            if(status===context.TIMEOUT_EXPIRED){frame=requestAnimationFrame(tick);return;}
            if(status===context.WAIT_FAILED)fences=false;
          }catch{fences=false;}
          release();
        }
        const now=performance.now();
        if(issued>2){
          samples.push({gap:now-started,work,alternate});
          if(samples.length>=10){finish(startingTier(samples));return;}
        }
        try{
          progress(issued/12);
          started=performance.now();
          alternate=draw(started)===true;
          work=performance.now()-started;
          issued++;
        }catch{interrupt();return;}
        if(fences){
          try{
            token=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0);
            if(token)context.flush();
          }catch{release();fences=false;}
        }
        frame=requestAnimationFrame(tick);
      }
      document.addEventListener("visibilitychange",interrupt);
      frame=requestAnimationFrame(tick);
    });
  }
  // Compare elapsed time to the sum of the requested frame intervals, not the
  // refresh rate. One expensive frame should not change the quality setting.
  function adaptiveQuality(initial=2){
    let tier=initial,elapsed=0,budget=0,work=0,stable=0,delayed=0;
    function reset(){elapsed=budget=work=stable=delayed=0;}
    return {
      get tier(){return tier;},
      reset,
      restart(start=initial){initial=tier=start;reset();},
      sample(gap,cost,fps){
        if(gap<=0||gap>300){reset();return false;}
        const target=1000/fps;
        elapsed+=gap;budget+=target;work+=cost;
        if(gap>target*1.20)delayed+=target;
        if(elapsed<1600)return false;
        const slow=(elapsed>budget*1.27&&delayed>=budget*.25)||work>budget*.87;
        const light=elapsed<budget*1.10&&work<budget*.62;
        // An idle 30 fps board provides no evidence that a heavier 60 fps
        // action scene will fit. Only promote above the probe after real action.
        const ceiling=fps>=60?2:initial;
        stable=light&&tier<ceiling?stable+elapsed:0;
        elapsed=budget=work=delayed=0;
        if(slow&&tier>0)tier--;
        else if(stable>=6400&&tier<ceiling)tier++;
        else return false;
        stable=0;return true;
      }
    };
  }
  function terrainScale(width,height,moving,tier){
    if(!moving)return Math.min(1.44,1200/width);
    return Math.min(1,Math.sqrt([53000,76000,108000][tier]/(width*height)));
  }
  // The camera can keep easing after the gesture ends. Compare the actual
  // matrices to include off-centre projection and the last easing frames.
  function boardCache(camera){
    const view=camera.matrixWorldInverse.clone(),projection=camera.projectionMatrix.clone();
    let dirty=true,redraw=true,hover,height;
    return {
      invalidate(){dirty=true;},
      update(){
        if(!dirty&&view.equals(camera.matrixWorldInverse)&&projection.equals(camera.projectionMatrix))return false;
        view.copy(camera.matrixWorldInverse);projection.copy(camera.projectionMatrix);
        dirty=false;redraw=true;
        return true;
      },
      needsMarks(animated,blocked,profile){
        const draw=redraw||animated||hover!==blocked||height!==profile;
        // Clear the last animated frame once before reusing the still overlay.
        redraw=animated;hover=blocked;height=profile;
        return draw;
      }
    };
  }
  // Skip the extra draw when stones cover few pixels or use the macro mesh.
  function stoneDepthAllowed(count,level,spacing){
    return count>=16&&level<2&&spacing>=64;
  }
  // Compare like-for-like frames. Index 0 always denotes the existing path.
  // Each round visits every path, alternating the order to limit drift.
  function fasterPath(samples){
    const sorted=samples.map(row=>row.slice().sort((a,b)=>a-b));
    const n=sorted[0].length;
    const median=row=>(row[n/2-1]+row[n/2])/2;
    const spread=row=>row[Math.floor(n*.75)]-row[Math.floor(n*.25)];
    const slow=row=>row[Math.ceil(n*.95)-1];
    const base=sorted[0],cost=median(base);
    if(spread(base)>cost*.25)return 0;
    let best=0;
    for(let i=1;i<sorted.length;i++){
      const row=sorted[i],time=median(row);
      if(time>=median(sorted[best])||cost-time<Math.max(.1,cost*(n<8?.05:.03)))continue;
      if(spread(row)>time*.25||slow(row)>slow(base)*1.02)continue;
      const wins=samples[i].filter((ms,k)=>ms<samples[0][k]).length;
      if(wins>=(n<8?n:Math.ceil(n*2/3)))best=i;
    }
    return best;
  }

  // Only wrap draws the game already scheduled. No extra frames, blocking
  // waits or pixel readbacks. A missing or failed timer leaves the old path.
  function depthProbe(gl){
    let ext;
    try{ext=gl?.getExtension("EXT_disjoint_timer_query_webgl2");}catch{}
    const choices=new Map(),interrupted=new Set(),pending=[];
    let trial=null;
    function cancel(){
      // Allow one fresh trial after an interruption. Rapid moves should
      // never turn a short comparison into continuous profiling.
      if(trial&&trial.issued&&!choices.has(trial.key)){
        if(interrupted.has(trial.key))choices.set(trial.key,trial.paths[0]);
        else interrupted.add(trial.key);
      }
      for(const {query} of pending)try{gl.deleteQuery(query);}catch{}
      pending.length=0;trial=null;
    }
    function reset(){cancel();choices.clear();interrupted.clear();}
    function fail(){reset();ext=null;}
    function collect(){
      if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error("Disjoint GPU timer");
      while(pending.length){
        const {query,slot}=pending[0];
        if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))break;
        const ms=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
        if(!(ms>0&&ms<250))throw Error("Invalid GPU sample");
        trial.samples[slot].push(ms);
        gl.deleteQuery(query);pending.shift();
      }
    }
    function draw(view,stones,hills,steady,render,warming=false){
      if(!ext||(!stones&&!hills)){
        if(trial)cancel();
        render(stones,false);return false;
      }
      // Bit 0 selects stone depth, bit 1 selects the opaque mountain range.
      const mask=(stones?1:0)|(hills?2:0),key=view+":"+mask;
      const base=mask&1;
      if(trial&&(trial.key!==key||!steady))cancel();
      let path=choices.get(key)??base,timing=false;
      if(steady&&!choices.has(key)){
        try{
          if(!trial){
            const paths=mask===3?[1,3,0,2]:[base,base^mask];
            trial={key,paths,samples:paths.map(()=>[]),rounds:warming?4:12,frames:0,issued:0};
          }
          collect();
          const {paths,samples,rounds,issued}=trial;
          const total=rounds*paths.length;
          const frame=trial.frames++;
          if(issued===total&&!pending.length){
            path=paths[fasterPath(samples)];
            choices.set(key,path);cancel();
          }else if(frame>total+24){
            choices.set(key,base);cancel();
          }else if(frame<paths.length){
            // Warm each program once outside the timed samples.
            path=paths[frame];
          }else if(issued<total&&pending.length<3){
            if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))throw Error("GPU timer busy");
            // Distant wakes normally refresh on alternate idle frames. Pair
            // adjacent draws so all paths see both halves of that cadence.
            const turn=warming?issued:Math.floor(issued/2);
            const i=turn%paths.length;
            const slot=Math.floor(turn/paths.length)%2?paths.length-1-i:i;
            const query=gl.createQuery();
            if(!query)throw Error("GPU timer unavailable");
            pending.push({query,slot});
            gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
            timing=true;path=paths[slot];trial.issued++;
          }
        }catch{fail();path=base;}
      }
      let drawn=false;
      try{render(!!(path&1),!!(path&2));drawn=true;}
      finally{
        if(timing)try{gl.endQuery(ext.TIME_ELAPSED_EXT);}catch{fail();}
        if(!drawn)cancel();
      }
      return path!==base;
    }
    return {draw,cancel,reset};
  }
  // Pinch and wheel movement can hover at a boundary for several frames.
  // Use different thresholds in each direction so highlights stay steady.
  function stoneDetail(zoom,previous){
    if(zoom>=(previous===2?3.55:3.85))return 2;
    if(zoom>=(previous>=1?1.65:1.85))return 1;
    return 0;
  }
  function stoneSegments(level,flower){
    // The eight-lobed flower needs a multiple of eight around the rim.
    if(level===0)return {sides:40,rows:16};
    if(level===1)return {sides:64,rows:20};
    return {sides:flower?112:80,rows:32};
  }
  // Stable stones only translate on the board. In local space the eye lies
  // inside a square of half-width 4 around the camera (one corner per board
  // corner). Retain a triangle if it faces ANY point in that square. This
  // keeps one shared index for the whole board and the instanced depth pass.
  function stoneFaces(positions,indices){
    const planes=new Float64Array(indices.length/3*4);
    for(let i=0,j=0;i<indices.length;i+=3,j+=4){
      const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
      const x=positions[a],y=positions[a+1],z=positions[a+2];
      const ux=positions[b]-x,uy=positions[b+1]-y,uz=positions[b+2]-z;
      const vx=positions[c]-x,vy=positions[c+1]-y,vz=positions[c+2]-z;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const length=Math.hypot(nx,ny,nz);
      // A lathe emits one collapsed triangle per segment at each pole.
      if(!length){planes[j+3]=-Infinity;continue;}
      planes[j]=nx;planes[j+1]=ny;planes[j+2]=nz;
      planes[j+3]=4*(Math.abs(nx)+Math.abs(nz))-nx*x-ny*y-nz*z+.02*length;
    }
    return (out,eye,scale)=>{
      // Invert the vertex shader's height transform. Include the raised
      // hover preview as well as stones resting on the board.
      const y=eye.y/scale-.19,preview=y-.048/scale;
      let count=0;
      for(let i=0,j=0;i<indices.length;i+=3,j+=4){
        const ny=planes[j+1];
        if(planes[j]*eye.x+ny*(ny<0?preview:y)+planes[j+2]*eye.z+planes[j+3]<0)continue;
        out[count++]=indices[i];out[count++]=indices[i+1];out[count++]=indices[i+2];
      }
      return count;
    };
  }
  // A grove collapses to its anchor only when *all* four texels used for
  // bilinear sampling are outside whiteAt's transition, with a safety margin.
  function hiddenGrove(field,size,x,z,side){
    const col=Math.floor((x/16+.5)*size-.5),row=Math.floor((z/16+.5)*size-.5);
    if(col<0||row<0||col+1>=size||row+1>=size)return false;
    const a=(row*size+col)*4,b=a+size*4;
    return side>0?Math.max(field[a],field[a+4],field[b],field[b+4])<=80:
      Math.min(field[a],field[a+4],field[b],field[b+4])>=175;
  }
  // Chunks retain the original triangle order, including coplanar details.
  // Bounds cover both the rest pose and the fully contracted vegetation.
  function gardenFaces(T,positions,motion,groves){
    const groups=[];
    function span(first,last,grove){
      if(first===last)return;
      const chunks=[];
      for(let start=first;start<last;start+=384){
        const end=Math.min(last,start+384),box=new T.Box3();
        const lo=box.min,hi=box.max;
        if(grove){lo.set(grove[2],grove[3],grove[4]);hi.copy(lo);}
        let bend=0;
        for(let i=start*3;i<end*3;i+=3){
          const x=positions[i],y=positions[i+1],z=positions[i+2];
          lo.x=Math.min(lo.x,x);lo.y=Math.min(lo.y,y);lo.z=Math.min(lo.z,z);
          hi.x=Math.max(hi.x,x);hi.y=Math.max(hi.y,y);hi.z=Math.max(hi.z,z);
          bend=Math.max(bend,Math.abs(motion[i+1]));
        }
        // The shader's lateral motion is bounded by 2 * wind (<= 2.25).
        // Positive heights scale by at most 1.08 at normal terrain height.
        box.expandByScalar(.02+5*bend);
        lo.y=Math.min(lo.y,0);hi.y=Math.max(0,hi.y)*1.08;
        chunks.push({start,end,box});
      }
      groups.push({grove,chunks});
    }
    let first=0;
    for(const grove of groves){
      span(first,grove[0],null);span(grove[0],grove[1],grove);
      first=grove[1];
    }
    span(first,positions.length/3,null);
    return (out,field,size,frustum,prior=null)=>{
      let count=0;
      for(const {grove,chunks} of groups){
        if(grove&&hiddenGrove(field,size,grove[2],grove[4],grove[5])&&
            (!prior||hiddenGrove(prior,size,grove[2],grove[4],grove[5])))continue;
        for(const {start,end,box} of chunks){
          if(frustum&&!frustum.intersectsBox(box))continue;
          for(let i=start;i<end;i++)out[count++]=i;
        }
      }
      return count;
    };
  }
  // carpGrid owns tightly packed, indexed Float32 XYZ buffers. Match Three's
  // face order and round after each addition, including along the fin seams.
  function carpNormals(position,index,normal){
    normal.fill(0);
    for(let i=0;i<index.length;i+=3){
      const p=3*index[i],q=3*index[i+1],r=3*index[i+2];
      const ax=position[r]-position[q],ay=position[r+1]-position[q+1],az=position[r+2]-position[q+2];
      const bx=position[p]-position[q],by=position[p+1]-position[q+1],bz=position[p+2]-position[q+2];
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
      normal[p]+=x;normal[p+1]+=y;normal[p+2]+=z;
      normal[q]+=x;normal[q+1]+=y;normal[q+2]+=z;
      normal[r]+=x;normal[r+1]+=y;normal[r+2]+=z;
    }
    for(let i=0;i<normal.length;i+=3){
      const x=normal[i],y=normal[i+1],z=normal[i+2];
      const scale=1/(Math.sqrt(x*x+y*y+z*z)||1);
      normal[i]=x*scale;normal[i+1]=y*scale;normal[i+2]=z*scale;
    }
  }
  const api={cadence,adaptiveQuality,sceneScale,startingTier,calibrate,terrainScale,boardCache,stoneDepthAllowed,depthProbe,
    stoneDetail,stoneSegments,stoneFaces,gardenFaces,carpNormals};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.QiRendering=api;
})(globalThis);
