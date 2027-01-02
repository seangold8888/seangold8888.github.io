(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const pack = window.ZPack;
  if (!pack || !window.ZZ_GAMES) return;
  const labels = ["Parade", "Pilot", "Defenders"];
  const cards = pack.games.map(id=>window.ZZ_GAMES.find(game=>game.id===id));
  const dialog = $("club");
  const trail = $("learningTrail");
  const buttons = $("clubPups");
  const levels = ["New friend","Explorer","Adventurer","Superstar"];
  let pals=window.ZZ_HOME_ICONS&&devicePixelRatio<=3&&!new URLSearchParams(location.search).has("hq")?new Image():null;
  function portrait(p) {
    return '<span aria-hidden="true" class="puppy puppy-'+p.id+(p.royal?' royal':'')+'"></span>';
  }
  function progress(now,max,label) {
    return '<progress max="'+max+'" value="'+Math.min(now,max)+'" aria-label="'+label+'"></progress>';
  }
  // 12-17 once the kid has adopted a pup (ZMyPup), only adopted pups can be the practice buddy; the others are
  // village friends. Before the first adoption every buddy stays open, as before.
  const myPup = () => { const m=window.ZMyPup; return m && m.has() ? m : null; };
  let syncing=false;
  function sync() {   // the buddy follows the kid's own pup
    const m=myPup();
    if (!m || syncing || pack.read().id===m.current()) return;
    syncing=true;
    try { m.pick(m.current()); } finally { syncing=false; }
  }
  function renderHome(today) {
    sync();
    const focused=document.activeElement===$("clubOpen");
    const p=pack.read();
    const message=p.fresh ? (p.royal?"Royal card unlocked!":"New reward!") :
      (p.next ? (p.next-p.total)+" more to level up" : p.royal?"Royal buddy":p.badges+" of 3 badges");
    trail.innerHTML='<button type="button" id="clubOpen" aria-haspopup="dialog" aria-controls="club" aria-labelledby="clubHomeLabel" '+
      'aria-describedby="clubHomeBuddy clubHomeNext clubHomeToday" class="'+(p.fresh?'earned':'')+'">'+portrait(p)+
      '<span class="buddy-info"><b id="clubHomeBuddy">'+p.name+' <em>Lv '+p.level+'</em></b><span id="clubHomeNext">'+message+'</span>'+
      '<span class="buddy-today">'+progress(today,5,"Sums practised today")+'<small id="clubHomeToday">'+Math.min(5,today)+'/5 today</small></span></span>'+
      '<span id="clubHomeLabel" class="club-link">Pup Club <i aria-hidden="true">›</i></span></button>';
    // Roni and royal cards use their own art. The club dialog always uses the full sheet.
    if(pals&&!p.royal&&p.id!==2){
      if(!pals.src){
        pals.onerror=()=>{pals=null;$("clubOpen")?.querySelector(".puppy")?.style.removeProperty("background-image");};
        pals.src="pack/home-pals.webp";
      }
      $("clubOpen").querySelector(".puppy").style.backgroundImage='url("pack/home-pals.webp")';
    }
    if(focused)$("clubOpen").focus({preventScroll:true});
  }
  function renderClub() {
    sync();
    const p=pack.read(), mine=myPup();
    buttons.innerHTML=pack.names.map((name,id)=>{
      const member=pack.read(id), friend=mine && mine.adoption(id)!=="owned";
      return '<button type="button"'+(friend?' data-friend':' aria-pressed="'+(p.id===id)+'"')+' data-buddy="'+id+'">'+portrait(member)+
        '<b>'+name+'</b><small>'+(friend?'Friend':'Lv '+member.level)+'</small></button>';
    }).join("");
    const info = p.next ? p.total+" / "+p.next+" sums" : p.total+" sums";
    const title = p.royal ? "Royal "+p.name : p.name;
    const hint = p.royal ? "All badges earned!" : p.next ? "Every try counts." : "Collect all 3 badges.";
    $("buddyDetail").innerHTML=portrait(p)+'<div><b>'+title+'</b>'+
      '<span>Lv '+p.level+' · '+levels[p.level-1]+'</span>'+
      progress(p.total,p.next||30,"Pup level")+
      '<strong>'+info+'</strong><small>'+hint+'</small></div>';
    $("buddyDetail").classList.toggle("royal-card",p.royal);
    $("clubGames").innerHTML=p.scores.map((n,i)=>{
      const earned=n>=pack.goal,game=cards[i];
      const link = game && game.ready;
      const text=earned ? "Earned!" : n+" / "+pack.goal;
      return '<a class="club-game'+(earned?' collected':'')+'" '+(link?'href="'+game.href+'"':'aria-disabled="true"')+
        ' aria-label="'+labels[i]+' badge, '+text+(link?', play '+game.title:'')+'">'+
        '<span class="badge-picture" aria-hidden="true"><img src="'+(game?.cover?.full || "icon.png")+'" alt=""><i>'+(earned?'★':'▶')+'</i></span>'+
        '<b>'+labels[i]+'</b><small>'+text+'</small></a>';
    }).join("");
    $("clubNote").textContent=p.royal ? "Try another buddy whenever you like." : "Reach level 4 and collect all 3 badges for a royal card.";
    if (p.fresh) {
      $("buddyDetail").classList.remove("celebrate");
      void $("buddyDetail").offsetWidth;
      $("buddyDetail").classList.add("celebrate");
      pack.seen(p);
    }
  }
  function init(refresh,play) {
    trail.addEventListener("click",()=>{
      const celebrate=pack.read().fresh;
      renderClub();
      dialog.showModal();
      dialog.scrollTop=0;
      play(celebrate?950:620);
    });
    $("clubClose").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("close",()=>{
      refresh();
      // The native close event can arrive after the next Tab or another dialog opening.
      if (!dialog.open && (document.activeElement===document.body || dialog.contains(document.activeElement)))
        $("clubOpen").focus({preventScroll:true});
    });
    buttons.addEventListener("click",e=>{
      const choice=e.target.closest("[data-buddy]");
      if (!choice) return;
      const id=Number(choice.dataset.buddy), mine=myPup();
      if (mine && mine.adoption(id)!=="owned") { $("clubNote").textContent=pack.names[id]+" is a village friend. Say hi in Pup Village!"; return; }
      if (!(mine ? mine.pick(id) : pack.choose(id))) { $("clubNote").textContent="Can't save on this device."; return; }
      renderClub();
      buttons.children[id].focus({preventScroll:true});
      play(480+95*id);
    });
    function update() {
      if (document.hidden) return;
      // Refreshing the buddy and game lists replaces their focused buttons.
      const focused=document.activeElement;
      const buddy=buttons.contains(focused)?focused.dataset.buddy:null;
      const game=Array.from($("clubGames").children).indexOf(focused);
      refresh();
      if (dialog.open) {
        renderClub();
        if(buddy!=null)buttons.children[buddy]?.focus({preventScroll:true});
        if(game>=0)$("clubGames").children[game]?.focus({preventScroll:true});
      }
    }
    window.addEventListener("pageshow",update);
    document.addEventListener("visibilitychange",update);
    window.addEventListener("storage",e=>{if (!e.key || e.key.startsWith("zizzan:pack:")) update();});
  }
  window.ZClub={init,renderHome};
})();
