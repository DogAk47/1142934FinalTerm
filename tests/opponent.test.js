const test = require("node:test");
const assert = require("node:assert/strict");
const go = require("../js/go.js");
const ai = require("../js/opponent.js");

const levels = ["easy","normal","hard"];
// A fixed number of games makes the advanced level repeatable on any computer.
const quick = {games:600,time:60000};
const decide = (history,level,random=()=>.5,budget=quick) => {
  const reader = ai.think(history,level,random,budget);
  let step, chunks = 0;
  do { step = reader.next(); chunks++; } while (!step.done);
  return { p:step.value, chunks };
};

test("the default opponent uses the advanced search", () => {
  const moves = go.replay(["C3","G7","D3"]);
  assert.equal(ai.defaultLevel,"hard");
  assert.deepEqual(decide(moves),decide(moves,"hard"));
});

// Alternate two lists of stones into one legal record.
const pair = (black,white) => {
  const light = white.split(" ");
  return go.replay(black.split(" ").flatMap((p,i)=>[p,light[i]]).filter(Boolean));
};
// The board is split down the middle, so the lower-left corner decides the game.
const wall = "E1 E2 E3 E4 E5 E6 E7 E8 E9 A3 B3 C3 D3 B7 C5 C7 B5";
const corner = "F1 F2 F3 F4 F5 F6 F7 F8 F9 A2 B2 C2 D2 D1 H7 H3 H5";

test("the advanced level finds the one point that kills or saves a deciding group", () => {
  for (const seed of [.2,.5,.8]) {
    assert.equal(decide(pair(wall,corner),"hard",()=>seed).p,"B1");
    assert.equal(decide(pair(wall+" D7",corner),"hard",()=>seed).p,"B1");
  }
});

// Drive the clock by hand: every reading costs a fixed number of milliseconds.
function clocked(cost,run){
  let time=1000;
  const own=Object.getOwnPropertyDescriptor(performance,"now");
  Object.defineProperty(performance,"now",{configurable:true,writable:true,value:()=>time+=cost});
  try{return run({get time(){return time;},wait(ms){time+=ms;}});}
  finally{if(own)Object.defineProperty(performance,"now",own);else delete performance.now;}
}

test("advanced thinking ends within one second on a slow computer", () => {
  for (const moves of [[],go.replay(go.demo.slice(0,10)),go.replay(go.demo.slice(0,30))]) clocked(4,clock=>{
    const from=clock.time, {p,chunks}=decide(moves,"hard",()=>.5,{});
    assert.equal(typeof go.move(moves,p),"object");
    assert.ok(chunks>=100);
    assert.ok(clock.time-from<1000,String(clock.time-from));
  });
});

test("a silent worker is answered within one second, then tried once more",()=>{
  const h=workerHarness(),player=ai.createPlayer(h.env,{games:120}),history=go.replay(go.demo.slice(0,10));
  clocked(.05,clock=>{
    for(const round of [1,2,3]){
      const from=clock.time;
      assert.equal(player.poll(history,"hard",0),undefined);
      if(round<3){
        clock.wait(900);
        assert.equal(player.poll(history,"hard"),undefined);
        clock.wait(50);
      }
      let p;
      for(let i=0;i<40&&p===undefined;i++)p=player.poll(history,"hard");
      assert.equal(typeof go.move(history,p),"object");
      assert.ok(clock.time-from<1000,String(clock.time-from));
      // The third turn no longer waits for a worker.
      assert.equal(h.threads.length,Math.min(round,2));
    }
  });
  player.stop();
});

