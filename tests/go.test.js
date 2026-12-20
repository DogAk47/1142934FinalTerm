const test = require("node:test");
const assert = require("node:assert/strict");
const go = require("../js/go.js");

test("corners, edges, the centre and chains share distinct orthogonal liberties", () => {
  assert.equal(go.points.length, 81);
  assert.deepEqual([go.adjacent("A9").length, go.adjacent("H1").length, go.adjacent("E5").length], [2,3,4]);
  const board = { B2:"B", C2:"B", B3:"B", C3:"W", A1:"B" };
  const group = go.connected(board,"B2");
  assert.equal(group.stones.length,3);
  assert.deepEqual(group.air.sort(),["A2","A3","B1","B4","C1","D2"]);
  assert.equal(go.connected(board,"A1").stones.length,1);
  assert.equal(typeof go.move([], "I5"),"string");
});

test("a move takes multiple enemy groups before checking suicide", () => {
  const record = go.replay(["C1","B1","B2","A2","A3",null]);
  const move = go.move(record,"A1");
  assert.deepEqual(move.removed.sort(),["A2","B1"]);
  assert.deepEqual(go.connected(move.board,"A1").air.sort(),["A2","B1"]);
  assert.equal(go.position(record).A2,"W");
  record.push(move); record.pop();
  assert.equal(go.position(record).A1,undefined);
  assert.equal(go.turn(record),"B");
});

test("suicide and occupied intersections do not change the position", () => {
  const record = go.replay(["H3","A2","F4","B1"]);
  assert.match(go.move(record,"A1"),/無氣/);
  assert.match(go.move(record,"A2"),/已有/);
  assert.equal(record.length,4);
});

test("positional superko, including repetition separated by passes", () => {
  const record = go.replay(["B4","B3","C3","A2","B2","A4","A3"]);
  assert.deepEqual(record.at(-1).removed,["B3"]);
  assert.match(go.move(record,"B3"),/重現/);
  record.push(go.move(record,null));record.push(go.move(record,null));
  assert.ok(go.passed(record));
  assert.match(go.move(record,"B3"),/確認死活/);
  go.resume(record,"W");
  assert.match(go.move(record,"B3"),/重現/);
  record.pop();record.pop();
  record.push(go.move(record,"G7"));record.push(go.move(record,"H7"));
  assert.deepEqual(go.move(record,"B3").removed,["A3"]);
});

test("forbidden markers reject actual suicide, but allow eye fills and capturing on the last liberty", () => {
  const moves=go.replay(["H3","A2","F4","B1"]);
  const before=JSON.stringify(moves);
  assert.deepEqual([...go.forbiddenPoints(moves).keys()],["A1"]);
  assert.equal(JSON.stringify(moves),before);
  moves.push(go.move(moves,null));
  assert.equal(go.forbiddenPoints(moves).size,0);
  moves.pop();
  assert.equal(go.forbiddenPoints(moves).has("A1"),true);
  const capture=go.replay(["C1","B1","B2","A2","A3",null]);
  assert.equal(go.forbiddenPoints(capture).has("A1"),false);
  assert.equal(go.move(capture,"A1").removed.length,2);
  const eye=go.replay(["A2","J9","B1","J8"]);
  assert.equal(go.forbiddenPoints(eye).has("A1"),false);
});

test("a ko marker follows full board history and changes after an exchange", () => {
  const moves=go.replay(["B4","B3","C3","A2","B2","A4","A3"]);
  assert.match(go.forbiddenPoints(moves).get("B3"),/重現/);
  const passed=go.replay(moves.map(m=>m.p).concat(null,null));
  assert.equal(go.forbiddenPoints(passed).size,0);
  go.resume(passed,"W");
  assert.equal(go.forbiddenPoints(passed).has("B3"),true);
  moves.push(go.move(moves,"G7"));
  moves.push(go.move(moves,"H7"));
  assert.equal(go.forbiddenPoints(moves).has("B3"),false);
  moves.splice(-2);
  assert.equal(go.forbiddenPoints(moves).has("B3"),true);
  moves.pop();
  assert.equal(go.forbiddenPoints(moves).has("B3"),false);
});

