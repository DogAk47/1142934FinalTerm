/* Local 9x9 opponent. Use one worker per match, with the same search iterator
   available in small slices if the browser blocks background execution. */
(function (root, create) {
  "use strict";
  const node=typeof module==="object"&&module.exports;
  const Go=node?require("./go.js"):root.GoBoard;
  const api=create(Go);

  function serve(rules,ai){
    self.onmessage=({data:{id,points,restarts,level}})=>{
      const search=ai.think(rules.replay(points,restarts),level);
      let step;
      do{step=search.next();}while(!step.done);
      self.postMessage({id,point:step.value});
    };
  }

  function createPlayer(env=root){
    const replyTimeout=5000;
    let worker=null,disabled=false,job=null,serial=0;
    function close(){
      const old=worker;
      worker=null;
      old?.terminate();
    }
    function stop(){
      job=null;
      close();
    }
    function local(){
      disabled=true;
      close();
      if(job)job.reader=api.think(job.history,job.level);
    }
    function start(){
      const code=[Go.workerSource(),"\n(",serve,")(self.GoBoard,(",create,")(self.GoBoard));"];
      const url=env.URL.createObjectURL(new env.Blob(code,{type:"text/javascript"}));
      try{worker=new env.Worker(url,{name:"go-opponent"});}
      finally{env.URL.revokeObjectURL(url);}
      const current=worker;
      worker.onerror=worker.onmessageerror=event=>{
        event.preventDefault();
        if(worker===current)local();
      };
      worker.onmessage=({data})=>{
        if(worker!==current||!job||data?.id!==job.id)return;
        const p=data.point;
        if((p!==null&&typeof p!=="string")||typeof Go.move(job.history,p)==="string")local();
        else job.point=p;
      };
    }
    // Only the caller commits a move. undefined means thinking, null is a pass.
    function poll(moves,level=api.defaultLevel,budget=5){
      if(job&&(job.level!==level||job.history.length!==moves.length||job.history.at(-1)!==moves.at(-1)))stop();
      if(!job){
        job={id:++serial,level,history:moves.slice(),started:performance.now()};
        if(disabled)job.reader=api.think(job.history,level);
        else try{
          if(!worker)start();
          worker.postMessage({id:job.id,level,points:moves.map(m=>m.p),restarts:Go.resumptions(moves)});
        }catch{local();}
      }
      // Some embedded views accept a worker and then silently drop the job.
      if(!job.reader&&job.point===undefined&&performance.now()-job.started>=replyTimeout)local();
      if(job.reader){
        const until=performance.now()+budget;
        do{
          const step=job.reader.next();
          if(step.done){job.point=step.value;break;}
        }while(performance.now()<until);
      }
      const point=job.point;
      if(point!==undefined)job=null;
      return point;
    }
    return {poll,stop};
  }
  api.createPlayer=createPlayer;
  if(node)module.exports=api;
  else root.GoOpponent=api;
})(globalThis, function (Go) {
  "use strict";
  const { points, adjacent, connected } = Go;
  const defaultLevel = "hard";
  const widths = { normal: [10, 5], hard: [12, 7, 5] };
  const other = s => s === "B" ? "W" : "B";
  const sign = s => s === "B" ? 1 : -1;
  const coords = Object.fromEntries(points.map((p,i) => [p,[i%9, Math.floor(i/9)]]));
  const grid = points.map(p => {
    const [x,y] = coords[p], edge = Math.min(x,y,8-x,8-y);
    const near = [], diagonal = [];
    for (const q of points) {
      const [a,b] = coords[q], d = (a-x)**2 + (b-y)**2;
      if (d === 2) diagonal.push(q);
      if (d && d <= 16) near.push([q,d,1/d]);
    }
    const star = (x===2 || x===6) && (y===2 || y===6);
    return { p, edge, star, neighbors:adjacent(p), diagonal, near };
  });

  function chains(board) {
    const at = Object.create(null), groups = [];
    for (const p in board) {
      if (at[p]) continue;
      const g = connected(board,p);
      g.side = board[p];
      for (const s of g.stones) at[s] = g;
      groups.push(g);
    }
    return { at, groups };
  }

  function eye(board, cell, side) {
    if (!cell.neighbors.every(q => board[q] === side)) return false;
    const friends = cell.diagonal.filter(q => board[q] === side).length;
    return friends >= (cell.edge === 0 ? cell.diagonal.length : 3);
  }

  // Rank legal moves before search. Large captures and saving an entire chain
  // matter more than making an isolated threat. Never fill a secure eye.
  function candidates(history) {
    const board = Go.position(history), side = Go.turn(history), enemy = other(side);
    const area = Go.score(board), { at } = chains(board);
    const count = area.stones.B + area.stones.W;
    const opening = Math.max(0,1-count/24);
    const answers = [];
    for (const cell of grid) {
      const { p, edge, star, neighbors, diagonal, near } = cell;
      if (board[p] || eye(board,cell,side)) continue;
      const adjacentGroups = new Set();
      for (const q of neighbors) if (at[q]) adjacentGroups.add(at[q]);
      let saved=0, pressure=0, guard=0, friendly=0, opposing=0, capture=0;
      for (const g of adjacentGroups) {
        const n = g.stones.length, air = g.air.length;
        if (g.side === side) {
          friendly++;
          if (air===1) saved+=n;
          if (air===2) guard+=Math.min(4,n);
        } else {
          opposing++;
          if (air===1) capture+=n;
          if (air===2) pressure+=Math.min(5,n);
        }
      }
      const own = area.owner[p] === side;
      if (own && !saved && !capture) continue;
      const move = Go.move(history,p);
      if (typeof move === "string") continue;
      const group = connected(move.board,p), air = group.air.length;
      if (air===1 && !capture) continue;
      // A small enclosed enemy region is usually a losing invasion.
      if (area.owner[p]===enemy && !friendly && area.stones[side] && !capture &&
          (air<=2 || area.space[enemy]<7)) continue;
      let distance=20, support=0;
      for (const [q,d,w] of near) {
        if (!board[q]) continue;
        distance=Math.min(distance,d);
        support+=board[q]===side ? w : -w;
      }
      const link=diagonal.some(q=>board[q]===side);
      const line = [-1.32, -.25, .56, .35, .35][edge];
      const layout = opening * ((star?1.45:p==="E5"?1.07:0) +
        .11*Math.min(10,distance) + line*1.15);
      const shape = layout + line + .32*Math.min(4,air) + (link ? .43 : 0) +
        (friendly>1 ? .91 : 0) + (opposing>1 ? .95 : 0) -
        .41*Math.abs(support) - (air===2 ? .77 : 0);
      const urgency = capture*7 + (air>1 ? saved*6.2 : 0) + pressure*1.72 + guard*.73;
      const priority = urgency + shape - (air===1?1.3*group.stones.length:0);
      answers.push({move,priority,shape,capture,saved,pressure});
    }
    answers.sort((a,b)=>b.priority-a.priority);
    return answers;
  }

  // Estimate unsettled points using distance-weighted influence. Unlike the
  // agreed final score, this evaluation does not give the first stone 81 points.
  function estimate(history) {
    const board=Go.position(history), side=Go.turn(history), {groups}=chains(board);
    let value=0;
    for (const g of groups) {
      const n=g.stones.length, air=g.air.length;
      let strength=n+.085*Math.min(air,5);
      if (air===1) strength-=(g.side===side ? .55 : 1.64)*n+.32;
      if (air===2) strength-=.17*Math.min(n,5);
      value+=sign(g.side)*strength;
    }
    for (const {p,near} of grid) {
      if (board[p]) continue;
      let force=0;
      for (const [q,,w] of near) if (board[q]) force+=sign(board[q])*w;
      value+=.66*force/(.93+Math.abs(force));
    }
    return sign(side)*value;
  }

  // Negamax with alpha-beta pruning. Suspend at new positions to keep the
  // board responsive even on phones. Each branch includes its full ko history.
  function* search(history, limits, depth, alpha, beta) {
    if (depth===limits.length) return estimate(history);
    yield;
    const options=candidates(history).slice(0,limits[depth]);
    if (!options.length) return estimate(history);
    let best=-Infinity;
    for (const {move,shape} of options) {
      const bonus=shape*.125;
      const reply=yield* search(history.concat(move),limits,depth+1,bonus-beta,bonus-alpha);
      best=Math.max(best,bonus-reply);
      alpha=Math.max(alpha,best);
      if (alpha>=beta) break;
    }
    return best;
  }

  function* think(moves,level=defaultLevel,random=Math.random) {
    const history=moves.slice(), side=Go.turn(history);
    if (Go.passed(history)) return null;
    const options=candidates(history);
    if (!options.length) return null;
    const area=Go.score(Go.position(history)), previousPass=Go.isPass(history.at(-1));
    // Answer a pass on a settled board. Do not abandon a live fight just
    // because the opponent passed while there are still open intersections.
    const contested=options.some(c=>c.saved || c.capture || c.pressure);
    if (previousPass && !contested && area.neutral<=2 && area.winner===side) return null;
    if (level==="easy") {
      const margin=options[0].priority-2.4;
      const choices=options.slice(0,6).filter(c=>c.priority>=margin);
      return choices[Math.min(choices.length-1,Math.floor(random()*choices.length))].move.p;
    }
    const limits=level==="hard"?widths.hard:widths.normal;
    let best=-Infinity, chosen=null;
    for (const c of options.slice(0,limits[0])) {
      const bonus=.23*c.shape + .13*c.priority + random()*(level==="hard" ? .085 : .28);
      const reply=yield* search(history.concat(c.move),limits,1,-Infinity,bonus-best);
      const value=bonus-reply;
      if (value>best) {best=value;chosen=c.move.p;}
    }
    return chosen;
  }
  return { think, defaultLevel };
});
