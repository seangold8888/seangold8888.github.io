// Coordinates are in a 1000 by 1250 garden. A pup's position is its paw contact point.
(() => {
  "use strict";
  const items=[
    [14,25,384,368],[423,22,400,371],[858,0,384,394],
    [8,428,396,381],[420,402,407,411],[852,407,380,401],
    [6,860,398,337],[433,824,389,391],[829,817,425,410]
  ];
  const poses=[
    [[76,26,275,357],[412,19,271,363],[800,23,240,360],[1102,27,311,357]],
    [[8,431,352,251],[366,426,362,251],[737,428,332,232],[1083,436,364,238]],
    [[26,751,327,299],[380,748,333,305],[772,760,293,292],[1086,752,350,301]]
  ];
  const sites=[{x:229,y:637,w:390},{x:776,y:681,w:365},{x:151,y:1110,w:278}];
  const seats=[[434,1060],[211,818],[567,789],[805,1002]];
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function asset(name){
    const im=new Image();
    im.src="village/"+name+".png";
    return im;
  }
  const furniture=new Image();
  const houses=window.ZZ_HOME_ICONS&&devicePixelRatio<=3&&!new URLSearchParams(location.search).has("hq")?new Image():null;
  function fullSize(){if(!furniture.src)furniture.src="village/furnish.png";}
  if(houses){
    houses.onerror=fullSize;
    houses.src="village/home-houses.webp";
  }else fullSize();
  let pups,pics;
  // Lounge pups by pack id (0 Olive, 1 Dough, 2 Roni, 3 Cheddar). h standing height in garden units: Dough the white Jindo
  // is the biggest, Roni the smallest. Each pose is [picture, height relative to standing]; rate is step speed, hop pet bounce.
  const looks=[
    {h:182,rate:13,hop:.06,idle:["olive_sit",1],walk:["olive_sneak",.82],pet:["olive_loaf",.62]},
    {h:250,rate:9,hop:.07,idle:["dough_wag",1],walk:["dough_wag",1],pet:["dough_pet",1],run:["dough_junior_run",.8,-1]},
    {h:118,rate:19,hop:.3,idle:["roni_nip",1],walk:["roni_run",.8],pet:["roni_jump",1.25]},
    {h:142,rate:15,hop:.04,idle:["cheddar_sit",1],walk:["cheddar_ball",.8],pet:["cheddar_flop",.6],run:["cheddar_baby_run",.8,1]}
  ];
  // Both town renderers share the same two optional sprint pictures.
  let runs;
  function thumbnail(el,n){
    const c=el.getContext("2d"),b=items[n],w=el.width,h=el.height;
    const scale=Math.min(w/b[2],h/b[3]);
    c.clearRect(0,0,w,h);
    if(n>=3)fullSize();
    const small=houses?.naturalWidth&&n<3;
    const sheet=small?houses:furniture;
    if(sheet.naturalWidth)c.drawImage(sheet,...(small?b.map(v=>v/2):b),(w-b[2]*scale)/2,h-b[3]*scale,b[2]*scale,b[3]*scale);
  }
  // Keep the versioned build URLs. Desktop covers and the town can
  // request the renderer together, but only the town needs the models.
  const scripts=document.getElementById("townScripts")?.content.querySelectorAll("script[src]");
  const loading=[];
  function load(i,name){
    const source=scripts?.[i];
    if(!source||window[name])return;
    const previous=loading[i];
    if(previous&&(!previous.retryAt||performance.now()<previous.retryAt))return previous.ready;
    const job=loading[i]={};
    job.ready=new Promise(done=>{
      const script=document.createElement("script");
      // Covers keep their illustrated fallback while this independent factory downloads.
      script.async=true;
      const url=source.getAttribute("src");
      script.src=previous?url+(url.includes("?")?"&":"?")+"retry=1":url;
      // One retry on a later visit if even the error event never arrived.
      const limit=setTimeout(()=>{
        if(!previous)job.retryAt=performance.now()+7000;
        done();
      },previous?750:3500);
      script.onload=script.onerror=()=>{
        clearTimeout(limit);
        if(!window[name]){
          if(loading[i]===job)loading[i]=null;
          script.remove();
        }
        done();
      };
      document.head.append(script);
    });
    return job.ready;
  }
  function sharedGL(){return load(0,"PupGL");}
  function artDeadline(job,ms){
    let timer;
    const expired=new Promise((_,reject)=>{timer=setTimeout(reject,ms);});
    return Promise.race([job,expired]).finally(()=>clearTimeout(timer));
  }
  async function ready(missingRoom){
    if(!runs){
      runs={};
      for(const l of looks)if(l.run){
        const im=runs[l.run[0]]=new Image();
        im.src="village/mypup/"+l.run[0]+".webp";
      }
    }
    const poses=[...new Set(looks.flatMap(l=>[l.idle[0],l.walk[0],l.pet[0]]))];
    // The lounge already decoded its pup pictures; reuse them. romp.png is only loaded if that fails.
    const lounge=window.PupLounge;
    // Only the core poses block play. A stalled pose falls back to the flat sprite sheet.
    const art=pics?null:artDeadline(Promise.resolve().then(()=>lounge.load(missingRoom?{}:{poses})),4900).then(a=>{
      if(!looks.every(l=>a.pics[l.idle[0]]&&a.pics[l.walk[0]]))throw new Error("pup art");
      pics=a.pics;
    }).catch(()=>{
      if(!pups||pups.complete&&!pups.naturalWidth)pups=asset("romp");
      return artDeadline(pups.decode(),3400);
    });
    await Promise.all([art,sharedGL(),load(1,"PupModels"),load(2,"PupWorld")]);
    return pics&&{...pics,...runs};
  }
  function start(el,hero,selected,changeTab,play){
    const c=el.getContext("2d");
    const dogs=seats.map(([x,y],i)=>({x,y,id:(hero+i)%4,homeX:x,homeY:y,tx:x,ty:y,
      facing:x>590?-1:1,rest:1.5+1.4*i,jump:0,walk:false}));
    let previous=0,frame,elapsed=0,ball=null,particles=[],stopped=false;
    // The large furniture sheet belongs to the flat garden and the two extra tabs.
    const front=dogs[0];
    fullSize();
    furniture.addEventListener("load",render);
    function resize(){
      const w=clamp(Math.round(el.clientWidth*(devicePixelRatio||1)),450,1200);
      el.width=w;el.height=w*1.25;
      c.setTransform(w/1000,0,0,w/1000,0,0);
      c.imageSmoothingQuality="high";
      render();
    }
    function shadow(x,y,w){
      c.save();
      c.translate(x,y); c.scale(w,w*.23);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,"rgba(36,26,5,.60)");g.addColorStop(.57,"rgba(37,39,8,.35)");g.addColorStop(1,"rgba(37,39,8,0)");
      c.fillStyle=g;c.fillRect(-1,-1,2,2);
      c.restore();
    }
    function spark(x,y,heart=false){
      for(let i=0;i<(reduced.matches?1:8);i++){
        const r=(i+.5)*Math.PI/4;
        particles.push({x,y,vx:Math.cos(r)*125,vy:Math.sin(r)*105-140,t:0,heart});
      }
      particles=particles.slice(-48);
    }
    function decorate(row){
      const site=sites[row];
      const b=items[row*3+selected[row]],w=site.w,h=w*b[3]/b[2];
      shadow(site.x,site.y-10,w*.59);
      if(furniture.naturalWidth)c.drawImage(furniture,...b,site.x-w/2,site.y-h,w,h);
    }
    function pet(d){
      d.jump=.5;
      spark(d.x,d.y-(pics?looks[d.id].h+34:208),true);
      play(620+d.id*55);
    }
    function toss(x,y,number,gold){
      y=clamp(y,733,1150);
      x=clamp(x,y>838?330:95,902);
      ball={x,y,number,gold,t:0,caught:false};
      // Keep the fetcher on the open side of the landing point.
      const side=x>535?-1:1;
      front.tx=x+side*72;front.ty=y+12;front.rest=0;
      front.facing=-side;
      play(430);
    }
    function drawBall(){
      const b=ball;
      const t=reduced.matches?1:Math.min(1,b.t/.55);
      const x=b.carry?front.x+front.facing*87:510+(b.x-510)*t;
      const y=b.carry?front.y-46:1220+(b.y-1220)*t;
      const height=reduced.matches||b.carry?0:4*t*(1-t)*235+(b.t>.55?Math.abs(Math.sin((b.t-.55)*15))*Math.max(0,1.0-b.t)*120:0);
      shadow(x,y,62-height*.12);
      c.save();c.translate(x,y-height-43);
      const g=c.createRadialGradient(-17,-24,1,-5,-10,59);
      g.addColorStop(0,"white");g.addColorStop(.34,b.gold?"#fff68a":"#ff9372");
      g.addColorStop(.73,b.gold?"#ffb817":"#ff4159");g.addColorStop(1,b.gold?"#c06304":"#921a53");
      c.fillStyle=g;c.beginPath();c.arc(0,0,45,0,Math.PI*2);c.fill();
      c.lineWidth=4;c.strokeStyle="#fff4bc";c.stroke();
      c.fillStyle=b.gold?"#713601":"white";c.font="bold 42px PlayNunito, PlayRound, Fredoka, sans-serif";
      c.textAlign="center"; c.textBaseline="middle";
      c.fillText(b.number??"★",0,3,79);c.restore();
    }
    function update(d,dt){
      if (d.jump>0)d.jump-=dt;
      const dx=d.tx-d.x,dy=d.ty-d.y,dist=Math.hypot(dx,dy);
      d.walk=dist>.001;
      if(d.walk){
        const step=reduced.matches||dist<2?1:Math.min(1,dt*(d===front&&ball?710:270)/dist);
        d.x+=dx*step;d.y+=dy*step;
        if(Math.abs(dx)>1)d.facing=dx<0?-1:1;
      }else if(d===front&&ball){
        if(!ball.caught&&ball.t>.57){
          ball.caught=true;ball.end=ball.t+.46;d.facing=ball.x>d.x?1:-1;
          pet(d);
        }
        if(ball.t>ball.end&&!ball.carry){
          ball.carry=true;d.tx=d.homeX;d.ty=d.homeY;
        }else if(ball.carry){
          ball=null;d.rest=2;d.facing=1;
          window.ZGrowth?.care?.(d.id,"fetch");
        }
      }else if(!reduced.matches&&(d.rest-=dt)<0){
        const away=Math.abs(d.x-d.homeX)>2;
        d.tx=d.homeX+(away?0:(d.x<500?-1:1)*(-80+Math.random()*140));
        d.ty=d.homeY+(away?0:Math.random()*48-24);
        d.rest=3+Math.random()*4;
      }
    }
    function drawPup(d){
      const l=looks[d.id],still=reduced.matches,running=d.walk&&!still;
      // Run art replaces the walk pose once it has loaded; a missing pet picture falls back to idle.
      const sprint=running&&!(d.jump>0)&&l.run&&runs[l.run[0]].naturalWidth?l.run:null;
      const want=d.jump>0?l.pet:running?l.walk:l.idle;
      const p=sprint||(pics[want[0]]?want:l.idle),im=sprint?runs[p[0]]:pics[p[0]];
      const h=l.h*p[1]*(1+(d.y-940)/1800),w=h*im.naturalWidth/im.naturalHeight;
      const phase=elapsed*l.rate+d.id;
      const lift=still?0:d.jump>0?Math.sin(d.jump*Math.PI*2)*l.h*l.hop:running?Math.abs(Math.cos(phase))*l.h*.05:0;
      // Draw-only nudge: beside the front furniture, slide right so it never covers the paws.
      const g=sites[2],edge=g.x+g.w*.5+w*.34;
      const x=d.x+clamp((d.y-(g.y-g.w*.8))/60,0,1)*Math.max(0,edge-d.x);
      shadow(x,d.y-2,w*.5*(1-lift/(l.h*2)));
      c.save();c.translate(x,d.y-lift);c.scale(d.facing*(sprint?sprint[2]:1),1);
      if(running)c.rotate(Math.sin(phase)*.035);
      c.drawImage(im,-w/2,-h*.985,w,h);
      c.restore();
    }
    function drawDog(d){
      if(pics)return drawPup(d);
      const running=d.walk&&!reduced.matches;
      const phase=elapsed*13+d.id;
      const b=poses[running?(Math.sin(phase)>0?1:2):0][d.id];
      const size=(d===front?240:192)*(1+(d.y-940)/1800);
      const w=running?size*1.06:size*b[2]/b[3];
      const h=running?w*b[3]/b[2]:size;
      const lift=reduced.matches?0:d.jump>0?Math.sin(d.jump*Math.PI*2)*57:running?Math.abs(Math.cos(phase))*14:0;
      shadow(d.x,d.y-2,size*.57);
      c.save();c.translate(d.x,d.y-lift);c.scale(d.facing,1);
      c.drawImage(pups,...b,-w/2,-h,w,h);
      c.restore();
    }
    function render(){
      c.clearRect(0,0,1001,1251);
      decorate(0);decorate(1);
      for(const d of dogs.slice().sort((a,b)=>a.y-b.y))drawDog(d);
      decorate(2);
      if(ball)drawBall();
      c.save();c.textAlign="center";
      for(const p of particles){
        c.globalAlpha=Math.min(1,(.83-p.t)*3);
        c.font="bold 46px PlayNunito, PlayRound, sans-serif";c.lineWidth=6;c.strokeStyle="white";c.fillStyle=p.heart?"#f03f70":"#ffc300";
        mark(p.heart,p.x,p.y-16,38);
      }
      c.restore();
    }
    // 12-18 hearts and sparkles are drawn as shapes, so they look the same on every phone and need no symbol font
    function mark(heart,x,y,s){   // x,y = centre, s = size; uses the current fill, stroke and line width
     c.beginPath();
     if(heart){c.moveTo(x,y+s*.62);c.bezierCurveTo(x-s*.95,y-s*.02,x-s*.48,y-s*.8,x,y-s*.28);c.bezierCurveTo(x+s*.48,y-s*.8,x+s*.95,y-s*.02,x,y+s*.62);}
     else{const r=s*.46,q=s*.08;c.moveTo(x,y-r);c.quadraticCurveTo(x+q,y-q,x+r,y);c.quadraticCurveTo(x+q,y+q,x,y+r);c.quadraticCurveTo(x-q,y+q,x-r,y);c.quadraticCurveTo(x-q,y-q,x,y-r);}
     c.closePath();c.stroke();c.fill();
    }
    function tick(now){
      if(stopped)return;
      if(!previous||now-previous>30){
        const dt=previous?Math.min(.05,(now-previous)/1000):0;
        previous=now;elapsed+=dt;
        if(ball)ball.t+=dt;
        const dirty=ball||particles.length||dogs.some(d=>d.walk||d.x!==d.tx||d.y!==d.ty||d.jump>0);
        for(const d of dogs)update(d,dt);
        for(const p of particles){
          p.t+=dt;
          if(!reduced.matches){p.x+=dt*p.vx;p.y+=dt*p.vy;}
        }
        particles=particles.filter(p=>p.t<.83);
        if(dirty)render();
      }
      frame=requestAnimationFrame(tick);
    }
    function click(e){
      const r=el.getBoundingClientRect();
      const x=(e.clientX-r.left)*1000/r.width,y=(e.clientY-r.top)*1250/r.height;
      const dog=dogs.slice().sort((a,b)=>b.y-a.y).find(d=>Math.abs(x-d.x)<102&&y>d.y-(d===front?255:215)&&y<d.y+21);
      const site=sites.findIndex(s=>Math.abs(s.x-x)<s.w*.48&&y>s.y-s.w*.89&&y<s.y);
      if(dog)pet(dog);
      else if(site!==-1)changeTab(site);
      else changeTab(-1,x,y);
    }
    function key(e){
      if(e.key==="Enter"||e.key===" "){e.preventDefault();changeTab(-1,725,840);}
    }
    el.addEventListener("click",click);el.addEventListener("keydown",key);
    const observer=new ResizeObserver(resize);observer.observe(el);
    resize();frame=requestAnimationFrame(tick);
    return {toss,celebrate(i){const s=sites[i];spark(s.x,s.y-110);},stop(){
      stopped=true;cancelAnimationFrame(frame);observer.disconnect();
      furniture.removeEventListener("load",render);
      el.removeEventListener("click",click);el.removeEventListener("keydown",key);
    }};
  }
  window.VillageScene={start,ready,thumbnail,furniture,houses,sharedGL};
})();
