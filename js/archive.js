/* 藏棋閣 · a read-only viewer over completed local games. */
window.QiArchive=(()=>{
  "use strict";
  const Go=window.GoBoard,Record=window.QiRecord,Art=window.QiPainting;
  const pad=n=>String(n).padStart(2,"0");
  function dateLabel(t){
    if(!t)return "日期未記錄";
    const d=new Date(t);
    return d.getFullYear()+"."+pad(d.getMonth()+1)+"."+pad(d.getDate())+"　"+pad(d.getHours())+":"+pad(d.getMinutes());
  }
  function miniature(c,board){
    const paper=c.createLinearGradient(0,0,180,180);
    paper.addColorStop(0,"#d0b987");paper.addColorStop(.4,"#f7eacc");paper.addColorStop(1,"#c4c1a3");
    c.fillStyle=paper;c.fillRect(0,0,180,180);
    c.strokeStyle="#443e2d9c";c.lineWidth=1.35;c.beginPath();
    for(let i=14;i<=166;i+=19){
      c.moveTo(i,14);c.lineTo(i,166);c.moveTo(14,i);c.lineTo(166,i);
    }
    c.stroke();
    for(const [i,p] of Go.points.entries()){
      const x=14+i%9*19,y=14+Math.floor(i/9)*19;
      if(!board[p]&&![20,24,40,56,60].includes(i))continue;
      c.fillStyle=board[p]==="W"?"#fffdf1":"#172e30";c.strokeStyle="#352f21aa";
      c.beginPath();c.arc(x,y,board[p]?8.9:2.2,0,Math.PI*2);c.fill();c.stroke();
    }
  }
  function blank(c){
    c.clearRect(0,0,680,330);
    for(let i=0;i<6;i++){
      c.strokeStyle="rgba(234,203,136,"+(.55-i*.092)+")";c.lineWidth=2;
      c.beginPath();c.ellipse(340,167,141+i*32,106+i*9,-.14,0,Math.PI*2);c.stroke();
    }
    Art.carp(c,394,52,1.24,.65,false);Art.carp(c,286,276,1.24,Math.PI+.65,true);
  }
  function mount(root,{saves,levels,exportRecord,bindHover,openGame}){
    const box=root.querySelector(".archive"),get=s=>box.querySelector(s);
    const list=get(".scroll-list"),paper=get(".scroll-paper"),canvas=get(".scroll-preview");
    const narrow=matchMedia("(max-width:740px)");
    let chosen=null,current=null,report=null,roll=null;
    function opponent(item,full=false){
      if(!item.ai)return "雙人對弈";
      const m=item.snapshot.modelContent;
      const level=Object.hasOwn(levels,m.difficulty)?levels[m.difficulty]:levels.hard;
      return (full?"你執"+(m.computer==="W"?"黑":"白")+" · 電腦":"人機")+" · "+level;
    }
    function reveal(item,expand=true){
      chosen=item.id;current=item;
      for(const button of list.children)button.setAttribute("aria-pressed",String(button.item===item));
      const d=item.snapshot.privateContent;
      report=Record.summarize(Go.replay(d.moves,d.restarts),item.score);
      const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
      const grid=Art.base(ctx,w,h,w,h,report,true);
      Art.areas(ctx,grid,Record.areas(report),1);
      canvas.setAttribute("aria-label",report.winner+"，"+item.length+" 手終局棋形");
      get(".scroll-caption h3").textContent=report.winner;
      const score=item.score;
      get(".scroll-score").textContent=score.resigned?(score.resigned==="B"?"黑":"白")+"棋認輸":
        "黑 "+score.totals.B+" 子　白 "+score.totals.W+" 子";
      const info=get(".scroll-info");
      info.replaceChildren();
      for(const value of [dateLabel(item.endedAt),opponent(item,true),item.length+" 手"]){
        const span=document.createElement("span");
        span.style.whiteSpace="nowrap";span.textContent=value;
        if(info.childElementCount)info.append("　");
        info.append(span);
      }
      box.classList.toggle("expanded",expand);
      get(".scroll-page").scrollTop=0;
      if(expand&&narrow.matches)get(".archive-back").focus({preventScroll:true});
      roll?.cancel();
      if(!root.classList.contains("still")&&(expand||!narrow.matches)){
        roll=paper.animate?.([{clipPath:"inset(0 0 96% 0)"},{clipPath:"inset(0)"}],
          {duration:475,easing:"cubic-bezier(.17,.68,.23,1)"});
      }
    }
    function card(item,i){
      const b=document.createElement("button");
      b.className="scroll-entry";b.item=item;
      b.innerHTML='<canvas width="180" height="180" aria-hidden="true"></canvas><span><time></time><b></b><small></small></span><i aria-hidden="true"></i>';
      miniature(b.querySelector("canvas").getContext("2d"),item.score.board);
      b.querySelector("time").textContent=dateLabel(item.endedAt);
      b.querySelector("b").textContent=opponent(item);
      b.querySelector("small").textContent=(item.score.winner==="B"?"黑":"白")+"棋"+
        (item.score.resigned?"中盤勝":"勝")+"　"+item.length+" 手";
      bindHover(b,i);
      b.onclick=()=>reveal(item);
      return b;
    }
    function open(returning=false){
      const items=saves.archive;
      const active=returning&&items.find(x=>x.id===chosen)||items[0];
      box.classList.remove("expanded");
      get(".archive-empty").hidden=!!active;
      get(".archive-books").hidden=!active;
      get(".archive-total").textContent=items.length+" / "+saves.capacity+" 局";
      get(".archive-note").textContent=saves.archivePersisted?
        "僅保存在此瀏覽器，保留最近 "+saves.capacity+" 局實戰":"無法寫入本機，請在離開前下載棋譜";
      list.replaceChildren(...items.map(card));
      window.QiRuntime.openDialog(box);
      if(active){
        reveal(active,returning);
        const selected=list.querySelector('[aria-pressed="true"]');
        if(!narrow.matches||!returning){
          selected.focus({preventScroll:true});selected.scrollIntoView({block:"nearest"});
        }
      }else blank(get(".archive-empty canvas").getContext("2d"));
    }
    function back(){
      box.classList.remove("expanded");
      list.querySelector('[aria-pressed="true"]')?.focus();
    }
    root.querySelector(".open-archive").onclick=()=>open();
    get(".archive-close").onclick=get(".archive-leave").onclick=()=>box.close();
    get(".archive-back").onclick=back;
    box.oncancel=e=>{
      if(narrow.matches&&box.classList.contains("expanded")){e.preventDefault();back();}
    };
    for(const ext of ["png","sgf"]){
      get(".archive-"+ext).onclick=()=>exportRecord(ext,report,current.ai?current.snapshot.modelContent.computer:null);
    }
    for(const action of ["review","film"]){
      get(".archive-"+action).onclick=()=>{box.close();openGame(current,action==="film");};
    }
    return {open};
  }
  return {mount};
})();
