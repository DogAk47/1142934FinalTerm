/* Shared board analysis for warnings, living eyes, and hand-correctable endgame proposals. */
(function (root, create) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = create(require("./go.js"));
  else root.GoLife = create(root.GoBoard);
})(globalThis, function (Go) {
  "use strict";
  const { points, adjacent, connected, simulate } = Go;
  const opposite = side => side === "B" ? "W" : "B";
  const memo = new WeakMap();

  // Snapshots are immutable during play. Group stones and empty regions separately:
  // two adjacent empty points cannot be counted as two different eyes.
  function inspect(board) {
    if (memo.has(board)) return memo.get(board);
    const at = Object.create(null), groups = [], seen = new Set(), regions = [];
    for (const p of points) {
      if (!board[p] || at[p]) continue;
      const g = { ...connected(board,p), side:board[p], eyes:[], alive:false };
      groups.push(g);
      for (const s of g.stones) at[s] = g;
    }
    for (const p of points) {
      if (board[p] || seen.has(p)) continue;
      const space = new Set([p]), walls = new Set();
      for (const q of space) {
        seen.add(q);
        for (const s of adjacent(q)) {
          if (board[s]) walls.add(at[s]);
          else space.add(s);
        }
      }
      if (!walls.size || new Set([...walls].map(g=>g.side)).size !== 1) continue;
      const cells = [...space];
      // A vital region touches the chain at every empty point. A small eye
      // wholly bounded by the same connected string is also secure in a pair.
      const vital = [...walls].filter(g => (walls.size===1 && cells.length<=9) ||
        cells.every(q=>g.air.includes(q)));
      if (vital.length) regions.push({ cells, walls, vital });
    }

    // Remove weak supporting chains, then any eyes that depended on them.
    // A false eye shared with a removable string cannot certify life.
    const safe = new Set(groups);
    let changed;
    do {
      changed = false;
      for (const g of safe) {
        const eyes = regions.filter(r => r.vital.includes(g) && [...r.walls].every(w=>safe.has(w)));
        if (eyes.length < 2) { safe.delete(g); changed=true; }
      }
    } while (changed);
    for (const region of regions) {
      const {cells, walls, vital} = region;
      const intact = [...walls].every(w=>safe.has(w));
      // Pick a central, empty intersection for the tree or flower.
      const degree = p => adjacent(p).filter(q=>cells.includes(q)).length;
      const center = cells.slice().sort((a,b)=>degree(b)-degree(a))[0];
      for (const g of vital) {
        if (intact || walls.size===1) g.eyes.push(center);
      }
    }
    for (const g of safe) g.alive = true;
    const result = { groups, at, atari:groups.filter(g=>g.air.length===1),
      living:groups.filter(g=>g.alive) };
    memo.set(board,result);
    return result;
  }

  // Compare actual strings, not just the number of liberties on the last move.
  // Growing an already living string or selecting it again is not a new event.
  function changes(before, after) {
    const old = inspect(before), next = inspect(after);
    const born = next.living.filter(g=>!g.stones.some(p=>old.at[p]?.alive));
    const threatened = next.atari.filter(g=>!g.stones.some(p=>{
      const prior=old.at[p];
      return prior?.air.length===1 && prior.air[0]===g.air[0];
    }));
    // An existing string survives atari. A captured group cannot count as a rescue.
    const rescued = next.groups.filter(g=>g.air.length>1 && g.stones.some(p=>
      old.at[p]?.side===g.side && old.at[p].air.length===1));
    return { born, threatened, rescued };
  }

  // The defending side can try any move inside this pocket, including joining
  // another friendly chain. Open positions and unstable boundaries need review.
  function pocket(board, info, target) {
    const inside = new Set(target.stones), walls = new Set(), empty = [];
    for (const p of inside) {
      if (!board[p]) {
        empty.push(p);
        if (empty.length>8) return null;
      } else if (info.at[p].alive) return null;
      for (const q of adjacent(p)) {
        if (!board[q] || board[q]===target.side) inside.add(q);
        else walls.add(info.at[q]);
      }
    }
    if (!walls.size) return null;
    for (const wall of walls) {
      // A wall dependent on shared liberties can be in a capturing race or seki.
      if (!wall.alive && wall.air.filter(p=>!inside.has(p)).length<2) return null;
    }
    return empty;
  }

  // A bounded local proof: even if the surrounded player moves first or passes,
  // can the attacker force capture? Give up on ko, exchanges and exhausted budgets.
  function canKill(board, target, cells, budget) {
    const defender=target.side, attacker=opposite(defender), stone=target.stones[0];
    const cache = new Map();
    function read(position, defending) {
      const key = (defending?"d":"a")+cells.map(p=>position[p]||".").join("");
      if (cache.has(key)) return cache.get(key);
      if (--budget.left < 0) return false;
      const chain = connected(position,stone);
      // Defend every empty point, but only try direct reductions or captures
      // on attack. A missed killing move leaves the stones for human review.
      const options = defending ? cells : chain.air;
      let forced = defending;
      for (const p of options) {
        if (position[p]) continue;
        const play = simulate(position,p,defending?defender:attacker);
        if (!play) continue;
        if (defending) {
          if (play.removed.length || !read(play.board,false)) { forced=false; break; }
        } else if (play.removed.includes(stone)) {
          // Refuse a possible snapback or ko recapture as an automatic decision.
          if (connected(play.board,p).air.length>1) { forced=true; break; }
        } else if (!play.removed.length && read(play.board,true)) {
          forced=true; break;
        }
      }
      if (defending && forced) forced=read(position,false);
      cache.set(key,forced);
      return forced;
    }
    return read(board,true);
  }

  function suggest(board) {
    const info=inspect(board), dead=new Set(), alive=new Set(), uncertain=new Set();
    const budget={left:3500};
    for (const g of info.groups) {
      let bucket=uncertain;
      if (g.alive) bucket=alive;
      else if (budget.left>0) {
        const empty=pocket(board,info,g);
        if (empty && canKill(board,g,empty,budget)) bucket=dead;
      }
      for (const p of g.stones) bucket.add(p);
    }
    return {dead,alive,uncertain};
  }
  // Every demonstration is replayed through the same rules as a real game.
  const pair = (black,white) => {
    const light=white.split(" ");
    return black.split(" ").flatMap((p,i)=>[p,light[i]]).filter(Boolean);
  };
  const ring="B4 C4 D4 D5 D6 C6 B6 B5 E6 F6 G6 H6 H5 H4 G4 F4 F5";
  const outside="C8 D8 E8 F8 G8 H8 H7 C7 C2 D2 E2 F2 G2 H2 B3 H3";
  const examples={
    danger:"D6 D5 F6 E5 D4 F5 F4 C7 E6 G7 E4 C3 G5".split(" "),
    pine:pair(ring,outside),
    lotus:pair(outside+" B8",ring),
    count:pair("D3 E3 F3 G3 G4 G5 G6 F6 E6 D6 D5 D4","E5 F5 F8 C8 D8 E8 G8 C7 B7 B6 B5 B4").concat([null,null])
  };
  return {inspect,changes,suggest,examples};
});
