// Artwork is optional. Until both atlases decode, keep the original board intact.
(() => {
  // 12-22: each age plays on its own painted map with its own towers (cave and mammoths, ziggurat, Greek temple).
  // The 3D board laid the same grass and the same five towers over all three; ?board3d brings it back.
  const solid = /[?&]board3d\b/.test(location.search);
  const images = ["realms", "totems"].map(id => {
    const i = new Image();
    if (solid) i.src = "../quest/" + id + ".png";
    return i;
  });
  // Visitor sprites also load on painted maps. Only the optional board uses their decorations
  // in its cached background, regardless of which atlas finishes first.
  let visitorsReady = false;
  const api = window.ZRealm = {
    ready: false,
    get decor() { return this.ready && visitorsReady; }
  };
  const wide = new Image();
  if (solid) wide.src="../quest/horizons.png";
  const towers = {};
  const cast = new Image();
  cast.src = "../quest/visitors.png";
  const actors = {};
  cast.decode().then(() => {
    for (const kind of ["slime","boss"]) {
      const king = kind === "boss", w = king ? 226 : 132;
      actors[kind] = (king ? [[0,482],[487,546],[1041,495]] : [[32,448],[544,448],[1056,448]]).map(([x,sw]) => {
        const frame = document.createElement("canvas");
        frame.width=w; frame.height=king?w:152;
        const g=frame.getContext("2d");
        const size=king ? sw*w/520 : w;
        g.drawImage(cast,x,king?512:0,sw,512,(w-size)/2,0,size,frame.height);
        const flash=document.createElement("canvas");
        flash.width=w; flash.height=frame.height;
        const f=flash.getContext("2d");
        f.drawImage(frame,0,0); f.globalCompositeOperation="source-in"; f.fillStyle="white"; f.fillRect(0,0,w,frame.height);
        return [frame,flash];
      });
    }
  }).catch(()=>{});
  api.actor = (kind,frame,white) => actors[kind]?.[[0,1,2,1][frame]]?.[white?1:0];
// Two stride phases for each visitor. Build the hit silhouette once, not during battle.
  const visitors=new Image();
  visitors.src="../quest/critters.png";
  const monsters={
    imp:[[6,0,320,355],[6,361,320,354]],
    shell:[[354,19,365,314],[354,382,365,313]],
    bat:[[728,4,358,330],[728,375,358,321]],
    ghost:[[0,719,342,345],[0,1083,342,349]],
    troll:[[348,717,379,352],[348,1072,379,376]]
  };
  visitors.decode().then(()=>{
    for(const [kind,boxes] of Object.entries(monsters)){
      const poses=boxes.map(box=>{
        const frame=document.createElement("canvas");
        frame.width=154;frame.height=Math.round(154*boxes[0][3]/boxes[0][2]);
        const g=frame.getContext("2d");g.imageSmoothingQuality="high";
        g.drawImage(visitors,...box,0,0,frame.width,frame.height);
        const flash=frame.cloneNode();
        const f=flash.getContext("2d");
        f.drawImage(frame,0,0);f.globalCompositeOperation="source-in";
        f.fillStyle="white";f.fillRect(0,0,frame.width,frame.height);
        return [frame,flash];
      });
      actors[kind]=[poses[0],poses[1],poses[0]];
    }
    visitorsReady = true;
  }).catch(()=>{});
  function cobbles(ctx,paths,palette){
    const patch=document.createElement("canvas");
    patch.width=384;patch.height=288;
    const g=patch.getContext("2d");g.scale(2,2);
    let seed=241;
    const noise=()=>((seed=seed*16807%2147483647)/2147483647);
    g.fillStyle=palette[0];g.fillRect(0,0,192,144);
    for(let j=0;j<8;j++)for(let i=-1;i<6;i++){
      const x=i*32+(j%2?16:0),y=j*18;
      const col=noise();
      g.fillStyle=palette[3];g.beginPath();g.roundRect(x,y,31.4,17.4,4);g.fill();
      g.globalAlpha=.53+col*.34;g.fillStyle=palette[4];g.beginPath();g.roundRect(x+1,y+.3,30,14.6,4);g.fill();
      g.globalAlpha=.62;g.strokeStyle="#fff3ba";g.lineWidth=1.4;g.beginPath();g.moveTo(x+3,y+5);g.quadraticCurveTo(x+3,y+1,x+7,y+1.4);g.lineTo(x+26,y+1.4);g.stroke();
      for(let k=0;k<6;k++){
        g.globalAlpha=.13;g.fillStyle=k%2?palette[0]:"#ffffff";g.beginPath();
        g.ellipse(x+5+noise()*22,y+3+noise()*10,noise()*2,.85,0,0,7);g.fill();
      }
      g.globalAlpha=1;
    }
    const paving=ctx.createPattern(patch,"repeat");
    paving.setTransform(new DOMMatrix().scale(.5));
    ctx.strokeStyle=paving;ctx.lineWidth=51;ctx.stroke(paths);
    ctx.strokeStyle="#fff0b42b";ctx.lineWidth=38;ctx.stroke(paths);
  }
  api.enchant=(c,map,sx,sy,time,calm,guide,grounded)=>{
    if(!api.decor)return;
    const [,y]=map.paths[0][0],px=sx(37,y),py=sy(37,y);
    if(!grounded){
    c.save();c.translate(px,py);
    const portal=c.createRadialGradient(0,0,2,0,0,37);
    portal.addColorStop(0,"#201d26");portal.addColorStop(.72,"#392847");portal.addColorStop(1,"#b7a08a");
    c.fillStyle=portal;c.beginPath();c.arc(0,0,37,0,Math.PI*2);c.fill();
    for(let i=0;i<12;i++){
      c.rotate(Math.PI/6);c.fillStyle=i%2?"#544c42":"#726555";
      c.fillRect(-10,34,19,9);
    }
    if(!calm){
      c.globalCompositeOperation="lighter";
      for(let i=0;i<14;i++){
        const a=i*2.4-time*2.35,r=12+16*(i/14);
        c.fillStyle=i%3?"#985cff":"#ffeaff";c.globalAlpha=.57+.4*Math.sin(time*4+i);
        c.beginPath();c.ellipse(Math.cos(a)*r,Math.sin(a)*r,1.3,3.2,a,0,7);c.fill();
      }
    }
    c.restore();
    }
    if(guide){
      const gx=sx(guide.x,guide.y),gy=sy(guide.x,guide.y);
      for(const sign of [-1,1]){
        const theta=calm?.38:time*1.95;
        const dx=sign*Math.cos(theta)*57,dy=sign*Math.sin(theta)*29;
        const s=29+dy*.2;
        // Ground shadow stays on the board; the star floats above it.
        c.fillStyle="#1a0f2a44";c.beginPath();c.ellipse(gx+dx,gy+dy+s*.62,s*.34,s*.1,0,0,7);c.fill();
        api.gem(c,gx+dx,gy+dy-(calm?0:3*Math.sin(time*3+sign)),s*.5,calm?0:time*1.6*sign);
      }
    }
  };
  // A bevelled gold star: each point is split into a lit and a shaded
  // facet, so it reads as a solid object instead of a flat sticker.
  api.gem=(c,x,y,r,spin=0,tone=["#fff6c4","#ffc83d","#c9781a","#7a3e12"])=>{
    c.save();c.translate(x,y);c.rotate(spin*.15);
    const tip=i=>{const a=-Math.PI/2+i*Math.PI/5,k=i%2?.47:1;return [Math.cos(a)*r*k,Math.sin(a)*r*k];};
    c.beginPath();for(let i=0;i<10;i++)c.lineTo(...tip(i));c.closePath();
    c.fillStyle=tone[3];c.lineWidth=Math.max(1.5,r*.16);c.strokeStyle=tone[3];c.stroke();
    for(let i=0;i<10;i++){
      const [ax,ay]=tip(i),[bx,by]=tip((i+1)%10);
      const lit=Math.cos(Math.atan2((ay+by)/2,(ax+bx)/2)+2.36);
      c.fillStyle=lit>0?tone[1]:tone[2];
      c.beginPath();c.moveTo(0,-r*.05);c.lineTo(ax,ay);c.lineTo(bx,by);c.closePath();c.fill();
    }
    const glint=c.createRadialGradient(-r*.22,-r*.3,0,-r*.22,-r*.3,r*.62);
    glint.addColorStop(0,tone[0]);glint.addColorStop(1,tone[0]+"00");
    c.fillStyle=glint;c.beginPath();for(let i=0;i<10;i++)c.lineTo(...tip(i));c.closePath();c.fill();
    c.restore();
  };

  const palette = {
    stone: ["#663820", "#e79c3e", "#fff1a7", "#d48b50", "#ffe3a0"],
    bronze: ["#522d26", "#bb652a", "#ffe08a", "#a55233", "#ffb964"],
    ancient: ["#333274", "#a07749", "#ffea9e", "#6482b6", "#d7eeff"],
    medieval: ["#4a3a2c", "#8f8272", "#f4e3b8", "#b9a98a", "#efe4cc"]
  };
  if (solid) Promise.all(images.map(i => i.decode())).then(() => {
    // Transparent sprites, sampled once. Keep the flame and roof tips within their cells.
    ["fire","ice","bolt","wind","light","oven"].forEach((name,i) => {
      const c = document.createElement("canvas");
      const [x,y,w,h] = [[87,4,367,489],[529,42,463,452],[1096,0,351,498],
        [48,515,463,509],[567,494,383,530],[1032,500,462,524]][i];
      c.width = 206;
      c.height = Math.round(h * c.width / w);
      c.getContext("2d").drawImage(images[1],x,y,w,h,0,0,c.width,c.height);
      towers[name] = c;
    });
    api.ready = true;
  }).catch(() => {});
  api.towers = towers;
  api.land = (ctx, id, portrait) => {
    const i = ["stone","bronze","ancient"].indexOf(id);
    const {width:w,height:h} = ctx.canvas;
    if(window.ZDepth?.landscape(ctx,w,h,i))return;
    if (!portrait && wide.complete && wide.naturalWidth) {
      ctx.drawImage(wide,0,i*512+3,1024,506,0,0,w,h);
      return;
    }
    ctx.save();
    if (!portrait) { ctx.translate(0,h); ctx.rotate(-Math.PI/2); }
    // The field is painted behind the board and extends under both safe areas.
    ctx.drawImage(images[0],512*i+4,2,504,1020,0,0,portrait?w:h,portrait?h:w);
    ctx.restore();
  };
  api.board = (ctx, map, k, rotate, sx, sy, portal) => {
    const c = palette[map.id];
    ctx.save();
    if (rotate) ctx.setTransform(0,k,-k,0,600*k,0);
    ctx.lineJoin = ctx.lineCap = "round";
    const paths = new Path2D();
    for (const pts of map.paths) {
      paths.moveTo(...pts[0]);
      for (const pt of pts.slice(1)) paths.lineTo(...pt);
    }
    function road(w, col) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(paths);
    }
    ctx.shadowColor = "#31132f99"; ctx.shadowBlur = 13*k; ctx.shadowOffsetY = 9*k;
    road(63,c[0]);ctx.shadowColor="transparent";
    road(60,c[1]);road(57,c[2]);road(54,c[0]);
    cobbles(ctx,paths,c);
    ctx.lineWidth = 4; ctx.lineJoin = ctx.lineCap = "round"; ctx.strokeStyle = c[0]+"66";
    const seen = new Set();
    for (const path of map.paths) for (let i=1;i<path.length;i++) {
      const [x,y] = path[i-1], [u,v] = path[i], len = Math.hypot(u-x,v-y);
      for (let d=55; d<len-28; d+=108) {
        const a=x+(u-x)*d/len,b=y+(v-y)*d/len, key=a+","+b;
        if (seen.has(key)) continue;
        seen.add(key);
        ctx.save(); ctx.translate(a,b); ctx.rotate(Math.atan2(v-y,u-x));
        ctx.beginPath(); ctx.moveTo(-4,-8); ctx.lineTo(4,0); ctx.lineTo(-4,8); ctx.stroke(); ctx.restore();
      }
    }
    if (portal && !api.decor) ctx.drawImage(portal, 1, map.paths[0][0][1]-48,96,96);
    ctx.restore();
    ctx.save();
    for (const [a,b] of map.pads) {
      const x=sx(a,b), y=sy(a,b);
      if(api.decor){
        ctx.drawImage(visitors,730,760,356,289,x-41,y-22,82,62);
        continue;
      }
      for (const [r,offset,col] of [[39,8,"#301b2799"],[37,5,c[0]],[37,1,c[1]],[35,-2,"#fff2bc"],[31,-1,"#986244"],[28,0,"#493659"],[25,2,"#675687"]]) {
        ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(x,y+offset,r,r*.72,0,0,Math.PI*2); ctx.fill();
      }
      ctx.fillStyle="#fff9d0"; ctx.fillRect(x-13,y-3,26,6);ctx.fillRect(x-3,y-11,6,22);
    }
    const {x,y} = map.castle;
    ctx.shadowColor="#32112099"; ctx.shadowBlur=12*k; ctx.shadowOffsetY=7*k;
    ctx.drawImage(towers.oven,sx(x,y)-63,sy(x,y)-94,126,143);
    ctx.restore();
  };
  api.links = (ctx,towers,time,selected,reduce) => {
    ctx.save();
    for (const t of towers) for (const pad of t.partners || []) {
      if (pad >= t.pad) continue;
      const u = towers.find(a=>a.pad===pad);
      if (!u) continue;
      const hot = selected===t.pad || selected===pad || t.grow>0 || u.grow>0;
      ctx.globalAlpha = hot ? .92 : .6;
      ctx.lineCap = "round";
      // A rounded golden cable: ground shadow, dark rim, body, highlight.
      ctx.beginPath(); ctx.moveTo(t.x+2,t.y+5); ctx.lineTo(u.x+2,u.y+5);
      ctx.strokeStyle="#1a0d2455"; ctx.lineWidth=7; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(t.x,t.y); ctx.lineTo(u.x,u.y);
      ctx.strokeStyle="#502477"; ctx.lineWidth=7; ctx.stroke();
      ctx.strokeStyle="#e0a93a"; ctx.lineWidth=4.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(t.x-.8,t.y-1.2); ctx.lineTo(u.x-.8,u.y-1.2);
      ctx.strokeStyle="#fff3b0"; ctx.lineWidth=1.6; ctx.stroke();
      const f = reduce ? .5 : (time*.68+t.id*.29)%1;
      const ox=t.x+(u.x-t.x)*f, oy=t.y+(u.y-t.y)*f;
      // A lit sphere instead of a flat dot.
      const orb=ctx.createRadialGradient(ox-1.8,oy-2,.6,ox,oy,6);
      orb.addColorStop(0,"#ffffff"); orb.addColorStop(.55,"#fff0a8"); orb.addColorStop(1,"#d98d1e");
      ctx.fillStyle=orb; ctx.beginPath(); ctx.arc(ox,oy,6,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  };
})();
