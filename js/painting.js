/* A local, resolution-independent ink painting. The screen and PNG use the
   same board layout. Only the small area marks change while counting. */
window.QiPainting=(function(Go,Record){
  "use strict";
  const tau=Math.PI*2,ink="#173d40",rust="#a43424",paper="#f6eed9";
  const kai='"DFKai-SB","BiauKai","STKaiti","Kaiti TC","PMingLiU",serif';
  const song='"Microsoft JhengHei","PingFang TC",sans-serif';
  function brush(c,d,fill,stroke,width=1){
    const path=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path);}
  }
  function text(c,t,x,y,n,col=ink,font=kai,align="center"){
    c.fillStyle=col;c.font=n+"px "+font;c.textAlign=align;c.textBaseline="middle";
    c.fillText(t,x,y);
  }
  function dot(c,x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill();
  }
  function line(c,x,y,a,b,color,width=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function carp(c,x,y,scale,angle,white,beat=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    const dark=white?"#a03e25":"#143f45",gold=white?"#c26336":"#bd954d";
    const fin=white?"#fffcdeb8":"#18464bb3";
    for(const [i,[shape,ray]] of [
      ["M-17 51Q-57 52-54 90Q-26 76-15 61Z","M-20 55Q-40 60-49 84"],
      ["M17 51Q46 66 30 102Q31 87 13 73Z","M20 58Q35 76 31 92"],
      ["M-37 123Q-67 124-85 162Q-58 146-41 144Q-46 160-37 185Q-16 149-30 124Z","M-32 131Q-31 151-37 170M-37 130Q-63 137-77 155"]
    ].entries()){
      const px=i===2?-32:i?17:-17,py=i===2?129:51;
      c.save();c.translate(px,py);c.rotate(beat*(i===2?1.7:i?.63:-.63));c.translate(-px,-py);
      brush(c,shape,fin,gold,1.5);brush(c,ray,null,gold,1);
      c.restore();
    }
    const body="M-39 137C-37 113-4 102-23 54C-39 7-10-8 2-7C23-5 35 18 24 65C14 116-17 101-33 137Z";
    brush(c,body,white?"#fffbea":"#10363c",gold,1.7);
    c.save();c.clip(new Path2D(body));
    brush(c,"M-24 6Q5-19 16 3Q11 27 2 24Q-8 13-24 22ZM9 37Q39 38 21 65Q5 79-4 64Q-1 52 9 37M-17 92Q-14 71 13 83L-9 104Z",
      white?"#ce5033":"#c29a52");
    for(let j=0;j<11;j++)for(let i=-3;i<=3;i++){
      const u=i*9+(j%2)*4-9*Math.pow(j/10,3);
      c.beginPath();c.arc(u,28+j*6.8,5,.14,3.02);c.lineWidth=.9;
      c.strokeStyle=white?"#be7c454f":"#ffe3997d";c.stroke();
    }
    brush(c,"M-15 15C-19 42 6 77-17 105Q-4 68-15 15","#ffffda52");
    c.restore();
    for(const s of [-1,1]){
      dot(c,s*17,11,3.5,gold);dot(c,s*17,11,2,ink);
      c.save();c.scale(s,1);brush(c,"M8 0Q18-15 28-8",null,dark,1.25);c.restore();
    }
    c.restore();
  }
  function* backdrop(c,w,h,aw,ah,rand){
    c.fillStyle=paper;c.fillRect(0,0,w,h);
    const scale=Math.min(aw,ah);
    const sunX=aw*.108,sunY=ah*.135;
    dot(c,sunX,sunY,scale*.061,"#d25c39b8");
    for(let j=0;j<30;j++){
      const y=sunY+(rand()-.5)*scale*.13;
      line(c,0,y,aw*.32,y,"#fffae25c",rand()*scale*.0028);
    }
    for(let j=0;j<3;j++){
      const col=["#4b757331","#25556458","#103e49ab"][j];
      const base=ah*(.2+.22*j),fall=ah*(.4+.23*j);
      const mountain=c.createLinearGradient(0,base,0,fall);
      mountain.addColorStop(0,col);mountain.addColorStop(1,"#89b3a600");
      c.beginPath();c.moveTo(0,fall);
      let grain=0;
      for(let x=0;x<=w+1;x+=1){
        grain=grain*.87+(rand()-.5)*scale*.011;
        const u=x/aw,edge=Math.pow(Math.abs(Math.sin((u-.51)*Math.PI)),2);
        const wave=Math.sin(u*24+j*3)+.47*Math.sin(41*u+j)+.22*Math.cos(99*u);
        const y=base+ah*(.18-edge*.18+wave*.052)+grain;
        c.lineTo(x,y);
        if(rand()<.49)lineOnRock(c,x,y,scale,col,rand);
      }
      c.lineTo(w,fall);c.closePath();c.fillStyle=mountain;c.fill();
      yield;
    }
    for(let i=0;i<165;i++){
      const x=rand()*aw,y=ah*(.76+.24*rand());
      line(c,x,y,x+scale*rand()*.16,y,rand()<.45?"#166e741f":"#fffff9a6",rand()*scale*.003);
    }
    for(let j=0;j<6;j++){
      c.save();c.translate(aw*(.735+j*.032),ah*(.122-.036*Math.cos(j*.87)));
      const k=scale*(.00043+.00038*rand());c.scale(k,k);
      brush(c,"M-15-5Q-7-6 0 1Q7-8 17-7Q7-4 0 5Q-8-3-15-5",ink);c.restore();
    }
    // Soften the mountains behind the score and the board.
    const panel=aw<w-1;
    const wash=panel?c.createLinearGradient(aw*.70,0,aw+.01*w,0):c.createLinearGradient(0,ah*.86,0,ah);
    wash.addColorStop(0,"#f6eed900");wash.addColorStop(1,paper);
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    yield;
    for(let i=0;i<14000;i++){
      const x=rand()*w,y=rand()*h;
      line(c,x,y,x+rand()*scale*.013,y+scale*(rand()-.5)*.003,i%2?"#9e79521b":"#fffef383",rand()*.002*scale);
      if((i+1)%512===0)yield;
    }
  }
  function lineOnRock(c,x,y,scale,tint,rand){
    // fillRect leaves the open ridgeline path intact.
    c.fillStyle=tint;c.globalAlpha=.22;
    c.fillRect(x,y,1,rand()*scale*.08);c.globalAlpha=1;
  }
  function stone(c,x,y,r,white,mark){
    const g=c.createRadialGradient(x-r*.35,y-r*.45,0,x,y,r);
    g.addColorStop(0,white?"#fffef8":"#5c7072");g.addColorStop(.47,white?"#fffbee":"#183237");
    g.addColorStop(.84,white?"#e8e1cd":"#0a1c20");g.addColorStop(1,white?"#b4a78e":"#394b4a");
    dot(c,x+.07*r,y+.13*r,r,"#2b211d35");dot(c,x,y,r,g);
    if(mark){
      c.beginPath();c.arc(x,y,r*.3,0,tau);c.lineWidth=r*.092;c.strokeStyle=white?rust:"#ffdb7d";c.stroke();
    }
  }
  // The film can pause between batches. The seeded brush sequence is shared
  // with instant results and the printable poster regardless of frame rate.
  function* paintBase(c,w,h,aw,ah,report,print=false,hideFish=false){
    let seed=1876;
    for(const m of report.moves)seed=Math.imul(seed,31)+Go.points.indexOf(m.p)|0;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    yield* backdrop(c,w,h,aw,ah,rand);
    yield;
    const width=Math.min(ah*.744,aw*.588),space=width/8;
    const x=aw*.518-width*.5,y=ah*.515-width*.5;
    const l=Math.min(aw,ah);
    c.lineCap="round";
    const labelX=Math.min(aw*.093,x*.47);
    for(const [i,t] of Array.from("一氣之間").entries())text(c,t,labelX,ah*.27+i*l*.086,l*.075,ink);
    c.save();c.translate(labelX,ah*.27+l*.359);c.rotate(-.06);c.fillStyle=rust;
    c.fillRect(-l*.024,-l*.043,l*.048,l*.086);
    text(c,"九",0,-l*.019,l*.034,paper);text(c,"路",0,l*.018,l*.034,paper);c.restore();
    yield;
    const fish=[[aw*.117,ah*.755,l*.001,-.12],[aw*.91,ah*.56,l*.00108,2.9]];
    if(!hideFish)fish.forEach((pose,i)=>carp(c,...pose,!!i));
    yield;
    const pad=space*.64;
    c.fillStyle="#fff6de94";c.fillRect(x-pad,y-pad,width+pad*2,width+pad*2);
    c.strokeStyle="#9376469e";c.lineWidth=l*.0013;c.strokeRect(x-pad,y-pad,width+pad*2,width+pad*2);
    for(let i=0;i<9;i++){
      const a=x+i*space,b=y+i*space,bold=i===0||i===8;
      line(c,x,b,x+width,b,"#233831db",space*(bold ? .031 : .019));
      line(c,a,y,a,y+width,"#233831db",space*(bold ? .031 : .019));
      text(c,Go.columns[i],a,y+width+space*.515,space*.174,"#5a6153","Georgia");
      text(c,String(9-i),x-space*.51,b,space*.18,"#5a6153","Georgia");
    }
    for(const [i,j] of [[2,2],[6,6],[2,6],[6,2],[4,4]])dot(c,x+i*space,y+j*space,space*.07,ink);
    yield;
    for(const [i,p] of Go.points.entries()){
      if(report.score.board[p])stone(c,x+i%9*space,y+Math.floor(i/9)*space,space*.45,report.score.board[p]==="W",report.last===p);
    }
    if(!print)text(c,"1142934FinalTerm",aw*.516,ah*.967,Math.max(10,l*.021),"#4f6058","Georgia");
    return {x,y,space,fish};
  }
  function base(...args){
    const work=paintBase(...args);
    let step;
    do{step=work.next();}while(!step.done);
    return step.value;
  }
  function areas(c,grid,list,fraction){
    const {x,y,space}=grid;
    let shown=0;
    for(let i=0;i<list.length;i++){
      const a=list[i],k=Math.min(1,Math.max(0,(fraction*(list.length+5)-i)/5));
      if(!k)continue;
      if(k>=.5)shown++;
      const u=x+(a.i%9)*space,v=y+Math.floor(a.i/9)*space;
      c.globalAlpha=k;
      const sz=space*.213*(1-(1-k)**3);
      c.fillStyle=a.side==="B"?"#d18e2033":a.side==="W"?"#438d9a33":"#ffffff36";
      c.fillRect(u-space*.46,v-space*.46,space*.92,space*.92);
      c.save();c.translate(u,v);c.rotate(Math.PI/4);
      c.fillStyle=a.side==="B"?"#b47215":a.side==="W"?"#23758a":"#f6eed9";
      c.fillRect(-sz*.5,-sz*.5,sz,sz);c.strokeStyle=a.side?"#fff1c1":"#466264";
      c.lineWidth=space*.029;c.strokeRect(-sz*.5,-sz*.5,sz,sz);c.restore();
    }
    c.globalAlpha=1;return shown;
  }
  function poster(report){
    const canvas=document.createElement("canvas"),c=canvas.getContext("2d");
    canvas.width=1920;canvas.height=1200;
    const grid=base(c,1920,1200,1220,1200,report,true);
    areas(c,grid,Record.areas(report),1);
    const {score,captures,winner,highlights,moves}=report,x=1512;
    c.strokeStyle="#9e835269";c.lineWidth=2;c.strokeRect(26,26,1868,1148);
    c.strokeRect(33,33,1854,1134);
    text(c,"九 路 圍 棋    ／    棋 局 留 影",x,179,28,"#87652e");
    text(c,winner,x-25,326,score.resigned?84:121);
    c.save();c.translate(1778,343);c.rotate(-.09);
    c.fillStyle=rust;c.fillRect(-36,-39,72,78);c.strokeStyle=paper;c.strokeRect(-31,-34,62,68);
    text(c,score.winner==="B"?"黑":"白",0,-15,31,paper);text(c,"勝",0,15,31,paper);c.restore();
    line(c,x-262,445,x+262,445,"#bca371",2);
    if(score.resigned){
      text(c,(score.resigned==="B"?"黑":"白")+"棋認輸",x,538,48);
    }else{
      for(const [j,side] of ["B","W"].entries()){
        const u=x-142+284*j;
        stone(c,u-42,513,19,!!j,false);
        text(c,j?"白棋":"黑棋",u+22,513,32);
        text(c,score.totals[side]+" 子",u,596,68);
        text(c,score.stones[side]+" 子 ＋ "+score.space[side]+" 空"+(score.half?" ＋ "+score.half:""),u,666,23,ink,song);
      }
      text(c,(score.neutral?"公氣 "+score.neutral+" 點平分   ·   ":"")+"黑滿 "+score.blackTarget+" 子勝",x,728,25,"#765831",song);
    }
    text(c,"共 "+moves.length+" 手    ·    黑提 "+captures.B+" 子    ·    白提 "+captures.W+" 子",x,802,30);
    line(c,x-262,864,x+262,864,"#bca371",2);
    highlights.forEach((e,i)=>text(c,Record.description(e),x,944+i*63,31));
    text(c,"一 氣 之 間    ·    1142934FinalTerm",x,1103,24,"#856a43");
    return canvas;
  }
  return {base,paintBase,areas,poster,carp};
})(window.GoBoard,window.QiRecord);
