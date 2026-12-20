const test = require("node:test");
const assert = require("node:assert/strict");
const Go = require("../js/go.js");
const { library } = require("../js/shell.js");
const { coast,damp,ease,zoom } = require("../js/interaction.js");

const slot = "go.1142934.journey.v1";
const archive = slot+".archive";
function storage(){
  const db=new Map();
  return {getItem:key=>db.get(key),setItem:(key,value)=>db.set(key,value)};
}
function match(id,model={},data={}){
  return {
    modelContent:{qi:"qi-journey",mode:"result",id,endedAt:1780000000000,...model},
    privateContent:{moves:["C3","E5",null,null],...data}
  };
}

test("only the latest 20 real games are kept, including separate games with identical moves",()=>{
  const store=storage(),saves=library(Go,store);
  for(let i=1;i<=23;i++){
    const id="g"+i;
    saves.keep(match(id));
    saves.keep(match(id,{sound:false},{view:"above"}));
  }
  const active=match(null,{mode:"play"},{moves:["D4"]});
  saves.keep(active);
  assert.equal(saves.keep(match("demo",{demo:true})),false);
  assert.equal(saves.keep(match("lesson",{mode:"study"})),false);
  const reload=library(Go,store);
  assert.equal(reload.archive.length,20);
  assert.deepEqual(reload.archive.map(x=>x.id),Array.from({length:20},(_,i)=>"g"+(23-i)));
  assert.deepEqual(reload.game.snapshot,active);
  assert.equal(reload.archivePersisted,true);
});

test("migrating a legacy result neither invents a date nor adds it repeatedly",()=>{
  const store=storage(),old=match(undefined,{endedAt:undefined,computer:"W"});
  store.setItem(slot,JSON.stringify(old));
  const saves=library(Go,store);
  assert.equal(saves.archive[0].endedAt,null);
  saves.keep(match(undefined,{difficulty:"hard",computer:"W",resigned:null},{dead:[],restarts:{}}));
  assert.equal(library(Go,store).archive.length,1);
  saves.keep(match("pending",{mode:"count"}));
  assert.equal(library(Go,store).archive.length,1);
});

test("invalid archive entries are isolated and forged scores are recomputed",()=>{
  const store=storage(),good=match("good",{winner:"B"});
  store.setItem(archive,JSON.stringify([
    null,{},match("bad",{}, {moves:["E5","E5"]}),match("notOver",{mode:"count"}),
    match("empty",{}, {dead:["A1"]}),match("corrupt",{}, {dead:[{toString:null}]}),
    match("show",{demo:true}),good,good
  ]));
  const {archive:rows}=library(Go,store);
  assert.equal(rows.length,1);
  assert.equal(rows[0].score.winner,"W");
  assert.equal(rows[0].score.totals.B,40.5);
});

test("the shelf reconstructs captures, disputed turns, dead stones and resignation",()=>{
  const store=storage(),saves=library(Go,store);
  saves.keep(match("capture",{computer:"B",resigned:"W"},{moves:["C1","B1","B2","A2","A3",null,"A1"]}));
  saves.keep(match("agreement",{}, {moves:["C3","E5",null,null,"E4",null,null],restarts:{4:"W"},dead:["E5"]}));
  const [agreement,capture]=library(Go,store).archive;
  assert.equal(capture.ai,true);
  assert.equal(capture.score.winner,"B");
  assert.equal(capture.score.resigned,"W");
  assert.equal(capture.score.board.A2,undefined);
  assert.equal(agreement.board.E4,"W");
  assert.deepEqual(agreement.score.board,{C3:"B"});
  assert.equal(agreement.score.totals.B,81);
  assert.equal(agreement.length,7);
});

test("a full archive quota preserves the separate resume slot and in-memory history",()=>{
  const store=storage(),save=store.setItem;
  store.setItem=(k,v)=>{if(k===archive)throw Error("quota");save(k,v);};
  const saves=library(Go,store);
  assert.equal(saves.keep(match("memory")),true);
  saves.keep(match(null,{mode:"play"},{moves:["C7"]}));
  assert.equal(saves.archivePersisted,false);
  assert.equal(saves.archive[0].id,"memory");
  assert.equal(library(Go,store).game.board.C7,"B");
  const blocked=library(Go,null);
  blocked.keep(match("temp"));
  assert.equal(blocked.archivePersisted,false);
  assert.equal(blocked.archive.length,1);
});

test("coasting and zoom damping are independent of frame cadence",()=>{
  const a=coast(-1.8,.035),b=coast(a.speed,.065),whole=coast(-1.8,.1);
  assert.ok(Math.abs(a.distance+b.distance-whole.distance)<1e-9);
  assert.ok(Math.abs(whole.speed-b.speed)<1e-9);
  assert.ok(Math.abs(damp(damp(1,3,.04),3,.06)-damp(1,3,.1))<1e-9);
  assert.equal(coast(1,1).speed,0);
  assert.equal(damp(1,3,1),3);
  assert.deepEqual([zoom(.2),zoom(1.8),zoom(12)],[1,1.8,5.71]);
  assert.deepEqual([ease(0),ease(.5),ease(1)],[0,.5,1]);
  assert.ok(ease(.01)<.00001&&ease(.99)>.99999);
});
