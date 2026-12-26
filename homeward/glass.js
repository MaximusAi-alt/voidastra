'use strict';
(()=>{
 const panel=document.getElementById('voyager'),pin=document.getElementById('locator');
 const image=document.getElementById('photograph'),buttons=Array.from(panel.querySelectorAll('[data-mag]'));
 const caption=document.getElementById('dot-description'),original=caption.textContent;
 const inspect=image.querySelector('.inspect');
 const description={
  1:original,
  4:'Four times larger. The pale stripe is sunlight scattered inside Voyager’s camera. The bright point within it is Earth.',
  12:'Twelve times larger. All of Earth spans less than a camera pixel. The spread of light here cannot tell us the shape of continents.'
 };
 // WebKit rounds reference boxes for percentage translations. With a 12× crop
 // that can move a sub-pixel source by several CSS pixels. Use layout sizes.
 const print=image.querySelector('img');
 function anchor(){
  const box=getComputedStyle(print);
  const w=parseFloat(box.width),h=parseFloat(box.height);
  if(!(w&&h))return;
  image.style.setProperty('--earth-x',(w*3110.13/5230)+'px');
  image.style.setProperty('--earth-y',(h*2689.14/5175)+'px');
 }
 if(typeof ResizeObserver==='function')new ResizeObserver(anchor).observe(print);
 print.addEventListener('load',anchor);
 window.addEventListener('resize',anchor);
 anchor();
 function zoom(n,save=true){
  document.body.dataset.magnification=String(pin.open?n:0);
  anchor();image.style.setProperty('--mag',String(n));
  image.classList.toggle('located',pin.open);image.classList.toggle('enlarged',n>1);
  for(const el of buttons)el.setAttribute('aria-pressed',String(+el.dataset.mag===n));
  caption.textContent=description[n];
  inspect.firstElementChild.textContent=n===4?'Zoom to 12×':n===12?'Full frame':'Zoom to 4×';
  const key=pin.open?'voyager-'+n:'voyager';
  if(save&&location.hash!=='#'+key)try{history.replaceState(history.state,'','#'+key)}catch{}
 }
 function readHash(){
  const m=/^#voyager-(1|4|12)$/.exec(location.hash);
  if(m){pin.open=true;zoom(+m[1],false);requestAnimationFrame(()=>panel.scrollIntoView({block:'start',behavior:'instant'}))}
  else if(location.hash==='#voyager'||!location.hash){pin.open=false;zoom(1,false)}
 }
 pin.addEventListener('toggle',()=>{
  if(pin.open===(Number(document.body.dataset.magnification)>0))return;
  zoom(1);
 });
 buttons.forEach(el=>el.onclick=()=>zoom(Number(el.dataset.mag)));
 document.getElementById('enlargement').hidden=false;
 inspect.addEventListener('click',()=>{
  const n=Number(document.body.dataset.magnification);
  pin.open=true;
  zoom(n===4?12:n===12?1:4);
 });
 inspect.hidden=false;
 window.addEventListener('hashchange',readHash);
 readHash();
})();
