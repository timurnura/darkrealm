/* Shadowreign v24.4 FINAL AUDIO HOTFIX
   Loaded AFTER game.js, so older stacked patches cannot override it again.
   Fixes:
   - Unlocks WebAudio + HTMLAudio on the first real user click/key.
   - Rebuilds all SFX players after game.js is finished loading.
   - Keeps music alive even when older update/changeMap patches try to pause/swap it.
   - Adds guaranteed procedural fallback SFX/music so the game is never fully silent. */
(function(){
  if(window.__shadowreignV244FinalAudioHotfix)return;
  window.__shadowreignV244FinalAudioHotfix=true;

  const MUSIC_SRC='assets/audio/background.mp3';
  const SFX=['hit','crit','death','levelup','quest','gold','chest','door','potion','shop','gate','boss','footstep','npcstep','monster_attack','skeleton_attack','wolf_attack','brute_attack','void_attack','boss_roar','inventory_hover','ui_click','menu_open','save','death_skel','death_wolf','death_brute','death_void'];
  let unlocked=false;
  let heartbeatTimer=null;
  let fallbackMusic=null;

  function showStatus(txt){
    try{
      let el=document.getElementById('audioStatus244');
      if(!el){
        el=document.createElement('div');
        el.id='audioStatus244';
        el.style.cssText='position:fixed;right:14px;bottom:14px;z-index:99999;padding:9px 12px;border:1px solid rgba(255,213,120,.45);border-radius:12px;background:rgba(10,8,18,.82);color:#ffe6a6;font:12px Georgia,serif;box-shadow:0 0 20px rgba(0,0,0,.45);pointer-events:none;opacity:.95';
        document.body.appendChild(el);
      }
      el.textContent=txt;
      clearTimeout(el._t);
      el._t=setTimeout(()=>{el.style.opacity='.35';},2600);
    }catch(e){}
  }

  function toastSafe(t){try{ if(typeof toast==='function')toast(t); else showStatus(t); }catch(e){showStatus(t);}}

  function ctx(){
    try{
      if(!window.audio)return null;
      if(!audio.ctx)audio.ctx=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.ctx.state==='suspended')audio.ctx.resume().catch(()=>{});
      return audio.ctx;
    }catch(e){return null;}
  }

  function beep(f=440,d=.07,type='triangle',v=.08){
    const c=ctx(); if(!c)return;
    try{
      const o=c.createOscillator(), g=c.createGain();
      o.type=type; o.frequency.value=f;
      g.gain.setValueAtTime(Math.max(.001,v*(audio.sfxVol||.85)),c.currentTime);
      g.gain.exponentialRampToValueAtTime(.001,c.currentTime+d);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+d);
    }catch(e){}
  }

  function proceduralMusic(on){
    const c=ctx(); if(!c)return;
    if(!on){
      if(fallbackMusic){try{fallbackMusic.gain.gain.exponentialRampToValueAtTime(.001,c.currentTime+.25); fallbackMusic.oscs.forEach(o=>o.stop(c.currentTime+.3));}catch(e){} fallbackMusic=null;}
      return;
    }
    if(fallbackMusic)return;
    try{
      const gain=c.createGain();
      gain.gain.value=0.018*(audio.musicVol||.82);
      gain.connect(c.destination);
      const freqs=[82.41,123.47,164.81];
      const oscs=freqs.map((f,i)=>{const o=c.createOscillator(); o.type=i===0?'sine':'triangle'; o.frequency.value=f; o.connect(gain); o.start(); return o;});
      fallbackMusic={gain,oscs};
    }catch(e){}
  }

  function makePlayer(src,vol,loop){
    const a=new Audio(src);
    a.preload='auto'; a.loop=!!loop; a.muted=false; a.volume=vol;
    a.setAttribute('playsinline','');
    return a;
  }

  function rebuildPlayers(){
    if(!window.audio)return;
    try{
      audio.musicVol=Number.isFinite(audio.musicVol)?Math.max(.35,audio.musicVol):.82;
      audio.sfxVol=Number.isFinite(audio.sfxVol)?Math.max(.35,audio.sfxVol):.85;
      if(!audio.music || !String(audio.music.currentSrc||audio.music.src||audio.music.getAttribute('src')||'').includes('background.mp3')){
        try{ if(audio.music)audio.music.pause(); }catch(e){}
        audio.music=makePlayer(MUSIC_SRC,audio.musicVol,true);
      }
      audio.music.loop=true; audio.music.muted=false; audio.music.volume=audio.musicVol;
      if(audio.ambient){try{audio.ambient.pause(); audio.ambient.currentTime=0;}catch(e){} audio.ambient=null;}
      audio.ambientMap=null;
      if(!audio.sounds)audio.sounds={};
      SFX.forEach(n=>{ if(!audio.sounds[n] || !audio.sounds[n].src) audio.sounds[n]=makePlayer('assets/audio/'+n+'.wav',audio.sfxVol,false); });
      if(!audio.swing || !audio.swing.src)audio.swing=makePlayer('assets/audio/swing.wav',audio.sfxVol,false);
    }catch(e){console.warn('v24.4 audio rebuild failed',e);}
  }

  function playMusic(showHint){
    rebuildPlayers(); const c=ctx(); unlocked=!!c;
    try{
      audio.music.muted=false; audio.music.volume=audio.musicVol||.82;
      const p=audio.music.play();
      if(p&&p.then)p.then(()=>{proceduralMusic(false); showStatus('Audio ON: music + SFX');}).catch(()=>{proceduralMusic(true); if(showHint)toastSafe('Audio unlocked with fallback music. Check browser/site volume if MP3 is silent.'); showStatus('Audio fallback ON');});
      else {proceduralMusic(false); showStatus('Audio ON: music + SFX');}
    }catch(e){proceduralMusic(true); if(showHint)toastSafe('Audio fallback started'); showStatus('Audio fallback ON');}
  }

  function playFile(name,volMul){
    rebuildPlayers(); ctx();
    const a=name==='swing'?audio.swing:audio.sounds[name];
    if(!a){beep(420,.055,'triangle',.09);return;}
    try{
      a.pause(); a.currentTime=0; a.muted=false; a.volume=(audio.sfxVol||.85)*(volMul||1);
      const p=a.play(); if(p&&p.catch)p.catch(()=>beep(name==='footstep'?170:420,.045,'triangle',.08));
    }catch(e){beep(name==='footstep'?170:420,.045,'triangle',.08);}
  }

  function installOverrides(){
    if(!window.audio)return;
    rebuildPlayers();
    audio.start=function(){ ctx(); rebuildPlayers(); unlocked=true; playMusic(true); beep(523,.05,'triangle',.055); };
    audio.play=function(name){ playFile(name,1); };
    audio.playSwing=function(){ playFile('swing',1); beep(260,.035,'square',.07); };
    audio.playFootstep=function(name='footstep'){ playFile(name,.42); };
    audio.playAmbient=function(){ if(audio.ambient){try{audio.ambient.pause();audio.ambient.currentTime=0;}catch(e){}} audio.ambient=null; audio.ambientMap=null; if(window.started)playMusic(false); };
    audio.setMusicVolume=function(v){ audio.musicVol=Math.max(0,Math.min(1,Number(v)||0)); if(audio.music)audio.music.volume=audio.musicVol; if(fallbackMusic)fallbackMusic.gain.gain.value=.018*audio.musicVol; };
    audio.setSfxVolume=function(v){ audio.sfxVol=Math.max(0,Math.min(1,Number(v)||0)); if(audio.swing)audio.swing.volume=audio.sfxVol; Object.values(audio.sounds||{}).forEach(a=>{try{a.volume=audio.sfxVol;}catch(e){}}); };
    audio.setVolume=function(v){audio.setMusicVolume(v);audio.setSfxVolume(v);};
    audio.beep=beep;
  }

  function unlockFromGesture(){
    ctx(); rebuildPlayers(); unlocked=true;
    // A tiny sound on the actual gesture proves the browser unlocked audio.
    beep(660,.035,'triangle',.045);
    if(window.started || (typeof started!=='undefined' && started)) playMusic(false);
  }

  ['pointerdown','mousedown','touchstart','keydown','click'].forEach(ev=>{
    window.addEventListener(ev,unlockFromGesture,{capture:true,passive:true});
  });

  const boot=setInterval(()=>{installOverrides();},300);
  setTimeout(()=>clearInterval(boot),5000);

  // Keep music alive. Older patches still run every update, so this reasserts the final state.
  heartbeatTimer=setInterval(()=>{
    installOverrides();
    try{ if((window.started || (typeof started!=='undefined' && started)) && unlocked){ if(audio.music && audio.music.paused)playMusic(false); } }catch(e){}
  },1200);

  window.shadowreignForceAudio=function(){ installOverrides(); ctx(); unlocked=true; playMusic(true); beep(880,.08,'triangle',.08); toastSafe('Music + SFX forced on'); };

  // Add a visible button on the start screen and settings windows.
  function addAudioButton(){
    try{
      const panel=document.querySelector('#startOverlay .heroPanel');
      if(panel && !document.getElementById('forceAudio244')){
        const b=document.createElement('button'); b.id='forceAudio244'; b.textContent='🔊 Fix / Test Audio';
        b.onclick=function(e){e.preventDefault(); e.stopPropagation(); window.shadowreignForceAudio();};
        panel.appendChild(document.createElement('br')); panel.appendChild(b);
      }
    }catch(e){}
  }
  setInterval(addAudioButton,800); addAudioButton();

  installOverrides();
  showStatus('Audio hotfix v24.4 loaded — click once to unlock');
  console.log('Shadowreign v24.4 FINAL audio hotfix loaded after game.js.');
})();
