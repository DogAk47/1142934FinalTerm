/* Local 9x9 opponent. Use one worker per match, with the same search iterator
   available in small slices if the browser blocks background execution. */
(function (root, create) {
  "use strict";
  const node=typeof module==="object"&&module.exports;
  const Go=node?require("./go.js"):root.GoBoard;
  const api=create(Go);

  function serve(rules,ai){
    self.onmessage=({data:{id,points,restarts,level,tuning,until}})=>{
      // Count the start of the worker and the message as thinking time.
      const time=Math.max(0,until-Date.now());
      const search=ai.think(rules.replay(points,restarts),level,Math.random,{...tuning,time});
      let step;
      do{step=search.next();}while(!step.done);
      self.postMessage({id,point:step.value});
    };
  }

  function createPlayer(env=root,tuning={}){
    // A move takes at most one second, including a worker that never answers.
    const replyTimeout=950;
    let worker=null,disabled=false,job=null,serial=0,misses=0;
    function close(){
      const old=worker;
      worker=null;
      old?.terminate();
    }
    function stop(){
      job=null;
      close();
    }
    function local(retry=false){
      disabled=!retry;
      close();
      if(!job)return;
      const time=Math.max(0,api.limit-(performance.now()-job.started));
      job.reader=api.think(job.history,job.level,Math.random,{...tuning,time});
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
        else{job.point=p;misses=0;}
      };
    }
    // Only the caller commits a move. undefined means thinking, null is a pass.
    function poll(moves,level=api.defaultLevel,budget=5){
      if(job&&(job.level!==level||job.history.length!==moves.length||job.history.at(-1)!==moves.at(-1)))stop();
      if(!job){
        job={id:++serial,level,history:moves.slice(),started:performance.now()};
        if(disabled)local();
        else try{
          if(!worker)start();
          worker.postMessage({id:job.id,level,points:moves.map(m=>m.p),restarts:Go.resumptions(moves),
            tuning,until:Date.now()+api.limit});
        }catch{local();}
      }
      // Some embedded views accept a worker and then silently drop the job.
      // Answer here at once. A second miss in a row ends the use of workers.
      if(!job.reader&&job.point===undefined&&performance.now()-job.started>=replyTimeout)local(++misses<2);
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
  const widths = [10, 5]; // points read for each side at the standard level
  // The advanced level stops at the time limit (ms), or earlier once its choice
  // is settled. Even a late start plays the least number of games.
  const effort = { time:800, games:40000, least:100, open:3 };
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

  // The advanced level plays out thousands of quick games from the current
  // position and follows the replies that win most often (Monte Carlo tree
  // search). Chains on this padded board keep a running count, sum and square
  // sum of their liberties, so one stone costs a few additions.
  function createReader() {
    const W=11, SIZE=W*W, WALL=3;
    const spots=points.map((p,i)=>(Math.floor(i/9)+1)*W+i%9+1);
    const names=[], line=new Int8Array(SIZE);
    spots.forEach((s,i)=>{names[s]=points[i];line[s]=grid[i].edge;});
    const near=[-W,-1,1,W], corners=[-W-1,-W+1,W-1,W+1], ring=[-W-1,-W,-W+1,-1,1,W-1,W,W+1];
    const layers=9, state=new Int32Array(layers*SIZE+4);
    const [color,head,next,size,libs,sum,square,empties,slot]=
      Array.from({length:layers},(_,i)=>state.subarray(i*SIZE,(i+1)*SIZE));
    const meta=state.subarray(layers*SIZE); // empty count, ko point, two halves of the position hash
    const pattern=localShapes(), played=new Int8Array(SIZE), distance=new Int8Array(SIZE);
    const list=new Int32Array(256);
    let seed=1;
    function random() {
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
      return seed>>>0;
    }
    const salt=new Int32Array(SIZE*6);
    seed=0x2f6b1d35;
    for (let i=0;i<salt.length;i++) salt[i]=random();

    // Common hane, cut, block and edge shapes around an empty point, for either
    // colour and all eight orientations. X and O are opponents, x means not X,
    // o means not O, ? means anything and - lies outside the board.
    function localShapes() {
      const shapes=["XOX...???","XO....?.?","XO?X..x.?",".O.X.....","XO?O.o?o?","XO?O.X???",
        "?X?O.Oooo","OX?o.O???","X.?O.?---","OX?X.O---","?X?x.O---","?XOx.x---","?OXX.O---"];
      const table=new Uint8Array(65536), kinds={".":[0],X:[1],O:[2],"-":[3],x:[0,2,3],o:[0,1,3],"?":[0,1,2,3]};
      const turnCell=i=>(i%3)*3+2-Math.floor(i/3), flipCell=i=>Math.floor(i/3)*3+2-i%3;
      for (const shape of shapes) for (let k=0;k<8;k++) for (let swap=0;swap<2;swap++) {
        const cells=[];
        for (let i=0;i<9;i++) {
          let from=k&4?flipCell(i):i;
          for (let r=0;r<(k&3);r++) from=turnCell(from);
          if (i!==4) cells.push(kinds[shape[from]].map(v=>swap&&(v===1||v===2)?3-v:v));
        }
        const fill=(i,code)=>{
          if (i===8) {table[code]=1;return;}
          for (const v of cells[i]) fill(i+1,code|v<<i*2);
        };
        fill(0,0);
      }
      return table;
    }
    const shaped=p=>pattern[color[p-W-1]|color[p-W]<<2|color[p-W+1]<<4|color[p-1]<<6|
      color[p+1]<<8|color[p+W-1]<<10|color[p+W]<<12|color[p+W+1]<<14]===1;

    function clear() {
      state.fill(0);color.fill(WALL);
      for (const s of spots) {color[s]=0;slot[s]=meta[0];empties[meta[0]++]=s;}
    }
    function toggle(p,c) {
      const k=p*2+(c-1)*SIZE*2;
      meta[2]^=salt[k];meta[3]^=salt[k+1];
    }
    const hash=()=>(meta[2]&0x1fffff)*4294967296+(meta[3]>>>0);
    // All liberties coincide exactly when count * squares equals sum * sum.
    const inAtari=h=>libs[h]*square[h]===sum[h]*sum[h];

    function lift(h) {
      let s=h;
      do {
        const after=next[s];
        toggle(s,color[s]);
        color[s]=0;slot[s]=meta[0];empties[meta[0]++]=s;
        for (const d of near) {
          const q=s+d;
          if (color[q]===1||color[q]===2) {const g=head[q];libs[g]++;sum[g]+=s;square[g]+=s*s;}
        }
        s=after;
      } while (s!==h);
    }
    // Place a legal stone. Returns the number of captured stones.
    function add(p,c) {
      const last=empties[--meta[0]], at=slot[p];
      empties[at]=last;slot[last]=at;
      color[p]=c;toggle(p,c);
      let count=0, total=0, squares=0;
      for (const d of near) {
        const q=p+d, k=color[q];
        if (k===0) {count++;total+=q;squares+=q*q;}
        else if (k!==WALL) {const g=head[q];libs[g]--;sum[g]-=p;square[g]-=p*p;}
      }
      head[p]=p;next[p]=p;size[p]=1;libs[p]=count;sum[p]=total;square[p]=squares;
      let h=p, taken=0, captured=0;
      for (const d of near) {
        const q=p+d;
        if (color[q]!==c||head[q]===h) continue;
        let a=h, b=head[q];
        if (size[a]<size[b]) {const t=a;a=b;b=t;}
        let s=b;
        do {head[s]=a;s=next[s];} while (s!==b);
        const t=next[a];next[a]=next[b];next[b]=t;
        size[a]+=size[b];libs[a]+=libs[b];sum[a]+=sum[b];square[a]+=square[b];
        h=a;
      }
      for (const d of near) {
        const q=p+d;
        if (color[q]===3-c&&libs[head[q]]===0) {taken+=size[head[q]];captured=q;lift(head[q]);}
      }
      meta[1]=taken===1&&size[h]===1&&libs[h]===1?captured:0;
      return taken;
    }
    function legal(p,c) {
      if (color[p]!==0||p===meta[1]) return false;
      for (const d of near) {
        const k=color[p+d];
        if (k===0) return true;
        if (k!==WALL&&(k===c)!==inAtari(head[p+d])) return true;
      }
      return false;
    }
    function secure(p,c) {
      for (const d of near) {const k=color[p+d];if (k!==c&&k!==WALL) return false;}
      let lost=0, edge=0;
      for (const d of corners) {
        const k=color[p+d];
        if (k===3-c) lost++;
        else if (k===WALL) edge=1;
      }
      return lost+edge<2;
    }
    // Stones that would be left with a single liberty by playing here, or 0.
    function exposed(p,c) {
      let only=0, stones=1, g1=0, g2=0, g3=0;
      for (const d of near) {
        const q=p+d, k=color[q];
        if (k===0) {
          if (only&&only!==q) return 0;
          only=q;
        } else if (k===c) {
          const g=head[q];
          if (g===g1||g===g2||g===g3) continue;
          g3=g2;g2=g1;g1=g;
          let count=libs[g], total=sum[g], squares=square[g];
          for (const e of near) if (color[p+e]===c&&head[p+e]===g) {count--;total-=p;squares-=p*p;}
          stones+=size[g];
          if (!count) continue;
          if (count*squares!==total*total) return 0;
          const left=total/count;
          if (only&&only!==left) return 0;
          only=left;
        } else if (k!==WALL&&inAtari(head[q])) return 0;
      }
      return stones;
    }

    // Answer the last stone first: capture it, rescue a neighbour, or play a
    // familiar local shape. Otherwise pick any point that keeps an eye intact.
    function reply(last,c) {
      let n=0;
      if (last) {
        if (color[last]===3-c&&inAtari(head[last])) {
          const p=sum[head[last]]/libs[head[last]];
          if (legal(p,c)) list[n++]=p;
        }
        let g1=0, g2=0;
        for (const d of near) {
          const q=last+d;
          if (color[q]!==c) continue;
          const g=head[q];
          if (g===g1||g===g2||!inAtari(g)) continue;
          g2=g1;g1=g;
          const exit=sum[g]/libs[g];
          if (legal(exit,c)&&!exposed(exit,c)) list[n++]=exit;
          let s=g;
          do {
            for (const e of near) if (color[s+e]===3-c&&n<60) {
              const t=head[s+e];
              if (inAtari(t)&&legal(sum[t]/libs[t],c)) list[n++]=sum[t]/libs[t];
            }
            s=next[s];
          } while (s!==g);
        }
        if (n&&random()%10) return list[random()%n];
        n=0;
        for (const d of ring) {
          const p=last+d;
          if (color[p]===0&&shaped(p)&&legal(p,c)&&!exposed(p,c)) list[n++]=p;
        }
        if (n&&random()%20) return list[random()%n];
      }
      const count=meta[0];
      for (let i=0,at=count?random()%count:0;i<count;i++) {
        const p=empties[at];
        if (++at===count) at=0;
        if (!legal(p,c)||secure(p,c)) continue;
        const stones=exposed(p,c);
        if (stones&&(stones>5||random()%4)) continue;
        return p;
      }
      return 0;
    }
    // Mostly the result, with a small share for the margin so that the computer
    // still protects its territory once the game is decided.
    const rewards=Float64Array.from({length:163},(_,n)=>
      .92*(n>=Go.blackTarget*2)+.08/(1+Math.exp((Go.blackTarget*2-.5-n)/12)));
    function blackReward() {
      let twice=0;
      for (const s of spots) {
        const k=color[s];
        if (k) {if (k===1) twice+=2;continue;}
        let seen=0;
        for (const d of near) seen|=color[s+d]===WALL?0:color[s+d];
        twice+=seen===1?2:seen===2?0:1;
      }
      return rewards[twice];
    }

    function measure(last) {
      distance.fill(9);
      if (!last||!color[last]) return;
      let from=0, to=0;
      const visit=(p,d)=>{
        if (distance[p]<=d||color[p]===WALL) return;
        if (!color[p]) {distance[p]=d;list[to++]=p;return;}
        let s=p;
        do {distance[s]=d;list[to++]=s;s=next[s];} while (s!==p);
      };
      visit(last,0);
      while (from<to) {
        const p=list[from++], d=distance[p]+1;
        if (d<4) for (const e of near) visit(p+e,d);
      }
    }
    function vacant(p) {
      const x=p%W, y=(p-x)/W;
      for (let b=-3;b<=3;b++) for (let a=Math.abs(b)-3;a<=3-Math.abs(b);a++)
        if (x+a>0&&x+a<10&&y+b>0&&y+b<10&&color[p+b*W+a]) return false;
      return true;
    }
    // Start each reply with a few imagined results based on simple Go sense.
    function grow(node,c,last) {
      const moves=[], tries=[], wins=[];
      measure(last);
      for (const p of spots) {
        if (!legal(p,c)||secure(p,c)) continue;
        let n=10, w=5, capture=0, save=0;
        for (const d of near) {
          const k=color[p+d];
          if (!k||k===WALL||!inAtari(head[p+d])) continue;
          if (k===c) save=Math.max(save,size[head[p+d]]);
          else capture=Math.max(capture,size[head[p+d]]);
        }
        const risk=exposed(p,c);
        if (risk) n+=10;
        else if (shaped(p)) {n+=10;w+=10;}
        const urgent=Math.max(capture,risk?0:save);
        if (urgent) {const k=urgent>1?30:15;n+=k;w+=k;}
        const k=[0,24,22,8][distance[p]]||0;
        n+=k;w+=k;
        if (vacant(p)) {
          if (line[p]<2) n+=30;
          else {n+=20;w+=20;}
        }
        moves.push(p);tries.push(n);wins.push(w);
      }
      moves.push(0);tries.push(10);wins.push(1);
      node.moves=Int16Array.from(moves);
      node.tries=Float32Array.from(tries);node.wins=Float32Array.from(wins);
      node.guess=[node.tries.slice(),node.wins.slice()];
      node.near=new Float32Array(moves.length);node.nearWins=new Float32Array(moves.length);
      node.next=new Array(moves.length).fill(null);
    }
    const leaf=()=>({visits:0,moves:null});
    // Results of the same point played later in a game guide replies that have
    // few games of their own, then fade as direct results arrive.
    function choose(node) {
      const {moves,tries,wins,near:shared,nearWins}=node;
      let best=-1, top=-Infinity;
      for (let i=0;i<moves.length;i++) {
        if (moves[i]<0) continue;
        const n=tries[i], a=shared[i];
        let value=wins[i]/n;
        if (a) {const share=a/(a+n+n*a/3500);value+=share*(nearWins[i]/a-value);}
        if (value>top) {top=value;best=i;}
      }
      return best;
    }

    function* read(history,source,options,budget) {
      const now=()=>typeof performance==="object"?performance.now():Date.now();
      const start=now(), end=start+(options.length?budget.time:Math.min(budget.time,200));
      const side=Go.turn(history)==="B"?1:2, board=Go.position(history), seen=new Set([0]);
      for (const m of history) {
        let a=0, b=0;
        for (const p in m.board) {
          const k=spots[points.indexOf(p)]*2+(m.board[p]==="W"?SIZE*2:0);
          a^=salt[k];b^=salt[k+1];
        }
        seen.add((a&0x1fffff)*4294967296+(b>>>0));
      }
      clear();
      for (const p in board) add(spots[points.indexOf(p)],board[p]==="B"?1:2);
      meta[1]=0;
      const begin=state.slice(), root=leaf(), latest=history.at(-1);
      const lastSpot=latest?.p?spots[points.indexOf(latest.p)]:0, passes=Go.isPass(latest)?1:0;
      seed=(Math.floor(source()*0x7fffffff)^meta[3])|1;
      grow(root,side,lastSpot);
      for (let i=0;i<root.moves.length;i++)
        if (root.moves[i]&&typeof Go.move(history,names[root.moves[i]])==="string") root.moves[i]=-1;

      const path=[], turns=[], trail=[];
      function playOne(first) {
        state.set(begin);played.fill(0);
        path.length=turns.length=trail.length=0;
        let node=root, c=side, last=lastSpot, idle=passes;
        while (idle<2) {
          if (!node.moves) {
            if (node.visits<budget.open) break;
            grow(node,c,last);
          }
          const i=path.length||first<0?choose(node):first, p=node.moves[i];
          path.push(node);turns.push(i);
          if (p) {
            if (add(p,c)) {
              // Superko: drop a reply that repeats any earlier whole-board position.
              const key=hash();
              if (seen.has(key)||trail.includes(key)) {node.moves[i]=-1;return;}
            }
            trail.push(hash());
            if (!played[p]) played[p]=c;
            idle=0;
          } else {meta[1]=0;idle++;}
          last=p;c=3-c;
          node=node.next[i]||(node.next[i]=leaf());
        }
        for (let n=0;idle<2&&n<240;n++) {
          const p=reply(last,c);
          if (p) {add(p,c);if (!played[p]) played[p]=c;idle=0;}
          else {meta[1]=0;idle++;}
          last=p;c=3-c;
        }
        node.visits++;
        const black=blackReward();
        c=side;
        for (let d=0;d<path.length;d++,c=3-c) {
          const at=path[d], i=turns[d], value=c===1?black:1-black, {moves,near:shared,nearWins}=at;
          at.visits++;at.tries[i]++;at.wins[i]+=value;
          for (let j=0;j<moves.length;j++) if (moves[j]>0&&played[moves[j]]===c) {shared[j]++;nearWins[j]+=value;}
        }
      }
      const visits=i=>root.moves[i]<0?-1:root.tries[i]-root.guess[0][i];
      const value=i=>(root.wins[i]-root.guess[1][i]+.5)/(visits(i)+1);
      const pick=test=>{
        let best=-1;
        for (let i=0;i<root.moves.length;i++)
          if (root.moves[i]>=0&&test(root.moves[i])&&(best<0||visits(i)>visits(best))) best=i;
        return best;
      };
      // Filling settled territory or passing needs a real gain over the best
      // active move, or over a pass once no active move is left. Give that quiet
      // choice a fair share of the games before comparing the two.
      const active=new Set(options.map(o=>spots[points.indexOf(o.move.p)]));
      const quiet=active.size?p=>active.has(p):p=>p===0;
      let games=0, calm=-1;
      while (games<budget.games) {
        playOne(games%4===3?calm:-1);games++;
        yield;
        const time=now();
        if (games>=budget.least&&time>=end) break;
        if (games%32) continue;
        const best=pick(()=>true);
        calm=quiet(root.moves[best])?-1:pick(quiet);
        // Stop early once no other point can catch up in the time left.
        if (games<512) continue;
        const second=pick(p=>p!==root.moves[best]);
        if (second<0||visits(best)-visits(second)>games*(end-time)/(time-start+1)) break;
      }
      const best=pick(()=>true), plain=pick(quiet);
      // The other side has stopped. Agree once this board already counts as a
      // win and nearly every game played on from here is won as well.
      if (passes&&value(best)>.9&&Go.score(board).winner===Go.turn(history)) return null;
      const choice=plain<0||quiet(root.moves[best])||value(best)-value(plain)>.03?best:plain;
      return root.moves[choice]?names[root.moves[choice]]:null;
    }
    return read;
  }
  let reader=null;

  function* think(moves,level=defaultLevel,random=Math.random,budget={}) {
    const history=moves.slice(), side=Go.turn(history);
    if (Go.passed(history)) return null;
    const options=candidates(history);
    const area=Go.score(Go.position(history)), previousPass=Go.isPass(history.at(-1));
    // Answer a pass on a settled board. Do not abandon a live fight just
    // because the opponent passed while there are still open intersections.
    const contested=options.some(c=>c.saved || c.capture || c.pressure);
    if (previousPass && !contested && area.neutral<=2 && area.winner===side) return null;
    if (level==="hard") {
      reader=reader||createReader();
      return yield* reader(history,random,options,{...effort,...budget});
    }
    if (!options.length) return null;
    if (level==="easy") {
      const margin=options[0].priority-2.4;
      const choices=options.slice(0,6).filter(c=>c.priority>=margin);
      return choices[Math.min(choices.length-1,Math.floor(random()*choices.length))].move.p;
    }
    let best=-Infinity, chosen=null;
    for (const c of options.slice(0,widths[0])) {
      const bonus=.23*c.shape + .13*c.priority + random()*.28;
      const reply=yield* search(history.concat(c.move),widths,1,-Infinity,bonus-best);
      const value=bonus-reply;
      if (value>best) {best=value;chosen=c.move.p;}
    }
    return chosen;
  }
  return { think, defaultLevel, limit:effort.time };
});
