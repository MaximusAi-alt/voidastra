(()=>{
 const stage=document.querySelector('.stage'),player=stage.querySelector('.player'),video=document.getElementById('movie'),mode=document.getElementById('mode'),stop=document.getElementById('close');
 let previous=null,lastQuality=null,request=0;
 const original=mode.textContent;
 const titles=['Beyond Neptune','Pluto’s discovery','Sedna','Clustered orbits','The Planet Nine hypothesis',
  'A narrow observing window','Selection bias','A model for Planet Nine','Fading reflected light',
  'The search so far','Motion and follow-up','Still unconfirmed'];
 const transcript=Array.from(document.querySelectorAll('#transcript [data-seek]'));
 const scenes=new Map(transcript.map((link,index)=>[link.dataset.seek,{title:titles[index],time:link.textContent.trim()}]));
 const copy=document.getElementById('copy-scene'),feedback=document.getElementById('scene-feedback'),
  fallback=document.getElementById('scene-fallback'),urlField=document.getElementById('scene-url');
 function sceneFromHash(){
  const key=location.hash.slice(7);
  return location.hash.startsWith('#scene=')&&scenes.has(key)?key:null;
 }
 function sceneLabel(key){
  const scene=scenes.get(key);
  return scene.time+' · '+scene.title;
 }
 function cue(){
  if(!player.hidden)return;
  const key=sceneFromHash();
  mode.textContent=key===null?original:'Scene queued · '+sceneLabel(key);
  for(const link of stage.querySelectorAll('[data-play]')){
   const destination=new URL('planetx/Planet-X-'+link.dataset.play+'.mp4',location.href);
   if(key!==null)destination.hash='t='+key;
   link.href=destination.href;
  }
 }
 copy.addEventListener('click',async()=>{
  const activeRequest=request;
  const current=video.readyState>=1?video.currentTime:pendingOffset;
  const offset=transcript.reduce((result,link)=>Number(link.dataset.seek)<=current?link.dataset.seek:result,'0');
  const base=location.protocol==='file:'?document.querySelector('link[rel="canonical"]').href:location.href;
  const url=new URL(base);
  url.search='';
  url.hash='scene='+offset;
  fallback.hidden=true;
  try{
   await navigator.clipboard.writeText(url.href);
   if(activeRequest===request)feedback.textContent='Copied · '+sceneLabel(offset);
  }catch{
   if(activeRequest!==request)return;
   feedback.textContent='Select and copy the link · '+sceneLabel(offset);
   urlField.value=url.href;
   fallback.hidden=false;
   urlField.focus();
   urlField.select();
  }
 });
 let pendingOffset=0;
 window.addEventListener('hashchange',cue);
 cue();
 // The web copies use one WebVTT track, with the same cues embedded locally for file URLs.
 video.addEventListener('playing',()=>{
  const tracks=Array.from(video.textTracks);
  if(tracks.some(t=>['captions','subtitles'].includes(t.kind)))return;
  const cc=document.createElement('track');
  cc.kind='captions';cc.label='English';cc.srclang='en';
  cc.src=location.protocol==='file:' ? URL.createObjectURL(new Blob(["WEBVTT\n\n00:00:01.440 --> 00:00:05.441\nBeyond Neptune, could a planet be hiding in plain sight?\n\n00:00:08.526 --> 00:00:12.090\nIn nineteen thirty, astronomers found Pluto.\n\n00:00:12.090 --> 00:00:15.303\nToo small to explain the wobbles they suspected.\n\n00:00:16.556 --> 00:00:19.077\nToday, the trail begins with ice.\n\n00:00:19.077 --> 00:00:23.263\nEven at its closest, Sedna stays far beyond Neptune.\n\n00:00:24.558 --> 00:00:27.955\nLook at the paths of some of these distant worlds.\n\n00:00:27.955 --> 00:00:31.261\nTheir closest approaches seem to bunch together.\n\n00:00:32.392 --> 00:00:36.959\nCould the gravity of one unseen world keep those orbits in step?\n\n00:00:36.959 --> 00:00:39.480\nThat's the idea behind Planet Nine.\n\n00:00:40.732 --> 00:00:41.917\nBut try this.\n\n00:00:41.917 --> 00:00:44.505\nScatter objects all around the sky.\n\n00:00:44.505 --> 00:00:47.029\nNow look through just one narrow window.\n\n00:00:48.585 --> 00:00:50.470\nSuddenly, there's a group.\n\n00:00:50.470 --> 00:00:52.743\nWhere we look can shape what we find.\n\n00:00:52.743 --> 00:00:55.224\nAstronomers disagree on how much.\n\n00:00:56.688 --> 00:01:01.318\nOne model suggests a planet roughly six times the mass of Earth.\n\n00:01:01.318 --> 00:01:03.088\nSo why haven't we seen it?\n\n00:01:04.458 --> 00:01:06.946\nSunlight has to make the trip twice.\n\n00:01:06.946 --> 00:01:11.393\nDouble the distance, and we receive about one sixteenth of the light.\n\n00:01:12.263 --> 00:01:15.335\nSearches have ruled out many possibilities.\n\n00:01:15.335 --> 00:01:19.651\nBut a faint world could still slip through a crowded field of stars.\n\n00:01:20.165 --> 00:01:21.539\nWatch that point.\n\n00:01:21.539 --> 00:01:23.998\nA discovery starts with motion.\n\n00:01:23.998 --> 00:01:27.781\nThen the same object has to turn up where its orbit predicts.\n\n00:01:28.600 --> 00:01:31.529\nPlanet Nine remains unconfirmed.\n\n00:01:31.529 --> 00:01:36.367\nSomewhere in the dark, there may be a world waiting for its second photograph.\n"],{type:'text/vtt'})) : 'planetx/Planet-X.vtt';
  video.append(cc);
 });
 function close(){
  ++request;video.pause();player.hidden=true;stage.classList.remove('active');cue();
  if(previous)previous.focus();
 }
 function show(link){
  previous=link;
  const q=link.dataset.play||lastQuality||'HD', offset=Number(link.dataset.seek??sceneFromHash()??0), key=++request;
  pendingOffset=offset;
  feedback.textContent='';fallback.hidden=true;
  player.hidden=false;stage.classList.add('active');
  if(q!==lastQuality){video.src='planetx/Planet-X-'+q+'.mp4';lastQuality=q;}
  mode.textContent='Planet X · '+q+' · English captions available';
  function seek(){if(key===request)video.currentTime=offset}
  if(video.readyState>=1)seek();else video.addEventListener('loadedmetadata',seek,{once:true});
  video.play().catch(()=>{if(request===key)mode.textContent='Press play in the player or use the film links below the transcript.'});
  video.focus({preventScroll:true});stage.scrollIntoView({block:'center'});
 }
 document.querySelectorAll('a[data-play],a[data-seek]').forEach(a=>a.addEventListener('click',e=>{
   if(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey||e.button!==0)return;
   e.preventDefault();show(a);
 }));
 stop.addEventListener('click',close);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!player.hidden&&!document.fullscreenElement)close()});
 window.addEventListener('pagehide',()=>video.pause());
})();
