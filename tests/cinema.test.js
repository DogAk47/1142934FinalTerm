const test=require("node:test");
const assert=require("node:assert/strict");
const T=require("../lib/three.min.js");
const {settle,frame}=require("../js/cinema.js");
const {wave,duration}=require("../js/landing.js");
const {carpNormals}=require("../js/rendering.js");

test("the reused koi normals match Three for fins, curved surfaces and collapsed triangles",()=>{
  for(const [n,m] of [[63,36],[36,52],[23,2],[Math.round(33*.64),Math.round(23*.68)]]){
    const geo=new T.BufferGeometry(),positions=new Float32Array((n+1)*(m+1)*3);
    const indices=[],normals=new Float32Array(positions.length);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=i*(m+1)+j;
      indices.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);
    }
    geo.setIndex(indices);
    geo.setAttribute("position",new T.BufferAttribute(positions,3));
    for(const phase of [.34,1.5,0,2.9]){
      for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        const p=3*(i*(m+1)+j),u=i/n,v=j/m;
        positions[p]=u*phase;
        positions[p+1]=Math.cos(v*2*Math.PI)*u*phase;
        positions[p+2]=Math.sin(u*4+phase)*v*phase;
      }
      geo.computeVertexNormals();
      carpNormals(positions,geo.index.array,normals);
      assert.deepEqual(normals,geo.attributes.normal.array);
    }
  }
});

test("a partially painted result survives a skip, and resizes or new scores discard stale work",()=>{
  const Go=require("../js/go.js"),Record=require("../js/record.js");
  const moves=Go.replay(Go.demo),board=Go.position(moves),score=Go.score(board,new Set());
  const nodes=new Map(),context={setTransform(){},clearRect(){}};
  function node(){
    return {hidden:true,style:{},clientWidth:950,clientHeight:540,getContext:()=>context,
      setAttribute(){},replaceChildren(){},appendChild(){},addEventListener(){}};
  }
  const root={querySelector(s){
    if(!nodes.has(s))nodes.set(s,node());
    return nodes.get(s);
  }};
  const painted=[];
  const art={
    *paintBase(c,width,height,aw,ah,report){
      yield;
      const grid={width,height,score:report.score};
      painted.push(grid);
      return grid;
    },
    areas(c,grid,points){return points.length;}
  };
  const window={QiRecord:Record,QiPainting:art,devicePixelRatio:1};
  const code=require("node:fs").readFileSync(require.resolve("../js/result.js"),"utf8");
  require("node:vm").runInNewContext(code,{window,performance,document:{createElement:node}});
  const view=window.createResult(root,{bindHover(){}}),panel=root.querySelector(".verdict");
  const args=[moves,score,null,true];
  const partial=()=>{
    // Stop as soon as the first canvas has been sized, before the painting is complete.
    for(let i=0;i<8&&!root.querySelector(".ink-board").width;i++)view.prepare(...args);
    assert.equal(view.prepare(...args),false);
    assert.equal(panel.hidden,true);
    assert.equal(panel.style.visibility,"");
  };
  partial();
  panel.hidden=false;
  view.show(...args,false);
  assert.equal(painted.length,1);
  assert.match(root.querySelector(".b-score").textContent,/45 子/);
  panel.hidden=true;
  assert.equal(view.stage(...args).grid,painted[0]);
  view.invalidate();
  view.prepare(...args);
  view.prepare(...args);
  root.querySelector(".ink-page").clientWidth=440;
  view.invalidate();
  const resized=view.stage(...args);
  assert.equal(resized.grid.width,440);
  assert.equal(view.stage(...args),resized);
  assert.equal(painted.length,2);
  const next=Go.resignation(board,"B");
  const final=view.stage(moves,next,null,false);
  assert.equal(final.grid.score,next);
  assert.equal(painted.length,3);
  assert.equal(panel.hidden,true);
});

test("the ink arrives only after the island is registered with the final sheet",()=>{
  assert.deepEqual(settle(0),{fit:0,lift:0,ink:0});
  let previous=settle(0);
  for(let i=1;i<=194;i++){
    const pose=settle(i/100);
    assert.ok(pose.fit>=previous.fit&&pose.ink>=previous.ink);
    assert.ok(pose.lift>=0&&pose.lift<=1);
    if(pose.ink>0){
      assert.equal(pose.fit,1);
      assert.equal(pose.lift,0);
    }
    previous=pose;
  }
  assert.ok(settle(.4).lift>.8);
  assert.deepEqual(previous,{fit:1,lift:0,ink:1});
});

test("all 81 intersections project to the measured paper grid in both orientations",()=>{
  for(const [w,h,x,y,space] of [[1280,640,218,92,56],[375,742,82,65,27],[844,336,121,48,30],[320,564,70,52,23]]){
    const cam=new T.PerspectiveCamera(30,w/h,.1,95);
    const tilt=Math.PI/2-.000001,eye=28;
    cam.position.set(0,eye*Math.sin(tilt),eye*Math.cos(tilt));
    cam.lookAt(0,0,0);cam.updateMatrixWorld(true);
    const target=frame({x,y,space},w,h,eye,cam.fov);
    cam.zoom=target.zoom;cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8]=target.offsetX;
    cam.projectionMatrix.elements[9]=target.offsetY;
    for(let j=0;j<9;j++)for(let i=0;i<9;i++){
      const q=new T.Vector3(i-4,0,j-4).project(cam);
      assert.ok(Math.abs(w*(1+q.x)/2-(x+space*i))<.001);
      assert.ok(Math.abs(h*(1-q.y)/2-(y+space*j))<.001);
    }
  }
});

test("painted and refracted water have a single bounded crest and come to rest",()=>{
  for(const white of [false,true])for(const capture of [false,true]){
    const start=wave(0,white,capture);
    assert.equal(start.radius,.45);assert.equal(start.fade,1);
    if(capture)assert.deepEqual(wave(.073,white,capture),start);
    let last=start;
    for(let i=1;i<=80;i++){
      const step=wave(i/100,white,capture);
      assert.ok(step.radius>=last.radius&&step.fade<=last.fade);
      last=step;
    }
    assert.equal(last.fade,0);
    assert.equal(last.radius,.45+(white?1.64:1.38));
    assert.deepEqual(last,wave(duration,white,capture));
  }
});
