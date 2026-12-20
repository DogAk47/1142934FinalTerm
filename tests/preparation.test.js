const test = require("node:test");
const assert = require("node:assert/strict");
const { create, welcome, visibleTimeout, recoveryPolicy } = require("../js/preparation.js");

test("isolated glitches retry, persistent errors have a finite 3D rebuild budget", () => {
  const next = recoveryPolicy();
  assert.equal(next(0), "retry");
  assert.equal(next(15000), "retry");
  assert.equal(next(15020), "rebuild");
  assert.equal(next(15040), "canvas");
  assert.equal(next(26000), "retry");
});

test("a lost renderer gets a fresh 3D attempt first", () => {
  const next = recoveryPolicy();
  assert.equal(next(50, true), "rebuild");
  assert.equal(next(60, true), "canvas");
  assert.equal(next(12000, true), "rebuild");
});

test("background time is free and cancellation prevents late restoration timeouts", () => {
  const page = new EventTarget();
  let now = 0, expired = 0;
  const clock = { now: () => now };
  const change = (ms, hidden) => {
    now += ms;
    page.hidden = hidden;
    page.dispatchEvent(new Event("visibilitychange"));
  };
  visibleTimeout(5000, () => expired++, page, clock);
  change(1200, true);
  change(90000, false);
  assert.equal(expired, 0);
  change(3800, true);
  assert.equal(expired, 0);
  change(30000, false);
  assert.equal(expired, 1);
  const stop = visibleTimeout(5000, () => expired++, page, clock);
  stop();
  change(6000, true);change(1, false);
  assert.equal(expired, 1);
});

test("skipping preflight keeps GPU resizing operational", async () => {
  const sizes = [];
  const renderer = {
    compile(){assert.fail("unexpected shader preflight");},
    setDrawingBufferSize(...args){sizes.push(args);}
  };
  const setup = create(renderer, {}, () => assert.fail(), false);
  await setup.prepare("board", () => assert.fail());
  assert.deepEqual(setup.ready, {menu:true,board:true,ending:true});
  setup.resize(1280,720,1);
  setup.resize(390,844,1);
  assert.deepEqual(sizes, [[1280,720,1],[390,844,1]]);
});

test("a serial preflight can be abandoned without waiting for the driver", async () => {
  const { driver, prepare, abandon, events } = fixture(false);
  let submitted;
  const start = new Promise(resolve => {submitted = resolve;});
  driver.compile = () => {
    submitted();
    return new Promise(() => {});
  };
  const work = prepare("menu", [["pond"],["water"]]);
  await start;
  abandon();
  await work;
  assert.deepEqual(events, []);
});

function fixture(parallel) {
  const events = [], camera = {};
  let current = "screen";
  const driver = {
    extensions: { has: name => parallel && name === "KHR_parallel_shader_compile" },
    getRenderTarget: () => current,
    setRenderTarget: target => { current = target; },
    info: { programs: [] },
    compile(scene, view) {
      assert.equal(view, camera);
      events.push([scene,current]);
      driver.info.programs.push({
        getUniforms: () => events.push(scene + " uniforms"),
        getAttributes: () => events.push(scene + " attributes")
      });
    }
  };
  return { driver, events, ...create(driver, camera, name => events.push(name + " ready")) };
}

