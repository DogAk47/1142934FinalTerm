const test=require("node:test");
const assert=require("node:assert/strict");
const Go=require("../js/go.js");
const Life=require("../js/life.js");
const Record=require("../js/record.js");
const Rain=require("../js/score.js");
const Weather=require("../js/weather.js");

function end(list,dead=[],restarts={}){
  const moves=Go.replay(list,restarts);
  return Record.summarize(moves,Go.score(Go.position(moves),new Set(dead)));
}

test("sunlight follows the same placements as music, including rewinding and demonstration tempo",()=>{
  const h=Go.replay(Go.demo);
  const sky=(length,demo=false)=>Weather.light(Rain.progress(h.slice(0,length),demo).step);
  assert.equal(sky(0).dawn,1);
  assert.equal(sky(15).name,"晨霧");
  assert.equal(sky(16).name,"穿雲");
  assert.equal(sky(32).name,"風起");
  assert.equal(sky(24,true).name,"暮金");
  assert.equal(sky(34,true).dusk,1);
  assert.deepEqual(sky(34),sky(32));
  assert.deepEqual(sky(11,true),sky(22));
  assert.equal(sky(3).name,"晨霧");
  assert.equal(Weather.light(64,1).name,"合璧");
  assert.equal(Weather.light(64,1).dusk,0);
  assert.equal(Weather.light(110).dusk,1);
  assert.ok(Weather.light(39).wind>Weather.light(21).wind);
  for(let step=0;step<=64;step+=.25){
    const {dawn,beams,storm,dusk}=Weather.light(step);
    assert.ok(Math.abs(1-dawn-beams-storm-dusk)<1e-9);
  }
});

test("the souvenir and the review identify the original move numbers",()=>{
  const demo=end(Go.demo);
  assert.equal(demo.last,"H2");
  assert.equal(demo.winner,"黑棋勝");
  assert.equal(Record.description(demo.highlights[0]),"第 11 手　黑 D4　提取 1 子");
  const take=end(["C1","B1","B2","A2","A3",null,"A1",null,null]);
  assert.deepEqual(take.captures,{B:2,W:0});
  assert.equal(take.highlights[0].number,7);
  assert.equal(take.highlights[0].label,"提取 2 子");
  const saved=end([...Life.examples.danger,"C5",null,null]);
  assert.equal(Record.description(saved.highlights[0]),"第 14 手　白 C5　救回 3 子");
  assert.equal(saved.moves[13].p,"C5");
});

test("a capture that rescues a string has only one replay button",()=>{
  const report=end("B3 B4 A3 D2 A1 D1 B1 C3 D4 C4 C1 B2 A2 A4 D3 C2".split(" ").concat(null,null));
  assert.equal(report.highlights.length,1);
  assert.equal(report.highlights[0].label,"提取 6 子、救回 1 子");
  assert.equal(report.highlights[0].number,16);
});

test("revealing the scored areas accounts for every point exactly once, including shared liberties",()=>{
  for(const report of [end(Go.demo),end(Life.examples.count,["E5"]),end([null,null])]){
    const {score}=report,points=Record.areas(report);
    assert.deepEqual(Record.count(score,points,0),score.stones);
    assert.equal(points.length+score.stones.B+score.stones.W,81);
    assert.equal(new Set(points.map(q=>q.p)).size,points.length);
    assert.ok(points.every((q,i)=>!i||q.radius>=points[i-1].radius));
    assert.deepEqual(Record.count(score,points,points.length),score.totals);
  }
  const empty=end([null,null]);
  assert.equal(empty.last,null);
  assert.equal(empty.winner,"白棋勝");
  assert.deepEqual(empty.score.totals,{B:40.5,W:40.5});
  assert.equal(empty.highlights[0].number,2);
});

test("SGF uses the 9x9 corners, skips I and preserves demo moves and both passes",()=>{
  assert.deepEqual(["A9","J9","A1","J1",null].map(Record.coordinate),["aa","ia","ai","ii",""]);
  assert.throws(()=>Record.coordinate("I9"));
  const report=end(Go.demo),sgf=Record.sgf(report,"W");
  assert.match(sgf,/FF\[4\]CA\[UTF-8\]SZ\[9\]AP\[QiJourney:1\]/);
  assert.match(sgf,/PB\[玩家\]PW\[電腦\]RE\[B\+\]/);
  assert.match(sgf,/黑 45 子，白 36 子/);
  assert.doesNotMatch(sgf,/KM\[/);
  assert.match(sgf,/;B\[cc\]\n;W\[gg\]/);
  assert.match(sgf,/;B\[\]\n;W\[\]\)\n$/);
  const nodes=[...sgf.matchAll(/;([BW])\[([a-i]*)\]/g)];
  assert.equal(nodes.length,34);
  const decode=new Map(Go.points.map(p=>[Record.coordinate(p),p]));
  assert.deepEqual(nodes.map(([,side,p])=>[side,p?decode.get(p):null]),report.moves.map(m=>[m.side,m.p]));
});

test("disputed scoring preserves prior passes, claimant and agreed dead stones without adding placements",()=>{
  const contested=end(["D4","E5",null,null,"G7",null,null],[],{4:"W"});
  assert.match(Record.sgf(contested),/;W\[\]C\[雙方虛手後爭議續弈，由白方先下\]\n;W\[gc\]/);
  assert.equal(Rain.progress(contested.moves).step,3);
  const dead=end(Life.examples.count,["E5"]);
  assert.deepEqual(dead.dead,["E5","F5"]);
  assert.match(Record.sgf(dead),/移除死子 E5、F5/);
  assert.ok(Go.position(dead.moves).F5);
  assert.equal(dead.score.board.F5,undefined);
});

test("resignation does not award unplayed territory or fabricate moves",()=>{
  for(const [list,side,expected] of [[[],"B","W"],[["E5"],"W","B"]]){
    const moves=Go.replay(list);
    const r=Record.summarize(moves,Go.resignation(Go.position(moves),side));
    const sgf=Record.sgf(r);
    assert.deepEqual(Record.areas(r),[]);
    assert.equal(r.highlights.length,list.length);
    assert.ok(sgf.includes("RE["+expected+"+R]"));
    assert.doesNotMatch(sgf,/undefined|NaN|公氣/);
  }
});
