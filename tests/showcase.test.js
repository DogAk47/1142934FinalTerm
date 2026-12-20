const test = require("node:test");
const assert = require("node:assert/strict");
const Go = require("../js/go.js");
const Life = require("../js/life.js");
const qi = require("../js/breath.js");
const show = require("../js/showcase.js");

const replay = Go.replay(Go.demo);

test("every illuminated connection is orthogonal, unique and part of the observed string", () => {
  const g = {stones:["H4","J4","H3","J3"]};
  const edges = qi.links(g,"J4");
  assert.equal(edges.length,4);
  assert.equal(edges.filter(e=>e.from==="J4"&&e.d===0).length,2);
  assert.equal(new Set(edges.map(e=>[e.from,e.to].sort().join(""))).size,edges.length);
  for(const e of edges)assert.ok(Go.adjacent(e.from).includes(e.to));
  assert.deepEqual(qi.links(null,"J3"),[]);
  assert.deepEqual(qi.links({stones:["D5","E6"]},"D5"),[]);
});

test("the D5 string accelerates at two liberties and again at atari",()=>{
  const groups=[6,7,9].map(n=>Life.inspect(replay[n-1].board).at.D5);
  assert.deepEqual(groups.map(g=>g.air.length),[3,2,1]);
  assert.ok(qi.pace(groups[0]) < qi.pace(groups[1]));
  assert.ok(qi.pace(groups[1]) < qi.pace(groups[2]));
  const alive=Life.inspect(Go.position(Go.replay(Life.examples.pine))).living[0];
  assert.ok(qi.pace(alive)<qi.pace(groups[1]));
});

test("a rescue requires the original stones to survive and regain liberties",()=>{
  const before = Go.replay(Life.examples.danger);
  const after = Go.move(before,"C5");
  const {rescued}=Life.changes(Go.position(before),after.board);
  assert.equal(rescued.length,1);
  assert.deepEqual(rescued[0].stones.slice().sort(),["C5","D5","E5","F5"]);
  assert.equal(rescued[0].air.length,3);
  assert.deepEqual(Life.changes(replay[9].board,replay[10].board).rescued,[]);
  assert.deepEqual(Life.changes(after.board,after.board).rescued,[]);
});

test("showcase cues follow the actual record from the atari to the final score",()=>{
  assert.equal(show.moves.length,Go.demo.length);
  assert.ok(show.moves.every((t,i)=>!i||t>show.moves[i-1]));
  assert.ok(show.moves[4]<show.sight && show.sight<show.moves[5]);
  assert.deepEqual(show.moves.map((t,i)=>show.chapter(t,i+1)).filter((v,i,arr)=>!i||v!==arr[i-1]),[0,1,2,3,4,5]);
  for(let n=1;n<=replay.length;n++){
    const focus=show.subject(n);
    if(focus)assert.ok(replay[n-1].board[focus]);
    if(show.chapter(show.moves[n-1],n)===2){
      assert.equal(focus,"D5");
      assert.deepEqual(Life.inspect(replay[n-1].board).at.D5.air,["D4"]);
    }
  }
  assert.equal(replay[10].p,"D4");
  assert.deepEqual(replay[10].removed,["D5"]);
  assert.ok(show.moves[11]-show.moves[10]>2.4);
  assert.ok(Go.passed(replay));
  assert.deepEqual(Go.score(Go.position(replay)).totals,{B:45,W:36});
  assert.ok(show.end-show.moves.at(-1)>2);
  assert.ok(Math.abs(show.end+5+7.01-40)<.1);
});

test("pausing and background gaps do not fast-forward the presentation clock",()=>{
  const clock=show.clock();
  assert.equal(clock.advance(500),0);
  assert.equal(clock.advance(750),.25);
  clock.hold();
  assert.equal(clock.advance(120750),.25);
  assert.equal(clock.advance(121000),.5);
  assert.equal(clock.advance(221000),1);
  assert.equal(show.camera(12).focus,1);
  assert.equal(show.camera(26).overhead,1);
});
