/* One result view for live games, saved games and the showcase. */
window.createResult=function(root,actions){
  "use strict";
  const {review,stamp,notice}=actions;
  const Record=window.QiRecord,Art=window.QiPainting;
  const get=s=>root.querySelector(s),panel=get(".verdict"),page=get(".ink-page"),space=get(".ink-space");
  const base=get(".ink-board"),overlay=get(".ink-areas"),seal=get(".seal");
  const black=get(".b-score"),white=get(".w-score");
  let report,computer,showcase,points,grid,start,stamped,previous,sheet,painting;
  function download(blob,filename){
    if(!blob){notice("無法建立檔案，請再試一次");return;}
    let url;
    try{url=URL.createObjectURL(blob);}catch{notice("無法匯出檔案，請檢查瀏覽器下載設定");return;}
    const a=document.createElement("a");
    a.href=url;a.download=filename;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function exportRecord(ext,current=report,opponent=computer){
    const name="一氣之間-"+current.moves.length+"手-"+current.winner+"."+ext;
    if(ext==="sgf"){
      download(new Blob([Record.sgf(current,opponent)],{type:"application/x-go-sgf;charset=utf-8"}),name);
    }else{
      try{Art.poster(current).toBlob(blob=>download(blob,name),"image/png");}
      catch{notice("無法匯出圖片，可改用 SGF 棋譜");}
    }
  }
  get(".save-sgf").onclick=()=>exportRecord("sgf");
  get(".save-art").onclick=()=>exportRecord("png");
  function invalidate(){
    grid=sheet=painting=null;
    previous=-1;
  }
  function matches(moves,score,opponent,demo){
    return report?.moves===moves&&report.score===score&&computer===opponent&&showcase===demo;
  }
  function describe(moves,score,opponent,demo){
    invalidate();
    computer=opponent;showcase=demo;
    report=Record.summarize(moves,score);
    points=Record.areas(report);
    const {winner,highlights,captures}=report;
    get(".ink-caption").textContent="臺灣九路　·　"+(demo?"示範對局":computer?"人機對弈":"雙人對弈");
    get(".rematch span").textContent=demo?"雙人開局":"再來一局";
    get(".verdict h2").textContent=winner;
    seal.textContent=score.winner==="B"?"黑勝":"白勝";
    if(computer)get(".ink-caption").textContent+="　·　"+(computer===score.winner?"電腦勝":"你勝");
    base.setAttribute("aria-label",winner+"。"+Record.scoring(score));
    white.hidden=!!score.resigned;
    if(score.resigned){
      black.textContent=(score.resigned==="B"?"黑":"白")+"棋認輸";white.textContent="";
      get(".score-rule").textContent="中盤勝負，保留認輸時的棋形";
    }else{
      get(".score-rule").textContent=(score.neutral?"公氣 "+score.neutral+" 點平分":"數子法")+"　·　黑滿 "+score.blackTarget+" 子勝";
      totals(points.length,true);
    }
    get(".record-stats").textContent="共 "+moves.length+" 手　·　黑提 "+captures.B+" 子　白提 "+captures.W+" 子";
    const list=get(".highlights");
    list.replaceChildren();list.hidden=!highlights.length;
    for(const h of highlights){
      const b=document.createElement("button");
      b.textContent=Record.description(h);
      b.title="回看第 "+h.number+" 手";b.onclick=()=>review(h.number);
      actions.bindHover(b,h.number);
      list.appendChild(b);
    }
  }
  function show(moves,score,opponent,demo,animate){
    if(!matches(moves,score,opponent,demo))describe(moves,score,opponent,demo);
    start=animate?performance.now():null;
    stamped=!animate;previous=-1;panel.scrollTop=0;
    seal.getAnimations?.().forEach(a=>a.cancel());
    seal.style.visibility=stamped?"visible":"hidden";
    if(sheet&&(sheet.width!==page.clientWidth||sheet.height!==page.clientHeight||
      sheet.aw!==space.clientWidth||sheet.ah!==space.clientHeight||sheet.scale!==density()))invalidate();
    draw(performance.now(),animate);
    return report.winner;
  }
  function density(){return Math.min(2,window.devicePixelRatio||1.25);}
  function offscreen(read){
    panel.style.visibility="hidden";panel.hidden=false;
    try{read();}
    finally{panel.hidden=true;panel.style.visibility="";}
  }
  function warmLayout(){
    // Resolve the CJK fonts and vertical seal while board shaders compile.
    // The actual score and size must still come from the completed match.
    if(!report&&panel.hidden)offscreen(()=>page.clientWidth);
  }
  function begin(hideFish=false){
    const w=page.clientWidth,h=page.clientHeight,aw=space.clientWidth,ah=space.clientHeight,scale=density();
    for(const c of [base,overlay]){
      c.width=Math.round(w*scale);c.height=Math.round(h*scale);
      c.getContext("2d").setTransform(scale,0,0,scale,0,0);
    }
    painting=Art.paintBase(base.getContext("2d"),w,h,aw,ah,report,false,hideFish);
    sheet={image:base,areas:overlay,width:w,height:h,aw,ah,scale};
    grid=null;previous=-1;
  }
  function advance(){
    const step=painting.next();
    if(step.done){
      grid=sheet.grid=step.value;
      painting=null;
    }
    return step.done;
  }
  // Driven by the film clock, with no pending timers after a pause or exit.
  // Measure the real panel just once, then paint it while it stays hidden.
  function prepare(moves,score,opponent,demo){
    if(!matches(moves,score,opponent,demo)){
      describe(moves,score,opponent,demo);
      return false;
    }
    if(grid)return true;
    if(!painting){
      offscreen(begin);
      return false;
    }
    return advance();
  }
  function stage(moves,score,opponent,demo){
    // A late resize can leave unfinished work when the camera needs the grid.
    while(!prepare(moves,score,opponent,demo)){}
    return sheet;
  }
  function redraw(hideFish=false){
    if(hideFish||!painting)begin(hideFish);
    while(!advance()){}
  }
  function liftFish(){
    redraw(true);
    Art.areas(overlay.getContext("2d"),grid,points,1);
    return {...sheet,scroll:panel.scrollTop};
  }
  function totals(shown,complete){
    const {score}=report,counts=Record.count(score,points,shown);
    for(const [el,side] of [[black,"B"],[white,"W"]]){
      const part=score.stones[side]+" 子 ＋ "+score.space[side]+" 空"+(score.half?" ＋ "+score.half:"");
      el.textContent=(side==="B"?"黑":"白")+"　"+(complete?part+" ＝ ":"")+counts[side]+" 子";
    }
  }
  function draw(now,motion){
    if(!grid)redraw();
    const {score}=report;
    const age=start===null||!motion?2:Math.max(0,(now-start)*.001);
    const t=score.resigned?1:Math.min(1,Math.max(0,(age-.12)/.91));
    if(!score.resigned&&previous!==t){
      const c=overlay.getContext("2d");
      c.clearRect(0,0,overlay.width,overlay.height);
      const shown=Art.areas(c,grid,points,1-(1-t)**2);
      totals(shown,t===1);
      previous=t;
    }
    if(!stamped&&age>=(score.resigned ? .32 : 1.03)){
      stamped=true;seal.style.visibility="visible";
      if(motion){
        seal.animate?.([{opacity:0,transform:"scale(2.5) rotate(-17deg)"},
          {opacity:1,transform:"scale(.94) rotate(-7deg)",offset:.73},
          {transform:"scale(1) rotate(-7deg)"}],{duration:265,easing:"ease-in"});
        stamp(.18);
      }
    }
    return !stamped;
  }
  return {show,draw,prepare,stage,liftFish,exportRecord,invalidate,warmLayout};
};
