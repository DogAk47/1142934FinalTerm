/* Nine intersections per side. Moves, passes, counting and replay use the same immutable snapshots. */
(function installRules(root) {
  "use strict";
  const columns = "ABCDEFGHJ";
  // 中華民國圍棋協會 §§2–9,20–21 + 臺南市長盃九路組「黑棋43子以上勝」.
  // The published threshold already includes the first-player adjustment.
  const blackTarget = 43;
  const points = Array.from({ length: 81 }, (_, i) => columns[i % 9] + (9 - Math.floor(i / 9)));
  const neighbors = Object.create(null);
  points.forEach((p, i) => {
    const near = [];
    if (i >= 9) near.push(points[i - 9]);
    if (i < 72) near.push(points[i + 9]);
    if (i % 9) near.push(points[i - 1]);
    if (i % 9 < 8) near.push(points[i + 1]);
    neighbors[p] = near;
  });

  const adjacent = p => neighbors[p] || [];
  const keyOf = board => points.map(p => board[p] || ".").join("");
  const emptyKey = keyOf({});
  const position = moves => moves.at(-1)?.board || {};
  const turn = moves => moves.at(-1)?.resume || (moves.at(-1)?.side === "B" ? "W" : "B");
  const isPass = m => !!m?.pass && !m.resume;
  const passed = moves => isPass(moves.at(-1)) && isPass(moves.at(-2));
  // A disputed group is played out, with the claimant moving first. Retain
  // both passes for review, including all positions relevant to superko.
  function resume(moves, claimant) {
    if (!passed(moves) || !["B","W"].includes(claimant)) throw new Error("請在數子時指定主張死棋的一方");
    moves[moves.length-1] = { ...moves.at(-1), resume:claimant };
  }
  function resumptions(moves) {
    const result={};
    moves.forEach((m,i)=>{ if(m.resume)result[i+1]=m.resume; });
    return result;
  }
  function connected(board, start) {
    if (!board[start]) return { stones: [], air: [] };
    const stones = new Set([start]), air = new Set();
    for (const p of stones) {
      for (const q of adjacent(p)) {
        if (!board[q]) air.add(q);
        else if (board[q] === board[start]) stones.add(q);
      }
    }
    return { stones: [...stones], air: [...air] };
  }
  function placed(before, p, side) {
    const board = { ...before, [p]: side };
    const removed = [];
    for (const q of adjacent(p)) {
      if (!board[q] || board[q] === side) continue;
      const chain = connected(board, q);
      if (chain.air.length) continue;
      for (const s of chain.stones) {
        delete board[s];
        removed.push(s);
      }
    }
    return { board, removed };
  }
  // Local life analysis uses only capture and suicide. Actual play also checks history below.
  function simulate(before, p, side) {
    if (!Object.hasOwn(neighbors,p) || before[p]) return null;
    const result = placed(before,p,side);
    return connected(result.board,p).air.length ? result : null;
  }
  const suicide = "此處無氣，請換個交叉點";
  const repetition = "此手會重現先前的盤面，請改下別處";
  // A pass is exempt from superko. Counting must be settled or disputed before further play.
  function move(moves, p) {
    if (passed(moves)) return "雙方已虛手，請先確認死活";
    const before = position(moves), side = turn(moves);
    if (p === null) return { p: null, side, pass: true, board: before, key: keyOf(before), removed: [] };
    if (!Object.hasOwn(neighbors, p)) return "請落在棋盤交叉點";
    if (before[p]) return "這裡已有棋子";
    const result = simulate(before, p, side);
    if (!result) return suicide;
    const key = keyOf(result.board);
    if (key === emptyKey || moves.some(m => m.key === key)) return repetition;
    return { ...result, key, p, side, pass: false };
  }
  // Use the exact same capture order and full history as a real move.
  function forbiddenPoints(moves) {
    const board = position(moves), blocked = new Map();
    if (passed(moves)) return blocked;
    for (const p of points) {
      if (board[p]) continue;
      const result = move(moves, p);
      if (typeof result !== "string") continue;
      blocked.set(p, result === suicide ? "這手會自殺" : result === repetition ? "會重現先前盤面" : result);
    }
    return blocked;
  }
  function replay(list, restarts = {}) {
    if (!Array.isArray(list) || !restarts || typeof restarts!=="object" || Array.isArray(restarts))
      throw new Error("棋譜格式錯誤");
    const moves = [];
    let applied=0;
    for (const p of list) {
      const next = move(moves, p);
      if (typeof next === "string") throw new Error(next + " (" + p + ")");
      moves.push(next);
      if(Object.hasOwn(restarts,moves.length)){
        resume(moves,restarts[moves.length]);
        applied++;
      }
    }
    if(applied!==Object.keys(restarts).length)throw new Error("續弈手數錯誤");
    return moves;
  }
  function toggleGroup(board, dead, p) {
    if (!board[p]) return;
    const remove = dead.has(p);
    for (const s of connected(board, p).stones) {
      if (remove) dead.delete(s);
      else dead.add(s);
    }
  }
  function score(source, dead = new Set()) {
    const board = { ...source };
    for (const p of dead) {
      if (board[p]) for (const stone of connected(source,p).stones) delete board[stone];
    }
    const stones = { B: 0, W: 0 }, space = { B: 0, W: 0 };
    const owner = { ...board }, seen = new Set();
    const shared = [];
    for (const p of points) {
      if (board[p]) {
        stones[board[p]]++;
        continue;
      }
      if (seen.has(p)) continue;
      const region = new Set([p]), border = new Set();
      for (const q of region) {
        seen.add(q);
        for (const s of adjacent(q)) {
          if (board[s]) border.add(board[s]);
          else region.add(s);
        }
      }
      if (border.size === 1) {
        const [color] = border;
        for (const s of region) owner[s] = color;
        space[color] += region.size;
      } else shared.push(...region);
    }
    const neutral = shared.length, half = neutral / 2;
    const totals = { B: stones.B + space.B + half, W: stones.W + space.W + half };
    const winner = totals.B >= blackTarget ? "B" : "W";
    const wave = points.filter(p => owner[p]).map(p => ({ p, side: owner[p], stone: !!board[p] }));
    return { board, space, owner, stones, totals, neutral, shared, half, wave, winner, blackTarget };
  }
  function resignation(board, resigned) {
    if (!["B","W"].includes(resigned)) throw new Error("認輸方錯誤");
    const wave = Object.keys(board).map(p => ({p,side:board[p],stone:true}));
    return {board,owner:{...board},wave,resigned,winner:resigned==="B"?"W":"B"};
  }
  // A complete legal demonstration. D4 captures D5 and the game finishes with two passes.
  const demo = "C7 G3 C3 G7 E5 D5 C5 F5 D6 F4 D4 F6 E6 F7 E7 F8 D8 H6 E8 F9 E9 G5 E4 F3 E3 F2 D2 H3 E2 F1 E1 H2".split(" ").concat([null, null]);
  const api = { points, columns, blackTarget, connected, adjacent, keyOf, simulate, move, forbiddenPoints,
    replay, score, turn, toggleGroup, passed, isPass, resume, resumptions, resignation, position, demo };
  // An offline Blob worker cannot reliably import scripts from file://.
  // Supply this exact rules engine only when a computer match starts.
  Object.defineProperty(api,"workerSource",{value:()=>"("+installRules+")(self);"});
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GoBoard = api;
})(globalThis);