// Run the exact offline Blob source in an isolated context. Deliveries are
// explicit so a test can hold a reply until after cancellation.
function workerHarness(){
  const threads=[];
  let source,revoked=0;
  const env={
    URL:{createObjectURL:()=>"blob:opponent",revokeObjectURL(){revoked++;}},
    Blob:class{constructor(parts){source=parts.join("");}},
    Worker:class{
      constructor(){
        this.self={postMessage:answer=>{this.answer=answer;}};
        require("node:vm").runInNewContext(source,{self:this.self,Math:Object.assign(Object.create(Math),{random:()=>.5})});
        threads.push(this);
      }
      postMessage(data){this.request=data;}
      run(){this.self.onmessage({data:this.request});}
      deliver(data=this.answer){this.onmessage({data});}
      terminate(){this.stopped=true;}
    }
  };
  return {env,threads,get revoked(){return revoked;}};
}

test("offline search reuses a worker and preserves captures, ko, passes and resumed turns",()=>{
  const h=workerHarness(),player=ai.createPlayer(h.env,quick);
  const games=[
    go.replay(go.demo.slice(0,10)),
    go.replay(["B4","B3","C3","A2","B2","A4","A3"]),
    go.replay(["E5",null]),
    go.replay(["E5","C3",null,null],{4:"W"})
  ];
  for(const [i,history] of games.entries()){
    const level=["hard","normal","easy","hard"][i];
    assert.equal(player.poll(history,level),undefined);
    const worker=h.threads[0];
    assert.deepEqual(worker.request.restarts,go.resumptions(history));
    assert.equal(worker.request.level,level);
    worker.run();worker.deliver();
    assert.equal(player.poll(history,level),decide(history,level).p);
  }
  assert.equal(h.threads.length,1);
  assert.equal(h.revoked,1);
  player.stop();assert.ok(h.threads[0].stopped);
});

test("cancelled and out-of-order replies cannot play in a different position",()=>{
  const h=workerHarness(),player=ai.createPlayer(h.env),empty=[],next=go.replay(["E5"]);
  player.poll(empty);
  const first=h.threads[0];
  player.stop();
  player.poll(next);
  const current=h.threads[1];
  first.deliver({id:current.request.id,point:"C3"});
  current.deliver({id:first.request.id,point:"G7"});
  assert.equal(player.poll(next),undefined);
  current.deliver({id:current.request.id,point:"D4"});
  assert.equal(player.poll(next),"D4");
  player.poll(next);
  assert.equal(player.poll(go.replay(["C3"])),undefined);
  assert.ok(current.stopped);
  player.stop();
});

test("blocked workers, failed dispatch and invalid responses use the same incremental search",t=>{
  const history=pair(wall,corner);
  // A stopped clock and fixed luck give every search the same games on any computer.
  t.mock.method(Math,"random",()=>.5);
  clocked(0,()=>{for(const mode of ["denied","send","error","messageerror","occupied"]){
    const h=workerHarness(),player=ai.createPlayer(h.env,quick);
    if(mode==="denied")h.env.Worker=class{constructor(){throw Error("blocked");}};
    if(mode==="send")h.env.Worker.prototype.postMessage=()=>{throw Error("blocked");};
    assert.equal(player.poll(history,"hard",0),undefined);
    const worker=h.threads[0];
    if(mode==="error"||mode==="messageerror")worker["on"+mode]({preventDefault(){}});
    if(mode==="occupied")worker.deliver({id:worker.request.id,point:"E5"});
    let p;
    for(let i=0;i<2000&&p===undefined;i++)p=player.poll(history,"hard",0);
    assert.equal(p,"B1",mode);
    assert.equal(h.revoked,1);
    if(worker)assert.ok(worker.stopped);
    player.stop();
  }});
});

test("the computer can play either colour, without modifying the real board", () => {
  for (const moves of [[],["E5"]]) {
    const history = go.replay(moves);
    const original = JSON.stringify(history);
    for (const level of levels) {
      const {p} = decide(history,level);
      assert.ok(go.points.includes(p));
      assert.equal(go.move(history,p).side,go.turn(history));
      assert.equal(JSON.stringify(history),original);
    }
  }
});

