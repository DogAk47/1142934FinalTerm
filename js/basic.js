/* Last playable view on devices without a usable canvas. The same rule engine,
   computer player and validated game slot serve both views. */
(function(root){
  "use strict";
  function open(library,recover=false){
    const old=document.getElementById("qi-journey");
    if(!old)return;
    const el=document.createElement("main");
    el.id="plain-go";el.dataset.renderer="basic";
    old.replaceWith(el);
    const Go=root.GoBoard;
    if(!Go){
      el.textContent="無法載入棋規。請完整解壓作業資料夾，保留 js 和 lib，再開啟 index.html。";
      return;
    }
    let storage;
    try{storage=root.localStorage;}catch{}
    const saves=library||root.QiShell?.library(Go,storage);
    el.innerHTML=`
      <header><small>1142934FinalTerm　／　簡易棋盤</small><h1>一氣之間</h1></header>
      <div class="simple-layout">
        <div class="simple-board" role="group" aria-label="九路棋盤"></div>
        <section>
          <h2 role="status"></h2><p class="simple-info"></p>
          <div class="simple-actions"></div>
          <p class="simple-hint" aria-live="polite"></p>
          <p class="simple-storage"></p>
          <details><summary>規則與操作</summary>
            <p>黑先白後，棋子下在交叉點。相連棋串共用上下左右的氣，無氣就提走。禁止自殺及重現盤面。斜墨痕標示禁著點，點一下可查看原因。開啟觀氣後可點棋子查看氣。金繕紋表示叫吃，金葉標出最後一氣。</p>
            <p>雙方連續虛手後點選死棋。若有爭議，由主張死棋的一方先下。活子與空點相加，公氣平分，黑滿 43 子勝。</p>
          </details>
          <footer>此模式不需要音效、Canvas 或 3D 加速。</footer>
        </section>
      </div>`;
    const get=s=>el.querySelector(s),controls=get(".simple-actions"),hint=get(".simple-hint");
    let steps=[],phase="home",computer=null,level="hard",dead=new Set(),recommend=new Set(),resigned=null;
    let result=null,stamp=null,review=0,observe=false,selected=null,job=null,confirmation=null;
    const color=s=>s==="B"?"黑":"白",other=s=>s==="B"?"W":"B",turn=()=>Go.turn(steps);
    const thinking=()=>phase==="play"&&turn()===computer;
    const opponent=root.GoOpponent?.createPlayer();
    const advice=()=>root.GoLife?.suggest(Go.position(steps)).dead||new Set();
    const cells=Go.points.map((p,i)=>{
      const b=document.createElement("button");b.type="button";b.dataset.point=p;
      b.style.left=(i%9)*11.111111+"%";b.style.top=Math.floor(i/9)*11.111111+"%";
      b.onclick=()=>pick(p);get(".simple-board").append(b);return b;
    });
    function save(){
      if(!["play","count","result"].includes(phase))return;
      if(!stamp&&phase==="result"){
        const endedAt=Date.now();stamp={endedAt,id:endedAt+"-"+Math.random().toString(36).slice(2)};
      }
      saves?.keep({modelContent:{...stamp,qi:"qi-journey",rules:"tw-9-43",mode:phase,computer,difficulty:level,
        resigned,attentive:observe,turn:steps.length,winner:result?.winner||null},privateContent:{moves:steps.map(m=>m.p),
        restarts:Go.resumptions(steps),dead:[...dead],view:"above",human:computer?other(computer):"B"}});
    }
    function drawBoard(){
      const list=phase==="review"?steps.slice(0,review):steps;
      const board=phase==="result"?result.board:Go.position(list);
      const invalid=phase==="play"&&!thinking()?Go.forbiddenPoints(steps):new Map();
      const watching=observe&&(phase==="play"||phase==="review");
      const air=watching&&board[selected]?Go.connected(board,selected).air:[];
      const threats=watching&&root.GoLife?root.GoLife.inspect(board).atari:[];
      const weak=new Set(threats.flatMap(g=>g.stones)),leaves=new Set(threats.map(g=>g.air[0]));
      const last=list.at(-1)?.p;
      cells.forEach(b=>{
        const p=b.dataset.point,side=board[p],blocked=invalid.get(p);
        const marked=phase==="count"&&dead.has(p);
        const state=side?color(side)+"棋":blocked?"禁著 · "+blocked:air.includes(p)?"氣":"空點";
        const note=marked?"待移除":weak.has(p)?"叫吃":leaves.has(p)?"最後一氣":"";
        b.title=p+" "+state+(note?" · "+note:"");b.setAttribute("aria-label",b.title);
        b.className=side?"piece "+side:blocked?"illegal":leaves.has(p)?"":air.includes(p)?"liberty":/^[CG][37]$|^E5$/.test(p)?"star":"";
        b.textContent=!blocked&&!leaves.has(p)&&air.includes(p)?"·":"";
        if(weak.has(p))b.append(document.createElement("i"));
        if(leaves.has(p))b.classList.add("leaf");
        if(marked)b.classList.add("taken");
        if(last===p&&side&&phase!=="count")b.classList.add("last");
        b.disabled=confirmation!==null||thinking()||!(phase==="play"||phase==="count"&&side||phase==="review"&&observe&&side);
      });
    }
    function button(label,action,disabled=false){
      const b=document.createElement("button");b.textContent=label;b.type="button";
      b.disabled=disabled;b.onclick=action;controls.append(b);
    }
    function ask(text,choices){
      confirmation={text,choices};draw();
    }
    function inspect(){
      observe=!observe;selected=null;draw();
    }
    function draw(){
      controls.textContent="";hint.textContent="";
      el.dataset.mode=phase;drawBoard();
      const heading=get("h2"),info=get(".simple-info");
      get(".simple-storage").textContent=saves?.persisted||(!steps.length&&storage&&phase==="home")?"":"無法寫入本機，關閉頁面後可能無法續局。";
      info.textContent=computer?"電腦執"+color(computer):"雙人對弈";
      if(confirmation){
        heading.textContent=confirmation.text;
        for(const [label,fn]of confirmation.choices)button(label,()=>{confirmation=null;fn();});
        button("取消",()=>{confirmation=null;draw();});return;
      }
      if(phase==="home"){
        heading.textContent="九路圍棋";info.textContent="臺灣數子法　·　黑滿 43 子勝";
        if(!root.GoOpponent)hint.textContent="電腦棋手未載入，可玩雙人對弈。人機續局請先完整解壓縮。";
        if(saves?.game)button(saves.game.result?"上局結果":"繼續對局",restore,
          saves.game.ai&&!saves.game.result&&!root.GoOpponent);
        if(root.GoOpponent){
          button("人機 · 執黑",()=>start("W"));button("人機 · 執白",()=>start("B"));
        }
        button("雙人對弈",()=>start(null));
      }else if(phase==="play"){
        heading.textContent=thinking()?"電腦思考中":"輪到"+color(turn())+"棋";
        const captures={B:0,W:0};
        for(const m of steps)captures[m.side]+=m.removed.length;
        info.textContent+="　·　第 "+(steps.length+1)+" 手　·　黑提 "+captures.B+"，白提 "+captures.W;
        if(Go.isPass(steps.at(-1)))hint.textContent="上一手虛手，再虛手即進入數子。";
        else if(steps.length<2&&!thinking())hint.textContent="點交叉點落子。棋子上下左右的空點是它的氣，氣全部被堵住就會被提走。";
        button("虛手",()=>move(null),thinking());
        button(observe?"關閉觀氣":"觀氣",inspect);
        button("認輸",()=>ask("確定認輸？",[["確認認輸",()=>{resigned=turn();finish();}]]),thinking());
        if(thinking()&&!job)reply();
      }else if(phase==="count"){
        const tally=Go.score(Go.position(steps),dead);
        heading.textContent="確認死棋";info.textContent="黑 "+tally.totals.B+" 子　白 "+tally.totals.W+" 子";
        hint.textContent="「死」印標出待移除的棋子，點棋串可改判。";
        const diff=Go.points.find(p=>dead.has(p)!==recommend.has(p));
        button("還原建議",()=>{dead=new Set(recommend);save();draw();});
        button("爭議續弈",()=>{
          if(computer)return resume(diff&&!dead.has(diff)?computer:other(computer));
          ask("由主張死棋的一方先下",[["黑先下",()=>resume("B")],["白先下",()=>resume("W")]]);
        });
        button("確認終局",()=>computer?finish():ask("雙方都同意數子結果？",[["同意",finish]]),!!(computer&&diff));
        if(computer&&diff)hint.textContent="與電腦判定不同，請續弈或還原建議。";
      }else if(phase==="result"){
        heading.textContent=color(result.winner)+"棋"+(resigned?"中盤":"")+"勝";
        info.textContent=resigned?color(resigned)+"棋認輸":"黑 "+result.totals.B+" 子　白 "+result.totals.W+" 子";
        button("回看棋譜",()=>{phase="review";review=steps.length;draw();});
        button("再來一局",()=>start(computer));
      }else{
        heading.textContent="復盤　"+review+" / "+steps.length;
        button("上一手",()=>{review--;selected=null;draw();},!review);
        button("下一手",()=>{review++;selected=null;draw();},review===steps.length);
        button(observe?"關閉觀氣":"觀氣",inspect);
        button("返回結果",()=>{observe=false;phase="result";draw();});
      }
      if(phase!=="home")button("主選單",()=>{
        clearTimeout(job);job=null;opponent?.stop();
        steps=[];phase="home";selected=null;observe=false;draw();
      });
    }
    function start(side){
      const begin=()=>{
        steps=[];computer=side;level="hard";stamp=resigned=result=job=selected=null;
        phase="play";dead.clear();observe=true;save();draw();
      };
      if(saves?.game?.length&&!saves.game.result)ask("取代未完成的對局？",[["開始新局",begin]]);
      else begin();
    }
    function restore(){
      const {modelContent:m,privateContent:d}=saves.game.snapshot;
      steps=Go.replay(d.moves,d.restarts);
      computer=saves.game.ai?m.computer:null;level=["normal","easy"].includes(m.difficulty)?m.difficulty:"hard";
      resigned=m.resigned||null;stamp=m.id?{id:m.id,endedAt:m.endedAt}:null;
      phase=saves.game.result?"result":Go.passed(steps)?"count":"play";
      recommend=advice();dead=new Set(Array.isArray(d.dead)?d.dead.filter(p=>Go.position(steps)[p]):recommend);
      result=phase==="result"?evaluate():null;observe=phase==="play"&&m.attentive!==false;draw();
    }
    function move(p){
      const next=Go.move(steps,p);
      if(typeof next==="string"){hint.textContent=next;return;}
      selected=null;steps.push(next);
      if(Go.passed(steps)){phase="count";observe=false;recommend=advice();dead=new Set(recommend);}
      save();draw();
    }
    function pick(p){
      if(confirmation||thinking())return;
      if(phase==="count"){Go.toggleGroup(Go.position(steps),dead,p);save();draw();return;}
      const board=Go.position(phase==="review"?steps.slice(0,review):steps);
      if(observe&&board[p]){
        selected=p;drawBoard();
        const air=Go.connected(board,p).air;
        hint.textContent=p+(air.length===1?" 被叫吃，最後一氣 "+air[0]:" 棋串共有 "+air.length+" 氣");return;
      }
      if(phase==="play")move(p);
    }
    function reply(){
      function tick(){
        if(!el.isConnected||!thinking()){job=null;opponent.stop();return;}
        const p=opponent.poll(steps,level,7);
        if(p===undefined)job=setTimeout(tick,8);
        else{job=null;move(p);}
      }
      job=setTimeout(tick,150);
    }
    function resume(side){
      Go.resume(steps,side);phase="play";dead.clear();save();draw();
    }
    function evaluate(){
      const board=Go.position(steps);
      return resigned?Go.resignation(board,resigned):Go.score(board,dead);
    }
    function finish(){phase="result";observe=false;result=evaluate();save();draw();}
    if(recover&&saves?.game)restore();else draw();
  }
  root.QiBasic={open};
  // A browser that cannot parse the graphics entry point still has the rules.
  window.addEventListener("DOMContentLoaded",()=>{
    if(!root.QiRuntime?.started)open();
  },{once:true});
})(globalThis);
