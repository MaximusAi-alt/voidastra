(()=>{
 const film=document.getElementById('ec-film'),stops=document.getElementById('ec-stops'),status=document.getElementById('ec-status');
 if(!film||!film.canPlayType('video/mp4'))return;
 const resume=document.getElementById('ec-resume');
 function nativeControls(){film.controls=true;resume.hidden=true}
 resume.onclick=async()=>{
  nativeControls();film.focus({preventScroll:true});
  try{await film.play()}catch{say('Use the video controls to play the sequence.')}
 };
 const marks=[...stops.children],labels={
  2:'The thin tail extends to the left of the bright head.',
  4:'The bright front has reached the comet. Watch the tail shorten.',
  5:'Look left of the head for a gap between the bright streak and a fainter detached strand.'
 };
 let target=null;
 function say(s){status.textContent=s}
 function clear(){target=null;for(const b of marks)b.setAttribute('aria-pressed','false')}
 function select(){
  if(target===null)return;
  const t=target;
  if(Math.abs(film.currentTime-t)>.08||film.seeking)return;
  for(const b of marks)b.setAttribute('aria-pressed',String(Number(b.dataset.cueSec)===t));
  // Leave the centre unobstructed while reading a paused frame in WebKit.
  film.controls=false;resume.hidden=false;
  say(t+' s into the film · '+labels[t]);
 }
 function seek(){
  if(target===null)return;
  film.pause();film.currentTime=target;select();
 }
 function fail(){
  nativeControls();clear();stops.hidden=true;status.hidden=false;
  say('Video unavailable here. Read the sequence below or open the NASA record.');
 }
 for(const b of marks)b.onclick=()=>{
  clear();target=Number(b.dataset.cueSec);film.pause();
  say('Finding the frame…');
  if(film.readyState>=1)seek();else if(film.networkState!==2)film.load();
 };
 film.addEventListener('loadedmetadata',seek);
 film.addEventListener('seeked',()=>{
  if(target!==null&&Math.abs(film.currentTime-target)>.08){clear();say('Pause at a moment using the buttons above.')}
  else select();
 });
 film.addEventListener('play',()=>{nativeControls();clear();say('The film runs faster than the event. Use the buttons to pause at a key moment.')});
 film.addEventListener('error',fail);
 if(film.error)fail();
 else{stops.hidden=false;status.hidden=false;say('Play the sequence or choose a moment to inspect.')}
})();