test("markers equal the unplayable empty points on every demonstration turn", () => {
  const moves=[];
  for(const next of go.demo){
    const hints=go.forbiddenPoints(moves);
    for(const p of go.points){
      assert.equal(hints.has(p), !go.position(moves)[p] && typeof go.move(moves,p)==="string");
    }
    moves.push(go.move(moves,next));
  }
});

test("dead group selection is reversible and scoring leaves the source intact", () => {
  const board = { A2:"B", B1:"B", D4:"W", D5:"W" }, dead = new Set();
  const score = go.score(board);
  assert.deepEqual(score.space,{B:1,W:0});
  assert.equal(score.neutral,76);
  assert.deepEqual(score.totals,{B:41,W:40});
  assert.equal(score.half,38);
  assert.deepEqual(go.score(board,new Set(["D4"])).stones,{B:2,W:0});
  go.toggleGroup(board,dead,"D5");
  assert.equal(dead.size,2);
  assert.equal(go.score(board,dead).totals.B,81);
  assert.equal(board.D4,"W");
  go.toggleGroup(board,dead,"D4");assert.equal(dead.size,0);
  assert.equal(go.score({}).neutral,81);
  assert.deepEqual(go.score({}).totals,{B:40.5,W:40.5});
  assert.equal(go.score({}).winner,"W");
});

test("Tainan nine-line threshold is inclusive, and a shared point counts half for each side", () => {
  const board=Object.fromEntries(go.points.map((p,i)=>[p,i<43?"B":"W"]));
  for(const p of ["A9","J9","A1","J1"])delete board[p];
  const atTarget=go.score(board);
  assert.equal(atTarget.blackTarget,43);
  assert.deepEqual(atTarget.totals,{B:43,W:38});
  assert.equal(atTarget.winner,"B");
  delete board.G5;
  const short=go.score(board);
  assert.deepEqual(short.totals,{B:42.5,W:38.5});
  assert.equal(short.winner,"W");
  assert.deepEqual(short.shared,["G5"]);
  assert.equal(short.owner.G5,undefined);
});

test("disputes preserve both passes and let the claimant play first, including two successive disputes", () => {
  const moves=go.replay(["D5","E5",null,null]);
  assert.throws(()=>go.resume(moves,"X"));
  assert.throws(()=>go.replay(["D5",null,null,"A1"]));
  assert.throws(()=>go.replay(["D5",null],{2:"W"}));
  assert.throws(()=>go.replay(["D5"],{3:"B"}));
  go.resume(moves,"W");
  assert.equal(go.turn(moves),"W");
  assert.equal(go.passed(moves),false);
  assert.equal(go.move(moves,"F5").side,"W");
  moves.push(go.move(moves,null));
  assert.equal(go.passed(moves),false);
  moves.push(go.move(moves,null));
  assert.ok(go.passed(moves));
  go.resume(moves,"B");
  moves.push(go.move(moves,"C5"));
  assert.equal(moves.at(-1).side,"B");
  assert.deepEqual(go.resumptions(moves),{4:"W",6:"B"});
  assert.deepEqual(go.replay(moves.map(m=>m.p),go.resumptions(moves)),moves);
});

test("resignation awards the opponent a win without counting unfinished territory", () => {
  for(const color of ["B","W"]){
    const board={E5:"B",D3:"W"};
    const result=go.resignation(board,color);
    assert.notEqual(result.winner,color);
    assert.deepEqual(result.owner,board);
    assert.equal(result.totals,undefined);
    assert.ok(result.wave.every(p=>p.stone));
  }
  assert.throws(()=>go.resignation({},"X"));
});

test("full demonstration ends with a legal capture, two passes and a 45 to 36 count", () => {
  const record = go.replay(go.demo);
  assert.equal(record.length,34);
  assert.deepEqual(record[10].removed,["D5"]);
  assert.equal(record[9].board.D5,"W");
  assert.equal(record[10].p,"D4");
  assert.ok(go.passed(record));
  const score=go.score(go.position(record));
  assert.deepEqual(score.totals,{B:45,W:36});
  assert.equal(score.winner,"B");
  assert.equal(score.neutral+score.wave.length,81);
});
