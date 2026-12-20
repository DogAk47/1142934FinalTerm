/* Times in seconds from the first board frame, following the five-second opening. */
(function(root){
  "use strict";
  const moves=[
    .32,1.38,2.43,3.47,4.48, 7.05,8.46,9.52,10.59,12.39,13.77,
    16.72,17.33,17.91,18.46,18.97,19.45,19.9,20.32,20.72,21.09,21.44,
    21.77,22.08,22.38,22.67,22.96,23.24,23.52,23.8,24.08,24.36,24.77,25.37
  ];
  const sight=5.2, end=27.95;
  const shots=[
    {number:"壹",title:"落子",line:"黑先白後，輪流落在交叉點"},
    {number:"貳",title:"觀氣",line:"黑松與白蓮，標出棋串的氣"},
    {number:"參",title:"叫吃",line:"白 D5 只剩最後一氣 D4"},
    {number:"肆",title:"提子",line:"黑 D4 提走白 D5，碎片化成金鱗"},
    {number:"伍",title:"交鋒",line:"同色棋子相連，共用周圍的氣"},
    {number:"陸",title:"數子",line:"雙方虛手，公氣平分，黑滿 43 子勝"}
  ];
  function chapter(t,n) {
    if(n>=34)return 5;
    if(n>=12)return 4;
    if(n===11)return 3;
    if(n>=9)return 2;
    return t>=sight?1:0;
  }
  // Use a single reference stone for several replies, not a new string every 280 ms.
  function subject(n) {
    if(n>=7&&n<=10)return "D5";
    if(n>=12&&n<=15)return "F5";
    if(n>=16&&n<=21)return "E5";
    if(n>=22&&n<=26)return "F5";
    if(n>=27&&n<=32)return "E5";
    return null;
  }
  function camera(t) {
    function blend(a,b){
      const f=Math.max(0,Math.min(1,(t-a)/(b-a)));
      return f*f*(3-2*f);
    }
    return {
      // The existing koi capture shot takes over at move 11.
      focus:blend(4.75,7.4)*(1-blend(13.35,14.12)),
      sweep:blend(16.45,20.55)*(1-blend(20.55,24.7)),
      overhead:blend(23.87,25.65)
    };
  }
  function clock() {
    let elapsed=0,previous=null;
    return {
      get seconds(){return elapsed;},
      hold(){previous=null;},
      advance(now){
        if(previous!==null)elapsed+=Math.max(0,Math.min(500,now-previous))*.001;
        previous=now;
        return elapsed;
      }
    };
  }
  const api={moves,shots,sight,end,chapter,subject,camera,clock};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.QiShowcase=api;
})(globalThis);
