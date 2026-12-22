/* Hints for a first game. Each one waits for its own moment, never blocks a
   move, and is shown once per browser. */
(function(root,create){
  "use strict";
  if(typeof module==="object"&&module.exports)module.exports=create(require("./go.js"));
  else root.QiGuide=create(root.GoBoard);
})(globalThis,function(Go){
  "use strict";
  const keys=["place","breath","leaf","ground","pass"];
  const lateGame=36;
  const colour=side=>side==="B"?"黑棋":"白棋";
  // A star point with room on every side. The nearest corner to the player first.
  function opening(board){
    return ["G3","C3","G7","C7","E5"].find(p=>!board[p]&&Go.adjacent(p).every(q=>!board[q]))||null;
  }
  const legal=(steps,p)=>{
    const next=Go.move(steps,p);
    return typeof next==="string"?null:next;
  };
  // Only promise what the move really does under the rules.
  const capturable=(steps,g)=>!!legal(steps,g.air[0]);
  function savable(steps,g){
    const next=legal(steps,g.air[0]);
    return !!next&&Go.connected(next.board,g.air[0]).air.length>1;
  }
  const scenes={
    place(steps,{board,played,touch}){
      if(played)return null;
      const point=opening(board);
      return {title:"從這裡開始",point,
        text:(touch?"輕點交叉點落子，也可以按住滑動，對準後放開。":"移到交叉點會先看到落點，點一下就落子。")+
          (point?"不知道下哪裡，可以先下在發光的 "+point+"。":"")};
    },
    breath(steps,{board,played,human,aware}){
      if(!played)return null;
      if(!aware)return {title:"看見棋子的氣",control:".focus-qi",
        text:"棋子上下左右的空點叫做「氣」。按「觀氣」，就能看到棋子還剩幾口氣。"};
      const last=steps.findLast(m=>m.p&&board[m.p]===m.side&&(!human||m.side===human));
      const group=last&&Go.connected(board,last.p);
      if(!group||group.air.length<2)return null;
      return {title:"這是棋子的氣",focus:last.p,
        text:(last.side==="B"?"長出松枝":"開出白蓮")+"的 "+group.air.length+" 個空點，是 "+last.p+
          (group.stones.length>1?" 這串棋":" 這顆棋")+"的氣。氣全部被堵住，棋子就會被提走。"};
    },
    leaf(steps,{side,human,aware,atari}){
      if(!aware)return null;
      const prey=atari.find(g=>g.side!==side&&capturable(steps,g));
      if(prey)return {title:"可以提子了",
        text:(human?"對方":colour(prey.side))+"有裂紋的棋只剩一口氣。下在金葉標出的 "+prey.air[0]+"，就能把它提走。"};
      const own=atari.find(g=>g.side===side&&savable(steps,g));
      return own?{title:human?"你的棋被叫吃了":colour(side)+"被叫吃了",
        text:"有裂紋的棋只剩一口氣。下在金葉標出的 "+own.air[0]+"，可以接出更多氣。"}:null;
    },
    ground(steps,{played,human}){
      return played<(human?2:3)?null:{title:"圍地定勝負",
        text:"活著的棋子和圍住的空點都算子。全盤 81 點，黑棋滿 "+Go.blackTarget+" 子就贏，不到就是白棋贏。"};
    },
    pass(steps,{side,human}){
      const last=steps.at(-1);
      if(Go.isPass(last)&&last.side!==side)return {title:(human?"電腦":colour(last.side))+"虛手了",control:".pass",
        text:"你也按「虛手」就會開始數子。覺得還有地方可下，就繼續落子。"};
      return steps.length<lateGame?null:{title:"怎麼結束一局",control:".pass",
        text:"雙方都覺得沒有地方可下時，各按一次「虛手」，就會開始數子。"};
    }
  };
  // view: {human, aware, touch, atari}. Null when nothing fits this moment.
  function tell(key,steps,view){
    const board=Go.position(steps),human=view.human||null;
    const played=steps.filter(m=>m.p&&(!human||m.side===human)).length;
    const tip=scenes[key](steps,{...view,human,board,played,side:Go.turn(steps),atari:view.atari||[]});
    return tip&&{key,...tip};
  }
  function next(steps,view,seen=[]){
    const order=Go.isPass(steps.at(-1))?["pass",...keys]:keys;
    for(const key of order){
      const tip=seen.includes(key)?null:tell(key,steps,view);
      if(tip)return tip;
    }
    return null;
  }
  const clean=list=>Array.isArray(list)?keys.filter(k=>list.includes(k)):[];

  function mount(root,actions){
    const card=root.querySelector(".guide");
    const title=card.querySelector("b"),text=card.querySelector("p");
    let tip=null,at=-1,quiet=-1,lit=null;
    function beckon(selector){
      const el=selector?root.querySelector(selector):null;
      if(el===lit)return;
      lit?.classList.remove("beckon");lit=el;lit?.classList.add("beckon");
    }
    function show(value){
      tip=value;
      card.hidden=!tip;beckon(tip?.control);
      if(!tip)return;
      if(title.textContent!==tip.title)title.textContent=tip.title;
      if(text.textContent!==tip.text)text.textContent=tip.text;
    }
    function learn(list){
      actions.learn(clean([...actions.seen(),...list]));
    }
    // Called whenever the position, the turn or the view changes.
    function refresh(steps,view){
      if(tip&&steps.length>at){learn([tip.key]);show(null);}
      if(!view){show(null);return;}
      if(tip){show(tell(tip.key,steps,view));return;}
      if(quiet===steps.length||actions.seen().length===keys.length)return;
      at=steps.length;show(next(steps,view,actions.seen()));
    }
    function dismiss(list){
      const focus=tip?.focus;
      quiet=at;learn(list);show(null);actions.closed(focus);
    }
    card.querySelector(".guide-next").onclick=()=>{if(tip)dismiss([tip.key]);};
    card.querySelector(".guide-skip").onclick=()=>dismiss(keys);
    return {refresh,hide:()=>show(null),
      restart(){quiet=-1;show(null);actions.learn([]);},
      get focus(){return tip?.focus||null;},get point(){return tip?.point||null;}};
  }
  return {keys,opening,tell,next,clean,mount};
});
