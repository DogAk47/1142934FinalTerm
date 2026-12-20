const test=require("node:test");
const assert=require("node:assert/strict");
const {fallTime,pose,duration}=require("../js/landing.js");
const show=require("../js/showcase.js");

test("each drop has one contact followed by a small rebound and a settling shadow",()=>{
  for(const capture of [false,true]){
    const fall=fallTime(capture);
    const start=pose(0,capture),mid=pose(fall/2,capture),hit=pose(fall,capture);
    assert.ok(start.lift>mid.lift&&mid.lift>0);
    assert.ok(start.shadow<mid.shadow&&mid.shadow<1);
    assert.equal(mid.landed,false);
    assert.deepEqual(hit,{landed:true,lift:0,impact:0,shadow:1});
    const bounce=pose(fall+.046,capture);
    assert.ok(bounce.lift>0&&bounce.lift<.06);
    for(const t of [.10,duration,10]){
      const rest=pose(fall+t,capture);
      assert.equal(rest.lift,0);
      assert.equal(rest.shadow,1);
      assert.equal(rest.landed,true);
    }
  }
});

test("capture slows the fracture without reversing time or delaying scale arrival",()=>{
  const fall=fallTime(true);
  let previous=0;
  for(let i=1;i<=800;i++){
    const t=i/1000,frame=pose(fall+t,true);
    assert.ok(frame.impact>previous);
    if(i<=120)assert.ok(frame.impact<t);
    if(i>=620)assert.ok(Math.abs(frame.impact-t)<1e-10);
    previous=frame.impact;
  }
});

test("ordinary stones are at rest before the fastest demonstration reply",()=>{
  const spacing=Math.min(...show.moves.slice(1).map((t,i)=>t-show.moves[i]));
  const next=pose(spacing,false);
  assert.equal(next.landed,true);
  assert.equal(next.lift,0);
  assert.ok(next.impact>.10);
});