test("a pending reflection pass releases its target immediately and the film waits for all passes", async () => {
  const { driver, events, ready, prepare } = fixture(true);
  let complete;
  const hold = new Promise(resolve => {complete = resolve;});
  const compile = driver.compile;
  driver.compile = (scene, view) => {
    compile(scene, view);
    if (scene === "mirror") return hold;
  };
  const film = prepare("ending", [["mirror","reflection"],["moon"]]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(driver.getRenderTarget(), "screen");
  assert.deepEqual(events, [["mirror","reflection"],["moon","screen"]]);
  assert.equal(ready.ending, false);
  complete();
  await film;
  assert.equal(ready.ending, true);
  assert.deepEqual(events.slice(2), ["mirror uniforms","mirror attributes","moon uniforms","moon attributes","ending ready"]);
  await prepare("ending", [["mirror","reflection"]]);
  assert.equal(events.length, 7);
});

test("no parallel extension yields between passes and keeps completed stages intact", async () => {
  const { driver, events, ready, prepare } = fixture(false);
  driver.compileAsync = () => assert.fail("unexpected parallel compilation");
  await prepare("menu", [["fish"]]);
  const loading = prepare("board", [["pond","water"],["stones"]]);
  assert.equal(ready.menu, true);
  assert.equal(ready.board, false);
  assert.equal(events.at(-1), "menu ready");
  await loading;
  assert.deepEqual(events.slice(4), [
    ["pond","water"],["stones","screen"],"pond uniforms","pond attributes",
    "stones uniforms","stones attributes","board ready"
  ]);
  assert.equal(ready.ending, false);
});

test("failed precompilation releases the render target and allows normal first draw", async t => {
  const { driver, events, ready, prepare } = fixture(true);
  const warn = t.mock.method(console, "warn", () => {});
  driver.compile = () => { throw new Error("driver unavailable"); };
  await prepare("board", [["pond","water"]]);
  assert.equal(driver.getRenderTarget(), "screen");
  assert.equal(warn.mock.callCount(), 1);
  assert.equal(ready.board, true);
  assert.deepEqual(events, ["board ready"]);
});

test("2D startup needs no GPU, no preflight and no pending frames", async () => {
  const stages = create(null, null, () => assert.fail("unexpected GPU callback"));
  stages.resize(390,735,1.6);
  await stages.prepare("board", []);
  assert.deepEqual(stages.ready, {menu:true,board:true,ending:true});
});

test("the menu can draw immediately and only the latest requested buffer is allocated before play", async () => {
  const { driver, resize, prepare, events } = fixture(true);
  driver.setDrawingBufferSize=(...args)=>events.push(args);
  resize(1366,768,1.2);
  let finish;
  const board=prepare("board",[],new Promise(resolve=>{finish=resolve;}));
  resize(1366,691,1.2);
  resize(844,390,1.6);
  resize(390,736,1.6);
  assert.deepEqual(events,[[1366,768,1.2]]);
  finish();
  await board;
  assert.deepEqual(events,[[1366,768,1.2],[390,736,1.6],"board ready"]);
  resize(390,736,1.6);
  resize(390,736,.8);
  assert.equal(events.length,4);
  assert.deepEqual(events.at(-1),[390,736,.8]);
});

test("going back to the original viewport while preparing keeps the first buffer", async () => {
  const { driver, resize, prepare, events } = fixture(false);
  driver.setDrawingBufferSize=(...args)=>events.push(args);
  resize(1366,768,1.2);
  resize(1366,691,1.2);
  resize(1366,768,1.2);
  await prepare("board",[]);
  assert.deepEqual(events,[[1366,768,1.2],"board ready"]);
});

test("parallel board and night work wait for their own resources", async () => {
  const { events, ready, prepare } = fixture(true);
  let painted;
  const paper = new Promise(resolve => {painted = resolve;});
  const board = prepare("board", [["stones"]], paper);
  await prepare("ending", () => [["moon"]]);
  assert.equal(ready.ending,true);
  assert.equal(ready.board,false);
  painted();
  await board;
  assert.equal(events.at(-1),"board ready");
  for (const name of ["moon","stones"]) {
    assert.equal(events.filter(s => s === name + " uniforms").length,1);
  }
});

test("a failed optional preflight cannot strand a fast resignation", async t => {
  const { ready, prepare, events } = fixture(true);
  t.mock.method(console,"warn",()=>{});
  await prepare("ending", () => {throw new Error("offscreen texture unavailable");});
  assert.equal(ready.ending,true);
  assert.deepEqual(events,["ending ready"]);
});

test("warming film cues is silent, coalesces requests and reuses cached notes", async t => {
  const score = require("../js/score.js");
  const notes = new Set();
  const make = () => assert.fail("cannot create a playback group during warmup");
  make.prepare = (...args) => notes.add(JSON.stringify(args));
  make.cached = (...args) => notes.has(JSON.stringify(args));
  global.QiOrchestra = {orchestra:() => make};
  t.after(()=>{delete global.QiOrchestra;});
  const music = score.create({currentTime:0,state:"running"},{});
  for (const scene of ["opening","ending"]) {
    const pending = music.prepare(scene);
    assert.equal(music.prepare(scene), pending);
    await pending;
    assert.equal(music.prepare(scene),null);
    assert.equal(music.position(),null);
    score.cinema({play:(kind,at,key,level)=>assert.ok(make.cached(kind,key,level)),wash(){}},scene,0);
  }
  assert.ok(notes.size>10);
});

test("early repeated choices are handed off as one action after listeners are installed", async t => {
  let listener, clicks = 0;
  const label = {}, classes = new Set();
  const b = {
    click: () => clicks++,
    closest: selector => selector === "button" ? b : null,
    classList: {add: s => classes.add(s),remove: s => classes.delete(s)}
  };
  const root = {
    contains: item => item === b,
    querySelector: () => label,
    addEventListener: (_, handler) => {listener = handler;},
    removeEventListener: (_, handler) => {if (listener === handler) listener = null;}
  };
  global.requestAnimationFrame = fn => setImmediate(fn);
  t.after(() => {delete global.requestAnimationFrame;});
  const handoff = welcome(root);
  for (let i=0;i<3;i++) listener({target:b,preventDefault(){},stopPropagation(){}});
  assert.equal(clicks,0);
  assert.ok(classes.has("chosen"));
  const accept = await handoff;
  accept();
  assert.equal(listener,null);
  assert.equal(clicks,1);
  assert.equal(classes.size,0);
});
