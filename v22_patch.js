
/* v22 experience polish: only the user's music as background, richer animations, loot beams, wildlife, interiors and clearer item comparison. */
(function(){
  const V22 = window.V22 || (window.V22 = {
    t:0,
    bossIntro:null,
    hitFlash:0,
    weatherPulse:0,
    wildlife:Array.from({length:18},(_,i)=>({
      type:i%5===0?'deer':i%3===0?'rabbit':i%4===0?'duck':'butterfly',
      x:160+(i*173)%1550,
      y:220+(i*97)%760,
      dir:i%2?1:-1,
      phase:Math.random()*6,
      map:i%4===0?'town':i%4===1?'forest':i%4===2?'marsh':'graveyard'
    }))
  });
  const safe = v => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  function idOf(raw){return raw && typeof raw==='object' ? (raw.id||raw.baseId||raw.name||'unknown') : String(raw)}
  function itOf(raw){const id=idOf(raw); return items[id] || (raw&&typeof raw==='object'?raw:null) || {id,name:id,type:'misc',rarity:'common',value:0}}

  // --- MUSIC FIX ---------------------------------------------------------
  // Only the user's uploaded song is used as background music. Ambient map tracks are stopped/disabled.
  const originalAudioStart = audio.start.bind(audio);
  audio.start = function(){
    if(!this.ctx)this.ctx=new (window.AudioContext||window.webkitAudioContext)();
    if(this.ctx.state==='suspended')this.ctx.resume();
    try{ if(this.ambient){this.ambient.pause(); this.ambient.currentTime=0;} }catch(e){}
    this.ambient=null; this.ambientMap=null;
    if(!this.music){
      this.music = new Audio('assets/audio/Dark Sad Fantasy Music Royalty Free Labyrinth Of Lost Dreams.mp3');
      this.music.loop = true;
      this.music.volume = this.musicVol;
    }
    if(!this.swing){this.swing=new Audio('assets/audio/swing.wav');this.swing.preload='auto';this.swing.volume=this.sfxVol;}
    ['hit','crit','death','levelup','quest','gold','chest','door','potion','shop','gate','boss','footstep','npcstep','monster_attack','skeleton_attack','wolf_attack','brute_attack','void_attack','boss_roar','inventory_hover','ui_click','menu_open','save','death_skel','death_wolf','death_brute','death_void'].forEach(n=>{if(!this.sounds[n]){let a=new Audio('assets/audio/'+n+'.wav');a.preload='auto';a.volume=this.sfxVol;this.sounds[n]=a;}});
    this.music.play().catch(()=>toast('Click again to enable music'));
  };
  audio.playAmbient = function(){ try{ if(this.ambient){this.ambient.pause(); this.ambient.currentTime=0;} }catch(e){} this.ambient=null; this.ambientMap=null; };
  const oldSetMusic = audio.setMusicVolume.bind(audio);
  audio.setMusicVolume = function(v){ oldSetMusic(v); if(this.ambient){this.ambient.pause(); this.ambient=null;} if(this.music)this.music.volume=this.musicVol; };
  updateDynamicAudio = function(dt){
    if(!audio.music)return;
    // Keep the same song in every room/map. Only a tiny volume lift in combat, no alternate music layers.
    const bossNear=enemies.some(e=>e.type==='boss'&&dist(e,player)<720);
    const combatNear=enemies.some(e=>dist(e,player)<330);
    audio.music.playbackRate += (1-audio.music.playbackRate)*Math.min(1,dt*2.5);
    const targetVol=audio.musicVol*(bossNear?1:combatNear?.92:.76);
    audio.music.volume += (targetVol-audio.music.volume)*Math.min(1,dt*2);
  };

  // --- QUEST / LEVEL / BOSS PRESENTATION --------------------------------
  const oldBanner = banner;
  banner = function(title,sub=''){
    oldBanner(title,sub);
    const important=/QUEST|COMPLETE|DEFEATED|DESTROYED|LEVEL|BOSS|PHASE|ARENA|TREASURE/i.test(title);
    if(important){ V22.bigBanner={title,sub,life:3.2,max:3.2}; }
  };

  const oldSpawnEnemies = spawnEnemies;
  spawnEnemies = function(){
    oldSpawnEnemies();
    const boss=enemies.find(e=>e.type==='boss');
    if(boss){ V22.bossIntro={name:boss.name||'Boss',life:2.8,max:2.8}; audio.play('boss_roar'); }
  };

  const oldHurtPlayer = hurtPlayer;
  hurtPlayer = function(n){
    V22.hitFlash=.22;
    const attacker=enemies.filter(e=>dist(e,player)<70).sort((a,b)=>dist(a,player)-dist(b,player))[0];
    if(attacker){ attacker.attackFx=.35; attacker.attackKind=attacker.type; }
    oldHurtPlayer(n);
  };

  const oldDamageEnemy = damageEnemy;
  damageEnemy = function(e,dmg){
    oldDamageEnemy(e,dmg);
    if(e && e.hp>0){ e.recoilFx=.18; }
  };

  const oldKillEnemy = killEnemy;
  killEnemy = function(e){
    oldKillEnemy(e);
    // make every drop feel rewarding with a small rising sparkle burst
    drops.slice(-2).forEach(d=>{d.beamT=999;});
  };

  // --- ITEM COMPARISON + PREVIEW ----------------------------------------
  function equippedFor(it){
    if(!it)return null;
    if(it.type==='weapon') return items[player.gear.weapon||'']||null;
    if(it.type==='armor'){
      let slot=(it.id||'').includes('helm')?'helmet':(it.id||'').includes('boots')?'boots':(it.id||'').includes('shield')?'shield':(it.id||'').includes('ring')?'ring':'armor';
      return items[player.gear[slot]||'']||null;
    }
    return null;
  }
  function comparisonHtml(it){
    const curIt=equippedFor(it); if(!curIt)return '<div class="hintLine">No equipped item in this slot.</div>';
    const nd=it.dmg||0, cd=curIt.dmg||0, na=it.armor||0, ca=curIt.armor||0;
    let lines=[];
    if(nd||cd) lines.push(`Damage: ${cd} → ${nd} <b class="${nd>=cd?'rare':'common'}">${nd-cd>=0?'+':''}${nd-cd}</b>`);
    if(na||ca) lines.push(`Armor: ${ca} → ${na} <b class="${na>=ca?'rare':'common'}">${na-ca>=0?'+':''}${na-ca}</b>`);
    return `<div class="itemCompare"><b>Compared to equipped</b><br>${lines.join('<br>')||'Different item type.'}</div>`;
  }
  const drawPreviewModel = window.previewItem;
  previewItem = function(id){
    const box=document.getElementById('itemPreview');
    if(!box)return;
    const it=itOf(id), rarity=it.rarity||'common';
    const c=(typeof itemPreviewColors==='function')?itemPreviewColors(id):['#b9b4a1','#6b3e22','#fff0b4'];
    box.innerHTML=`<div class="previewTitle"><b class="${safe(rarity)}">${safe(it.name||id)}</b><small>${safe((typeof statLine==='function'?statLine(it):it.type||'item'))}</small></div><canvas id="itemPreviewCanvas" width="132" height="112"></canvas>${comparisonHtml(it)}<div class="hintLine">Click Equip/Use on the right to use this item.</div>`;
    const cv=document.getElementById('itemPreviewCanvas'), g=cv.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,132,112);
    g.fillStyle='rgba(0,0,0,.28)';g.fillRect(20,94,92,9);
    if(it.type==='weapon'){
      g.save();g.translate(66,61);g.rotate(-0.75);g.fillStyle=c[1];g.fillRect(-9,25,18,9);g.fillStyle=c[0];g.fillRect(-4,-43,9,68);g.fillStyle=c[2];g.fillRect(-8,-48,16,9); if(id==='axe'||String(id).includes('axe')){g.fillStyle=c[2];g.fillRect(5,-36,25,27);g.fillRect(-30,-36,25,27);} g.restore();
      g.strokeStyle=['shadowblade','obsidianblade','eclipse','soulfang','voidreaver'].includes(id)?'rgba(180,220,255,.7)':'rgba(255,230,150,.45)';g.lineWidth=3;g.beginPath();g.arc(66,61,40,0,Math.PI*2);g.stroke();
    }else if(it.type==='armor'){
      g.fillStyle=c[1];g.fillRect(48,30,37,50);g.fillStyle=c[0];g.fillRect(42,37,11,35);g.fillRect(79,37,11,35);g.fillStyle=c[2];g.fillRect(52,35,29,4);g.fillRect(54,51,24,4); if(String(id).includes('helm')||id==='crown'){g.fillStyle=c[0];g.fillRect(49,15,34,13);} if(String(id).includes('shield')||id==='royalshield'){g.fillStyle='#7a552b';g.fillRect(28,41,18,35);g.strokeStyle='#d6a85a';g.strokeRect(28,41,18,35);} if(String(id).includes('ring')||id==='emberring'){g.strokeStyle='#ff9b35';g.lineWidth=3;g.beginPath();g.arc(101,58,12,0,Math.PI*2);g.stroke();}
    }else{
      const isMat=it.type==='material'; g.fillStyle=isMat?'#70d0ff':c[0];g.fillRect(54,36,27,41);g.fillStyle=c[2];g.fillRect(58,29,18,9);g.strokeStyle=c[1];g.lineWidth=3;g.strokeRect(54,36,27,41);
    }
  };
  window.previewItem=previewItem;

  // --- DRAW HELPERS ------------------------------------------------------
  function drawLootBeams(){
    drops.forEach(d=>{
      const it=itOf(d.id), r=it.rarity||d.rarity||'common';
      const col={rare:'80,180,255',epic:'185,90,255',legendary:'255,205,70',mythic:'255,60,60',common:'230,220,170'}[r]||'230,220,170';
      const x=d.x-cam.x+7,y=d.y-cam.y+7, pulse=.65+Math.sin(worldTime*6+d.x*.01)*.25;
      if(r==='common')return;
      ctx.save();ctx.globalCompositeOperation='lighter';
      const g=ctx.createLinearGradient(x,y-95,x,y+12);g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(.4,`rgba(${col},${.24*pulse})`);g.addColorStop(1,`rgba(${col},${.55*pulse})`);
      ctx.fillStyle=g;ctx.fillRect(x-9,y-96,18,110);
      ctx.strokeStyle=`rgba(${col},.85)`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,15+Math.sin(worldTime*5)*3,0,Math.PI*2);ctx.stroke();
      ctx.restore();
    });
  }
  function drawIdleLife(){
    const breathe=Math.sin(worldTime*2.2)*1.5;
    ctx.save();ctx.globalCompositeOperation='lighter';
    // player subtle idle aura/shadow, no jumping character body
    if(!player.moving){ctx.fillStyle='rgba(255,235,175,.10)';ctx.beginPath();ctx.ellipse(player.x-cam.x+14,player.y-cam.y+33,23+breathe,7,0,0,Math.PI*2);ctx.fill();}
    (cur().npcs||[]).forEach(n=>{if(n.walking)return;ctx.fillStyle='rgba(255,226,160,.08)';ctx.beginPath();ctx.ellipse(n.x-cam.x+14,n.y-cam.y+41,18+Math.sin(worldTime*2+n.x)*1.5,5,0,0,Math.PI*2);ctx.fill();});
    ctx.restore();
  }
  function drawMonsterAttackFx(){
    enemies.forEach(e=>{
      e.attackFx=Math.max(0,(e.attackFx||0)-1/60); e.recoilFx=Math.max(0,(e.recoilFx||0)-1/60);
      if(e.attackFx>0){
        const sx=e.x-cam.x+e.w/2, sy=e.y-cam.y+e.h/2, a=Math.atan2(player.y-e.y,player.x-e.x);
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=e.type==='void'?'rgba(180,80,255,.75)':e.type==='brute'?'rgba(255,120,60,.75)':'rgba(255,230,170,.75)';ctx.lineWidth=5;
        if(e.type==='wolf'){ctx.beginPath();ctx.arc(sx+Math.cos(a)*18,sy+Math.sin(a)*18,24,0,Math.PI*2);ctx.stroke();}
        else if(e.type==='skel'||e.type==='knight'){ctx.beginPath();ctx.arc(sx,sy,34,a-.7,a+.7);ctx.stroke();}
        else if(e.type==='brute'){ctx.beginPath();ctx.arc(sx,sy+16,36*(e.attackFx/.35),0,Math.PI*2);ctx.stroke();}
        else {ctx.fillStyle='rgba(170,70,255,.35)';ctx.beginPath();ctx.arc(sx+Math.cos(a)*36,sy+Math.sin(a)*36,15,0,Math.PI*2);ctx.fill();}
        ctx.restore();
      }
    });
  }
  function drawWildlife(){
    const outdoor=!['marrisHouse','guildHall','tavern','playerHouse','home'].includes(map);
    if(!outdoor)return;
    V22.wildlife.forEach(w=>{
      if(w.map!==map && !(map==='town'&&w.map==='forest'))return;
      w.phase+=.015; w.x+=Math.sin(w.phase*.7)*.16*w.dir;
      const sx=w.x-cam.x, sy=w.y-cam.y;
      if(sx<-50||sy<-50||sx>C.width+50||sy>C.height+50)return;
      ctx.save();
      if(w.type==='deer'){ctx.fillStyle='#6b4a2f';ctx.fillRect(sx,sy,28,15);ctx.fillRect(sx+22,sy-11,12,13);ctx.fillStyle='#3a2415';ctx.fillRect(sx+27,sy-18,2,9);ctx.fillRect(sx+32,sy-18,2,9);ctx.fillRect(sx+4,sy+12,4,14);ctx.fillRect(sx+20,sy+12,4,14);} 
      else if(w.type==='rabbit'){ctx.fillStyle='#b8aa92';ctx.fillRect(sx,sy,18,10);ctx.fillRect(sx+13,sy-8,7,10);ctx.fillRect(sx+15,sy-18,3,11);ctx.fillRect(sx+20,sy-18,3,11);} 
      else if(w.type==='duck'){ctx.fillStyle='#425f34';ctx.fillRect(sx,sy,20,9);ctx.fillStyle='#d8b44c';ctx.fillRect(sx+17,sy-3,8,4);} 
      else {ctx.fillStyle='rgba(255,220,115,.75)';ctx.fillRect(sx,sy,3,3);ctx.fillRect(sx+5,sy+Math.sin(worldTime*12+w.phase)*4,3,3);} 
      ctx.restore();
    });
  }
  function drawInteriorDecor(){
    if(!['marrisHouse','guildHall','tavern','playerHouse','home'].includes(map))return;
    const objs = map==='tavern' ? [[205,155,'fire'],[310,320,'table'],[510,320,'table'],[660,520,'bar'],[180,540,'rug']] :
                 map==='guildHall' ? [[220,150,'banner'],[650,150,'banner'],[320,410,'table'],[610,480,'chest'],[465,620,'rug']] :
                 [[210,160,'bed'],[560,165,'shelf'],[310,420,'table'],[600,560,'fire'],[430,610,'rug']];
    objs.forEach(o=>{const x=o[0]-cam.x,y=o[1]-cam.y,t=o[2];
      if(t==='rug'){ctx.fillStyle='rgba(115,35,30,.85)';ctx.fillRect(x,y,150,55);ctx.strokeStyle='#d6a85a';ctx.strokeRect(x+4,y+4,142,47);} 
      if(t==='table'){ctx.fillStyle='#5b3518';ctx.fillRect(x,y,96,44);ctx.fillStyle='#2e1709';ctx.fillRect(x+8,y+8,80,28);ctx.fillStyle='#ffd36a';ctx.fillRect(x+20,y+12,8,12);} 
      if(t==='bed'){ctx.fillStyle='#4e2d16';ctx.fillRect(x,y,118,58);ctx.fillStyle='#7e2530';ctx.fillRect(x+12,y+8,94,38);ctx.fillStyle='#d8c6a0';ctx.fillRect(x+16,y+12,28,16);} 
      if(t==='shelf'){ctx.fillStyle='#5a3218';ctx.fillRect(x,y,38,100);for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#b24d36':'#d6a85a';ctx.fillRect(x+6,y+8+i*17,26,9);}} 
      if(t==='bar'){ctx.fillStyle='#5d3517';ctx.fillRect(x,y,170,42);ctx.fillStyle='#261306';ctx.fillRect(x+10,y+8,150,24);} 
      if(t==='banner'){ctx.fillStyle='#6b1d2e';ctx.fillRect(x,y,36,88);ctx.fillStyle='#d6a85a';ctx.fillRect(x+6,y+10,24,8);} 
      if(t==='chest'){ctx.fillStyle='#8b5a2b';ctx.fillRect(x,y,44,30);ctx.fillStyle='#d7b15e';ctx.fillRect(x+8,y+10,28,6);} 
      if(t==='fire'){const f=Math.sin(worldTime*12)*4;ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,120,40,.25)';ctx.beginPath();ctx.arc(x+24,y+24,46+f,0,Math.PI*2);ctx.fill();ctx.restore();ctx.fillStyle='#40200d';ctx.fillRect(x,y+38,52,10);ctx.fillStyle='#ff7a28';ctx.beginPath();ctx.ellipse(x+26,y+31,16,23,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffdf70';ctx.beginPath();ctx.ellipse(x+25,y+25,9,17,0,0,Math.PI*2);ctx.fill();}
    });
  }
  function drawWeatherOverhaul(){
    const outdoor=!['marrisHouse','guildHall','tavern','playerHouse','home'].includes(map);
    if(!outdoor)return;
    const season=Math.floor((worldTime/80)%4);
    if(season===1){ // autumn leaves
      for(let i=0;i<28;i++){const x=(i*67+worldTime*22)%C.width,y=(i*103+Math.sin(worldTime+i)*25)%C.height;ctx.fillStyle='rgba(210,110,35,.35)';ctx.fillRect(x,y,5,3);}
    } else if(season===2){ // winter snow
      for(let i=0;i<35;i++){const x=(i*89+Math.sin(worldTime+i)*18)%C.width,y=(i*61+worldTime*18)%C.height;ctx.fillStyle='rgba(230,240,255,.45)';ctx.fillRect(x,y,3,3);}
    } else if(season===3 && Math.sin(worldTime*.7)>.985){ // storm flash
      ctx.fillStyle='rgba(210,225,255,.22)';ctx.fillRect(0,0,C.width,C.height);
    }
  }
  function drawBigCinematics(){
    if(V22.bossIntro){V22.bossIntro.life-=1/60; const a=Math.max(0,Math.min(1,V22.bossIntro.life));ctx.save();ctx.globalAlpha=Math.min(1,a*1.4);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,C.height/2-58,C.width,116);ctx.textAlign='center';ctx.font='bold 42px Georgia';ctx.strokeStyle='#000';ctx.lineWidth=6;ctx.fillStyle='#ff6666';ctx.strokeText(V22.bossIntro.name.toUpperCase(),C.width/2,C.height/2+5);ctx.fillText(V22.bossIntro.name.toUpperCase(),C.width/2,C.height/2+5);ctx.font='16px Georgia';ctx.fillStyle='#ffd36a';ctx.fillText('Boss arena engaged',C.width/2,C.height/2+34);ctx.restore(); if(V22.bossIntro.life<=0)V22.bossIntro=null;}
    if(V22.bigBanner){V22.bigBanner.life-=1/60; const p=V22.bigBanner.life/V22.bigBanner.max;ctx.save();ctx.globalAlpha=Math.min(1,p*1.8);ctx.fillStyle='rgba(25,12,4,.82)';ctx.strokeStyle='#d6a85a';ctx.lineWidth=4;ctx.fillRect(C.width/2-310,125,620,86);ctx.strokeRect(C.width/2-310,125,620,86);ctx.textAlign='center';ctx.font='bold 30px Georgia';ctx.fillStyle='#ffd36a';ctx.fillText(V22.bigBanner.title,C.width/2,160);ctx.font='17px Georgia';ctx.fillStyle='#fff0c8';ctx.fillText(V22.bigBanner.sub||'',C.width/2,187);ctx.restore(); if(V22.bigBanner.life<=0)V22.bigBanner=null;}
    if(V22.hitFlash>0){V22.hitFlash-=1/60;ctx.fillStyle=`rgba(180,0,0,${V22.hitFlash*.38})`;ctx.fillRect(0,0,C.width,C.height);}
  }

  const oldDrawWorldFinal = drawWorld;
  drawWorld=function(){
    oldDrawWorldFinal();
    drawInteriorDecor();
    drawWildlife();
    drawIdleLife();
    drawLootBeams();
    drawMonsterAttackFx();
    drawWeatherOverhaul();
    drawBigCinematics();
  };

  // --- UPDATE HOOKS ------------------------------------------------------
  const oldUpdateFinal = update;
  update=function(dt){
    V22.t+=dt;
    oldUpdateFinal(dt);
    // stop any map ambient that older systems may restart
    if(audio.ambient){try{audio.ambient.pause();audio.ambient.currentTime=0;}catch(e){} audio.ambient=null;}
    // clearer monster telegraphs before attacks
    enemies.forEach(e=>{ if(dist(e,player)<64 && e.atk<.18){ e.attackFx=Math.max(e.attackFx||0,.18); } });
  };

  // Add small CSS classes used by the new comparison panel.
  const st=document.createElement('style');
  st.textContent=`
    .itemCompare{margin:8px 0;padding:7px;border:1px solid #76501f;background:rgba(0,0,0,.23);border-radius:5px;font-size:12px;line-height:1.45}
    .previewTitle{display:grid;gap:4px;margin-bottom:6px}.previewTitle small{color:#c9ad72}
  `;
  document.head.appendChild(st);

  // Make the README/version visible from console for debugging.
  console.log('Shadowreign v22 experience polish loaded: music fixed, animations, loot beams, wildlife, interiors, item comparison.');
})();
