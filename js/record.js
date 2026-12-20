/* The review, SGF and souvenir all refer to the same immutable move list. */
(function(root,create){
  "use strict";
  if(typeof module==="object"&&module.exports)module.exports=create(require("./go.js"),require("./life.js"));
  else root.QiRecord=create(root.GoBoard,root.GoLife);
})(globalThis,function(Go,Life){
  "use strict";
  const color=s=>s==="B"?"黑":"白";
  const letters="abcdefghi";
  function coordinate(p){
    if(p===null)return "";
    const i=Go.points.indexOf(p);
    if(i<0)throw new Error("棋譜座標不在九路盤內");
    return letters[i%9]+letters[Math.floor(i/9)];
  }
  function summarize(moves,score){
    const captures={B:0,W:0};
    let take=null,save=null,first=null;
    for(const [index,m] of moves.entries()){
      if(!m.p)continue;
      const play={number:index+1,side:m.side,p:m.p};
      first??=play;
      captures[m.side]+=m.removed.length;
      if(m.removed.length>(take?.count||0))take={...play,count:m.removed.length,action:"提取"};
      // Count only the endangered stones that actually survived this move,
      // excluding the reinforcing stone and healthy strings joined to it.
      const before=Life.inspect(moves[index-1]?.board||{}),after=Life.inspect(m.board);
      let saved=0;
      for(const group of before.atari){
        const now=after.at[group.stones[0]];
        if(group.side===m.side&&now?.side===m.side&&now.air.length>1)saved+=group.stones.length;
      }
      if(saved>(save?.count||0))save={...play,count:saved,action:"救回"};
    }
    const highlights=[];
    for(const play of [take,save]){
      if(!play)continue;
      const label=play.action+" "+play.count+" 子";
      if(highlights[0]?.number===play.number)highlights[0].label+="、"+label;
      else highlights.push({...play,label});
    }
    if(!highlights.length&&first)highlights.push({...first,label:"開局"});
    if(highlights.length===0&&moves.length)highlights.push({number:moves.length,side:moves.at(-1).side,label:"虛手",p:null});
    const winner=color(score.winner)+"棋"+(score.resigned?"中盤勝":"勝");
    const lastLive=moves.findLast(m=>m.p&&score.board[m.p]===m.side);
    const dead=Go.points.filter(p=>Go.position(moves)[p]&&!score.board[p]);
    return {moves,score,captures,highlights,winner,last:lastLive?.p||null,dead};
  }
  function description(h){
    return "第 "+h.number+" 手　"+color(h.side)+(h.p?" "+h.p:"")+"　"+h.label;
  }
  function scoring(score){
    if(score.resigned)return color(score.resigned)+"棋認輸，中盤勝負，不數子";
    return "黑 "+score.totals.B+" 子，白 "+score.totals.W+" 子，公氣 "+score.neutral+" 點平分";
  }
  const rule="臺灣九路數子，黑滿 "+Go.blackTarget+" 子勝";
  const escape=value=>String(value).replace(/[\\\]]/g,"\\$&");
  function sgf(report,computer){
    const {score,moves,highlights,dead,winner}=report;
    const prop=(name,value)=>name+"["+escape(value)+"]";
    const name=side=>computer?(computer===side?"電腦":"玩家"):color(side)+"棋";
    const conclusion=[winner,scoring(score)];
    if(dead.length)conclusion.push("移除死子 "+dead.join("、"));
    // Taiwan's fixed threshold is not an extra komi. Record the winner, and
    // keep the two exact area totals in the comment rather than inventing a margin.
    let out="(;GM[1]FF[4]CA[UTF-8]SZ[9]AP[QiJourney:1]GN[一氣之間 · 九路圍棋]";
    out+=prop("RU",rule)+prop("PB",name("B"))+prop("PW",name("W"));
    out+=prop("RE",score.winner+(score.resigned?"+R":"+"))+prop("C",conclusion.join("。"));
    for(const [index,m] of moves.entries()){
      out+="\n;"+prop(m.side,coordinate(m.p));
      const note=highlights.find(h=>h.number===index+1);
      if(m.resume)out+=prop("C","雙方虛手後爭議續弈，由"+color(m.resume)+"方先下");
      else if(note)out+=prop("C",note.label);
    }
    return out+")\n";
  }
  // A wave from the last surviving stone reveals only the adjudicated areas.
  function areas(report){
    const {score,last}=report;
    if(score.resigned)return [];
    const centre=Go.points.indexOf(last||"E5");
    return Go.points.flatMap((p,i)=>{
      if(score.board[p])return [];
      return [{p,i,side:score.owner[p]||null,
        radius:Math.hypot(i%9-centre%9,Math.floor(i/9)-Math.floor(centre/9))}];
    }).sort((a,b)=>a.radius-b.radius);
  }
  function count(score,areas,shown){
    const sums={...score.stones};
    for(const {side} of areas.slice(0,shown)){
      if(side)sums[side]++;
      else {sums.B+=.5;sums.W+=.5;}
    }
    return sums;
  }
  return {summarize,coordinate,sgf,description,scoring,rule,areas,count};
});
