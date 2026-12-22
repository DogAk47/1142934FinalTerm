/* Light is a function of the same 0..64 progression used by the score.
   The clock only animates clouds, water and foliage. */
(function(root){
  "use strict";
  function smooth(a,b,x){
    const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function light(step,meeting=0){
    const p=Math.min(64,Math.max(0,step))/64;
    const day=smooth(.04,.32,p),cloud=smooth(.36,.62,p),late=smooth(.64,.94,p);
    const dawn=1-day,beams=day*(1-cloud),storm=cloud*(1-late);
    const dusk=late*(1-meeting);
    return {p,dawn,beams,storm,dusk,meeting,wind:.64+.33*day+1.28*storm-.19*late,
      name:meeting>.1?"合璧":step<16?"晨霧":step<32?"穿雲":step<48?"風起":"暮金"};
  }
  function sky(root){
    const get=s=>root.querySelector(s);
    const tone=get(".climate"),stars=get(".nightair"),sun=get(".sun"),moon=get(".moon");
    const air=get(".mountain-mist"),ctx=globalThis.QiRuntime.pen(air);
    const bank=document.createElement("canvas");bank.width=520;bank.height=142;
    const ink=bank.getContext("2d");
    let state=971;
    const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<110;i++){
      ink.save();
      const x=70+380*rnd();
      ink.translate(x,70+13*Math.sin(x*.037)+(rnd()-.5)*32);
      ink.scale(26+62*rnd(),7+31*rnd());
      const fog=ink.createRadialGradient(0,0,0,0,0,1);
      fog.addColorStop(0,"#fffae64a");fog.addColorStop(1,"#c3e5e500");
      ink.fillStyle=fog;ink.fillRect(-1,-1,2,2);ink.restore();
    }
    let former="",frame=-1;
    return function update(v,clock,narrow){
      const {p,dawn,beams,storm,dusk,meeting}=v;
      const key=[v.name,Math.round(p*180),Math.round(meeting*80),narrow].join();
      if(former!==key){
        former=key;frame=-1;root.dataset.light=v.name;
        const az=narrow?64+10*dusk:70+13*dusk-2*beams;
        const elevation=narrow?12-3*beams+2*storm+3*dusk:20-9*beams-6*storm+11*dusk;
        const x=az+(50-az)*meeting;
        const y=elevation+(9-elevation)*meeting;
        const mx=(narrow?26:20)+p*9;
        const my=(narrow?14:12)+storm*9;
        const cold=.63-.17*beams+.13*storm;
        tone.style.background=[
          "radial-gradient(ellipse at "+x+"% "+y+"%,rgba(255,236,166,"+(.46+.3*dusk-.3*storm)+"),transparent 32%)",
          "linear-gradient(113deg,rgba(9,34,61,"+(.88+.08*dusk)+") 2%,rgba(10,48,64,"+cold+") 24%,transparent 61%)",
          "linear-gradient(175deg,rgba(25,53,81,"+(.53*storm+.24*dusk)+"),transparent 65%)",
          "linear-gradient(rgba(224,73,29,"+(.65*dusk)+"),rgba(252,171,64,"+(.4*dusk)+") 55%,rgba(90,48,67,"+(.36*dusk)+"))",
          "linear-gradient(160deg,rgba(127,201,207,"+(.42*dawn+.22*beams)+"),rgba(252,235,181,"+(.15+.28*beams)+"))"
        ].join(",");
        stars.style.opacity=String(.24+.48*dawn+.67*dusk+.49*meeting);
        moon.style.left=mx+(48-mx)*meeting+"%";moon.style.top=my+(9-my)*meeting+"%";
        sun.style.left=x+"%";sun.style.top=y+"%";
        sun.style.opacity=String(.96-.69*storm);moon.style.opacity=String(.88-.6*beams-.42*storm);
        sun.style.background="linear-gradient(180deg,#fff7bb,#ffb353 40%,#d35d30)";
        sun.style.boxShadow="0 0 "+(27+48*dusk)+"px #ffaf54";
      }
      const tick=Math.floor(clock*24);
      if(frame===tick)return;
      frame=tick;
      const w=air.width,h=air.height;
      ctx.clearRect(0,0,w,h);
      if(beams>.01){
        ctx.save();ctx.scale(w,h);ctx.transform(1,0,-.42,1,0,0);
        for(let i=0;i<7;i++){
          const x=.54+i*.09+.034*Math.sin(clock*.28+i);
          const beam=ctx.createLinearGradient(x,0,x+.09,0);
          beam.addColorStop(0,"transparent");beam.addColorStop(.45,"#fff3af");beam.addColorStop(1,"transparent");
          ctx.globalAlpha=beams*(.14+.12*Math.cos(i*3.1));ctx.fillStyle=beam;ctx.fillRect(x,0,.09,1);
        }
        ctx.restore();
      }
      ctx.globalAlpha=.15+.32*dawn+.15*storm;
      for(let i=0;i<9;i++){
        const drift=(clock*(.009+.003*(i%3))+i*.372)%1;
        const size=w*(.39+.08*(i%4));
        const x=drift*(w+size)-size+storm*.03*w*Math.sin(.65*clock+i);
        ctx.drawImage(bank,x,h*(.05+.115*(i%7)),size,h*(.24+.13*storm));
      }
      ctx.globalAlpha=1;
    };
  }
  const api={light,sky};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.QiWeather=api;
})(globalThis);
