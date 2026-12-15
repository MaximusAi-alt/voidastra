(() => {
  const movie = document.querySelector('#movie');
  const start = document.querySelector('#start');
  const status = document.querySelector('#status');
  const label = document.querySelector('#edition-label');
  const recovery = document.querySelector('#film-recovery');
  const retry = document.querySelector('#retry-film');
  const smaller=document.querySelector('#switch-small');
  smaller.addEventListener('click',()=>{
    if(!failed||selected!=='finished')return;
    change('mobile');
  });
  const readFailed = document.querySelector('#read-failed');
  const choices = [...document.querySelectorAll('[data-version]')];
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const selector = document.querySelector('.quality select');
  selector.parentElement.hidden = false;
  label.querySelector('.static-res').hidden = true;
  const versions = {
    uhd: {src:'Ringfall-4K.mp4?v=sunward1', title:'Sunward', quality:'4K UHD'},
    finished: {src:'Ringfall-1080p.mp4?v=sunward1', title:'Sunward', quality:'1080P'},
    mobile: {src:'Ringfall-720p.mp4?v=sunward1', title:'Sunward', quality:'720p'},
    tight: {src:'Ringfall-Tight-480p.mp4?v=sunward1', title:'Current', quality:'480P'}
  };
  let preferred='finished', selected = 'finished', pending = null, sequence = 0;
  let failed = false, chapterAt = 0;
  const flight=document.querySelector('#four');
  // A restored film receives focus before native touch controls appear.
  // Leave keyboard handling to the browser after tabbing or tapping into them.
  let cueKeys=false,wasPaused=null;
  for(const ev of ['pointerdown','focusout'])document.addEventListener(ev,()=>{cueKeys=false;wasPaused=null});
  movie.addEventListener('keydown',e=>{
    if(e.key==='Tab')cueKeys=false;
    if(!cueKeys||e.key!==' '||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
    e.preventDefault();
    if(!e.repeat)wasPaused=movie.paused;
  });
  movie.addEventListener('keyup',e=>{
    if(!cueKeys||e.key!==' '||wasPaused===null)return;
    const previous=wasPaused;wasPaused=null;
    // Chrome toggles the native control on keyup. Only supply a missing toggle.
    if(failed||previous!==movie.paused)return;
    e.preventDefault();
    if(pending)pending.running=!pending.running;
    else if(movie.paused)play();
    else movie.pause();
  });
  flight.addEventListener('click',e=>{
    if(!primary(e))return;
    const cue=leaveFilm();
    const token=cue?.token || '#rf=0.'+selected+'.'+Number(movie.muted);
    flight.search='?cue='+encodeURIComponent(token.slice(4));
  });
  document.querySelector('.version-buttons').hidden = false;
  function overlay(visible){
    const ended = visible && movie.ended;
    movie.parentElement.classList.toggle('finished',ended);
    document.querySelector('#after-film').hidden = !ended;
    document.querySelector('#play-action').textContent = ended ? 'REPLAY' : 'PLAY FILM';
    movie.controls = !visible;
    start.hidden = !visible;
    start.setAttribute('aria-label', (movie.ended ? 'Replay ' : 'Play ') + versions[selected].title + ' with sound');
  }
  function mark(t){
    const current = scenes.filter(a=>Number(a.dataset.at)<=t).pop() || scenes[0];
    chapterAt = Number(current.dataset.at);
    const frame=(selected==='mobile'?'flight.html?quality=mobile#':'flight.html#')+current.dataset.scene;
    if(flight.getAttribute('href')!==frame)flight.href=frame;
    const href = '../read-film.html#' + current.dataset.scene;
    if(readFailed.getAttribute('href')!==href){
      readFailed.href=href;
      recovery.style.setProperty('--still','url("scene-'+current.dataset.scene+'.jpg")');
      readFailed.textContent='Read '+current.querySelector('span').textContent+' →';
    }
    for(const a of scenes) {
      if(a===current)a.setAttribute('aria-current','time');
      else a.removeAttribute('aria-current');
    }
  }
  function play() {
    const token = sequence;
    movie.controls = true;
    movie.play().catch(error=>{
      if (sequence !== token || error.name === 'AbortError') return;
      overlay(false);
      status.textContent='Use the player controls to start the film.';
    });
  }
  function position(at, running){
    pending = {at, running};
    mark(at);
    if(failed) { pending.running = false; return; }
    if(movie.readyState >= 1) applyPosition();
    else {
      movie.preload='auto';
      if(movie.networkState === HTMLMediaElement.NETWORK_EMPTY || movie.networkState === HTMLMediaElement.NETWORK_IDLE) movie.load();
    }
  }
  function applyPosition(){
    if(!pending || movie.readyState<1)return;
    const {at, running}=pending;
    pending=null;
    movie.currentTime=at;
    if(running)play();
    else overlay(false);
  }
  movie.addEventListener('loadedmetadata',()=>{
    if(failed){
      const focused = recovery.contains(document.activeElement);
      failed=false; recovery.hidden=true;
      if(focused) movie.focus({preventScroll:true});
      status.textContent='Film loaded. Press play to continue.';
    }
    applyPosition();
  });
  movie.addEventListener('timeupdate',()=>{if(!pending && !failed)mark(movie.currentTime)});
  start.addEventListener('click',()=>{movie.muted=false;play()});
  movie.addEventListener('play',()=>{
    const focused=document.activeElement===start;
    if(!movie.dataset.still){
      const frame = new Image();
      frame.src = 'last-frame.jpg';
      movie.dataset.still = 'ready';
    }
    overlay(false);
    if(focused)movie.focus({preventScroll:true});
    status.textContent='';
  });
  movie.addEventListener('ended',()=>{
    const focused = document.activeElement===movie;
    overlay(true);
    if(focused)start.focus({preventScroll:true});
  });
  movie.addEventListener('error',()=>{
    if(selected==='uhd'){
      if(pending) pending.running=false;
      movie.pause();
      change('finished');
      status.textContent='4K playback is unavailable here. Switched to 1080p.';
      return;
    }
    const at = pending?.at ?? (movie.currentTime>0 && movie.currentTime<15.75 ? movie.currentTime : chapterAt);
    sequence++;
    failed=true; pending={at, running:false}; mark(at);
    const active = document.activeElement;
    movie.pause(); overlay(false);
    smaller.hidden=selected!=='finished';
    recovery.querySelector('p').textContent=smaller.hidden?'Try again or read this chapter.':'Keep the same score in a smaller file, or retry in 1080p.';
    recovery.hidden=false;
    if(active===movie || active===start || active===document.body)retry.focus({preventScroll:true});
    status.textContent=smaller.hidden?'Film unavailable. Retry or read this chapter.':'Film unavailable. Try 720p, retry or read this chapter.';
  });
  retry.addEventListener('click',()=>{
    sequence++;
    pending={at:pending?.at ?? chapterAt, running:false};
    status.textContent='Trying to load the film again.';
    movie.preload='auto';
    movie.load();
  });
  document.querySelector('#replay').addEventListener('click',()=>{sequence++;position(0,true)});
  for(const a of scenes){
    a.href='#'+a.dataset.scene;
    a.addEventListener('click',event=>{
      if(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
      event.preventDefault();
      const hash='#'+a.dataset.scene;
      if(location.hash!==hash)history.pushState(null,'',hash);
      else if(history.state?.ringfallCue)history.replaceState(null,'');
      seekScene(a);
    });
  }
  function seekScene(a){
    sequence++;
    const running=failed ? false : (pending?.running ?? !movie.paused);
    position(Number(a.dataset.at),running);
    status.textContent=running?'':a.querySelector('span').textContent+(failed?' selected. Retry or read this chapter.':' selected. Press play to continue.');
    if(movie.getBoundingClientRect().top<0)movie.scrollIntoView({block:'start'});
  }
  function fromLocation(){
    const scene=scenes.find(a=>location.hash==='#'+a.dataset.scene);
    if(scene)seekScene(scene);
    else if(!location.hash)seekScene(scenes[0]);
  }
  // Ringfall has a 15.75 s cut in each edition. A fragment can only carry
  // a position, an existing edition and the mute flag, never a destination.
  function movieCue(token){
    const match=typeof token==='string' && /^#rf=(\d{1,5})\.(finished|tight|uhd|mobile)\.([01])$/.exec(token);
    if(!match || Number(match[1])>=15750)return null;
    const ms=Number(match[1]), at=ms/1000;
    const stamp='0:'+String(Math.floor(at)).padStart(2,'0')+'.'+String(Math.floor(ms%1000/10)).padStart(2,'0');
    return {token,at,stamp,edition:match[2],muted:match[3]==='1'};
  }
  const disc=document.querySelector('#open-disc'),back=document.querySelector('#film-back');
  const shortcut=document.querySelector('#see-disc');
  const returnTime=back.querySelector('time');
  function snapshot(){
    if(failed||pending||movie.readyState<1)return null;
    const ms=movie.ended?12000:Math.min(15749,Math.round(movie.currentTime*1000));
    return movieCue('#rf='+ms+'.'+selected+'.'+Number(movie.muted));
  }
  function chapter(cue){
    return scenes.filter(s=>Number(s.dataset.at)<=cue.at).pop();
  }
  function describeReturn(){
    const cue=movie.paused?snapshot():null;
    returnTime.hidden=!cue;
    if(cue){
      returnTime.dateTime='PT'+cue.at+'S';
      returnTime.textContent=cue.stamp;
      back.href='#'+chapter(cue).id;
      back.setAttribute('aria-label','Back to Ringfall at '+cue.at+' seconds, paused');
    }else{
      back.href='#rings';
      back.setAttribute('aria-label','Back to the Rings chapter in Ringfall');
    }
  }
  function pauseForDisc(){
    if(pending)pending.running=false;
    if(!movie.paused)movie.pause();
    describeReturn();
    // The media clock can settle one frame later than the pause event.
    requestAnimationFrame(()=>{if(location.hash==='#observation'&&movie.paused)describeReturn()});
  }
  function primary(e){
    return !e.defaultPrevented&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&e.button===0;
  }
  for(const name of ['pause','play','seeked','ended','error'])movie.addEventListener(name,describeReturn);
  function leaveFilm(){
    pauseForDisc();
    const cue=snapshot();
    if(cue)history.replaceState({...history.state,ringfallCue:cue.token,ringfallOrigin:location.hash},'');
    return cue;
  }
  for(const link of document.querySelectorAll('.compare,.six')){
    link.addEventListener('click',e=>{
      if(!primary(e))return;
      const cue=leaveFilm();
      if(!cue)return;
      e.preventDefault();
      location.assign('mix.html'+cue.token);
    });
  }
  shortcut.addEventListener('click',e=>{if(primary(e))leaveFilm()});
  disc.addEventListener('click',e=>{
    if(!primary(e))return;
    const cue=leaveFilm();
    disc.hash=cue?.token||'';
  });
  function restoreCue(cue,replace,historyVisit=false){
    const scene=chapter(cue),hash='#'+scene.id;
    if(!historyVisit&&replace){
      // Do not expose a chapter ID while the browser is still choosing the
      // initial fragment target. It would steal focus from the paused film.
      const tidy=()=>{
        if(location.hash!==cue.token)return;
        history.replaceState({...history.state,ringfallCue:cue.token},'',hash);
        if(!failed&&document.activeElement===document.body)movie.focus({preventScroll:true});
        if(document.activeElement===movie){cueKeys=true;movie.scrollIntoView({block:'center'})}
      };
      if(document.readyState==='complete')tidy();
      else window.addEventListener('load',()=>requestAnimationFrame(tidy),{once:true});
    }
    else if(!historyVisit&&location.hash!==hash)history.pushState({ringfallCue:cue.token},'',hash);
    sequence++;
    movie.pause();
    if(pending)pending.running=false;
    if(selected!==cue.edition)change(cue.edition,true);
    movie.muted=cue.muted;
    movie.controls=true;
    cueKeys=true;
    position(cue.at,false);
    status.textContent=scene.querySelector('span').textContent+' · '+cue.stamp+' · Paused';
    if(!historyVisit||location.hash!=='#observation'){
      movie.focus({preventScroll:true});
      movie.scrollIntoView({block:'center'});
    }
    describeReturn();
  }
  back.addEventListener('click',e=>{
    if(!primary(e))return;
    pauseForDisc();
    const cue=snapshot();
    if(!cue)return;
    e.preventDefault();
    restoreCue(cue,false);
    // A quick return can race WebKit's scroll to the observation fragment.
    // Let the new layout settle and correct only a clipped, still-focused player.
    const turn=sequence;
    requestAnimationFrame(()=>{
      if(sequence!==turn||document.activeElement!==movie||location.hash==='#observation')return;
      const box=movie.getBoundingClientRect();
      if(box.top<0||box.bottom>innerHeight)movie.scrollIntoView({block:'center',behavior:'instant'});
    });
  });
  function arrival(){
    const direct=movieCue(location.hash);
    if(direct){restoreCue(direct,true);return}
    const saved=movieCue(history.state?.ringfallCue);
    if(saved&&(location.hash===history.state.ringfallOrigin||location.hash==='#'+chapter(saved).id)){
      restoreCue(saved,false,true);return;
    }
    if(location.hash==='#observation'){pauseForDisc();return}
    fromLocation();
  }
  window.addEventListener('hashchange',arrival);

  function change(next,quiet=false){
    if(next !== 'tight')preferred=next;
    selector.value=next;
    if(next===selected)return;
    const fresh=movie.readyState===0 && !pending && !movie.error;
    const at=pending?.at ?? (movie.ended?0:movie.currentTime);
    const running=failed ? false : (pending?.running ?? !movie.paused);
    failed=false; recovery.hidden=true;
    sequence++;
    selected=next;
    mark(at);
    const version=versions[next];
    const speed=movie.playbackRate;
    movie.pause();movie.preload=fresh?'none':'auto';movie.src=version.src;
    movie.defaultPlaybackRate=movie.playbackRate=speed;
    movie.setAttribute('aria-label','Ringfall, '+version.title+', with original score');
    choices.forEach(choice=>choice.setAttribute('aria-pressed',String(choice.dataset.version===(next==='tight'?'tight':'finished'))));
    label.innerHTML='<span class="dot"></span> '+version.title.toUpperCase();
    choices[0].querySelector('small').textContent = preferred==='uhd'?'4K UHD':preferred==='mobile'?'720p':'1080p';
    overlay(fresh);
    if(!fresh)position(at,running);
    status.textContent=version.quality+' selected.';
    if(!quiet&&document.activeElement!==selector){
      movie.scrollIntoView({block:'center'});
      (fresh ? start : movie).focus({preventScroll:true});
    }
  }
  selector.addEventListener('change',()=>change(selector.value));
  choices.forEach(button=>button.addEventListener('click',()=>change(button.dataset.version==='finished'?preferred:'tight')));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(pending)pending.running=false;movie.pause()}});
  // Use the same paused cue as the film-to-observation return path.
  const send=document.querySelector('#send-film');
  const panel=document.querySelector('#film-link');
  if (send && panel && typeof panel.showModal==='function' && isSecureContext &&
      (location.protocol==='https:' || location.hostname==='127.0.0.1')) {
    const part=selector=>panel.querySelector(selector);
    const check=part('#send-choice input'), field=part('#send-url'), info=part('#send-status');
    const native=part('#send-native');
    const home=new URL(location.pathname,location.origin);
    let point=null;
    function updateLink(){
      const cue=check.checked?point:null;
      const scene=cue?chapter(cue):null;
      part('.moment-frame img').src=scene?scene.querySelector('img').src:movie.poster;
      part('.moment-frame span').textContent=scene?scene.querySelector('span').textContent+' chapter':'Full film';
      part('#send-note').textContent=cue?'Opens paused in '+versions[cue.edition].quality+' with the same soundtrack.':selected==='mobile'?'Opens at the beginning in 720p.':'Opens at the beginning.';
      field.value=home.href+(cue?cue.token:selected==='mobile'?'#mobile':'');
      info.textContent='';
    }
    send.hidden=false;
    native.hidden=typeof navigator.share!=='function';
    send.addEventListener('click',()=>{
      pauseForDisc();
      point=movie.ended?null:snapshot();
      check.checked=!!point && point.at>0;
      part('#send-choice').hidden=!check.checked;
      part('time').textContent=point?.stamp||'';
      updateLink();
      panel.showModal();
    });
    check.addEventListener('change',updateLink);
    field.addEventListener('click',()=>field.select());
    function manual(){
      field.focus();field.select();
      info.textContent='The link is selected. Use Copy on your device.';
    }
    part('#send-copy').addEventListener('click',async()=>{
      const url=field.value;
      try{
        await navigator.clipboard.writeText(url);
        if(panel.open&&field.value===url)info.textContent='Link copied.';
      }catch{if(panel.open&&field.value===url)manual()}
    });
    native.addEventListener('click',async()=>{
      try{await navigator.share({title:'Ringfall · VOID Astra',url:field.value})}
      catch(err){if(panel.open&&err.name!=='AbortError')manual()}
    });
    panel.addEventListener('close',()=>send.focus({preventScroll:true}));
  }
  const lite=location.hash==='#mobile'||navigator.connection?.saveData===true;
  if(lite&&!movieCue(location.hash)&&!movieCue(history.state?.ringfallCue))change('mobile',true);
  overlay(true);
  if(location.hash||history.state?.ringfallCue)arrival();
})();
