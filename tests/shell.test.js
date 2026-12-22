const test = require("node:test");
const assert = require("node:assert/strict");
const go = require("../js/go.js");
const { inspect, library } = require("../js/shell.js");

const key = "go.1142934.journey.v1";
function slot() {
  const data = new Map();
  return { getItem: k => data.get(k), setItem: (k,v) => data.set(k,v) };
}
function game(moves, mode = "play", data = {}) {
  return {
    modelContent: { qi:"qi-journey", mode, ...data },
    privateContent: { moves }
  };
}

test("the menu rebuilds turn and captured stones from the legal record", () => {
  const saved = game(["C1","B1","B2","A2","A3",null,"A1"], "play", {computer:"W",turn:8});
  const preview = inspect(go,saved);
  assert.equal(preview.length,7);
  assert.equal(preview.turn,"W");
  assert.equal(preview.ai,true);
  assert.deepEqual(preview.board,{C1:"B",B2:"B",A3:"B",A1:"B"});
});

test("saved disputes and resignations restore the correct turn and result", () => {
  const dispute=game(["D4","C4",null,null]);
  dispute.privateContent.restarts={4:"W"};
  const storage=slot(),saves=library(go,storage);
  assert.equal(saves.keep(dispute),true);
  assert.equal(library(go,storage).game.turn,"W");
  assert.equal(library(go,storage).game.count,false);
  assert.equal(saves.keep(game(["D4"],"result",{resigned:"W"})),true);
  assert.equal(library(go,storage).game.result,true);
  assert.equal(saves.keep(game(["D4"],"result",{resigned:"X"})),false);
  assert.equal(saves.keep(game(["D4"],"play",{resigned:"B"})),false);
  assert.equal(saves.keep(game([null,null],"result",{resigned:"B"})),false);
  dispute.privateContent.restarts={2:"B"};
  assert.equal(saves.keep(dispute),false);
});

test("exercises, demo results and menu settings cannot replace a match", () => {
  const storage = slot(), saves = library(go,storage);
  const saved = game(["C3","G7"]);
  assert.equal(saves.keep(saved),true);
  for (const mode of ["home","setup","demo","study","review"]) {
    assert.equal(saves.keep(game([],mode)),false);
  }
  assert.equal(saves.keep(game([null,null],"result",{demo:true})),false);
  saves.preferences({effects:0,music:56,quality:"medium",motion:false});
  const reopened = library(go,storage);
  assert.deepEqual(reopened.game.snapshot,saved);
  assert.equal(reopened.prefs.effects,0);
  assert.equal(reopened.prefs.music,56);
  assert.equal(reopened.prefs.quality,"medium");
  assert.equal(reopened.prefs.motion,false);
});

test("counting and the last result are distinct even with the same two passes", () => {
  const storage = slot(), saves = library(go,storage);
  const moves = ["A4","C6",null,null];
  for (const mode of ["count","result"]) {
    assert.equal(saves.keep(game(moves,mode)),true);
    const preview = library(go,storage).game;
    assert.equal(preview.count,true);
    assert.equal(preview.result,mode==="result");
    assert.equal(preview.length,4);
  }
});

test("corrupt, illegal and incomplete records do not displace a valid save", () => {
  const storage = slot();
  storage.setItem(key,"{broken");
  const saves = library(go,storage);
  assert.equal(saves.game,null);
  const valid = game(["D4"]);
  saves.keep(valid);
  for (const bad of [null,{},game(["D4","D4"]),game([0]),game(["I9"]),game(["A9"],"count"),game([],"result")]) {
    assert.equal(saves.keep(bad),false);
  }
  assert.deepEqual(library(go,storage).game.snapshot,valid);
});

test("a blocked storage API leaves the current page usable without claiming persistence", () => {
  const block = () => {throw new Error("Storage unavailable");};
  for (const storage of [null,{getItem:block,setItem:block}]) {
    const saves = library(go,storage);
    saves.preferences({ambient:25});
    assert.equal(saves.keep(game(["C8"])),false);
    assert.equal(saves.persisted,false);
    assert.equal(saves.game.board.C8,"B");
    assert.equal(saves.prefs.ambient,25);
  }
});

test("liberties are shown by default and a hidden view is remembered", () => {
  const storage=slot();
  const saves=library(go,storage);
  assert.equal(saves.prefs.sight,true);
  saves.preferences({sight:false});
  assert.equal(library(go,storage).prefs.sight,false);
});

test("old preferences migrate and out-of-range saved volumes use safe defaults", () => {
  const storage = slot();
  const old = game(["C7"],"play",{skin:"cloud",sound:false});
  Object.assign(old.privateContent,{track:"spring",trackVersion:2,respond:false});
  storage.setItem(key,JSON.stringify(old));
  const prefs = library(go,storage).prefs;
  assert.equal(prefs.skin,"cloud");
  assert.equal(prefs.sound,false);
  assert.equal(prefs.respond,false);
  assert.equal(prefs.track,"spring");
  storage.setItem(key+".options",JSON.stringify({music:"quiet",ambient:112,effects:-1,quality:"invalid"}));
  const checked = library(go,storage).prefs;
  assert.deepEqual([checked.music,checked.ambient,checked.effects,checked.quality],[80,70,80,"auto"]);
});
