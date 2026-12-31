'use strict';
(()=>{
 const scene=document.querySelector('.swirl');
 if(!scene||!CSS.supports('clip-path','inset(0 50% 0 0)'))return;
 const $=s=>scene.querySelector(s),photos=Array.from(scene.querySelectorAll('img'));
 const slider=$('#arm-cut'),edge=$('.sw-edge'),size=$('#sw-size'),note=$('#sw-status'),hint=$('#sw-help');
 const buttons=Array.from(scene.querySelectorAll('[data-camera]'));
 let cut=50,full=false,write=0;
 const shown=()=>cut===0?'miri':cut===100?'nircam':'mix';
 const state=()=>[full?'full-':'',shown(),shown()==='mix'?'-'+cut:''].join('');
 function save(){
  clearTimeout(write);
  const hash='#'+state();
  if(location.hash!==hash)try{history.replaceState(history.state,'',hash)}catch{}
 }
 function render(){
  const loaded=photos.map(p=>p.complete&&p.naturalWidth===1280),failed=photos.map((p,i)=>p.complete&&!loaded[i]);
  const ready=loaded.every(Boolean),pending=photos.some(p=>!p.complete);
  const only=ready?-1:loaded.indexOf(true);
  const n=only<0?cut:only===0?100:0;
  const mode=n===100?'nircam':n===0?'miri':'mix';
  scene.dataset.whirl=mode;
  scene.classList.toggle('whole',full);
  scene.classList.toggle('blank',only<0&&!ready);
  scene.style.setProperty('--edge',n+'%');
  slider.value=n;
  slider.setAttribute('aria-valuetext',n+'% NIRCam on the left, '+(100-n)+'% MIRI on the right');
  slider.hidden=!ready;
  edge.hidden=!ready||mode!=='mix';
  for(const b of buttons){
   b.disabled=!ready;
   b.setAttribute('aria-pressed',String(b.dataset.camera===mode));
  }
  $('.sw-bottom').hidden=only<0&&!ready;
  size.textContent=full?'Inner arms':'Full frame';
  size.setAttribute('aria-label',full?'Show the inner spiral arms':'Show the full published frame');
  hint.textContent=!ready?(mode==='miri'?'MIRI only':'NIRCam only'):mode==='mix'?'Drag to compare':mode==='nircam'?'NIRCam · Near infrared':'MIRI · Mid-infrared';
  const reading=mode==='mix'?'M51 · Compare the smooth blue glow with the tightly wound threads.':mode==='nircam'?'M51 · Look for bright knots along the spiral arms.': 'M51 · Dust emission picks out fine threads in the arms.';
  const limits=mode==='nircam'?'Assigned colours.':'Assigned colours. Black corners are outside MIRI’s rotated frame.';
  const text=reading+' '+limits;
  if($('.sw-note').textContent!==text) $('.sw-note').textContent=text;
  note.textContent=pending?'Loading both Webb views…':ready?'':only<0?'Webb images unavailable. You can still read the study below.':(failed[0]?'NIRCam':'MIRI')+' unavailable. Showing the other view.';
 }
 function restore(){
  clearTimeout(write);
  const m=/^#(full-)?(nircam|miri|mix(?:-(?:[1-9]|[1-9]\d))?)$/.exec(location.hash);
  if(!m&&location.hash==='#explained'){render();return}
  full=!!m?.[1];
  cut=m?.[2]==='miri'?0:m?.[2]==='nircam'?100:Number(m?.[2]?.split('-')[1]||50);
  render();
 }
 for(const image of photos)for(const event of ['load','error'])image.addEventListener(event,render);
 for(const b of buttons)b.onclick=()=>{
  cut=b.dataset.camera==='nircam'?100:b.dataset.camera==='miri'?0:50;
  render();save();
 };
 slider.addEventListener('input',()=>{
  cut=slider.valueAsNumber;
  render();
  clearTimeout(write);write=setTimeout(save,170);
 });
 slider.addEventListener('change',save);
 slider.onkeydown=e=>{if(e.key==='Escape'){cut=50;render();save()}};
 size.onclick=()=>{full=!full;render();save()};
 scene.classList.add('enhanced');
 $('.sw-tools').hidden=false;
 addEventListener('hashchange',restore);
 addEventListener('pageshow',restore);
 restore();
})();
