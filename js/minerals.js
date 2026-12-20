/* Optical details shared by the live stones, title shot and equipment icons. */
window.QiMinerals=(function(){
  "use strict";
  function patterns(bitmap,random){
    const image=bitmap(1024,512),c=image.getContext("2d");
    c.translate(256,256);c.scale(2,2);
    c.lineJoin=c.lineCap="round";
    // Branching gold seams stop short of the central inlay.
    for(const [angle,height] of [[.63,80],[3.52,92],[2.04,104]]){
      c.save();c.rotate(angle);
      let y=height;
      for(let x=-101;x<100;x+=2){
        const target=height+6*Math.cos(x*.061)+12*Math.sin(x*.018);
        const next=y+(random()-.5)*5+(target-y)*.14;
        if(Math.hypot(x,y)<125){
          c.strokeStyle="#df9a50";c.lineWidth=.54+random()*.79;
          c.beginPath();c.moveTo(x,y);c.lineTo(x+2,next);c.stroke();
          if(random()<.14){
            c.strokeStyle="#fed88c";c.lineWidth=.42;
            c.beginPath();c.moveTo(x,y);
            for(let j=1;j<=5;j++)c.lineTo(x+j*(1.8+random()),y-j*(1.2+random()*1.3));
            c.stroke();
          }
          for(let i=0;i<3;i++){
            const size=.24+random()**4*1.74;
            c.fillStyle=i?"#ffdc85":"#fff9e0";c.fillRect(x+random()*2,y+random()*16-8,size,size*.87);
          }
        }
        y=next;
      }
      c.restore();
    }
    // Two rows of engraved petals. The view vector lights individual facets.
    c.translate(256,0);
    for(let i=0;i<16;i++){
      c.rotate(Math.PI/8);
      const r=i%2?96:113;
      const petal=new Path2D();
      petal.moveTo(0,-r);petal.bezierCurveTo(-8,-r+13,-36,-75,0,-45);
      petal.bezierCurveTo(36,-75,8,-r+13,0,-r);
      const tint=c.createLinearGradient(-18,-80,20,-80);
      tint.addColorStop(0,"#b06a4540");tint.addColorStop(.45,"#ffc98807");tint.addColorStop(1,"#f0a55879");
      c.fillStyle=tint;c.fill(petal);c.lineWidth=1.14;c.strokeStyle="#c68751d7";c.stroke(petal);
      c.strokeStyle="#fffdf4";c.lineWidth=.84;c.beginPath();
      c.moveTo(2,-r+5);c.quadraticCurveTo(20,-78,3,-55);c.stroke();
    }
    return image;
  }
  function icon(c,atlas,white){
    c.save();
    c.globalAlpha=white?.28:.48;
    c.drawImage(atlas,white?512:0,0,512,512,-128,-128,256,256);
    c.globalAlpha=1;
    const rim=c.createRadialGradient(0,0,64,0,0,127);
    rim.addColorStop(0,"#00000000");rim.addColorStop(.69,white?"#59daca0a":"#269b9412");
    rim.addColorStop(.92,white?"#74b4ac4c":"#43bcb54d");rim.addColorStop(1,"#eafdf8a6");
    c.fillStyle=rim;c.fillRect(-128,-128,256,256);
    c.restore();
  }
  // Shade the grain in local space, but sample the sky and mountain line
  // with a world-space reflection. Turning the board moves just the light.
  const finish=`
    uniform sampler2D mineralAtlas;
    uniform vec4 daylight;
    void polish(inout vec3 paint,vec2 p,vec3 n,vec3 e,vec3 R,float roll,
                float radius,float top,float fres,float detail,float ink,float threat){
      vec3 reflected=normalize(R*mat3(viewMatrix));
      vec3 normalWorld=normalize(n*mat3(viewMatrix));
      float facing=clamp(dot(n,e),0.,1.);
      float thickness=sqrt(max(.0,1.-radius*radius));
      vec2 crystalUV=.5+.48*p;
      float a=roll*6.2831853*(1.-white);
      vec2 uv=.5+mat2(cos(a),sin(a),-sin(a),cos(a))*(crystalUV-.5);
      vec4 engraving=texture2D(mineralAtlas,vec2(.5*(clamp(uv.x,.002,.998)+white),uv.y));
      vec3 grain=texture2D(marble,crystalUV*.62+vec2(roll,.73*roll)).rgb;
      float wisp=texture2D(marble,crystalUV*.34+.16*grain.gb+roll+.027*reflected.xz).r;
      float rim=smoothstep(.68,1.,radius);
      float lip=sin(3.14159*clamp((radius-.71)/.3,0.,1.));
      vec3 ice=mix(vec3(.17,.61,.64),vec3(.7,.94,.94),white);
      vec3 warm=vec3(1.,.64,.24);
      vec3 daylightColor=mix(vec3(.97,1.,1.),vec3(1.,.736,.42),daylight.w);
      float face=.5+.5*dot(normalize(p+vec2(.001)),normalize(R.xy+vec2(.0001)));
      float windowLight=smoothstep(.11,.83,1.-face);
      float sky=tanh(2.1*reflected.y);
      float skyline=.09+.107*sin(7.*reflected.x+1.5*reflected.z)
        +.058*sin(17.*reflected.z+3.*reflected.x)+.026*cos(43.*reflected.x);
      float ridge=1.-smoothstep(.015,.071,abs(reflected.y-skyline));
      float haze=smoothstep(skyline-.01,skyline+.29,reflected.y);
      vec3 horizon=mix(vec3(.011,.062,.085),vec3(.24,.51,.59),haze);
      horizon+=ridge*daylightColor*.25;
      horizon+=vec3(.1,.19,.24)*max(0.,sky)*(.52+.38*daylight.x);
      float sun=pow(max(dot(reflected,normalize(vec3(.72,.85-.53*daylight.w,-.35))),0.),43.);
      float light=clamp(dot(normalWorld,normalize(vec3(.68,.74-.51*daylight.w,-.35))),0.,1.);
      float facet=pow(.5+.5*sin(7.1*reflected.x+6.3*normalWorld.z+6.4*grain.g),3.);
      float visible=top*(1.-.77*threat);
      float etched=engraving.a*visible*(.64+.36*detail)*(.77+.23*metal);
      if(white<.5){
        // Dark glass with a cool transmitted edge and sparse buried gold.
        paint*=vec3(.95,.86,.85);
        paint+=vec3(.014,.035,.04)*(wisp-.42)*(.52+.48*thickness);
        paint=mix(paint,paint*.54+ice*(.073+.18*light+.13*grain.r),rim*.61);
        paint+=ice*lip*(.016+.057*face);
        vec3 foil=mix(engraving.rgb*.69,vec3(1.,.86,.49),facet);
        paint=mix(paint,foil,etched*(.48+.38*facet));
        paint+=horizon*gloss*(.035+.14*rim+.15*fres);
      }else{
        // Approximate light scattered through thin white jade. The inlay
        // remains crisp above the translucent cloud layer.
        vec3 shell=mix(vec3(.6,.86,.83),vec3(1.,.858,.797),wisp);
        paint=mix(paint,shell*(.83+.18*wisp),(.21+.35*rim)*(1.-.52*ink));
        paint+=vec3(.02,.049,.053)*(grain.r-.4)*top;
        float backlit=(.11+.25*windowLight)*(.37+.63*light);
        paint+=lip*backlit*mix(ice,daylightColor,.42);
        paint+=horizon*gloss*(.031+.104*fres);
        float tilt=pow(.5+.5*cos(5.*R.x+2.4*R.z+4.*normalWorld.z),2.);
        paint=mix(paint,engraving.rgb,etched*(.16+.57*tilt)*(1.-.33*ink));
      }
      paint=mix(paint,paint*vec3(1.02,.947,.88)+warm*(.017+light*.076),daylight.w);
      paint+=daylight.x*ice*(.007+.025*lip);
      paint*=1.-vec3(.076,.048,.015)*daylight.z;
      paint+=gloss*daylightColor*(.26*sun+.17*ridge*fres)*(1.-.55*white);
    }`;
  return {patterns,icon,finish};
})();
