/* Dark Realm RPG inspired RPG - restructured v3, no external assets */
const C=document.getElementById('game'),ctx=C.getContext('2d');ctx.imageSmoothingEnabled=false;
const UI={start:document.getElementById('startOverlay'),hp:document.getElementById('hpText'),mp:document.getElementById('mpText'),xp:document.getElementById('xpFill'),gold:document.getElementById('goldText'),lvl:document.getElementById('levelText'),zone:document.getElementById('zoneName'),quest:document.getElementById('questTracker'),dlg:document.getElementById('dialogue'),win:document.getElementById('window'),toast:document.getElementById('toast')};
const keys={},mouse={x:0,y:0,down:false};let started=false,last=0,cam={x:0,y:0},toastT=0,saveKey='darkrealm_v14_rpg_depth_save';
const rnd=(a,b)=>Math.random()*(b-a)+a, dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function toast(t){UI.toast.textContent=t;toastT=2.3} function rects(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
const audio={ctx:null,musicVol:0.72,sfxVol:0.85,music:null,swing:null,ambient:null,ambientMap:null,sounds:{},bar:0,
 start(){
  if(!this.ctx)this.ctx=new (window.AudioContext||window.webkitAudioContext)();
  if(this.ctx.state==='suspended')this.ctx.resume();
  if(!this.music){this.music=new Audio('assets/audio/Dark Sad Fantasy Music Royalty Free Labyrinth Of Lost Dreams.mp3');this.music.loop=true;this.music.volume=this.musicVol;}
  if(!this.swing){this.swing=new Audio('assets/audio/swing.wav');this.swing.preload='auto';this.swing.volume=this.sfxVol;}
  ['hit','crit','death','levelup','quest','gold','chest','door','potion','shop','gate','boss','footstep','npcstep','monster_attack','skeleton_attack','wolf_attack','brute_attack','void_attack','boss_roar','inventory_hover','ui_click','menu_open','save','death_skel','death_wolf','death_brute','death_void'].forEach(n=>{if(!this.sounds[n]){let a=new Audio('assets/audio/'+n+'.wav');a.preload='auto';a.volume=this.sfxVol;this.sounds[n]=a;}});
  this.music.play().catch(()=>toast('Click again to enable music'));
  this.playAmbient(map);
 },
 setMusicVolume(v){this.musicVol=clamp(v,0,1); if(this.music)this.music.volume=this.musicVol; if(this.ambient)this.ambient.volume=this.musicVol*.38;},
 setSfxVolume(v){this.sfxVol=clamp(v,0,1); if(this.swing)this.swing.volume=this.sfxVol; Object.values(this.sounds).forEach(a=>a.volume=this.sfxVol);},
 setVolume(v){this.setMusicVolume(v);this.setSfxVolume(v);},
 play(name){let a=this.sounds[name]; if(!a||this.sfxVol<=0)return; try{a.currentTime=0;a.volume=this.sfxVol;a.play().catch(()=>{});}catch(e){}},
 playSwing(){if(!this.swing)return this.beep(260,.06,'square',.18);try{this.swing.currentTime=0;this.swing.volume=this.sfxVol;this.swing.play().catch(()=>this.beep(260,.06,'square',.18));}catch(e){this.beep(260,.06,'square',.18)}},
 playFootstep(n='footstep'){let a=this.sounds[n]; if(!a||this.sfxVol<=0)return; try{a.currentTime=0;a.volume=this.sfxVol*.42;a.play().catch(()=>{});}catch(e){}},
 playAmbient(m){if(!started)return; const group={town:'town',marrisHouse:'indoor',guildHall:'indoor',forest:'forest',marsh:'marsh',graveyard:'graveyard',ruins:'dungeon',dungeon:'dungeon',fortress:'fortress'}[m]||'town'; if(this.ambientMap===group&&this.ambient)return; try{if(this.ambient){this.ambient.pause();this.ambient.currentTime=0;} this.ambientMap=group; this.ambient=new Audio('assets/audio/ambient_'+group+'.wav'); this.ambient.loop=true; this.ambient.volume=this.musicVol*.38; this.ambient.play().catch(()=>{});}catch(e){}},
 beep(f=440,d=.08,type='square',v=.1){if(!this.ctx||this.sfxVol<=0)return;let o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=f;g.gain.value=v*this.sfxVol;o.connect(g);g.connect(this.ctx.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+d);o.stop(this.ctx.currentTime+d)},
 chord(freqs=[110,146.8,220],d=.28,v=.07){freqs.forEach((f,i)=>setTimeout(()=>this.beep(f,d,i%2?'sawtooth':'triangle',v),i*25))}
};
const items={
 sword:{id:'sword',name:'Iron Sword',type:'weapon',rarity:'common',dmg:8,value:35}, axe:{id:'axe',name:'Raider Axe',type:'weapon',rarity:'rare',dmg:14,value:95}, shadowblade:{id:'shadowblade',name:'Obsidian Blade',type:'weapon',rarity:'epic',dmg:24,value:260},
 armor:{id:'armor',name:'Chain Armor',type:'armor',rarity:'common',armor:5,value:40}, plate:{id:'plate',name:'Knight Plate',type:'armor',rarity:'rare',armor:12,value:130}, shadowmail:{id:'shadowmail',name:'Obsidian Mail',type:'armor',rarity:'epic',armor:22,value:300},
 potion:{id:'potion',name:'Health Potion',type:'potion',rarity:'common',heal:45,value:18}, mana:{id:'mana',name:'Mana Potion',type:'potion',rarity:'common',mana:35,value:18}, key:{id:'key',name:'Old Gate Key',type:'key',rarity:'rare',value:0},
 bow:{id:'bow',name:'Hunter Bow',type:'weapon',rarity:'rare',dmg:16,value:140}, crown:{id:'crown',name:'Bone Crown',type:'armor',rarity:'legendary',armor:28,value:500},
 eclipse:{id:'eclipse',name:'Eclipse Blade',type:'weapon',rarity:'legendary',dmg:36,value:900}, gatebreaker:{id:'gatebreaker',name:'Gatebreaker',type:'weapon',rarity:'legendary',dmg:44,value:1200}, shadowset:{id:'shadowset',name:'Shadow Set Armor',type:'armor',rarity:'legendary',armor:36,value:1000}, wolfcharm:{id:'wolfcharm',name:'Wolf Charm',type:'key',rarity:'epic',value:0},
 treasuremap:{id:'treasuremap',name:'Treasure Map',type:'key',rarity:'epic',value:150},
 royalshield:{id:'royalshield',name:'Royal Shield',type:'armor',rarity:'rare',armor:16,value:360},
 emberring:{id:'emberring',name:'Ember Ring',type:'armor',rarity:'epic',armor:6,value:430},
 soulfang:{id:'soulfang',name:'Soulfang',type:'weapon',rarity:'legendary',dmg:52,value:1600},
 bonehelm:{id:'bonehelm',name:'Bone Helmet',type:'armor',rarity:'rare',armor:9,value:170,set:'Bone'},
 bonearmor:{id:'bonearmor',name:'Bone Armor',type:'armor',rarity:'epic',armor:24,value:520,set:'Bone'},
 shadowhelm:{id:'shadowhelm',name:'Shadow Hood',type:'armor',rarity:'legendary',armor:18,value:700,set:'Shadow'},
 shadowboots:{id:'shadowboots',name:'Shadow Boots',type:'armor',rarity:'legendary',armor:14,value:650,set:'Shadow'},
 fang:{id:'fang',name:'Wolf Fang',type:'material',rarity:'common',value:8},
 bone:{id:'bone',name:'Ancient Bone',type:'material',rarity:'common',value:10},
 crystal:{id:'crystal',name:'Shadow Crystal',type:'material',rarity:'epic',value:80},
 horsetoken:{id:'horsetoken',name:'Stable Token',type:'key',rarity:'rare',value:220},
 mythicorb:{id:'mythicorb',name:'Mythic Orb',type:'material',rarity:'legendary',value:450},
 firegem:{id:'firegem',name:'Fire Gem',type:'material',rarity:'rare',value:75}
};
const maps={
 town:{name:'Rivertown',w:1800,h:1200,bg:'#1c2018',exits:[{x:1680,y:520,w:80,h:170,to:'forest',tx:90,ty:580},{x:820,y:1080,w:160,h:70,to:'graveyard',tx:880,ty:120},{x:535,y:450,w:88,h:36,to:'marrisHouse',tx:450,ty:700},{x:1025,y:440,w:88,h:36,to:'guildHall',tx:450,ty:700}],walls:[{x:120,y:130,w:1450,h:30},{x:120,y:930,w:1450,h:30},{x:120,y:130,w:30,h:830},{x:1540,y:130,w:30,h:330},{x:1540,y:640,w:30,h:320},{x:420,y:260,w:320,h:220,house:1},{x:920,y:250,w:300,h:220,house:1}],doors:[{id:'eastgate',x:1540,y:460,w:30,h:180,open:false},{id:'shopdoor',x:535,y:450,w:88,h:30,open:true},{id:'hallDoor',x:1025,y:440,w:88,h:30,open:true}],npcs:[{id:'marris',name:'Elder Marris',x:760,y:560,role:'quest',style:'elder',marker:'quest'},{id:'torv',name:'Blacksmith Torv',x:520,y:540,role:'shop',style:'blacksmith'},{id:'elira',name:'Elira the Herbalist',x:1120,y:560,role:'potions',style:'herbalist'},{id:'guard',name:'Captain Rowan',x:1450,y:560,role:'guard',style:'guard',patrol:[{x:1450,y:560},{x:1450,y:760},{x:1320,y:760},{x:1320,y:560}],pi:0},{id:'board',name:'Bounty Board',x:880,y:620,role:'bounty',style:'board'}, {id:'banker',name:'Vault Keeper Naro',x:665,y:540,role:'bank',style:'banker'},{id:'bard',name:'Bard Lysa',x:1210,y:690,role:'rumor',style:'herbalist',marker:'quest'}],spawns:[],chests:[{id:'starterChest',x:350,y:545,open:false,loot:'key'},{id:'townSupply',x:1210,y:720,open:false,loot:'crystal'}]},

 marrisHouse:{name:'Marris House',w:900,h:780,bg:'#21170f',exits:[{x:400,y:720,w:120,h:55,to:'town',tx:570,ty:520}],walls:[{x:120,y:100,w:650,h:35},{x:120,y:680,w:650,h:35},{x:120,y:100,w:35,h:615},{x:735,y:100,w:35,h:615},{x:250,y:210,w:160,h:90,house:1}],doors:[],npcs:[{id:'marris_inside',name:'Elder Marris',x:460,y:360,role:'quest',style:'elder',marker:'quest'}],spawns:[],chests:[{id:'marrisChest',x:640,y:560,open:false,loot:'wolfcharm'}]},
 guildHall:{name:'Rivertown Guild Hall',w:950,h:820,bg:'#181410',exits:[{x:410,y:760,w:130,h:55,to:'town',tx:1060,ty:515}],walls:[{x:120,y:90,w:700,h:35},{x:120,y:725,w:700,h:35},{x:120,y:90,w:35,h:670},{x:785,y:90,w:35,h:670},{x:380,y:220,w:220,h:65,house:1}],doors:[{id:'guildVault',x:580,y:220,w:80,h:65,open:false,locked:true}],npcs:[{id:'rowan_inside',name:'Captain Rowan',x:460,y:390,role:'bounty',style:'guard'}],spawns:[],chests:[{id:'guildChest',x:680,y:570,open:false,loot:'plate'}]},

 tavern:{name:'Rivertown Tavern',w:920,h:760,bg:'#20130c',exits:[{x:420,y:705,w:120,h:55,to:'town',tx:1325,ty:865}],walls:[{x:120,y:90,w:680,h:35},{x:120,y:665,w:680,h:35},{x:120,y:90,w:35,h:610},{x:765,y:90,w:35,h:610},{x:250,y:230,w:420,h:45,house:1},{x:250,y:410,w:420,h:45,house:1}],doors:[],npcs:[{id:'innkeeper',name:'Innkeeper Brann',x:465,y:350,role:'tavern',style:'blacksmith',marker:'quest'},{id:'gambler',name:'One-Eyed Fen',x:610,y:545,role:'rumor',style:'ranger'},{id:'traveler',name:'Wandering Trader',x:300,y:545,role:'shop',style:'banker'}],spawns:[],chests:[{id:'tavernChest',x:690,y:590,open:false,loot:'treasuremap'}]},
 forest:{name:'Dark Forest',w:1900,h:1250,bg:'#101a13',exits:[{x:0,y:500,w:70,h:190,to:'town',tx:1610,ty:560},{x:1670,y:980,w:150,h:80,to:'ruins',tx:120,ty:520},{x:850,y:0,w:180,h:70,to:'marsh',tx:760,ty:980}],walls:[{x:300,y:140,w:80,h:720},{x:650,y:0,w:80,h:450},{x:990,y:500,w:90,h:650}],doors:[{id:'forestBarricade',x:300,y:520,w:80,h:120,open:false}],npcs:[{id:'ranger',name:'Ranger Kael',x:220,y:220,role:'bounty',style:'ranger',marker:'bounty'}],spawns:['wolf','skel','wolf','brute'],chests:[{id:'forestSecret',x:1450,y:260,open:false,loot:'eclipse'},{id:'hiddenTreeCache',x:1660,y:1060,open:false,loot:'treasuremap'}]},
 marsh:{name:'Shadow Marsh',w:1600,h:1100,bg:'#0d1718',exits:[{x:700,y:1030,w:180,h:70,to:'forest',tx:900,ty:120}],walls:[{x:420,y:260,w:60,h:520},{x:900,y:160,w:60,h:500},{x:1120,y:660,w:280,h:45}],doors:[],npcs:[{id:'hermit',name:'Old Hermit',x:260,y:260,role:'bounty',style:'hermit',marker:'bounty'}],spawns:['wolf','void','wolf','brute'],chests:[{id:'marshChest',x:1250,y:520,open:false,loot:'bow'}]},
 graveyard:{name:'Old Graveyard',w:1700,h:1100,bg:'#15131c',exits:[{x:820,y:0,w:180,h:70,to:'town',tx:880,ty:1000}],walls:[{x:330,y:330,w:360,h:40},{x:930,y:250,w:45,h:460}],doors:[],npcs:[],spawns:['skel','skel','skel','brute'],gate:{x:1250,y:700,hp:240,max:240,alive:true}},
 ruins:{name:'Ancient Ruins',w:1700,h:1100,bg:'#1b1513',exits:[{x:0,y:450,w:70,h:170,to:'forest',tx:1580,ty:990},{x:800,y:760,w:160,h:80,to:'dungeon',tx:760,ty:120}],walls:[{x:390,y:260,w:900,h:55},{x:390,y:750,w:900,h:55},{x:390,y:260,w:55,h:545},{x:1235,y:260,w:55,h:545}],doors:[{id:'ruinsDoor',x:780,y:260,w:150,h:55,open:false,locked:true}],npcs:[],spawns:['knight','void','brute'],boss:{id:'gateLord',x:850,y:520,hp:420,max:420,alive:true}},
 dungeon:{name:'Bone Dungeon',w:1500,h:980,bg:'#100e12',exits:[{x:720,y:0,w:180,h:70,to:'ruins',tx:850,ty:700},{x:650,y:900,w:180,h:70,to:'fortress',tx:760,ty:120}],walls:[{x:210,y:190,w:1080,h:45},{x:210,y:730,w:1080,h:45},{x:210,y:190,w:45,h:585},{x:1245,y:190,w:45,h:585},{x:540,y:190,w:45,h:360},{x:850,y:415,w:45,h:360}],doors:[{id:'dungeonCell',x:540,y:500,w:45,h:130,open:false,locked:false}],npcs:[],spawns:['skel','skel','knight','void','brute'],chests:[{id:'dungeonChest',x:1120,y:610,open:false,loot:'crown'}],boss:{id:'skeletonKing',x:740,y:560,hp:620,max:620,alive:true}},
 fortress:{name:'Shadow Fortress',w:1800,h:1200,bg:'#0b0a11',exits:[{x:760,y:0,w:180,h:70,to:'dungeon',tx:720,ty:860}],walls:[{x:160,y:150,w:1380,h:55},{x:160,y:980,w:1380,h:55},{x:160,y:150,w:55,h:885},{x:1485,y:150,w:55,h:885},{x:520,y:150,w:55,h:560},{x:990,y:420,w:55,h:560}],doors:[{id:'fortressGate',x:850,y:150,w:180,h:55,open:false,locked:true}],npcs:[],spawns:['void','knight','brute','void','knight'],chests:[{id:'fortressChest',x:1320,y:840,open:false,loot:'gatebreaker'},{id:'shadowVault',x:1160,y:260,open:false,loot:'soulfang'}],boss:{id:'shadowKing',x:880,y:620,hp:950,max:950,alive:true}}
};
let map='town';
const player={x:360,y:620,w:28,h:34,dir:'down',anim:0,attackT:0,attackA:0,combo:0,comboTimer:0,hp:120,maxHp:120,mp:55,maxMp:55,level:1,xp:0,next:80,gold:65,dmg:10,armor:0,atkCd:0,hitT:0,inv:['sword','potion','potion'],gear:{weapon:null,armor:null,helmet:null,boots:null,shield:null,ring:null},storage:[],upgrades:{},codex:{},ng:0,skills:{cleave:1,charge:0,heal:0,whirlwind:0},skillPoints:1,pet:{active:true,x:320,y:650,hp:80,max:80,atk:0},quest:0,kills:{skel:0,wolf:0,brute:0},opened:{},corruption:0,seenBosses:{},treasureClues:0,shadowStorms:0,reputation:{rivertown:0},petLevel:1,petXp:0,petNext:60,mount:{unlocked:false,active:false,type:'Horse'},shadowRealm:false,stats:{str:5,agi:5,vit:5},statPoints:0};
let enemies=[],drops=[],particles=[],slashes=[],damageTexts=[],questBanners=[]; let worldTime=0, weather='mist', invasionTimer=75, shadowStormTimer=130, roamingBossTimer=185, footstepTimer=0, npcStepTimer=0, screenShake=0;
const birds=Array.from({length:8},(_,i)=>({x:120+i*210,y:120+rnd(0,420),vx:25+rnd(0,35),flap:rnd(0,6)}));
const clouds=Array.from({length:14},(_,i)=>({x:rnd(-200,2000),y:rnd(40,330),s:rnd(.75,1.85),vx:rnd(4,15),a:rnd(.10,.24),phase:rnd(0,6)}));
const cats=Array.from({length:3},(_,i)=>({x:620+i*220,y:760+rnd(-60,60),dir:i%2?1:-1,t:rnd(0,6)}));
const smokePuffs=Array.from({length:20},(_,i)=>({x:430+(i%4)*250+rnd(-20,20),y:245+Math.floor(i/4)*105,t:rnd(0,6)}));
function banner(title,sub=''){questBanners.push({title,sub,life:3,max:3}); audio.play('quest');}
const bounties=[{id:'wolves',title:'Hunt the Shadow Wolves',need:{wolf:5},rewardGold:90,rewardXp:70,done:false},{id:'bones',title:'Break the Skeleton Patrol',need:{skel:8},rewardGold:120,rewardXp:90,done:false},{id:'brutes',title:'Stop the Grave Brutes',need:{brute:3},rewardGold:160,rewardXp:120,done:false}];
function cur(){return maps[map]} function solidRects(){let m=cur();return [...m.walls,...m.doors.filter(d=>!d.open).map(d=>({x:d.x,y:d.y,w:d.w,h:d.h}))]}
function pass(nx,ny,w=player.w,h=player.h){let m=cur(),r={x:nx,y:ny,w,h};if(nx<0||ny<0||nx+w>m.w||ny+h>m.h)return false;return !solidRects().some(s=>rects(r,s))}
function changeMap(to,x,y){map=to;player.x=x;player.y=y;spawnEnemies();audio.playAmbient(map);toast(cur().name);}
function spawnEnemies(){enemies=[];let m=cur();(m.spawns||[]).forEach((t,i)=>{let e=makeEnemy(t,520+i*210+rnd(-40,40),350+rnd(0,520));enemies.push(e)}); if(m.boss&&m.boss.alive){let nm=m.boss.id==='skeletonKing'?'Skeleton King':m.boss.id==='shadowKing'?'The Shadow King':'Gate Lord';enemies.push({...m.boss,type:'boss',name:nm,w:m.boss.id==='shadowKing'?70:54,h:m.boss.id==='shadowKing'?78:62,dmg:m.boss.id==='shadowKing'?38:m.boss.id==='skeletonKing'?28:22,speed:m.boss.id==='shadowKing'?55:45,hitT:0,atk:0,phase:1}); if(!player.seenBosses)player.seenBosses={}; if(!player.seenBosses[m.boss.id]){player.seenBosses[m.boss.id]=true;banner(nm.toUpperCase(),'Boss battle begins');audio.play('boss');screenShake=.65;} }}
function makeEnemy(t,x,y){let data={skel:['Skeleton',70,8,56],wolf:['Shadow Wolf',55,7,88],brute:['Grave Brute',145,15,38],knight:['Corrupted Knight',190,18,45],void:['Void Beast',130,14,70]}[t];return {type:t,name:data[0],x,y,w:30,h:34,hp:data[1],max:data[1],dmg:data[2],speed:data[3],hitT:0,atk:0,anim:0}}
const quests=[
 {title:'Talk to Marris',desc:'Speak with Elder Marris in Rivertown.',done:()=>player.quest>0},
 {title:'Destroy the Death Gate',desc:'Travel to the Old Graveyard and destroy the Death Gate.',done:()=>player.quest>1},
 {title:'Cleanse the Forest',desc:'Defeat 3 Shadow Wolves in the Dark Forest.',done:()=>player.kills.wolf>=3},
 {title:'Find the Ruins Key',desc:'Buy or discover the Old Gate Key and open the ruins door.',done:()=>player.opened.ruinsDoor},
 {title:'Defeat the Gate Lord',desc:'Defeat the Gate Lord in the Ancient Ruins.',done:()=>player.quest>4}
];
function updateQuest(){let q=quests[player.quest]||quests.at(-1);UI.quest.innerHTML=`<b>Quest:</b> ${q.title}<br><small>${q.desc}</small>`}

function drawSprite(x,y,type,dir='down',anim=0,hit=0,moving=false,variant=null){
 x=Math.floor(x-cam.x); y=Math.floor(y-cam.y); ctx.save();
 if(hit>0){ctx.globalAlpha=.66;}
 ctx.translate(x,y);
 const step=moving?(Math.sin(anim*10)>0?2:-2):0;
 function px(c,a,b,w,h){ctx.fillStyle=c;ctx.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h));}
 function st(c,a,b,w,h,lw=1){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.strokeRect(Math.round(a)+.5,Math.round(b)+.5,Math.round(w),Math.round(h));}
 function glow(c,cx,cy,r){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=c;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.restore();}
 function shadow(cx=16,cy=50,w=26){ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(cx,cy,w,6,0,0,Math.PI*2);ctx.fill();}
 function eyes(cx,cy,evil=false){px(evil?'#ff5c66':'#111',cx-7,cy,3,3);px(evil?'#ff5c66':'#111',cx+5,cy,3,3);px('rgba(255,255,255,.55)',cx-7,cy,1,1);px('rgba(255,255,255,.55)',cx+5,cy,1,1);}
 function blade(x,y,len=38,col='#cfd8dd'){px('#6b4326',x,y+len-9,5,11);px('#d8c170',x-2,y+len-12,9,3);px(col,x,y,5,len);px('#eff8ff',x+1,y+1,2,len-3);}
 function axe(x,y,col='#cfd8dd'){px('#6b4326',x,y,5,42);px(col,x-7,y+2,17,13);px('#eff8ff',x-4,y+4,8,4);}
 function staff(x,y,gem='#9b6cff'){px('#5d351c',x,y,5,44);px('#c99b58',x-2,y+4,9,4);glow(gem,x+2,y-2,9);px(gem,x-2,y-6,9,9);px('#fff',x,y-4,2,2);}
 function shield(x,y,col='#4c5d73',sig='#d7bd62'){px('#16100d',x-1,y-1,15,23);px(col,x,y,13,21);px(sig,x+5,y+4,4,12);px('rgba(255,255,255,.35)',x+2,y+2,3,14);}
 function head(cx,cy,skin,hair,hat=''){px('#120b08',cx-13,cy-15,26,24);px(skin,cx-12,cy-14,24,22);px(hair,cx-14,cy-18,28,9);eyes(cx,cy-5);px('rgba(90,35,25,.7)',cx-3,cy+2,7,2);if(hat==='hood'){px(hair,cx-16,cy-21,32,15);px(hair,cx-18,cy-9,7,18);px(hair,cx+11,cy-9,7,18);}if(hat==='helm'){px('#17191e',cx-15,cy-20,30,8);px('#94a3ad',cx-14,cy-22,28,10);px('#e7f2f7',cx-6,cy-20,12,3);}if(hat==='crown'){px('#d7b347',cx-14,cy-23,28,6);px('#d7b347',cx-12,cy-28,4,7);px('#d7b347',cx-2,cy-30,4,9);px('#d7b347',cx+8,cy-28,4,7);px('#6cf',cx-1,cy-29,3,3);}if(hat==='witch'){px('#20142d',cx-17,cy-20,34,6);px('#3b2454',cx-10,cy-38,22,20);px('#2b173a',cx-3,cy-44,15,14);px('#d2a34f',cx-6,cy-23,12,3);}if(hat==='cap'){px('#17391e',cx-14,cy-21,28,8);px('#5dad64',cx+3,cy-26,13,7);}if(hat==='wolf'){px('#6a5c4a',cx-16,cy-22,32,12);px('#6a5c4a',cx-14,cy-29,8,10);px('#6a5c4a',cx+6,cy-29,8,10);px('#111',cx-8,cy-20,3,3);px('#111',cx+7,cy-20,3,3);}}
 function humanoid(o){shadow(16,52,25); const cx=16,cy=18; head(cx,cy,o.skin||'#c98d63',o.hair||'#442817',o.hat||''); px('#130c09',cx-14,cy+9,28,28); px(o.body||'#334a72',cx-13,cy+10,26,26); px(o.trim||'#d1a84f',cx-12,cy+10,24,5); px(o.trim2||'rgba(255,255,255,.22)',cx-9,cy+17,18,3); px(o.arm||o.body||'#334a72',cx-19,cy+13,7,24); px(o.arm||o.body||'#334a72',cx+12,cy+13,7,24); px(o.legs||'#25222a',cx-10-step,cy+36,8,15); px(o.legs||'#25222a',cx+2+step,cy+36,8,15); px('#0d0908',cx-11-step,cy+49,10,5); px('#0d0908',cx+1+step,cy+49,10,5); if(o.cape){px(o.cape,cx-17,cy+12,6,33);} if(o.apron){px(o.apron,cx-8,cy+17,16,21);} if(o.shield)shield(cx-25,cy+17,o.shield,o.sig||'#d7bd62'); if(o.blade)blade(cx+20,cy-4,o.bladeLen||42,o.blade); if(o.axe)axe(cx+21,cy-1,o.axe); if(o.staff)staff(cx+20,cy-4,o.staff); if(o.bow){px('#8a5b2e',cx+19,cy-5,4,39);ctx.strokeStyle='#d8c596';ctx.beginPath();ctx.arc(cx+20,cy+15,18,-1.35,1.35);ctx.stroke();px('#e6e6d2',cx+3,cy+14,22,2);} if(o.halo)glow(o.halo,cx,cy+20,26); }
 if(type==='player'){
   const shadowSet=Object.values(player.gear).some(id=>items[id]?.set==='Shadow');
   const gear=player.gear||{};
   const o={skin:'#d39a6a',hair:shadowSet?'#21172c':'#2e1c14',hat:gear.helmet==='bonehelm'?'wolf':gear.helmet==='shadowhelm'?'hood':'helm',body:shadowSet?'#3a245b':gear.armor==='plate'?'#586474':gear.armor?'#314b78':'#31508e',trim:shadowSet?'#a46cff':'#d3b35c',legs:shadowSet?'#241734':'#242936',cape:shadowSet?'#1a1026':'#16264a',shield:gear.shield?'#53637a':null,sig:shadowSet?'#b06cff':'#d7bd62'};
   if(gear.weapon==='axe')o.axe='#d1d7dc'; else o.blade=gear.weapon==='eclipse'?'#b06cff':gear.weapon==='gatebreaker'?'#ffcf5a':gear.weapon==='shadowblade'?'#b8b6ff':'#c9d2d8';
   humanoid(o);
   if(shadowSet)glow('rgba(166,93,255,.22)',16,31,34);
   if((player.attackT||0)>0){const p=1-player.attackT/.24;ctx.save();ctx.translate(33,25);ctx.rotate(player.attackA + (-1.4+p*2.8));ctx.fillStyle='rgba(255,238,170,.42)';ctx.beginPath();ctx.arc(0,0,44,-.3,.55);ctx.lineTo(0,0);ctx.fill();ctx.restore();}
 }
 else if(type==='npc'){
   const stl=(variant&&variant.style)||'villager';
   if(stl==='board'){shadow(16,50,25);px('#221108',-1,0,34,52);px('#75451f',1,1,30,48);px('#2b160a',4,5,24,39);px('#d4ae62',8,12,16,3);px('#d4ae62',8,21,13,3);px('#d4ae62',8,30,18,3);st('#160a04',1,1,30,48);ctx.restore();return;}
   const looks={
    elder:{skin:'#c88e62',hair:'#ded2b4',hat:'',body:'#5e4a74',trim:'#d2b16d',legs:'#2c2034',staff:'#b46cff',halo:'rgba(180,115,255,.16)'},
    blacksmith:{skin:'#b87955',hair:'#352015',hat:'',body:'#633822',trim:'#d8863e',legs:'#2e2019',apron:'#29292f',axe:'#cfd8dd'},
    herbalist:{skin:'#c98f68',hair:'#6a351e',hat:'cap',body:'#376039',trim:'#9bd169',legs:'#223821',staff:'#7bd66d'},
    guard:{skin:'#c88e62',hair:'#2b251f',hat:'helm',body:'#40536b',trim:'#b7c5d6',legs:'#202631',shield:'#4a5a70',blade:'#c9d2d8'},
    banker:{skin:'#d49b6e',hair:'#4b2b19',hat:'crown',body:'#715028',trim:'#e2c37a',legs:'#382313',staff:'#ffcf5a'},
    ranger:{skin:'#b88462',hair:'#3d2b1c',hat:'cap',body:'#2e5931',trim:'#9a6c3a',legs:'#20381f',cape:'#19351d',bow:true},
    hermit:{skin:'#b88462',hair:'#d6d0c0',hat:'wolf',body:'#4c3c32',trim:'#8d7552',legs:'#2c241f',staff:'#c4b28b'},
    villager:{skin:'#c88e62',hair:'#4b2b19',body:'#6b5a2d',trim:'#8a7438',legs:'#3a2819'}
   }[stl]||{skin:'#c88e62',hair:'#4b2b19',body:'#6b5a2d',trim:'#8a7438',legs:'#3a2819'};
   humanoid(looks);
 }
 else if(type==='pet'){
   shadow(18,48,21);px('#17100e',3,18,30,22);px('#55423a',4,17,28,21);px('#17100e',23,7,17,15);px('#55423a',24,6,15,14);px('#55423a',25,0,5,8);px('#55423a',34,0,5,8);px('#efce75',30,11,3,3);px('#efce75',36,11,3,3);px('#2a201e',8,35,6,14);px('#2a201e',23,35,6,14);px('#8b6d52',-1,20,9,5);
 }
 else {
   const cx=16,cy=18;
   if(type==='wolf'){shadow(18,48,24);px('#120d0b',0,18,35,22);px(hit?'#d08b76':'#55423a',1,17,33,21);px('#120d0b',25,5,19,17);px(hit?'#d08b76':'#55423a',26,4,17,15);px('#55423a',27,-2,6,9);px('#55423a',37,-1,5,8);px('#efce75',32,10,3,3);px('#efce75',39,10,3,3);px('#2a201e',7,35,6,14);px('#2a201e',23,35,6,14);}
   else if(type==='skel'){humanoid({skin:hit?'#ffcccc':'#d7d0b9',hair:'#bfb8a4',hat:'',body:'#c6c0aa',trim:'#8d866f',legs:'#aaa28d',blade:'#c9d2d8'});px('#111',9,11,5,5);px('#111',20,11,5,5);}
   else if(type==='brute'){humanoid({skin:hit?'#ffb0a0':'#8b6448',hair:'#4a3128',hat:'wolf',body:'#49372f',trim:'#8a6a54',legs:'#2b201d',axe:'#bfc5ca'});px('#300',9,12,4,4);px('#300',20,12,4,4);}
   else if(type==='void'){humanoid({skin:hit?'#e9c6ff':'#66507c',hair:'#2a183a',hat:'hood',body:'#2a183a',trim:'#d49cff',legs:'#160d22',staff:'#d49cff',halo:'rgba(204,120,255,.22)'});eyes(cx,cy-5,true);}
   else if(type==='knight'){humanoid({skin:'#858b96',hair:'#7c838f',hat:'helm',body:'#41454d',trim:'#b8bdc8',legs:'#22262f',shield:'#5d6672',blade:'#cfd8dd'});}
   else {humanoid({skin:'#8e2449',hair:'#3d0f21',hat:'crown',body:'#3d0f21',trim:'#ff4f86',legs:'#1e0711',blade:'#b8bdc8',halo:'rgba(255,55,130,.25)'});eyes(cx,cy-5,true);}
 }
 ctx.restore();
}



const torchSets={
 town:[[420,520],[690,520],[1080,520],[1470,490],[880,700]],
 marrisHouse:[[220,180],[680,180],[250,620],[670,620]],
 guildHall:[[210,180],[720,180],[240,650],[710,650]],
 ruins:[[450,340],[1180,340],[450,700],[1180,700]],
 dungeon:[[310,285],[1120,285],[310,670],[1120,670],[720,515]],
 fortress:[[290,260],[1360,260],[290,900],[1360,900],[875,515]]
};
function drawTorch(x,y,scale=1){
 const sx=x-cam.x, sy=y-cam.y;
 const f=Math.sin(worldTime*13+x*.07+y*.03);
 const f2=Math.sin(worldTime*19+x*.11);
 const glow=42+f*7;
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 let g=ctx.createRadialGradient(sx,sy-24,3,sx,sy-24,glow);
 g.addColorStop(0,'rgba(255,210,95,.42)');
 g.addColorStop(.45,'rgba(255,110,40,.18)');
 g.addColorStop(1,'rgba(255,70,10,0)');
 ctx.fillStyle=g; ctx.beginPath(); ctx.arc(sx,sy-24,glow,0,Math.PI*2); ctx.fill();
 ctx.restore();
 ctx.fillStyle='#271507';ctx.fillRect(sx-4*scale,sy-30*scale,8*scale,32*scale);
 ctx.fillStyle='#5a3516';ctx.fillRect(sx-6*scale,sy-5*scale,12*scale,6*scale);
 ctx.fillStyle='#ffdd68';ctx.beginPath();ctx.ellipse(sx+f2*1.3,sy-39*scale,6*scale,12*scale,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#ff7a28';ctx.beginPath();ctx.ellipse(sx-f*1.8,sy-34*scale,8*scale,14*scale,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#d82815';ctx.beginPath();ctx.ellipse(sx+f*1.5,sy-30*scale,5*scale,8*scale,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='rgba(45,30,20,.55)';ctx.fillRect(sx-10*scale,sy+1*scale,20*scale,4*scale);
}
function drawTorchesForMap(){(torchSets[map]||[]).forEach((t,i)=>drawTorch(t[0],t[1],i%2?1.05:1));}


function srTilePalette(){
 const name=map;
 if(name==='town')return {base:'#23311f',a:'#2d4328',b:'#1b2819',path:'#6b5948',path2:'#817061',edge:'#463a31',stone:'#8b8178',moss:'#42633e',leaf:'#274326',leaf2:'#3e6a3d',trunk:'#4e3325',wall:'#6f6358',wallTop:'#94887d',wallDark:'#3c342f',roof:'#553025',wood:'#6a432d',water:'#245060'};
 if(name==='forest')return {base:'#101b14',a:'#16271a',b:'#0c140f',path:'#3d3529',path2:'#514737',edge:'#242016',stone:'#555d57',moss:'#325a32',leaf:'#143219',leaf2:'#275e2b',trunk:'#3b281d',wall:'#3c4333',wallTop:'#58614b',wallDark:'#1b2118',roof:'#39271d',wood:'#4a3323',water:'#1e4f5b'};
 if(name==='graveyard')return {base:'#15141d',a:'#1e1c28',b:'#101018',path:'#373341',path2:'#4b4656',edge:'#25222d',stone:'#686574',moss:'#384747',leaf:'#242638',leaf2:'#373c55',trunk:'#302a2f',wall:'#4d4857',wallTop:'#716b7a',wallDark:'#27242f',roof:'#332735',wood:'#4a3539',water:'#203a4e'};
 if(name==='marsh')return {base:'#0e1718',a:'#132224',b:'#0a1112',path:'#2b3630',path2:'#3c4c43',edge:'#1b2420',stone:'#4c5c5c',moss:'#2b5a49',leaf:'#12352d',leaf2:'#236150',trunk:'#302b23',wall:'#37454a',wallTop:'#607078',wallDark:'#1b2428',roof:'#263138',wood:'#3c3126',water:'#164b55'};
 return {base:'#171313',a:'#221d1d',b:'#100e10',path:'#4a403d',path2:'#625854',edge:'#2b2523',stone:'#625d5d',moss:'#4b463a',leaf:'#29302d',leaf2:'#414d47',trunk:'#3b2a24',wall:'#5d5756',wallTop:'#847b78',wallDark:'#312c2d',roof:'#3d2a2a',wood:'#554037',water:'#233d51'};
}
function srRect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x-cam.x),Math.round(y-cam.y),Math.round(w),Math.round(h));}
function srScreenRect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function srNoise(ix,iy){let n=(ix*374761393+iy*668265263)^(ix*iy*1274126177);n=(n^(n>>13))*1274126177;return ((n^(n>>16))>>>0)/4294967295;}
function srDrawPixelGround(m,p){
 ctx.fillStyle=p.base;ctx.fillRect(0,0,C.width,C.height);
 const ts=32;
 for(let x=-cam.x%ts-ts;x<C.width+ts;x+=ts){
   for(let y=-cam.y%ts-ts;y<C.height+ts;y+=ts){
     const wx=Math.floor((x+cam.x)/ts), wy=Math.floor((y+cam.y)/ts), n=srNoise(wx,wy);
     ctx.fillStyle=n>.62?p.a:n<.18?p.b:p.base;ctx.fillRect(x,y,ts,ts);
     if(n>.76){ctx.fillStyle='rgba(255,255,255,.045)';ctx.fillRect(x+5,y+6,7,3);ctx.fillRect(x+19,y+22,5,2)}
     else if(n<.12){ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(x+9,y+14,14,4)}
     if(n>.48&&n<.55){ctx.fillStyle=p.moss;ctx.fillRect(x+3,y+26,8,3);ctx.fillRect(x+21,y+7,6,3)}
   }
 }
}
function srDrawPathRect(x,y,w,h,p){
 srRect(x,y,w,h,p.edge);srRect(x+4,y+4,w-8,h-8,p.path);
 const ts=28;
 for(let px=x+10;px<x+w-14;px+=ts){for(let py=y+10;py<y+h-12;py+=ts){const n=srNoise(Math.floor(px/ts),Math.floor(py/ts));srRect(px,py,ts-4,ts-5,n>.5?p.path2:p.path);srRect(px+2,py+2,ts-9,3,'rgba(255,255,255,.05)');srRect(px,py+ts-8,ts-5,3,'rgba(0,0,0,.12)');}}
}
function srDrawTree(wx,wy,i,p){
 const x=wx-cam.x,y=wy-cam.y;if(x<-90||y<-110||x>C.width+90||y>C.height+90)return;
 const sway=Math.sin(worldTime*1.2+i)*2;
 ctx.save();
 srScreenRect(x+18,y+42,16,34,p.trunk);srScreenRect(x+22,y+42,4,34,'rgba(0,0,0,.20)');srScreenRect(x+16,y+72,22,7,'rgba(0,0,0,.28)');
 function blob(cx,cy,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x+cx+sway,y+cy,rx,ry,0,0,Math.PI*2);ctx.fill();}
 blob(25,20,30,23,p.leaf);blob(10,34,24,19,p.leaf);blob(42,36,24,20,p.leaf2);blob(25,44,35,21,p.leaf);
 ctx.fillStyle='rgba(255,255,255,.07)';ctx.fillRect(x+8+sway,y+22,17,4);ctx.fillRect(x+31+sway,y+32,14,3);
 ctx.fillStyle='rgba(0,0,0,.20)';ctx.fillRect(x+6+sway,y+53,38,5);
 ctx.restore();
}
function srDrawGrave(wx,wy,i,p){
 const x=wx-cam.x,y=wy-cam.y;if(x<-60||y<-80||x>C.width+60||y>C.height+80)return;
 ctx.fillStyle='rgba(0,0,0,.27)';ctx.beginPath();ctx.ellipse(x+18,y+42,26,8,0,0,7);ctx.fill();
 srScreenRect(x+4,y+8,28,36,p.stone);srScreenRect(x+7,y+11,22,30,'rgba(255,255,255,.06)');srScreenRect(x+9,y+23,18,3,'rgba(0,0,0,.18)');srScreenRect(x+16,y+14,3,20,'rgba(0,0,0,.16)');
}
function srDrawWall(w,p){
 const x=w.x-cam.x,y=w.y-cam.y;
 if(x+w.w< -80||y+w.h< -80||x>C.width+80||y>C.height+80)return;
 if(w.house){
   srScreenRect(x,y,w.w,w.h,p.wallDark);srScreenRect(x+4,y+4,w.w-8,w.h-8,p.wood);
   srScreenRect(x+8,y+8,w.w-16,Math.min(34,w.h-16),p.roof);
   for(let px=x+12;px<x+w.w-12;px+=28){srScreenRect(px,y+12,18,4,'rgba(255,230,170,.08)');srScreenRect(px,y+w.h-14,18,3,'rgba(0,0,0,.18)');}
   ctx.strokeStyle='rgba(15,9,5,.65)';ctx.lineWidth=3;ctx.strokeRect(x+.5,y+.5,w.w,w.h);
   return;
 }
 srScreenRect(x,y,w.w,w.h,p.wallDark);srScreenRect(x+3,y+3,w.w-6,w.h-6,p.wall);srScreenRect(x+5,y+5,w.w-10,Math.max(6,Math.min(18,w.h-10)),p.wallTop);
 const bw=34,bh=18;
 for(let px=x+8;px<x+w.w-12;px+=bw){for(let py=y+8;py<y+w.h-10;py+=bh){ctx.fillStyle=(Math.floor((px-x)/bw)+Math.floor((py-y)/bh))%2?p.wall:p.wallTop;ctx.fillRect(px,py,bw-4,bh-4);ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(px,py+bh-6,bw-4,3);}}
 ctx.strokeStyle='rgba(12,10,10,.65)';ctx.lineWidth=2;ctx.strokeRect(x+.5,y+.5,w.w,w.h);
}
function srDrawDoor(d,p){
 const x=d.x-cam.x,y=d.y-cam.y;srScreenRect(x,y,d.w,d.h,d.open?'rgba(95,70,45,.65)':'#2a1710');
 if(!d.open){for(let px=x+4;px<x+d.w-4;px+=14)srScreenRect(px,y+4,8,d.h-8,p.wood);srScreenRect(x+4,y+d.h/2-3,d.w-8,6,'#b27b42');srScreenRect(x+d.w-13,y+d.h/2,5,5,'#e1b55d');}
 ctx.strokeStyle=d.locked&&!player.opened[d.id]?'#e0b856':'#6c4728';ctx.lineWidth=3;ctx.strokeRect(x+.5,y+.5,d.w,d.h);
}
function srDrawChest(ch){const x=ch.x-cam.x,y=ch.y-cam.y;ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x+18,y+26,24,7,0,0,7);ctx.fill();srScreenRect(x,y+7,38,22,ch.open?'#4b3623':'#8a542b');srScreenRect(x+2,y,34,13,ch.open?'#342317':'#b07035');srScreenRect(x+6,y+11,26,5,ch.open?'#21150f':'#e4bd61');srScreenRect(x+17,y+12,5,8,'#f0d383');ctx.strokeStyle='#1b0f09';ctx.lineWidth=2;ctx.strokeRect(x+.5,y+.5,38,29);}
function drawGroundDetails(m){
 const p=srTilePalette();
 if(map==='town'){
   srDrawPathRect(250,585,1310,105,p);srDrawPathRect(810,175,130,790,p);
   srDrawPathRect(420,470,320,95,p);srDrawPathRect(920,465,310,95,p);
   for(let i=0;i<18;i++){srRect(180+i*72,742+Math.sin(i)*8,26,18,'rgba(85,60,38,.32)');}
 }
 if(map==='forest'||map==='marsh'){
   for(let i=0;i<7;i++)srDrawPathRect(80+i*235,520+Math.sin(i*1.4)*55,210,54,p);
 }
 if(map==='graveyard'){
   srDrawPathRect(760,0,210,880,p);srDrawPathRect(260,620,1010,90,p);
   for(let i=0;i<34;i++)srDrawGrave(180+(i*137)%1300,180+(i*211)%760,i,p);
 }
 if(map==='dungeon'||map==='fortress'||map==='ruins'){
   for(let i=0;i<26;i++){let x=(i*197)%m.w-cam.x,y=(i*113)%m.h-cam.y;ctx.fillStyle='rgba(255,80,130,.12)';ctx.beginPath();ctx.arc(x,y,32,0,7);ctx.fill();}
 }
}

function drawNpcMarker(n){
 const sx=n.x-cam.x+14, sy=n.y-cam.y-42; let mark='';
 if(n.role==='quest' && player.quest<2)mark='!';
 else if(n.role==='bounty' && bounties.some(b=>!b.done && (player.kills[Object.keys(b.need)[0]]||0)>=b.need[Object.keys(b.need)[0]]))mark='!';
 else if(n.role==='shop'||n.role==='potions'||n.role==='bank')mark='$';
 if(!mark)return;
 const bounce=Math.sin(worldTime*6+n.x*.01)*3;
 ctx.save();ctx.textAlign='center';ctx.font='bold 22px Georgia';
 ctx.fillStyle=mark==='!'?'#ffe36a':'#8ff0a4';ctx.strokeStyle='#1a0d05';ctx.lineWidth=4;ctx.strokeText(mark,sx,sy+bounce);ctx.fillText(mark,sx,sy+bounce);
 ctx.restore();
}



/* v24.9 shared decorative obstacle system
   One single source of truth for drawn trees/graves and their collision boxes.
   This prevents trees inside walls and makes the same visible tree block the player. */
function srBaseBlockersForDecor(m){
  return [...(m.walls||[]),...(m.doors||[]).filter(d=>!d.open).map(d=>({x:d.x,y:d.y,w:d.w,h:d.h}))];
}
function srPathRectsForDecor(name){
  if(name==='town')return [
    {x:250,y:585,w:1310,h:105},{x:810,y:175,w:130,h:790},
    {x:420,y:470,w:320,h:95},{x:920,y:465,w:310,h:95},
    {x:520,y:430,w:130,h:130},{x:1010,y:425,w:130,h:135},
    {x:1280,y:800,w:130,h:95},{x:680,y:630,w:120,h:90},
    {x:330,y:600,w:90,h:90},{x:760,y:540,w:90,h:110},{x:1120,y:535,w:90,h:120},{x:1450,y:500,w:120,h:100}
  ];
  if(name==='forest'||name==='marsh')return Array.from({length:7},(_,i)=>({x:80+i*235,y:520+Math.sin(i*1.4)*55,w:210,h:54}))
    .concat([{x:0,y:470,w:125,h:245},{x:790,y:0,w:280,h:120},{x:1610,y:920,w:280,h:180},{x:700,y:900,w:780,h:120}]);
  if(name==='graveyard')return [{x:760,y:0,w:210,h:880},{x:260,y:620,w:1010,h:90},{x:820,y:60,w:160,h:150},{x:820,y:40,w:160,h:160}];
  return [];
}
function srDecorSafe(full, m){
  if(full.x<20||full.y<20||full.x+full.w>m.w-20||full.y+full.h>m.h-20)return false;
  if(srBaseBlockersForDecor(m).some(b=>rects(full,b)))return false;
  if(srPathRectsForDecor(map).some(b=>rects(full,b)))return false;
  if((m.exits||[]).some(e=>rects(full,{x:e.x-44,y:e.y-44,w:e.w+88,h:e.h+88})))return false;
  if((m.doors||[]).some(d=>rects(full,{x:d.x-54,y:d.y-54,w:d.w+108,h:d.h+108})))return false;
  if((m.npcs||[]).some(n=>rects(full,{x:n.x-54,y:n.y-64,w:136,h:148})))return false;
  if((m.chests||[]).some(c=>rects(full,{x:c.x-55,y:c.y-55,w:140,h:130})))return false;
  return true;
}
function srDecorationsForMap(m){
  const out=[];
  if(!m)return out;
  if(['town','forest','marsh'].includes(map)){
    for(let i=0;i<55;i++){
      const wx=(i*137)%m.w, wy=(i*211)%m.h;
      const full={x:wx-2,y:wy-8,w:62,h:92};
      const hit={x:wx+7,y:wy+39,w:42,h:42,tree:true};
      if(srDecorSafe(full,m))out.push({kind:'tree',wx,wy,i,hit});
    }
  } else if(map==='graveyard'){
    for(let i=0;i<34;i++){
      const wx=180+(i*137)%1300, wy=180+(i*211)%760;
      const full={x:wx-4,y:wy-4,w:50,h:62};
      const hit={x:wx+3,y:wy+14,w:34,h:35,grave:true};
      if(srDecorSafe(full,m))out.push({kind:'grave',wx,wy,i,hit});
    }
  }
  return out;
}
function srVisibleObstacleRects(){
  const m=cur(), out=[];
  srDecorationsForMap(m).forEach(o=>out.push(o.hit));
  (m.chests||[]).forEach(c=>{ if(!c.open)out.push({x:c.x+1,y:c.y+5,w:38,h:27,chest:true}); });
  const v19=window.DARK_REALM_RPG_V19;
  if(v19){
    ((v19.water&&v19.water[map])||[]).forEach(w=>out.push({x:w.x,y:w.y,w:w.w,h:w.h,water:true}));
    ((v19.campfires&&v19.campfires[map])||[]).forEach(f=>out.push({x:f[0]-24,y:f[1]-22,w:48,h:38,fire:true}));
  }
  return out;
}
window.srVisibleObstacleRects=srVisibleObstacleRects;

function drawWorld(){
 let m=cur(), p=srTilePalette();
 srDrawPixelGround(m,p);
 drawGroundDetails(m);
 drawLivingWorld();
 srDecorationsForMap(m).forEach(o=>{
   if(o.kind==='grave')srDrawGrave(o.wx,o.wy,o.i,p);
   else srDrawTree(o.wx,o.wy,o.i,p);
 });
 m.walls.forEach(w=>srDrawWall(w,p));
 m.doors.forEach(d=>srDrawDoor(d,p));
 drawTorchesForMap();
 m.exits.forEach(e=>{ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(110,75,255,.16)';ctx.fillRect(e.x-cam.x,e.y-cam.y,e.w,e.h);ctx.strokeStyle='rgba(185,155,255,.25)';ctx.lineWidth=2;ctx.strokeRect(e.x-cam.x+.5,e.y-cam.y+.5,e.w,e.h);ctx.restore();});
 if(m.gate&&m.gate.alive){let g=m.gate, pulse=1+Math.sin(worldTime*5)*.08;ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(155,70,255,.42)';ctx.lineWidth=18;ctx.beginPath();ctx.arc(g.x-cam.x,g.y-cam.y,52*pulse,0,7);ctx.stroke();ctx.restore();ctx.fillStyle='#0b0612';ctx.beginPath();ctx.arc(g.x-cam.x,g.y-cam.y,48*pulse,0,7);ctx.fill();ctx.strokeStyle='#8b37ff';ctx.lineWidth=8;ctx.stroke();for(let i=0;i<8;i++){ctx.fillStyle='rgba(190,115,255,.65)';let a=worldTime*2+i*.78;ctx.fillRect(g.x-cam.x+Math.cos(a)*42,g.y-cam.y+Math.sin(a)*42,4,4)}ctx.fillStyle='#f44';ctx.fillRect(g.x-cam.x-45,g.y-cam.y-68,90*(g.hp/g.max),7)}
 if(m.boss&&m.boss.alive){/* drawn as enemy */}
 drops.forEach(d=>{ctx.fillStyle=d.rarity==='epic'?'#b75cff':d.rarity==='rare'?'#5fc4ff':'#e8d184';ctx.fillRect(d.x-cam.x,d.y-cam.y,14,14);ctx.strokeStyle='rgba(0,0,0,.45)';ctx.strokeRect(d.x-cam.x+.5,d.y-cam.y+.5,14,14)});
 (m.chests||[]).forEach(ch=>srDrawChest(ch));
 m.npcs.forEach(n=>{drawSprite(n.x,n.y,'npc','down',n.anim||0,0,!!n.walking,n);drawNpcMarker(n);ctx.fillStyle='#f8d58a';ctx.textAlign='center';ctx.font='13px Georgia';ctx.strokeStyle='rgba(0,0,0,.65)';ctx.lineWidth=3;ctx.strokeText(n.name,n.x-cam.x+14,n.y-cam.y-8);ctx.fillText(n.name,n.x-cam.x+14,n.y-cam.y-8)}); drawSpeechBubbles();
 enemies.forEach(e=>{drawSprite(e.x,e.y,e.type,'down',e.anim,e.hitT);ctx.fillStyle='#4b1111';ctx.fillRect(e.x-cam.x-4,e.y-cam.y-10,42,5);ctx.fillStyle=e.elite?'#8a6cff':'#e33';ctx.fillRect(e.x-cam.x-4,e.y-cam.y-10,42*(e.hp/e.max),5); if(e.elite){ctx.fillStyle='#bda9ff';ctx.font='10px Georgia';ctx.textAlign='center';ctx.fillText('Elite',e.x-cam.x+16,e.y-cam.y-15)}});
 if(player.pet&&player.pet.active)drawSprite(player.pet.x,player.pet.y,'pet','down',player.anim,0,player.pet.moving);
 drawMountUnderPlayer(); drawSprite(player.x,player.y,'player',player.dir,player.anim,player.hitT,player.moving);
 slashes.forEach(s=>{const wid=player.gear.weapon||'sword';const col=wid==='shadowblade'?'165,185,205':wid==='eclipse'||wid==='soulfang'?'190,112,255':wid==='gatebreaker'?'255,210,90':wid==='axe'?'220,235,245':'245,235,190';ctx.strokeStyle='rgba('+col+','+s.t+')';ctx.lineWidth=5+(s.combo||1);ctx.beginPath();ctx.arc(s.x-cam.x,s.y-cam.y,38+(s.combo||1)*4,s.a,s.a+1.45);ctx.stroke();});
 particles.forEach(p=>{ctx.fillStyle=p.c;ctx.fillRect(p.x-cam.x,p.y-cam.y,p.s,p.s)}); damageTexts.forEach(t=>{ctx.fillStyle=t.c;ctx.font='bold 18px Georgia';ctx.fillText(t.txt,t.x-cam.x,t.y-cam.y)});
 drawWeatherAndLight(); drawMinimap(); drawComboCounter(); drawQuestBanners();
}
function drawQuestBanners(){questBanners.forEach((b,i)=>{let a=Math.min(1,b.life);ctx.save();ctx.globalAlpha=a;ctx.fillStyle='rgba(20,10,4,.78)';ctx.strokeStyle='#d6a85a';ctx.lineWidth=3;let y=72+i*64;ctx.fillRect(C.width/2-250,y,500,54);ctx.strokeRect(C.width/2-250,y,500,54);ctx.textAlign='center';ctx.fillStyle='#ffd36a';ctx.font='bold 24px Georgia';ctx.fillText(b.title,C.width/2,y+24);ctx.fillStyle='#fff0c8';ctx.font='15px Georgia';ctx.fillText(b.sub,C.width/2,y+43);ctx.restore();});}

function drawSoftCloud(cl){
 const sx=cl.x-cam.x*.18, sy=cl.y-cam.y*.08+Math.sin(worldTime*.35+cl.phase)*5, s=cl.s;
 ctx.save();
 ctx.globalAlpha=cl.a;
 ctx.fillStyle='rgba(238,232,215,.88)';
 const blobs=[[-38,0,34,15],[-14,-10,34,22],[14,-8,42,20],[44,0,31,14],[6,7,76,16]];
 blobs.forEach(b=>{ctx.beginPath();ctx.ellipse(sx+b[0]*s,sy+b[1]*s,b[2]*s,b[3]*s,0,0,Math.PI*2);ctx.fill();});
 ctx.globalAlpha=cl.a*.32;
 ctx.fillStyle='rgba(75,68,84,.9)';
 ctx.beginPath();ctx.ellipse(sx+12*s,sy+14*s,74*s,15*s,0,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawWindAndAmbience(m){
 const outdoor=!['marrisHouse','guildHall','tavern'].includes(map);
 if(!outdoor)return;
 // soft parallax clouds
 clouds.forEach(cl=>{cl.x+=cl.vx*.016;if(cl.x>cur().w+420)cl.x=-420;drawSoftCloud(cl);});
 // small moving grass sparks / leaves
 for(let i=0;i<55;i++){
   const gx=((i*97 + Math.sin(worldTime*.55+i)*12)%m.w)-cam.x;
   const gy=((i*53)%m.h)-cam.y;
   if(gx<-10||gy<-10||gx>C.width+10||gy>C.height+10)continue;
   ctx.strokeStyle=map==='marsh'?'rgba(100,150,120,.20)':map==='graveyard'?'rgba(130,135,150,.16)':'rgba(130,170,95,.18)';
   ctx.lineWidth=1;
   ctx.beginPath();
   ctx.moveTo(gx,gy);
   ctx.lineTo(gx+Math.sin(worldTime*2+i)*5,gy-7);
   ctx.stroke();
 }
}
function updateGuardsCombat(dt){
 const guards=(cur().npcs||[]).filter(n=>n.role==='guard'||n.style==='guard');
 guards.forEach(g=>{
   g.guardCd=Math.max(0,(g.guardCd||0)-dt);
   const target=enemies.filter(e=>dist(g,e)<230).sort((a,b)=>dist(g,a)-dist(g,b))[0];
   if(!target)return;
   g.say='For Rivertown!'; g.sayT=Math.max(g.sayT||0,.8);
   if(g.guardCd<=0){
     g.guardCd=.85;
     target.hp-=12+Math.floor(player.level*1.5);
     target.hitT=.18;
     damageTexts.push({x:target.x,y:target.y,txt:'Guard '+(12+Math.floor(player.level*1.5)),c:'#9bd6ff',life:.75});
     particles.push({x:target.x+16,y:target.y+20,vx:rnd(-60,60),vy:rnd(-60,60),s:4,c:'#9bd6ff',life:.35});
     audio.play('hit');
     if(target.hp<=0)killEnemy(target);
   }
 });
}
function updateDynamicAudio(dt){
 if(!audio.music)return;
 const bossNear=enemies.some(e=>e.type==='boss'&&dist(e,player)<720);
 const combatNear=enemies.some(e=>dist(e,player)<330);
 const targetRate=bossNear?1.08:combatNear?1.04:1;
 audio.music.playbackRate += (targetRate-audio.music.playbackRate)*Math.min(1,dt*2);
 if(audio.musicVol>0){
   const targetVol=audio.musicVol*(bossNear?1:combatNear?.9:.72);
   audio.music.volume += (targetVol-audio.music.volume)*Math.min(1,dt*2);
 }
}

function drawWeatherAndLight(){
 let m=cur();
 drawWindAndAmbience(m);
 if(player.shadowRealm){ctx.fillStyle='rgba(76,20,110,.20)';ctx.fillRect(0,0,C.width,C.height);}
 let night=(Math.sin(worldTime*.035)+1)/2;
 ctx.fillStyle='rgba(8,10,28,'+(0.16+night*0.26)+')';ctx.fillRect(0,0,C.width,C.height);
 if(weather==='mist'){
   for(let i=0;i<12;i++){
     const x=(i*213+worldTime*(8+i%3*3))%(C.width+360)-180;
     const y=(i*77+Math.sin(worldTime*.4+i)*18)%C.height;
     const g=ctx.createRadialGradient(x,y,10,x,y,130);
     const col=map==='fortress'||player.shadowRealm?'120,60,170':map==='forest'?'170,205,170':map==='graveyard'?'170,175,205':'195,195,215';
     g.addColorStop(0,'rgba('+col+',.09)');
     g.addColorStop(1,'rgba('+col+',0)');
     ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,170,32,0,0,Math.PI*2);ctx.fill();
   }
 } else {
   for(let i=0;i<120;i++){
     ctx.strokeStyle='rgba(160,185,255,.28)';
     let x=(i*47+worldTime*95)%C.width;
     let y=(i*83+worldTime*255)%C.height;
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5,y+16);ctx.stroke();
   }
 }
}
function drawMinimap(){let m=cur(),x=C.width-160,y=C.height-150,w=140,h=110;ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#a3773e';ctx.strokeRect(x,y,w,h);ctx.fillStyle='#7cff7c';ctx.fillRect(x+player.x/m.w*w-2,y+player.y/m.h*h-2,4,4);enemies.forEach(e=>{ctx.fillStyle='#ff5555';ctx.fillRect(x+e.x/m.w*w-2,y+e.y/m.h*h-2,4,4)});m.npcs.forEach(n=>{ctx.fillStyle='#ffd36a';ctx.fillRect(x+n.x/m.w*w-2,y+n.y/m.h*h-2,4,4)});(m.chests||[]).filter(c=>!c.open).forEach(c=>{ctx.fillStyle='#68d8ff';ctx.fillRect(x+c.x/m.w*w-2,y+c.y/m.h*h-2,4,4)});ctx.fillStyle='#e0b0ff';ctx.font='11px Georgia';ctx.fillText('Corruption '+Math.floor(player.corruption||0)+'%',x+8,y+h-8)}


function drawLivingWorld(){
 if(map==='town'){
   birds.forEach(b=>{b.x+=b.vx*.016; if(b.x>cur().w+80)b.x=-80; const sx=b.x-cam.x, sy=b.y-cam.y+Math.sin(worldTime*5+b.flap)*6; ctx.fillStyle='#2b241d'; ctx.fillRect(sx,sy,7,3); ctx.fillRect(sx+7,sy-2,8,2); ctx.fillRect(sx-8,sy-2,8,2);});
   cats.forEach(c=>{c.t+=.016;c.x+=Math.sin(c.t*.7)*.25*c.dir; const sx=c.x-cam.x, sy=c.y-cam.y; ctx.fillStyle='#34251d'; ctx.fillRect(sx,sy,24,10); ctx.fillRect(sx+18,sy-8,9,9); ctx.fillStyle='#ffe17a';ctx.fillRect(sx+21,sy-5,2,2); ctx.fillStyle='#34251d';ctx.fillRect(sx-6,sy-4,8,3);});
   smokePuffs.forEach((p,i)=>{let sx=p.x-cam.x+Math.sin(worldTime+i)*8, sy=p.y-cam.y-((worldTime*12+i*23)%90); ctx.fillStyle='rgba(190,180,160,.12)'; ctx.beginPath(); ctx.arc(sx,sy,10+(i%3)*3,0,7); ctx.fill();});
 }
}
function drawSpeechBubbles(){(cur().npcs||[]).forEach(n=>{if(!n.sayT)return;let sx=n.x-cam.x+14,sy=n.y-cam.y-62;ctx.save();ctx.globalAlpha=clamp(n.sayT,0,1);ctx.fillStyle='rgba(255,242,190,.92)';ctx.strokeStyle='#3a2413';ctx.lineWidth=2;ctx.fillRect(sx-70,sy-22,140,26);ctx.strokeRect(sx-70,sy-22,140,26);ctx.fillStyle='#2a160b';ctx.font='12px Georgia';ctx.textAlign='center';ctx.fillText(n.say||'Stay safe.',sx,sy-5);ctx.restore();});}
function drawComboCounter(){if(player.combo>1&&player.comboTimer>0){ctx.save();ctx.textAlign='center';ctx.font='bold 24px Georgia';ctx.strokeStyle='#201006';ctx.lineWidth=4;ctx.fillStyle=player.combo===3?'#ffe36a':'#fff0c0';ctx.strokeText(player.combo+' HIT COMBO',C.width/2,115);ctx.fillText(player.combo+' HIT COMBO',C.width/2,115);ctx.restore();}}
function updateLivingWorld(dt){
 (cur().npcs||[]).forEach(n=>{n.sayT=Math.max(0,(n.sayT||0)-dt); if(!n.sayT&&Math.random()<dt*.035){const lines=['The Gate grows stronger...','Keep the doors closed.','I heard noises outside.','May the light guide you.','Good steel saves lives.'];n.say=lines[Math.floor(Math.random()*lines.length)];n.sayT=2.5;}});
 shadowStormTimer-=dt; if(shadowStormTimer<=0&&!['marrisHouse','guildHall','tavern'].includes(map)){shadowStormTimer=160+rnd(0,80);player.shadowStorms=(player.shadowStorms||0)+1;weather='rain';banner('SHADOW STORM','Corrupted enemies arrive');audio.play('gate');screenShake=.5;['void','skel','wolf','knight'].forEach((t,i)=>enemies.push(makeEnemy(t,player.x+rnd(-420,420),player.y+rnd(-320,320))));}
 roamingBossTimer-=dt; if(roamingBossTimer<=0&&!['town','marrisHouse','guildHall','tavern'].includes(map)){roamingBossTimer=230+rnd(0,80);let e=makeEnemy('knight',player.x+rnd(-500,500),player.y+rnd(-350,350));e.name='Roaming Shadow Knight';e.type='boss';e.hp=e.max=360;e.dmg=24;e.speed=62;e.phase=1;enemies.push(e);banner('ROAMING BOSS','Shadow Knight has appeared');audio.play('boss');}
 screenShake=Math.max(0,screenShake-dt);
}
function drawNpcPortrait(n){
 const st=(n&&n.style)||'villager'; const colors={elder:['#ded2b4','#5e4a74','#d2b16d'],blacksmith:['#352015','#5a3422','#c77a35'],herbalist:['#65351e','#376039','#9bd169'],guard:['#8f98a8','#40536b','#b7c5d6'],banker:['#4b2b19','#6f4a24','#e2c37a'],ranger:['#3d2b1c','#2e5931','#9a6c3a'],hermit:['#d6d0c0','#4c3c32','#8d7552']}[st]||['#4b2b19','#6b5a2d','#8a7438'];
 return `<div class="portraitBox"><div class="portraitHead" style="background:${colors[0]}"></div><div class="portraitBody" style="background:${colors[1]};border-color:${colors[2]}"></div></div>`;
}

function updateNpcPatrols(dt){(cur().npcs||[]).forEach(n=>{n.walking=false;if(!n.patrol||n.patrol.length<2)return;let target=n.patrol[n.pi||0],d=Math.hypot(target.x-n.x,target.y-n.y);if(d<8){n.pi=((n.pi||0)+1)%n.patrol.length;return;}n.x+=(target.x-n.x)/d*38*dt;n.y+=(target.y-n.y)/d*38*dt;n.walking=true;n.anim=(n.anim||0)+dt;npcStepTimer-=dt;if(npcStepTimer<=0&&dist(n,player)<360){npcStepTimer=.55;audio.playFootstep('npcstep');}});}
function updateWorldEvents(dt){if(['marrisHouse','guildHall'].includes(map))return;invasionTimer-=dt;if(invasionTimer<=0){invasionTimer=95+rnd(0,50);let pool=['skel','wolf','void','knight'];for(let i=0;i<5;i++){let t=pool[Math.floor(Math.random()*pool.length)];enemies.push(makeEnemy(t,player.x+rnd(-320,320),player.y+rnd(-260,260)));}toast('World Event: Shadow invasion!');audio.chord([82,123,164],.5,.16);}}
function renderBounties(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Bounty Board</h2>'+bounties.map(b=>{let k=Object.keys(b.need)[0],need=b.need[k],have=player.kills[k]||0;let ready=have>=need&&!b.done;return `<div class="item"><span><b>${b.done?'✓ ':''}${b.title}</b><br><small>${have}/${need} ${k} · reward ${b.rewardGold}g + ${b.rewardXp}xp</small></span><button onclick="claimBounty('${b.id}')" ${ready?'':'disabled'}>Claim</button></div>`}).join('')+'<button onclick="closeWin()">Close</button>'}
window.claimBounty=(id)=>{let b=bounties.find(x=>x.id===id);if(!b||b.done)return;let k=Object.keys(b.need)[0];if((player.kills[k]||0)<b.need[k])return toast('Bounty not finished');b.done=true;gain(b.rewardXp,b.rewardGold);toast('Bounty complete: '+b.title);renderBounties()};

function moveEntity(o,dx,dy,dt){let nx=o.x+dx*dt,ny=o.y+dy*dt;if(pass(nx,o.y,o.w,o.h))o.x=nx;if(pass(o.x,ny,o.w,o.h))o.y=ny}
function update(dt){if(!started)return;worldTime+=dt; updateLivingWorld(dt); updateWorldEvents(dt); updateNpcPatrols(dt); updateGuardsCombat(dt); updateV14Systems(dt); updateDynamicAudio(dt); C.style.transform=screenShake>0?`translate(${rnd(-4,4)*screenShake}px,${rnd(-4,4)*screenShake}px)`:''; player.atkCd=Math.max(0,player.atkCd-dt);player.attackT=Math.max(0,(player.attackT||0)-dt);player.hitT=Math.max(0,player.hitT-dt);player.comboTimer=Math.max(0,(player.comboTimer||0)-dt);if(player.comboTimer<=0)player.combo=0;let dx=0,dy=0;if(keys.z||keys.ArrowUp)dy--;if(keys.s||keys.ArrowDown)dy++;if(keys.q||keys.ArrowLeft)dx--;if(keys.d||keys.ArrowRight)dx++;player.moving=!!(dx||dy);if(player.moving){player.anim+=dt;footstepTimer-=dt;if(footstepTimer<=0){footstepTimer=.34;audio.playFootstep('footstep');}}else{player.anim=0;footstepTimer=0;}let l=Math.hypot(dx,dy)||1;if(dx||dy){moveEntity(player,dx/l*playerMoveSpeed(),dy/l*playerMoveSpeed(),dt);player.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}let tx=clamp(player.x-C.width/2,0,Math.max(0,cur().w-C.width));let ty=clamp(player.y-C.height/2,0,Math.max(0,cur().h-C.height));cam.x+=(tx-cam.x)*Math.min(1,dt*8);cam.y+=(ty-cam.y)*Math.min(1,dt*8);
 cur().exits.forEach(e=>{if(rects(player,e))changeMap(e.to,e.tx,e.ty)});
 if(player.pet&&player.pet.active){let pd=dist(player.pet,player); player.pet.moving=false; if(pd>55){let dx=(player.x-player.pet.x)/pd,dy=(player.y-player.pet.y)/pd; moveEntity(player.pet,dx*120,dy*120,dt); player.pet.moving=true;}}
 enemies.forEach(e=>{e.anim+=dt;e.atk=Math.max(0,e.atk-dt);e.hitT=Math.max(0,e.hitT-dt);let d=dist(e,player);if(d<420){let dx=(player.x-e.x)/d,dy=(player.y-e.y)/d; if(d>35) moveEnemy(e,dx*e.speed,dy*e.speed,dt); else if(e.atk<=0){hurtPlayer(Math.max(1,e.dmg-totalArmor()));e.atk=1.2}} if(player.pet&&player.pet.active&&dist(e,player.pet)<55&&player.pet.atk<=0){damageEnemy(e,5+player.level*2);player.pet.atk=.9}}); if(player.pet)player.pet.atk=Math.max(0,player.pet.atk-dt);
 slashes=slashes.filter(s=>(s.t-=dt*2)>0);particles=particles.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;return p.life>0});damageTexts=damageTexts.filter(t=>{t.y-=35*dt;t.life-=dt;return t.life>0});questBanners=questBanners.filter(b=>{b.life-=dt;return b.life>0}); if(toastT>0){toastT-=dt;if(toastT<=0)UI.toast.textContent=''} updateUI();}
function moveEnemy(e,dx,dy,dt){let nx=e.x+dx*dt,ny=e.y+dy*dt;let r={x:nx,y:e.y,w:e.w,h:e.h};if(!solidRects().some(s=>rects(r,s)))e.x=nx;r={x:e.x,y:ny,w:e.w,h:e.h};if(!solidRects().some(s=>rects(r,s)))e.y=ny}
function hurtPlayer(n){player.hp-=n;player.hitT=.25;screenShake=Math.max(screenShake,.18);audio.beep(130,.08,'sawtooth',.12);damageTexts.push({x:player.x,y:player.y,txt:'-'+n,c:'#ff6262',life:.8});if(player.hp<=0){player.hp=player.maxHp;player.x=360;player.y=620;map='town';spawnEnemies();toast('You were rescued in Rivertown')}}
function attack(x,y){if(player.atkCd>0)return;player.combo=(player.comboTimer>0?((player.combo||0)%3)+1:1);player.comboTimer=.9;player.atkCd=player.combo===3?.48:.34;let ang=Math.atan2(y-(player.y-cam.y),x-(player.x-cam.x));player.attackT=.28;player.attackA=ang;audio.playSwing();slashes.push({x:player.x+14,y:player.y+18,a:ang-.8,t:1,combo:player.combo});let dmg=player.dmg+(player.gear.weapon?items[player.gear.weapon].dmg:0)+Math.floor(rnd(0,6))+(player.combo===3?8:0);let world={x:x+cam.x,y:y+cam.y};let hit=false;enemies.forEach(e=>{if(dist(e,world)<65||dist(e,player)<58){damageEnemy(e,dmg);hit=true}});let g=cur().gate;if(g&&g.alive&&dist(g,{x:world.x,y:world.y})<85){g.hp-=dmg;hit=true;audio.play('gate');damageTexts.push({x:g.x,y:g.y-55,txt:'-'+dmg,c:'#d8b0ff',life:.8});for(let i=0;i<13;i++)particles.push({x:g.x,y:g.y,vx:rnd(-110,110),vy:rnd(-110,110),s:4,c:'#9b5cff',life:.55});if(g.hp<=0){g.alive=false;player.quest=Math.max(player.quest,2);player.corruption=clamp((player.corruption||0)+12,0,100);gain(90,80);banner('DEATH GATE DESTROYED','+90 XP · +80 gold');toast('Death Gate destroyed! Corruption rises')}} if(!hit) audio.beep(180,.04,'triangle',.05)}
function damageEnemy(e,dmg){let crit=Math.random()<.15; if(crit)dmg*=2;e.hp-=dmg;if(e.type==='boss'&&e.hp<e.max*.5&&e.phase===1){e.phase=2;e.speed+=25;e.dmg+=8;banner(e.name+' PHASE 2','The boss becomes enraged');audio.play('boss');for(let i=0;i<18;i++)particles.push({x:e.x,y:e.y,vx:rnd(-160,160),vy:rnd(-160,160),s:5,c:'#ff4f86',life:.9});}e.hitT=.22;let kd=dist(e,player)||1;e.x+=(e.x-player.x)/kd*10;e.y+=(e.y-player.y)/kd*10;audio.play(crit?'crit':'hit'); if(crit)screenShake=Math.max(screenShake,.35);damageTexts.push({x:e.x,y:e.y,txt:(crit?'CRIT ':'')+dmg,c:crit?'#ffe36a':'#fff',life:.9});for(let i=0;i<7;i++)particles.push({x:e.x+15,y:e.y+20,vx:rnd(-85,85),vy:rnd(-85,85),s:3,c:crit?'#ffe36a':'#b31616',life:.45});if(e.hp<=0)killEnemy(e)}
function killEnemy(e){enemies=enemies.filter(a=>a!==e); if((player.combo||0)===3){banner('EXECUTION','Final combo strike');screenShake=Math.max(screenShake,.45);} player.kills[e.type]=(player.kills[e.type]||0)+1;audio.play('death');for(let i=0;i<16;i++)particles.push({x:e.x+15,y:e.y+18,vx:rnd(-130,130),vy:rnd(-130,130),s:rnd(2,5),c:e.type==='skel'?'#d7d0b9':e.type==='void'?'#b06cff':'#9b1d1d',life:rnd(.35,.9)});gain(e.type==='boss'?180:35,e.type==='boss'?160:18); if(e.type==='boss'){cur().boss.alive=false;if(e.name==='The Shadow King'){player.quest=5;player.corruption=0;banner('THE SHADOW KING DEFEATED','New Game+ is ready');toast('The Shadow King is defeated! New Game+ ready!')}else{player.quest=5;banner(e.name+' DEFEATED','Boss reward earned');toast(e.name+' defeated!')}} if(Math.random()<.6){let pool=['potion','sword','armor','axe','plate','mana','fang','bone']; if(Math.random()<.12)pool.push('crystal','shadowblade','shadowmail','bonehelm');let id=pool[Math.floor(Math.random()*pool.length)];drops.push({id,x:e.x,y:e.y,rarity:items[id].rarity}); if(['rare','epic','legendary'].includes(items[id].rarity)) audio.play('chest')}}
function gain(xp,gold){player.xp+=xp;player.gold+=gold;while(player.xp>=player.next){player.xp-=player.next;player.level++;player.next=Math.floor(player.next*1.45);player.maxHp+=18;player.maxMp+=6;player.hp=player.maxHp;player.dmg+=3;player.skillPoints=(player.skillPoints||0)+1;player.statPoints=(player.statPoints||0)+2;audio.play('levelup');banner('LEVEL UP','Level '+player.level+' · Skill point gained');toast('Level up! Skill point gained! Level '+player.level)} }
function isHoverInteract(x,y){let world={x:x+cam.x,y:y+cam.y};return cur().doors.some(d=>world.x>=d.x&&world.x<=d.x+d.w&&world.y>=d.y&&world.y<=d.y+d.h&&dist(player,{x:d.x+d.w/2,y:d.y+d.h/2})<100)||cur().npcs.some(n=>dist(n,world)<42&&dist(n,player)<100)||(cur().chests||[]).some(c=>!c.open&&world.x>=c.x&&world.x<=c.x+34&&world.y>=c.y&&world.y<=c.y+24&&dist(player,c)<95)||drops.some(d=>dist(d,world)<28)}
function clickDoorOrNpc(x,y){let world={x:x+cam.x,y:y+cam.y};let d=cur().doors.find(d=>world.x>=d.x&&world.x<=d.x+d.w&&world.y>=d.y&&world.y<=d.y+d.h&&dist(player,{x:d.x+d.w/2,y:d.y+d.h/2})<95);if(d){if(d.locked&&!player.opened[d.id]){if(player.inv.includes('key')){player.opened[d.id]=true;d.locked=false;toast('Door unlocked')}else return toast('Locked. You need Old Gate Key.')}d.open=!d.open;audio.play('door');return true}let n=cur().npcs.find(n=>dist(n,{x:world.x,y:world.y})<42&&dist(n,player)<95);if(n){talk(n);return true}let drop=drops.find(d=>dist(d,world)<28);if(drop){player.inv.push(drop.id);drops=drops.filter(a=>a!==drop);toast('Picked up '+items[drop.id].name);audio.play('gold');return true}let ch=(cur().chests||[]).find(c=>!c.open&&world.x>=c.x&&world.x<=c.x+34&&world.y>=c.y&&world.y<=c.y+24&&dist(player,c)<90);if(ch){if(['shadowVault','forestSecret'].includes(ch.id)&&!player.inv.includes('treasuremap'))return toast('A treasure map is needed to reveal this chest.');ch.open=true;player.inv.push(ch.loot);toast('Chest opened: '+items[ch.loot].name);audio.play('chest');banner(items[ch.loot].rarity==='legendary'?'LEGENDARY TREASURE':'TREASURE FOUND',items[ch.loot].name);return true}return false}
function talk(n){audio.beep(420,.08,'sine',.1);UI.dlg.classList.remove('hidden');let html=drawNpcPortrait(n)+`<b>${n.name}</b><p>`;if(n.role==='quest'){if(player.quest===0)html+='The Shadow has returned. Go south to the graveyard and destroy the Death Gate.';else if(player.quest===1)html+='The Death Gate still breathes. Strike it until it breaks.';else html+='You are becoming the hero Rivertown needs.';html+=`</p><button class="choice" onclick="acceptQuest()">Accept / continue quest</button>`}else if(n.role==='shop')html+='Need steel? I sell weapons, armor and keys.</p><button class="choice" onclick="openShop(\'blacksmith\')">Open blacksmith shop</button>';else if(n.role==='potions')html+='Potions keep heroes alive.</p><button class="choice" onclick="openShop(\'potion\')">Open potion shop</button>';else if(n.role==='bounty')html+='The board pays for monster heads. Complete a bounty and claim the reward.</p><button class="choice" onclick="renderBounties()">Open bounty board</button>';else if(n.role==='bank')html+='I can store your items safely inside the Rivertown vault.</p><button class="choice" onclick="renderBank()">Open bank</button>';else if(n.role==='tavern')html+='Welcome to the tavern. Rumors say treasure maps reveal hidden legendary chests.</p><button class="choice" onclick="renderTavern()">Ask for rumors</button>';else if(n.role==='rumor')html+='I saw a strange chest near old stones. A treasure map might reveal its secret.</p><button class="choice" onclick="useTreasureMap()">Use Treasure Map</button>';else html+='Keep the gate closed when monsters chase you.</p>'; html+=`<button class="choice" onclick="closeDialogue()">Close</button>`;UI.dlg.innerHTML=html}
window.acceptQuest=()=>{if(player.quest===0){player.quest=1;banner('QUEST ACCEPTED','Destroy the Death Gate');toast('Quest accepted: Destroy the Death Gate')}else toast('Quest updated');closeDialogue();updateQuest()}; window.closeDialogue=()=>UI.dlg.classList.add('hidden');
window.openShop=(kind)=>{closeDialogue();let shop=kind==='potion'?['potion','mana']:['sword','bow','axe','shadowblade','armor','plate','shadowmail','key'];UI.win.classList.remove('hidden');UI.win.innerHTML=`<h2>${kind==='potion'?'Potion Merchant':'Blacksmith'}</h2>`+shop.map(id=>{let it=items[id];return `<div class="item"><span class="${it.rarity}">${it.name}<br><small>${statLine(it)} · ${it.value} gold</small></span><button onclick="buy('${id}')">Buy</button></div>`}).join('')+`<button onclick="closeWin()">Close</button>`}
window.buy=(id)=>{let it=items[id];if(player.gold<it.value)return toast('Not enough gold');player.gold-=it.value;player.inv.push(id);toast('Bought '+it.name);audio.play('shop');renderInventory()}; window.closeWin=()=>UI.win.classList.add('hidden');
function statLine(it){return it.type+(it.dmg?' · dmg '+it.dmg:'')+(it.armor?' · armor '+it.armor:'')+(it.heal?' · heal '+it.heal:'')+(it.mana?' · mana '+it.mana:'')}
function srItemId(raw){
  if(raw && typeof raw === 'object') return raw.id || raw.baseId || raw.name || 'unknown_item';
  return String(raw);
}
function srItem(raw){
  const id=srItemId(raw);
  return items[id] || (raw && typeof raw==='object' ? raw : null) || {id:id,name:id,type:'misc',rarity:'common',value:0};
}
function srSafeAttr(v){return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/'/g,'&#39;')}
function srSafeText(v){return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function renderInventory(){
  UI.win.classList.remove('hidden');
  const counts={};
  player.inv.forEach(raw=>{const id=srItemId(raw); counts[id]=(counts[id]||0)+1;});
  const ids=Object.keys(counts).filter(id=>items[id]);
  const unknown=Object.keys(counts).filter(id=>!items[id]);
  const first=ids[0]||unknown[0]||null;
  const rows=ids.concat(unknown).map(id=>{
    const it=srItem(id);
    const rarity=it.rarity||'common';
    const keep=it.type==='key'||it.type==='material'||it.type==='misc';
    const action=id==='horsetoken'?'Use':it.type==='potion'?'Use':keep?'Keep':'Equip';
    return `<div class="item previewItem" onclick="previewItem('${srSafeAttr(id)}')"><span class="${srSafeAttr(rarity)}">${srSafeText(it.name||id)} x${counts[id]}<br><small>${srSafeText(statLine(it))}</small></span><button onclick="event.stopPropagation();useItem('${srSafeAttr(id)}')" ${keep?'disabled':''}>${action}</button></div>`;
  }).join('');
  UI.win.innerHTML='<h2>Inventory</h2><p class="hintLine">Click an item to preview how it looks.</p><div id="itemPreview" class="previewPanel"></div>'+(rows||'<div class="slot">Your inventory is empty.</div>')+'<button onclick="closeWin()">Close</button>';
  if(first) setTimeout(()=>previewItem(first),0);
}
window.renderInventory=renderInventory;
window.useItem=(id)=>{ensureV14&&ensureV14();let it=items[id],idx=player.inv.indexOf(id);if(idx<0)return;if(id==='horsetoken'){player.mount.unlocked=true;player.inv.splice(idx,1);banner('MOUNT UNLOCKED','Press H to ride your horse');toast('Horse unlocked! Press H to mount.')}else if(it.type==='weapon'){player.gear.weapon=id;toast('Equipped '+it.name)}else if(it.type==='armor'){let slot=id.includes('helm')?'helmet':id.includes('boots')?'boots':id.includes('shield')?'shield':id.includes('ring')?'ring':'armor';player.gear[slot]=id;toast('Equipped '+it.name)}else if(it.type==='potion'){player.hp=clamp(player.hp+(it.heal||0),0,player.maxHp);player.mp=clamp(player.mp+(it.mana||0),0,player.maxMp);player.inv.splice(idx,1);toast('Used '+it.name);audio.play('potion')}else if(it.type==='material'){toast('Material: used for forging.')}renderInventory()};

function itemPreviewColors(id){
 const it=items[id]||{};
 if(id==='shadowblade')return ['#aeb8c4','#20262d','#d6e0ea'];
 if(id==='shadowmail')return ['#202a34','#9fb4c8','#d6e0ea'];
 if(['eclipse','soulfang','voidreaver'].includes(id))return ['#b06cff','#2a183a','#e4c4ff'];
 if(id==='gatebreaker')return ['#ffcf5a','#5a3a16','#fff0b4'];
 if(id==='axe')return ['#cfd8dc','#6b3e22','#ffffff'];
 if(it.type==='armor')return ['#58606c','#27384c','#dfe6ec'];
 if(it.type==='potion')return ['#c33','#ffd36a','#fff'];
 if(it.type==='material')return ['#70d0ff','#1d4255','#dff'];
 return ['#b9b4a1','#6b3e22','#fff0b4'];
}
function previewItem(id){
 const box=document.getElementById('itemPreview');
 const it=srItem(id); if(!box||!it)return;
 const c=itemPreviewColors(id);
 box.innerHTML=`<div class="previewTitle"><b class="${srSafeAttr(it.rarity||'common')}">${srSafeText(it.name||id)}</b><small>${srSafeText(statLine(it))}</small></div><canvas id="itemPreviewCanvas" width="120" height="100"></canvas><div class="hintLine">${it.type==='weapon'?'Weapon preview':it.type==='armor'?'Armor preview':'Item preview'}</div>`;
 const cv=document.getElementById('itemPreviewCanvas'), g=cv.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,120,100);
 g.fillStyle='rgba(0,0,0,.25)';g.fillRect(18,78,84,8);
 if(it.type==='weapon'){
   g.save();g.translate(60,52);g.rotate(-0.75);g.fillStyle=c[1];g.fillRect(-8,22,16,8);g.fillStyle=c[0];g.fillRect(-4,-38,8,60);g.fillStyle=c[2];g.fillRect(-7,-42,14,8); if(id==='axe'||String(id).includes('axe')){g.fillStyle=c[2];g.fillRect(4,-32,22,24);g.fillRect(-26,-32,22,24);} g.restore();
   g.strokeStyle=id==='shadowblade'?'rgba(190,210,230,.55)':(['eclipse','soulfang','voidreaver'].includes(id)?'rgba(176,108,255,.65)':'rgba(255,230,150,.4)');g.lineWidth=3;g.beginPath();g.arc(60,50,34,0,Math.PI*2);g.stroke();
 } else if(it.type==='armor'){
   g.fillStyle=c[1];g.fillRect(43,24,34,45);g.fillStyle=c[0];g.fillRect(38,31,10,32);g.fillRect(72,31,10,32);g.fillStyle=c[2];g.fillRect(47,29,26,4);g.fillRect(49,44,22,4); if(String(id).includes('helm')||id==='crown'){g.fillStyle=c[0];g.fillRect(44,10,32,12);} if(String(id).includes('shield')||id==='royalshield'){g.fillStyle='#7a552b';g.fillRect(25,35,16,32);g.strokeStyle='#d6a85a';g.strokeRect(25,35,16,32);} if(String(id).includes('ring')||id==='emberring'){g.strokeStyle='#ff9b35';g.lineWidth=3;g.beginPath();g.arc(92,50,11,0,Math.PI*2);g.stroke();}
 } else {
   const isMat=it.type==='material';
   g.fillStyle=isMat?'#70d0ff':c[0];g.fillRect(48,30,24,36);g.fillStyle=c[2];g.fillRect(52,24,16,8);g.strokeStyle=c[1];g.lineWidth=3;g.strokeRect(48,30,24,36);
 }
}
window.previewItem=previewItem;
function drawGearModelPreview(){
 const cv=document.getElementById('gearModelCanvas'); if(!cv)return; const g=cv.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,cv.width,cv.height);
 const cx=Math.floor(cv.width/2),cy=48; const armor=player.gear.armor, weapon=player.gear.weapon;
 g.fillStyle='rgba(0,0,0,.28)';g.fillRect(cx-34,cv.height-12,68,8);
 g.fillStyle='#d79b67';g.fillRect(cx-14,cy-24,28,22);g.fillStyle='#3a2518';g.fillRect(cx-16,cy-35,32,12);g.fillStyle='#111';g.fillRect(cx-8,cy-17,4,3);g.fillRect(cx+5,cy-17,4,3);
 let body=armor==='shadowmail'?'#202a34':armor==='shadowset'?'#3b2458':armor==='plate'?'#58606c':armor?'#344872':'#273c73';
 g.fillStyle=body;g.fillRect(cx-19,cy+2,38,48);g.fillStyle='#1b2851';g.fillRect(cx-27,cy+8,10,34);g.fillRect(cx+17,cy+8,10,34);g.fillStyle='#2b2630';g.fillRect(cx-13,cy+50,10,38);g.fillRect(cx+3,cy+50,10,38);
 if(armor==='shadowmail'){g.strokeStyle='rgba(175,200,220,.8)';g.lineWidth=2;g.strokeRect(cx-19,cy+2,38,48);g.fillStyle='rgba(210,225,235,.25)';g.fillRect(cx-13,cy+10,26,4);g.fillRect(cx-13,cy+28,26,4);} 
 if(player.gear.helmet){g.fillStyle=player.gear.helmet==='shadowhelm'?'#1a1028':player.gear.helmet==='bonehelm'?'#d7d0b9':'#8f98a8';g.fillRect(cx-17,cy-38,34,8);} 
 if(player.gear.shield){g.fillStyle='#7a552b';g.fillRect(cx-39,cy+8,17,36);g.strokeStyle='#d6a85a';g.strokeRect(cx-39,cy+8,17,36);} 
 let wcol=weapon==='shadowblade'?'#aeb8c4':(['eclipse','soulfang','voidreaver'].includes(weapon)?'#b06cff':weapon==='gatebreaker'?'#ffcf5a':weapon==='axe'?'#d1d5d8':'#b9b4a1');
 g.fillStyle=wcol;g.fillRect(cx+35,cy-5,6,70);g.fillStyle='#6b3e22';g.fillRect(cx+30,cy+55,16,7); if(weapon==='axe'){g.fillStyle='#d1d5d8';g.fillRect(cx+34,cy-12,24,24);} 
 if(weapon==='shadowblade'){g.strokeStyle='rgba(175,200,220,.45)';g.beginPath();g.arc(cx+38,cy+28,30,0,Math.PI*2);g.stroke();}
}

function setBonus(){let equipped=Object.values(player.gear).filter(Boolean).map(id=>items[id]);let bone=equipped.filter(i=>i.set==='Bone').length, shadow=equipped.filter(i=>i.set==='Shadow').length;let txt=[];if(bone>=2)txt.push('Bone Set 2/2: +15 damage vs undead');if(shadow>=2)txt.push('Shadow Set 2/2: +25 HP and purple aura');return txt.join('<br>')||'No set bonus active';}
function equipPower(id){let it=items[id],u=player.upgrades[id]||0;return (it.dmg||it.armor||0)+u*2}
function renderGear(){
  UI.win.classList.remove('hidden');
  UI.win.innerHTML='<h2>Character / Equipment</h2><div class="gearWindowLayout"><div class="gearModelSide"><canvas id="gearModelCanvas" width="118" height="140"></canvas><small>Your character</small></div><div class="gearSlotsSide">'+Object.entries(player.gear).map(([s,id])=>`<div class="slot"><b>${s}</b>: ${id?srSafeText(items[id]?.name||id)+' +'+(player.upgrades[id]||0):'Empty'}</div>`).join('')+`<p>Damage: ${player.dmg+(player.gear.weapon?equipPower(player.gear.weapon):0)}<br>Armor: ${totalArmor()}<br><br><b>Set bonus:</b><br>${setBonus()}</p><button onclick="renderForge()">Open Forge</button> <button onclick="closeWin()">Close</button></div></div>`;
  setTimeout(drawGearModelPreview,0);
}
window.renderGear=renderGear;
function renderSkills(){UI.win.classList.remove('hidden');
 const nodes=[['cleave','Cleave','w'],['charge','Charge','w'],['whirlwind','Whirlwind','w'],['berserk','Berserk','w'],['fire','Fire Strike','m'],['frost','Frost Guard','m'],['poison','Poison Edge','r'],['shadowstep','Shadow Step','r']];
 UI.win.innerHTML='<h2>Skill Tree</h2><p>Skill points: '+(player.skillPoints||0)+'</p><div class="skillTree">'+nodes.map(n=>`<button class="skillNode ${n[2]}" onclick="upgradeSkill('${n[0]}')"><b>${n[1]}</b><br><small>Lv ${player.skills[n[0]]||0}</small></button>`).join('')+'</div><div class="slot"><b>Passive effects</b><br>Cleave adds cone damage. Charge adds movement speed. Fire Strike can burn. Frost Guard can slow attackers. Poison Edge applies poison. Shadow Step improves crit chance.</div><button onclick="closeWin()">Close</button>';
}
window.upgradeSkill=(id)=>{if((player.skillPoints||0)<=0)return toast('No skill points');player.skillPoints--;player.skills[id]=(player.skills[id]||0)+1;toast('Upgraded '+id);renderSkills()};
function renderQuest(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Quest Log</h2>'+quests.map((q,i)=>`<div class="slot">${i===player.quest?'➤ ':q.done()?'✓ ':''}<b>${q.title}</b><br><small>${q.desc}</small></div>`).join('')+'<button onclick="closeWin()">Close</button>'}
function renderMap(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>World Map</h2><p>Rivertown → Dark Forest → Ancient Ruins<br>Rivertown → Old Graveyard</p><p>Current: '+cur().name+'</p><button onclick="closeWin()">Close</button>'}

function renderMore(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Old Tavern Menu</h2><p>Extra systems are moved here so the bottom bar stays clean.</p><div class="menuGrid">'+[
 ['tavern','Tavern Rumors'],['bounty','Bounty Board'],['forge','Blacksmith Forge'],['bank','Rivertown Bank'],['codex','Monster Codex'],['travel','Travel Master'],['settings','Settings'],['characterStats','Character Sheet'],['reputation','Reputation'],['mount','Mount'],['shadowrealm','Shadow Realm'],['suggestions','Future Ideas'],['save','Save Game']
].map(a=>`<button class="smallBtn" onclick="menuAction('${a[0]}')">${a[1]}</button>`).join('')+'</div><div class="separator"></div><p class="hintLine">Tip: I Inventory · C Gear · K Skills · J Quests · M Map · B Bounty</p><button onclick="closeWin()">Close</button>'}
window.menuAction=(a)=>({tavern:renderTavern,bounty:renderBounties,forge:renderForge,bank:renderBank,codex:renderCodex,travel:renderTravel,settings:renderSettings,characterStats:renderCharacterSheet,reputation:renderReputation,mount:renderMount,shadowrealm:toggleShadowRealm,suggestions:renderSuggestions,save})[a]();

function renderTavern(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Rivertown Tavern</h2><div class="slot"><b>Rumor</b><br>Treasure maps can unlock hidden legendary chests in the forest and fortress.</div><div class="slot"><b>Shadow Storms</b><br>When the sky darkens, enemies spawn with better loot chances.</div><button onclick="useTreasureMap()">Use Treasure Map</button> <button onclick="closeWin()">Close</button>'}
window.useTreasureMap=()=>{if(!player.inv.includes('treasuremap'))return toast('You need a Treasure Map');player.treasureClues=(player.treasureClues||0)+1;banner('TREASURE CLUE','Hidden legendary chests can now be opened');toast('The map marks secret treasure locations.');};

function renderSettings(){UI.win.classList.remove('hidden');UI.win.innerHTML=`<h2>Settings</h2><div class="slot"><b>Music volume</b><br><input type="range" min="0" max="100" value="${Math.round(audio.musicVol*100)}" oninput="audio.setMusicVolume(this.value/100)"> <button onclick="audio.setMusicVolume(0);renderSettings()">Music OFF</button></div><div class="slot"><b>SFX volume</b><br><input type="range" min="0" max="100" value="${Math.round(audio.sfxVol*100)}" oninput="audio.setSfxVolume(this.value/100)"> <button onclick="audio.setSfxVolume(0);renderSettings()">SFX OFF</button></div><div class="slot"><b>Weather</b><br><button onclick="weather=weather==='mist'?'rain':'mist';toast('Weather changed')">Toggle weather</button></div><div class="slot"><b>Combat animation</b><br>SFX pack active: swing, hit, crit, death, quest, level up, doors, chests, gold, potion, shop, player footsteps and NPC footsteps. Ambient map loops follow Music volume.</div><button onclick="closeWin()">Close</button>`}


function totalArmor(){let a=0;Object.values(player.gear).forEach(id=>{if(id&&items[id])a+=items[id].armor?equipPower(id):0});if(Object.values(player.gear).some(id=>items[id]?.set==='Shadow'))a+=5;return a}
function countItem(id){return player.inv.filter(x=>x===id).length}
function removeItem(id,n=1){for(let i=0;i<n;i++){let k=player.inv.indexOf(id);if(k>=0)player.inv.splice(k,1)}}
function renderForge(){UI.win.classList.remove('hidden');let eq=Object.values(player.gear).filter(Boolean);UI.win.innerHTML='<h2>Blacksmith Forge</h2><p>Upgrade equipped items with gold + Shadow Crystals.</p>'+ (eq.length?eq.map(id=>{let u=player.upgrades[id]||0,cost=60+u*55;return `<div class="item"><span class="${items[id].rarity}">${items[id].name} +${u}<br><small>Cost ${cost}g + 1 Shadow Crystal</small></span><button onclick="upgradeGear('${id}')">Upgrade</button></div>`}).join(''):'<p>No equipped gear.</p>')+'<button onclick="closeWin()">Close</button>'}
window.upgradeGear=(id)=>{let u=player.upgrades[id]||0,cost=60+u*55;if(player.gold<cost)return toast('Not enough gold');if(countItem('crystal')<1)return toast('Need Shadow Crystal');player.gold-=cost;removeItem('crystal',1);player.upgrades[id]=u+1;toast(items[id].name+' upgraded to +'+(u+1));renderForge()};
function renderBank(){closeDialogue();UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Rivertown Bank</h2><p>Storage: '+player.storage.length+' items</p><button onclick="depositAll()">Deposit materials</button> <button onclick="withdrawAll()">Withdraw all</button><h3>Stored</h3>'+player.storage.map((id,i)=>`<div class="item"><span class="${items[id].rarity}">${items[id].name}</span><button onclick="withdrawOne(${i})">Withdraw</button></div>`).join('')+'<button onclick="closeWin()">Close</button>'}
window.depositAll=()=>{let keep=[];player.inv.forEach(id=>{if(items[id].type==='material')player.storage.push(id);else keep.push(id)});player.inv=keep;toast('Materials deposited');renderBank()};
window.withdrawAll=()=>{player.inv.push(...player.storage);player.storage=[];toast('Storage withdrawn');renderBank()};
window.withdrawOne=(i)=>{player.inv.push(player.storage.splice(i,1)[0]);renderBank()};
function renderCodex(){UI.win.classList.remove('hidden');let rows=['skel','wolf','brute','knight','void','boss'].map(t=>`<div class="slot"><b>${t}</b>: killed ${player.kills[t]||0}</div>`).join('');UI.win.innerHTML='<h2>Monster Codex</h2>'+rows+'<p>Suggestion: add illustrated monster portraits later as separate sprite assets.</p><button onclick="closeWin()">Close</button>'}
function renderTravel(){UI.win.classList.remove('hidden');let opts=[['town','Rivertown',360,620],['forest','Dark Forest',120,580],['graveyard','Old Graveyard',880,120],['marsh','Shadow Marsh',760,980],['ruins','Ancient Ruins',120,520],['dungeon','Bone Dungeon',760,120],['fortress','Shadow Fortress',760,120]];UI.win.innerHTML='<h2>Travel Master</h2><p>Fast travel voor testen en debuggen.</p>'+opts.map(o=>`<button onclick="travelTo('${o[0]}',${o[2]},${o[3]})">${o[1]}</button>`).join(' ')+'<button onclick="closeWin()">Close</button>'}
window.travelTo=(m,x,y)=>{changeMap(m,x,y);closeWin()};
function renderSuggestions(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Next upgrades</h2><div class="slot"><b>v14 added</b><br>Character sheet, stat points, deeper skill tree, elite monsters, burn/poison/freeze statuses, NPC daily routines, companion leveling, reputation, horse mount and Shadow Realm mode.</div><div class="slot"><b>Sprite sheets</b><br>Separate walk/attack/death frames per armor and weapon.</div><div class="slot"><b>Dialogue choices</b><br>NPC decisions that change rewards and endings.</div><div class="slot"><b>Dungeon puzzles</b><br>Levers, pressure plates, secret doors and locked treasure rooms.</div><div class="slot"><b>Save slots</b><br>Three manual saves instead of one autosave.</div><div class="slot"><b>Real audio files</b><br>Current v12 has map ambient loops and footsteps. Next: unique monster attack sounds and boss voice stingers.</div><button onclick="closeWin()">Close</button>'}



// ---------- v14 RPG depth systems ----------
function ensureV14(){
 player.stats=player.stats||{str:5,agi:5,vit:5}; player.reputation=player.reputation||{rivertown:0}; player.mount=player.mount||{unlocked:false,active:false,type:'Horse'};
 if(player.petLevel==null){player.petLevel=1;player.petXp=0;player.petNext=60;} if(player.statPoints==null)player.statPoints=0; if(player.shadowRealm==null)player.shadowRealm=false;
}
function playerMoveSpeed(){ensureV14();let base=155+(player.skills.charge||0)*6+(player.stats.agi||0)*1.2; if(player.mount&&player.mount.active)base+=75; return base;}
function drawMountUnderPlayer(){ensureV14(); if(!player.mount.active)return; let x=Math.floor(player.x-cam.x),y=Math.floor(player.y-cam.y); ctx.save(); ctx.fillStyle='#5a321d'; ctx.fillRect(x-7,y+18,50,24); ctx.fillStyle='#3a2013'; ctx.fillRect(x+25,y+4,22,18); ctx.fillStyle='#1c120d'; ctx.fillRect(x-4,y+38,7,18);ctx.fillRect(x+31,y+38,7,18); ctx.fillStyle='#c28b4b'; ctx.fillRect(x+3,y+15,22,8); ctx.restore();}
function eliteify(e){ if(!e||e.elite||e.type==='boss')return e; if(Math.random()<(.12+(player.shadowRealm?.08:0))){e.elite=true;e.name='Elite '+e.name;e.max=Math.floor(e.max*1.75);e.hp=e.max;e.dmg=Math.floor(e.dmg*1.45);e.speed*=1.08;e.rarity='elite';} if(player.shadowRealm){e.name='Shadow '+e.name;e.max=Math.floor(e.max*1.35);e.hp=e.max;e.dmg=Math.floor(e.dmg*1.25);} return e;}
const _oldSpawnEnemies=spawnEnemies; spawnEnemies=function(){_oldSpawnEnemies(); enemies.forEach(eliteify);};
function applyStatus(e,type,dur,dps=0){e.status=e.status||{};e.status[type]={time:dur,dps};}
function updateV14Systems(dt){ensureV14();
 enemies.forEach(e=>{ if(e.status){for(const k of Object.keys(e.status)){let st=e.status[k]; st.time-=dt; if((k==='burn'||k==='poison')&&st.dps){e._dot=(e._dot||0)+dt; if(e._dot>.45){e._dot=0; e.hp-=Math.max(1,Math.floor(st.dps)); damageTexts.push({x:e.x,y:e.y,txt:k==='burn'?'BURN':'POISON',c:k==='burn'?'#ff7b2d':'#5bff6d',life:.65}); if(e.hp<=0)killEnemy(e);}} if(st.time<=0)delete e.status[k];} } });
 // Daily NPC routines: at night shops go closer to buildings, tavern becomes active
 if(map==='town'){let night=(worldTime%240)>145;cur().npcs.forEach(n=>{ if(n.id==='torv'){n.targetX=night?555:520;n.targetY=night?455:540;} if(n.id==='elira'){n.targetX=night?1070:1120;n.targetY=night?455:560;} if(n.id==='bard'){n.targetX=night?1320:1310;n.targetY=night?860:885;} if(n.targetX){let d=Math.hypot(n.targetX-n.x,n.targetY-n.y); if(d>3){n.x+=(n.targetX-n.x)/d*20*dt;n.y+=(n.targetY-n.y)/d*20*dt;n.walking=true;} } });}
}
// extra enemy status hooks by wrapping existing damageEnemy
const _oldDamageEnemy=damageEnemy; damageEnemy=function(e,dmg){ensureV14(); let before=e.hp; _oldDamageEnemy(e,dmg); if(e.hp>0 && before>e.hp){ if((player.skills.fire||0)>0&&Math.random()<.18+.04*player.skills.fire)applyStatus(e,'burn',2.8,2+player.skills.fire*2); if((player.skills.poison||0)>0&&Math.random()<.22)applyStatus(e,'poison',3.4,1+player.skills.poison*2); if((player.skills.frost||0)>0&&Math.random()<.12){applyStatus(e,'freeze',1.8,0); e.speed*=.75;} } };
const _oldKillEnemy=killEnemy; killEnemy=function(e){ensureV14(); _oldKillEnemy(e); if(e.elite){player.gold+=35; if(Math.random()<.35)drops.push({id:'mythicorb',x:e.x+20,y:e.y+10,rarity:'legendary'}); banner('ELITE DEFEATED','Bonus gold and rare loot chance');} player.petXp=(player.petXp||0)+(e.type==='boss'?80:18); while(player.petXp>=(player.petNext||60)){player.petXp-=player.petNext;player.petLevel=(player.petLevel||1)+1;player.petNext=Math.floor((player.petNext||60)*1.45); if(player.pet){player.pet.maxHp+=16;player.pet.hp=player.pet.maxHp;} banner('COMPANION LEVEL UP','Wolf level '+player.petLevel);} player.reputation.rivertown=(player.reputation.rivertown||0)+(e.type==='boss'?25:e.elite?5:1); };
function renderCharacterSheet(){ensureV14();UI.win.classList.remove('hidden');let crit=15+(player.skills.shadowstep||0)*4+(player.stats.agi||0)*.4;UI.win.innerHTML=`<h2>Character Sheet</h2><div class="slot"><b>Level ${player.level} Warrior</b><br>XP ${player.xp}/${player.next} · Gold ${player.gold}</div><div class="slot"><b>Core stats</b><br>Strength ${player.stats.str} · Agility ${player.stats.agi} · Vitality ${player.stats.vit}<br>Stat points: ${player.statPoints||0}</div><div class="slot"><b>Combat</b><br>Damage ${player.dmg+(player.gear.weapon?items[player.gear.weapon].dmg:0)} · Armor ${totalArmor()} · Crit ${Math.floor(crit)}%<br>Move speed ${Math.floor(playerMoveSpeed())}</div><button onclick="addStat('str')">+ Strength</button> <button onclick="addStat('agi')">+ Agility</button> <button onclick="addStat('vit')">+ Vitality</button> <button onclick="closeWin()">Close</button>`;}
window.addStat=(s)=>{ensureV14(); if((player.statPoints||0)<=0)return toast('No stat points'); player.statPoints--; player.stats[s]++; if(s==='vit'){player.maxHp+=8;player.hp+=8;} if(s==='str')player.dmg+=1; renderCharacterSheet();};
function renderReputation(){ensureV14();let r=player.reputation.rivertown||0;let rank=r>250?'Hero of Rivertown':r>120?'Honored':r>50?'Trusted':r>15?'Friendly':'Neutral';UI.win.classList.remove('hidden');UI.win.innerHTML=`<h2>Reputation</h2><div class="slot"><b>Rivertown</b><br>${rank} · ${r} reputation</div><p>Higher reputation unlocks better prices, future quests and stronger town allies.</p><button onclick="closeWin()">Close</button>`;}
function renderMount(){ensureV14();UI.win.classList.remove('hidden');UI.win.innerHTML=`<h2>Mount Stable</h2><div class="slot"><b>${player.mount.unlocked?'Horse unlocked':'No mount yet'}</b><br>${player.mount.active?'Currently mounted.':'Press H or use button to mount/dismount.'}</div><p>Buy a Stable Token from the blacksmith to unlock the horse. Mounted speed is much faster outside houses.</p><button onclick="toggleMount()">Mount / Dismount</button> <button onclick="closeWin()">Close</button>`;}
function toggleMount(){ensureV14(); if(!player.mount.unlocked)return toast('You need a Stable Token from the blacksmith.'); if(['marrisHouse','guildHall','tavern'].includes(map))return toast('You cannot mount indoors.'); player.mount.active=!player.mount.active; toast(player.mount.active?'Mounted horse':'Dismounted');}
function toggleShadowRealm(){ensureV14(); if(player.level<3)return toast('Reach level 3 to enter the Shadow Realm'); player.shadowRealm=!player.shadowRealm; banner(player.shadowRealm?'SHADOW REALM':'MORTAL REALM', player.shadowRealm?'Enemies are stronger, loot is better':'The world returns to normal'); spawnEnemies(); closeWin();}

function updateUI(){player.armor=totalArmor();UI.hp.textContent=Math.floor(player.hp)+'/'+player.maxHp;UI.mp.textContent=Math.floor(player.mp)+'/'+player.maxMp;UI.gold.textContent=player.gold;UI.lvl.textContent='Level '+player.level+' Warrior';UI.zone.textContent=cur().name;UI.xp.style.width=(player.xp/player.next*100)+'%';updateQuest()}
function save(){localStorage.setItem(saveKey,JSON.stringify({player,map,maps,bounties}));toast('Game saved')} function load(){let s=localStorage.getItem(saveKey);if(!s)return;let d=JSON.parse(s);Object.assign(player,d.player);map=d.map||'town';for(let k in d.maps){if(!maps[k])continue;if(d.maps[k].doors)maps[k].doors=d.maps[k].doors;if(d.maps[k].chests)maps[k].chests=d.maps[k].chests;if(d.maps[k].gate)maps[k].gate=d.maps[k].gate;if(d.maps[k].boss)maps[k].boss=d.maps[k].boss} if(d.bounties)d.bounties.forEach((b,i)=>Object.assign(bounties[i],b));spawnEnemies();toast('Save loaded')}
document.getElementById('startBtn').onclick=()=>{started=true;UI.start.style.display='none';audio.start();load();audio.playAmbient(map);spawnEnemies();updateUI();};
document.addEventListener('keydown',e=>{keys[e.key]=true;if(!started)return;if(e.key==='Escape'){closeWin();closeDialogue&&closeDialogue();return}if(e.key==='i'||e.key==='I')renderInventory();if(e.key==='c'||e.key==='C')renderGear();if(e.key==='k'||e.key==='K')renderSkills();if(e.key==='j'||e.key==='J')renderQuest();if(e.key==='m'||e.key==='M')renderMap();if(e.key==='b'||e.key==='B')renderBounties();if(e.key==='e'||e.key==='E'){let n=cur().npcs.find(n=>dist(n,player)<80);if(n)talk(n)}if(e.key==='1')attack(player.x-cam.x+80,player.y-cam.y);if(e.key==='2'){player.mp=clamp(player.mp+20,0,player.maxMp);toast('Battle Cry')}if(e.key==='3'){let p=player.inv.indexOf('potion');if(p>=0)window.useItem('potion')}if(e.key==='4')changeMap('town',360,620);if(e.key==='5'){weather=weather==='mist'?'rain':'mist';toast('Weather changed')}if(e.key==='h'||e.key==='H')toggleMount();});
document.addEventListener('keyup',e=>keys[e.key]=false);C.addEventListener('mousemove',e=>{let r=C.getBoundingClientRect();mouse.x=(e.clientX-r.left)*C.width/r.width;mouse.y=(e.clientY-r.top)*C.height/r.height;C.style.cursor=isHoverInteract(mouse.x,mouse.y)?'pointer':'crosshair'});C.addEventListener('mousedown',e=>{if(!started)return;if(!clickDoorOrNpc(mouse.x,mouse.y))attack(mouse.x,mouse.y)});
document.getElementById('bottomBar').onclick=e=>{let btn=e.target.closest('button[data-action]');if(!btn)return;let a=btn.dataset.action;({inventory:renderInventory,character:renderGear,skills:renderSkills,quest:renderQuest,map:renderMap,more:renderMore,bounty:renderBounties,forge:renderForge,bank:renderBank,codex:renderCodex,travel:renderTravel,settings:renderSettings,characterStats:renderCharacterSheet,reputation:renderReputation,mount:renderMount,shadowrealm:toggleShadowRealm,suggestions:renderSuggestions,save})[a]()};
function loop(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;update(dt);drawWorld();requestAnimationFrame(loop)} requestAnimationFrame(loop);

// ---------- v16 ALL-IN endgame expansion: dungeons, mythic loot, world map, dialogue choices ----------
(function(){
  const v16Indoor = ['marrisHouse','guildHall','tavern'];
  Object.assign(items, {
    dragonfang:{id:'dragonfang',name:'Dragonfang',type:'weapon',rarity:'mythic',dmg:68,value:2600,set:'Dragon'},
    voidreaver:{id:'voidreaver',name:'Voidreaver',type:'weapon',rarity:'mythic',dmg:74,value:3200,set:'Shadow'},
    stormbrand:{id:'stormbrand',name:'Stormbrand',type:'weapon',rarity:'mythic',dmg:62,value:2400,set:'Storm'},
    dragonhelm:{id:'dragonhelm',name:'Dragon Helm',type:'armor',rarity:'mythic',armor:26,value:2100,set:'Dragon'},
    dragonplate:{id:'dragonplate',name:'Dragon Plate',type:'armor',rarity:'mythic',armor:48,value:3600,set:'Dragon'},
    frostcore:{id:'frostcore',name:'Frost Core',type:'material',rarity:'epic',value:140},
    dragonkey:{id:'dragonkey',name:'Dragon Peak Sigil',type:'key',rarity:'legendary',value:0},
    shadowseal:{id:'shadowseal',name:'Shadow Seal',type:'key',rarity:'mythic',value:0}
  });
  if(maps.town && !maps.town.exits.some(e=>e.to==='ironhold')){
    maps.town.exits.push({x:120,y:560,w:60,h:145,to:'ironhold',tx:1040,ty:660});
    maps.town.npcs.push({id:'coachman',name:'Coachman Aldren',x:190,y:735,role:'travel',style:'ranger',marker:'travel'});
  }
  if(maps.ruins && !maps.ruins.exits.some(e=>e.to==='moonhaven')) maps.ruins.exits.push({x:1550,y:430,w:80,h:185,to:'moonhaven',tx:140,ty:610});
  if(maps.fortress && !maps.fortress.exits.some(e=>e.to==='dragonPeak')) maps.fortress.exits.push({x:1640,y:540,w:90,h:190,to:'dragonPeak',tx:120,ty:650});
  maps.ironhold = maps.ironhold || {name:'Ironhold',w:1400,h:950,bg:'#201b17',exits:[{x:1040,y:900,w:160,h:60,to:'town',tx:160,ty:625},{x:1260,y:360,w:80,h:160,to:'arena',tx:140,ty:520}],walls:[{x:120,y:150,w:1120,h:45},{x:120,y:780,w:1120,h:45},{x:120,y:150,w:45,h:675},{x:1195,y:150,w:45,h:675},{x:360,y:295,w:300,h:180,house:1},{x:760,y:310,w:250,h:155,house:1}],doors:[{id:'ironForgeDoor',x:470,y:455,w:80,h:30,open:true}],npcs:[{id:'durn',name:'Master Smith Durn',x:500,y:560,role:'forge',style:'blacksmith',marker:'shop'},{id:'thane',name:'Thane Borik',x:910,y:565,role:'dragonquest',style:'guard',marker:'quest'}],spawns:[],chests:[{id:'ironholdCache',x:1080,y:690,open:false,loot:'frostcore'}]};
  maps.moonhaven = maps.moonhaven || {name:'Moonhaven',w:1450,h:980,bg:'#121a24',exits:[{x:0,y:520,w:80,h:180,to:'ruins',tx:1480,ty:520}],walls:[{x:180,y:160,w:1060,h:45},{x:180,y:780,w:1060,h:45},{x:180,y:160,w:45,h:665},{x:1195,y:160,w:45,h:665},{x:460,y:270,w:430,h:130,house:1}],doors:[],npcs:[{id:'archmage',name:'Archmage Selene',x:680,y:540,role:'magecity',style:'herbalist',marker:'quest'},{id:'enchanter',name:'Rune Enchanter Vael',x:930,y:540,role:'enchant',style:'banker',marker:'shop'}],spawns:['void','wolf'],chests:[{id:'moonChest',x:1090,y:690,open:false,loot:'stormbrand'}]};
  maps.arena = maps.arena || {name:'Ironhold Arena',w:1300,h:900,bg:'#24140f',exits:[{x:0,y:450,w:80,h:160,to:'ironhold',tx:1210,ty:430}],walls:[{x:130,y:120,w:1040,h:55},{x:130,y:730,w:1040,h:55},{x:130,y:120,w:55,h:665},{x:1115,y:120,w:55,h:665}],doors:[],npcs:[{id:'arenamaster',name:'Arena Master Voss',x:250,y:420,role:'arena',style:'guard',marker:'bounty'}],spawns:['brute','knight'],chests:[]};
  maps.dragonPeak = maps.dragonPeak || {name:'Dragon Peak',w:1850,h:1250,bg:'#19150f',exits:[{x:0,y:570,w:80,h:180,to:'fortress',tx:1580,ty:620}],walls:[{x:320,y:260,w:1000,h:55},{x:320,y:900,w:1000,h:55},{x:320,y:260,w:55,h:695},{x:1265,y:260,w:55,h:695},{x:690,y:260,w:55,h:420}],doors:[{id:'dragonSeal',x:690,y:690,w:55,h:120,open:false,locked:true}],npcs:[],spawns:['void','knight','brute','void','knight'],chests:[{id:'dragonHoard',x:1130,y:760,open:false,loot:'dragonplate'},{id:'peakRelic',x:480,y:760,open:false,loot:'dragonhelm'}],boss:{id:'ancientDragon',x:920,y:610,hp:1350,max:1350,alive:true}};
  if(!torchSets.ironhold)torchSets.ironhold=[[260,220],[1120,220],[260,720],[1120,720],[500,535]];
  if(!torchSets.moonhaven)torchSets.moonhaven=[[270,245],[1130,245],[270,720],[1130,720],[690,430]];
  if(!torchSets.arena)torchSets.arena=[[220,210],[1050,210],[220,700],[1050,700]];
  if(!torchSets.dragonPeak)torchSets.dragonPeak=[[380,340],[1220,340],[510,860],[1180,860],[910,545]];

  const v16Travel = [['town','Rivertown',360,620],['ironhold','Ironhold',1040,660],['forest','Dark Forest',120,580],['graveyard','Old Graveyard',880,120],['marsh','Shadow Marsh',760,980],['ruins','Ancient Ruins',120,520],['moonhaven','Moonhaven',140,610],['dungeon','Bone Dungeon',760,120],['fortress','Shadow Fortress',760,120],['dragonPeak','Dragon Peak',120,650]];
  function ensureV16(){
    if(!player.visited)player.visited={town:true};
    if(!player.dialogueFlags)player.dialogueFlags={};
    if(!player.worldBosses)player.worldBosses={boneGiant:0,corruptedDragon:0,shadowColossus:0};
    if(!player.endgame)player.endgame={newGamePlus:false,dragonUnlocked:false};
    if(player.corruption==null)player.corruption=0;
    if(!player.companionSkills)player.companionSkills={bite:1,howl:0,shadowPounce:0};
  }
  window.ensureV16=ensureV16;

  const oldChangeMapV16 = changeMap;
  changeMap=function(to,x,y){ensureV16(); oldChangeMapV16(to,x,y); player.visited[to]=true; if(to==='dragonPeak'&&!player.endgame.dragonUnlocked){banner('DRAGON PEAK','The mountain burns under ancient wings'); player.endgame.dragonUnlocked=true;}};

  const oldMakeEnemyV16 = makeEnemy;
  makeEnemy=function(t,x,y){
    if(t==='dragon')return {type:'boss',subtype:'dragon',name:'Ancient Dragon',x,y,w:86,h:88,hp:1350,max:1350,dmg:46,speed:48,hitT:0,atk:0,anim:0,phase:1};
    if(t==='bonegiant')return {type:'boss',subtype:'bonegiant',name:'Bone Giant',x,y,w:82,h:92,hp:880,max:880,dmg:34,speed:42,hitT:0,atk:0,anim:0,phase:1,worldBoss:true};
    if(t==='colossus')return {type:'boss',subtype:'colossus',name:'Shadow Colossus',x,y,w:92,h:104,hp:1450,max:1450,dmg:48,speed:38,hitT:0,atk:0,anim:0,phase:1,worldBoss:true};
    return oldMakeEnemyV16(t,x,y);
  };

  const oldSpawnEnemiesV16 = spawnEnemies;
  spawnEnemies=function(){oldSpawnEnemiesV16(); if(map==='dragonPeak'&&maps.dragonPeak.boss&&maps.dragonPeak.boss.alive&&!enemies.some(e=>e.name==='Ancient Dragon')){enemies.push(makeEnemy('dragon',maps.dragonPeak.boss.x,maps.dragonPeak.boss.y));}};

  const oldDrawWorldV16 = drawWorld;
  drawWorld=function(){oldDrawWorldV16(); drawV16Overlays();};
  function drawV16Overlays(){
    ensureV16();
    if(player.shadowRealm){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(110,35,190,.08)';ctx.fillRect(0,0,C.width,C.height);ctx.restore();}
    if(map==='dragonPeak'){
      ctx.save();
      for(let i=0;i<20;i++){let x=(i*127+worldTime*18)%C.width,y=(i*67)%C.height;ctx.fillStyle='rgba(255,95,26,.22)';ctx.beginPath();ctx.arc(x,y,2+Math.sin(worldTime*5+i)*1.5,0,7);ctx.fill();}
      ctx.restore();
    }
    if(player.pet&&player.pet.active){let sx=player.pet.x-cam.x+15,sy=player.pet.y-cam.y-20;ctx.save();ctx.fillStyle=player.petLevel>=20?'#d79cff':player.petLevel>=10?'#a4d2ff':'#d9c28c';ctx.font='11px Georgia';ctx.textAlign='center';ctx.fillText(companionTitle(),sx,sy);ctx.restore();}
  }

  const oldKillEnemyV16 = killEnemy;
  killEnemy=function(e){ensureV16(); let wasBoss=e.type==='boss', nm=e.name; oldKillEnemyV16(e); if(wasBoss){
    if(nm.includes('Dragon')){player.inv.push('dragonfang','shadowseal'); player.corruption=clamp(player.corruption+18,0,100); banner('DRAGON SLAIN','Mythic loot unlocked');}
    if(nm.includes('Bone Giant')){player.inv.push('bonearmor'); player.worldBosses.boneGiant++; banner('WORLD BOSS DEFEATED','Bone Giant collapsed');}
    if(nm.includes('Colossus')){player.inv.push('voidreaver'); player.worldBosses.shadowColossus++; banner('MYTHIC WORLD BOSS','Voidreaver claimed');}
  }};

  const oldGainV16 = gain;
  gain=function(xp,gold){oldGainV16(xp,gold); ensureV16(); if(player.level>=5&&!player.dialogueFlags.v16Level5){player.dialogueFlags.v16Level5=true; player.inv.push('dragonkey'); banner('NEW REGION UNLOCKED','Dragon Peak Sigil acquired');}};

  const oldAttackV16 = attack;
  attack=function(x,y){ensureV16(); oldAttackV16(x,y); if(player.combo===3&&Math.random()<.3){for(let i=0;i<6;i++)particles.push({x:player.x+14,y:player.y+18,vx:rnd(-120,120),vy:rnd(-90,90),s:3,c:player.gear.weapon==='stormbrand'?'#7fd7ff':'#ffe36a',life:.45});}}

  const oldUpdateV16 = update;
  let v16BossTimer=95, v16CorruptionPulse=0, v16ArenaWave=0;
  update=function(dt){ensureV16(); oldUpdateV16(dt); updateV16Endgame(dt);};
  function updateV16Endgame(dt){
    if(!started)return;
    if(map==='arena')updateArena(dt);
    if(!v16Indoor.includes(map)){
      v16BossTimer-=dt;
      if(v16BossTimer<=0){v16BossTimer=210+rnd(0,110); spawnWorldBoss();}
    }
    v16CorruptionPulse-=dt;
    if(v16CorruptionPulse<=0){v16CorruptionPulse=18; handleCorruptionStages();}
  }
  function updateArena(dt){
    if(enemies.length<2){v16ArenaWave++; let pool=['skel','wolf','brute','knight','void']; for(let i=0;i<Math.min(8,2+v16ArenaWave);i++){let e=makeEnemy(pool[Math.floor(Math.random()*pool.length)],520+rnd(-220,220),420+rnd(-180,180)); if(v16ArenaWave%3===0)eliteify(e); enemies.push(e);} banner('ARENA WAVE '+v16ArenaWave,'Survive for gold and rare loot'); if(v16ArenaWave%5===0)player.inv.push(Math.random()<.5?'mythicorb':'crystal');}
  }
  function spawnWorldBoss(){
    if(map==='town'||map==='marrisHouse'||map==='guildHall'||map==='tavern')return;
    const high=player.corruption>=70 || player.shadowRealm;
    let e=makeEnemy(high?'colossus':'bonegiant',clamp(player.x+rnd(-520,520),120,cur().w-140),clamp(player.y+rnd(-360,360),120,cur().h-140));
    enemies.push(e); banner(high?'SHADOW COLOSSUS AWAKENS':'BONE GIANT AWAKENS','World boss nearby'); audio.play('boss'); screenShake=.8;
  }
  function handleCorruptionStages(){
    const c=player.corruption||0;
    if(c>=25&&!player.dialogueFlags.cor25){player.dialogueFlags.cor25=true;banner('CORRUPTION 25%','Elite monsters appear more often');}
    if(c>=50&&!player.dialogueFlags.cor50){player.dialogueFlags.cor50=true;weather='rain';banner('CORRUPTION 50%','Shadow storms grow stronger');['void','knight','wolf'].forEach((t,i)=>enemies.push(makeEnemy(t,player.x+rnd(-350,350),player.y+rnd(-260,260))));}
    if(c>=75&&!player.dialogueFlags.cor75){player.dialogueFlags.cor75=true;banner('CORRUPTION 75%','World bosses now hunt you');spawnWorldBoss();}
    if(c>=100&&!player.dialogueFlags.cor100){player.dialogueFlags.cor100=true;banner('CORRUPTION 100%','The Shadow King calls from the fortress'); if(map!=='fortress')toast('Go to the Shadow Fortress to end this.');}
  }

  function companionTitle(){ensureV16(); return player.petLevel>=20?'Shadow Wolf Lv '+player.petLevel:player.petLevel>=10?'Dire Wolf Lv '+player.petLevel:'Wolf Lv '+(player.petLevel||1);}
  function companionStatsHtml(){ensureV16(); let tier=player.petLevel>=20?'Shadow Wolf':player.petLevel>=10?'Dire Wolf':'Wolf'; return `<div class="slot"><b>${tier}</b><br>Level ${player.petLevel||1} · XP ${player.petXp||0}/${player.petNext||60}<br>Skills: Bite ${player.companionSkills.bite||1}, Howl ${player.companionSkills.howl||0}, Shadow Pounce ${player.companionSkills.shadowPounce||0}</div>`;}
  function renderCompanion(){ensureV16(); UI.win.classList.remove('hidden'); UI.win.innerHTML='<h2>Companion</h2>'+companionStatsHtml()+`<p>Your wolf grows by fighting. At level 10 it becomes a Dire Wolf, at level 20 a Shadow Wolf.</p><button onclick="upgradeCompanionSkill('howl')">Train Howl</button> <button onclick="upgradeCompanionSkill('shadowPounce')">Train Shadow Pounce</button> <button onclick="closeWin()">Close</button>`;}
  window.upgradeCompanionSkill=(id)=>{ensureV16(); let cost=id==='shadowPounce'?2:1; if((player.skillPoints||0)<cost)return toast('Not enough skill points'); player.skillPoints-=cost; player.companionSkills[id]=(player.companionSkills[id]||0)+1; banner('COMPANION TRAINED',id); renderCompanion();};

  const oldRenderMapV16 = renderMap;
  renderMap=function(){ensureV16();UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>World Map</h2><p>Choose a discovered location for fast travel. New regions unlock through exploration and quests.</p><div class="worldMapGrid">'+v16Travel.map(o=>{let seen=player.visited[o[0]]||o[0]==='town';return `<button class="mapNode ${seen?'':'locked'}" ${seen?`onclick="travelTo('${o[0]}',${o[2]},${o[3]})"`:'disabled'}><b>${o[1]}</b><br><small>${seen?'Travel':'Undiscovered'}</small></button>`}).join('')+'</div><div class="slot"><b>Corruption</b><br>'+Math.floor(player.corruption||0)+'% · '+(player.shadowRealm?'Shadow Realm active':'Mortal Realm')+'</div><button onclick="closeWin()">Close</button>';};
  renderTravel=function(){renderMap();};

  const oldTalkV16 = talk;
  talk=function(n){ensureV16(); if(n.role==='travel'){UI.dlg.classList.remove('hidden');UI.dlg.innerHTML=drawNpcPortrait(n)+`<b>${n.name}</b><p>I can take you to any road you have already survived.</p><button class="choice" onclick="renderMap();closeDialogue()">Open world map</button><button class="choice" onclick="closeDialogue()">Close</button>`;return;}
    if(n.role==='forge'){UI.dlg.classList.remove('hidden');UI.dlg.innerHTML=drawNpcPortrait(n)+`<b>${n.name}</b><p>Ironhold steel holds against shadow. Bring crystals and I will improve your gear.</p><button class="choice" onclick="renderForge();closeDialogue()">Open forge</button><button class="choice" onclick="openShop('blacksmith')">Buy gear</button><button class="choice" onclick="closeDialogue()">Close</button>`;return;}
    if(n.role==='dragonquest'){UI.dlg.classList.remove('hidden');UI.dlg.innerHTML=drawNpcPortrait(n)+`<b>${n.name}</b><p>The peak is sealed by dragon fire. Prove yourself and carry the sigil.</p><button class="choice" onclick="v16DialogueChoice('honor')">Swear to protect Rivertown</button><button class="choice" onclick="v16DialogueChoice('reward')">Ask for payment first</button><button class="choice" onclick="closeDialogue()">Close</button>`;return;}
    if(n.role==='magecity'||n.role==='enchant'){UI.dlg.classList.remove('hidden');UI.dlg.innerHTML=drawNpcPortrait(n)+`<b>${n.name}</b><p>Moonhaven studies the Shadow Realm. Mythic orbs can bend weapon trails and fate.</p><button class="choice" onclick="renderEnchanting()">Open enchanting</button><button class="choice" onclick="toggleShadowRealm()">Enter / leave Shadow Realm</button><button class="choice" onclick="closeDialogue()">Close</button>`;return;}
    if(n.role==='arena'){UI.dlg.classList.remove('hidden');UI.dlg.innerHTML=drawNpcPortrait(n)+`<b>${n.name}</b><p>The arena pays warriors who survive waves. Stay until you can no longer stand.</p><button class="choice" onclick="v16StartArena()">Start arena wave</button><button class="choice" onclick="closeDialogue()">Close</button>`;return;}
    if(n.role==='quest'){UI.dlg.classList.remove('hidden');let body=player.quest===0?'The Shadow has returned. Choose why you fight, hero.':player.quest===1?'The Death Gate still breathes. Strike it until it breaks.':'You are becoming the hero Rivertown needs.';UI.dlg.innerHTML=drawNpcPortrait(n)+`<b>${n.name}</b><p>${body}</p><button class="choice" onclick="v16DialogueChoice('mercy')">I fight to save the people</button><button class="choice" onclick="v16DialogueChoice('power')">I fight to master the Shadow</button><button class="choice" onclick="acceptQuest()">Accept / continue quest</button><button class="choice" onclick="closeDialogue()">Close</button>`;return;}
    oldTalkV16(n);
  };
  window.v16DialogueChoice=(choice)=>{ensureV16(); if(choice==='honor'){player.reputation.rivertown+=35; if(!player.inv.includes('dragonkey'))player.inv.push('dragonkey'); banner('HONOR BOUND','Dragon Peak Sigil received');}
    if(choice==='reward'){player.gold+=120; player.reputation.rivertown=Math.max(0,player.reputation.rivertown-10); if(!player.inv.includes('dragonkey'))player.inv.push('dragonkey'); banner('PAID CONTRACT','+120 gold · Dragon Peak Sigil received');}
    if(choice==='mercy'){player.reputation.rivertown+=20; player.corruption=Math.max(0,player.corruption-5); banner('PATH OF MERCY','Rivertown trusts you');}
    if(choice==='power'){player.corruption=clamp(player.corruption+10,0,100); player.inv.push('mythicorb'); banner('PATH OF POWER','Shadow corruption rises');}
    closeDialogue(); updateUI(); };
  window.v16StartArena=()=>{v16ArenaWave=0; enemies=[]; banner('ARENA STARTED','Prepare yourself'); closeDialogue();};

  function renderEnchanting(){UI.win.classList.remove('hidden');let has=player.inv.includes('mythicorb');UI.win.innerHTML='<h2>Moonhaven Enchanting</h2><p>Use Mythic Orbs to awaken unique effects.</p><div class="slot"><b>Current weapon</b><br>'+(player.gear.weapon?items[player.gear.weapon].name:'No weapon equipped')+'</div><button '+(!has||!player.gear.weapon?'disabled':'')+' onclick="awakenWeapon()">Awaken weapon - 1 Mythic Orb</button> <button onclick="closeWin()">Close</button>';}
  window.renderEnchanting=renderEnchanting;
  window.awakenWeapon=()=>{let i=player.inv.indexOf('mythicorb');if(i<0||!player.gear.weapon)return toast('You need an equipped weapon and a Mythic Orb');player.inv.splice(i,1);let w=player.gear.weapon;player.upgrades[w]=(player.upgrades[w]||0)+5;banner('WEAPON AWAKENED',items[w].name+' gains +5 power');renderEnchanting();};

  const oldSetBonusV16 = setBonus;
  setBonus=function(){let base=oldSetBonusV16();let equipped=Object.values(player.gear).filter(Boolean).map(id=>items[id]);let dragon=equipped.filter(i=>i.set==='Dragon').length, storm=equipped.filter(i=>i.set==='Storm').length;if(dragon>=2)base+='<br>Dragon Set 2/2: fire trail and +30 armor';if(storm>=1)base+='<br>Storm item: lightning trail on attacks';return base;};

  const oldRenderMoreV16 = renderMore;
  renderMore=function(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Old Tavern Menu</h2><p>Extra systems are moved here so the bottom bar stays clean.</p><div class="menuGrid">'+[
    ['tavern','Tavern Rumors'],['bounty','Bounty Board'],['forge','Blacksmith Forge'],['bank','Rivertown Bank'],['codex','Monster Codex'],['travel','World Map / Travel'],['settings','Settings'],['characterStats','Character Sheet'],['reputation','Reputation'],['companion','Companion'],['mount','Mount'],['shadowrealm','Shadow Realm'],['enchant','Enchanting'],['suggestions','Future Ideas'],['save','Save Game']
  ].map(a=>`<button class="smallBtn" onclick="menuAction('${a[0]}')">${a[1]}</button>`).join('')+'</div><div class="separator"></div><p class="hintLine">Tip: I Inventory · C Gear · K Skills · J Quests · M Map · B Bounty · H Mount</p><button onclick="closeWin()">Close</button>';};
  const oldMenuActionV16 = window.menuAction;
  window.menuAction=(a)=>({tavern:renderTavern,bounty:renderBounties,forge:renderForge,bank:renderBank,codex:renderCodex,travel:renderMap,settings:renderSettings,characterStats:renderCharacterSheet,reputation:renderReputation,companion:renderCompanion,mount:renderMount,shadowrealm:toggleShadowRealm,enchant:renderEnchanting,suggestions:renderSuggestions,save})[a]?.();

  const oldRenderSuggestionsV16 = renderSuggestions;
  renderSuggestions=function(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>v16 Added Systems</h2><div class="slot"><b>New regions</b><br>Ironhold, Moonhaven, Ironhold Arena and Dragon Peak.</div><div class="slot"><b>Endgame</b><br>Ancient Dragon, world bosses, corruption stages and Shadow Realm scaling.</div><div class="slot"><b>RPG depth</b><br>Dialogue choices, mythic loot, enchanting and companion training.</div><div class="slot"><b>Next possible polish</b><br>True sprite sheets, cutscenes, hand-made map art, and more real audio stingers.</div><button onclick="closeWin()">Close</button>';};

  // Fix Dutch debug text left from older versions
  const oldSettingsV16 = renderSettings;
  renderSettings=function(){oldSettingsV16(); UI.win.innerHTML=UI.win.innerHTML.replace('Fast travel voor testen en debuggen.','Fast travel and world navigation.').replace('om muziek te activeren','to enable music');};
  const oldRenderQuestV16 = renderQuest;
  renderQuest=function(){oldRenderQuestV16(); UI.win.innerHTML=UI.win.innerHTML.replaceAll('Ga naar','Travel to').replaceAll('Versla','Defeat').replaceAll('Koop of vind','Buy or find').replaceAll('ruïne deur','ruins door');};

  // Better mythic colors in loot drops / inventory windows through existing classes
  player.visited=player.visited||{town:true};
  if(!player.visited[map])player.visited[map]=true;
  saveKey='darkrealm_v16_all_in_save';
})();

// ---------- v16.1 small fixes: special keys and ambience for new regions ----------
(function(){
  const oldHoverV161=isHoverInteract;
  isHoverInteract=function(x,y){return oldHoverV161(x,y);};
  const oldClickV161=clickDoorOrNpc;
  clickDoorOrNpc=function(x,y){
    const world={x:x+cam.x,y:y+cam.y};
    const d=cur().doors.find(d=>world.x>=d.x&&world.x<=d.x+d.w&&world.y>=d.y&&world.y<=d.y+d.h&&dist(player,{x:d.x+d.w/2,y:d.y+d.h/2})<95);
    if(d && d.locked && !player.opened[d.id]){
      const required=d.id==='dragonSeal'?'dragonkey':d.id==='fortressGate'?'shadowseal':'key';
      if(player.inv.includes(required)){player.opened[d.id]=true;d.locked=false;toast('Door unlocked with '+items[required].name);}
      else {toast('Locked. You need '+items[required].name+'.');return true;}
    }
    return oldClickV161(x,y);
  };
  const oldAmbientV161=audio.playAmbient.bind(audio);
  audio.playAmbient=function(m){
    const alias={ironhold:'town',moonhaven:'forest',arena:'dungeon',dragonPeak:'fortress'}[m]||m;
    return oldAmbientV161(alias);
  };
})();


// ---------- v17 real polish: main menu, save slots, custom swing, monster audio, death animations and story cutscenes ----------
(function(){
  'use strict';

  const V17_SLOT_PREFIX = 'darkrealm_v17_slot_';
  let activeSlot = 1;
  let cutscene = null;
  let deathAnims = [];
  let hoverSoundCooldown = 0;
  let lastHoverState = false;

  function ensureV17State(){
    player.story = player.story || {intro:false, firstGate:false, shadowKing:false};
    player.settings = player.settings || {autoSave:true};
  }

  // Use instant WebAudio swing so the sound does not arrive late.
  audio.playSwing = function(){
    if(!this.ctx)this.ctx=new (window.AudioContext||window.webkitAudioContext)();
    if(this.ctx.state==='suspended')this.ctx.resume();
    if(this.sfxVol<=0)return;
    const now=this.ctx.currentTime;
    const dur=.16;
    const out=this.ctx.destination;

    const noiseBuf=this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate*dur), this.ctx.sampleRate);
    const data=noiseBuf.getChannelData(0);
    let last=0;
    for(let i=0;i<data.length;i++){
      const t=i/data.length;
      last=last*.78+(Math.random()*2-1)*.22;
      data[i]=last*Math.sin(Math.PI*t)*(0.75+Math.random()*0.12);
    }
    const noise=this.ctx.createBufferSource();
    noise.buffer=noiseBuf;
    const nf=this.ctx.createBiquadFilter();
    nf.type='bandpass';
    nf.frequency.setValueAtTime(420,now);
    nf.frequency.exponentialRampToValueAtTime(1850,now+dur*.72);
    nf.Q.value=.9;
    const ng=this.ctx.createGain();
    ng.gain.setValueAtTime(.0001,now);
    ng.gain.linearRampToValueAtTime(.24*this.sfxVol,now+.015);
    ng.gain.exponentialRampToValueAtTime(.001,now+dur);
    noise.connect(nf); nf.connect(ng); ng.connect(out); noise.start(now); noise.stop(now+dur);

    const osc=this.ctx.createOscillator();
    osc.type='sawtooth';
    osc.frequency.setValueAtTime(260+Math.random()*80,now);
    osc.frequency.exponentialRampToValueAtTime(95,now+dur);
    const og=this.ctx.createGain();
    og.gain.setValueAtTime(.08*this.sfxVol,now);
    og.gain.exponentialRampToValueAtTime(.001,now+dur);
    osc.connect(og); og.connect(out); osc.start(now); osc.stop(now+dur);
  };

  const oldAudioStartV17 = audio.start.bind(audio);
  audio.start = function(){
    oldAudioStartV17();
    ['monster_attack','skeleton_attack','wolf_attack','brute_attack','void_attack','boss_roar','inventory_hover','ui_click','menu_open','save','death_skel','death_wolf','death_brute','death_void'].forEach(n=>{
      if(!this.sounds[n]){
        let a=new Audio('assets/audio/'+n+'.wav');
        a.preload='auto';
        a.volume=this.sfxVol;
        this.sounds[n]=a;
      }
    });
  };

  function setSlot(slot){ activeSlot=slot; saveKey=V17_SLOT_PREFIX+slot; }
  window.startGameSlot = function(slot, shouldLoad){
    ensureV17State();
    setSlot(slot);
    if(!shouldLoad)localStorage.removeItem(saveKey);
    started=true;
    UI.start.style.display='none';
    audio.start();
    if(shouldLoad)load();
    else {
      map='town';
      player.x=360; player.y=620;
      player.hp=player.maxHp;
      spawnEnemies();
      setTimeout(()=>startStoryCutscene('intro'),180);
    }
    audio.playAmbient(map);
    updateUI();
    toast(shouldLoad?'Loaded save slot '+slot:'New game started in slot '+slot);
  };
  window.openStartSettings = function(){
    const old=UI.win.innerHTML;
    UI.win.classList.remove('hidden');
    UI.win.innerHTML = `<h2>Settings</h2>
      <div class="slot"><b>Music Volume</b><br><input type="range" min="0" max="100" value="${Math.round(audio.musicVol*100)}" oninput="audio.setMusicVolume(this.value/100)"></div>
      <div class="slot"><b>SFX Volume</b><br><input type="range" min="0" max="100" value="${Math.round(audio.sfxVol*100)}" oninput="audio.setSfxVolume(this.value/100)"></div>
      <button onclick="closeWin()">Close</button>`;
  };

  function hasSave(slot){ return !!localStorage.getItem(V17_SLOT_PREFIX+slot); }
  function renderStartMenu(){
    if(!UI.start)return;
    const panel=UI.start.querySelector('.heroPanel');
    if(!panel)return;
    panel.innerHTML = `<h1>DARK REALM RPG</h1>
      <p>Custom Swing & RPG Polish v17</p>
      <div class="startMenuGrid">
        ${[1,2,3].map(s=>`<div class="saveCard"><b>Save Slot ${s}</b><br><small>${hasSave(s)?'Saved adventure found':'Empty slot'}</small><br>
          <button onclick="startGameSlot(${s}, false)">New Game</button>
          <button ${hasSave(s)?'':'disabled'} onclick="startGameSlot(${s}, true)">Continue</button></div>`).join('')}
      </div>
      <button onclick="openStartSettings()">Settings</button>
      <small>ZQSD / arrow keys move · click attack/door/chest · E talk · I inventory · C gear · K skills · J quests · M map · B bounty · H mount</small>`;
  }
  renderStartMenu();

  // Prevent original single-button handler from being required.
  const startBtn=document.getElementById('startBtn');
  if(startBtn){startBtn.onclick=()=>window.startGameSlot(1,true);}

  const oldSaveV17 = save;
  save = function(){
    ensureV17State();
    localStorage.setItem(saveKey,JSON.stringify({player,map,maps,bounties,activeSlot}));
    toast('Game saved to slot '+activeSlot);
    audio.play('save');
  };
  window.save = save;

  const oldRenderMoreV17 = renderMore;
  renderMore = function(){
    oldRenderMoreV17();
    UI.win.innerHTML = UI.win.innerHTML.replace("['save','Save Game']", "['save','Save Game']");
    const insert = `<button class="smallBtn" onclick="renderSaveSlots()">Save Slots</button>
                    <button class="smallBtn" onclick="startStoryCutscene('intro')">Replay Intro</button>`;
    UI.win.innerHTML = UI.win.innerHTML.replace('</div><div class="separator"></div>', insert+'</div><div class="separator"></div>');
  };
  window.renderMore = renderMore;

  window.renderSaveSlots = function(){
    UI.win.classList.remove('hidden');
    UI.win.innerHTML = `<h2>Save Slots</h2>
      <p>Use separate save files for testing builds or starting over without deleting your main hero.</p>
      <div class="menuGrid">
      ${[1,2,3].map(s=>`<button class="smallBtn" onclick="setActiveSaveSlot(${s})">Use Slot ${s}<br><small>${hasSave(s)?'Has save':'Empty'}</small></button>
      <button class="smallBtn" ${hasSave(s)?'':'disabled'} onclick="loadSaveSlot(${s})">Load Slot ${s}</button>`).join('')}
      </div>
      <button onclick="save()">Save Current Slot</button>
      <button onclick="closeWin()">Close</button>`;
  };
  window.setActiveSaveSlot=function(s){setSlot(s);toast('Active save slot: '+s);audio.play('ui_click');renderSaveSlots();};
  window.loadSaveSlot=function(s){setSlot(s);load();audio.play('save');toast('Loaded slot '+s);renderSaveSlots();};

  const oldAttackV17 = attack;
  attack = function(x,y){
    audio.play('ui_click');
    return oldAttackV17(x,y);
  };

  const oldHurtPlayerV17 = hurtPlayer;
  hurtPlayer = function(n){
    oldHurtPlayerV17(n);
    audio.play('monster_attack');
  };

  const oldUpdateV17 = update;
  update = function(dt){
    oldUpdateV17(dt);
    hoverSoundCooldown=Math.max(0,hoverSoundCooldown-dt);
    if(mouse && started){
      const h=isHoverInteract(mouse.x,mouse.y);
      if(h && !lastHoverState && hoverSoundCooldown<=0){audio.play('inventory_hover');hoverSoundCooldown=.16;}
      lastHoverState=h;
    }
    if(cutscene){cutscene.t+=dt;if(cutscene.t>cutscene.d){cutscene=null;}}
    deathAnims = deathAnims.filter(d=>{d.t+=dt; return d.t<d.d;});
  };

  const oldDamageEnemyV17 = damageEnemy;
  damageEnemy = function(e,dmg){
    if(e.type==='boss' && e.hp===e.max) audio.play('boss_roar');
    return oldDamageEnemyV17(e,dmg);
  };

  const oldKillEnemyV17 = killEnemy;
  killEnemy = function(e){
    const snapshot={x:e.x,y:e.y,type:e.type,name:e.name,w:e.w||34,h:e.h||38,t:0,d:.8};
    deathAnims.push(snapshot);
    if(e.type==='skel')audio.play('death_skel');
    else if(e.type==='wolf')audio.play('death_wolf');
    else if(e.type==='brute')audio.play('death_brute');
    else if(e.type==='void'||e.type==='boss')audio.play('death_void');
    else audio.play('death');
    return oldKillEnemyV17(e);
  };

  const oldRenderInventoryV17 = renderInventory;
  renderInventory = function(){audio.play('menu_open');oldRenderInventoryV17();};
  window.renderInventory = renderInventory;
  const oldRenderGearV17 = renderGear;
  renderGear = function(){audio.play('menu_open');oldRenderGearV17();};
  window.renderGear = renderGear;
  const oldRenderSkillsV17 = renderSkills;
  renderSkills = function(){audio.play('menu_open');oldRenderSkillsV17();};
  window.renderSkills = renderSkills;

  function startStoryCutscene(kind){
    ensureV17State();
    let slides={
      intro:[
        'Five hundred years after the first Shadow War, Rivertown hears the gates whisper again.',
        'Elder Marris believes you are the only warrior close enough to stop the first Death Gate.',
        'Find Marris, earn your steel, and push back the Shadow before the realm falls.'
      ],
      gate:[
        'The Death Gate cracks under your blade.',
        'Its scream echoes across the Old Graveyard.',
        'But every broken gate feeds the darkness waiting behind the veil.'
      ],
      shadowking:[
        'The Shadow King has fallen.',
        'For one breath, the realm is quiet.',
        'But legends say the Shadow never dies. It only waits.'
      ]
    }[kind]||['The adventure continues.'];
    cutscene={slides,t:0,d:slides.length*2.35,kind};
    if(kind==='intro')player.story.intro=true;
  }
  window.startStoryCutscene = startStoryCutscene;

  const oldAttackGateCheck = attack;
  // Gate cutscene hook via draw/update checking.
  const oldDrawWorldV17 = drawWorld;
  drawWorld = function(){
    oldDrawWorldV17();
    drawDeathAnimationsV17();
    drawCutsceneV17();
  };

  function drawDeathAnimationsV17(){
    deathAnims.forEach(d=>{
      const p=d.t/d.d, sx=d.x-cam.x+16, sy=d.y-cam.y+20;
      ctx.save();
      ctx.globalAlpha=1-p;
      if(d.type==='skel'){
        ctx.fillStyle='#d7d0b9';
        for(let i=0;i<10;i++)ctx.fillRect(sx+Math.cos(i)*p*42+(i%3)*4,sy+Math.sin(i*2)*p*30,5,5);
      }else if(d.type==='wolf'){
        ctx.fillStyle='#4c3b35';ctx.fillRect(sx-20,sy+p*16,42,12);ctx.fillStyle='rgba(120,40,30,.45)';ctx.fillRect(sx-12,sy+12,28,4);
      }else if(d.type==='brute'){
        ctx.fillStyle='rgba(95,70,55,'+(1-p)+')';ctx.beginPath();ctx.ellipse(sx,sy+18*p,34,18,0,0,7);ctx.fill();
      }else{
        ctx.globalCompositeOperation='lighter';
        ctx.strokeStyle='rgba(185,100,255,'+(1-p)+')';ctx.lineWidth=4;
        ctx.beginPath();ctx.arc(sx,sy,20+p*45,0,7);ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawCutsceneV17(){
    if(!cutscene)return;
    const idx=Math.min(cutscene.slides.length-1,Math.floor(cutscene.t/2.35));
    const local=(cutscene.t%2.35)/2.35;
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(0,0,C.width,C.height);
    ctx.strokeStyle='#d6a85a';ctx.lineWidth=4;ctx.fillStyle='rgba(30,15,6,.92)';
    ctx.fillRect(C.width/2-390,C.height/2-105,780,210);ctx.strokeRect(C.width/2-390,C.height/2-105,780,210);
    ctx.textAlign='center';
    ctx.fillStyle='#ffd36a';ctx.font='bold 30px Georgia';ctx.fillText('DARK REALM RPG',C.width/2,C.height/2-55);
    ctx.fillStyle='#fff0c8';ctx.font='20px Georgia';
    wrapText(ctx,cutscene.slides[idx],C.width/2,C.height/2-8,690,30);
    ctx.fillStyle='rgba(255,240,200,.65)';ctx.font='14px Georgia';ctx.fillText('Click or press Escape to skip',C.width/2,C.height/2+76);
    ctx.restore();
  }
  function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' '); let line = '', yy=y;
    for(let n=0;n<words.length;n++){
      const testLine = line + words[n] + ' ';
      if(context.measureText(testLine).width > maxWidth && n>0){context.fillText(line, x, yy); line = words[n] + ' '; yy += lineHeight;}
      else line = testLine;
    }
    context.fillText(line, x, yy);
  }

  const oldMouseDownV17 = C.onmousedown;
  document.addEventListener('keydown',e=>{if(cutscene&&(e.key==='Escape'||e.key===' ')){cutscene=null;}});
  C.addEventListener('click',()=>{if(cutscene)cutscene=null;});

  const oldBannerV17 = banner;
  banner = function(title,sub=''){
    oldBannerV17(title,sub);
    if(title==='DEATH GATE DESTROYED' && !player.story?.firstGate){ensureV17State();player.story.firstGate=true;setTimeout(()=>startStoryCutscene('gate'),300);}
    if(title==='THE SHADOW KING DEFEATED' && !player.story?.shadowKing){ensureV17State();player.story.shadowKing=true;setTimeout(()=>startStoryCutscene('shadowking'),300);}
  };

  // Better readable suggestions panel.
  const oldRenderSuggestionsV17 = renderSuggestions;
  renderSuggestions = function(){
    UI.win.classList.remove('hidden');
    UI.win.innerHTML = `<h2>Next Polish Ideas</h2>
      <div class="slot"><b>True Sprite Sheets</b><br>Replace procedural pixel characters with hand-drawn 4-direction walk/attack/death sheets while preserving the classic look.</div>
      <div class="slot"><b>Handmade Dungeon Art</b><br>Give Skeleton King, Shadow Fortress and Dragon Peak unique tiles, traps and puzzle rooms.</div>
      <div class="slot"><b>Quest Cutscenes</b><br>Add short scenes before bosses, after gates, and when entering the Shadow Realm.</div>
      <div class="slot"><b>Audio Pass 2</b><br>Unique monster voices, boss themes, footstep surfaces and ambience loops per room.</div>
      <button onclick="closeWin()">Close</button>`;
  };
  window.renderSuggestions = renderSuggestions;

  // UI sound for buttons and item hovers.
  document.addEventListener('mouseover',e=>{
    if(e.target.closest && (e.target.closest('button')||e.target.closest('.item')) && hoverSoundCooldown<=0){
      audio.play('inventory_hover'); hoverSoundCooldown=.12;
    }
  }, true);
  document.addEventListener('click',e=>{
    if(e.target.closest && e.target.closest('button')) audio.play('ui_click');
  }, true);

  // Make menu action aware of new save slot panel.
  const oldMenuActionV17 = window.menuAction;
  window.menuAction = function(a){
    if(a==='saveSlots')return renderSaveSlots();
    return oldMenuActionV17(a);
  };

  // Expose version marker.
  window.DARK_REALM_RPG_VERSION='v17 custom swing + menu polish';
})();



/* v18: user music + visible equipment overhaul + boss phases + cinematic camera polish */
(function(){
  let cinematic={time:0,max:0,title:'',sub:'',zoom:1.08};
  let hitStop=0;

  function startCinematic(title,sub='',time=2.2,zoom=1.08){
    cinematic={time,max:time,title,sub,zoom};
    if(typeof screenShake!=='undefined') screenShake=Math.max(screenShake,.25);
  }
  window.startCinematic=startCinematic;

  // Stronger, instant procedural swing. Uses WebAudio immediately, no delayed mp3 decoding.
  audio.playSwing=function(){
    if(this.sfxVol<=0)return;
    if(!this.ctx)this.ctx=new (window.AudioContext||window.webkitAudioContext)();
    if(this.ctx.state==='suspended')this.ctx.resume();
    const now=this.ctx.currentTime;
    const master=this.ctx.createGain();
    master.gain.setValueAtTime(0.0001,now);
    master.gain.exponentialRampToValueAtTime(0.22*this.sfxVol,now+0.012);
    master.gain.exponentialRampToValueAtTime(0.0001,now+0.105);
    master.connect(this.ctx.destination);
    const base=player.gear.weapon==='axe'?185:player.gear.weapon==='gatebreaker'?150:240;
    [base,base*1.62].forEach((f,i)=>{
      const o=this.ctx.createOscillator();
      o.type=i?'sawtooth':'triangle';
      o.frequency.setValueAtTime(f*1.9,now);
      o.frequency.exponentialRampToValueAtTime(f*.78,now+0.105);
      o.connect(master); o.start(now); o.stop(now+0.115);
    });
    const noise=this.ctx.createBufferSource();
    const buffer=this.ctx.createBuffer(1,Math.floor(this.ctx.sampleRate*.09),this.ctx.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*(1-i/data.length);
    const filter=this.ctx.createBiquadFilter();
    filter.type='highpass'; filter.frequency.value=900;
    noise.buffer=buffer; noise.connect(filter); filter.connect(master); noise.start(now); noise.stop(now+.09);
  };

  // Extra visual equipment layer: capes, armor plates, helms, shields, rings and weapon aura.
  function drawV18EquipmentOverlay(){
    if(!started)return;
    const sx=Math.floor(player.x-cam.x), sy=Math.floor(player.y-cam.y);
    const cx=sx+14, cy=sy+28;
    ctx.save();
    const attack=(player.attackT||0)>0;
    if(player.gear.armor==='shadowset'){
      ctx.fillStyle='rgba(62,30,92,.92)';
      ctx.beginPath();ctx.moveTo(cx-18,cy-2);ctx.lineTo(cx+18,cy-2);ctx.lineTo(cx+25,cy+46);ctx.lineTo(cx-25,cy+46);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(190,112,255,.5)';ctx.stroke();
    }
    if(player.gear.armor==='shadowmail'){
      ctx.fillStyle='rgba(22,30,40,.94)';
      ctx.fillRect(cx-16,cy-4,32,35);
      ctx.strokeStyle='rgba(155,180,205,.65)';ctx.lineWidth=2;ctx.strokeRect(cx-16,cy-4,32,35);
      ctx.fillStyle='rgba(210,225,235,.25)';ctx.fillRect(cx-10,cy,20,3);ctx.fillRect(cx-11,cy+12,22,3);
    }
    if(player.gear.armor==='plate'||player.gear.armor==='bonearmor'){
      ctx.fillStyle=player.gear.armor==='bonearmor'?'#d7d0b9':'#8c96a3';
      ctx.fillRect(cx-14,cy-4,28,10);ctx.fillRect(cx-13,cy+10,26,10);
      ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(cx-10,cy-1,20,2);
    }
    if(player.gear.helmet==='shadowhelm'){
      ctx.fillStyle='#1a1028';ctx.fillRect(cx-17,cy-39,34,10);
      ctx.fillStyle='#b06cff';ctx.fillRect(cx-5,cy-38,10,2);
    }
    if(player.gear.helmet==='bonehelm'||player.gear.helmet==='crown'){
      ctx.fillStyle=player.gear.helmet==='crown'?'#ffd36a':'#d7d0b9';
      ctx.fillRect(cx-16,cy-40,32,7);
      ctx.fillStyle='#8a6cff';ctx.fillRect(cx-2,cy-43,4,4);
    }
    if(player.gear.shield||player.gear.armor==='royalshield'){
      ctx.fillStyle='#6f4b25';ctx.fillRect(cx-28,cy+1,14,28);
      ctx.strokeStyle='#d6a85a';ctx.lineWidth=2;ctx.strokeRect(cx-28,cy+1,14,28);
      ctx.fillStyle='#d6a85a';ctx.fillRect(cx-24,cy+8,6,14);
    }
    if(player.gear.ring==='emberring'){
      ctx.strokeStyle='rgba(255,110,30,.9)';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(cx+22,cy+24,8+Math.sin(worldTime*7)*2,0,7);ctx.stroke();
    }
    if(['eclipse','soulfang','voidreaver'].includes(player.gear.weapon)){
      ctx.save();ctx.globalCompositeOperation='lighter';
      ctx.strokeStyle='rgba(176,108,255,.35)';ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(cx+20,cy+12,24+Math.sin(worldTime*6)*2,0,7);ctx.stroke();
      ctx.restore();
    }
    if(player.gear.weapon==='shadowblade'){
      ctx.save();ctx.globalCompositeOperation='lighter';
      ctx.strokeStyle='rgba(175,200,220,.22)';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(cx+20,cy+12,22+Math.sin(worldTime*4)*1.5,0,7);ctx.stroke();
      ctx.restore();
    }
    if(player.gear.weapon==='gatebreaker'||player.gear.weapon==='dragonfang'){
      ctx.save();ctx.globalCompositeOperation='lighter';
      ctx.strokeStyle='rgba(255,205,80,.45)';ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(cx+20,cy+12,25,0,7);ctx.stroke();
      ctx.restore();
    }
    if(attack){
      const p=1-player.attackT/.28;
      ctx.globalAlpha=.5;
      ctx.strokeStyle=player.gear.weapon==='gatebreaker'?'#ffd36a':player.gear.weapon==='shadowblade'?'#b8c9d8':['eclipse','soulfang','voidreaver'].includes(player.gear.weapon)?'#b06cff':'#fff0b4';
      ctx.lineWidth=8;
      ctx.beginPath();ctx.arc(cx+12,cy+8,42,-1.3+p*2.2,.2+p*2.4);ctx.stroke();
    }
    ctx.restore();
  }

  const oldDrawWorldV18=drawWorld;
  drawWorld=function(){
    if(String(cinematic.title||'').toLowerCase().includes('gate lord') && map!=='ruins'){ cinematic.time=0; }
    const active=cinematic.time>0;
    if(active){
      ctx.save();
      const p=1-cinematic.time/cinematic.max;
      const z=1+(cinematic.zoom-1)*Math.sin(Math.PI*p);
      ctx.translate(C.width/2,C.height/2);ctx.scale(z,z);ctx.translate(-C.width/2,-C.height/2);
      oldDrawWorldV18();
      ctx.restore();
      ctx.save();
      ctx.fillStyle='rgba(0,0,0,.50)';
      ctx.fillRect(0,0,C.width,58);ctx.fillRect(0,C.height-58,C.width,58);
      ctx.textAlign='center';ctx.fillStyle='#ffd36a';ctx.font='bold 32px Georgia';
      ctx.strokeStyle='#000';ctx.lineWidth=5;ctx.strokeText(cinematic.title,C.width/2,54);ctx.fillText(cinematic.title,C.width/2,54);
      ctx.fillStyle='#fff0c8';ctx.font='16px Georgia';ctx.fillText(cinematic.sub,C.width/2,C.height-28);
      ctx.restore();
    }else oldDrawWorldV18();
    drawV18EquipmentOverlay();
  };

  function phaseSpawn(e,type,count,range=130){
    for(let i=0;i<count;i++){
      const a=Math.PI*2*i/count+rnd(-.4,.4);
      enemies.push(makeEnemy(type,e.x+Math.cos(a)*range,e.y+Math.sin(a)*range));
    }
  }
  function updateBossPhases(dt){
    enemies.forEach(e=>{
      if(e.type!=='boss')return;
      const ratio=e.hp/e.max;
      e.phase=e.phase||1;
      if(ratio<.66 && e.phase<2){
        e.phase=2;e.dmg=Math.floor(e.dmg*1.25);e.speed*=1.12;
        startCinematic((e.name||'Boss')+' - PHASE II','The battle intensifies',2.0,1.09);
        audio.play('boss_roar');screenShake=Math.max(screenShake,.55);
        phaseSpawn(e,e.name==='Skeleton King'?'skel':e.name==='The Shadow King'?'void':'knight',3,115);
      }
      if(ratio<.33 && e.phase<3){
        e.phase=3;e.dmg=Math.floor(e.dmg*1.35);e.speed*=1.15;
        startCinematic((e.name||'Boss')+' - FINAL PHASE','Survive the shadow rage',2.2,1.11);
        audio.play('boss_roar');screenShake=Math.max(screenShake,.75);
        for(let i=0;i<24;i++)particles.push({x:e.x+e.w/2,y:e.y+e.h/2,vx:rnd(-180,180),vy:rnd(-180,180),s:rnd(3,7),c:e.name==='Skeleton King'?'#d7d0b9':'#b06cff',life:rnd(.5,1.2)});
        phaseSpawn(e,e.name==='Skeleton King'?'brute':e.name==='The Shadow King'?'void':'knight',2,150);
      }
      if(e.phase>=2){
        e.specialCd=Math.max(0,(e.specialCd||0)-dt);
        if(e.specialCd<=0){
          e.specialCd=e.phase===3?2.1:3.2;
          audio.play(e.name==='Skeleton King'?'skeleton_attack':'void_attack');
          const count=e.phase===3?12:8;
          for(let i=0;i<count;i++){
            const a=Math.PI*2*i/count+worldTime;
            particles.push({x:e.x+e.w/2,y:e.y+e.h/2,vx:Math.cos(a)*150,vy:Math.sin(a)*150,s:5,c:e.name==='Skeleton King'?'#d7d0b9':'#b06cff',life:.9});
          }
          if(dist(e,player)<160){
            hurtPlayer(Math.floor(e.dmg*.65));
            screenShake=Math.max(screenShake,.35);
          }
        }
      }
    });
  }

  const oldUpdateV18=update;
  update=function(dt){
    if(hitStop>0){hitStop-=dt; dt*=.25;}
    oldUpdateV18(dt);
    if(cinematic.time>0)cinematic.time=Math.max(0,cinematic.time-dt);
    updateBossPhases(dt);
  };

  const oldAttackV18=attack;
  attack=function(x,y){
    player.attackWindup=.06;player.attackRecovery=.18;
    oldAttackV18(x,y);
    hitStop=.025;
  };

  const oldDamageEnemyV18=damageEnemy;
  damageEnemy=function(e,dmg){
    const before=e.hp;
    oldDamageEnemyV18(e,dmg);
    if(before>e.hp){
      hitStop=Math.max(hitStop,.035);
      if(e.type==='boss')screenShake=Math.max(screenShake,.18);
    }
  };

  const oldSpawnEnemiesV18=spawnEnemies;
  spawnEnemies=function(){
    oldSpawnEnemiesV18();
    const boss=enemies.find(e=>e.type==='boss');
    if(boss && !((boss.name||'').toLowerCase().includes('gate lord') && map!=='ruins'))startCinematic((boss.name||'BOSS').toUpperCase(),'Prepare yourself',2.0,1.08);
  };

  // Make sure the user's uploaded royalty-free track is always selected.
  const oldAudioStartV18=audio.start.bind(audio);
  audio.start=function(){
    oldAudioStartV18();
    try{
      if(this.music && !this.music.src.includes('Labyrinth%20Of%20Lost%20Dreams')){
        this.music.pause();
        this.music=new Audio('assets/audio/Dark Sad Fantasy Music Royalty Free Labyrinth Of Lost Dreams.mp3');
        this.music.loop=true;this.music.volume=this.musicVol;this.music.play().catch(()=>{});
      }
    }catch(e){}
  };

  const oldRenderSettingsV18=renderSettings;
  renderSettings=function(){
    oldRenderSettingsV18();
    const note=document.createElement('div');
    note.className='slot';
    note.innerHTML='<b>Music Track</b><br><small>Using your uploaded Labyrinth Of Lost Dreams background music.</small>';
    UI.win.appendChild(note);
  };
  window.renderSettings=renderSettings;

  // Version marker and README-visible note
  window.DARK_REALM_RPG_VERSION='v18 user music + boss phases + cinematic equipment polish';
})();


/* ============================================================
   v19 Living World + Combat Feel Expansion
   Adds:
   - animated water/rivers and fishing spots
   - travelers and campfires
   - birds that land/take off
   - visible mount variants + cape overlays
   - impact freeze, crit burst, hit sparks
   - richer boss phase cutscenes
   - weather polish: storm flashes and drifting leaves
   ============================================================ */
(function(){
  const V19 = {
    hitStop: 0,
    flash: 0,
    t: 0,
    travelers: [
      {id:'travelerB',name:'Wandering Guard',map:'forest',x:120,y:520,tx:1550,ty:980,style:'guard',dir:1,say:'Stay near the road.'},
      {id:'travelerC',name:'Lost Pilgrim',map:'graveyard',x:260,y:850,tx:1220,ty:410,style:'hermit',dir:1,say:'The graves whisper tonight.'}
    ],
    campfires: {
      town:[[330,760],[1390,760]],
      forest:[[530,850],[1420,420]],
      graveyard:[[450,720]],
      marsh:[[310,820]],
      ruins:[[845,680]],
      dungeon:[[370,610]],
      fortress:[[1220,760]]
    },
    water: {
      town:[{x:180,y:990,w:1420,h:85,type:'river'}],
      forest:[{x:720,y:930,w:720,h:70,type:'river'}],
      marsh:[{x:160,y:770,w:1180,h:135,type:'swamp'},{x:1080,y:230,w:330,h:90,type:'pond'}],
      dragonPeak:[{x:460,y:760,w:760,h:80,type:'ice'}]
    },
    fishing: {
      town:[{x:520,y:980,label:'River Fish'}],
      forest:[{x:1080,y:915,label:'Forest Trout'}],
      marsh:[{x:1180,y:760,label:'Shadow Eel'}]
    },
    landedBirds: []
  };
  window.DARK_REALM_RPG_V19 = V19;

  function v19ColorForWeapon(){
    const wid=player.gear && player.gear.weapon || 'sword';
    if(wid==='shadowblade') return '165,185,205';
    if(['eclipse','soulfang','voidreaver'].includes(wid)) return '185,96,255';
    if(['gatebreaker','dragonfang','stormbrand'].includes(wid)) return '255,205,75';
    if(wid==='axe') return '210,225,235';
    return '245,235,190';
  }

  function drawWaterRect(r){
    const sx=r.x-cam.x, sy=r.y-cam.y;
    const base = r.type==='swamp' ? ['rgba(35,70,62,.72)','rgba(70,120,95,.22)'] :
                 r.type==='ice' ? ['rgba(92,120,150,.55)','rgba(180,220,255,.24)'] :
                 ['rgba(34,76,104,.70)','rgba(88,165,210,.22)'];
    ctx.save();
    ctx.fillStyle=base[0];
    ctx.fillRect(sx,sy,r.w,r.h);
    ctx.strokeStyle='rgba(210,230,255,.16)';
    for(let i=0;i<18;i++){
      const y=sy+10+(i*17+Math.sin(worldTime*1.2+i)*8)%Math.max(20,r.h-12);
      const x=sx+((worldTime*(18+i%4*7)+i*73)%(r.w+130))-120;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+35,y+Math.sin(worldTime+i)*7,x+70,y-Math.sin(worldTime*.8+i)*5,x+120,y);
      ctx.stroke();
    }
    const g=ctx.createLinearGradient(sx,sy,sx,sy+r.h);
    g.addColorStop(0,base[1]);
    g.addColorStop(.5,'rgba(255,255,255,.03)');
    g.addColorStop(1,'rgba(0,0,0,.16)');
    ctx.fillStyle=g; ctx.fillRect(sx,sy,r.w,r.h);
    ctx.restore();
  }

  function drawFishingSpots(){
    (V19.fishing[map]||[]).forEach(f=>{
      const sx=f.x-cam.x, sy=f.y-cam.y;
      ctx.save();
      ctx.globalAlpha=.85;
      ctx.strokeStyle='rgba(210,235,255,.75)';
      ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(sx,sy,11+Math.sin(worldTime*4)*3,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#d7f4ff';ctx.font='11px Georgia';ctx.textAlign='center';
      ctx.fillText('Fishing Spot',sx,sy-16);
      if(dist(player,{x:f.x,y:f.y})<85){
        ctx.fillStyle='#ffe6a0';ctx.fillText('Click to fish',sx,sy+28);
      }
      ctx.restore();
    });
  }

  function drawCampfire(x,y){
    const sx=x-cam.x, sy=y-cam.y;
    ctx.save();
    const flick=Math.sin(worldTime*16+x*.02)*3;
    const g=ctx.createRadialGradient(sx,sy-18,2,sx,sy-18,55+flick*3);
    g.addColorStop(0,'rgba(255,205,80,.34)');
    g.addColorStop(.55,'rgba(255,90,30,.13)');
    g.addColorStop(1,'rgba(255,60,0,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy-18,60+flick*2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#4b2c16';ctx.fillRect(sx-18,sy+1,36,6);
    ctx.fillRect(sx-14,sy-4,28,5);
    ctx.fillStyle='#ffdb66';ctx.beginPath();ctx.ellipse(sx+flick*.4,sy-19,6,14,0,0,7);ctx.fill();
    ctx.fillStyle='#ff7b25';ctx.beginPath();ctx.ellipse(sx-flick*.6,sy-13,10,16,0,0,7);ctx.fill();
    ctx.fillStyle='#d82a16';ctx.beginPath();ctx.ellipse(sx+flick*.5,sy-8,7,10,0,0,7);ctx.fill();
    for(let i=0;i<3;i++){
      ctx.fillStyle='rgba(160,150,130,.12)';
      ctx.beginPath();ctx.arc(sx+Math.sin(worldTime+i)*8,sy-38-((worldTime*10+i*17)%32),6+i*2,0,7);ctx.fill();
    }
    ctx.restore();
  }

  function updateTravelers(dt){
    V19.travelers.forEach(t=>{
      if(t.map!==map) return;
      const dx=t.tx-t.x, dy=t.ty-t.y, d=Math.hypot(dx,dy);
      if(d<8){ const ox=t.x, oy=t.y; t.x=t.tx;t.y=t.ty;t.tx=ox;t.ty=oy; t.dir*=-1; }
      else { t.x+=dx/d*28*dt; t.y+=dy/d*28*dt; t.walking=true; t.anim=(t.anim||0)+dt; }
      if(Math.random()<dt*.018){ t.sayT=2.4; }
      if(t.sayT) t.sayT=Math.max(0,t.sayT-dt);
    });
  }

  function drawTravelers(){
    V19.travelers.forEach(t=>{
      if(t.map!==map) return;
      drawSprite(t.x,t.y,'npc','down',t.anim||0,0,true,t);
      ctx.fillStyle='#f0cf8a';ctx.textAlign='center';ctx.font='12px Georgia';
      ctx.fillText(t.name,t.x-cam.x+14,t.y-cam.y-8);
      if(t.sayT){
        const sx=t.x-cam.x+14, sy=t.y-cam.y-62;
        ctx.save();ctx.globalAlpha=Math.min(1,t.sayT);
        ctx.fillStyle='rgba(255,242,190,.92)';ctx.strokeStyle='#3a2413';ctx.lineWidth=2;
        ctx.fillRect(sx-76,sy-23,152,27);ctx.strokeRect(sx-76,sy-23,152,27);
        ctx.fillStyle='#2a1808';ctx.font='11px Georgia';ctx.textAlign='center';
        ctx.fillText(t.say,sx,sy-6);
        ctx.restore();
      }
    });
  }

  function updateBirdLanding(dt){
    if(!birds) return;
    birds.forEach((b,i)=>{
      b.landTimer=(b.landTimer||rnd(4,18))-dt;
      if(b.landTimer<0){
        b.landed=!b.landed;
        b.landTimer=b.landed?rnd(1.8,4.5):rnd(6,18);
      }
      if(b.landed){
        b.vx = Math.max(3,b.vx*.985);
      }else if(b.vx<22){
        b.vx += 16*dt;
      }
    });
  }

  function drawLandedBirds(){
    if(map!=='town') return;
    birds.forEach((b,i)=>{
      if(!b.landed) return;
      const sx=b.x-cam.x, sy=(b.y+130+(i%3)*34)-cam.y;
      ctx.save();
      ctx.fillStyle='#221d19';
      ctx.fillRect(sx,sy,10,5); ctx.fillRect(sx+7,sy-5,5,5);
      ctx.fillStyle='#d7c36a'; ctx.fillRect(sx+11,sy-3,3,2);
      ctx.restore();
    });
  }

  function drawImpactFlash(){
    if(V19.flash<=0) return;
    ctx.save();
    ctx.globalAlpha=V19.flash;
    ctx.fillStyle='rgba(255,245,200,.16)';
    ctx.fillRect(0,0,C.width,C.height);
    ctx.restore();
  }

  function critBurst(x,y){
    screenShake=Math.max(screenShake,.55);
    V19.flash=Math.max(V19.flash,.35);
    const col=v19ColorForWeapon();
    for(let i=0;i<22;i++){
      const a=Math.PI*2*i/22+rnd(-.12,.12), sp=rnd(80,210);
      particles.push({x:x+15,y:y+18,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,s:rnd(2,6),c:'rgba('+col+',.95)',life:rnd(.35,.85)});
    }
    damageTexts.push({x:x-8,y:y-22,txt:'CRITICAL BURST',c:'#ffe36a',life:.9});
  }

  function drawV19CapeOverlay(){
    const x=Math.floor(player.x-cam.x), y=Math.floor(player.y-cam.y);
    const hasShadow=Object.values(player.gear||{}).some(id=>items[id]?.set==='Shadow') || ['eclipse','soulfang','voidreaver'].includes(player.gear.weapon);
    const hasRoyal=player.gear.shield==='royalshield' || player.gear.ring==='emberring';
    if(!hasShadow&&!hasRoyal) return;
    ctx.save();
    ctx.globalAlpha=.9;
    ctx.fillStyle=hasShadow?'rgba(55,25,85,.88)':'rgba(120,38,30,.82)';
    ctx.beginPath();
    ctx.moveTo(x+5,y+24);
    ctx.lineTo(x+23,y+24);
    ctx.lineTo(x+32+Math.sin(worldTime*5)*3,y+72);
    ctx.lineTo(x-4+Math.cos(worldTime*4)*3,y+72);
    ctx.closePath();ctx.fill();
    ctx.strokeStyle=hasShadow?'rgba(190,112,255,.65)':'rgba(255,205,100,.55)';
    ctx.stroke();
    ctx.restore();
  }

  function drawV19MountOverlay(){
    if(!player.mount || !player.mount.active) return;
    let x=Math.floor(player.x-cam.x),y=Math.floor(player.y-cam.y);
    const shadow=player.shadowRealm || (player.mount.type||'').toLowerCase().includes('shadow');
    ctx.save();
    if(shadow){
      ctx.strokeStyle='rgba(175,80,255,.5)';ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(x+18,y+42,39,20,0,0,7);ctx.stroke();
    }
    if(player.level>=8){
      ctx.fillStyle='rgba(120,125,135,.9)';
      ctx.fillRect(x+1,y+24,38,9);
      ctx.fillStyle='rgba(210,170,80,.9)';
      ctx.fillRect(x+8,y+20,16,6);
    }
    if(player.level>=15){
      ctx.fillStyle='rgba(150,70,35,.85)';
      ctx.beginPath();ctx.moveTo(x+40,y+14);ctx.lineTo(x+62,y+7);ctx.lineTo(x+48,y+30);ctx.fill();
    }
    ctx.restore();
  }

  function drawWeatherV19(){
    // drifting leaves / ash
    const outdoor=!['marrisHouse','guildHall','tavern'].includes(map);
    if(!outdoor) return;
    for(let i=0;i<22;i++){
      const x=(i*151+worldTime*(18+i%5*8))%(C.width+80)-40;
      const y=(i*67+Math.sin(worldTime*.7+i)*20+worldTime*(8+i%3*3))%(C.height+60)-30;
      ctx.fillStyle=map==='fortress'||player.shadowRealm?'rgba(160,75,255,.18)':map==='forest'?'rgba(170,120,60,.20)':'rgba(210,180,120,.12)';
      ctx.fillRect(x,y,3+(i%3),2);
    }
    if((weather==='rain'||map==='fortress') && Math.sin(worldTime*.27)>0.96){
      ctx.fillStyle='rgba(190,200,255,.08)';
      ctx.fillRect(0,0,C.width,C.height);
    }
  }

  function maybeFish(world){
    const spot=(V19.fishing[map]||[]).find(f=>dist(f,world)<42 && dist(player,f)<90);
    if(!spot) return false;
    audio.play('chest');
    const roll=Math.random();
    let reward='potion';
    if(roll>.84) reward='crystal';
    else if(roll>.62) reward='mana';
    else if(roll>.38) reward='fang';
    player.inv.push(reward);
    banner('FISHING SUCCESS', items[reward].name+' found near the water');
    for(let i=0;i<16;i++)particles.push({x:spot.x,y:spot.y,vx:rnd(-80,80),vy:rnd(-90,20),s:rnd(2,4),c:'rgba(145,220,255,.8)',life:rnd(.35,.7)});
    return true;
  }

  // Patch click interaction for fishing
  const oldClickV19 = clickDoorOrNpc;
  clickDoorOrNpc=function(x,y){
    const world={x:x+cam.x,y:y+cam.y};
    if(maybeFish(world)) return true;
    return oldClickV19(x,y);
  };
  window.clickDoorOrNpc=clickDoorOrNpc;

  // Draw patches
  const oldDrawWorldV19 = drawWorld;
  drawWorld=function(){
    oldDrawWorldV19();
    (V19.water[map]||[]).forEach(drawWaterRect);
    (V19.campfires[map]||[]).forEach(p=>drawCampfire(p[0],p[1]));
    drawFishingSpots();
    drawTravelers();
    drawLandedBirds();
    drawV19MountOverlay();
    drawV19CapeOverlay();
    drawWeatherV19();
    drawImpactFlash();
  };
  window.drawWorld=drawWorld;

  // Update patches
  const oldUpdateV19 = update;
  update=function(dt){
    if(V19.hitStop>0){ V19.hitStop-=dt; dt*=.12; }
    V19.t+=dt;
    oldUpdateV19(dt);
    V19.flash=Math.max(0,V19.flash-dt*1.8);
    updateTravelers(dt);
    updateBirdLanding(dt);
  };
  window.update=update;

  // Combat feel patches
  const oldDamageEnemyV19 = damageEnemy;
  damageEnemy=function(e,dmg){
    const before=e.hp;
    const wasPhase=e.phase||1;
    oldDamageEnemyV19(e,dmg);
    if(before>e.hp){
      V19.hitStop=Math.max(V19.hitStop,.035);
      const recent=damageTexts[damageTexts.length-1];
      if(recent && String(recent.txt).includes('CRIT')) critBurst(e.x,e.y);
      const lost=before-e.hp;
      if(lost>e.max*.16) screenShake=Math.max(screenShake,.35);
      if(e.type==='boss' && (e.phase||1)!==wasPhase){
        startCinematic((e.name||'BOSS')+' PHASE '+(e.phase||2),'New attacks unlocked',2.3,1.13);
        V19.flash=Math.max(V19.flash,.45);
      }
    }
  };
  window.damageEnemy=damageEnemy;

  // Stronger unique boss attacks during later phases
  const oldUpdateBossPhasesV19 = (typeof updateBossPhases==='function') ? updateBossPhases : function(){};
  updateBossPhases=function(dt){
    oldUpdateBossPhasesV19(dt);
    enemies.filter(e=>e.type==='boss').forEach(e=>{
      e.v19Special=(e.v19Special||0)-dt;
      if((e.phase||1)>=2 && e.v19Special<=0){
        e.v19Special = e.name==='Skeleton King' ? 5.2 : e.name==='The Shadow King' ? 4.4 : 6.0;
        const label=e.name==='Skeleton King'?'BONE SPIKES':e.name==='The Shadow King'?'SHADOW PORTAL':'RUPTURE';
        banner(label,e.name+' uses a special attack');
        screenShake=Math.max(screenShake,.45);
        V19.flash=Math.max(V19.flash,.25);
        const col=e.name==='Skeleton King'?'#d7d0b9':e.name==='The Shadow King'?'#b06cff':'#ff4f86';
        for(let i=0;i<28;i++){
          const a=i/28*Math.PI*2, r=rnd(45,145);
          particles.push({x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,vx:Math.cos(a)*rnd(40,130),vy:Math.sin(a)*rnd(40,130),s:rnd(3,7),c:col,life:rnd(.45,1)});
        }
        if(dist(player,e)<160){
          player.hp=Math.max(1,player.hp-(e.dmg||20));
          player.hitT=.28;
        }
      }
    });
  };
  window.updateBossPhases=updateBossPhases;

  // Attack trail extra polish
  const oldAttackV19=attack;
  attack=function(x,y){
    oldAttackV19(x,y);
    const col=v19ColorForWeapon();
    for(let i=0;i<3;i++){
      slashes.push({x:player.x+14,y:player.y+18,a:(player.attackA||0)-.95+i*.22,t:.72-i*.13,combo:(player.combo||1)+i*.4});
    }
  };
  window.attack=attack;

  // Settings note
  if(typeof renderSettings==='function'){
    const oldRenderSettingsV19=renderSettings;
    renderSettings=function(){
      oldRenderSettingsV19();
      const note=document.createElement('div');
      note.className='slot';
      note.innerHTML='<b>v19 Polish</b><br><small>Water animation, travelers, campfires, fishing spots, crit bursts, impact freeze, enhanced mounts and boss specials are active.</small>';
      UI.win.appendChild(note);
    };
    window.renderSettings=renderSettings;
  }

  window.DARK_REALM_RPG_VERSION='v19 living world + water + mount + boss combat polish';
})();


/* ==========================================================
   Dark Realm RPG v20 Ultimate RPG Systems
   Added as a safe expansion layer over the existing v19 build.
   Systems: dodge/stamina, random loot affixes, achievements,
   endless dungeon, secret bosses, companion evolution, mythic
   set bonuses, surface footsteps, player house, caravans and
   wandering merchants.
   ========================================================== */
(function(){
  const V20={t:0,caravanTimer:85,secretBossTimer:160,merchantTimer:65,seasonIndex:0,seasonTimer:180,caravan:null,merchant:null,houseReady:false};
  const seasons=['Spring','Summer','Autumn','Winter'];
  const prefixes=[
    {n:'Sharp',dmg:5,value:45},{n:'Vampiric',dmg:3,lifesteal:3,value:80},{n:'Ancient',dmg:4,armor:3,value:70},
    {n:'Blessed',armor:5,value:65},{n:'Corrupted',dmg:8,corruption:4,value:110},{n:'Frostbitten',dmg:2,freeze:1,value:75},
    {n:'Burning',dmg:4,burn:1,value:75},{n:'Mythic',dmg:10,armor:8,mythic:true,value:220}
  ];
  const suffixes=[
    {n:'of Wolves',agi:3,value:50},{n:'of Kings',str:4,value:80},{n:'of Shadows',crit:7,value:100},
    {n:'of the Gate',gate:1,value:130},{n:'of Blood',lifesteal:5,value:100},{n:'of Storms',speed:5,value:90},
    {n:'of the Dragon',dmg:9,burn:1,value:180}
  ];
  const baseLoot=['sword','axe','bow','armor','plate','shadowblade','shadowmail','bonehelm','bonearmor','shadowhelm','shadowboots','royalshield','emberring','soulfang','eclipse','gatebreaker'];
  const achievements={
    firstBlood:{name:'First Blood',desc:'Defeat your first enemy',check:()=>totalKills()>=1},
    wolfSlayer:{name:'Wolf Slayer',desc:'Defeat 10 wolves',check:()=>player.kills.wolf>=10},
    boneBreaker:{name:'Bone Breaker',desc:'Defeat 15 skeletons',check:()=>player.kills.skel>=15},
    dragonHunter:{name:'Dragon Hunter',desc:'Defeat a dragon or world boss',check:()=>player.kills.dragon>=1||player.kills.boss>=3},
    treasureHunter:{name:'Treasure Hunter',desc:'Collect 5 rare+ items',check:()=>countRareItems()>=5},
    shadowWalker:{name:'Shadow Walker',desc:'Enter Shadow Realm',check:()=>!!player.shadowRealm},
    endlessOne:{name:'Endless One',desc:'Reach endless dungeon wave 5',check:()=>v20().endlessWave>=5},
    homeOwner:{name:'Home Owner',desc:'Visit your house',check:()=>!!v20().visitedHouse}
  };
  function v20(){
    if(!player.v20) player.v20={stamina:100,maxStamina:100,dodgeT:0,dodgeDx:0,dodgeDy:0,achievements:{},endlessWave:0,houseStorage:[],trophies:[],companionEvolution:'Wolf',companionSkill:{bite:1,guard:0,howl:0},weaponSkillCd:0,blockT:0,finisher:0,season:'Spring',unlockedHouse:true,caravanSaved:0,secretBosses:0};
    return player.v20;
  }
  function totalKills(){return Object.values(player.kills||{}).reduce((a,b)=>a+(+b||0),0)}
  function countRareItems(){return (player.inv||[]).filter(id=>['rare','epic','legendary','mythic'].includes(items[id]?.rarity)).length}
  function award(id){const s=v20(); if(s.achievements[id])return; let a=achievements[id]; if(!a)return; s.achievements[id]=true; banner('ACHIEVEMENT UNLOCKED',a.name); toast('Achievement: '+a.name); audio.play('quest');}
  function checkAchievements(){Object.keys(achievements).forEach(id=>{try{if(achievements[id].check())award(id)}catch(e){}})}
  function rollRarity(){let r=Math.random(); return r<.03?'mythic':r<.11?'legendary':r<.27?'epic':r<.52?'rare':'common'}
  function rarityMult(r){return {common:1,rare:1.35,epic:1.85,legendary:2.5,mythic:3.3}[r]||1}
  function makeAffixedItem(source){
    const base=items[source]||items[baseLoot[Math.floor(Math.random()*baseLoot.length)]]||items.sword;
    const pre=prefixes[Math.floor(Math.random()*prefixes.length)], suf=suffixes[Math.floor(Math.random()*suffixes.length)], rar=rollRarity(), mult=rarityMult(rar);
    const id='gen_'+Date.now().toString(36)+'_'+Math.floor(Math.random()*999999).toString(36);
    items[id]={...base,id,baseId:base.id,name:`${pre.n} ${base.name} ${suf.n}`,rarity:rar,type:base.type,value:Math.floor(((base.value||30)+pre.value+suf.value)*mult),dmg:base.dmg?Math.max(1,Math.floor(((base.dmg||0)+(pre.dmg||0)+(suf.dmg||0))*mult)):undefined,armor:base.armor?Math.max(1,Math.floor(((base.armor||0)+(pre.armor||0)+(suf.armor||0))*mult)):undefined,affix:{pre:pre.n,suf:suf.n,crit:suf.crit||0,lifesteal:(pre.lifesteal||0)+(suf.lifesteal||0),burn:pre.burn||suf.burn||0,freeze:pre.freeze||0,gate:suf.gate||0,speed:suf.speed||0,str:suf.str||0,agi:suf.agi||0,mythic:pre.mythic||rar==='mythic'},set:rar==='mythic'?'Mythic':base.set};
    return id;
  }
  function dropRandomLoot(x,y,power=1){
    const id=makeAffixedItem(baseLoot[Math.floor(Math.random()*baseLoot.length)]);
    drops.push({id,x,y,rarity:items[id].rarity});
    if(['epic','legendary','mythic'].includes(items[id].rarity)) banner(items[id].rarity.toUpperCase()+' LOOT',items[id].name);
    return id;
  }
  function surfaceForMap(){if(map==='marsh')return 'swamp'; if(map==='dungeon'||map==='fortress'||map==='ruins')return 'stone'; if(['marrisHouse','guildHall','tavern','playerHouse'].includes(map))return 'wood'; return 'grass'}
  function addHouse(){
    if(V20.houseReady)return; V20.houseReady=true;
    if(!maps.playerHouse){maps.playerHouse={name:'Player House',w:900,h:760,bg:'#1d120b',exits:[{x:390,y:705,w:140,h:50,to:'town',tx:720,ty:650}],walls:[{x:120,y:90,w:680,h:35},{x:120,y:665,w:680,h:35},{x:120,y:90,w:35,h:610},{x:765,y:90,w:35,h:610},{x:230,y:210,w:180,h:90,house:1},{x:500,y:210,w:190,h:90,house:1}],doors:[],npcs:[{id:'housekeeper',name:'Housekeeper Mira',x:455,y:390,role:'house',style:'banker'}],spawns:[],chests:[{id:'houseStorage',x:650,y:555,open:false,loot:'potion'}]};}
    const ex=(maps.town.exits||[]).some(e=>e.to==='playerHouse'); if(!ex)maps.town.exits.push({x:680,y:650,w:88,h:36,to:'playerHouse',tx:455,ty:650});
  }
  addHouse();
  function startDodge(){const s=v20(); if(s.dodgeT>0||s.stamina<25)return; let dx=0,dy=0;if(keys.z||keys.ArrowUp)dy--;if(keys.s||keys.ArrowDown)dy++;if(keys.q||keys.ArrowLeft)dx--;if(keys.d||keys.ArrowRight)dx++; if(!dx&&!dy){ if(player.dir==='left')dx=-1; else if(player.dir==='right')dx=1; else if(player.dir==='up')dy=-1; else dy=1;} let l=Math.hypot(dx,dy)||1; s.dodgeDx=dx/l; s.dodgeDy=dy/l; s.dodgeT=.23; s.stamina-=25; player.hitT=.12; audio.beep(180,.06,'triangle',.12);}
  function weaponSkill(){const s=v20(); if(s.weaponSkillCd>0||s.stamina<35)return; s.weaponSkillCd=3.2; s.stamina-=35; let w=items[player.gear.weapon]?.baseId||player.gear.weapon||'sword'; let skill=w==='axe'?'EXECUTE':w==='bow'?'MULTI SHOT':'CLEAVE'; banner(skill,'Weapon skill used'); screenShake=Math.max(screenShake,.25); const center={x:player.x+14,y:player.y+18}; enemies.slice().forEach(e=>{if(dist(e,player)<(w==='bow'?240:105)){damageEnemy(e,Math.floor((player.dmg+(items[player.gear.weapon]?.dmg||0))*1.6));}}); for(let i=0;i<18;i++)particles.push({x:center.x,y:center.y,vx:rnd(-190,190),vy:rnd(-190,190),s:rnd(3,7),c:w==='axe'?'#ddd':w==='bow'?'#9bd6ff':'#ffd36a',life:rnd(.25,.7)});}
  function block(){const s=v20(); if(s.stamina<10)return; s.blockT=.45; s.stamina-=10; toast('Block');}
  function updateCompanionEvolution(){const s=v20(); let lvl=player.petLevel||1; let ev=lvl>=20?'Shadow Wolf':lvl>=10?'Dire Wolf':'Wolf'; if(s.companionEvolution!==ev){s.companionEvolution=ev; banner('COMPANION EVOLVED',ev); audio.play('levelup');}}
  function spawnSecretBoss(){if(['marrisHouse','guildHall','tavern','playerHouse'].includes(map))return; if(enemies.some(e=>e.secretBoss))return; const names=['Ancient Blood Wraith','Mythic Bone Stalker','Forgotten Gate Reaper']; const name=names[Math.floor(Math.random()*names.length)]; enemies.push({type:'boss',secretBoss:true,elite:true,name,x:player.x+rnd(-420,420),y:player.y+rnd(-320,320),w:58,h:66,hp:520+player.level*60,max:520+player.level*60,dmg:26+player.level*3,speed:46,hitT:0,atk:0,phase:1}); banner('SECRET BOSS AWAKENED',name); audio.play('boss');}
  function updateCaravan(dt){
    const s=v20(); V20.caravanTimer-=dt;
    if(!V20.caravan && V20.caravanTimer<=0 && ['town','forest'].includes(map)){
      V20.caravanTimer=140+rnd(0,80); V20.caravan={x:map==='town'?220:120,y:map==='town'?850:730,vx:22,hp:120,max:120,t:35}; banner('CARAVAN EVENT','Protect the merchant caravan');
      for(let i=0;i<4;i++)enemies.push(makeEnemy(['wolf','skel','brute'][i%3],V20.caravan.x+rnd(260,520),V20.caravan.y+rnd(-80,80)));
    }
    if(V20.caravan){let c=V20.caravan; c.t-=dt; c.x+=c.vx*dt; enemies.forEach(e=>{if(dist(e,c)<70){c.hp-=dt*10;}}); if(c.t<=0||c.x>cur().w-180){V20.caravan=null; s.caravanSaved++; player.gold+=80; player.xp+=35; banner('CARAVAN SAVED','+80 gold · +35 XP'); audio.play('gold'); checkAchievements();} if(c.hp<=0){V20.caravan=null; banner('CARAVAN LOST','The shadows overwhelmed it');}}
  }
  function updateWanderingMerchant(dt){V20.merchantTimer-=dt; if(V20.merchantTimer<=0){V20.merchantTimer=110+rnd(0,100); V20.merchant={map,x:player.x+rnd(-250,250),y:player.y+rnd(-220,220),t:50}; toast('A wandering merchant is nearby.');} if(V20.merchant){V20.merchant.t-=dt; if(V20.merchant.t<=0)V20.merchant=null;}}
  function drawV20Hud(){
    const s=v20();
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(24,C.height-76,190,48);ctx.strokeStyle='#8a5a25';ctx.strokeRect(24,C.height-76,190,48);
    ctx.fillStyle='#2b1a0d';ctx.fillRect(38,C.height-58,160,10);ctx.fillStyle='#d7b15e';ctx.fillRect(38,C.height-58,160*(s.stamina/s.maxStamina),10);ctx.fillStyle='#ffe8a8';ctx.font='12px Georgia';ctx.fillText('Stamina',38,C.height-62);
    ctx.fillStyle=s.blockT>0?'#8ff0a4':'#c9ad72';ctx.fillText('Space Dodge · X Block · R Skill',38,C.height-36);
    if(s.finisher>=100){ctx.fillStyle='#ff4545';ctx.font='bold 18px Georgia';ctx.fillText('FINISHER READY',C.width/2-78,C.height-120);}
    if(map==='endless') {ctx.fillStyle='#ff4545';ctx.font='bold 17px Georgia';ctx.fillText('Endless Dungeon Wave '+s.endlessWave, C.width/2-90, 146);}
    ctx.restore();
  }
  function renderAchievements(){const s=v20(); UI.win.classList.remove('hidden'); UI.win.innerHTML='<h2>Achievements</h2>'+Object.entries(achievements).map(([id,a])=>`<div class="slot"><b>${s.achievements[id]?'✓ ':'○ '}${a.name}</b><br><small>${a.desc}</small></div>`).join('')+'<button onclick="closeWin()">Close</button>';}
  function renderV20Loot(){UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Loot & Affixes</h2><div class="slot"><b>Random loot enabled</b><br>Enemies can drop generated weapons and armor with prefixes, suffixes and mythic set bonuses.</div><button onclick="player.inv.push(makeV20LootForTest());renderInventory()">Generate test loot</button> <button onclick="closeWin()">Close</button>';}
  window.makeV20LootForTest=function(){let id=makeAffixedItem(baseLoot[Math.floor(Math.random()*baseLoot.length)]);toast('Generated '+items[id].name);return id;};
  function renderEndlessDungeon(){const s=v20(); UI.win.classList.remove('hidden'); UI.win.innerHTML=`<h2>Endless Dungeon</h2><div class="slot"><b>Current best wave</b><br>${s.endlessWave}</div><p>Enter a scaling dungeon with random enemies and better loot every wave.</p><button onclick="enterEndlessDungeon()">Enter Endless Dungeon</button> <button onclick="closeWin()">Close</button>`;}
  window.enterEndlessDungeon=function(){ if(!maps.endless){maps.endless={name:'Endless Dungeon',w:1600,h:1000,bg:'#08080d',exits:[{x:720,y:0,w:160,h:70,to:'town',tx:880,ty:1000}],walls:[{x:100,y:90,w:1400,h:45},{x:100,y:860,w:1400,h:45},{x:100,y:90,w:45,h:815},{x:1455,y:90,w:45,h:815},{x:460,y:230,w:45,h:430},{x:990,y:360,w:45,h:430}],doors:[],npcs:[],spawns:[],chests:[]}; } v20().endlessWave=0; changeMap('endless',760,130); nextEndlessWave(); closeWin();};
  function nextEndlessWave(){const s=v20();s.endlessWave++; const pool=['skel','wolf','brute','knight','void']; for(let i=0;i<Math.min(5+s.endlessWave,18);i++){let e=makeEnemy(pool[Math.floor(Math.random()*pool.length)],rnd(220,1370),rnd(220,760)); e.hp+=s.endlessWave*20; e.max=e.hp; e.dmg+=Math.floor(s.endlessWave*1.6); if(Math.random()<.15+s.endlessWave*.01){e.elite=true;e.name='Elite '+e.name;e.hp*=1.8;e.max=e.hp;e.dmg*=1.3;} enemies.push(e);} if(s.endlessWave%5===0){enemies.push({type:'boss',name:'Endless Horror',x:780,y:540,w:62,h:70,hp:700+s.endlessWave*80,max:700+s.endlessWave*80,dmg:30+s.endlessWave*3,speed:48,hitT:0,atk:0,phase:1});} banner('ENDLESS WAVE '+s.endlessWave,'Survive and claim better loot');}
  function renderHouse(){const s=v20(); UI.win.classList.remove('hidden'); UI.win.innerHTML='<h2>Player House</h2><div class="slot"><b>Storage</b><br>'+s.houseStorage.length+' stored items</div><div class="slot"><b>Trophy Room</b><br>'+((s.trophies||[]).join(', ')||'No trophies yet')+'</div><button onclick="changeMap(\'playerHouse\',455,650);closeWin()">Go Home</button> <button onclick="depositHouseItems()">Store Materials</button> <button onclick="withdrawHouseItems()">Withdraw All</button> <button onclick="closeWin()">Close</button>';}
  window.depositHouseItems=function(){const s=v20(); let keep=[]; (player.inv||[]).forEach(id=>{if(items[id]?.type==='material')s.houseStorage.push(id); else keep.push(id)}); player.inv=keep; renderHouse();};
  window.withdrawHouseItems=function(){const s=v20(); player.inv.push(...s.houseStorage); s.houseStorage=[]; renderHouse();};
  function renderCompanionV20(){const s=v20(); UI.win.classList.remove('hidden'); UI.win.innerHTML=`<h2>Companion Evolution</h2><div class="slot"><b>${s.companionEvolution}</b><br>Level ${player.petLevel||1} · XP ${player.petXp||0}/${player.petNext||60}</div><div class="slot">Bite ${s.companionSkill.bite} · Guard ${s.companionSkill.guard} · Howl ${s.companionSkill.howl}</div><button onclick="trainCompanionV20('bite')">Train Bite</button> <button onclick="trainCompanionV20('guard')">Train Guard</button> <button onclick="trainCompanionV20('howl')">Train Howl</button> <button onclick="closeWin()">Close</button>`;}
  window.trainCompanionV20=function(k){const s=v20(); const cost=75+(s.companionSkill[k]||0)*55; if(player.gold<cost)return toast('Need '+cost+' gold'); player.gold-=cost; s.companionSkill[k]=(s.companionSkill[k]||0)+1; toast('Companion trained'); renderCompanionV20();};
  function renderCaravan(){UI.win.classList.remove('hidden'); UI.win.innerHTML='<h2>Caravan Board</h2><p>Random caravan events appear in Rivertown and the Forest. Protect them for gold, XP and reputation.</p><div class="slot"><b>Saved caravans:</b> '+(v20().caravanSaved||0)+'</div><button onclick="V20_FORCE_CARAVAN()">Force Caravan Event</button> <button onclick="closeWin()">Close</button>';}
  window.V20_FORCE_CARAVAN=function(){V20.caravanTimer=0; closeWin(); toast('Caravan event incoming');};
  function renderWanderingShop(){UI.win.classList.remove('hidden'); let ids=[makeAffixedItem('sword'),makeAffixedItem('armor'),makeAffixedItem('bow')]; UI.win.innerHTML='<h2>Wandering Merchant</h2>'+ids.map(id=>`<div class="item"><span class="${items[id].rarity}">${items[id].name}<br><small>${statLine(items[id])}</small></span><button onclick="buyGeneratedItem('${id}')">Buy ${items[id].value}g</button></div>`).join('')+'<button onclick="closeWin()">Close</button>';}
  window.buyGeneratedItem=function(id){let it=items[id]; if(player.gold<(it.value||50))return toast('Not enough gold'); player.gold-=it.value||50; player.inv.push(id); toast('Bought '+it.name); renderInventory();};
  function renderWeaponSkills(){const s=v20(); UI.win.classList.remove('hidden'); UI.win.innerHTML='<h2>Weapon Skills</h2><div class="slot"><b>Sword</b>: Cleave area slash<br><b>Axe</b>: Execute heavy burst<br><b>Bow</b>: Multi Shot ranged burst</div><div class="slot">Press <b>R</b> to use your equipped weapon skill.<br>Press <b>Space</b> to dodge. Press <b>X</b> to block.</div><button onclick="closeWin()">Close</button>';}
  function renderV20Hub(){UI.win.classList.remove('hidden'); UI.win.innerHTML='<h2>v20 Ultimate Systems</h2><div class="menuGrid">'+[
    ['ach','Achievements'],['loot','Loot Generator'],['endless','Endless Dungeon'],['house','Player House'],['companion2','Companion Evolution'],['caravan','Caravan Events'],['merchant','Wandering Merchant'],['weapons2','Weapon Skills']
  ].map(([a,l])=>`<button onclick="v20Menu('${a}')">${l}</button>`).join('')+'</div><button onclick="closeWin()">Close</button>';}
  window.v20Menu=function(a){({ach:renderAchievements,loot:renderV20Loot,endless:renderEndlessDungeon,house:renderHouse,companion2:renderCompanionV20,caravan:renderCaravan,merchant:renderWanderingShop,weapons2:renderWeaponSkills})[a]?.();};
  const oldStatLine=statLine; statLine=function(it){let base=oldStatLine(it); if(it.affix){let extra=[]; if(it.affix.crit)extra.push('crit +'+it.affix.crit+'%'); if(it.affix.lifesteal)extra.push('lifesteal '+it.affix.lifesteal); if(it.affix.burn)extra.push('burn'); if(it.affix.freeze)extra.push('freeze'); if(it.affix.gate)extra.push('gate damage'); if(it.affix.speed)extra.push('speed +'+it.affix.speed); if(it.affix.str)extra.push('str +'+it.affix.str); if(it.affix.agi)extra.push('agi +'+it.affix.agi); if(extra.length)base+=' · '+extra.join(' · ');} return base;}; window.statLine=statLine;
  const oldSetBonus=setBonus; setBonus=function(){let txt=oldSetBonus(); let myth=Object.values(player.gear).filter(id=>items[id]?.set==='Mythic').length; if(myth>=2)txt+=(txt==='No set bonus active'?'':'<br>')+'Mythic Set 2+: +10 stamina regen and crit burst'; if(myth>=4)txt+='<br>Mythic Set 4+: finisher charges twice as fast'; return txt;}; window.setBonus=setBonus;
  const oldTotalArmor=totalArmor; totalArmor=function(){let a=oldTotalArmor(); Object.values(player.gear).forEach(id=>{let it=items[id]; if(it?.affix?.armor)a+=it.affix.armor;}); return a;}; window.totalArmor=totalArmor;
  const oldPlayerMoveSpeed=playerMoveSpeed; playerMoveSpeed=function(){let sp=oldPlayerMoveSpeed(); let w=items[player.gear.weapon]; if(w?.affix?.speed)sp+=w.affix.speed; if(v20().dodgeT>0)sp*=1.15; return sp;}; window.playerMoveSpeed=playerMoveSpeed;
  const oldPlayFootstep=audio.playFootstep.bind(audio); audio.playFootstep=function(n='footstep'){ if(n==='footstep'){let f={grass:95,stone:125,wood:165,swamp:70}[surfaceForMap()]||95; this.beep(f,.035,'triangle',.045);} oldPlayFootstep(n); };
  const oldGain=gain; gain=function(xp,gold){oldGain(xp,gold); checkAchievements();}; window.gain=gain;
  const oldKillEnemy=killEnemy; killEnemy=function(e){const before=totalKills(); oldKillEnemy(e); const s=v20(); if(e.type==='boss'||e.secretBoss){s.trophies=s.trophies||[]; if(!s.trophies.includes(e.name))s.trophies.push(e.name); if(e.secretBoss){s.secretBosses++; player.kills.boss=(player.kills.boss||0)+1;}}
    if(Math.random()<(.38+(e.elite?.18:0)+(e.type==='boss'?.45:0))) dropRandomLoot(e.x,e.y,e.type==='boss'?3:1);
    s.finisher=clamp((s.finisher||0)+(items[player.gear.weapon]?.set==='Mythic'?34:18),0,100);
    checkAchievements(); if(map==='endless'&&enemies.length===0){player.gold+=25+s.endlessWave*8; for(let i=0;i<Math.min(1+Math.floor(s.endlessWave/3),5);i++)dropRandomLoot(player.x+rnd(-40,40),player.y+rnd(-30,30),s.endlessWave); setTimeout(nextEndlessWave,500);} };
  window.killEnemy=killEnemy;
  const oldDamageEnemy=damageEnemy; damageEnemy=function(e,dmg){let w=items[player.gear.weapon]; if(w?.affix?.gate && cur().gate?.alive)dmg+=10; if(w?.affix?.crit && Math.random()<w.affix.crit/100)dmg=Math.floor(dmg*1.75); oldDamageEnemy(e,dmg); if(w?.affix?.lifesteal&&e.hp>0){player.hp=clamp(player.hp+w.affix.lifesteal,0,player.maxHp);} if(w?.affix?.burn&&Math.random()<.18){e.burnT=2; e.burnD=3+w.affix.burn*2;} if(w?.affix?.freeze&&Math.random()<.15){e.freezeT=1.4;} };
  window.damageEnemy=damageEnemy;
  const oldUpdate=update; update=function(dt){const s=v20(); V20.t+=dt; s.weaponSkillCd=Math.max(0,(s.weaponSkillCd||0)-dt); s.blockT=Math.max(0,(s.blockT||0)-dt); if(s.dodgeT>0){s.dodgeT-=dt; moveEntity(player,s.dodgeDx*520,s.dodgeDy*520,dt); for(let i=0;i<2;i++)particles.push({x:player.x+14,y:player.y+26,vx:rnd(-25,25),vy:rnd(-25,25),s:3,c:'#d7b15e',life:.18});}
    if(s.dodgeT<=0)s.stamina=clamp(s.stamina+(22+(Object.values(player.gear).some(id=>items[id]?.set==='Mythic')?10:0))*dt,0,s.maxStamina);
    enemies.forEach(e=>{ if(e.burnT>0){e.burnT-=dt; e.hp-=e.burnD*dt; if(Math.random()<.12)particles.push({x:e.x+rnd(0,30),y:e.y+rnd(0,36),vx:0,vy:-20,s:4,c:'#ff7a28',life:.35}); if(e.hp<=0)killEnemy(e);} if(e.freezeT>0){e.freezeT-=dt; e.speed*=.995;} });
    updateCaravan(dt); updateWanderingMerchant(dt); updateCompanionEvolution(); V20.secretBossTimer-=dt; if(V20.secretBossTimer<=0){V20.secretBossTimer=190+rnd(0,160); if(Math.random()<.55)spawnSecretBoss();}
    V20.seasonTimer-=dt; if(V20.seasonTimer<=0){V20.seasonTimer=180; V20.seasonIndex=(V20.seasonIndex+1)%seasons.length; s.season=seasons[V20.seasonIndex]; banner('SEASON CHANGED',s.season);} oldUpdate(dt); checkAchievements();};
  window.update=update;
  const oldDrawWorld=drawWorld; drawWorld=function(){oldDrawWorld(); const s=v20();
    // season overlays
    if(s.season==='Autumn'){ctx.fillStyle='rgba(160,80,20,.08)';ctx.fillRect(0,0,C.width,C.height);} if(s.season==='Winter'){ctx.fillStyle='rgba(200,220,255,.09)';ctx.fillRect(0,0,C.width,C.height); for(let i=0;i<45;i++){ctx.fillStyle='rgba(240,245,255,.55)';ctx.fillRect((i*73+V20.t*22)%C.width,(i*41+V20.t*35)%C.height,2,2);}}
    if(V20.caravan&&V20.caravan.t>0&&V20.caravan){let c=V20.caravan;ctx.fillStyle='#7b4a20';ctx.fillRect(c.x-cam.x,c.y-cam.y,48,28);ctx.fillStyle='#d9b04e';ctx.fillRect(c.x-cam.x+8,c.y-cam.y-10,32,14);ctx.fillStyle='#3a2413';ctx.fillRect(c.x-cam.x+4,c.y-cam.y+22,10,10);ctx.fillRect(c.x-cam.x+34,c.y-cam.y+22,10,10);ctx.fillStyle='#4b1111';ctx.fillRect(c.x-cam.x,c.y-cam.y-18,50,5);ctx.fillStyle='#62ff7d';ctx.fillRect(c.x-cam.x,c.y-cam.y-18,50*(c.hp/c.max),5);}
    if(V20.merchant&&V20.merchant.map===map){drawSprite(V20.merchant.x,V20.merchant.y,'npc','down',worldTime,0,false,{style:'banker'});ctx.fillStyle='#ffe36a';ctx.textAlign='center';ctx.fillText('Wandering Merchant',V20.merchant.x-cam.x+14,V20.merchant.y-cam.y-10);}
    drawV20Hud(); };
  window.drawWorld=drawWorld;
  const oldClick=clickDoorOrNpc; clickDoorOrNpc=function(x,y){let world={x:x+cam.x,y:y+cam.y}; if(V20.merchant&&V20.merchant.map===map&&dist(world,V20.merchant)<48&&dist(player,V20.merchant)<100){renderWanderingShop();return true;} if(map==='playerHouse'){v20().visitedHouse=true; if(world.x>630&&world.x<700&&world.y>535&&world.y<610&&dist(player,{x:650,y:555})<100){renderHouse();return true;}} return oldClick(x,y);}; window.clickDoorOrNpc=clickDoorOrNpc;
  const oldRenderMap=renderMap; renderMap=function(){oldRenderMap(); const extra=document.createElement('div'); extra.className='slot'; extra.innerHTML='<b>v20 Travel</b><br><button onclick="renderEndlessDungeon()">Endless Dungeon</button> <button onclick="renderHouse()">Player House</button>'; UI.win.appendChild(extra);}; window.renderMap=renderMap;
  const oldRenderMore=renderMore; renderMore=function(){oldRenderMore(); const d=document.createElement('div'); d.className='slot'; d.innerHTML='<b>v20 Ultimate Expansion</b><br><button onclick="renderV20Hub()">Open v20 Systems</button>'; UI.win.appendChild(d);}; window.renderMore=renderMore;
  window.renderV20Hub=renderV20Hub; window.renderAchievements=renderAchievements; window.renderEndlessDungeon=renderEndlessDungeon; window.renderHouse=renderHouse; window.renderCompanionV20=renderCompanionV20; window.renderWanderingShop=renderWanderingShop; window.renderWeaponSkills=renderWeaponSkills;
  const oldSettings=renderSettings; renderSettings=function(){oldSettings(); const d=document.createElement('div'); d.className='slot'; d.innerHTML='<b>v20 enabled</b><br><small>Dodge/stamina, block, weapon skills, random affix loot, achievements, endless dungeon, player house, caravan events, secret bosses, companion evolution, mythic set bonuses, seasonal effects and surface footsteps.</small>'; UI.win.appendChild(d);}; window.renderSettings=renderSettings;
  document.addEventListener('keydown',e=>{if(!started)return; if(e.code==='Space'){e.preventDefault();startDodge();} if(e.key==='x'||e.key==='X')block(); if(e.key==='r'||e.key==='R')weaponSkill(); if(e.key==='u'||e.key==='U')renderV20Hub();});
  window.DARK_REALM_RPG_VERSION='v20 ultimate systems expansion';
})();


/* ============================================================
   v20.1 Navigation / Collision Hotfix
   Fixes:
   - house/home spawn positions inside walls
   - open doors still blocked by house/wall rectangles
   - Ancient Ruins door + dungeon/fortress passages
   - missing visible doors in Moonhaven and Bone Dungeon
   ============================================================ */
(function(){
  function srExpand(r,p){return {x:r.x-p,y:r.y-p,w:r.w+p*2,h:r.h+p*2};}
  function srIntersectsAnyOpenPath(r){
    const m = maps[map];
    if(!m) return false;

    // exits are always walkable portals, even if they sit inside a wall strip
    if((m.exits||[]).some(e => rects(r, srExpand(e, 12)))) return true;

    // open doors create a walkable hole through normal wall rectangles
    if((m.doors||[]).some(d => d.open && rects(r, srExpand(d, 16)))) return true;

    return false;
  }

  function srFindSafeSpot(x,y,w,h){
    w = w || player.w || 28;
    h = h || player.h || 34;

    // Try requested position first
    if(pass(x,y,w,h)) return {x:x,y:y};

    // Search outward in rings until a collision-free spot is found
    const steps = [16,24,32,48,64,80,96,128,160,200,240,300];
    for(const r of steps){
      const candidates = [
        [x+r,y],[x-r,y],[x,y+r],[x,y-r],
        [x+r,y+r],[x-r,y-r],[x+r,y-r],[x-r,y+r],
        [x+r*1.5,y],[x-r*1.5,y],[x,y+r*1.5],[x,y-r*1.5]
      ];
      for(const c of candidates){
        const nx = clamp(c[0], 8, Math.max(8, cur().w-w-8));
        const ny = clamp(c[1], 8, Math.max(8, cur().h-h-8));
        if(pass(nx,ny,w,h)) return {x:nx,y:ny};
      }
    }
    // Last-resort safe center. This prevents hard-locking even if a map is badly blocked.
    return {x:clamp(x,40,cur().w-w-40), y:clamp(y,40,cur().h-h-40)};
  }

  function srEnsureDoor(list, door){
    if(!list.some(d => d.id === door.id)) list.push(door);
  }

  function srEnsureExit(list, to, exit){
    if(!list.some(e => e.to === to && Math.abs(e.x-exit.x)<12 && Math.abs(e.y-exit.y)<12)) list.push(exit);
  }

  function srApplyNavigationFixes(){
    // Rivertown building entrances need real walkable openings in the house-wall rectangles.
    if(maps.town){
      maps.town.doors = maps.town.doors || [];
      srEnsureDoor(maps.town.doors,{id:'marrisHouseFrontDoor',x:535,y:445,w:88,h:42,open:true,locked:false});
      srEnsureDoor(maps.town.doors,{id:'guildHallFrontDoor',x:1025,y:435,w:88,h:42,open:true,locked:false});
      srEnsureDoor(maps.town.doors,{id:'tavernFrontDoor',x:1280,y:810,w:95,h:50,open:true,locked:false});
      srEnsureDoor(maps.town.doors,{id:'playerHouseFrontDoor',x:680,y:645,w:88,h:48,open:true,locked:false});

      // Nudge exact portal zones slightly outside solid house blocks to avoid rapid re-trigger loops.
      (maps.town.exits||[]).forEach(e=>{
        if(e.to==='marrisHouse'){ e.x=535; e.y=446; e.w=88; e.h=44; e.tx=450; e.ty=640; }
        if(e.to==='guildHall'){ e.x=1025; e.y=436; e.w=88; e.h=44; e.tx=450; e.ty=675; }
        if(e.to==='tavern'){ e.x=1280; e.y=810; e.w=95; e.h=50; e.tx=470; e.ty=650; }
        if(e.to==='playerHouse'){ e.x=680; e.y=645; e.w=88; e.h=48; e.tx=455; e.ty=615; }
      });
    }

    // Interior exits: spawn away from bottom wall so the player is not placed into collision.
    if(maps.marrisHouse){
      (maps.marrisHouse.exits||[]).forEach(e=>{ if(e.to==='town'){ e.x=400; e.y=700; e.w=120; e.h=60; e.tx=575; e.ty=515; }});
      maps.marrisHouse.doors = maps.marrisHouse.doors || [];
      srEnsureDoor(maps.marrisHouse.doors,{id:'marrisHouseExitDoor',x:400,y:675,w:120,h:45,open:true,locked:false});
    }
    if(maps.guildHall){
      (maps.guildHall.exits||[]).forEach(e=>{ if(e.to==='town'){ e.x=410; e.y=720; e.w=130; e.h=70; e.tx=1060; e.ty=505; }});
      maps.guildHall.doors = maps.guildHall.doors || [];
      srEnsureDoor(maps.guildHall.doors,{id:'guildHallExitDoor',x:410,y:720,w:130,h:45,open:true,locked:false});
    }
    if(maps.tavern){
      (maps.tavern.exits||[]).forEach(e=>{ if(e.to==='town'){ e.x=420; e.y=665; e.w=120; e.h=80; e.tx=1325; e.ty=855; }});
      maps.tavern.doors = maps.tavern.doors || [];
      srEnsureDoor(maps.tavern.doors,{id:'tavernExitDoor',x:420,y:660,w:120,h:50,open:true,locked:false});
    }
    if(maps.playerHouse){
      (maps.playerHouse.exits||[]).forEach(e=>{ if(e.to==='town'){ e.x=390; e.y=665; e.w=140; e.h=85; e.tx=720; e.ty=640; }});
      maps.playerHouse.doors = maps.playerHouse.doors || [];
      srEnsureDoor(maps.playerHouse.doors,{id:'playerHouseExitDoor',x:390,y:660,w:140,h:55,open:true,locked:false});
    }

    // Ancient Ruins: Old Gate Key door and dungeon stairs must actually cut through the wall strips.
    if(maps.ruins){
      maps.ruins.doors = maps.ruins.doors || [];
      const rd = maps.ruins.doors.find(d=>d.id==='ruinsDoor');
      if(rd){ rd.x=780; rd.y=250; rd.w=150; rd.h=75; }
      srEnsureDoor(maps.ruins.doors,{id:'ruinsDungeonArch',x:800,y:740,w:160,h:85,open:true,locked:false});
      (maps.ruins.exits||[]).forEach(e=>{
        if(e.to==='dungeon'){ e.x=800; e.y=735; e.w=160; e.h=95; e.tx=760; e.ty=150; }
        if(e.to==='forest'){ e.x=0; e.y=450; e.w=82; e.h=170; e.tx=1560; e.ty=990; }
        if(e.to==='moonhaven'){ e.x=1540; e.y=430; e.w=100; e.h=185; e.tx=150; e.ty=610; }
      });
    }

    // Bone Dungeon: make the entrance and exit visible/walkable.
    if(maps.dungeon){
      maps.dungeon.doors = maps.dungeon.doors || [];
      srEnsureDoor(maps.dungeon.doors,{id:'boneDungeonEntranceArch',x:720,y:0,w:180,h:90,open:true,locked:false});
      srEnsureDoor(maps.dungeon.doors,{id:'boneDungeonFortressArch',x:650,y:710,w:180,h:95,open:true,locked:false});
      (maps.dungeon.exits||[]).forEach(e=>{
        if(e.to==='ruins'){ e.x=720; e.y=0; e.w=180; e.h=95; e.tx=850; e.ty=695; }
        if(e.to==='fortress'){ e.x=650; e.y=705; e.w=180; e.h=115; e.tx=850; e.ty=235; }
      });
    }

    // Shadow Fortress: visible/walkable entrance gate and return.
    if(maps.fortress){
      maps.fortress.doors = maps.fortress.doors || [];
      const fg = maps.fortress.doors.find(d=>d.id==='fortressGate');
      if(fg){ fg.x=850; fg.y=140; fg.w=180; fg.h=75; }
      (maps.fortress.exits||[]).forEach(e=>{
        if(e.to==='dungeon'){ e.x=760; e.y=0; e.w=180; e.h=100; e.tx=740; e.ty=820; }
        if(e.to==='dragonPeak'){ e.x=1640; e.y=540; e.w=90; e.h=190; e.tx=120; e.ty=650; }
      });
    }

    // Moonhaven: add the missing building/city door and make the ruins portal safe.
    if(maps.moonhaven){
      maps.moonhaven.doors = maps.moonhaven.doors || [];
      srEnsureDoor(maps.moonhaven.doors,{id:'moonhavenSanctumDoor',x:615,y:270,w:120,h:55,open:true,locked:false});
      srEnsureDoor(maps.moonhaven.doors,{id:'moonhavenWestGate',x:0,y:520,w:95,h:180,open:true,locked:false});
      (maps.moonhaven.exits||[]).forEach(e=>{
        if(e.to==='ruins'){ e.x=0; e.y=520; e.w=95; e.h=180; e.tx=1500; e.ty=520; }
      });
    }

    // Ironhold / Arena / Dragon Peak receive the same portal safety so future stuck bugs are avoided.
    if(maps.ironhold){
      maps.ironhold.doors = maps.ironhold.doors || [];
      srEnsureDoor(maps.ironhold.doors,{id:'ironholdTownGate',x:1040,y:780,w:160,h:80,open:true,locked:false});
      srEnsureDoor(maps.ironhold.doors,{id:'ironholdArenaGate',x:1260,y:360,w:95,h:160,open:true,locked:false});
    }
    if(maps.arena){
      maps.arena.doors = maps.arena.doors || [];
      srEnsureDoor(maps.arena.doors,{id:'arenaExitGate',x:0,y:450,w:90,h:160,open:true,locked:false});
    }
    if(maps.dragonPeak){
      maps.dragonPeak.doors = maps.dragonPeak.doors || [];
      srEnsureDoor(maps.dragonPeak.doors,{id:'dragonPeakReturnGate',x:0,y:570,w:95,h:180,open:true,locked:false});
    }
  }

  // Apply now and whenever late-expansion code creates maps dynamically.
  srApplyNavigationFixes();

  const srOldPass = pass;
  pass = function(nx,ny,w=player.w,h=player.h){
    const m = cur();
    const r = {x:nx,y:ny,w,h};
    if(nx<0||ny<0||nx+w>m.w||ny+h>m.h) return false;

    const usingOpenPath = srIntersectsAnyOpenPath(r);
    for(const s of (m.walls||[])){
      if(rects(r,s)){
        if(usingOpenPath) continue;
        return false;
      }
    }
    for(const d of (m.doors||[])){
      if(!d.open && rects(r,d)) return false;
    }
    return true;
  };

  const srOldChangeMap = changeMap;
  changeMap = function(to,x,y){
    srApplyNavigationFixes();
    srOldChangeMap(to,x,y);
    srApplyNavigationFixes();
    const fixed = srFindSafeSpot(x,y,player.w,player.h);
    player.x = fixed.x;
    player.y = fixed.y;
    if(player.pet && player.pet.active){
      player.pet.x = fixed.x - 38;
      player.pet.y = fixed.y + 28;
    }
  };

  // Also make Save/Continue from older stuck saves safe on load/start.
  const srOldSpawnEnemies = spawnEnemies;
  spawnEnemies = function(){
    srApplyNavigationFixes();
    srOldSpawnEnemies();
    const fixed = srFindSafeSpot(player.x,player.y,player.w,player.h);
    player.x = fixed.x;
    player.y = fixed.y;
  };

  console.log('Dark Realm RPG v20.1 navigation hotfix loaded');
})();


/* v21.2 visual polish: removed bottom-right unused house, improved Obsidian Blade/Mail visuals, added inventory item previews and gear character model preview. */

/* v21.4 inventory preview, portal animation restore, monster names and easier quest guidance */
(function(){
  function htmlSafe(v){return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
  function itemId(raw){ return (raw && typeof raw==='object') ? (raw.id || raw.baseId || raw.name || 'unknown_item') : String(raw); }
  function getItem(raw){ const id=itemId(raw); return items[id] || (raw && typeof raw==='object' ? raw : null) || {id,name:id,type:'misc',rarity:'common',value:0}; }
  function safeStat(it){ try{return statLine(it)}catch(e){return (it.type||'item')+(it.dmg?' · dmg '+it.dmg:'')+(it.armor?' · armor '+it.armor:'')} }

  // Inventory: compact left-side preview panel like Gear, but slightly bigger than the gear model.
  renderInventory = function(){
    UI.win.classList.remove('hidden');
    const counts={};
    (player.inv||[]).forEach(raw=>{const id=itemId(raw); counts[id]=(counts[id]||0)+1;});
    const ids=Object.keys(counts);
    const first=ids[0]||null;
    const rows=ids.map(id=>{
      const it=getItem(id), rarity=it.rarity||'common';
      const keep=it.type==='key'||it.type==='material'||it.type==='misc';
      const action=id==='horsetoken'?'Use':it.type==='potion'?'Use':keep?'Keep':'Equip';
      return `<div class="item previewItem" onclick="previewItem('${htmlSafe(id)}')"><span class="${htmlSafe(rarity)}">${htmlSafe(it.name||id)} x${counts[id]}<br><small>${htmlSafe(safeStat(it))}</small></span><button onclick="event.stopPropagation();useItem('${htmlSafe(id)}')" ${keep?'disabled':''}>${action}</button></div>`;
    }).join('');
    UI.win.innerHTML=`<h2>Inventory</h2><div class="inventoryWindowLayout"><div id="itemPreview" class="inventoryPreviewSide"></div><div class="inventoryListSide"><p class="hintLine">Click an item to preview it. Use potions or equip weapons and armor here.</p>${rows||'<div class="slot">Your inventory is empty.</div>'}<button onclick="closeWin()">Close</button></div></div>`;
    if(first) setTimeout(()=>previewItem(first),0); else document.getElementById('itemPreview').innerHTML='<small>No item selected</small>';
  };
  window.renderInventory=renderInventory;

  // Resize/reposition item preview content for the new left panel.
  const oldPreviewItem = window.previewItem || previewItem;
  previewItem = function(id){
    const box=document.getElementById('itemPreview');
    if(!box) return;
    const it=getItem(id); if(!it) return;
    const rarity=it.rarity||'common';
    box.innerHTML=`<div class="previewTitle"><b class="${htmlSafe(rarity)}">${htmlSafe(it.name||id)}</b><small>${htmlSafe(safeStat(it))}</small></div><canvas id="itemPreviewCanvas" width="132" height="112"></canvas><div class="hintLine">${it.type==='weapon'?'Weapon preview':it.type==='armor'?'Armor preview':'Item preview'}</div>`;
    // Reuse the original drawing style when possible, scaled into the new canvas.
    const cv=document.getElementById('itemPreviewCanvas'), g=cv.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,cv.width,cv.height);
    const c=(typeof itemPreviewColors==='function')?itemPreviewColors(id):['#b9b4a1','#6b3e22','#fff0b4'];
    g.fillStyle='rgba(0,0,0,.28)';g.fillRect(20,88,92,9);
    if(it.type==='weapon'){
      g.save();g.translate(66,58);g.rotate(-0.75);g.fillStyle=c[1];g.fillRect(-9,25,18,9);g.fillStyle=c[0];g.fillRect(-4,-43,9,68);g.fillStyle=c[2];g.fillRect(-8,-48,16,9); if(id==='axe'||String(id).includes('axe')){g.fillStyle=c[2];g.fillRect(5,-36,25,27);g.fillRect(-30,-36,25,27);} g.restore();
      g.strokeStyle=id==='shadowblade'||id==='obsidianblade'?'rgba(190,210,230,.55)':(['eclipse','soulfang','voidreaver'].includes(id)?'rgba(176,108,255,.65)':'rgba(255,230,150,.4)');g.lineWidth=3;g.beginPath();g.arc(66,57,39,0,Math.PI*2);g.stroke();
    } else if(it.type==='armor'){
      g.fillStyle=c[1];g.fillRect(48,28,37,50);g.fillStyle=c[0];g.fillRect(42,35,11,35);g.fillRect(79,35,11,35);g.fillStyle=c[2];g.fillRect(52,33,29,4);g.fillRect(54,49,24,4); if(String(id).includes('helm')||id==='crown'){g.fillStyle=c[0];g.fillRect(49,13,34,13);} if(String(id).includes('shield')||id==='royalshield'){g.fillStyle='#7a552b';g.fillRect(28,39,18,35);g.strokeStyle='#d6a85a';g.strokeRect(28,39,18,35);} if(String(id).includes('ring')||id==='emberring'){g.strokeStyle='#ff9b35';g.lineWidth=3;g.beginPath();g.arc(101,56,12,0,Math.PI*2);g.stroke();}
    } else {
      const isMat=it.type==='material'; g.fillStyle=isMat?'#70d0ff':c[0];g.fillRect(54,34,27,41);g.fillStyle=c[2];g.fillRect(58,27,18,9);g.strokeStyle=c[1];g.lineWidth=3;g.strokeRect(54,34,27,41);
    }
  };
  window.previewItem=previewItem;

  function questInfo(){
    const q=quests[player.quest]||quests[quests.length-1];
    let where='Explore the world', tip='Follow the highlighted portals and named enemies.', progress='';
    if(player.quest===0){where='Rivertown · Elder Marris'; tip='Talk to Elder Marris. He has a golden quest marker above him.';}
    else if(player.quest===1){where='Old Graveyard · Death Gate'; tip='Go south from Rivertown to the Old Graveyard and attack the purple Death Gate.'; progress='Gate HP appears above the gate.';}
    else if(player.quest===2){where='Dark Forest · Shadow Wolves'; tip='Defeat Shadow Wolves. Monster names are now shown above enemies.'; progress=`Wolves defeated: ${player.kills.wolf||0}/3`;}
    else if(player.quest===3){where='Ancient Ruins · Old Gate Door'; tip='Use the Old Gate Key and walk through the opened ruins door.'; progress=player.opened.ruinsDoor?'Door opened':'Find or buy the Old Gate Key.';}
    else if(player.quest===4){where='Ancient Ruins'; tip=map==='ruins'?'Enter the boss area and defeat the ruins boss.':'Travel to Ancient Ruins to continue the boss quest.';}
    else {where='Endgame'; tip='Use the World Map and quest log for new dungeons, bosses and rewards.';}
    return {q,where,tip,progress};
  }

  updateQuest=function(){
    const info=questInfo();
    UI.quest.innerHTML=`<b>Quest:</b> ${htmlSafe(info.q.title)}<br><small>${htmlSafe(info.q.desc)}</small><div class="questHelp"><b>Where:</b> ${htmlSafe(info.where)}<br>${info.progress?`<b>Progress:</b> ${htmlSafe(info.progress)}<br>`:''}<b>Tip:</b> ${htmlSafe(info.tip)}</div>`;
  };
  window.updateQuest=updateQuest;

  renderQuest=function(){
    const info=questInfo();
    UI.win.classList.remove('hidden');
    UI.win.innerHTML='<h2>Quest Log</h2><div class="slot activeQuest"><b>Current objective</b><br>'+htmlSafe(info.q.title)+'<br><small>'+htmlSafe(info.q.desc)+'</small><br><br><b>Where:</b> '+htmlSafe(info.where)+(info.progress?'<br><b>Progress:</b> '+htmlSafe(info.progress):'')+'<br><b>Help:</b> '+htmlSafe(info.tip)+'</div>'+quests.map((q,i)=>`<div class="slot">${i===player.quest?'➤ ':q.done()?'✓ ':''}<b>${htmlSafe(q.title)}</b><br><small>${htmlSafe(q.desc)}</small></div>`).join('')+'<button onclick="closeWin()">Close</button>';
  };
  window.renderQuest=renderQuest;

  function drawEnhancedPortal(e){
    const x=e.x-cam.x, y=e.y-cam.y, w=e.w, h=e.h;
    if(x+w<0||y+h<0||x>C.width||y>C.height)return;
    const cx=x+w/2, cy=y+h/2, t=worldTime*3 + (e.x+e.y)*0.01;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const r=Math.max(w,h)*0.62 + Math.sin(t)*5;
    const grad=ctx.createRadialGradient(cx,cy,4,cx,cy,r);
    grad.addColorStop(0,'rgba(110,190,255,.55)');
    grad.addColorStop(.38,'rgba(75,115,255,.28)');
    grad.addColorStop(1,'rgba(30,45,160,0)');
    ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(cx,cy,Math.max(28,w*.65),Math.max(24,h*.55),0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(110,210,255,.65)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(cx,cy,Math.max(20,w*.47)+Math.sin(t)*3,Math.max(18,h*.42)+Math.cos(t)*3,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='rgba(210,235,255,.55)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(cx,cy,Math.max(13,w*.31)-Math.sin(t)*2,Math.max(12,h*.28)-Math.cos(t)*2,0,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<7;i++){const a=t+i*.9;ctx.fillStyle='rgba(165,225,255,.75)';ctx.fillRect(cx+Math.cos(a)*Math.max(14,w*.38),cy+Math.sin(a*1.2)*Math.max(12,h*.34),3,3)}
    ctx.restore();
    ctx.save();ctx.textAlign='center';ctx.font='bold 11px Georgia';ctx.fillStyle='rgba(230,245,255,.85)';ctx.strokeStyle='rgba(10,10,35,.75)';ctx.lineWidth=3;ctx.strokeText((maps[e.to]?.name||e.to||'Portal'),cx,cy-Math.max(24,h*.36));ctx.fillText((maps[e.to]?.name||e.to||'Portal'),cx,cy-Math.max(24,h*.36));ctx.restore();
  }

  function enemyQuestRelevant(e){
    if(player.quest===2 && e.type==='wolf')return true;
    if(player.quest===4 && (e.name==='Gate Lord'||e.id==='gateLord'))return true;
    return false;
  }
  function drawMonsterNames(){
    enemies.forEach(e=>{
      const sx=e.x-cam.x+e.w/2, sy=e.y-cam.y-18;
      if(sx<-40||sy<-40||sx>C.width+40||sy>C.height+40)return;
      const relevant=enemyQuestRelevant(e);
      const label=e.name || ({skel:'Skeleton',wolf:'Shadow Wolf',brute:'Grave Brute',knight:'Corrupted Knight',void:'Void Beast',boss:'Boss'}[e.type]||e.type||'Monster');
      ctx.save();ctx.textAlign='center';ctx.font=relevant?'bold 13px Georgia':'bold 11px Georgia';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.fillStyle=relevant?'#ffe36a':(e.type==='boss'?'#ff7777':'#f4d89a');ctx.strokeText(label,sx,sy);ctx.fillText(label,sx,sy);
      if(relevant){ctx.fillStyle='#ffe36a';ctx.beginPath();ctx.moveTo(sx,sy+5);ctx.lineTo(sx-5,sy+13);ctx.lineTo(sx+5,sy+13);ctx.fill();}
      ctx.restore();
    });
  }

  function currentQuestTarget(){
    if(player.quest===0 && map==='town')return (cur().npcs||[]).find(n=>n.id==='marris')||null;
    if(player.quest===1 && map==='graveyard' && cur().gate && cur().gate.alive)return cur().gate;
    if(player.quest===2 && map==='forest')return enemies.find(e=>e.type==='wolf')||null;
    if(player.quest===3 && map==='ruins')return {x:850,y:280};
    if(player.quest===4 && map==='ruins')return enemies.find(e=>e.name==='Gate Lord'||e.id==='gateLord')||null;
    return null;
  }
  function drawQuestPointer(){
    const tgt=currentQuestTarget(); if(!tgt)return;
    const sx=tgt.x-cam.x+(tgt.w? tgt.w/2:0), sy=tgt.y-cam.y+(tgt.h? tgt.h/2:0);
    const onscreen=sx>40&&sy>70&&sx<C.width-40&&sy<C.height-70;
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,225,90,.8)';ctx.lineWidth=3;
    if(onscreen){ctx.beginPath();ctx.arc(sx,sy,28+Math.sin(worldTime*5)*4,0,Math.PI*2);ctx.stroke();}
    else {const cx=C.width/2, cy=C.height/2;const a=Math.atan2(sy-cy,sx-cx);const px=clamp(cx+Math.cos(a)*520,40,C.width-40), py=clamp(cy+Math.sin(a)*280,80,C.height-80);ctx.translate(px,py);ctx.rotate(a);ctx.fillStyle='rgba(255,225,90,.9)';ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-10,-9);ctx.lineTo(-5,0);ctx.lineTo(-10,9);ctx.closePath();ctx.fill();}
    ctx.restore();
  }

  const oldDrawWorld=drawWorld;
  drawWorld=function(){
    oldDrawWorld();
    (cur().exits||[]).forEach(drawEnhancedPortal);
    drawMonsterNames();
    drawQuestPointer();
  };

  // Make sure the tracker immediately switches to the easier version.
  try{updateQuest();}catch(e){}
  console.log('Dark Realm RPG v21.4 inventory/portal/quest polish loaded');
})();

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
    if(boss && !((boss.name||'').toLowerCase().includes('gate lord') && map!=='ruins')){ V22.bossIntro={name:boss.name||'Boss',life:2.8,max:2.8}; audio.play('boss_roar'); }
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
  console.log('Dark Realm RPG v22 experience polish loaded: music fixed, animations, loot beams, wildlife, interiors, item comparison.');
})();
/* v23 game-feel expansion: dynamic lighting, quest guidance, stronger combat feedback, paperdoll gear, chest animations, tavern/forge life, traveling boss. */
(function(){
  if(window.__darkrealmV23Loaded)return; window.__darkrealmV23Loaded=true;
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
    if(title.includes('gate lord')){
      if(map==='ruins') return enemies.find(e=>(e.name||'').includes('Gate Lord')) || {x:800,y:760,label:'Ruins Boss'};
      return {x:1670,y:980,label:'Travel to Ancient Ruins'};
    }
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
  console.log('Dark Realm RPG v23 game-feel polish loaded: lighting, quest arrows, chest animations, kill streaks, tavern/forge life, traveling boss, paperdoll gear.');
})();


/* v23.1 Stability Hotfix: guaranteed user music, remove clouds, prevent stuck Gate Lord banner. */
(function(){
  if(window.__darkrealmV231StabilityLoaded)return;
  window.__darkrealmV231StabilityLoaded=true;

  // Remove all cloud visuals so the screen is less busy.
  try{
    if(typeof clouds!=='undefined' && Array.isArray(clouds)) clouds.length = 0;
  }catch(e){}

  // Stop ambient/background layers. Only the user's Labyrinth Of Lost Dreams music should play.
  function stopAmbientLayers(){
    try{
      if(audio.ambient){ audio.ambient.pause(); audio.ambient.currentTime = 0; audio.ambient = null; }
      audio.ambientMap = null;
    }catch(e){}
  }

  function ensureUserMusic(){
    try{
      if(!audio.ctx) audio.ctx = new (window.AudioContext||window.webkitAudioContext)();
      if(audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();

      const wanted = 'assets/audio/background.mp3';
      if(!audio.music){
        audio.music = new Audio(wanted);
      }

      // Force the local copied user track. This avoids fragile long filenames.
      const current = audio.music.getAttribute('src') || audio.music.src || '';
      if(!current.includes('background.mp3')){
        try{ audio.music.pause(); }catch(e){}
        audio.music = new Audio(wanted);
      }

      audio.music.loop = true;
      audio.music.muted = false;
      audio.music.volume = Math.max(0.78, audio.musicVol || 0.78);
      audio.musicVol = audio.music.volume;
      stopAmbientLayers();

      const p = audio.music.play();
      if(p && p.catch) p.catch(()=>toast('Click Start Game again to enable music'));
    }catch(e){
      console.warn('v23.1 music hotfix failed', e);
    }
  }

  const oldAudioStart231 = audio.start.bind(audio);
  audio.start = function(){
    try{ oldAudioStart231(); }catch(e){ console.warn('original audio.start failed', e); }
    ensureUserMusic();
  };

  audio.playAmbient = function(){ stopAmbientLayers(); };

  // Prevent the Gate Lord / boss intro overlay from getting stuck in the middle of the screen.
  function clearStuckBossIntro(){
    try{
      if(window.V22 && window.V22.bossIntro){
        const n = String(window.V22.bossIntro.name || '');
        if(/gate lord/i.test(n) || window.V22.bossIntro.life > 3.5 || window.V22.bossIntro.life <= 0){
          window.V22.bossIntro = null;
        }
      }
      // Gate Lord sometimes also comes through the big banner layer.
      if(window.V22 && window.V22.bigBanner && /gate lord/i.test(String(window.V22.bigBanner.title||''))){
        window.V22.bigBanner = null;
      }
    }catch(e){}
  }

  const oldSpawnEnemies231 = spawnEnemies;
  spawnEnemies = function(){
    oldSpawnEnemies231();
    // Do not create the old full-screen boss intro anymore; it caused stuck text.
    if(window.V22) window.V22.bossIntro = null;
  };
  window.spawnEnemies = spawnEnemies;

  const oldUpdate231 = update;
  update = function(dt){
    oldUpdate231(dt);
    stopAmbientLayers();
    clearStuckBossIntro();
  };
  window.update = update;

  const oldDrawWorld231 = drawWorld;
  drawWorld = function(){
    if(typeof clouds!=='undefined' && Array.isArray(clouds)) clouds.length = 0;
    clearStuckBossIntro();
    oldDrawWorld231();
  };
  window.drawWorld = drawWorld;

  // Start button gets an extra direct music call inside the user gesture.
  setTimeout(()=>{
    const btn = document.getElementById('startBtn');
    if(btn){
      const old = btn.onclick;
      btn.onclick = function(ev){
        const r = old ? old.call(this, ev) : undefined;
        ensureUserMusic();
        return r;
      };
    }
  },0);

  console.log('Dark Realm RPG v23.1 stability hotfix loaded: user music forced, ambient disabled, clouds removed, Gate Lord overlay fixed.');
})();



/* v24 Experience Upgrade + hard Gate Lord fix
   - Removes any stuck Gate Lord overlay regardless of source.
   - Adds richer game feel: quest trail particles, interact glow, portal labels,
     ambient-only visual effects, enemy intention rings, autosave pulse and an
     emergency unstuck key. */
(function(){
  if(window.__darkrealmV24ExperienceLoaded)return;
  window.__darkrealmV24ExperienceLoaded=true;

  const V24={t:0,trailT:0,autosaveT:0,unstuckMsgT:0,tipT:0,tip:'',lastMap:null};
  const indoorMaps=['marrisHouse','guildHall','tavern','playerHouse'];
  function cleanText(v){return String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function isGateLordText(v){return /gate\s*lord/i.test(String(v||''));}

  // Hard-kill every known Gate Lord full-screen overlay unless the player is actually in Ancient Ruins.
  function purgeWrongGateLordOverlay(){
    try{
      if(map!=='ruins'){
        if(window.V22 && window.V22.bossIntro && isGateLordText(window.V22.bossIntro.name)) window.V22.bossIntro=null;
        if(window.V22 && window.V22.bigBanner && (isGateLordText(window.V22.bigBanner.title)||isGateLordText(window.V22.bigBanner.sub))) window.V22.bigBanner=null;
        if(Array.isArray(questBanners)){
          for(let i=questBanners.length-1;i>=0;i--){
            if(isGateLordText(questBanners[i].title)||isGateLordText(questBanners[i].sub)) questBanners.splice(i,1);
          }
        }
      }
    }catch(e){}
  }

  // Override global cinematic calls too. Older internal closures are also patched above in-source.
  const previousStartCinematic = window.startCinematic;
  window.startCinematic = function(title,sub,time,zoom){
    if(map!=='ruins' && isGateLordText(title)) return;
    if(typeof previousStartCinematic==='function') return previousStartCinematic(title,sub,time,zoom);
  };

  // Better single-track music reliability. Keep only background.mp3, no ambience loops.
  function enforceMusic(){
    try{
      if(audio.ambient){ audio.ambient.pause(); audio.ambient.currentTime=0; audio.ambient=null; }
      audio.ambientMap=null;
      const wanted='assets/audio/background.mp3';
      if(!audio.music || !(audio.music.getAttribute('src')||audio.music.src||'').includes('background.mp3')){
        try{ if(audio.music) audio.music.pause(); }catch(e){}
        audio.music=new Audio(wanted);
        audio.music.loop=true;
      }
      audio.music.muted=false;
      audio.music.volume=audio.musicVol=Math.max(.82,audio.musicVol||.82);
      if(started && audio.music.paused){ const p=audio.music.play(); if(p&&p.catch)p.catch(()=>{}); }
    }catch(e){}
  }

  const oldAudioStartV24=audio.start.bind(audio);
  audio.start=function(){ try{oldAudioStartV24();}catch(e){} enforceMusic(); };
  audio.playAmbient=function(){ try{ if(audio.ambient){audio.ambient.pause();audio.ambient.currentTime=0;} }catch(e){} audio.ambient=null; audio.ambientMap=null; };

  function currentQuestTarget(){
    const q=player.quest||0;
    if(q===0){
      const n=(cur().npcs||[]).find(n=>/marris/i.test(n.name||''));
      if(n)return {x:n.x+14,y:n.y+20,label:'Talk to Elder Marris'};
      return {x:760,y:560,label:'Elder Marris'};
    }
    if(q===1){
      if(map==='graveyard' && cur().gate && cur().gate.alive) return {x:cur().gate.x,y:cur().gate.y,label:'Destroy the Death Gate'};
      return {x:900,y:1060,label:'Go to the Old Graveyard'};
    }
    if(q===2){
      const wolf=enemies.find(e=>e.type==='wolf');
      if(wolf)return {x:wolf.x+15,y:wolf.y+18,label:'Quest Wolf'};
      return {x:1680,y:600,label:'Go to Dark Forest'};
    }
    if(q===3){
      if(map==='ruins')return {x:850,y:290,label:'Open the Ruins Gate'};
      return {x:1680,y:1020,label:'Find Ancient Ruins'};
    }
    if(q===4){
      if(map==='ruins'){
        const boss=enemies.find(e=>(e.name||'').includes('Gate Lord'));
        if(boss)return {x:boss.x+30,y:boss.y+30,label:'Ruins Boss'};
        return {x:850,y:520,label:'Ruins Boss Arena'};
      }
      return {x:1670,y:980,label:'Travel to Ancient Ruins'};
    }
    const boss=enemies.find(e=>e.type==='boss');
    if(boss)return {x:boss.x+boss.w/2,y:boss.y+boss.h/2,label:boss.name||'Boss'};
    return null;
  }

  function drawQuestTrail(){
    const t=currentQuestTarget(); if(!t)return;
    const dx=t.x-player.x, dy=t.y-player.y, d=Math.hypot(dx,dy)||1;
    const steps=Math.min(16,Math.max(4,Math.floor(d/90)));
    ctx.save(); ctx.globalCompositeOperation='lighter';
    for(let i=1;i<=steps;i++){
      const k=i/(steps+1), wob=Math.sin(worldTime*4+i)*6;
      const x=player.x+dx*k-cam.x + (-dy/d)*wob;
      const y=player.y+dy*k-cam.y + ( dx/d)*wob;
      const a=.08+.22*(1-i/(steps+1));
      ctx.fillStyle=`rgba(255,210,85,${a})`;
      ctx.beginPath(); ctx.arc(x,y,5+Math.sin(worldTime*5+i)*2,0,Math.PI*2); ctx.fill();
    }
    const sx=t.x-cam.x, sy=t.y-cam.y-52;
    if(sx>-80&&sx<C.width+80&&sy>-90&&sy<C.height+90){
      ctx.textAlign='center'; ctx.font='bold 15px Georgia'; ctx.lineWidth=4; ctx.strokeStyle='#000'; ctx.fillStyle='#ffe36a';
      const bob=Math.sin(worldTime*6)*8;
      ctx.strokeText('QUEST',sx,sy+bob); ctx.fillText('QUEST',sx,sy+bob);
      ctx.font='bold 26px Georgia'; ctx.strokeText('◆',sx,sy+24+bob); ctx.fillText('◆',sx,sy+24+bob);
    }
    ctx.restore();
  }

  function drawInteractHighlights(){
    const m=cur();
    ctx.save();ctx.globalCompositeOperation='lighter';
    (m.doors||[]).forEach(d=>{
      const near=dist(player,{x:d.x+d.w/2,y:d.y+d.h/2})<150;
      if(!near)return;
      const x=d.x-cam.x+d.w/2,y=d.y-cam.y+d.h/2,p=.55+Math.sin(worldTime*7)*.25;
      ctx.strokeStyle=`rgba(255,214,110,${p})`;ctx.lineWidth=3;ctx.strokeRect(d.x-cam.x-4,d.y-cam.y-4,d.w+8,d.h+8);
      ctx.font='12px Georgia';ctx.textAlign='center';ctx.fillStyle='rgba(255,236,185,.95)';ctx.fillText(d.locked?'Locked Door':'Door',x,y-14);
    });
    (m.chests||[]).forEach(ch=>{
      if(ch.open||dist(player,ch)>160)return;
      const x=ch.x-cam.x+17,y=ch.y-cam.y-12;
      ctx.strokeStyle='rgba(255,210,80,.75)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(ch.x-cam.x+17,ch.y-cam.y+12,25+Math.sin(worldTime*5)*2,0,7);ctx.stroke();
      ctx.font='12px Georgia';ctx.textAlign='center';ctx.fillStyle='#ffe36a';ctx.fillText('Chest',x,y);
    });
    (m.npcs||[]).forEach(n=>{
      if(dist(player,n)>140)return;
      ctx.font='12px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff0c8';ctx.strokeStyle='#000';ctx.lineWidth=3;
      ctx.strokeText('Press E / Click',n.x-cam.x+14,n.y-cam.y-26);ctx.fillText('Press E / Click',n.x-cam.x+14,n.y-cam.y-26);
    });
    ctx.restore();
  }

  function drawPortalLabels(){
    const m=cur();
    ctx.save();ctx.textAlign='center';ctx.font='bold 12px Georgia';ctx.lineWidth=3;ctx.strokeStyle='#000';
    (m.exits||[]).forEach(e=>{
      const nm=(maps[e.to]&&maps[e.to].name)||e.to||'Portal';
      const x=e.x+e.w/2-cam.x,y=e.y+e.h/2-cam.y;
      if(x<-80||x>C.width+80||y<-80||y>C.height+80)return;
      const p=.5+Math.sin(worldTime*5+x*.01)*.25;
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(90,165,255,${.45+p*.35})`;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x,y,Math.max(24,e.w*.35),Math.max(16,e.h*.25),0,0,7);ctx.stroke();ctx.restore();
      ctx.strokeStyle='#000';ctx.fillStyle='#9fd2ff';ctx.strokeText(nm,x,y-24);ctx.fillText(nm,x,y-24);
    });
    ctx.restore();
  }

  function drawEnemyIntent(){
    ctx.save();
    enemies.forEach(e=>{
      const close=dist(e,player)<260;
      if(!close)return;
      const x=e.x+e.w/2-cam.x,y=e.y+e.h+6-cam.y;
      const hostile=e.type==='boss'?'255,70,70':e.elite?'180,100,255':'255,140,80';
      ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${hostile},${.25+Math.sin(worldTime*6)*.15})`;ctx.lineWidth=e.type==='boss'?4:2;
      ctx.beginPath();ctx.ellipse(x,y,e.w*.75+5,e.type==='boss'?14:9,0,0,7);ctx.stroke();
    });
    ctx.restore();
  }

  function drawCombatReadability(){
    // Small readable status row under the player, helps players understand block/dodge cooldowns.
    const sx=player.x-cam.x+14, sy=player.y-cam.y+53;
    ctx.save();ctx.textAlign='center';ctx.font='10px Georgia';ctx.strokeStyle='#000';ctx.lineWidth=3;
    let labels=[];
    if(player.dodgeT>0)labels.push('Dodge');
    if(player.blocking)labels.push('Block');
    if((player.stamina||100)<35)labels.push('Low stamina');
    if(labels.length){ctx.fillStyle='#ffd36a';ctx.strokeText(labels.join(' · '),sx,sy);ctx.fillText(labels.join(' · '),sx,sy);}
    ctx.restore();
  }

  function drawSubtleVignette(){
    ctx.save();
    const g=ctx.createRadialGradient(C.width/2,C.height/2,Math.min(C.width,C.height)*.25,C.width/2,C.height/2,Math.max(C.width,C.height)*.72);
    const hpRatio=(player.hp||1)/(player.maxHp||1);
    g.addColorStop(0,'rgba(0,0,0,0)');
    g.addColorStop(.78,hpRatio<.32?'rgba(90,0,0,.22)':'rgba(0,0,0,.08)');
    g.addColorStop(1,hpRatio<.32?'rgba(120,0,0,.42)':'rgba(0,0,0,.28)');
    ctx.fillStyle=g;ctx.fillRect(0,0,C.width,C.height);ctx.restore();
  }

  function autosavePulse(dt){
    V24.autosaveT+=dt;
    if(V24.autosaveT>75){
      V24.autosaveT=0;
      try{save(); toast('Autosaved');}catch(e){}
    }
  }

  const oldChangeMapV24=changeMap;
  changeMap=function(to,x,y){
    oldChangeMapV24(to,x,y);
    purgeWrongGateLordOverlay();
    V24.lastMap=to;
    toast(((maps[to]&&maps[to].name)||to)+' entered');
  };
  window.changeMap=changeMap;

  const oldUpdateV24=update;
  update=function(dt){
    oldUpdateV24(dt);
    purgeWrongGateLordOverlay();
    enforceMusic();
    autosavePulse(dt);
    if(keys['f']||keys['F']){
      if(V24.unstuckMsgT<=0){
        try{ if(typeof resolveSafeSpawn==='function') resolveSafeSpawn(); else {player.x=360;player.y=620;map='town';spawnEnemies();} toast('Unstuck: moved to a safe position'); }catch(e){}
        V24.unstuckMsgT=2;
      }
    }
    V24.unstuckMsgT=Math.max(0,V24.unstuckMsgT-dt);
  };
  window.update=update;

  const oldDrawWorldV24=drawWorld;
  drawWorld=function(){
    purgeWrongGateLordOverlay();
    oldDrawWorldV24();
    drawEnemyIntent();
    drawQuestTrail();
    drawInteractHighlights();
    drawPortalLabels();
    drawCombatReadability();
    drawSubtleVignette();
  };
  window.drawWorld=drawWorld;

  const oldRenderSettingsV24=renderSettings;
  renderSettings=function(){
    oldRenderSettingsV24();
    const box=document.createElement('div');
    box.className='slot';
    box.innerHTML='<b>v24 Experience Layer</b><br><small>Quest trail, portal labels, interact highlights, enemy intent rings, autosave, hard Gate Lord overlay fix, and music lock are active. Press F if you ever get stuck.</small>';
    UI.win.appendChild(box);
  };
  window.renderSettings=renderSettings;

  // Make the start button extra reliable for music on the user gesture.
  setTimeout(()=>{
    const btn=document.getElementById('startBtn');
    if(btn){btn.addEventListener('click',()=>setTimeout(enforceMusic,60));}
  },0);

  console.log('Dark Realm RPG v24 experience upgrade loaded: Gate Lord hard fix, quest trail, interact highlights, portal labels, enemy intent, autosave, music lock.');
})();


/* v24.1 FINAL Gate Lord text fix
   The previous bug came from quest guidance/patch layers, not only the boss overlay.
   This patch blocks every canvas/DOM Gate Lord label unless the player is actually inside Ancient Ruins. */
(function(){
  if(window.__darkrealmV241GateLordFinalFix)return;
  window.__darkrealmV241GateLordFinalFix=true;

  function outsideRuins(){ try{return map!=='ruins';}catch(e){return true;} }
  function gateText(v){ return /gate\s*lord/i.test(String(v||'')); }
  function sanitizeText(v){ return String(v||'').replace(/Gate\s*Lord/gi, outsideRuins()?'Ancient Ruins Boss':'Gate Lord'); }

  function purgeGateLordState(){
    try{
      if(outsideRuins()){
        if(window.V22){
          if(window.V22.bossIntro && gateText(window.V22.bossIntro.name)) window.V22.bossIntro=null;
          if(window.V22.bigBanner && (gateText(window.V22.bigBanner.title)||gateText(window.V22.bigBanner.sub))) window.V22.bigBanner=null;
        }
        if(Array.isArray(questBanners)){
          for(let i=questBanners.length-1;i>=0;i--){
            if(gateText(questBanners[i].title)||gateText(questBanners[i].sub)) questBanners.splice(i,1);
          }
        }
      }
    }catch(e){}
  }

  // Absolute guard: prevent any canvas layer from drawing "Gate Lord" outside the ruins.
  const _fillText = ctx.fillText.bind(ctx);
  const _strokeText = ctx.strokeText.bind(ctx);
  ctx.fillText = function(text, x, y, maxWidth){
    if(outsideRuins() && gateText(text)) return;
    return maxWidth===undefined ? _fillText(text,x,y) : _fillText(text,x,y,maxWidth);
  };
  ctx.strokeText = function(text, x, y, maxWidth){
    if(outsideRuins() && gateText(text)) return;
    return maxWidth===undefined ? _strokeText(text,x,y) : _strokeText(text,x,y,maxWidth);
  };

  const _updateQuest = updateQuest;
  updateQuest = function(){
    _updateQuest();
    try{
      if(UI && UI.quest && outsideRuins() && gateText(UI.quest.innerHTML)){
        UI.quest.innerHTML = UI.quest.innerHTML
          .replace(/Defeat\s+the\s+Gate\s+Lord/gi,'Travel to Ancient Ruins')
          .replace(/Gate\s+Lord/gi,'Ancient Ruins Boss');
      }
    }catch(e){}
  };
  window.updateQuest=updateQuest;

  const _update = update;
  update=function(dt){
    purgeGateLordState();
    _update(dt);
    purgeGateLordState();
    try{
      if(UI && UI.quest && outsideRuins() && gateText(UI.quest.innerHTML)){
        UI.quest.innerHTML = UI.quest.innerHTML.replace(/Gate\s+Lord/gi,'Ancient Ruins Boss');
      }
    }catch(e){}
  };
  window.update=update;

  const _drawWorld = drawWorld;
  drawWorld=function(){
    purgeGateLordState();
    _drawWorld();
    purgeGateLordState();
  };
  window.drawWorld=drawWorld;

  // When actually entering the ruins, allow the real boss name again.
  const _changeMap = changeMap;
  changeMap=function(to,x,y){
    const r=_changeMap(to,x,y);
    purgeGateLordState();
    updateQuest();
    return r;
  };
  window.changeMap=changeMap;

  console.log('Dark Realm RPG v24.1 final Gate Lord text fix loaded. Gate Lord text is only allowed inside Ancient Ruins.');
})();

/* v24.2 REAL Gate Lord Quest Fix
   Fixes old guidance fallbacks and previous text sanitizers.
   The actual Gate Lord is now guaranteed to spawn in Ancient Ruins during the quest. */
(function(){
  if(window.__darkrealmV242RealGateLordQuestFix)return;
  window.__darkrealmV242RealGateLordQuestFix=true;

  function htmlSafeV242(v){return String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  function isGateLord(e){return !!e && ((e.id||'')==='gateLord' || /gate\s*lord/i.test(e.name||''));}
  function gateLordAliveInList(){try{return enemies.some(isGateLord);}catch(e){return false;}}
  function makeGateLordBoss(){
    const base=(maps.ruins&&maps.ruins.boss)||{id:'gateLord',x:850,y:520,hp:420,max:420,alive:true};
    return {...base,id:'gateLord',type:'boss',name:'Gate Lord',x:base.x||850,y:base.y||520,w:54,h:62,hp:base.hp&&base.hp>0?base.hp:420,max:base.max||420,dmg:22,speed:45,hitT:0,atk:0,phase:1};
  }
  function ensureGateLordQuestBoss(){
    try{
      if(map!=='ruins' || player.quest!==4)return;
      if(!maps.ruins.boss)maps.ruins.boss={id:'gateLord',x:850,y:520,hp:420,max:420,alive:true};
      maps.ruins.boss.id='gateLord'; maps.ruins.boss.alive=true;
      if(!maps.ruins.boss.hp || maps.ruins.boss.hp<=0)maps.ruins.boss.hp=maps.ruins.boss.max||420;
      if(!gateLordAliveInList()){
        enemies.push(makeGateLordBoss());
        if(!player.seenBosses)player.seenBosses={}; player.seenBosses.gateLord=true;
      } else enemies.forEach(e=>{if(isGateLord(e)){e.name='Gate Lord';e.id='gateLord';e.type='boss';}});
    }catch(e){console.warn('Gate Lord ensure failed',e);}
  }
  window.ensureGateLordQuestBoss=ensureGateLordQuestBoss;

  const _fillText242=ctx.fillText.bind(ctx), _strokeText242=ctx.strokeText.bind(ctx);
  function fixCanvasText(t){return map==='ruins'?String(t).replace(/Ancient\s+Ruins\s+Boss|Ruins\s+Boss\s+Arena|Ruins\s+Boss/gi,'Gate Lord'):t;}
  ctx.fillText=function(text,x,y,maxWidth){text=fixCanvasText(text);return maxWidth===undefined?_fillText242(text,x,y):_fillText242(text,x,y,maxWidth);};
  ctx.strokeText=function(text,x,y,maxWidth){text=fixCanvasText(text);return maxWidth===undefined?_strokeText242(text,x,y):_strokeText242(text,x,y,maxWidth);};

  const _spawnEnemies242=spawnEnemies;
  spawnEnemies=function(){_spawnEnemies242();ensureGateLordQuestBoss();}; window.spawnEnemies=spawnEnemies;
  const _changeMap242=changeMap;
  changeMap=function(to,x,y){const r=_changeMap242(to,x,y);ensureGateLordQuestBoss();updateQuest();return r;}; window.changeMap=changeMap;

  updateQuest=function(){
    try{
      const q=quests[player.quest]||quests[quests.length-1]; let where='Explore the world',tip='Follow quest arrows, portals and named monsters.',progress='';
      if(player.quest===0){where='Rivertown · Elder Marris';tip='Talk to Elder Marris. He has a golden quest marker.';}
      else if(player.quest===1){where='Old Graveyard · Death Gate';tip='Travel south from Rivertown and attack the purple Death Gate.';}
      else if(player.quest===2){where='Dark Forest · Shadow Wolves';tip='Defeat Shadow Wolves. Their names are shown above them.';progress=`Wolves defeated: ${player.kills.wolf||0}/3`;}
      else if(player.quest===3){where='Ancient Ruins · Old Gate Door';tip='Use the Old Gate Key, open the ruins door, then enter the boss area.';progress=player.opened.ruinsDoor?'Door opened':'Find or buy the Old Gate Key.';}
      else if(player.quest===4){where='Ancient Ruins · Gate Lord';tip=map==='ruins'?'Find the named boss "Gate Lord" and defeat him.':'Travel to Ancient Ruins. The boss is named Gate Lord.';progress=map==='ruins'?(gateLordAliveInList()?'Gate Lord is alive on this map.':'Gate Lord will spawn near the boss area.'):'';}
      else {where='Endgame';tip='Use the World Map and quest log for dungeons, bosses and rewards.';}
      UI.quest.innerHTML=`<b>Quest:</b> ${htmlSafeV242(q.title)}<br><small>${htmlSafeV242(q.desc)}</small><div class="questHelp"><b>Where:</b> ${htmlSafeV242(where)}<br>${progress?`<b>Progress:</b> ${htmlSafeV242(progress)}<br>`:''}<b>Tip:</b> ${htmlSafeV242(tip)}</div>`;
    }catch(e){}
  };
  window.updateQuest=updateQuest;
  renderQuest=function(){
    try{updateQuest();const q=quests[player.quest]||quests[quests.length-1];UI.win.classList.remove('hidden');UI.win.innerHTML='<h2>Quest Log</h2><div class="slot activeQuest"><b>Current objective</b><br>'+htmlSafeV242(q.title)+'<br><small>'+htmlSafeV242(q.desc)+'</small><br><br><b>Target:</b> '+(player.quest===4?'Gate Lord':'Follow the tracker')+'</div>'+quests.map((qq,i)=>`<div class="slot">${i===player.quest?'➤ ':qq.done()?'✓ ':''}<b>${htmlSafeV242(qq.title)}</b><br><small>${htmlSafeV242(qq.desc)}</small></div>`).join('')+'<button onclick="closeWin()">Close</button>';}
    catch(e){}
  };
  window.renderQuest=renderQuest;

  const _drawWorld242=drawWorld;
  drawWorld=function(){
    ensureGateLordQuestBoss(); _drawWorld242();
    try{if(map==='ruins'&&player.quest===4){const boss=enemies.find(isGateLord); if(boss){ctx.save(); const sx=boss.x-cam.x+boss.w/2, sy=boss.y-cam.y-48; if(sx>-80&&sy>-80&&sx<C.width+80&&sy<C.height+80){ctx.textAlign='center';ctx.font='bold 18px Georgia';ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.9)';ctx.fillStyle='#ff7777';ctx.strokeText('GATE LORD',sx,sy);ctx.fillText('GATE LORD',sx,sy);ctx.fillStyle='#ffd36a';ctx.font='bold 26px Georgia';ctx.strokeText('▼',sx,sy+28);ctx.fillText('▼',sx,sy+28);} ctx.restore();}}}catch(e){}
  };
  window.drawWorld=drawWorld;
  const _update242=update;
  update=function(dt){ensureGateLordQuestBoss(); _update242(dt); ensureGateLordQuestBoss(); if(player.quest===4)updateQuest();}; window.update=update;
  ensureGateLordQuestBoss(); updateQuest();
  console.log('Dark Realm RPG v24.2 real Gate Lord quest fix loaded.');
})();

/* v24.3 AUDIO RESTORE HOTFIX
   Restores music + SFX reliability after stacked patch overrides.
   - Starts music inside the player's click gesture.
   - Rebuilds missing SFX objects.
   - Resumes WebAudio after browser autoplay blocking.
   - Keeps SFX fallbacks, so attacks/UI still make sound even if a file fails. */
(function(){
  if(window.__darkrealmV243AudioRestore)return;
  window.__darkrealmV243AudioRestore=true;

  const MUSIC_SRC='assets/audio/background.mp3';
  const SFX_LIST=['hit','crit','death','levelup','quest','gold','chest','door','potion','shop','gate','boss','footstep','npcstep','monster_attack','skeleton_attack','wolf_attack','brute_attack','void_attack','boss_roar','inventory_hover','ui_click','menu_open','save','death_skel','death_wolf','death_brute','death_void','swing'];

  function safeToast(msg){try{ if(typeof toast==='function')toast(msg); }catch(e){}}
  function ensureContext(){
    try{
      if(!audio.ctx)audio.ctx=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.ctx && audio.ctx.state==='suspended')audio.ctx.resume().catch(()=>{});
    }catch(e){}
  }
  function makeAudio(src,vol,loop=false){
    const a=new Audio(src);
    a.preload='auto';
    a.loop=!!loop;
    a.muted=false;
    a.volume=vol;
    return a;
  }
  function ensureSfx(){
    try{
      if(!audio.sounds)audio.sounds={};
      SFX_LIST.forEach(n=>{
        if(n==='swing'){
          if(!audio.swing)audio.swing=makeAudio('assets/audio/swing.wav',Math.max(.7,audio.sfxVol||.85));
          return;
        }
        if(!audio.sounds[n])audio.sounds[n]=makeAudio('assets/audio/'+n+'.wav',Math.max(.7,audio.sfxVol||.85));
      });
      if(!audio.sfxVol || audio.sfxVol<=0)audio.sfxVol=.85;
      audio.setSfxVolume(audio.sfxVol);
    }catch(e){console.warn('Audio restore SFX init failed',e);}
  }
  function ensureMusicObject(){
    try{
      if(!audio.music || !String(audio.music.getAttribute('src')||audio.music.src||'').includes('background.mp3')){
        try{ if(audio.music)audio.music.pause(); }catch(e){}
        audio.music=makeAudio(MUSIC_SRC,Math.max(.72,audio.musicVol||.82),true);
      }
      if(!audio.musicVol || audio.musicVol<=0)audio.musicVol=.82;
      audio.music.loop=true;
      audio.music.muted=false;
      audio.music.volume=audio.musicVol;
      if(audio.ambient){try{audio.ambient.pause();audio.ambient.currentTime=0;}catch(e){} audio.ambient=null;}
      audio.ambientMap=null;
    }catch(e){console.warn('Audio restore music init failed',e);}
  }
  function playMusicNow(showHint){
    ensureContext(); ensureMusicObject(); ensureSfx();
    try{
      const p=audio.music.play();
      if(p&&p.catch)p.catch(()=>{ if(showHint)safeToast('Click once more anywhere to unlock music'); });
    }catch(e){ if(showHint)safeToast('Click once more anywhere to unlock music'); }
  }

  const previousStart=audio.start?audio.start.bind(audio):null;
  audio.start=function(){
    ensureContext(); ensureMusicObject(); ensureSfx();
    try{ if(previousStart)previousStart(); }catch(e){console.warn('Older audio.start failed, restored by v24.3',e);}
    ensureMusicObject(); ensureSfx(); playMusicNow(true);
  };

  audio.play=function(name){
    ensureContext(); ensureSfx();
    if(!audio.sfxVol || audio.sfxVol<=0)return;
    const a=audio.sounds&&audio.sounds[name];
    if(!a){try{audio.beep(420,.05,'triangle',.10);}catch(e){} return;}
    try{
      a.pause(); a.currentTime=0; a.muted=false; a.volume=audio.sfxVol;
      const p=a.play(); if(p&&p.catch)p.catch(()=>{try{audio.beep(420,.05,'triangle',.10);}catch(e){}});
    }catch(e){try{audio.beep(420,.05,'triangle',.10);}catch(err){}}
  };
  audio.playSwing=function(){
    ensureContext(); ensureSfx();
    if(!audio.sfxVol || audio.sfxVol<=0)return;
    try{audio.beep(260,.055,'square',.18);}catch(e){}
    try{ if(audio.swing){audio.swing.pause();audio.swing.currentTime=0;audio.swing.volume=audio.sfxVol;audio.swing.play().catch(()=>{});} }catch(e){}
  };
  audio.playFootstep=function(n='footstep'){
    ensureContext(); ensureSfx();
    if(!audio.sfxVol || audio.sfxVol<=0)return;
    const a=audio.sounds&&audio.sounds[n];
    if(!a)return;
    try{a.pause();a.currentTime=0;a.volume=audio.sfxVol*.45;a.play().catch(()=>{});}catch(e){}
  };
  audio.playAmbient=function(){
    try{if(audio.ambient){audio.ambient.pause();audio.ambient.currentTime=0;}}catch(e){}
    audio.ambient=null; audio.ambientMap=null;
    if(started)playMusicNow(false);
  };

  const oldStartSlot=window.startGameSlot;
  if(typeof oldStartSlot==='function'){
    window.startGameSlot=function(slot,shouldLoad){
      ensureContext(); ensureMusicObject(); ensureSfx();
      const r=oldStartSlot.call(this,slot,shouldLoad);
      playMusicNow(true);
      return r;
    };
  }

  // Unlock audio from any first user interaction, including the save-slot buttons.
  ['pointerdown','mousedown','touchstart','keydown','click'].forEach(ev=>{
    window.addEventListener(ev,()=>{ensureContext(); if(started)playMusicNow(false);}, {passive:true});
  });

  // Visible emergency button in settings so the player can force audio on again.
  const oldRenderSettings243=renderSettings;
  renderSettings=function(){
    oldRenderSettings243();
    const box=document.createElement('div');
    box.className='slot';
    box.innerHTML='<b>Audio Fix v24.3</b><br><button onclick="audio.setMusicVolume(.82);audio.setSfxVolume(.85);audio.start();toast(\'Audio restarted\')">Restart Music + SFX</button><br><small>Use this if your browser blocks sound after loading a save.</small>';
    UI.win.appendChild(box);
  };
  window.renderSettings=renderSettings;

  ensureSfx(); ensureMusicObject();
  console.log('Dark Realm RPG v24.3 audio restore hotfix loaded: music and SFX rebuilt/unlocked.');
})();

/* Dark Realm RPG v24.8 - real obstacle collision + smoother fantasy chibi characters */
(function(){
  const SR_INDOOR = new Set(['marrisHouse','guildHall','tavern','dungeon','ruins','fortress']);
  function srR(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
  function srPathRects(name){
    if(name==='town')return [{x:250,y:585,w:1310,h:105},{x:810,y:175,w:130,h:790},{x:420,y:470,w:320,h:95},{x:920,y:465,w:310,h:95},{x:1540,y:430,w:95,h:230},{x:520,y:500,w:140,h:90},{x:1010,y:495,w:140,h:90}];
    if(name==='forest'||name==='marsh')return Array.from({length:7},(_,i)=>({x:80+i*235,y:520+Math.sin(i*1.4)*55,w:210,h:54})).concat([{x:0,y:470,w:115,h:245},{x:800,y:0,w:260,h:110},{x:1620,y:930,w:260,h:150}]);
    if(name==='graveyard')return [{x:760,y:0,w:210,h:880},{x:260,y:620,w:1010,h:90},{x:820,y:60,w:160,h:150}];
    return [];
  }
  function srSafeToBlock(r,m){
    if(srPathRects(map).some(p=>srR(r,p)))return false;
    if((m.exits||[]).some(e=>srR(r,{x:e.x-24,y:e.y-24,w:e.w+48,h:e.h+48})))return false;
    if((m.doors||[]).some(d=>srR(r,{x:d.x-36,y:d.y-36,w:d.w+72,h:d.h+72})))return false;
    if((m.npcs||[]).some(n=>srR(r,{x:n.x-38,y:n.y-38,w:96,h:96})))return false;
    if(srR(r,{x:player.x-60,y:player.y-60,w:150,h:150}))return false;
    return true;
  }
  function srGeneratedObstacleRects(){
    const m=cur(), out=[];
    if(!m)return out;
    if(map==='town'||map==='forest'||map==='marsh'){
      for(let i=0;i<55;i++){
        const wx=(i*137)%m.w, wy=(i*211)%m.h;
        const r={x:wx+11,y:wy+47,w:38,h:34,tree:true};
        if(srSafeToBlock(r,m))out.push(r);
      }
    }
    if(map==='graveyard'){
      for(let i=0;i<34;i++){
        const r={x:180+(i*137)%1300+4,y:180+(i*211)%760+12,w:32,h:38,grave:true};
        if(srSafeToBlock(r,m))out.push(r);
      }
    }
    (m.chests||[]).forEach(c=>{if(!c.open)out.push({x:c.x+2,y:c.y+8,w:36,h:24,chest:true});});
    const v19=window.DARK_REALM_RPG_V19;
    if(v19){
      (v19.water&&v19.water[map]||[]).forEach(w=>out.push({x:w.x,y:w.y,w:w.w,h:w.h,water:true}));
      (v19.campfires&&v19.campfires[map]||[]).forEach(p=>out.push({x:p[0]-24,y:p[1]-18,w:48,h:32,fire:true}));
    }
    return out;
  }
  const srOldSolidRects = solidRects;
  solidRects = function(){ return srOldSolidRects().concat(srGeneratedObstacleRects()); };
  window.solidRects = solidRects;

  const srOldUpdateNpcPatrols = updateNpcPatrols;
  updateNpcPatrols=function(dt){
    (cur().npcs||[]).forEach(n=>{
      n.walking=false;if(!n.patrol||n.patrol.length<2)return;
      let target=n.patrol[n.pi||0],d=Math.hypot(target.x-n.x,target.y-n.y);
      if(d<8){n.pi=((n.pi||0)+1)%n.patrol.length;return;}
      let ox=n.x, oy=n.y, dx=(target.x-n.x)/d*38, dy=(target.y-n.y)/d*38;
      if(pass(n.x+dx*dt,n.y,28,38))n.x+=dx*dt; else n.pi=((n.pi||0)+1)%n.patrol.length;
      if(pass(n.x,n.y+dy*dt,28,38))n.y+=dy*dt; else n.pi=((n.pi||0)+1)%n.patrol.length;
      n.walking=(Math.abs(n.x-ox)+Math.abs(n.y-oy))>.1;n.anim=(n.anim||0)+dt;
      npcStepTimer-=dt;if(n.walking&&npcStepTimer<=0&&dist(n,player)<360){npcStepTimer=.55;audio.playFootstep('npcstep');}
    });
  };
  window.updateNpcPatrols=updateNpcPatrols;

  const srOldDrawWorld = drawWorld;
  drawWorld=function(){
    srOldDrawWorld();
    if(!window.SR_SHOW_COLLISION)return;
    ctx.save();ctx.fillStyle='rgba(255,40,40,.22)';srGeneratedObstacleRects().forEach(r=>ctx.fillRect(r.x-cam.x,r.y-cam.y,r.w,r.h));ctx.restore();
  };
  window.drawWorld=drawWorld;

  function rr(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.fill();}
  function ell(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
  function line(x1,y1,x2,y2,c,w=3){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  function eye(cx,cy,evil){ell(cx-6,cy,2.1,3,evil?'#ff5353':'#1b1210');ell(cx+6,cy,2.1,3,evil?'#ff5353':'#1b1210');}
  function blade(x,y,len=36,c='#d9e0e6'){line(x,y+len,x+2,y,c,5);line(x+1,y+len,x+1,y+len+8,'#7b4a26',5);line(x-5,y+len-3,x+7,y+len-3,'#d6a84e',3);line(x+3,y+3,x+3,y+len-7,'rgba(255,255,255,.7)',1.4);}
  function staff(x,y,c='#b36cff'){line(x,y+43,x,y,'#63401f',4);ell(x,y-4,6,6,c);ell(x,y-4,13,13,c.replace(')',',.17)').replace('rgb','rgba'));}
  function shield(x,y,c='#4f5d70'){rr(x,y,16,23,5,'#17110d');rr(x+2,y+2,12,19,4,c);line(x+8,y+5,x+8,y+18,'#d1a84f',2);}
  function chibi(x,y,o){
    const step=o.moving?Math.sin(o.anim*10)*2:0, hit=o.hit>0;
    ctx.save();ctx.translate(Math.floor(x-cam.x),Math.floor(y-cam.y));if(hit)ctx.globalAlpha=.72;
    ell(17,51,23,6,'rgba(0,0,0,.32)');
    if(o.cape){ctx.fillStyle=o.cape;ctx.beginPath();ctx.moveTo(6,22);ctx.quadraticCurveTo(17,33,2,54);ctx.lineTo(30,54);ctx.quadraticCurveTo(18,34,28,22);ctx.fill();}
    rr(8,23,20,25,8,'#120b08');rr(9,23,18,24,7,o.body);rr(10,25,16,5,3,o.trim||'#d4ae63');rr(5,27,8,19,5,o.body);rr(24,27,8,19,5,o.body);
    rr(10-step,44,7,14,4,o.legs||'#28222a');rr(19+step,44,7,14,4,o.legs||'#28222a');ell(13-step,59,6,3,'#100b08');ell(22+step,59,6,3,'#100b08');
    ell(17,15,15,15,'#120b08');ell(17,15,13,13,o.skin||'#d19a6d');
    ctx.fillStyle=o.hair||'#3a2117';ctx.beginPath();ctx.ellipse(17,4,16,8,0,0,Math.PI*2);ctx.fill();
    if(o.hairLong){rr(3,6,7,25,5,o.hair);rr(27,6,7,24,5,o.hair);} 
    if(o.hat==='helm'){rr(3,0,28,10,5,'#8f9aa5');line(6,4,28,4,'#dce8ee',2);}
    if(o.hat==='hood'){ctx.fillStyle=o.hair;ctx.beginPath();ctx.arc(17,13,17,Math.PI,0);ctx.lineTo(32,31);ctx.quadraticCurveTo(17,24,2,31);ctx.closePath();ctx.fill();}
    if(o.hat==='cap'){rr(3,0,28,8,4,'#2f6b35');line(19,-2,29,-7,'#6ebc61',3);}
    if(o.hat==='crown'){line(4,1,30,1,'#d8b247',5);line(8,0,8,-7,'#d8b247',4);line(17,1,17,-10,'#d8b247',4);line(26,0,26,-7,'#d8b247',4);}
    if(o.hat==='wolf'){rr(2,0,30,10,5,'#665747');ell(9,-4,4,8,'#665747');ell(25,-4,4,8,'#665747');}
    eye(17,14,o.evil);line(14,22,20,22,'rgba(80,38,26,.75)',1.5);
    if(o.shield)shield(-8,30,o.shield);
    if(o.staff)staff(34,12,o.staff);
    if(o.axe){line(34,54,34,13,'#6d4425',4);ell(29,17,8,7,o.axe);ell(39,17,8,7,o.axe);}
    if(o.bow){ctx.strokeStyle='#8a5b2e';ctx.lineWidth=3;ctx.beginPath();ctx.arc(34,29,20,-1.35,1.35);ctx.stroke();line(34,11,34,47,'#dcc792',1.2);}
    if(o.blade)blade(35,13,o.bladeLen||36,o.blade);
    if(o.glow){ell(17,30,31,24,o.glow);}
    ctx.restore();
  }
  drawSprite=function(x,y,type,dir='down',anim=0,hit=0,moving=false,variant=null){
    if(type==='player'){
      const gear=player.gear||{}, shadowSet=Object.values(gear).some(id=>items[id]?.set==='Shadow');
      const o={anim,hit,moving,skin:'#d49b72',hair:shadowSet?'#1e1731':'#2d1b13',hairLong:false,hat:gear.helmet==='shadowhelm'?'hood':gear.helmet==='bonehelm'?'wolf':'helm',body:shadowSet?'#3b255d':gear.armor==='plate'?'#596777':gear.armor?'#385082':'#315493',trim:shadowSet?'#b27aff':'#d4b35f',legs:shadowSet?'#211832':'#252b36',cape:shadowSet?'rgba(28,14,43,.9)':'rgba(20,38,78,.84)',shield:gear.shield?'#53637a':null};
      if(gear.weapon==='axe')o.axe='#d4dde4';else o.blade=gear.weapon==='eclipse'?'#b06cff':gear.weapon==='gatebreaker'?'#ffcf5a':gear.weapon==='shadowblade'?'#c5c0ff':'#d8e0e6';
      chibi(x,y,o);
      if((player.attackT||0)>0){ctx.save();ctx.translate(player.x-cam.x+34,player.y-cam.y+25);ctx.rotate(player.attackA);ctx.fillStyle='rgba(255,238,170,.36)';ctx.beginPath();ctx.arc(0,0,46,-.45,.55);ctx.lineTo(0,0);ctx.fill();ctx.restore();}
      return;
    }
    if(type==='npc'){
      const st=(variant&&variant.style)||'villager';
      if(st==='board'){ctx.save();ctx.translate(x-cam.x,y-cam.y);rr(1,0,32,52,4,'#241208');rr(4,4,26,42,3,'#7b4a23');line(8,14,26,14,'#d7b46a',2);line(8,24,23,24,'#d7b46a',2);line(8,34,28,34,'#d7b46a',2);ctx.restore();return;}
      const o={anim,hit,moving,skin:'#cc9369',hair:'#4b2b19',body:'#6b5a2d',trim:'#8a7438',legs:'#3a2819'};
      Object.assign(o,{
        elder:{hair:'#ded2b4',body:'#5e4a74',trim:'#d2b16d',legs:'#2c2034',staff:'#b46cff',hairLong:true},
        blacksmith:{hair:'#352015',body:'#633822',trim:'#d8863e',legs:'#2e2019',axe:'#cfd8dd'},
        herbalist:{hair:'#6a351e',hat:'cap',body:'#376039',trim:'#9bd169',legs:'#223821',staff:'#7bd66d',hairLong:true},
        guard:{hair:'#2b251f',hat:'helm',body:'#40536b',trim:'#b7c5d6',legs:'#202631',shield:'#4a5a70',blade:'#c9d2d8'},
        banker:{hair:'#4b2b19',hat:'crown',body:'#715028',trim:'#e2c37a',legs:'#382313',staff:'#ffcf5a'},
        ranger:{hair:'#3d2b1c',hat:'cap',body:'#2e5931',trim:'#9a6c3a',legs:'#20381f',cape:'rgba(25,53,29,.84)',bow:true},
        hermit:{hair:'#d6d0c0',hat:'wolf',body:'#4c3c32',trim:'#8d7552',legs:'#2c241f',staff:'#c4b28b'}
      }[st]||{});
      chibi(x,y,o);return;
    }
    if(type==='pet'||type==='wolf'){
      ctx.save();ctx.translate(x-cam.x,y-cam.y);if(hit)ctx.globalAlpha=.72;ell(19,49,24,6,'rgba(0,0,0,.32)');rr(3,22,31,20,10,type==='pet'?'#5b493f':'#55423a');ell(32,16,13,12,type==='pet'?'#5b493f':'#55423a');ell(28,5,4,8,type==='pet'?'#5b493f':'#55423a');ell(38,5,4,8,type==='pet'?'#5b493f':'#55423a');eye(34,16,true);rr(8,38,6,14,3,'#2b211d');rr(24,38,6,14,3,'#2b211d');line(3,27,-6,22,'#8a6d51',4);ctx.restore();return;
    }
    const evil=type==='void'||type==='boss';
    const looks={
      skel:{skin:'#d7d0b9',hair:'#bfb8a4',body:'#c6c0aa',trim:'#8d866f',legs:'#aaa28d',blade:'#c9d2d8'},
      brute:{skin:'#8b6448',hair:'#4a3128',hat:'wolf',body:'#49372f',trim:'#8a6a54',legs:'#2b201d',axe:'#bfc5ca'},
      void:{skin:'#6d5481',hair:'#2a183a',hat:'hood',body:'#2a183a',trim:'#d49cff',legs:'#160d22',staff:'#d49cff',evil:true,glow:'rgba(204,120,255,.10)'},
      knight:{skin:'#9a8574',hair:'#7c838f',hat:'helm',body:'#41454d',trim:'#b8bdc8',legs:'#22262f',shield:'#5d6672',blade:'#cfd8dd'},
      boss:{skin:'#8e2449',hair:'#3d0f21',hat:'crown',body:'#3d0f21',trim:'#ff4f86',legs:'#1e0711',blade:'#b8bdc8',evil:true,glow:'rgba(255,55,130,.12)'}
    }[type]||{skin:'#8e2449',hair:'#3d0f21',hat:'crown',body:'#3d0f21',trim:'#ff4f86',legs:'#1e0711',blade:'#b8bdc8',evil:true};
    chibi(x,y,Object.assign({anim,hit,moving:false},looks));
  };
  window.drawSprite=drawSprite;

  console.log('Dark Realm RPG v24.8 loaded: trees/graves/chests/water/campfires are solid + smoother fantasy chibi sprites. Toggle collision debug with window.SR_SHOW_COLLISION=true');
})();


/* ============================================================
   v24.9 REAL obstacle + character movement upgrade
   - pass() now checks the same visible trees/graves/chests/water/campfires
   - trees are not drawn inside walls/doors/paths anymore
   - character bodies get rounder heads, animated steps, arm swing, idle breathing
   ============================================================ */
(function(){
  function openPath(r,m){
    if((m.exits||[]).some(e=>rects(r,{x:e.x-12,y:e.y-12,w:e.w+24,h:e.h+24})))return true;
    if((m.doors||[]).some(d=>d.open&&rects(r,{x:d.x-16,y:d.y-16,w:d.w+32,h:d.h+32})))return true;
    return false;
  }
  pass=function(nx,ny,w=player.w,h=player.h){
    const m=cur(), r={x:nx,y:ny,w,h};
    if(nx<0||ny<0||nx+w>m.w||ny+h>m.h)return false;
    const usingOpen=openPath(r,m);
    for(const wall of (m.walls||[])){ if(rects(r,wall)&&!usingOpen)return false; }
    for(const d of (m.doors||[])){ if(!d.open&&rects(r,d))return false; }
    for(const o of (window.srVisibleObstacleRects?window.srVisibleObstacleRects():[])){ if(rects(r,o))return false; }
    return true;
  };
  window.pass=pass;
  solidRects=function(){
    const m=cur();
    return [...(m.walls||[]),...(m.doors||[]).filter(d=>!d.open).map(d=>({x:d.x,y:d.y,w:d.w,h:d.h})),...(window.srVisibleObstacleRects?window.srVisibleObstacleRects():[])];
  };
  window.solidRects=solidRects;

  const oldMoveEnemy249=moveEnemy;
  moveEnemy=function(e,dx,dy,dt){
    let nx=e.x+dx*dt, ny=e.y+dy*dt;
    if(pass(nx,e.y,e.w,e.h))e.x=nx;
    if(pass(e.x,ny,e.w,e.h))e.y=ny;
  };
  window.moveEnemy=moveEnemy;

  function e(cx,cy,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.fill();}
  function r(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function ln(x1,y1,x2,y2,c,w=3){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  function roundRect(x,y,w,h,rad,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+rad,y);ctx.lineTo(x+w-rad,y);ctx.quadraticCurveTo(x+w,y,x+w,y+rad);ctx.lineTo(x+w,y+h-rad);ctx.quadraticCurveTo(x+w,y+h,x+w-rad,y+h);ctx.lineTo(x+rad,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-rad);ctx.lineTo(x,y+rad);ctx.quadraticCurveTo(x,y,x+rad,y);ctx.fill();}
  function sword(x,y,len=39,c='#dfe6ec',ang=0){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ln(0,len,0,0,c,5);ln(1,len,1,6,'rgba(255,255,255,.7)',1.2);ln(-7,len-4,7,len-4,'#d0a653',3);ln(0,len,0,len+10,'#6a4127',5);ctx.restore();}
  function drawHero(x,y,o){
    const t=o.anim||0, walk=o.moving?1:0, bob=Math.sin(t*10)*2*walk+Math.sin(worldTime*3+(x+y)*.01)*.7, step=Math.sin(t*10)*3*walk, swing=Math.sin(t*10)*5*walk;
    ctx.save();ctx.translate(Math.floor(x-cam.x),Math.floor(y-cam.y+bob));if(o.hit>0)ctx.globalAlpha=.72;
    e(18,55,23,6,'rgba(0,0,0,.34)');
    if(o.glow)e(18,31,34,25,o.glow);
    if(o.cape){ctx.fillStyle=o.cape;ctx.beginPath();ctx.moveTo(7,23);ctx.quadraticCurveTo(18,36+step*.2,3,57);ctx.lineTo(33,57);ctx.quadraticCurveTo(18,36-step*.2,29,23);ctx.closePath();ctx.fill();}
    roundRect(8,25,20,24,8,'#130d0b');roundRect(10,25,16,24,7,o.body);r(11,27,14,5,o.trim);r(12,36,12,3,'rgba(255,255,255,.09)');
    roundRect(5,29+swing*.08,8,18,5,o.sleeve||o.body);roundRect(24,29-swing*.08,8,18,5,o.sleeve||o.body);
    roundRect(10-step,46,7,15,4,o.legs);roundRect(20+step,46,7,15,4,o.legs);e(13-step,62,6,3,'#130d0b');e(23+step,62,6,3,'#130d0b');
    e(18,15,16,15,'#120b08');e(18,15,13.5,13,o.skin);
    // expressive hair silhouette
    ctx.fillStyle=o.hair;ctx.beginPath();ctx.ellipse(18,3,17,9,0,0,Math.PI*2);ctx.fill();
    r(5,6,5,13,o.hair);r(27,6,5,12,o.hair); if(o.longHair){roundRect(2,10,8,25,5,o.hair);roundRect(27,10,8,25,5,o.hair);}
    if(o.hat==='helm'){roundRect(4,0,28,10,5,'#8995a0');r(7,3,22,3,'#dce8ee');}
    if(o.hat==='hood'){ctx.fillStyle=o.hair;ctx.beginPath();ctx.arc(18,14,18,Math.PI,0);ctx.lineTo(34,33);ctx.quadraticCurveTo(18,25,2,33);ctx.closePath();ctx.fill();}
    if(o.hat==='cap'){roundRect(4,-1,28,8,4,'#2f6e37');ln(20,-1,31,-8,'#8ecb61',3);}
    if(o.hat==='crown'){ln(5,1,31,1,'#d9b34c',5);ln(9,0,9,-7,'#d9b34c',4);ln(18,1,18,-10,'#d9b34c',4);ln(27,0,27,-7,'#d9b34c',4);}
    if(o.hat==='wolf'){roundRect(3,0,30,10,5,'#665747');e(9,-4,4,8,'#665747');e(27,-4,4,8,'#665747');}
    e(12,15,2.2,3,o.evil?'#ff4a4a':'#1a1110');e(24,15,2.2,3,o.evil?'#ff4a4a':'#1a1110');ln(15,22,21,22,'rgba(83,42,28,.75)',1.5);
    if(o.shield){roundRect(-8,31,17,24,5,'#17110d');roundRect(-6,33,13,20,4,o.shield);ln(1,37,1,51,'#d1a84f',2);}
    if(o.staff){ln(36,55+swing*.04,36,10-swing*.04,'#6a4325',4);e(36,6,6,6,o.staff);e(36,6,14,14,o.staff.replace(')',',.16)').replace('rgb','rgba'));}
    if(o.bow){ctx.strokeStyle='#8c5b2d';ctx.lineWidth=3;ctx.beginPath();ctx.arc(37,31,21,-1.4,1.4);ctx.stroke();ln(37,12,37,50,'#dcc792',1.2);}
    if(o.axe){ln(36,56,36,13,'#6c4324',4);e(31,17,8,7,o.axe);e(41,17,8,7,o.axe);}
    if(o.blade)sword(38,15,o.bladeLen||40,o.blade,o.attack?.55+Math.sin(t*16)*.08:0);
    ctx.restore();
  }

  drawSprite=function(x,y,type,dir='down',anim=0,hit=0,moving=false,variant=null){
    if(type==='player'){
      const gear=player.gear||{}, shadowSet=Object.values(gear).some(id=>items[id]?.set==='Shadow');
      const o={anim,hit,moving,skin:'#d49b72',hair:shadowSet?'#171326':'#2c1b14',hat:gear.helmet==='shadowhelm'?'hood':gear.helmet==='bonehelm'?'wolf':'helm',body:shadowSet?'#3a2460':gear.armor==='plate'?'#596879':gear.armor?'#365283':'#384f73',trim:shadowSet?'#bc83ff':'#d9b35b',legs:shadowSet?'#21172e':'#262d37',cape:shadowSet?'rgba(30,15,48,.9)':'rgba(20,34,75,.84)',shield:gear.shield?'#526175':null,attack:(player.attackT||0)>0};
      if(gear.weapon==='axe')o.axe='#d6dde4';else o.blade=gear.weapon==='eclipse'?'#b06cff':gear.weapon==='gatebreaker'?'#ffcf5a':gear.weapon==='shadowblade'?'#c8c2ff':'#dfe6ec';
      drawHero(x,y,o);return;
    }
    if(type==='npc'){
      const st=(variant&&variant.style)||'villager';
      if(st==='board'){ctx.save();ctx.translate(x-cam.x,y-cam.y);roundRect(1,0,32,52,4,'#241208');roundRect(4,4,26,42,3,'#7b4a23');ln(8,14,26,14,'#d7b46a',2);ln(8,24,23,24,'#d7b46a',2);ln(8,34,28,34,'#d7b46a',2);ctx.restore();return;}
      const base={anim:anim+(variant?.x||x)*.003,hit,moving:!!(variant&&variant.walking),skin:'#cc9369',hair:'#4b2b19',body:'#65522f',trim:'#9b7b3f',legs:'#332617'};
      Object.assign(base,{
        elder:{hair:'#ded2b4',body:'#5d4a75',trim:'#d5b36d',legs:'#2c2034',staff:'rgb(180,108,255)',longHair:true},
        blacksmith:{hair:'#332015',body:'#673b23',trim:'#e09445',legs:'#2d2018',axe:'#d0d8dd'},
        herbalist:{hair:'#6a351f',hat:'cap',body:'#37633b',trim:'#9ed86b',legs:'#223921',staff:'rgb(123,214,109)',longHair:true},
        guard:{hair:'#26231f',hat:'helm',body:'#42566f',trim:'#bcc8d6',legs:'#202631',shield:'#4a5b71',blade:'#d0d9df'},
        banker:{hair:'#4b2b19',hat:'crown',body:'#73512a',trim:'#e2c37a',legs:'#382313',staff:'rgb(255,207,90)'},
        ranger:{hair:'#3d2b1c',hat:'cap',body:'#2e5d35',trim:'#a5733d',legs:'#20391f',cape:'rgba(25,55,30,.84)',bow:true},
        hermit:{hair:'#d6d0c0',hat:'wolf',body:'#4c3d32',trim:'#8d7552',legs:'#2c241f',staff:'rgb(196,178,139)'}
      }[st]||{});
      drawHero(x,y,base);return;
    }
    if(type==='pet'||type==='wolf'){
      ctx.save();ctx.translate(x-cam.x,y-cam.y);if(hit)ctx.globalAlpha=.75;const step=moving?Math.sin(anim*12)*2:0;e(19,51,24,6,'rgba(0,0,0,.34)');roundRect(3,23,31,20,10,type==='pet'?'#5b493f':'#55423a');e(32,17,13,12,type==='pet'?'#5b493f':'#55423a');e(28,6,4,8,type==='pet'?'#5b493f':'#55423a');e(38,6,4,8,type==='pet'?'#55423a':'#55423a');e(28,17,2,3,'#ff5353');e(38,17,2,3,'#ff5353');roundRect(8-step,39,6,14,3,'#2b211d');roundRect(24+step,39,6,14,3,'#2b211d');ln(3,28,-7,23,'#8a6d51',4);ctx.restore();return;
    }
    const looks={
      skel:{skin:'#d7d0b9',hair:'#bfb8a4',body:'#c6c0aa',trim:'#8d866f',legs:'#aaa28d',blade:'#cfd8dd'},
      brute:{skin:'#8b6448',hair:'#4a3128',hat:'wolf',body:'#49372f',trim:'#8a6a54',legs:'#2b201d',axe:'#bfc5ca'},
      void:{skin:'#6d5481',hair:'#2a183a',hat:'hood',body:'#2a183a',trim:'#d49cff',legs:'#160d22',staff:'rgb(212,156,255)',evil:true,glow:'rgba(204,120,255,.10)'},
      knight:{skin:'#9a8574',hair:'#7c838f',hat:'helm',body:'#41454d',trim:'#b8bdc8',legs:'#22262f',shield:'#5d6672',blade:'#cfd8dd'},
      boss:{skin:'#8e2449',hair:'#3d0f21',hat:'crown',body:'#3d0f21',trim:'#ff4f86',legs:'#1e0711',blade:'#cfd8dd',evil:true,glow:'rgba(255,55,130,.13)'}
    }[type]||{skin:'#8e2449',hair:'#3d0f21',hat:'crown',body:'#3d0f21',trim:'#ff4f86',legs:'#1e0711',blade:'#cfd8dd',evil:true};
    drawHero(x,y,Object.assign({anim,hit,moving:true},looks));
  };
  window.drawSprite=drawSprite;

  console.log('Dark Realm RPG v24.9 loaded: visible tree collision is now handled by pass(), trees avoid walls/paths, characters have smoother chibi movement.');
})();

/* ============================================================
   v25.4 CASTLE TILESET + KNIGHT SPRITE OVERHAUL
   - No image generation, no external assets required.
   - Rebuilds the in-game canvas art style with code-drawn pixel tiles.
   - Makes the world closer to the provided knight/castle references:
     dark stone floors, wall caps, pillars, banners, barrels, crates,
     torches, cleaner dungeon blocks, stronger item/weapon glow.
   ============================================================ */
(function(){
  const V='v25.4 castle art overhaul';
  // Do not let old river/water decoration reappear or block movement.
  try{
    if(window.DARK_REALM_RPG_V19){
      window.DARK_REALM_RPG_V19.water={town:[],forest:[],marsh:[],graveyard:[],ruins:[],dungeon:[],fortress:[]};
    }
  }catch(e){}

  function sc(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function rr(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.fill();}
  function el(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
  function line(x1,y1,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  function noise(ix,iy){let n=(ix*374761393+iy*668265263)^(ix*iy*1274126177);n=(n^(n>>13))*1274126177;return ((n^(n>>16))>>>0)/4294967295;}
  function onscreen(x,y,w,h){return !(x-cam.x+w<-80||y-cam.y+h<-80||x-cam.x>C.width+80||y-cam.y>C.height+80)}

  srTilePalette=function(){
    const dungeon={base:'#202020',a:'#2d3032',b:'#141516',path:'#34383c',path2:'#454b51',edge:'#111214',stone:'#777f86',moss:'#334b36',leaf:'#18351d',leaf2:'#2f5a31',trunk:'#3f2a1d',wall:'#2e3338',wallTop:'#a4adb5',wallDark:'#111316',roof:'#592519',wood:'#714725',water:'#183b55',banner:'#941e19',gold:'#d7aa4a'};
    if(map==='town')return {...dungeon,base:'#1d211b',a:'#263029', path:'#3f3d36', path2:'#565248', wall:'#45494c', wallDark:'#1b1b1c'};
    if(map==='forest')return {...dungeon,base:'#10180f',a:'#172316',b:'#0a100b',path:'#343329',path2:'#4a4637',wall:'#3b443a',wallTop:'#7c867b',leaf:'#173719',leaf2:'#2e6430'};
    if(map==='graveyard')return {...dungeon,base:'#15151b',a:'#1f1f27',b:'#0d0d12',path:'#33333b',path2:'#494955',wall:'#383942',wallTop:'#858896'};
    if(map==='marsh')return {...dungeon,base:'#101718',a:'#182426',b:'#0a1112',path:'#2c3433',path2:'#414f4c',wall:'#354147',wallTop:'#6d7a81'};
    return dungeon;
  };

  srDrawPixelGround=function(m,p){
    const ts=32;
    ctx.fillStyle=p.base;ctx.fillRect(0,0,C.width,C.height);
    for(let x=-cam.x%ts-ts;x<C.width+ts;x+=ts){
      for(let y=-cam.y%ts-ts;y<C.height+ts;y+=ts){
        const wx=Math.floor((x+cam.x)/ts), wy=Math.floor((y+cam.y)/ts), n=noise(wx,wy);
        const col=n>.68?p.a:n<.18?p.b:p.base;
        sc(x,y,ts,ts,col);
        // cracked tile bevels like the dungeon reference
        sc(x,y,ts,1,'rgba(255,255,255,.035)');sc(x,y,1,ts,'rgba(255,255,255,.025)');
        sc(x,y+ts-2,ts,2,'rgba(0,0,0,.20)');sc(x+ts-2,y,2,ts,'rgba(0,0,0,.16)');
        if(n>.76){line(x+7,y+9,x+19,y+12,'rgba(0,0,0,.28)',1);line(x+19,y+12,x+25,y+7,'rgba(0,0,0,.24)',1);}
        if(n<.10){sc(x+6,y+21,16,3,'rgba(255,255,255,.035)');}
        if(map==='forest'&&n>.48&&n<.62){sc(x+4,y+25,8,3,'rgba(85,130,75,.32)');sc(x+22,y+8,5,3,'rgba(85,130,75,.28)');}
      }
    }
  };

  srDrawPathRect=function(x,y,w,h,p){
    const sx=x-cam.x,sy=y-cam.y;if(sx+w<-80||sy+h<-80||sx>C.width+80||sy>C.height+80)return;
    sc(sx,sy,w,h,'#101010');sc(sx+3,sy+3,w-6,h-6,p.path);
    const ts=30;
    for(let px=x+8;px<x+w-10;px+=ts){for(let py=y+8;py<y+h-10;py+=ts){
      const n=noise(Math.floor(px/ts),Math.floor(py/ts));
      const qx=px-cam.x,qy=py-cam.y;
      sc(qx,qy,ts-5,ts-5,n>.52?p.path2:p.path);
      sc(qx,qy,ts-5,2,'rgba(255,255,255,.06)');sc(qx,qy+ts-7,ts-5,2,'rgba(0,0,0,.22)');
      if(n>.81)line(qx+6,qy+9,qx+20,qy+15,'rgba(0,0,0,.26)',1);
    }}
  };

  srDrawWall=function(w,p){
    if(!onscreen(w.x,w.y,w.w,w.h))return;
    const x=w.x-cam.x,y=w.y-cam.y;
    if(w.house){
      // stone/wood medieval building with thick roof and usable door space.
      sc(x,y,w.w,w.h,'#120d0b');
      sc(x+5,y+5,w.w-10,w.h-10,'#4a3327');
      sc(x+8,y+8,w.w-16,42,'#67281d');
      sc(x+8,y+45,w.w-16,w.h-56,'#5a4436');
      for(let px=x+18;px<x+w.w-20;px+=38){sc(px,y+17,24,8,'rgba(255,215,150,.10)');sc(px,y+w.h-18,20,3,'rgba(0,0,0,.20)');}
      // front wall bricks
      for(let px=x+14;px<x+w.w-20;px+=46){for(let py=y+58;py<y+w.h-20;py+=24){sc(px,py,34,4,'rgba(255,255,255,.055)');}}
      ctx.strokeStyle='#22130c';ctx.lineWidth=4;ctx.strokeRect(x+.5,y+.5,w.w,w.h);
      return;
    }
    sc(x,y,w.w,w.h,'#0a0b0c');sc(x+3,y+3,w.w-6,w.h-6,p.wallDark);sc(x+7,y+7,w.w-14,w.h-14,p.wall);
    // bright cap stones
    const capH=Math.min(22,Math.max(8,w.h-10));
    sc(x+5,y+5,w.w-10,capH,p.wallTop);
    for(let px=x+8;px<x+w.w-10;px+=34){
      sc(px,y+7,25,capH-4,((Math.floor((px-x)/34)%2)?'#89939c':p.wallTop));
      sc(px,y+capH+10,26,3,'rgba(255,255,255,.07)');
    }
    for(let py=y+capH+14;py<y+w.h-10;py+=22){
      for(let px=x+10+(Math.floor((py-y)/22)%2)*17;px<x+w.w-14;px+=34){
        sc(px,py,27,15,((px+py)%3)?'#363c42':'#2c3238');sc(px,py+13,27,2,'rgba(0,0,0,.25)');
      }
    }
    ctx.strokeStyle='rgba(0,0,0,.78)';ctx.lineWidth=3;ctx.strokeRect(x+.5,y+.5,w.w,w.h);
  };

  srDrawDoor=function(d,p){
    const x=d.x-cam.x,y=d.y-cam.y;if(x+d.w<-80||y+d.h<-80||x>C.width+80||y>C.height+80)return;
    if(d.open){sc(x,y,d.w,d.h,'rgba(20,12,8,.60)');ctx.strokeStyle='rgba(190,150,90,.55)';ctx.strokeRect(x+.5,y+.5,d.w,d.h);return;}
    sc(x,y,d.w,d.h,'#120a06');rr(x+5,y+5,d.w-10,d.h-10,4,'#5b321d');
    for(let px=x+10;px<x+d.w-10;px+=15)sc(px,y+8,7,d.h-16,'#7a4728');
    line(x+8,y+d.h/2,x+d.w-8,y+d.h/2,'#c08a46',5);el(x+d.w-14,y+d.h/2,4,4,'#f1c166');
    ctx.strokeStyle=d.locked&&!player.opened[d.id]?'#e9bc4a':'#2b170c';ctx.lineWidth=3;ctx.strokeRect(x+.5,y+.5,d.w,d.h);
  };

  function barrel(wx,wy){const x=wx-cam.x,y=wy-cam.y;if(x<-50||y<-70||x>C.width+50||y>C.height+70)return;el(x+16,y+31,18,6,'rgba(0,0,0,.35)');rr(x+4,y+5,25,35,6,'#754923');sc(x+4,y+12,25,4,'#c59a5a');sc(x+4,y+28,25,4,'#c59a5a');sc(x+10,y+7,3,31,'rgba(255,255,255,.11)');ctx.strokeStyle='#2a170b';ctx.strokeRect(x+4.5,y+5.5,25,35);}
  function crate(wx,wy){const x=wx-cam.x,y=wy-cam.y;if(x<-45||y<-45||x>C.width+45||y>C.height+45)return;sc(x,y,34,34,'#8a552c');sc(x+3,y+3,28,28,'#6e4323');line(x+5,y+5,x+29,y+29,'#bd8744',4);line(x+29,y+5,x+5,y+29,'#bd8744',4);ctx.strokeStyle='#291709';ctx.strokeRect(x+.5,y+.5,34,34);}
  function pillar(wx,wy){const x=wx-cam.x,y=wy-cam.y;if(x<-40||y<-80||x>C.width+40||y>C.height+80)return;el(x+15,y+58,20,6,'rgba(0,0,0,.3)');sc(x+4,y+10,22,48,'#6f7379');sc(x+2,y+5,26,8,'#a7adb5');sc(x+1,y+56,28,8,'#8e949b');sc(x+8,y+14,4,38,'rgba(255,255,255,.10)');sc(x+22,y+14,4,38,'rgba(0,0,0,.20)');}
  function banner(wx,wy){const x=wx-cam.x,y=wy-cam.y;if(x<-40||y<-80||x>C.width+40||y>C.height+80)return;sc(x+3,y,6,54,'#27170d');sc(x+9,y+5,28,44,'#8f1515');sc(x+12,y+8,22,4,'#d0a64a');ctx.fillStyle='#d0a64a';ctx.beginPath();ctx.moveTo(x+16,y+21);ctx.lineTo(x+24,y+14);ctx.lineTo(x+32,y+21);ctx.lineTo(x+24,y+42);ctx.closePath();ctx.fill();}
  function skull(wx,wy){const x=wx-cam.x,y=wy-cam.y;if(x<-40||y<-40||x>C.width+40||y>C.height+40)return;el(x+14,y+14,13,11,'#d3cec1');sc(x+6,y+20,17,10,'#d3cec1');el(x+9,y+13,3,4,'#111');el(x+19,y+13,3,4,'#111');sc(x+13,y+19,3,4,'#111');line(x-4,y+34,x+31,y+23,'#d3cec1',4);line(x-4,y+23,x+31,y+34,'#d3cec1',4);}
  function drawCastleProps(){
    const props={
      town:[['barrel',455,520],['barrel',485,520],['crate',1165,520],['banner',440,285],['banner',1090,285],['pillar',610,495],['pillar',985,495],['barrel',1375,585],['crate',355,545]],
      forest:[['crate',420,520],['barrel',690,555],['pillar',980,520],['skull',1260,610]],
      graveyard:[['skull',430,560],['skull',1120,610],['pillar',620,570],['pillar',1080,570],['banner',780,165]],
      ruins:[['pillar',430,315],['pillar',1180,315],['banner',620,410],['barrel',360,610],['crate',1260,640],['skull',920,720]],
      dungeon:[['pillar',310,320],['pillar',1120,320],['crate',730,520],['barrel',760,520],['skull',1060,670],['banner',580,420]],
      fortress:[['pillar',360,300],['pillar',1320,300],['banner',770,220],['banner',1020,220],['crate',1250,820],['skull',890,675]]
    }[map]||[];
    props.forEach(p=>({barrel,crate,pillar,banner,skull}[p[0]])(p[1],p[2]));
  }

  const oldDrawGroundDetails=drawGroundDetails;
  drawGroundDetails=function(m){
    const p=srTilePalette();
    if(map==='town'){
      srDrawPathRect(250,585,1310,105,p);srDrawPathRect(810,175,130,790,p);srDrawPathRect(420,470,320,95,p);srDrawPathRect(920,465,310,95,p);
      // stone plaza around houses for the castle-courtyard feeling
      srDrawPathRect(330,500,1010,230,p);srDrawPathRect(460,735,620,80,p);
    } else if(map==='forest'||map==='marsh'){
      for(let i=0;i<7;i++)srDrawPathRect(80+i*235,520+Math.sin(i*1.4)*55,210,54,p);
      srDrawPathRect(610,625,570,70,p);
    } else if(map==='graveyard'){
      srDrawPathRect(760,0,210,880,p);srDrawPathRect(260,620,1010,90,p);srDrawPathRect(570,250,610,72,p);
    } else {
      // dungeon/ruins/fortress: full stone-tile corridors, no messy water/rivers.
      srDrawPathRect(210,245,m.w-420,90,p);srDrawPathRect(210,m.h-315,m.w-420,95,p);srDrawPathRect(360,250,90,m.h-560,p);srDrawPathRect(m.w-500,250,90,m.h-560,p);srDrawPathRect(m.w/2-85,180,170,m.h-360,p);
    }
  };

  // obstacle source of truth: no river/water collision; trees/chests/fire stay solid but spawn/doors/exits stay clear.
  srVisibleObstacleRects=function(){
    const m=cur(), out=[];
    try{srDecorationsForMap(m).forEach(o=>out.push(o.hit));}catch(e){}
    (m.chests||[]).forEach(c=>{if(!c.open)out.push({x:c.x+1,y:c.y+5,w:38,h:27,chest:true});});
    const v19=window.DARK_REALM_RPG_V19;
    if(v19){((v19.campfires&&v19.campfires[map])||[]).forEach(f=>out.push({x:f[0]-24,y:f[1]-22,w:48,h:38,fire:true}));}
    return out;
  };
  window.srVisibleObstacleRects=srVisibleObstacleRects;

  // polished sprite renderer: taller knight silhouettes, helmets, cape, weapon differences.
  function weaponDraw(kind,x,y,ang=0,myth=false){
    ctx.save();ctx.translate(x,y);ctx.rotate(ang);
    const glow=myth||['eclipse','gatebreaker','soulfang','shadowblade'].includes(kind);
    if(glow){ctx.save();ctx.globalCompositeOperation='lighter';el(0,20,18,38,kind==='gatebreaker'?'rgba(255,185,40,.16)':'rgba(255,40,65,.18)');ctx.restore();}
    const metal=kind==='gatebreaker'?'#ffd15a':kind==='eclipse'?'#b66cff':kind==='soulfang'?'#ff3151':kind==='shadowblade'?'#c8c4ff':'#e5edf1';
    if(kind==='axe'){line(0,52,0,8,'#6a3f22',5);el(-8,13,12,8,'#dce4e8');el(8,13,12,8,'#dce4e8');}
    else if(kind==='bow'){ctx.strokeStyle='#9c6330';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,28,24,-1.45,1.45);ctx.stroke();line(0,7,0,49,'#e2c987',1.5);}
    else {line(0,54,0,8,metal,6);line(2,49,2,11,'rgba(255,255,255,.75)',1.5);line(-8,48,8,48,'#c5933d',4);line(0,54,0,66,'#6e4327',5);}
    ctx.restore();
  }
  function knight(x,y,o){
    const t=o.anim||0, walk=o.moving?1:0, bob=Math.sin(t*10)*2.3*walk+Math.sin(worldTime*2.6+(x+y)*.01)*.5, step=Math.sin(t*10)*3.5*walk;
    ctx.save();ctx.translate(Math.floor(x-cam.x),Math.floor(y-cam.y+bob));if(o.hit>0)ctx.globalAlpha=.75;
    el(20,66,27,7,'rgba(0,0,0,.38)');
    if(o.aura){ctx.save();ctx.globalCompositeOperation='lighter';el(20,35,36,42,o.aura);ctx.restore();}
    if(o.cape){ctx.fillStyle=o.cape;ctx.beginPath();ctx.moveTo(5,24);ctx.quadraticCurveTo(20,45,3,70);ctx.lineTo(37,70);ctx.quadraticCurveTo(20,45,34,24);ctx.closePath();ctx.fill();sc(31,30,4,32,'rgba(0,0,0,.18)');}
    // legs and boots first
    rr(9-step,47,9,19,4,o.legs||'#25272d');rr(23+step,47,9,19,4,o.legs||'#25272d');el(13-step,68,8,3,'#111');el(27+step,68,8,3,'#111');
    // torso armor with plate highlights
    rr(7,25,27,28,7,'#101112');rr(9,24,23,30,7,o.body||'#8a929a');sc(10,28,21,6,o.trim||'#e4edf2');sc(12,38,17,4,'rgba(255,255,255,.12)');line(20,27,20,53,'rgba(0,0,0,.23)',2);
    rr(2,30,10,23,5,o.sleeve||o.body||'#8a929a');rr(30,30,10,23,5,o.sleeve||o.body||'#8a929a');el(7,54,5,5,o.skin||'#d49b72');el(35,54,5,5,o.skin||'#d49b72');
    // head/helmet from knight ref
    if(o.hood){ctx.fillStyle=o.hair||'#22172a';ctx.beginPath();ctx.arc(20,18,18,Math.PI,0);ctx.lineTo(37,41);ctx.quadraticCurveTo(20,31,3,41);ctx.closePath();ctx.fill();rr(10,11,20,17,6,o.skin||'#d49b72');}
    else if(o.helm){rr(5,2,30,29,8,'#16181b');rr(7,1,26,28,8,o.helmColor||'#b9c2c9');sc(11,11,18,7,'#111318');sc(13,13,12,4,o.skin||'#d49b72');sc(8,3,22,4,'#f5fbff');sc(31,9,4,18,'rgba(0,0,0,.22)');}
    else {el(20,16,15,14,'#120b08');el(20,16,13,12,o.skin||'#d49b72');sc(7,4,26,8,o.hair||'#4a2b1a');sc(8,9,5,13,o.hair||'#4a2b1a');sc(27,9,5,12,o.hair||'#4a2b1a');el(14,16,2.3,3,o.evil?'#ff4545':'#111');el(26,16,2.3,3,o.evil?'#ff4545':'#111');}
    if(o.shield){rr(-9,34,17,27,5,'#111');rr(-7,36,13,23,4,o.shield);line(0,40,0,56,o.shieldTrim||'#d2a34a',2);}
    if(o.staff){line(39,63,39,17,'#6b4226',4);el(39,12,7,7,o.staff);ctx.save();ctx.globalCompositeOperation='lighter';el(39,12,18,18,o.staffGlow||'rgba(175,95,255,.18)');ctx.restore();}
    else if(o.bow)weaponDraw('bow',40,19,0,false);
    else if(o.axe)weaponDraw('axe',40,18,0,false);
    else weaponDraw(o.weapon||'sword',41,15,o.attack?.55+Math.sin(t*15)*.06:0,!!o.mythic);
    ctx.restore();
  }

  drawSprite=function(x,y,type,dir='down',anim=0,hit=0,moving=false,variant=null){
    if(type==='player'){
      const g=player.gear||{}, wid=g.weapon||'sword';
      const mythic=['eclipse','gatebreaker','soulfang','shadowblade'].includes(wid)||Object.values(g).some(id=>items[id]?.set==='Mythic'||items[id]?.set==='Shadow');
      knight(x,y,{anim,hit,moving,skin:'#d49b72',helm:true,helmColor:mythic?'#d7d4e6':'#c3ccd3',body:mythic?'#563044':g.armor==='plate'?'#aab3ba':g.armor?'#778594':'#7d8791',trim:mythic?'#ff3b58':'#f0f6fb',legs:'#25282f',cape:mythic?'rgba(90,8,20,.86)':'rgba(52,18,16,.78)',shield:g.shield?'#6e2424':null,weapon:wid,mythic,aura:mythic?'rgba(255,31,58,.13)':null,attack:(player.attackT||0)>0});
      return;
    }
    if(type==='npc'){
      const st=(variant&&variant.style)||'villager';
      if(st==='board'){ctx.save();ctx.translate(x-cam.x,y-cam.y);rr(1,0,34,54,4,'#241208');rr(5,5,26,43,3,'#74421d');line(9,15,27,15,'#d7b46a',2);line(9,25,24,25,'#d7b46a',2);line(9,35,29,35,'#d7b46a',2);ctx.restore();return;}
      const look={anim,hit,moving:!!(variant&&variant.walking),skin:'#cc9369',body:'#6a5b3a',trim:'#b08c4e',legs:'#30271d',hair:'#4b2b19'};
      Object.assign(look,{
        elder:{body:'#5e5570',trim:'#d8c07b',legs:'#2d2637',staff:'rgb(210,190,115)',staffGlow:'rgba(255,230,125,.16)',helm:true,helmColor:'#d7d0bd'},
        blacksmith:{body:'#684027',trim:'#f0a24a',legs:'#2d2018',axe:true,helm:true,helmColor:'#5a6065'},
        herbalist:{body:'#355d38',trim:'#a8d976',legs:'#213821',hood:true,hair:'#234a27',staff:'rgb(111,210,108)',staffGlow:'rgba(111,210,108,.18)'},
        guard:{body:'#8b949d',trim:'#f1f6fb',legs:'#252a31',shield:'#6e2424',helm:true,helmColor:'#c3ccd3',weapon:'sword'},
        banker:{body:'#755328',trim:'#e3c374',legs:'#382414',helm:false,hair:'#d8b44a',staff:'rgb(255,207,90)',staffGlow:'rgba(255,207,90,.18)'},
        ranger:{body:'#315d34',trim:'#a8763e',legs:'#20391f',hood:true,hair:'#23442b',bow:true},
        hermit:{body:'#4c3d32',trim:'#8d7552',legs:'#2c241f',hood:true,hair:'#d8d0bd',staff:'rgb(196,178,139)'}
      }[st]||{});
      knight(x,y,look);return;
    }
    if(type==='wolf'||type==='pet'){
      ctx.save();ctx.translate(x-cam.x,y-cam.y);if(hit)ctx.globalAlpha=.75;const st=moving?Math.sin(anim*12)*2:0;el(20,55,26,7,'rgba(0,0,0,.36)');rr(3,26,34,21,10,type==='pet'?'#5b493f':'#4b3c36');el(34,20,14,12,type==='pet'?'#5b493f':'#4b3c36');el(29,8,4,9,'#4b3c36');el(40,8,4,9,'#4b3c36');el(30,20,2.4,3,'#ff5353');el(40,20,2.4,3,'#ff5353');rr(8-st,43,6,15,3,'#2b211d');rr(26+st,43,6,15,3,'#2b211d');line(3,31,-8,26,'#8a6d51',4);ctx.restore();return;
    }
    const enemy={
      skel:{skin:'#d7d0b9',helm:false,hair:'#d7d0b9',body:'#c8c0ae',trim:'#8c8672',legs:'#aaa28d',weapon:'sword'},
      brute:{skin:'#8b6448',hood:true,hair:'#5d4b3d',body:'#5a3c31',trim:'#9a7657',legs:'#2b201d',axe:true},
      void:{skin:'#75608b',hood:true,hair:'#251634',body:'#2a183a',trim:'#d69cff',legs:'#160d22',staff:'rgb(212,156,255)',staffGlow:'rgba(204,120,255,.22)',aura:'rgba(204,120,255,.11)',evil:true},
      knight:{skin:'#b99074',helm:true,helmColor:'#9ca5ad',body:'#59616b',trim:'#cfd8df',legs:'#252a31',shield:'#555e69',weapon:'sword'},
      boss:{skin:'#b77a64',helm:true,helmColor:'#b8b0b0',body:'#4d1225',trim:'#ff4f73',legs:'#1e0711',weapon:'soulfang',mythic:true,aura:'rgba(255,40,80,.16)',evil:true}
    }[type]||{skin:'#b77a64',helm:true,helmColor:'#9ca5ad',body:'#4d1225',trim:'#ff4f73',legs:'#1e0711',weapon:'sword',evil:true};
    knight(x,y,Object.assign({anim,hit,moving:true},enemy));
  };
  window.drawSprite=drawSprite;

  const oldDrawWorld=drawWorld;
  drawWorld=function(){
    oldDrawWorld();
    drawCastleProps();
  };
  window.drawWorld=drawWorld;

  // Extra red particles for mythic weapons/armor while equipped.
  const oldUpdate=update;
  update=function(dt){
    oldUpdate(dt);
    const wid=player.gear&&player.gear.weapon;
    const mythic=wid&&['eclipse','gatebreaker','soulfang','shadowblade'].includes(wid);
    if(mythic&&started&&Math.random()<dt*8){particles.push({x:player.x+18+rnd(-10,12),y:player.y+26+rnd(-18,16),vx:rnd(-8,8),vy:rnd(-26,-8),s:rnd(2,4),c:wid==='gatebreaker'?'#ffd15a':'#ff3151',life:rnd(.35,.75)});}
  };
  window.update=update;

  console.log('Dark Realm RPG '+V+' loaded: castle tiles, knight sprites, props, no rivers/water collision, mythic particles.');
})();


/* ============================================================
   v25.5 PLAYER HOUSE TELEPORT + FISHING MARKER FIX
   Fixes:
   - Player House bottom teleport was behind/inside the lower wall, so it glitched.
   - Town <-> Player House spawn points could overlap the portal and bounce/glitch.
   - "Fishing Spot" marker text/ring is removed everywhere.
   ============================================================ */
(function(){
  const V='v25.5 player house teleport + fishing marker fix';

  function srRect(a,b){return a&&b&&a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;}
  function srPlayerRectAt(nx,ny,w=player.w,h=player.h){return {x:nx,y:ny,w,h};}
  function srNow(){return (typeof performance!=='undefined'&&performance.now)?performance.now():Date.now();}

  function srApplyHousePortalFix(){
    if(!maps || !maps.town) return;

    if(!maps.playerHouse){
      maps.playerHouse={
        name:'Player House',w:900,h:760,bg:'#1d120b',
        exits:[],walls:[
          {x:120,y:90,w:680,h:35},{x:120,y:665,w:680,h:35},
          {x:120,y:90,w:35,h:610},{x:765,y:90,w:35,h:610},
          {x:230,y:210,w:180,h:90,house:1},{x:500,y:210,w:190,h:90,house:1}
        ],
        doors:[],npcs:[{id:'housekeeper',name:'Housekeeper Mira',x:455,y:390,role:'house',style:'banker'}],
        spawns:[],chests:[{id:'houseStorage',x:650,y:555,open:false,loot:'potion'}]
      };
    }

    // Remove old/buggy house portals, then add clean portals.
    maps.town.exits = (maps.town.exits||[]).filter(e=>e.to!=='playerHouse');
    maps.town.exits.push({
      id:'town_to_playerHouse_fixed',
      x:680,y:650,w:92,h:42,
      to:'playerHouse',
      tx:455,ty:610
    });

    // The Player House exit must overlap the lower wall so pass() treats it as a doorway,
    // but the spawn point is above it, so entering home does not instantly bounce back.
    maps.playerHouse.exits = (maps.playerHouse.exits||[]).filter(e=>e.to!=='town');
    maps.playerHouse.exits.push({
      id:'playerHouse_to_town_fixed',
      x:382,y:655,w:156,h:105,
      to:'town',
      tx:720,ty:720
    });

    // Visual/logic safety: keep the lower wall but make a doorway gap object through it.
    // This is used by the new pass() below.
    maps.playerHouse._srDoorGaps=[
      {x:382,y:640,w:156,h:130}
    ];
  }

  srApplyHousePortalFix();

  // Remove Fishing Spot rings/text and prevent fishing click checks by emptying the spot table.
  function srRemoveFishing(){
    try{
      if(window.DARK_REALM_RPG_V19){
        window.DARK_REALM_RPG_V19.fishing = {};
        window.DARK_REALM_RPG_V19.water = {};
      }
    }catch(e){}
  }
  srRemoveFishing();

  // Safer pass(): exits/door gaps are real walkable holes through walls.
  const srOldPass = pass;
  pass=function(nx,ny,w=player.w,h=player.h){
    const m=cur(), r=srPlayerRectAt(nx,ny,w,h);
    if(!m || nx<0 || ny<0 || nx+w>m.w || ny+h>m.h) return false;

    const openAreas=[
      ...(m.exits||[]).map(e=>({x:e.x-18,y:e.y-18,w:e.w+36,h:e.h+36})),
      ...(m._srDoorGaps||[]),
      ...(m.doors||[]).filter(d=>d.open).map(d=>({x:d.x-20,y:d.y-20,w:d.w+40,h:d.h+40}))
    ];
    const isOpenArea=openAreas.some(a=>srRect(r,a));

    for(const wall of (m.walls||[])){
      if(srRect(r,wall) && !isOpenArea) return false;
    }
    for(const d of (m.doors||[])){
      if(!d.open && srRect(r,d)) return false;
    }
    for(const o of (window.srVisibleObstacleRects?window.srVisibleObstacleRects():[])){
      // Never let decoration collision cover exits/doorways.
      const obstacleOnOpenArea=openAreas.some(a=>srRect(o,a));
      if(!obstacleOnOpenArea && srRect(r,o)) return false;
    }
    return true;
  };
  window.pass=pass;

  // Wrap changeMap so Player House teleporting cannot bounce/glitch.
  const srOldChangeMap = changeMap;
  changeMap=function(to,x,y){
    srApplyHousePortalFix();
    srRemoveFishing();

    // Correct old calls that still use the buggy spawn locations.
    if(to==='playerHouse'){
      x=455; y=610;
    }
    if(to==='town' && map==='playerHouse'){
      x=720; y=720;
    }

    player._srPortalGraceUntil = srNow()+420;
    srOldChangeMap(to,x,y);

    // If an old save or script places the player on a blocked tile, nudge upward to a safe tile.
    const tries=[
      [player.x,player.y],[player.x,player.y-45],[player.x+48,player.y],
      [player.x-48,player.y],[player.x,player.y-90],[455,610],[720,720]
    ];
    for(const p of tries){
      if(pass(p[0],p[1],player.w,player.h)){player.x=p[0];player.y=p[1];break;}
    }
  };
  window.changeMap=changeMap;

  // Patch update only for portal grace + fishing cleanup. During the first frames after teleport,
  // ignore further exit collision to avoid instant re-entry loops.
  const srOldUpdate255 = update;
  update=function(dt){
    srRemoveFishing();

    // Temporarily move exits away from player only during grace, so the old update loop
    // cannot immediately call changeMap again while the player is spawning.
    const m=cur();
    let savedExits=null;
    if(player._srPortalGraceUntil && srNow()<player._srPortalGraceUntil && m && m.exits){
      savedExits=m.exits;
      m.exits=[];
    }
    try{
      srOldUpdate255(dt);
    }finally{
      if(savedExits) m.exits=savedExits;
    }
  };
  window.update=update;

  // If the player loads an old save already inside the bugged house wall/portal area, move them inside.
  try{
    if(map==='playerHouse' && !pass(player.x,player.y,player.w,player.h)){
      player.x=455; player.y=610;
    }
  }catch(e){}

  console.log('Dark Realm RPG '+V+' loaded: Player House teleport works normally, no fishing spot text/rings.');
})();



/* ============================================================
   v25.6 HAND-HELD WEAPON ATTACHMENT FIX
   Fixes the visual problem where swords/axes/staves float next to units.
   Weapons are now anchored to the character's right-hand grip, with
   a small fist drawn over the handle so it looks held.
   ============================================================ */
(function(){
  const V='v25.6 hand-held weapons';

  function sc(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function rr(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.fill();}
  function el(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
  function line(x1,y1,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}

  function drawHeldWeapon(kind, handX, handY, opts={}){
    const attacking=!!opts.attack;
    const myth=!!opts.mythic || ['eclipse','gatebreaker','soulfang','shadowblade'].includes(kind);
    const a=(attacking ? 0.95 + Math.sin(worldTime*22)*0.12 : 0.55 + Math.sin(worldTime*2.5)*0.025); // v25.7: flipped outward so blade points in front/outside, not into the torso
    ctx.save();
    ctx.translate(handX,handY);
    ctx.rotate(a);

    const red = kind==='soulfang' || (myth && kind!=='gatebreaker' && kind!=='eclipse' && kind!=='shadowblade');
    const metal = kind==='gatebreaker' ? '#ffd45d' : kind==='eclipse' ? '#b66cff' : kind==='soulfang' ? '#ff3148' : kind==='shadowblade' ? '#d7d2ff' : '#e7eef2';

    if(myth){
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      el(7,-21,18,33, kind==='gatebreaker' ? 'rgba(255,196,55,.20)' : red ? 'rgba(255,38,64,.23)' : 'rgba(178,96,255,.20)');
      ctx.restore();
      for(let i=0;i<3;i++){
        const px=5+Math.sin(worldTime*4+i)*12, py=-16-i*9+Math.cos(worldTime*5+i)*4;
        sc(px,py,2,2, kind==='gatebreaker' ? '#ffd45d' : red ? '#ff3148' : '#b66cff');
      }
    }

    if(kind==='axe'){
      line(0,8,0,-32,'#6b4226',5);
      el(-8,-28,12,9,'#dce5ea'); el(8,-28,12,9,'#dce5ea');
      sc(-2,-35,4,10,'#f7fbff');
      line(-6,-20,6,-20,'#9a6a34',3);
    }else if(kind==='bow'){
      ctx.strokeStyle='#9b6231'; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(2,-12,25,-1.55,1.55); ctx.stroke();
      line(2,-37,2,13,'#ecd095',1.4);
      line(-8,-13,21,-13,'#d8c08a',2);
      sc(20,-15,8,4,'#dfe9ed');
    }else if(kind==='staff'){
      line(0,13,0,-39,'#6b4226',5);
      el(0,-44,8,8, opts.staffColor || '#b66cff');
      ctx.save(); ctx.globalCompositeOperation='lighter'; el(0,-44,19,19, opts.staffGlow || 'rgba(182,108,255,.22)'); ctx.restore();
    }else{
      // Sword/greatsword: handle starts exactly in the palm, blade goes outward/up.
      line(0,9,0,-36,metal,6);
      line(2,5,2,-34,'rgba(255,255,255,.72)',1.5);
      line(-9,5,9,5,'#c8933d',4);
      line(0,10,0,19,'#6e4327',5);
      if(kind==='gatebreaker'){ line(-4,-10,4,-18,'rgba(255,255,180,.8)',2); }
      if(kind==='soulfang'){ line(-4,-14,5,-24,'rgba(255,150,150,.9)',2); }
    }
    ctx.restore();
  }

  function knightHeld(x,y,o){
    const t=o.anim||0, walk=o.moving?1:0, bob=Math.sin(t*10)*2.3*walk+Math.sin(worldTime*2.6+(x+y)*.01)*.5, step=Math.sin(t*10)*3.5*walk;
    ctx.save();
    ctx.translate(Math.floor(x-cam.x),Math.floor(y-cam.y+bob));
    if(o.hit>0)ctx.globalAlpha=.75;

    el(20,66,27,7,'rgba(0,0,0,.38)');
    if(o.aura){ctx.save();ctx.globalCompositeOperation='lighter';el(20,35,36,42,o.aura);ctx.restore();}
    if(o.cape){
      ctx.fillStyle=o.cape;ctx.beginPath();ctx.moveTo(5,24);ctx.quadraticCurveTo(20,45,3,70);ctx.lineTo(37,70);ctx.quadraticCurveTo(20,45,34,24);ctx.closePath();ctx.fill();
      sc(31,30,4,32,'rgba(0,0,0,.18)');
    }

    // Legs
    rr(9-step,47,9,19,4,o.legs||'#25272d'); rr(23+step,47,9,19,4,o.legs||'#25272d');
    el(13-step,68,8,3,'#111'); el(27+step,68,8,3,'#111');

    // Back/right arm and weapon are drawn before the palm overlay.
    rr(30,30,10,23,5,o.sleeve||o.body||'#8a929a');
    const handX=35, handY=54;
    if(o.staff) drawHeldWeapon('staff',handX,handY,{attack:o.attack,mythic:o.mythic,staffColor:o.staff,staffGlow:o.staffGlow});
    else if(o.bow) drawHeldWeapon('bow',handX,handY,{attack:o.attack,mythic:o.mythic});
    else if(o.axe) drawHeldWeapon('axe',handX,handY,{attack:o.attack,mythic:o.mythic});
    else drawHeldWeapon(o.weapon||'sword',handX,handY,{attack:o.attack,mythic:o.mythic});

    // Torso
    rr(7,25,27,28,7,'#101112'); rr(9,24,23,30,7,o.body||'#8a929a');
    sc(10,28,21,6,o.trim||'#e4edf2'); sc(12,38,17,4,'rgba(255,255,255,.12)'); line(20,27,20,53,'rgba(0,0,0,.23)',2);

    // Front/left arm and shield.
    rr(2,30,10,23,5,o.sleeve||o.body||'#8a929a');
    el(7,54,5,5,o.skin||'#d49b72');
    if(o.shield){rr(-9,34,17,27,5,'#111'); rr(-7,36,13,23,4,o.shield); line(0,40,0,56,o.shieldTrim||'#d2a34a',2);}

    // Palm overlay: this is the important fix. It covers the weapon handle,
    // so the weapon appears gripped instead of floating.
    el(handX,handY,5.5,5.5,o.skin||'#d49b72');
    sc(handX-2,handY-5,4,10,'rgba(70,35,20,.28)');

    // Head / helmet.
    if(o.hood){
      ctx.fillStyle=o.hair||'#22172a';ctx.beginPath();ctx.arc(20,18,18,Math.PI,0);ctx.lineTo(37,41);ctx.quadraticCurveTo(20,31,3,41);ctx.closePath();ctx.fill();
      rr(10,11,20,17,6,o.skin||'#d49b72');
    }else if(o.helm){
      rr(5,2,30,29,8,'#16181b'); rr(7,1,26,28,8,o.helmColor||'#b9c2c9');
      sc(11,11,18,7,'#111318'); sc(13,13,12,4,o.skin||'#d49b72'); sc(8,3,22,4,'#f5fbff'); sc(31,9,4,18,'rgba(0,0,0,.22)');
    }else{
      el(20,16,15,14,'#120b08'); el(20,16,13,12,o.skin||'#d49b72');
      sc(7,4,26,8,o.hair||'#4a2b1a'); sc(8,9,5,13,o.hair||'#4a2b1a'); sc(27,9,5,12,o.hair||'#4a2b1a');
      el(14,16,2.3,3,o.evil?'#ff4545':'#111'); el(26,16,2.3,3,o.evil?'#ff4545':'#111');
    }
    ctx.restore();
  }

  drawSprite=function(x,y,type,dir='down',anim=0,hit=0,moving=false,variant=null){
    if(type==='player'){
      const g=player.gear||{}, wid=g.weapon||'sword';
      const mythic=['eclipse','gatebreaker','soulfang','shadowblade'].includes(wid)||Object.values(g).some(id=>items[id]?.set==='Mythic'||items[id]?.set==='Shadow');
      knightHeld(x,y,{anim,hit,moving,skin:'#d49b72',helm:true,helmColor:mythic?'#d7d4e6':'#c3ccd3',body:mythic?'#563044':g.armor==='plate'?'#aab3ba':g.armor?'#778594':'#7d8791',trim:mythic?'#ff3b58':'#f0f6fb',legs:'#25282f',cape:mythic?'rgba(90,8,20,.86)':'rgba(52,18,16,.78)',shield:g.shield?'#6e2424':null,weapon:wid,mythic,aura:mythic?'rgba(255,31,58,.13)':null,attack:(player.attackT||0)>0});
      return;
    }
    if(type==='npc'){
      const st=(variant&&variant.style)||'villager';
      if(st==='board'){ctx.save();ctx.translate(x-cam.x,y-cam.y);rr(1,0,34,54,4,'#241208');rr(5,5,26,43,3,'#74421d');line(9,15,27,15,'#d7b46a',2);line(9,25,24,25,'#d7b46a',2);line(9,35,29,35,'#d7b46a',2);ctx.restore();return;}
      const look={anim,hit,moving:!!(variant&&variant.walking),skin:'#cc9369',body:'#6a5b3a',trim:'#b08c4e',legs:'#30271d',hair:'#4b2b19'};
      Object.assign(look,{
        elder:{body:'#5e5570',trim:'#d8c07b',legs:'#2d2637',staff:'rgb(210,190,115)',staffGlow:'rgba(255,230,125,.16)',helm:true,helmColor:'#d7d0bd'},
        blacksmith:{body:'#684027',trim:'#f0a24a',legs:'#2d2018',axe:true,helm:true,helmColor:'#5a6065'},
        herbalist:{body:'#355d38',trim:'#a8d976',legs:'#213821',hood:true,hair:'#234a27',staff:'rgb(111,210,108)',staffGlow:'rgba(111,210,108,.18)'},
        guard:{body:'#8b949d',trim:'#f1f6fb',legs:'#252a31',shield:'#6e2424',helm:true,helmColor:'#c3ccd3',weapon:'sword'},
        banker:{body:'#755328',trim:'#e3c374',legs:'#382414',helm:false,hair:'#d8b44a',staff:'rgb(255,207,90)',staffGlow:'rgba(255,207,90,.18)'},
        ranger:{body:'#315d34',trim:'#a8763e',legs:'#20391f',hood:true,hair:'#23442b',bow:true},
        hermit:{body:'#4c3d32',trim:'#8d7552',legs:'#2c241f',hood:true,hair:'#d8d0bd',staff:'rgb(196,178,139)'}
      }[st]||{});
      knightHeld(x,y,look);return;
    }
    if(type==='wolf'||type==='pet'){
      ctx.save();ctx.translate(x-cam.x,y-cam.y);if(hit)ctx.globalAlpha=.75;const stp=moving?Math.sin(anim*12)*2:0;el(20,55,26,7,'rgba(0,0,0,.36)');rr(3,26,34,21,10,type==='pet'?'#5b493f':'#4b3c36');el(34,20,14,12,type==='pet'?'#5b493f':'#4b3c36');el(29,8,4,9,'#4b3c36');el(40,8,4,9,'#4b3c36');el(30,20,2.4,3,'#ff5353');el(40,20,2.4,3,'#ff5353');rr(8-stp,43,6,15,3,'#2b211d');rr(26+stp,43,6,15,3,'#2b211d');line(3,31,-8,26,'#8a6d51',4);ctx.restore();return;
    }
    const enemy={
      skel:{skin:'#d7d0b9',helm:false,hair:'#d7d0b9',body:'#c8c0ae',trim:'#8c8672',legs:'#aaa28d',weapon:'sword'},
      brute:{skin:'#8b6448',hood:true,hair:'#5d4b3d',body:'#5a3c31',trim:'#9a7657',legs:'#2b201d',axe:true},
      void:{skin:'#75608b',hood:true,hair:'#251634',body:'#2a183a',trim:'#d69cff',legs:'#160d22',staff:'rgb(212,156,255)',staffGlow:'rgba(204,120,255,.22)',aura:'rgba(204,120,255,.11)',evil:true},
      knight:{skin:'#b99074',helm:true,helmColor:'#9ca5ad',body:'#59616b',trim:'#cfd8df',legs:'#252a31',shield:'#555e69',weapon:'sword'},
      boss:{skin:'#b77a64',helm:true,helmColor:'#b8b0b0',body:'#4d1225',trim:'#ff4f73',legs:'#1e0711',weapon:'soulfang',mythic:true,aura:'rgba(255,40,80,.16)',evil:true}
    }[type]||{skin:'#b77a64',helm:true,helmColor:'#9ca5ad',body:'#4d1225',trim:'#ff4f73',legs:'#1e0711',weapon:'sword',evil:true};
    knightHeld(x,y,Object.assign({anim,hit,moving:true},enemy));
  };
  window.drawSprite=drawSprite;

  console.log('Dark Realm RPG '+V+' loaded: weapons are anchored inside character hands.');
  console.log('Dark Realm RPG v25.7 loaded: weapon angle flipped outward so swords point forward instead of inside the character.');
})();


// ---------- v26 Dark Realm RPG: delete saves + scrolling inventory preview + sell/drop items ----------
(function(){
  'use strict';

  const DR_SLOT_PREFIX = 'darkrealm_v17_slot_';
  const LEGACY_SLOT_PREFIX = 'shadowreign_v17_slot_';

  function drSlotKey(slot){ return DR_SLOT_PREFIX + slot; }
  function legacySlotKey(slot){ return LEGACY_SLOT_PREFIX + slot; }
  function drHasSave(slot){
    return !!(localStorage.getItem(drSlotKey(slot)) || localStorage.getItem(legacySlotKey(slot)));
  }
  function drMigrateSlot(slot){
    const oldData = localStorage.getItem(legacySlotKey(slot));
    if(oldData && !localStorage.getItem(drSlotKey(slot))) localStorage.setItem(drSlotKey(slot), oldData);
  }
  [1,2,3].forEach(drMigrateSlot);

  window.deleteSaveSlot = function(slot){
    if(!confirm('Delete Save Slot '+slot+'? This cannot be undone.')) return;
    localStorage.removeItem(drSlotKey(slot));
    localStorage.removeItem(legacySlotKey(slot));
    // also remove old single save if slot 1 was used in older builds
    if(slot===1){
      localStorage.removeItem('darkrealm_v14_rpg_depth_save');
      localStorage.removeItem('shadowreign_v14_rpg_depth_save');
      localStorage.removeItem('darkrealm_v16_all_in_save');
      localStorage.removeItem('shadowreign_v16_all_in_save');
    }
    toast('Save Slot '+slot+' deleted');
    if(UI.start && UI.start.style.display !== 'none') renderDarkRealmStartMenu();
    if(UI.win && !UI.win.classList.contains('hidden')) renderSaveSlots();
  };

  window.renderDarkRealmStartMenu = function(){
    if(!UI.start) return;
    const panel = UI.start.querySelector('.heroPanel');
    if(!panel) return;
    panel.innerHTML = `<h1>DARK REALM RPG</h1>
      <p>Castle Knight Remaster</p>
      <div class="startMenuGrid">
        ${[1,2,3].map(s=>`<div class="saveCard">
          <b>Save Slot ${s}</b><br>
          <small>${drHasSave(s)?'Saved adventure found':'Empty slot'}</small><br>
          <button onclick="startGameSlot(${s}, false)">New Game</button>
          <button ${drHasSave(s)?'':'disabled'} onclick="startGameSlot(${s}, true)">Continue</button>
          <button class="dangerBtn" ${drHasSave(s)?'':'disabled'} onclick="deleteSaveSlot(${s})">Delete</button>
        </div>`).join('')}
      </div>
      <button onclick="openStartSettings()">Settings</button>
      <small>ZQSD / arrow keys move · click attack/door/chest · E talk · I inventory · C gear · K skills · J quests · M map</small>`;
  };

  // Re-render the start menu once every older patch finished overwriting it.
  setTimeout(renderDarkRealmStartMenu, 0);
  setTimeout(renderDarkRealmStartMenu, 250);

  window.renderSaveSlots = function(){
    UI.win.classList.remove('hidden');
    UI.win.innerHTML = `<h2>Save Slots</h2>
      <p>Choose a slot, save your current game, load an old game, or delete a full slot to start over.</p>
      <div class="menuGrid">
      ${[1,2,3].map(s=>`<button class="smallBtn" onclick="setActiveSaveSlot && setActiveSaveSlot(${s})">Use Slot ${s}<br><small>${drHasSave(s)?'Has save':'Empty'}</small></button>
      <button class="smallBtn" ${drHasSave(s)?'':'disabled'} onclick="loadSaveSlot && loadSaveSlot(${s})">Load Slot ${s}</button>
      <button class="smallBtn dangerBtn" ${drHasSave(s)?'':'disabled'} onclick="deleteSaveSlot(${s})">Delete Slot ${s}</button>`).join('')}
      </div>
      <button onclick="save()">Save Current Slot</button>
      <button onclick="closeWin()">Close</button>`;
  };

  function idOf(raw){
    try { return (typeof itemId === 'function') ? itemId(raw) : (typeof srItemId === 'function' ? srItemId(raw) : String(raw)); }
    catch(e){ return String(raw); }
  }
  function getIt(id){
    try { return (typeof getItem === 'function') ? getItem(id) : ((typeof srItem === 'function') ? srItem(id) : (items[id] || {id,name:id,type:'item',value:0})); }
    catch(e){ return items[id] || {id,name:id,type:'item',value:0}; }
  }
  function esc(s){
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function stat(it){
    try { return statLine(it); }
    catch(e){ return (it.type||'item')+(it.dmg?' · dmg '+it.dmg:'')+(it.armor?' · armor '+it.armor:'')+(it.value?' · value '+it.value:''); }
  }
  function isEquipped(id){
    return player.gear && Object.values(player.gear).includes(id);
  }
  function protectedItem(id,it){
    return it.type === 'key' || id === 'horsetoken' || id === 'dragonkey' || id === 'shadowseal' || id === 'oldgatekey';
  }
  window.dropItem = function(id){
    const it = getIt(id);
    if(protectedItem(id,it)) return toast('This important item cannot be dropped.');
    if(isEquipped(id)) return toast('Unequip this item before dropping it.');
    const idx = (player.inv||[]).findIndex(x=>idOf(x)===id);
    if(idx < 0) return toast('Item not found.');
    player.inv.splice(idx,1);
    toast('Dropped '+(it.name||id));
    renderInventory();
  };
  window.sellItem = function(id){
    const it = getIt(id);
    if(protectedItem(id,it)) return toast('This important item cannot be sold.');
    if(isEquipped(id)) return toast('Unequip this item before selling it.');
    const idx = (player.inv||[]).findIndex(x=>idOf(x)===id);
    if(idx < 0) return toast('Item not found.');
    const price = Math.max(1, Math.floor((it.value||10) * 0.55));
    player.inv.splice(idx,1);
    player.gold = (player.gold||0) + price;
    updateUI();
    toast('Sold '+(it.name||id)+' for '+price+' gold');
    renderInventory();
  };

  const oldPreview = window.previewItem || (typeof previewItem !== 'undefined' ? previewItem : null);

  window.renderInventory = renderInventory = function(){
    UI.win.classList.remove('hidden');
    const counts = {};
    (player.inv||[]).forEach(raw=>{ const id=idOf(raw); counts[id]=(counts[id]||0)+1; });
    const ids = Object.keys(counts);
    const first = ids[0] || null;
    const rows = ids.map(id=>{
      const it = getIt(id), rarity = it.rarity || 'common';
      const keep = protectedItem(id,it) || it.type === 'material' || it.type === 'misc';
      const action = id==='horsetoken' || it.type==='potion' ? 'Use' : keep ? 'Keep' : 'Equip';
      const sellPrice = Math.max(1, Math.floor((it.value||10) * 0.55));
      return `<div class="item previewItem" onclick="previewItem('${esc(id)}')">
        <span class="${esc(rarity)}">${esc(it.name||id)} x${counts[id]}<br><small>${esc(stat(it))}</small></span>
        <div class="itemActions">
          <button onclick="event.stopPropagation();useItem('${esc(id)}')" ${keep?'disabled':''}>${action}</button>
          <button onclick="event.stopPropagation();sellItem('${esc(id)}')" ${protectedItem(id,it)?'disabled':''}>Sell ${sellPrice}g</button>
          <button onclick="event.stopPropagation();dropItem('${esc(id)}')" ${protectedItem(id,it)?'disabled':''}>Drop</button>
        </div>
      </div>`;
    }).join('');

    // The preview is now INSIDE the same scrolling inventory content, so it scrolls together with the items.
    UI.win.innerHTML = `<h2>Inventory</h2>
      <p class="hintLine">Click an item to preview it. Items can now be equipped/used, sold for gold, or dropped.</p>
      <div class="inventoryScrollTogether">
        <div id="itemPreview" class="inventoryPreviewInline"></div>
        <div class="inventoryListInline">${rows || '<div class="slot">Your inventory is empty.</div>'}</div>
      </div>
      <button onclick="closeWin()">Close</button>`;
    if(first) setTimeout(()=>previewItem(first),0);
    else document.getElementById('itemPreview').innerHTML='<small>No item selected</small>';
  };

  window.previewItem = previewItem = function(id){
    const box = document.getElementById('itemPreview');
    if(!box) return;
    const it = getIt(id); if(!it) return;
    const rarity = it.rarity || 'common';
    const sellPrice = Math.max(1, Math.floor((it.value||10) * 0.55));
    box.innerHTML = `<div class="previewTitle"><b class="${esc(rarity)}">${esc(it.name||id)}</b><small>${esc(stat(it))}</small></div>
      <canvas id="itemPreviewCanvas" width="132" height="112"></canvas>
      <div class="hintLine">${it.type==='weapon'?'Weapon preview':it.type==='armor'?'Armor preview':'Item preview'} · Sell value: ${sellPrice} gold</div>`;
    if(oldPreview){
      // Let the existing art renderer draw into our canvas when possible.
      try { oldPreview(id); } catch(e) {}
    }
    const cv=document.getElementById('itemPreviewCanvas');
    if(!cv) return;
    const g=cv.getContext('2d'); g.imageSmoothingEnabled=false;
    // If older preview did not draw enough, draw a fallback icon.
    const pixels = g.getImageData(0,0,cv.width,cv.height).data;
    let nonEmpty=0; for(let i=3;i<pixels.length;i+=4){ if(pixels[i]){ nonEmpty++; if(nonEmpty>20)break; } }
    if(nonEmpty<=20){
      g.clearRect(0,0,cv.width,cv.height);
      const c=(typeof itemPreviewColors==='function')?itemPreviewColors(id):['#b9b4a1','#6b3e22','#fff0b4'];
      g.fillStyle='rgba(0,0,0,.28)';g.fillRect(20,88,92,9);
      if(it.type==='weapon'){
        g.save();g.translate(66,58);g.rotate(-0.75);g.fillStyle=c[1];g.fillRect(-9,25,18,9);g.fillStyle=c[0];g.fillRect(-4,-43,9,68);g.fillStyle=c[2];g.fillRect(-8,-48,16,9);g.restore();
      }else if(it.type==='armor'){
        g.fillStyle=c[1];g.fillRect(48,28,37,50);g.fillStyle=c[0];g.fillRect(42,35,11,35);g.fillRect(79,35,11,35);g.fillStyle=c[2];g.fillRect(52,33,29,4);g.fillRect(54,49,24,4);
      }else{
        g.fillStyle=c[0];g.fillRect(54,34,27,41);g.fillStyle=c[2];g.fillRect(58,27,18,9);g.strokeStyle=c[1];g.lineWidth=3;g.strokeRect(54,34,27,41);
      }
    }
  };

  // Update browser title and any leftover menu title.
  document.title = 'Dark Realm RPG';
  const h1 = UI.start && UI.start.querySelector('h1');
  if(h1) h1.textContent = 'DARK REALM RPG';

  console.log('Dark Realm RPG v26 loaded: save deletion, renamed game, inventory scroll preview, sell/drop items.');
})();
