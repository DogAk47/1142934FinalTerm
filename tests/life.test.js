const test = require("node:test");
const assert = require("node:assert/strict");
const Go = require("../js/go.js");
const Life = require("../js/life.js");

function board(black, white="") {
  const position = {};
  for (const [side,row] of [["B",black],["W",white]]) {
    for (const p of row.split(" ").filter(Boolean)) position[p]=side;
  }
  return position;
}

test("atari follows the opponent string and disappears when the last liberty is extended",()=>{
  const history=Go.replay(Life.examples.danger);
  const after=Go.position(history);
  const dangers=Life.changes(history.at(-2).board,after).threatened;
  assert.equal(dangers.length,1);
  assert.equal(dangers[0].side,"W");
  assert.equal(dangers[0].stones.length,3);
  assert.deepEqual(dangers[0].air,["C5"]);
  assert.equal(Life.suggest(after).dead.size,0);
  const saved=Go.move(history,"C5").board;
  assert.equal(Life.inspect(saved).atari.length,0);
  assert.equal(Life.inspect(saved).at.D5.air.length,3);
  assert.equal(Life.inspect(after).at.D5.air.length,1);
});

test("the second eye triggers once for either colour, and the opponent cannot fill either point",()=>{
  for(const key of ["pine","lotus"]) {
    const moves=Go.replay(Life.examples[key]);
    const position=Go.position(moves),previous=moves.at(-2).board;
    const {born}=Life.changes(previous,position);
    assert.equal(born.length,1);
    assert.equal(born[0].side,key==="pine"?"B":"W");
    assert.deepEqual(born[0].eyes,["C5","G5"]);
    assert.equal(Life.inspect(previous).living.length,0);
    assert.equal(Life.changes(position,position).born.length,0);
    for(const p of born[0].eyes)assert.match(Go.move(moves,p),/無氣/);
    const report=Life.suggest(position);
    assert.ok(born[0].stones.every(s=>report.alive.has(s)&&!report.dead.has(s)));
    moves.push(Go.move(moves,null));
    const larger=Go.move(moves,"E5").board;
    assert.equal(Life.inspect(larger).living.length,1);
    assert.equal(Life.changes(position,larger).born.length,0);
    assert.equal(Life.inspect(Go.move(moves,"C5").board).living.length,0);
  }
});

test("adjacent spaces are one eye, and a false eye with a weak boundary does not give life",()=>{
  const one=Life.inspect(board("A2 B2 C2 C1"));
  assert.equal(one.at.A2.eyes.length,1);
  assert.equal(one.at.A2.alive,false);
  const split=Life.inspect(board("A2 B2 B1 C2 D1"));
  assert.deepEqual(split.at.B1.eyes,["A1"]);
  assert.equal(split.living.length,0);
  const joined=board("A2 B2 B1 C2 D1 D2","A3 B3 C3 D3 E3 E2 E1");
  assert.equal(Life.inspect(joined).at.B1.alive,true);
  assert.deepEqual(Life.inspect(joined).at.B1.eyes,["A1","C1"]);
  assert.equal(Life.suggest(joined).dead.size,0);
});

test("a trapped one-eye chain is dead, while a one-eye group with an exit is left for review",()=>{
  const ring="C3 D3 E3 F3 G3 G4 G5 G6 G7 F7 E7 D7 C7 C6 C5 C4";
  const white="D4 E4 F4 F5 F6 E6 D6 D5";
  const sealed=board(ring,white);
  assert.deepEqual(Life.suggest(sealed).dead,new Set(white.split(" ")));
  const open=board(ring.replace("G5 ",""),white);
  assert.equal(Life.suggest(open).dead.size,0);
});

test("automatic proposals are editable, reversible, and do not change the record",()=>{
  const history=Go.replay(Life.examples.count), source=Go.position(history);
  const before=Go.keyOf(source);
  assert.equal(Go.passed(history),true);
  const proposed=Life.suggest(source).dead;
  assert.deepEqual(proposed,new Set(["E5","F5"]));
  const marked=new Set(proposed);
  assert.deepEqual(Go.score(source,marked).totals,{B:43.5,W:37.5});
  Go.toggleGroup(source,marked,"E5");
  assert.equal(marked.size,0);
  assert.deepEqual(Go.score(source,marked).totals,{B:40.5,W:40.5});
  assert.deepEqual(Life.suggest(source).dead,proposed);
  assert.equal(Go.keyOf(source),before);
});

test("ko, shared liberties in seki, the empty board and the original demo are left intact",()=>{
  const ko=Go.position(Go.replay(["B4","B3","C3","A2","B2","A4","A3"]));
  const seki={};
  for(const p of Go.points) if(!["E4","E6"].includes(p)) seki[p]=p[0]<"E"?"B":"W";
  assert.equal(Life.inspect(seki).groups.length,2);
  for(const g of Life.inspect(seki).groups)assert.equal(g.air.length,2);
  for(const b of [ko,seki,{},Go.position(Go.replay(Go.demo))])assert.equal(Life.suggest(b).dead.size,0);
});