test("the three levels do different amounts of search and can be interrupted", () => {
  const moves = go.replay(["C3","G7","D3"]);
  const costs = levels.map(l=>decide(moves,l).chunks);
  assert.ok(costs[0]<costs[1] && costs[1]<costs[2]);
  const reader = ai.think(moves,"hard");
  assert.equal(reader.next().done,false);
  reader.return();
  assert.equal(reader.next().done,true);
  assert.equal(moves.length,3);
});

test("the lighter levels find a real capture and save a two-stone chain in atari", () => {
  const attack = go.replay(go.demo.slice(0,10));
  const defend = go.replay(["B2","A2","B3","B1","J9","C2","J7","C3","J5","A3"]);
  for (const level of ["easy","normal"]) {
    const take = decide(attack,level).p;
    assert.equal(take,"D4");
    assert.deepEqual(go.move(attack,take).removed,["D5"]);
    const escape = decide(defend,level).p;
    assert.equal(escape,"B4");
    assert.ok(go.connected(go.move(defend,escape).board,"B2").air.length>1);
  }
});

test("the computer respects ko and avoids filling an eye", () => {
  const ko = go.replay(["B4","B3","C3","A2","B2","A4","A3"]);
  const eye = go.replay(["D5","C9","F5","G8","E6","G2","E4","C3","D4","A9","F4","A8","F6","A7","D6","A6"]);
  for (const level of levels) {
    const p = decide(ko,level).p;
    assert.notEqual(p,"B3");
    assert.equal(typeof go.move(ko,p),"object");
    assert.notEqual(decide(eye,level).p,"E5");
  }
});

test("passing depends on the position and two consecutive passes stop play", () => {
  const opening = go.replay(["E5","G7","D5",null]);
  const settled = go.replay(["E5",null]);
  for (const level of levels) {
    assert.notEqual(decide(opening,level).p,null);
    assert.equal(decide(settled,level).p,null);
    assert.equal(decide(go.replay(go.demo),level).p,null);
  }
});

test("computer self-play reaches counting and produces a replayable game", () => {
  let seed = 211;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  const history = [];
  while (!go.passed(history) && history.length<180) {
    const p = decide(history,"normal",random).p;
    const move = go.move(history,p);
    assert.equal(typeof move,"object");
    history.push(move);
  }
  assert.ok(go.passed(history));
  assert.ok(history.some(s=>s.removed.length>0));
  const replay = go.replay(history.map(m=>m.p));
  assert.deepEqual(go.position(replay),go.position(history));
  assert.deepEqual(go.score(go.position(replay)),go.score(go.position(history)));
});

test("advanced self-play stays legal until both sides pass", () => {
  let seed = 97;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  const history = [];
  while (!go.passed(history) && history.length<240) {
    const move = go.move(history,decide(history,"hard",random,{games:120,time:60000}).p);
    assert.equal(typeof move,"object");
    history.push(move);
  }
  assert.ok(go.passed(history));
});

test("the advanced level agrees to finish a won game that still has dead stones", () => {
  // White passes with a hopeless stone on B3 while its other stones hold the right side.
  const black = "D1 D2 D3 D4 D5 D6 D7 D8 D9 G1 G2 G3 G4 G5 G6 G7 G8 G9 B5 C3 B2 A4".split(" ");
  const white = "H1 H2 H3 H4 H5 H6 H7 H8 H9 B3".split(" ");
  const history = go.replay(black.flatMap((p,i)=>[p,white[i]??null]));
  const area = go.score(go.position(history));
  assert.equal(go.turn(history),"B");
  assert.ok(area.winner==="B" && area.neutral>2);
  assert.equal(decide(history,"hard").p,null);
  // The side that is behind plays on instead of accepting the loss.
  assert.notEqual(decide(go.replay(black.slice(0,21).flatMap((p,i)=>[p,white[i]??(i<20?null:"J5")]).concat(null)),"hard").p,null);
});
