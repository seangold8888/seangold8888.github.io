(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const pack = window.ZPack;
  const labels = ["Parade", "Pilot", "Defenders"];
  const cards = pack.games.map(id=>window.ZZ_GAMES.find(game=>game.id===id));
  const dialog = $("club");
  const trail = $("learningTrail");
  const buttons = $("clubPups");
  const levels = ["New friend","Explorer","Adventurer","Superstar"];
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
    const p=pack.read();
    const message=p.fresh ? (p.royal?"Royal card unlocked!":"New reward!") :
      (p.next ? (p.next-p.total)+" more to level up" : p.royal?"Royal buddy":p.badges+" of 3 badges");
    trail.innerHTML='<button type="button" id="clubOpen" aria-haspopup="dialog" aria-controls="club" class="'+(p.fresh?'earned':'')+'">'+portrait(p)+
      '<span class="buddy-info"><b>'+p.name+' <em>Lv '+p.level+'</em></b><span>'+message+'</span>'+
      '<span class="buddy-today">'+progress(today,5,"Sums practised today")+'<small>'+Math.min(5,today)+'/5 today</small></span></span>'+
      '<span class="club-link">Pup Club <i aria-hidden="true">›</i></span></button>';
  }
  function renderClub() {
    sync();
    const p=pack.read(), mine=myPup();
    buttons.innerHTML=pack.names.map((name,id)=>{
      const member=pack.read(id), friend=mine && mine.adoption(id)!=="owned";
      return '<button type="button" aria-pressed="'+(p.id===id)+'"'+(friend?' aria-disabled="true"':'')+' data-buddy="'+id+'">'+portrait(member)+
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
      refresh(); $("clubOpen").focus({preventScroll:true});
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
      refresh();
      if (dialog.open) renderClub();
    }
    window.addEventListener("pageshow",update);
    document.addEventListener("visibilitychange",update);
    window.addEventListener("storage",e=>{if (!e.key || e.key.startsWith("zizzan:pack:")) update();});
  }
  window.ZClub={init,renderHome};
})();
