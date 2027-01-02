(() => {
  // Game-only art waits until the title art is in (window load) or the first tap,
  // so on a slow connection the start screen finishes first. Every use below already checks the image is ready.
  const later = [];
  const want = (img, src) => new Promise(ok => later.push(() => { img.src = src; ok(); }));
  const go = () => { while (later.length) later.shift()(); };
  addEventListener("load", go, { once: true });
  addEventListener("pointerdown", go, { once: true, capture: true });
  const wide = new Image(), panorama = "../quest/panorama.png";
  // The bridge skips the old island route. Keep both fallbacks for pack3d and older loaders.
  later.push(() => { if (!window.ZDepth?.bridge || innerWidth / innerHeight > 1.02) wide.src = panorama; });
  const atlas = new Image();
  want(atlas, "../quest/wonder.png");
  const api = window.ZParade = {};
  const scenes=new Image(),pups=new Image(),islands="../quest/islands.png";
  later.push(() => { if (!window.ZDepth?.bridge) scenes.src = islands; });
  const other=[];
  want(pups, "../quest/race.png").then(()=>pups.decode()).then(()=>{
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
    if(!later.length&&!scenes.src)scenes.src=islands;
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
  // Growing pups from behind: rows olive/dough/roni/cheddar, two baby then two junior frames. Fetched only for a pup that is still growing.
  const small=new Image(),cubs=[];
  api.litter=(id,stage)=>{
    if(!(stage===0||stage===1))return;
    if(!small.src)small.src="../quest/litter.webp";
    const key=id*2+stage;
    if(!cubs[key]&&small.complete&&small.naturalWidth)cubs[key]=[0,1].map(i=>{
      const c=document.createElement("canvas");c.width=200;c.height=220;
      c.getContext("2d").drawImage(small,(stage*2+i)*200,id*220,200,220,0,0,200,220);
      return c;
    });
    return cubs[key];
  };
  api.captain=(phase,id,stage)=>{
    const cub=api.litter(id||0,stage);
    if(cub)return cub[Math.sin(phase)>0?1:0];
    if(!id)return api.leader(phase);
    return other[id-1]?.[Math.sin(phase)>0?1:0];
  };

  const run = new Image();
  let frames;
  want(run, "../quest/runners.png").then(() => run.decode()).then(() => {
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
  // The painted place comes slowly closer as the run goes on, and leans a little against the steering.
  api.backdrop = (ctx,w,h,hor,id,S) => {
    if(!S||S.demo||S.resultShown||!S.end||still.matches)return paint(ctx,w,h,hor,id);
    const k=1.03+.13*Math.min(1,Math.max(0,S.d/S.end));
    ctx.save();ctx.translate(w/2-S.cx*w*.012,hor);ctx.scale(k,k);ctx.translate(-w/2,-hor);
    const ok=paint(ctx,w,h,hor,id);
    ctx.restore();return ok;
  };
  const paint = (ctx,w,h,hor,id) => {
    if(window.ZDepth?.landscape(ctx,w,h,Math.max(0,ids.indexOf(id))))return true;
    // naturalWidth becomes available before the PNG can be drawn. Never
    // cache an empty first frame when opening directly into the first world.
    // A rotated device can use the atlas until the panorama finishes loading.
    if(w/h>1.02 && !later.length && !wide.src)wide.src=panorama;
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
    // CPU stand-in for the WebGL timber bridge in runway.js, shown while the
    // renderer prepares and on the 2D fallback. Same camera (f=760 against the
    // game's F=320), plank identity, pace and layout; world units are pixels at
    // s=1 (240 per road width), so a height y projects to -y*p.s. Everything is
    // batched into a few Path2D fills; the grain is hashed from the plank id, so
    // it rides with the board and never repeats.
    const {sin,floor,max,min,PI}=Math, R=320/760, U=1/240, span=64, bay=span*7*R, near=-250, far=1900;
    const still=(api.track.still??=matchMedia("(prefers-reduced-motion: reduce)")).matches;
    const dw=still?0:d/R*.34, count=floor(dw/span), night=storm||id==="bed"||id==="neon", H=proj(0,1e7).y;
    const P=()=>new Path2D, rnd=(k,n)=>{const v=sin(k*127.1+n*311.7)*43758.5453;return v-floor(v);};
    const quad=(p,a,b,c,e,f,g,i,j)=>{p.moveTo(a,b);p.lineTo(c,e);p.lineTo(f,g);p.lineTo(i,j);p.closePath();};
    // Strip from depth z0 back to z1 between world x0 (raised y0) and x1 (raised y1).
    const strip=(p,x0,y0,x1,y1,z0,z1)=>{
      const a=proj(x0*U,z0),b=proj(x1*U,z0),c=proj(x1*U,z1),e=proj(x0*U,z1);
      quad(p,a.x,a.y-y0*a.s,b.x,b.y-y1*b.s,c.x,c.y-y1*c.s,e.x,e.y-y0*e.s);
    };
    const wood=["#bd8552","#b0794a","#c89159","#b98352","#a66f43","#d09b62","#c28d5b","#ac7647","#6f4a31"].map(c=>[c,P()]);
    const [under,base,kerb,shade,post,faint,hemp,glass,glow,iron,mist,dark,light]=Array.from({length:13},P);
    strip(base,-271,0,271,0,far,near); strip(mist,-284,0,284,0,far,560);
    for(let i=70;i>=-10;i--){
      const k=i+count, z=(i*span-dw%span)*R, beam=k%7===0, hz=(beam?31.2:30.5)*R, hw=269+sin(49*k)*2;
      strip(wood[beam?8:Math.abs(k+3*(k%5))%8][1],-hw,0,hw,0,z+hz,max(z-hz,-300));
      if(z>640||z<-200)continue;
      // Staggered butt joint, deck bolts and the iron strap on every seventh sleeper.
      if(!beam){const x=150*sin(k*2.4)*U,a=proj(x,z+hz),b=proj(x,z-hz);dark.moveTo(a.x,a.y);dark.lineTo(b.x,b.y);}
      for(const s of [-1,1]){
        const p=proj(s*244*U,z+(beam?0:8*R)), r=2.6*p.s, t=(p.y-H)*p.s/760;
        iron.rect(p.x-r,p.y-2.6*t,2*r,5.2*t);
        if(beam)iron.rect(p.x-(24+6*s)*p.s,p.y-6.5*t,48*p.s,13*t);
      }
      if(z>330)continue;
      for(let n=0;n<4;n++){
        const zz=z+hz*(rnd(k,n)*1.6-.8), x0=hw*U*(rnd(k,n+4)*1.7-1), x1=min(hw*U,x0+hw*U*(.3+rnd(k,n+8)*.7));
        const a=proj(x0,zz), b=proj(x1,zz), m=proj((x0+x1)/2,zz+hz*(rnd(k,n+12)-.5)*.5), g=n?dark:light;
        g.moveTo(a.x,a.y);g.quadraticCurveTo(m.x,m.y,b.x,b.y);
      }
      if(rnd(k,20)>.7){
        const p=proj(hw*U*(rnd(k,21)*1.6-.8),z), r=(2+3*rnd(k,22))*p.s;
        dark.moveTo(p.x+r,p.y);dark.ellipse(p.x,p.y,r,r*(p.y-H)/760,0,0,7);
      }
    }
    for(const s of [-1,1]){
      strip(kerb,s*255,14,s*273,14,far,near); strip(shade,s*255,14,s*255,0,far,near);
      strip(hemp,s*274,31.8,s*274,28.2,far,near);
      for(let j=10;j>=-2;j--){
        const z=(j*span*7-dw%(span*7))*R, idx=j+floor(dw/(span*7)), x=s*274*U, a0=max(0,(near-z)/bay);
        // Hand rope swags from this post's collar to the next one farther away.
        const tie=a=>{const t=proj(x,z+a*bay);return [t.x,t.y-(66-19*sin(a*PI))*t.s,3.1*t.s];};
        if(a0<1){
          const [x0,y0,t0]=tie(a0),[x1,y1,t1]=tie((a0+1)/2),[x2,y2,t2]=tie(1), cx=2*x1-(x0+x2)/2, cy=2*y1-(y0+y2)/2;
          hemp.moveTo(x0,y0-t0);hemp.quadraticCurveTo(cx,cy-t1,x2,y2-t2);
          hemp.lineTo(x2,y2+t2);hemp.quadraticCurveTo(cx,cy+t1,x0,y0+t0);hemp.closePath();
        }
        if(z<near||z>far)continue;
        const p=proj(x,z-10*R), k=p.s, L=.03*sin(idx*3+s), X=(u,y)=>p.x+(u-L*y)*k, Y=y=>p.y-y*k;
        under.rect(p.x-12*k,p.y+6*k,24*k,120*k);
        quad(z>900?faint:post,X(-10,-6),Y(-6),X(10,-6),Y(-6),X(10,82),Y(82),X(-10,82),Y(82));
        if(z>900)continue;
        strip(shade,s*264,14,s*264,82,z+10*R,z-10*R);
        iron.rect(X(-11,25),Y(25),22*k,6.4*k); hemp.rect(X(-12.4,71),Y(71),24.8*k,9.2*k);
        const lamp=((idx%3)+3)%3===0, top=lamp?109:82, tip=lamp?123:92, r=lamp?14:12.5;
        if(lamp){
          glass.rect(X(-8,111),Y(111),16*k,26*k); iron.rect(X(-13,86),Y(86),26*k,6*k);
          for(const v of [-9,9])iron.rect(X(v-1.4,112),Y(112),2.8*k,28*k);
          if(night){glow.moveTo(X(0,98)+34*k,Y(98));glow.arc(X(0,98),Y(98),34*k,0,7);}
        }
        iron.moveTo(X(-r,top),Y(top));iron.lineTo(X(r,top),Y(top));iron.lineTo(X(0,tip),Y(tip));iron.closePath();
      }
    }
    const fill=(p,c)=>{ctx.fillStyle=c;ctx.fill(p);};
    ctx.save();
    fill(under,"#3a2a20"); fill(base,"#2a1d14");
    for(const [c,p] of wood)fill(p,c);
    ctx.lineWidth=1; ctx.strokeStyle="#4a2a1466"; ctx.stroke(dark); ctx.strokeStyle="#ffe6c040"; ctx.stroke(light);
    fill(kerb,"#8a5a3c"); fill(shade,"#5b3a27"); fill(post,"#7a5238"); fill(hemp,"#d2c08f");
    fill(glass,night?"#ffe7a6":"#ffd98a"); if(night)fill(glow,"#ffd98a30"); fill(iron,"#2d2b2c");
    // Distance haze over the far deck, as in the 3D scene.
    const fog=night?"#2b3350":"#dbe7e4", m=ctx.createLinearGradient(0,proj(0,far).y,0,proj(0,560).y);
    m.addColorStop(0,fog+"e0"); m.addColorStop(1,fog+"00");
    fill(faint,night?"#3d3f55":"#b3a595"); fill(mist,m);
    ctx.restore();
  };
  // 12-15 대표님 "숫자판도 애들이 좋아하는 색깔로": 기호마다 밝은 색 (+파랑 −분홍 ×주황 ÷보라)
  const BOARD={"+":["#5cc8ff","#1e90e8","#0b5fb0"],"−":["#ff8fb1","#f0457a","#a8204f"],"×":["#ffcf4a","#ff9a1f","#b85e00"],"÷":["#c39bff","#8b5cf6","#5b2bb5"]};
  // lift (px, optional) raises the board off the ground on two posts so the
  // lead pup shows under it near the crossing. Lane width is unchanged.
  // 12-17 대표님 "뮤즈c": Muse bone sign on blue posts with yellow balls, one tinted sign per sign colour.
  // Atlas rows (582x298 each): + − × ÷ ; pole 77x220 at (584,0), foot 81x41 at (584,224).
  const bones=new Image(); bones.src="../quest/gates.webp";
  const ROW={"+":0,"−":1,"×":2,"÷":3}, TW=582, TH=298, BONE=.745;
  api.boneGate=()=>bones.complete&&bones.naturalWidth>0;
  // k: sign width / lane width; 3-door gates pass k<1 so bones never overlap; they get taller instead (12-17 대표님 "3개 문 숫자 크게")
  const TALL=k=>k<1?1.65:1.25;   // 3-door: no wider than its lane (대표님 "너무겹치는데"), taller instead
  api.boneH=(w,k=1.1)=>w*k*(TH*BONE/TW)*TALL(k);   // sign height for a lane w wide (sign drawn taller than the art)
  // upper: the first of two steps hangs on the sign below it, so it has no posts, shadow or pointer of its own
  function boneGate(ctx,a,b,h,selected,op,lift,k,upper){
    const w=b.x-a.x, bw=w*k, sx=bw/TW, sy=sx*TALL(k), bh=TH*BONE*sy, x0=a.x+(w-bw)/2;
    const top=a.y-h-lift+h/2-bh/2, ground=a.y, ballB=top+TH*sy, pw=77*sx, fh=41*sx;
    ctx.fillStyle="#00000030";
    if(!upper)for(const f of [.209,.787]){ctx.beginPath();ctx.ellipse(x0+bw*f,ground,pw*.9,pw*.3,0,0,7);ctx.fill();}
    if(!upper&&ground-fh>ballB-4*sy) for(const f of [.209,.787]){const px=x0+bw*f-pw/2;
      ctx.drawImage(bones,584,0,77,220,px,ballB-4*sy,pw,ground-fh-ballB+4*sy);
      ctx.drawImage(bones,584,224,81,41,px-2*sx,ground-fh,81*sx,fh);}
    if(selected){ctx.save();ctx.shadowColor="#ffe14a";ctx.shadowBlur=Math.max(8,w*.12);}
    ctx.drawImage(bones,0,(ROW[op]??0)*TH,TW,TH,x0,top,bw,TH*sy);
    if(selected)ctx.restore();
    if(selected&&!upper){ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(a.x+w*.42,top+bh+2);ctx.lineTo(a.x+w*.58,top+bh+2);ctx.lineTo(a.x+w*.5,top+bh-w*.07);ctx.fill();}
  }
  api.gate = (ctx,a,b,h,selected,op,lift=0,k=1.1,upper=false) => {
    if(api.boneGate())return boneGate(ctx,a,b,h,selected,op,lift,k,upper);
    const col=BOARD[op]||BOARD["+"];
    const w=b.x-a.x, x=a.x, y=a.y-h-lift, r=Math.min(h*.36,w*.36);
    ctx.save();ctx.translate(x,y);
    const stroke=selected?"#ffe14a":"#ffffff";
    const round=Math.min(11,w*.1),depth=Math.max(3,h*.07);
    if(lift>1){
      const post=Math.max(3,w*.045),foot=h+lift;
      ctx.fillStyle="#00000030";
      for(const px of [w*.06,w*.94]){ctx.beginPath();ctx.ellipse(px,foot,post*1.5,post*.5,0,0,7);ctx.fill();}
      for(const px of [w*.06,w*.94]){
        ctx.fillStyle=col[2];ctx.fillRect(px-post/2,h-round,post,lift+round);
        ctx.fillStyle=selected?"#ffe14a":"#ffffffb0";ctx.fillRect(px-post/2,h-round,post*.34,lift+round);
      }
    }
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
    // 12-22 one pup per number up to 100: a bigger crowd grows wider rows that stand closer together,
    // so 12 and 95 no longer look the same. The outer edge stays inside the bridge at every size.
    const total=Math.min(api.crowd,count)-1, cols=api.cols(total);
    const row = Math.floor((i-1)/cols), col=(i-1)%cols, n=Math.min(cols,total-row*cols);
    const side = col-(n-1)/2, gap=.84/(cols-1);
    // Stagger neighbouring rows so heads stay visible at the edge of a lane.
    return {x:side*gap+(row%2?gap*.24:-gap*.24),z:52+row*(cols===5?54:Math.max(27,54-(cols-5)*7))-Math.abs(side)*6};   // 12-15 대표님 "멍멍이들 촘촘하게": 간격 약 70%
  };
  // Olive, Dough, Roni, Cheddar. Dough is clearly the biggest; the small ones stay large enough to read in a crowd.
  api.size = [1,1.3,.76,.84];
  api.tall = [71,82,50,54];   // the leader's height
  api.crowd = 100;
  api.cols = total => total<=20?5:Math.min(9,Math.ceil(Math.sqrt(total*.9)));
  api.pupSize = count => [1,.94,.87,.81,.76][api.cols(Math.min(api.crowd,count)-1)-5];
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
  api.message = (ctx,panel,w,y,scale,line,subtitle,good=true,bars=null) => {
    ctx.save();ctx.translate(w/2,y);ctx.scale(scale,scale);
    const half=Math.min(224,(w/scale-26)/2);
    const h=subtitle?103:72;
    panel(-half,-h/2,2*half,h+(bars?66:0),32,{top:"#1d4a4d",bot:"#0c2529",rim:good?"#ffe087":"#ffaba0"});
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="700 43px PlayNunito, PlayRound, Fredoka, sans-serif";
    ctx.fillStyle="white";ctx.fillText(line,0,subtitle?-17:0,2*half-36);
    if (subtitle) {
      ctx.fillStyle=good?"#fff39a":"#ffd4bb";ctx.font="650 29px PlayNunito, PlayRound, Fredoka, sans-serif";
      ctx.fillText(subtitle,0,24,2*half-30);
    }
    if (bars) {
      // 12-22 After a miss: the picked gate over the better one, drawn to the same scale. A line marks a goal number.
      const x=-half+26,room=2*half-128,top=Math.max(bars.mine,bars.best,bars.goal||0,1);
      ctx.textAlign="left";ctx.font="700 25px PlayNunito, PlayRound, Fredoka, sans-serif";
      [[bars.mine,"#ff9d6b"],[bars.best,"#6fe0a0"]].forEach(([n,colour],i)=>{
        const by=49+i*28,bw=Math.max(8,room*n/top);
        ctx.fillStyle="#ffffff1f";ctx.beginPath();ctx.roundRect(x,by,room,20,10);ctx.fill();
        ctx.fillStyle=colour;ctx.beginPath();ctx.roundRect(x,by,bw,20,Math.min(10,bw/2));ctx.fill();
        ctx.fillText(String(n),x+room+12,by+11,half-(x+room+12)-10);
      });
      if (bars.goal) {ctx.fillStyle="#fff";ctx.fillRect(x+room*bars.goal/top-1.5,45,3,56);}
    }
    ctx.restore();
  };
})();
