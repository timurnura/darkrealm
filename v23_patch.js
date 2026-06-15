/* v23 game-feel expansion: dynamic lighting, quest guidance, stronger combat feedback, paperdoll gear, chest animations, tavern/forge life, traveling boss. */
(function(){
  if(window.__shadowreignV23Loaded)return; window.__shadowreignV23Loaded=true;
  const V23={t:0, chestFx:[], bigDrop:null, bossDeath:null, killChain:0, killChainT:0, comboPop:null, travelingBossT:55, travelingBoss:null, posSfxT:0, questPulse:0};
  function safe(fn){try{return fn()}catch(e){console.warn('v23 patch safe error',e);}}
  function rarityColor(r){return r==='mythic'?'#ff4040':r==='legendary'?'#ffd15c':r==='epic'?'#b56cff':r==='rare'?'#5fc4ff':'#e8d184'}
  function drawWorldText(txt,x,y,color='#fff',size=13){ctx.save();ctx.textAlign='center';ctx.font='bold '+size+'px Georgia';ctx.lineWidth=4;ctx.strokeStyle='#090502';ctx.fillStyle=color;ctx.strokeText(txt,x-cam.x,y-cam.y);ctx.fillText(txt,x-cam.x,y-cam.y);ctx.restore();}
  function currentQuest(){return quests[player.quest]||quests[quests.length-1];}
  function isQuestMonster(e){const q=currentQuest(); if(!q)return false; const title=(q.title||'').toLowerCase(); return (title.includes('wolf')&&e.type==='wolf')||(title.includes('gate lord')&&/gate lord/i.test(e.name||''))||(title.includes('death gate')&&map==='graveyard')||(title.includes('skeleton')&&e.type==='skel');}
  function addBurst(x,y,color,count=12,power=120){for(let i=0;i<count;i++)particles.push({x,y,vx:rnd(-power,power),vy:rnd(-power,power),s:rnd(2,6),c:color,life:rnd(.35,.9)});}

  // Keep only the user's music as background music; no ambient loops are allowed to continue.
  const oldPlayAmbient=audio.playAmbient.bind(audio);
  audio.playAmbient=function(){ if(this.ambient){try{this.ambient.pause();this.ambient.currentTime=0;}catch(e){} this.ambient=null;} };
  const oldAudioStart=audio.start.bind(audio);
  audio.start=function(){ oldAudioStart(); if(this.music){this.music.src=this.music.src && this.music.src.includes('background.mp3')?this.music.src:'assets/audio/background.mp3'; this.music.loop=true; this.music.volume=this.musicVol;} if(this.ambient){try{this.ambient.pause();this.ambient.currentTime=0;}catch(e){} this.ambient=null;} };

  // Chest opening animation handled before the older instant chest code.
  const oldClickDoorOrNpc=clickDoorOrNpc;
  clickDoorOrNpc=function(x,y){
    const world={x:x+cam.x,y:y+cam.y};
    const ch=(cur().chests||[]).find(c=>!c.open&&world.x>=c.x&&world.x<=c.x+34&&world.y>=c.y&&world.y<=c.y+24&&dist(player,c)<92);
    if(ch){
      if(['shadowVault','forestSecret'].includes(ch.id)&&!player.inv.includes('treasuremap'))return toast('A treasure map is needed to reveal this chest.'),true;
      ch.open=true; const id=ch.loot; player.inv.push(id); const it=items[id]||{name:id,rarity:'common'};
      V23.chestFx.push({x:ch.x+17,y:ch.y+12,life:1.3,max:1.3,rarity:it.rarity||'common',name:it.name||id});
      audio.play('chest'); banner((it.rarity==='legendary'||it.rarity==='mythic')?'LEGENDARY TREASURE':'TREASURE FOUND',it.name||id);
      if(['rare','epic','legendary','mythic'].includes(it.rarity||'')) V23.bigDrop={title:(it.rarity||'rare').toUpperCase()+' ITEM FOUND',sub:it.name||id,life:2.8,max:2.8,color:rarityColor(it.rarity)};
      toast('Chest opened: '+(it.name||id)); return true;
    }
    return oldClickDoorOrNpc(x,y);
  };
  window.clickDoorOrNpc=clickDoorOrNpc;

  // Stronger damage numbers, hit effects and kill streaks.
  const oldDamageEnemy=damageEnemy;
  damageEnemy=function(e,dmg){
    const before=e.hp; oldDamageEnemy(e,dmg);
    const dealt=Math.max(1,Math.floor(before-Math.max(0,e.hp)));
    const isCrit=dealt>=Math.floor(dmg*1.6);
    const weapon=player.gear.weapon||'sword';
    let col=isCrit?'#ffd15c':'#fff4d6';
    if(weapon==='soulfang')col='#ff6060'; if(weapon==='eclipse'||weapon==='shadowblade')col='#c18cff'; if(weapon==='gatebreaker')col='#ffd15c';
    damageTexts.push({x:e.x+rnd(-10,10),y:e.y-10,txt:(isCrit?'CRIT ':'')+dealt,c:col,life:1.05});
    addBurst(e.x+15,e.y+18,weapon==='gatebreaker'?'#ffd15c':weapon==='shadowblade'?'#aeb8c4':weapon==='soulfang'?'#ff6060':isCrit?'#ffd15c':'#d8d8d8',isCrit?18:8,isCrit?165:95);
    if(isCrit){screenShake=Math.max(screenShake,.55); V23.comboPop={txt:'HEAVY HIT',life:.8,max:.8};}
  };
  window.damageEnemy=damageEnemy;

  const oldKillEnemy=killEnemy;
  killEnemy=function(e){
    const ex=e.x+15, ey=e.y+18, nm=e.name||e.type;
    if(e.type==='skel'){for(let i=0;i<10;i++)particles.push({x:ex,y:ey,vx:rnd(-150,150),vy:rnd(-140,80),s:rnd(3,7),c:'#d7d0b9',life:rnd(.6,1.2)});} 
    else if(e.type==='wolf'){addBurst(ex,ey,'rgba(90,70,65,.95)',14,140);} 
    else if(e.type==='brute'){screenShake=Math.max(screenShake,.5);addBurst(ex,ey,'#8a6a54',20,170);} 
    else if(e.type==='void'){addBurst(ex,ey,'#b06cff',24,190);} 
    else if(e.type==='boss'){V23.bossDeath={name:nm,life:2.6,max:2.6,x:ex,y:ey};screenShake=Math.max(screenShake,.85);}
    oldKillEnemy(e);
    V23.killChain++; V23.killChainT=3.2;
    if(V23.killChain===3)V23.comboPop={txt:'MONSTER SLAYER',life:1.3,max:1.3};
    if(V23.killChain===6)V23.comboPop={txt:'UNSTOPPABLE',life:1.4,max:1.4};
    const last=drops[drops.length-1];
    if(last){const it=items[last.id]||{}; if(['rare','epic','legendary','mythic'].includes(it.rarity||'')){V23.bigDrop={title:(it.rarity||'rare').toUpperCase()+' DROP',sub:it.name||last.id,life:2.4,max:2.4,color:rarityColor(it.rarity)};}}
  };
  window.killEnemy=killEnemy;

  // Monster attack visuals: clearer tells for each enemy type.
  const oldMakeEnemy=makeEnemy;
  makeEnemy=function(t,x,y){const e=oldMakeEnemy(t,x,y); e.attackWind=0; return e;};
  window.makeEnemy=makeEnemy;

  function drawDynamicLighting(){
    ctx.save();ctx.globalCompositeOperation='lighter';
    const lights=[];
    (torchSets[map]||[]).forEach(t=>lights.push({x:t[0],y:t[1]-24,r:64,c:'255,160,55',a:.18}));
    if(map==='tavern')lights.push({x:229,y:179,r:84,c:'255,135,55',a:.22});
    if(map==='town')lights.push({x:520,y:540,r:74,c:'255,165,55',a:.16});
    enemies.filter(e=>e.type==='boss').forEach(e=>lights.push({x:e.x+28,y:e.y+30,r:110,c:e.name&&e.name.includes('Shadow')?'190,90,255':'255,80,80',a:.20}));
    lights.forEach(l=>{const sx=l.x-cam.x,sy=l.y-cam.y;const g=ctx.createRadialGradient(sx,sy,4,sx,sy,l.r);g.addColorStop(0,`rgba(${l.c},${l.a})`);g.addColorStop(1,`rgba(${l.c},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,l.r,0,Math.PI*2);ctx.fill();});
    ctx.restore();
  }
  function drawLootBeamsV23(){
    drops.forEach(d=>{const it=items[d.id]||{},r=it.rarity||d.rarity||'common'; if(r==='common')return; const sx=d.x-cam.x+7, sy=d.y-cam.y; const h=70+Math.sin(worldTime*5+d.x)*8; ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55; const col=rarityColor(r); ctx.fillStyle=col; ctx.fillRect(sx-2,sy-h,4,h); ctx.beginPath();ctx.arc(sx,sy-h,10+Math.sin(worldTime*6)*3,0,Math.PI*2);ctx.fill(); ctx.restore();});
  }
  function drawChestFx(){
    V23.chestFx=V23.chestFx.filter(f=>f.life>0);
    V23.chestFx.forEach(f=>{f.life-=1/60; const p=1-f.life/f.max, sx=f.x-cam.x, sy=f.y-cam.y, col=rarityColor(f.rarity); ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.max(0,f.life/f.max);ctx.fillStyle=col;ctx.beginPath();ctx.arc(sx,sy-10,24+p*55,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff6ca';ctx.fillRect(sx-30,sy-32-p*34,60,6);ctx.restore(); if(f.life>0.8)drawWorldText(f.name,f.x,f.y-48-p*26,col,14);});
  }
  function questTarget(){
    const q=currentQuest(); if(!q)return null; const title=(q.title||'').toLowerCase();
    if(title.includes('marris')) return (cur().npcs||[]).find(n=>/marris/i.test(n.name)) || {x:535,y:450,label:'Marris House'};
    if(title.includes('death gate')) return map==='graveyard'&&cur().gate&&cur().gate.alive ? {x:cur().gate.x,y:cur().gate.y,label:'Death Gate'} : {x:880,y:1080,label:'Old Graveyard'};
    if(title.includes('wolf')) return enemies.find(e=>e.type==='wolf') || {x:1680,y:580,label:'Dark Forest'};
    if(title.includes('ruins key')) return (cur().doors||[]).find(d=>d.id==='ruinsDoor') || {x:1670,y:980,label:'Ancient Ruins'};
    if(title.includes('gate lord')) return enemies.find(e=>(e.name||'').includes('Gate Lord')) || {x:800,y:760,label:'Gate Lord'};
    return null;
  }
  function drawQuestGuidance(){
    V23.questPulse+=.06; const t=questTarget(); if(!t)return; const sx=t.x-cam.x+(t.w? t.w/2:0), sy=t.y-cam.y-38; if(sx>-40&&sx<C.width+40&&sy>-40&&sy<C.height+40){ctx.save();ctx.textAlign='center';ctx.font='bold 28px Georgia';ctx.lineWidth=5;ctx.strokeStyle='#000';ctx.fillStyle='#ffd36a';const bob=Math.sin(V23.questPulse)*7;ctx.strokeText('▼',sx,sy+bob);ctx.fillText('▼',sx,sy+bob);ctx.font='12px Georgia';ctx.strokeText(t.label||'Quest target',sx,sy+bob+17);ctx.fillText(t.label||'Quest target',sx,sy+bob+17);ctx.restore();}
    else { // edge arrow
      const cx=clamp(sx,35,C.width-35), cy=clamp(sy,65,C.height-65); ctx.save();ctx.textAlign='center';ctx.fillStyle='#ffd36a';ctx.strokeStyle='#000';ctx.lineWidth=4;ctx.font='bold 20px Georgia';ctx.strokeText('Quest',cx,cy);ctx.fillText('Quest',cx,cy);ctx.restore();}
  }
  function drawMonsterNamesV23(){
    enemies.forEach(e=>{const color=isQuestMonster(e)?'#ffd36a':e.type==='boss'?'#ff7777':'#f2e4bd'; drawWorldText(e.name||e.type,e.x+15,e.y-17,color,e.type==='boss'?14:11);});
  }
  function drawForgeAndTavernLife(){
    if(map==='town'){const n=(cur().npcs||[]).find(n=>n.id==='torv'); if(n){const x=n.x+5,y=n.y+10; if(Math.sin(worldTime*8)>0.15){addBurst(x+18,y+6,'#ffcf5a',1,55); } ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,140,50,.22)';ctx.beginPath();ctx.arc(n.x-cam.x+22,n.y-cam.y+18,38,0,Math.PI*2);ctx.fill();ctx.restore();}}
    if(map==='tavern'){ctx.save(); for(let i=0;i<4;i++){let x=260+i*105-cam.x,y=330+(i%2)*120-cam.y;ctx.fillStyle='#4b2b18';ctx.fillRect(x,y,32,42);ctx.fillStyle=['#5e4a74','#376039','#6f4a24','#40536b'][i];ctx.fillRect(x+5,y+11,22,25); if(Math.sin(worldTime*2+i)>0.65){ctx.fillStyle='#ffd36a';ctx.font='16px Georgia';ctx.fillText('♪',x+18,y-8);}} ctx.restore();}
  }
  function drawTravelingBoss(){
    if(!V23.travelingBoss)return; const b=V23.travelingBoss; if(b.map!==map)return; drawWorldText('Rare Boss: '+b.name,b.x+20,b.y-24,'#ff6666',13); ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,60,90,.45)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x-cam.x+20,b.y-cam.y+22,36+Math.sin(worldTime*5)*5,0,Math.PI*2);ctx.stroke();ctx.restore();}
  function drawBigDropAndCombo(){
    if(V23.bigDrop){V23.bigDrop.life-=1/60; const p=V23.bigDrop.life/V23.bigDrop.max; ctx.save();ctx.globalAlpha=Math.min(1,p*1.8);ctx.fillStyle='rgba(10,5,2,.78)';ctx.strokeStyle=V23.bigDrop.color;ctx.lineWidth=4;ctx.fillRect(C.width/2-280,86,560,78);ctx.strokeRect(C.width/2-280,86,560,78);ctx.textAlign='center';ctx.font='bold 28px Georgia';ctx.fillStyle=V23.bigDrop.color;ctx.fillText(V23.bigDrop.title,C.width/2,120);ctx.font='16px Georgia';ctx.fillStyle='#fff0c8';ctx.fillText(V23.bigDrop.sub,C.width/2,145);ctx.restore(); if(V23.bigDrop.life<=0)V23.bigDrop=null;}
    if(V23.comboPop){V23.comboPop.life-=1/60; const p=V23.comboPop.life/V23.comboPop.max; ctx.save();ctx.globalAlpha=Math.min(1,p*2);ctx.textAlign='center';ctx.font='bold 32px Georgia';ctx.lineWidth=6;ctx.strokeStyle='#000';ctx.fillStyle='#ffd36a';ctx.strokeText(V23.comboPop.txt,C.width/2,245);ctx.fillText(V23.comboPop.txt,C.width/2,245);ctx.restore(); if(V23.comboPop.life<=0)V23.comboPop=null;}
    if(V23.killChainT>0&&V23.killChain>1){ctx.save();ctx.textAlign='right';ctx.font='bold 18px Georgia';ctx.fillStyle='#ffd36a';ctx.strokeStyle='#000';ctx.lineWidth=4;ctx.strokeText(V23.killChain+' KILL CHAIN',C.width-28,205);ctx.fillText(V23.killChain+' KILL CHAIN',C.width-28,205);ctx.restore();}
    if(V23.bossDeath){V23.bossDeath.life-=1/60; const p=V23.bossDeath.life/V23.bossDeath.max; ctx.save();ctx.globalAlpha=Math.min(1,p*1.7);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,C.height/2-70,C.width,140);ctx.textAlign='center';ctx.font='bold 38px Georgia';ctx.fillStyle='#ffd36a';ctx.strokeStyle='#000';ctx.lineWidth=6;ctx.strokeText(V23.bossDeath.name+' DEFEATED',C.width/2,C.height/2);ctx.fillText(V23.bossDeath.name+' DEFEATED',C.width/2,C.height/2);ctx.font='16px Georgia';ctx.fillText('Loot explodes from the fallen boss',C.width/2,C.height/2+34);ctx.restore(); if(V23.bossDeath.life<=0)V23.bossDeath=null;}
  }
  function drawPaperdollMini(canvasId){
    const cv=document.getElementById(canvasId); if(!cv)return; const g=cv.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,cv.width,cv.height); const cx=cv.width/2, cy=48; g.fillStyle='rgba(0,0,0,.28)';g.fillRect(cx-38,cv.height-15,76,9); g.fillStyle='#d79b67';g.fillRect(cx-13,cy-24,26,20); g.fillStyle='#3a2518';g.fillRect(cx-15,cy-34,30,11); g.fillStyle='#111';g.fillRect(cx-7,cy-17,4,3);g.fillRect(cx+5,cy-17,4,3); const ar=player.gear.armor; g.fillStyle=ar==='shadowmail'?'#202a34':ar==='plate'?'#58606c':ar?'#344872':'#273c73';g.fillRect(cx-18,cy,36,48); g.fillStyle='#1b2851';g.fillRect(cx-27,cy+7,10,34);g.fillRect(cx+17,cy+7,10,34); g.fillStyle='#2b2630';g.fillRect(cx-12,cy+48,10,36);g.fillRect(cx+2,cy+48,10,36); if(player.gear.helmet){g.fillStyle=player.gear.helmet==='shadowhelm'?'#1a1028':player.gear.helmet==='bonehelm'?'#d7d0b9':'#8f98a8';g.fillRect(cx-17,cy-38,34,8);} if(player.gear.shield){g.fillStyle='#7a552b';g.fillRect(cx-42,cy+8,17,35);g.strokeStyle='#d6a85a';g.strokeRect(cx-42,cy+8,17,35);} const weapon=player.gear.weapon; const wcol=weapon==='shadowblade'?'#aeb8c4':weapon==='gatebreaker'?'#ffcf5a':weapon==='axe'?'#d1d5d8':['eclipse','soulfang'].includes(weapon)?'#b06cff':'#b9b4a1'; g.fillStyle=wcol;g.fillRect(cx+35,cy-6,6,68);g.fillStyle='#6b3e22';g.fillRect(cx+30,cy+54,16,7);
  }
  const oldRenderGearV23=renderGear;
  renderGear=function(){
    UI.win.classList.remove('hidden');
    UI.win.innerHTML='<h2>Gear / Paperdoll</h2><div class="gearWindowLayout"><div class="gearModelSide"><canvas id="v23Paperdoll" width="130" height="155"></canvas><small>Live equipment preview</small></div><div class="gearSlotsSide">'+Object.entries(player.gear).map(([s,id])=>`<div class="slot"><b>${s}</b>: ${id?srSafeText(items[id]?.name||id):'Empty'}</div>`).join('')+`<div class="slot"><b>Power</b><br>Damage: ${player.dmg+(player.gear.weapon?((items[player.gear.weapon]||{}).dmg||0):0)}<br>Armor: ${typeof totalArmor==='function'?totalArmor():player.armor}</div><button onclick="renderForge&&renderForge()">Open Forge</button> <button onclick="closeWin()">Close</button></div></div>`;
    setTimeout(()=>drawPaperdollMini('v23Paperdoll'),0);
  };
  window.renderGear=renderGear;

  // Update hooks.
  const oldUpdateV23=update;
  update=function(dt){
    V23.t+=dt; oldUpdateV23(dt);
    if(audio.ambient){try{audio.ambient.pause();audio.ambient.currentTime=0;}catch(e){} audio.ambient=null;}
    V23.killChainT=Math.max(0,V23.killChainT-dt); if(V23.killChainT<=0)V23.killChain=0;
    V23.travelingBossT-=dt;
    if(V23.travelingBossT<=0&&!V23.travelingBoss){V23.travelingBossT=180+rnd(0,90); V23.travelingBoss={name:'Shadow Knight Errant',map:map,x:player.x+rnd(-420,420),y:player.y+rnd(-330,330),life:90}; enemies.push({...makeEnemy('knight',V23.travelingBoss.x,V23.travelingBoss.y),name:'Shadow Knight Errant',hp:360,max:360,dmg:24,elite:true}); banner('RARE BOSS APPEARED','Shadow Knight Errant roams nearby');}
    if(V23.travelingBoss){V23.travelingBoss.life-=dt;if(V23.travelingBoss.life<=0)V23.travelingBoss=null;}
    // Local positional SFX as short, rare cues only; user's music remains the only background track.
    V23.posSfxT-=dt; if(V23.posSfxT<=0){V23.posSfxT=2.6; const nearSmith=map==='town'&&(cur().npcs||[]).some(n=>n.style==='blacksmith'&&dist(n,player)<160); const nearFire=['tavern','marrisHouse','guildHall','playerHouse'].includes(map); if(nearSmith)audio.beep(760,.035,'square',.035); else if(nearFire&&Math.random()<.45)audio.beep(120,.045,'triangle',.025);}
  };
  window.update=update;

  const oldDrawWorldV23=drawWorld;
  drawWorld=function(){
    oldDrawWorldV23();
    drawDynamicLighting();
    drawLootBeamsV23();
    drawChestFx();
    drawQuestGuidance();
    drawMonsterNamesV23();
    drawForgeAndTavernLife();
    drawTravelingBoss();
    drawBigDropAndCombo();
  };
  window.drawWorld=drawWorld;

  const st=document.createElement('style');
  st.textContent=`
    .gearWindowLayout{display:grid;grid-template-columns:150px 1fr;gap:12px;align-items:start}.gearModelSide{padding:8px;border:1px solid #76501f;background:rgba(0,0,0,.22);border-radius:6px;text-align:center}.gearModelSide canvas{width:130px;height:155px;image-rendering:pixelated;border:1px solid #6b4218;background:radial-gradient(circle,#33200f,#120806)}
  `;
  document.head.appendChild(st);
  console.log('Shadowreign v23 game-feel polish loaded: lighting, quest arrows, chest animations, kill streaks, tavern/forge life, traveling boss, paperdoll gear.');
})();
