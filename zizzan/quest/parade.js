(() => {
  const wide = new Image();
  wide.src="../quest/panorama.png";
  const atlas = new Image();
  atlas.src = "../quest/wonder.png";
  const api = window.ZParade = {};
const scenes=new Image(),pups=new Image();
  scenes.src="../quest/islands.png";pups.src="../quest/race.png";
  const other=[];
  pups.decode().then(()=>{
    for(let index=0;index<3;index++){
      const [left,width]=[[72,420],[540,402],[996,464]][index];
      other[index]=[0,1].map(i=>{
        const frame=document.createElement("canvas");
        frame.width=188;frame.height=214;
        const g=frame.getContext("2d");g.imageSmoothingQuality="high";
        g.drawImage(pups,left,i?495:0,width,i?513:490,0,0,188,214);
        return frame;
      });
    }
  }).catch(()=>{});
  const still=matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("DOMContentLoaded",()=>{
    const menu=document.getElementById("menu");
    const hero=document.createElement("img");
    hero.id="rally";hero.alt="";hero.draggable=false;
    hero.src="../quest/rally.png";
    menu.querySelector(".bottom").before(hero);
  });
  const props=[[36,12,352,398],[426,1,400,417],[865,0,384,408],[4,425,412,384],[432,428,402,400],[873,416,366,408]];
  api.route=(c,proj,w,h,id,d,t,steer)=>{
    if(!scenes.naturalWidth || still.matches)return;
    const n=ids.indexOf(id);
    if(n<0)return;
    c.save();
    const travel=still.matches?0:d;
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const z=55+((i*497+(side===1?198:0)-travel*.69)%1491+1491)%1491;
      const pos=proj(side*1.57,z),size=173*pos.s;
      const x=pos.x-(still.matches?0:steer*pos.s*16);
      if(x< -size||x>w+size)continue;
      c.globalAlpha=Math.min(.96,pos.s*2);
      c.fillStyle="#14164855";c.beginPath();c.ellipse(x,pos.y,size*.45,size*.111,0,0,7);c.fill();
      c.save();c.translate(x,pos.y);c.scale(-side,1);
      c.drawImage(scenes,...props[n],-size*.5,-size,size,size);c.restore();
    }
    c.restore();
  };
  // Bevelled star: lit and shaded facets per point plus a soft glint.
  function gem(c,x,y,r,spin){
    c.save();c.translate(x,y);c.rotate(spin);
    const tip=i=>{const a=-Math.PI/2+i*Math.PI/5,k=i%2?.47:1;return [Math.cos(a)*r*k,Math.sin(a)*r*k];};
    c.beginPath();for(let i=0;i<10;i++)c.lineTo(...tip(i));c.closePath();
    c.lineWidth=Math.max(1.5,r*.16);c.strokeStyle="#7a3e12";c.stroke();
    for(let i=0;i<10;i++){
      const [ax,ay]=tip(i),[bx,by]=tip((i+1)%10);
      c.fillStyle=Math.cos(Math.atan2((ay+by)/2,(ax+bx)/2)+2.36)>0?"#ffc83d":"#c9781a";
      c.beginPath();c.moveTo(0,-r*.05);c.lineTo(ax,ay);c.lineTo(bx,by);c.closePath();c.fill();
    }
    const glint=c.createRadialGradient(-r*.22,-r*.3,0,-r*.22,-r*.3,r*.62);
    glint.addColorStop(0,"#fff6c4");glint.addColorStop(1,"#fff6c400");
    c.fillStyle=glint;c.beginPath();for(let i=0;i<10;i++)c.lineTo(...tip(i));c.closePath();c.fill();
    c.restore();
  }
  api.gem=gem;
  api.ribbon=(c,x,y,s,t,shield,chain)=>{
    if(!shield&&!chain)return;
    const angle=still.matches?0:t*2.67;
    c.save();
    // Draw the far side of the orbit first so near stars overlap it.
    const order=[...Array(shield?3:chain).keys()].map(i=>angle+i*2.094).sort((a,b)=>Math.sin(a)-Math.sin(b));
    for(const a of order){
      const r=s*(21+3*Math.cos(a));
      const xx=x+Math.cos(a)*40*s,yy=y+Math.sin(a)*11*s;
      c.globalAlpha=.78+.22*Math.sin(a);
      gem(c,xx,yy,r*.5,still.matches?0:t*1.7+a);
    }
    c.restore();
  };
  api.captain=(phase,id)=>{
    if(!id)return api.leader(phase);
    return other[id-1]?.[Math.sin(phase)>0?1:0];
  };

  const run = new Image();
  run.src = "../quest/runners.png";
  let frames;
  run.decode().then(() => {
    frames = Array.from({length:4},(_,n)=>{
      const c=document.createElement("canvas");
      c.width=c.height=220;
      const half=run.width/2;
      c.getContext("2d").drawImage(run,(n%2)*half,n<2?0:half-8,half,half-10,0,0,220,220);
      return c;
    });
  }).catch(()=>{});
  api.leader = phase => frames?.[Math.floor(phase*4/(2*Math.PI))%4];
  const ids = ["bath","bed","teeth","toys","table","neon"];
  const tones = ["#168acf","#5538b9","#128d87","#cc6c25","#be4933","#8724ce"];
  let cache, key;
  api.backdrop = (ctx,w,h,hor,id) => {
    if(window.ZDepth?.landscape(ctx,w,h,Math.max(0,ids.indexOf(id))))return true;
    // naturalWidth becomes available before the PNG can be drawn. Never
    // cache an empty first frame when opening directly into the first world.
    const landscape = w/h>1.02 && wide.complete && wide.naturalWidth>0;
    if (!landscape && !(atlas.complete && atlas.naturalWidth)) return false;
    const next = [w,h,hor,id,landscape].join("/");
    if (next !== key) {
      const i=ids.indexOf(id), sx=(i%2)*512+3, sy=Math.floor(i/2)*512+3;
      cache=document.createElement("canvas"); cache.width=w; cache.height=h;
      const b=cache.getContext("2d"), sky=Math.round(hor+50);
      if(landscape) {
        const col = i%2*768+4, row=Math.round(Math.floor(i/2)*1024/3)+4;
        b.drawImage(wide,col,row,760,204,0,0,w,sky);
        b.drawImage(wide,col,row+204,760,129,0,sky,w,h-sky);
      } else {
        b.drawImage(atlas,sx,sy,506,306,0,0,w,sky);
        b.drawImage(atlas,sx,sy+306,506,200,0,sky,w,h-sky);
      }
      const glaze=b.createLinearGradient(0,sky,0,h);
      glaze.addColorStop(0,"#ffffff00"); glaze.addColorStop(1,tones[i]+"aa");
      b.fillStyle=glaze; b.fillRect(0,sky,w,h-sky);
      key=next;
    }
    ctx.drawImage(cache,0,0);
    return true;
  };
  api.track = (ctx,proj,w,h,id,d,storm) => {
    const tint = tones[ids.indexOf(id)];
    const edge = 1.14, a=proj(-edge,4000), b=proj(edge,4000), c=proj(edge,-155), f=proj(-edge,-155);
    ctx.save();
    const glass=ctx.createLinearGradient(0,a.y,0,h);
    glass.addColorStop(0,"#fff9"); glass.addColorStop(.28,tint+"70");glass.addColorStop(1,tint+"dc");
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(f.x,f.y);ctx.closePath();
    ctx.fillStyle=glass;ctx.fill();
    ctx.save();ctx.clip();
    for (let i=0;i<8;i++) {
      const x=edge*(i/4-1), u=proj(x,4000),v=proj(x,-155);
      ctx.beginPath();ctx.moveTo(u.x,u.y);ctx.lineTo(v.x,v.y);
      ctx.strokeStyle=i===4?"#fff8":"#fff3";ctx.lineWidth=i===4?4:1.5;ctx.stroke();
    }
    for(let i=0;i<28;i++){
      const z=2890-i*110-d%110, p=proj(-edge,z), q=proj(edge,z);
      ctx.fillStyle="#ffffff38";ctx.fillRect(p.x,p.y,q.x-p.x,Math.max(1,3*p.s));
      for (const r of [p,q]) {
        ctx.beginPath();ctx.fillStyle=storm?"#fff695":"#eeffff";
        ctx.arc(r.x,r.y,9*p.s,0,7);ctx.fill();
      }
    }
    ctx.restore();
    for (const side of [-1,1]) for(const [dx,col] of [[.064,"#1e1a56"],[.05,"#f09627"],[.035,"#ffed8c"],[.016,storm?"#ff6ed7":tint],[0,"#ffffff"]]){
      const u=proj(side*(edge+dx),4000),v=proj(side*(edge+dx),-155);
      ctx.strokeStyle=col;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(u.x,u.y);ctx.lineTo(v.x,v.y);ctx.stroke();
    }
    ctx.restore();
  };
  // 12-15 대표님 "숫자판도 애들이 좋아하는 색깔로": 기호마다 밝은 색 (+파랑 −분홍 ×주황 ÷보라)
  const BOARD={"+":["#5cc8ff","#1e90e8","#0b5fb0"],"−":["#ff8fb1","#f0457a","#a8204f"],"×":["#ffcf4a","#ff9a1f","#b85e00"],"÷":["#c39bff","#8b5cf6","#5b2bb5"]};
  api.gate = (ctx,a,b,h,selected,op) => {
    const col=BOARD[op]||BOARD["+"];
    const w=b.x-a.x, x=a.x, y=a.y-h, r=Math.min(h*.36,w*.36);
    ctx.save();ctx.translate(x,y);
    const stroke=selected?"#ffe14a":"#ffffff";
    const round=Math.min(11,w*.1),depth=Math.max(3,h*.07);
    // A thick bevelled slab: dark side face, lit face, top gloss. The
    // face colour and rim are unchanged so the sum stays easy to read.
    ctx.fillStyle="#0000004d";
    ctx.beginPath();ctx.roundRect(1+depth*.6,1+depth*1.5,w-2,h-2,round);ctx.fill();
    ctx.fillStyle=col[2];
    ctx.beginPath();ctx.roundRect(1,1+depth,w-2,h-2,round);ctx.fill();
    const face=ctx.createLinearGradient(0,0,0,h);
    face.addColorStop(0,col[0]);
    face.addColorStop(1,col[1]);
    ctx.fillStyle=face;ctx.strokeStyle=stroke;
    ctx.lineWidth=Math.max(2,w*(selected?.04:.022));
    ctx.beginPath();ctx.roundRect(1,1,w-2,h-2,round);ctx.fill();ctx.stroke();
    const gloss=ctx.createLinearGradient(0,0,0,h*.42);
    gloss.addColorStop(0,"#ffffff2e");gloss.addColorStop(1,"#ffffff00");
    ctx.fillStyle=gloss;
    ctx.beginPath();ctx.roundRect(4,4,w-8,h*.42,Math.max(2,round-3));ctx.fill();
    if (selected) {
      ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(w*.4,h*.88);ctx.lineTo(w*.6,h*.88);ctx.lineTo(w*.5,h*.78);ctx.fill();
    }
    ctx.restore();
  };
  // A smaller visual pack preserves the full arithmetic value and the boss damage formula.
  api.slot = (i,count) => {
    if (!i) return {x:0,z:-16};
    const row = Math.floor((i-1)/5), col=(i-1)%5, n=Math.min(5,count-1-row*5);
    const side = col-(n-1)/2;
    // Stagger neighbouring rows so heads stay visible at the edge of a lane.
    return {x:side*.21+(row%2?.05:0),z:52+row*54-Math.abs(side)*6};   // 12-15 대표님 "멍멍이들 촘촘하게": 간격 약 70%
  };
  api.sum = (c,op,apply) => {
    let v=c;
    const steps=op.steps||[op], terms=[String(c)];
    for (const part of steps) {
      const next=apply(part,v);
      if (part.op==="÷" && v%part.v) return c+"   →   "+apply(op,c);
      terms.push(part.op+" "+part.v);
      v=next;
      if (steps.length>1 && part!==steps.at(-1)) terms.splice(0,terms.length,"("+terms.join(" ")+")");
    }
    return terms.join(" ")+" = "+v;
  };
  api.message = (ctx,panel,w,y,scale,line,subtitle,good=true) => {
    ctx.save();ctx.translate(w/2,y);ctx.scale(scale,scale);
    const half=Math.min(224,(w/scale-26)/2);
    const h=subtitle?103:72;
    panel(-half,-h/2,2*half,h,32,{top:"#184591",bot:"#07133f",rim:good?"#ffe087":"#ffaba0"});
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="700 43px Fredoka, sans-serif";
    ctx.fillStyle="white";ctx.fillText(line,0,subtitle?-17:0,2*half-36);
    if (subtitle) {
      ctx.fillStyle=good?"#fff39a":"#ffd4bb";ctx.font="650 29px Fredoka, sans-serif";
      ctx.fillText(subtitle,0,24,2*half-30);
    }
    ctx.restore();
  };
})();
