const test=require("node:test");
const assert=require("node:assert/strict");
const go=require("../js/go.js"),life=require("../js/life.js");
const {keys,opening,tell,next,clean,mount}=require("../js/guide.js");

const play=list=>go.replay(list.split(" ").filter(Boolean).map(p=>p==="-"?null:p));
const view=(steps,extra)=>({human:null,aware:true,touch:false,atari:life.inspect(go.position(steps)).atari,...extra});
const tip=(list,extra,seen)=>{const steps=play(list);return next(steps,view(steps,extra),seen);};

test("a first match introduces the move, the liberties and the goal in turn",()=>{
  const black={human:"B"};
  const first=tip("",black);
  assert.equal(first.key,"place");
  assert.equal(first.point,"G3");
  assert.match(first.text,/G3/);
  const second=tip("G3 C7",black,["place"]);
  assert.equal(second.key,"breath");
  assert.equal(second.focus,"G3");
  assert.match(second.text,/長出松枝的 4 個空點，是 G3 這顆棋/);
  assert.equal(tip("G3 C7",black,["place","breath"]),null);
  assert.equal(tip("G3 C7 C3 G7",black,["place","breath"]).key,"ground");
  assert.equal(tip("G3 C7 C3 G7",black,keys),null);
});

test("the player with white starts after the computer and sees lotus liberties",()=>{
  const white={human:"W"};
  const first=tip("G3",white);
  assert.equal(first.key,"place");
  assert.equal(first.point,"C3");
  const second=tip("G3 C3 G7",white,["place"]);
  assert.equal(second.focus,"C3");
  assert.match(second.text,/開出白蓮的 4 個空點/);
});

test("two players share the hints and touch screens get their own wording",()=>{
  assert.equal(tip("E5").key,"breath");
  assert.equal(tip("E5").focus,"E5");
  assert.equal(tip("E5 C3",{},["place","breath"]),null);
  assert.equal(tip("E5 C3 G7",{},["place","breath"]).key,"ground");
  assert.match(tip("",{touch:true}).text,/輕點/);
  assert.doesNotMatch(tip("").text,/輕點/);
});

test("a hidden liberty view is explained with its button, not with plants",()=>{
  const hidden=tip("G3 C7",{human:"B",aware:false},["place"]);
  assert.equal(hidden.control,".focus-qi");
  assert.doesNotMatch(hidden.text,/松枝/);
  assert.equal(tip("D6 D5 C5 G7 E5 G3",{aware:false},["place","breath","ground"]),null);
});

test("atari is explained from the side of the player to move",()=>{
  const seen=["place","breath"];
  const prey=tip("D6 D5 C5 G7 E5 G3",{human:"B"},seen);
  assert.equal(prey.key,"leaf");
  assert.match(prey.text,/金葉標出的 D4，就能把它提走/);
  const own=tip("D5 D6 G7 C5 G3 E5",{human:"B"},seen);
  assert.equal(own.title,"你的棋被叫吃了");
  assert.match(own.text,/D4，可以接出更多氣/);
});

test("no promise is made for a ko or for a stone that cannot gain liberties",()=>{
  const ko=play("D6 E6 D4 E4 C5 F5 E5 D5");
  assert.equal(typeof go.move(ko,"E5"),"string");
  assert.equal(tell("leaf",ko,view(ko,{human:"B"})),null);
  const lost=play("A1 A2 G7 B2 G3 G5");
  assert.equal(life.inspect(go.position(lost)).atari.length,1);
  assert.equal(tell("leaf",lost,view(lost,{human:"B"})),null);
});

test("the pass hint answers the other side or waits for a full board",()=>{
  const seen=["place","breath","ground"];
  const reply=tip("E5 -",{human:"B"},seen);
  assert.deepEqual([reply.key,reply.title,reply.control],["pass","電腦虛手了",".pass"]);
  assert.equal(tip("E5 - G3 C3",{human:"B"},seen),null);
  const demo=go.replay(go.demo.slice(0,32));
  assert.equal(tell("pass",demo,view(demo)),null);
});

test("every hint in random games matches what the rules allow",()=>{
  let seed=7,leaves=0;
  const random=()=>(seed=seed*48271%2147483647)/2147483647;
  for(let game=0;game<12;game++){
    const steps=[];
    for(let turn=0;turn<70;turn++){
      const board=go.position(steps);
      const v=view(steps,{human:game%3?go.turn(steps):null});
      const breath=tell("breath",steps,v),leaf=tell("leaf",steps,v),start=opening(board);
      if(start)assert.equal(typeof go.move(steps,start),"object");
      if(breath){
        assert.match(breath.text,new RegExp(" "+go.connected(board,breath.focus).air.length+" 個空點"));
        if(v.human)assert.equal(board[breath.focus],v.human);
      }
      if(leaf){
        const p=leaf.text.match(/標出的 (\w\d)/)[1],after=go.move(steps,p);
        leaves++;
        if(/提走/.test(leaf.text))assert.ok(after.removed.length);
        else assert.ok(go.connected(after.board,p).air.length>1);
      }
      const legal=go.points.filter(p=>typeof go.move(steps,p)==="object");
      if(!legal.length)break;
      steps.push(go.move(steps,legal[Math.floor(random()*legal.length)]));
    }
  }
  assert.ok(leaves>40);
});

test("stored progress keeps only known hints",()=>{
  assert.deepEqual(clean(undefined),[]);
  assert.deepEqual(clean("place"),[]);
  assert.deepEqual(clean(["pass","nope","place","place"]),["place","pass"]);
});

function stage(seen=[]){
  const el=()=>({hidden:true,textContent:"",onclick:null,marks:new Set(),
    classList:{add(c){this.own.add(c);},remove(c){this.own.delete(c);}}});
  const parts={};
  const find=s=>{
    if(!parts[s]){parts[s]=el();parts[s].classList.own=parts[s].marks;parts[s].querySelector=find;}
    return parts[s];
  };
  const state={seen,closed:0};
  const guide=mount({querySelector:find},{seen:()=>state.seen,learn(list){state.seen=list;},closed(){state.closed++;}});
  return {guide,state,find,
    at(list,extra={human:"B"}){const steps=play(list);guide.refresh(steps,extra&&view(steps,extra));return find(".guide").hidden?null:find("b").textContent;}};
}
test("playing on finishes a hint, and a closed hint leaves the rest of that turn quiet",()=>{
  const {guide,state,find,at}=stage();
  assert.equal(at(""),"從這裡開始");
  assert.equal(guide.point,"G3");
  assert.equal(at("G3",null),null);
  assert.deepEqual(state.seen,["place"]);
  assert.equal(at("G3 C7"),"這是棋子的氣");
  find(".guide-next").onclick();
  assert.deepEqual([state.seen.length,state.closed,guide.focus],[2,1,null]);
  assert.equal(at("G3 C7"),null);
  assert.equal(at("G3 C7 C3 G7"),"圍地定勝負");
});
test("leaving the board does not use up a hint, skipping ends them all and they can return",()=>{
  const {guide,state,find,at}=stage(["place","breath","ground"]);
  assert.equal(at("E5 -"),"電腦虛手了");
  assert.ok(find(".pass").marks.has("beckon"));
  guide.hide();
  assert.ok(!find(".pass").marks.has("beckon"));
  assert.equal(state.seen.length,3);
  assert.equal(at("E5 -"),"電腦虛手了");
  find(".guide-skip").onclick();
  assert.deepEqual(state.seen,keys);
  assert.equal(at("G3 C7 C3 G7"),null);
  guide.restart();
  assert.deepEqual(state.seen,[]);
  assert.equal(at(""),"從這裡開始");
});
