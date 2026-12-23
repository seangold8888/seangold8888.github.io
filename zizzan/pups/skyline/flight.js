// App-only presentation. The shared game owns input, progression and answer records.
(() => {
  "use strict";
  const ko = document.documentElement.lang === "ko";
  const TAU = Math.PI * 2;
  const type = 'PlayNunito, PlayRound, "Flight Round","Pretendard Variable",sans-serif';
  const image = (name, loaded) => {
    const img = new Image();
    img.decoding = "async";
    if (loaded) img.onload = () => loaded(img);
    img.src = "skyline/" + name + ".png";
    return img;
  };
  const ready = img => !!(img && img.complete && img.naturalWidth);
  const sheet = (w, h, paint) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    paint(x);
    return c;
  };
  const scenery = {};
  function preload() {
    const name = innerWidth > innerHeight * .9 ? "wide" : "coast";
    if (!scenery[name]) scenery[name] = image(name);
  }
  preload();
  addEventListener("resize", preload);
  let zoomed=false;
  if(window.visualViewport){
    const syncZoom=()=>{
      zoomed=window.visualViewport.scale>1.01;
      document.documentElement.classList.toggle("flight-zoomed",zoomed);
    };
    syncZoom();
    window.visualViewport.addEventListener("resize",syncZoom);
  }
  const pilots = {};
  // Split the artist's transparent 2x2 sheet once. Keep each canvas available to the closet.
  image("pilot", a => {
    const names = ["ronihero","olivehero","cheddarhero","doughhero"];
    const seam = Math.round(a.height * .481);
    names.forEach((name, i) => {
      const x = i % 2 * a.width / 2, y = i < 2 ? 0 : seam;
      const h = i < 2 ? seam : a.height - seam;
      pilots[name] = sheet(320, Math.round(640*h/a.width), c =>
        c.drawImage(a, x, y, a.width/2, h, 0, 0, c.canvas.width, c.canvas.height));
    });
  });
  // 12-22 the pilot flies at its real growth stage. Rows: baby, junior (no cape yet). Loaded only for a young pilot.
  const cubs = {}, pups = ["olivehero","doughhero","ronihero","cheddarhero"];
  let cubArt;
  function young(name) {
    const st = window.ZGrow?.stage(pups.indexOf(name)) ?? -1;
    if (st !== 0 && st !== 1) return;
    if (!cubArt) { cubArt = new Image(); cubArt.src = "skyline/cubs.webp"; }
    const key = name + st, col = ["ronihero","olivehero","cheddarhero","doughhero"].indexOf(name);
    if (!cubs[key] && ready(cubArt)) cubs[key] = sheet(320, 332, c => c.drawImage(cubArt, col*320, st*332, 320, 332, 0, 0, 320, 332));
    return cubs[key];
  }
  // 12-23 a sum the child missed on an earlier day comes back as a chick stuck in a cloud. Solving it frees the chick,
  // which then flies along until the end of this flight. Frames: stuck, free, wings up, wings down (176 px each).
  let chickArt, askedBack=false, freed=[];
  function chick(c,frame,x,y,size,flip) {
    if(!ready(chickArt))return;
    c.save();c.translate(x,y);if(flip)c.scale(-1,1);
    c.drawImage(chickArt,frame*176,0,176,176,-size/2,-size/2,size,size);c.restore();
  }
  function flock(c,p,w,calm) {
    const now=performance.now()/1000;
    freed.forEach((b,i)=>{
      const side=i%2?-1:1, dt=clamp(now-b.seen,0,.05), age=now-b.born;b.seen=now;
      // Beside the plane, a little behind; swaps sides near the edge so it is never cut off.
      const reach=66+Math.floor(i/2)*34, out=p.x+side*reach, tx=out<24||out>w-24?p.x-side*reach:out, ty=p.y+26+Math.floor(i/2)*26;
      if(calm){b.x=tx;b.y=ty;}
      else if(age>.7){const k=1-Math.exp(-dt*4);b.x+=(tx-b.x)*k;b.y+=(ty-b.y)*k;}
      const size=age<.7?44+40*Math.sin(Math.PI*clamp(age/.7,0,1)):44;
      const frame=age<.7?1:calm?2:2+(Math.floor(now*9+i)&1);
      chick(c,frame,b.x,b.y+(calm?0:Math.sin(now*4+i*2)*3),size,b.x>p.x);
    });
  }
  let crown;
  image("king", img => { crown = sheet(440,440,c => c.drawImage(img,0,0,440,440)); });
  const clamp = (x,l,h) => Math.max(l,Math.min(h,x));
  const grad = (g, colors) => {
    colors.forEach((c,i) => g.addColorStop(i/(colors.length-1),c));
    return g;
  };
  function disc(c,x,y,r,color) {
    c.beginPath(); c.arc(x,y,r,0,TAU); c.fillStyle=color; c.fill();
  }
  function rect(c,x,y,w,h,r,color) {
    c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=color; c.fill();
  }
  // 12-22 answers are glossy soap bubbles (the painted one from Pizza Defenders), tinted per state; plain discs until it loads.
  const orb = color => sheet(256,256,c=>{
    disc(c,128,128,122,"#fcd48b");disc(c,128,128,117,color);
  });
  const BALLS={blue:["#153743","#a9e6ff"],purple:["#4d354d","#dcc2ff"],red:["#853521","#ffb3a3"]}, balls={};
  let glass=false;
  for(const k in BALLS)balls[k]=orb(BALLS[k][0]);
  { const img=new Image();
    img.onload=()=>{
      for(const k in BALLS)balls[k]=sheet(256,256,c=>{
        c.drawImage(img,0,0,256,256);
        c.globalCompositeOperation="multiply";c.fillStyle=BALLS[k][1];c.fillRect(0,0,256,256);
        c.globalCompositeOperation="destination-in";c.drawImage(img,0,0,256,256);
      });
      glass=true;
    };
    img.src="skyline/bubble.webp"; }
  let pilotAt=null;
  function plaque(c,cx,y,w,h,green=false){
    const left=cx-w/2;
    rect(c,left,y,w,h,13,"#f4dfb8");
    rect(c,left+1.5,y+1.5,w-3,h-3,12,green?"#164a43":"#102931f5");
  }
  function label(c,txt,x,y,size,maxW,color="#fffdf2") {
    c.font = "700 " + size + "px " + type;
    c.textAlign="center"; c.textBaseline="middle";
    c.fillStyle="#040f40"; c.fillText(txt,x,y+2,maxW);
    c.fillStyle=color; c.fillText(txt,x,y,maxW);
  }
  let prize, chain = 0, studying = false;
const studio=new Image(), horizon=new Image();
  studio.src="../quest/studio.png";horizon.src="../quest/islands.png";
  // Separate world, middle and cloud planes. Only the scenery camera moves.
  function voyage(c,w,h,pan,scroll,calm,focus){
    if(!horizon.naturalWidth||focus)return;
    c.save();
    const phase=calm?0:scroll;
    const m=Math.min(w,h*.58);
    const V=(phase*.00051+.31)%1;
    const sail=m*(.051+.117*V);
    c.globalAlpha=.92;
    c.drawImage(horizon,848,842,370,400,w*.5-m*(.22+pan*.032)+m*.053*Math.sin(V*5),h*(.15+.92*V),sail*.925,sail);
    const D=(phase*.00037+.12)%1;
    const balloon=m*(.144+.173*D);
    const x=w*.5+m*(.402-.128*pan+.042*Math.cos(D*10));
    if(!window.ZDepth?.airborne)c.drawImage(horizon,459,833,330,410,x-balloon*.402,h*(D*1.4-.05)-balloon/2,balloon*.805,balloon);
    for(let j=0;j<6;j++){
      const f=(phase*(j%2?.00056:.00089)+j*.364+.187)%1;
      const size=m*(.334+.194*f);
      const ax=(j%2?1:-1)*(.438+.094*Math.sin(j+f*5));
      const cx=w/2+m*(ax-pan*f*.152);
      c.globalAlpha=.69*f+.134;
      c.drawImage(horizon,0,883,416,277,cx-size*.5,h*(f*1.41-.166),size,size*.666);
    }
    c.restore();
  }
  let glowArt, jetArt, vapourArt, lean=0, leanV=0, seen=0;
  // The body is the collision reference. Wing tips and vapour are cosmetic.
  function skyrider(c,w,time,tilt,calm,focus){
    if(!studio.naturalWidth)return;
    const bank=clamp(tilt||0,-1,1), i=focus?7:Math.round(3+(calm?0:bank*3));
    const width=w*1.27;
    c.save();c.translate(0,w*.04);
    if(!calm)c.rotate(bank*.116);
    if(!focus){
      // Pre-rendered vapour, sheared toward the turn; the outer wing trails longer.
      vapourArt||=sheet(32,96,x=>{
        x.fillStyle=grad(x.createLinearGradient(0,0,0,96),["#fffeca","#59edffbb","#1379ff00"]);
        x.beginPath();x.moveTo(0,0);x.lineTo(32,0);
        x.quadraticCurveTo(26.8,45,16,96);x.quadraticCurveTo(5.2,45,0,0);x.fill();
      });
      for(const side of [-1,1]){
        const x=width*side*.218,y=width*.132;
        const len=width*(.26+(calm?0:Math.sin(time*21+side)*.027+Math.sin(time*33+side*2)*.012-side*bank*.035));
        c.save();c.transform(1,0,-bank*9/len,1,x,y);
        if(!calm)c.globalAlpha*=.86+.14*Math.sin(time*27+side);
        c.drawImage(vapourArt,-width*.034,0,width*.068,len);
        c.restore();
      }
    }
    c.drawImage(studio,i%2*720,Math.floor(i/2)*270,720,270,-width/2,-width*.1875,width,width*.375);
    c.restore();
  }

  function sea(c,w,h,steer,scroll,calm,focus) {
    if(window.ZDepth?.landscape(c,w,h,0,calm||focus?0:steer-.5))return true;
    const wide = w > h*.9, img = scenery[wide ? "wide" : "coast"];
    if (!ready(img)) return false;
    const pan = calm || focus ? 0 : clamp(steer-.5,-.5,.5);
    const extra = Math.max(4,w*.03), dw=w+2*extra, dh=h*1.045;
    c.drawImage(img,-extra-pan*extra,-h*.023+(calm||focus?0:Math.sin(scroll*.004)*h*.016),dw,dh);
    voyage(c,w,h,pan,scroll,calm,focus);
    if (calm || focus) return true;
    // A stationary horizon and near sparks moving faster than distant reflections.
    c.save(); c.fillStyle="#fff8d8";
    for (let i=0;i<29;i++) {
      const t=((i*.618+scroll*.00065)%1), depth=t*t;
      const x=(.5+Math.sin(i*122.3)*(.20+depth*.26)-pan*depth*.09)*w;
      const y=(.23+.77*depth)*h;
      c.globalAlpha=(.24+.21*Math.sin(scroll*.05+i*2))*Math.sin(t*Math.PI);
      c.fillRect(x,y,Math.max(2,(.002+.011*depth)*w),Math.max(1,h*.0013));
    }
    c.restore(); return true;
  }
  function king(c,x,y,w,hit) {
    if (!crown) return false;
    const size = hit ? w*1.035 : w;
    c.drawImage(crown,x-size/2,y-size/2,size,size);
    if (hit && w>50) {
      c.save(); c.globalCompositeOperation="lighter"; c.globalAlpha*=.28;
      c.drawImage(crown,x-size/2,y-size/2,size,size); c.restore();
    }
    return true;
  }
  function pilot(c,name,wear,demo,focus,time,calm,flash,tilt) {
    const cub=young(name), a=cub||pilots[name];
    if (!a) return false;
    const w=demo ? 123 : focus ? (innerHeight > innerWidth*1.65 ? 158:124) : 114, h=w*a.height/a.width;
    const left=-w/2, top=-h/2;
    { const m=c.getTransform(); pilotAt={x:m.e,y:m.f,r:w*.42*Math.hypot(m.a,m.b)}; }
    c.save();
    // Gradients are painted once into small sprites, never per frame.
    glowArt||=sheet(128,128,x=>{
      const g=x.createRadialGradient(64,64,25.8,64,64,64);
      g.addColorStop(0,"#fff8b999");g.addColorStop(1,"#fff8b900");
      disc(x,64,64,64,g);
    });
    jetArt||=[-1,1].map(side=>sheet(24,64,x=>{
      x.fillStyle=grad(x.createLinearGradient(0,0,0,64),["#fffbe9","#ffb62acd","#ffedd266","#ffffff00"]);
      x.beginPath();x.moveTo(7,0);x.lineTo(17,0);x.lineTo(15+side*6,64);x.lineTo(9+side*6,64);x.fill();
    }));
    // Cosmetic only: a damped spring lets the craft and the pup's weight trail each turn.
    // The parent transform (position, bank) and the collision body are untouched.
    const live=!calm&&!focus, bank=clamp(tilt||0,-1,1), dt=time-seen;
    seen=time;
    if(!live||!(dt>0&&dt<.1)){lean=bank;leanV=0;}
    else{leanV+=((bank-lean)*60-leanV*9)*dt;lean+=leanV*dt;}
    const slip=live?clamp(bank-lean,-1,1):0, load=Math.abs(slip);
    if(live)c.translate(0,Math.sin(time*2.3)*1.5+Math.sin(time*3.7+1)*.7);
    const r=w*.57;
    c.drawImage(glowArt,-r,-r,r*2,r*2);
    const seat=()=>{
      if(!live)return;
      const squash=.011*Math.sin(time*4.6)+.02*load;
      c.translate(-slip*w*.04,h*.1+load*w*.025+Math.sin(time*2.3-.7)*.9);
      c.rotate(-slip*.1);c.scale(1+squash,1-squash);
      c.translate(0,-h*.1);
    };
    const length=calm?44:56+7*Math.sin(time*17)+3*Math.sin(time*31+1)+load*16;
    c.save();seat();
    const fade=c.globalAlpha;
    for (const side of [-1,1]) {
      const x=(side*.066+(name==="olivehero" ? -.045 : .018))*w, y=h*.043;
      if(live)c.globalAlpha=fade*(.84+.16*Math.sin(time*23+side*2));
      c.drawImage(jetArt[side<0?0:1],x-12,y,24,length*(live?1-side*slip*.12:1));
    }
    c.restore();
    c.save();if(live)c.rotate(slip*.045);
    skyrider(c,w,time,tilt,calm,focus);
    c.restore();
    seat();
    if (wear) wear(c,a,left,top,w,h,"back",name);   // name (e.g. "ronihero") = which pup's outfit
    c.drawImage(a,left,top,w,h);
    if (flash>0) {
      c.save(); c.globalCompositeOperation="lighter"; c.globalAlpha=Math.min(.65,flash*3);
      c.drawImage(a,left,top,w,h); c.restore();
    }
    if (wear) wear(c,a,left,top,w,h,"front",name);
    c.restore(); return true;
  }
  // Size the text on a new question or a resize, outside the animation loop.
  const measure=document.createElement("canvas").getContext("2d");
  function linesFor(text,size,width){
    measure.font="700 "+size+"px "+type;
    const lines=[];
    let line="";
    for(const word of text.trim().split(/\s+/)){
      const next=line?line+" "+word:word;
      if(line && measure.measureText(next).width>width){lines.push(line);line=word;}
      else line=next;
    }
    if(line)lines.push(line);
    // A short last word is easier to read with its neighbours.
    const i=lines.length-1;
    if (i>0 && measure.measureText(lines[i]).width<width*.4) {
      for (let j=lines[i-1].lastIndexOf(" "); j>0; j=lines[i-1].lastIndexOf(" ")) {
        const tail=lines[i-1].slice(j+1)+" "+lines[i];
        if (measure.measureText(tail).width>=measure.measureText(lines[i-1]).width) break;
        lines[i-1]=lines[i-1].slice(0,j); lines[i]=tail;
      }
    }
    return lines;
  }
  let untimed=false;
  document.addEventListener("DOMContentLoaded",()=>{
    const controls=[];
    for(const panel of ["start","pause"]){
      const b=document.createElement("button");
      b.type="button";
      b.className="flightPace";
      b.textContent=ko?"천천히 풀기":"No timer";
      b.setAttribute("aria-description",ko?"문제가 넘어가지 않아요. 멈춘 방울을 누르거나 숫자 키로 골라요.":
        "The question stays on screen. Tap a stationary bubble or use keys 1, 2 and 3.");
      b.setAttribute("aria-pressed","false");
      controls.push(b);
      b.addEventListener("click",()=>{
        untimed=!untimed;
        for(const control of controls)control.setAttribute("aria-pressed",String(untimed));
      });
      if(panel==="start")document.getElementById("goals").prepend(b);
      else document.getElementById("pauseTitle").after(b);
    }
  },{once:true});
  function layout(g,w,h,hud,boss) {
    g.still=!!g.activate&&(untimed||zoomed);
    const compact=h<600, scale=innerHeight/h, numeric=/^[0-9 ?=+×÷−.,()*/-]+$/.test(g.text);
    const pw=Math.min(w-26,Math.max(490,Math.ceil(340/scale)));
    const font=numeric?(compact?38:44):Math.max(Math.ceil(14/scale),g.text.length>19?19:25);
    g.lines=numeric?[g.text]:linesFor(g.text,font,pw-(g.p.review&&(w-pw)/2<=84?104:28));   // room for the chick on the corner
    if(!g.tip&&!g.p.review)g.tip=window.ZPlacement?.cue(g.p.track,g.text);
    const keyHint=matchMedia("(pointer:fine)").matches;   // the main pointer: a touch screen with a mouse near it is still tapped
    const choose=keyHint ? (ko?"왼쪽부터 1, 2, 3 키로 골라요":"Keys 1, 2, 3 from left to right") :
      g.still?(ko?"천천히 방울을 눌러요":"Tap a bubble when ready"):
      (ko?"정답을 누르거나 날아가요":"Tap or fly to the answer");
    if(g.p.review&&!chickArt){chickArt=new Image();chickArt.src="skyline/chick.webp";}
    const tip=g.tip || (g.p.review && g.first ? (ko?"지난번에 어려웠던 문제! 맞히면 새를 구해요":"A tricky one from last time! Solve it to free the chick") : g.ult ? (ko?"슈퍼 도전":"Super challenge") :
      g.first ? choose : (ko?"다른 방울을 골라요":"Try another bubble"));
    const small=Math.max(w<400?16:18,Math.ceil(13/scale)), tips=linesFor(tip,small,pw-26);
    const art=g.art?Math.min(compact?56:104,h*.14):0;   // a wrong pick opens the same picture as the other games
    const header=10+(small+2)*tips.length, line=font+4, ph=header+line*g.lines.length+(g.pic?44:0)+(art?art+10:0)+7;
    const r=g.radius=Math.min(46,w*.124);
    // Leave room for the local replay control when it cannot sit beside the panel.
    const readGap=!numeric && (innerWidth-pw*scale)/2<56?58/scale:0;
    const minTop=hud+Math.max(compact?16:46,readGap);
    const ideal=boss?hud+196:minTop+(compact?0:Math.min(42,h*.042));
    const top=clamp(ideal,minTop,Math.max(minTop,h*.8-ph-r-132));
    document.body.style.setProperty("--flight-read-y", Math.ceil(Math.max(hud*scale+4,top*scale-54))+"px");
    g.panel={w,h,hud,boss,top,pw,ph,font,line,header,small,tips,art};
    g.startY=top+ph+17+r;
    g.qy=g.startY+r;
  }
  let seenRow, seenPanel, defaultLabel;
  let answers, answerGate;
  function holdAnswers(g) {
    if(!g.activate)return false;
    // A pause can change the pace mid-question. Keep the same row, misses and rewards.
    if(g.still!==(untimed||zoomed)&&g.panel){
      const {w,h,hud,boss}=g.panel;
      layout(g,w,h,hud,boss);
      g.resetSteering();
      for(const d of g.row)d.y=g.startY;
    }
    return g.still||(!g.steered&&!!answers?.contains(document.activeElement));
  }
  function syncAnswers(g,clue) {
    if(answerGate!==g){
      answers?.remove();
      answers=null;
      answerGate=g;
    }
    if(!answers){
      answers=document.createElement("div");
      answers.id="flightAnswers";
      answers.setAttribute("role","group");
      document.getElementById("flightBoard").appendChild(answers);
    }
    answers.setAttribute("aria-label",clue);
    const scale=innerHeight/g.panel.h;
    const size=Math.max(44,Math.round(2*g.radius*scale));
    let moveFocus=false;
    g.row.forEach((d,i)=>{
      let b=answers.children[i];
      if(!b){
        b=document.createElement("button");
        b.type="button";
        b.setAttribute("aria-keyshortcuts",String(i+1));
        // Touch and mouse gestures are handled by the board, including drags.
        b.addEventListener("click",e=>{if(e.detail===0)g.activate(g.row[i]);});
        b.addEventListener("focus",()=>{
          g.resetSteering();
          for(const option of g.row)option.y=g.startY;
          alignAnswers(g);
        });
        b.addEventListener("keydown",e=>{
          if((e.key==="Enter"||e.key===" ")&&(e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey))e.preventDefault();
          // While choosing an answer, moving focus must not also steer the plane.
          if(!/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|[wasd])$/i.test(e.key))return;
          e.stopPropagation();
          if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
          e.preventDefault();
          if(e.repeat)return;
          const choices=[...answers.querySelectorAll("button:enabled")];
          const step=/^(ArrowLeft|ArrowUp|[wa])$/i.test(e.key)?-1:1;
          choices[(choices.indexOf(b)+step+choices.length)%choices.length]?.focus({preventScroll:true});
        });
        answers.appendChild(b);
      }
      if(d.dead&&document.activeElement===b)moveFocus=true;
      b.hidden=b.disabled=d.dead;
      b.setAttribute("aria-label",String(d.v));
      b.style.width=b.style.height=size+"px";
      b.style.left=innerWidth/2+(d.x-g.panel.w/2)*scale+"px";
    });
    if(moveFocus)answers.querySelector("button:enabled")?.focus({preventScroll:true});
  }
  function alignAnswers(g) {
    if(!answers)return;
    const first=g.row.find(d=>!d.dead);
    if(first)answers.style.transform="translateY("+(first.y*innerHeight/g.panel.h)+"px)";
  }
  function describe(g) {
    const sky=document.getElementById("sky");
    if (!sky) return;
    if (defaultLabel==null) defaultLabel=sky.getAttribute("aria-label")||"Pizza Top Pups";
    const options=g.row.map((d,i)=>d.dead?"":(i+1)+": "+d.v).filter(Boolean);
    const again=options.length<g.row.length ? (ko?"다시 골라요. ":"Try again. ") : "";
    const tip=g.panel.tips.join(" ").trim();
    const clue=tip&&!/[.!?…]$/.test(tip)?tip+".":tip;
    sky.setAttribute("aria-label",[g.text,again.trim(),clue,options.join(", ")].filter(Boolean).join(" "));
    sky.setAttribute("aria-keyshortcuts",g.row.map((d,i)=>d.dead?"":i+1).filter(Boolean).join(" "));
    sky.tabIndex=0;
    // WebKit remembers the now-hidden start button after the choices in DOM order.
    // Start the next Tab from the question, leaving any other active control alone.
    if(g.activate&&answerGate!==g&&document.hasFocus()&&document.activeElement===document.body)
      sky.focus({preventScroll:true});
    if(g.activate)syncAnswers(g,[g.text,again.trim(),clue].filter(Boolean).join(" "));
    seenRow=g.row;
    seenPanel=g.panel;
  }
  function clearQuestion() {
    const sky=document.getElementById("sky");
    if(sky && defaultLabel!=null) {
      sky.setAttribute("aria-label",defaultLabel);
      sky.removeAttribute("aria-keyshortcuts");
      sky.removeAttribute("tabindex");
    }
    answers?.remove(); answers=answerGate=null;
    seenRow=seenPanel=defaultLabel=null;
  }
  function question(c,g,w,picture,calm) {
    if (studying) {
      if (g.row!==seenRow || g.panel!==seenPanel) describe(g);
      alignAnswers(g);
    }
    const {top,pw,ph,font,line,header,small,tips,art}=g.panel,mid=w/2;
    c.save();
    plaque(c,mid,top,pw,ph);
    if(g.p.review){   // beside the panel where there is room, otherwise on its lower corner above the bubbles
      const side=(w-pw)/2>84, size=side?84:62, sway=calm?0:Math.sin(performance.now()*.003)*2;
      chick(c,0,side?mid-pw/2-size*.46:mid-pw/2+size*.42,side?top+ph/2+sway:top+ph-size*.12+sway,size);
    }
    tips.forEach((ln,i)=>label(c,ln,mid,top+9+(small+2)*(i+.5),small,pw-26,"#ffe68a"));
    g.lines.forEach((ln,i)=>label(c,ln,mid,top+header+line*(i+.5),font,pw-28));
    if (g.pic) picture(g.pic,mid,top+ph-28,pw-22);
    if (art && g.art.img.complete && g.art.img.naturalWidth) {
      const k=Math.min((pw-60)/g.art.w,(art-12)/g.art.h), aw=g.art.w*k, ah=g.art.h*k;
      rect(c,mid-aw/2-10,top+ph-art-9,aw+20,art,10,"#fffaf0");
      c.drawImage(g.art.img,mid-aw/2,top+ph-9-art/2-ah/2,aw,ah);
    }
    for (const d of g.row) {
      c.save();
      const r=g.radius, y=d.y;
      if (d.dead) c.globalAlpha=.73;
      // The pup must stay visible: a bubble passing over it turns to clear glass.
      let near=0;
      if(glass&&pilotAt){
        const m=c.getTransform(), R=r*Math.hypot(m.a,m.b);
        const gap=Math.hypot(m.a*d.x+m.c*y+m.e-pilotAt.x,m.b*d.x+m.d*y+m.f-pilotAt.y);
        near=clamp((R+pilotAt.r-gap)/(R*.7),0,1);
      }
      const full=c.globalAlpha, bob=calm||g.still?1:1+.018*Math.sin(performance.now()*.004+d.x);
      c.globalAlpha=full*(1-.62*near);
      c.drawImage(balls[d.dead?"red":g.ult?"purple":"blue"],d.x-r*bob,y-r/bob,2*r*bob,2*r/bob);
      c.globalAlpha=full;
      if(glass){
        c.font="700 "+Math.round(r*.92)+"px "+type;c.textAlign="center";c.textBaseline="middle";
        c.lineJoin="round";c.lineWidth=Math.max(5,r*.17);c.strokeStyle="#fffdf2";const ny=y+2-near*r*.42; c.strokeText(String(d.v),d.x,ny,r*1.5);
        c.fillStyle="#0c2a4a";c.fillText(String(d.v),d.x,ny,r*1.5);
      }else label(c,String(d.v),d.x,y+1,Math.round(r*.87),r*1.52);
      if (d.dead) {
        disc(c,d.x+r*.68,y-r*.63,14,"#7c1929");
        label(c,"×",d.x+r*.68,y-r*.63,23,20);
      }
      c.restore();
    }
    c.restore();
  }
  function scene(c,w,h,g,hud,boss,sprite) {
    c.save();
    c.fillStyle=boss?"#111d542d":"#06155018";
    c.fillRect(0,0,w,h);
    if (boss) {
      const gap=g.panel.top-hud;
      if (gap>=54) sprite(boss,w/2,hud+gap/2,Math.min(gap-4,186));
      else if (w>650) sprite(boss,80,g.panel.top+32,96);
    }
    c.restore();
  }
  function retry(g,en,pick) {
    const plus=g.text.match(/^\s*(\d{2})\s*\+\s*(\d{2})\s*=\s*\?$/);
    const [a,b]=plus ? [Number(plus[1]),Number(plus[2])] : [0,0];
    if (plus && a+b===Number(g.p.answer)) {
      g.tip=(ko?"먼저 ":"Try ")+(a-a%10)+" + "+(b-b%10)+(ko?", 그다음 ":", then ")+a%10+" + "+b%10;
    } else {
      g.tip=ko ? (g.pic ? "점을 세어 보고 다시 골라요!" : "천천히 다시 골라요!")
        : g.pic ? "Count the dots. Try again!" : en?.explain?.(g.p) || "Try another bubble!";
    }
    const clue=window.ZMathHint?.(g.p,pick);
    const specific=clue && clue.tip!==window.ZMathHint(g.p)?.tip;
    const step=clue && !g.pic && (clue.line||clue.tip);
    // Keep the small dot picture, then preserve the same group roles as the quiz and review.
    const kind=g.p.type||g.p.raw?.type;
    const grouped=kind==="divFact" || (g.p.answer>10 && /^(mulFact|mulTens|mul21|mul22)$/.test(kind));
    const art=!g.pic && window.ZMathHint?.art?.(clue);
    // One picture at a time: the drawn dots replace the small text dots, or a child counts them twice.
    g.tip=(specific&&clue.tip)||(grouped&&step)||(art?step:window.ZPlacement?.picture(g.text))||step||g.tip;
    if(art && !g.art){
      g.art={...art,img:new Image()};
      g.art.img.src="data:image/svg+xml,"+encodeURIComponent(art.svg);
    }
    if(g.panel){
      const {w,h,hud,boss}=g.panel;
      layout(g,w,h,hud,boss);
      g.room=h+50-g.startY;
      // The disabled choice and its shortcut must disappear together, even before the next paint.
      describe(g);
    }
    g.retryTime=g.art?3.2:1.65;   // time to count the picture
    for (const d of g.row) d.y=g.startY;
  }
  function reward(g,d,charge) {
    chain=g.first ? chain+1 : 0;
    const bonus=chain>0 && chain%3===0 && !g.ult ? charge() : 0;
    const complete=/^[0-9 +×÷−*/()=?-]+$/.test(g.text) && /^[^?]*\?[^?]*$/.test(g.text) && /^[^=]*=[^=]*$/.test(g.text);   // "5 × ? = 150" too: the sign shows the whole sum
    // A word problem shows the sum behind it. Only a hint that really makes this answer is used.
    const h=!complete && window.ZMathHint?.(g.p) || {}, v=Number(d.v), f=h.frame;
    const [a,op,b]=h.base ? [h.base.a,h.base.op,h.base.b] : h.array ? [h.array.a,"×",h.array.b] : f?.mode==="add" ? [f.a,"+",f.b] : f?.mode==="sub" ? [f.a+f.b,"−",f.b] : [];
    const shown=op && (op==="+" ? a+b : op==="−" ? a-b : a*b)===v;
    const msg=complete ? g.text.replace("?",String(d.v)) : shown ? a+" "+op+" "+b+" = "+v : (ko ? "정답  " : "Answer  ") + d.v;
    if(g.p.review&&freed.length<4){const now=performance.now()/1000;freed.push({x:d.x,y:d.y,born:now,seen:now});}
    prize={msg, age:0, boss:!!g.panel?.boss, x:d.x,y:d.y, first:g.first,bonus,chick:!!g.p.review};
  }
  function celebrate(c,w,h,hud,p,calm) {
    flock(c,p,w,calm);
    if (!prize) return;
    const {age:t,x,y,msg,first}=prize, a=Math.min(1,(1.5-t)*4);
    c.save(); c.globalAlpha=a;
    if (!calm && t<.68) {
      const f=t/.68;
      c.beginPath(); c.arc(p.x,p.y,30+f*85,0,TAU);c.strokeStyle="#fff4aa";c.lineWidth=6-5*f;
      c.globalAlpha=(1-f)*a; c.stroke(); c.globalAlpha=a;
      for(let i=0;i<18;i++) {
        const angle=i*TAU/18, r=(1-(1-f)**3)*(74+(i%4)*19);
        c.save(); c.translate(x+Math.cos(angle)*r,y+Math.sin(angle)*r+f*f*28);
        c.rotate(angle+t*7); c.globalAlpha=(1-f)*a;
        rect(c,-3,-7,6,14,3,["#ffe452","#75ffed","#fff9ed"][i%3]); c.restore();
      }
    }
    const top=prize.boss?hud+196:hud+Math.min(70,h*.105), pw=Math.min(w-30,Math.max(206,Math.min(370,msg.length*18+36)));
    plaque(c,w/2,top,pw,72,true);
    const title=prize.chick ? (ko?"새를 구했어요!":"You freed the chick!") : ko ? (prize.bonus ? chain+"연속! 슈퍼 +"+prize.bonus+"%" : first ? (chain>1 ? chain+"연속 정답!" : "정확해요!") : "해냈어요!")
      : prize.bonus ? chain+" in a row!  Super +"+prize.bonus+"%" : first ? (chain>1?chain+" in a row!":"Spot on!") : "You got it!";
    label(c,title,w/2,top+18,17,pw-20,"#ffe58a");
    label(c,msg,w/2,top+46,31,pw-22);
    c.restore();
  }
  window.ZizzanFlight = {hasClouds:()=>!!horizon.naturalWidth,sea,king,pilot,layout,question,holdAnswers,scene,retry,reward,celebrate,
    thinking(on){if(studying!==on){studying=on;document.body.classList.toggle("flight-thinking",on);if(!on)clearQuestion();}},
    rewarding(){return !!prize;},
    miss(){chain=0;},
    // Once per flight a due sum is asked for first, if there is one.
    recall(){const first=!askedBack;askedBack=true;return first;},
    chicks(){return freed.length;},
    reset(){prize=null;chain=0;askedBack=false;freed=[];},
    tick(dt){if (prize && (prize.age+=dt)>=1.5) prize=null;}
  };
})();
