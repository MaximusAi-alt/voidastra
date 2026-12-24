(()=>{
 const root=document.getElementById('wobble');
 if(!root)return;
 const get=id=>document.getElementById('rv-'+id);
 const angle=get('angle'),phase=get('phase'),buttons=root.querySelectorAll('[data-rv]'),state=get('state');
 const pi=Math.PI;
 const point=(el,x,y)=>{el.setAttribute('cx',x);el.setAttribute('cy',y)};
 let previous=-1;
 function draw(){
  const deg=angle.valueAsNumber,f=phase.valueAsNumber/100,i=pi*deg/180,a=2*pi*f;
  const k=10*Math.sin(i),v=k*Math.cos(a),zero=Math.abs(v)<1e-9;
  const motion=zero?'Sideways only':v>0?'Moving away':'Moving towards us';
  const speed=(zero?'0.00':(v>0?'+':'−')+Math.abs(v).toFixed(2))+' m/s';
  const x=160+150*f;
  point(get('star'),57+44*Math.cos(a),76+44*Math.cos(i)*Math.sin(a));
  get('cursor').setAttribute('d','M'+x+' 32v88');
  point(get('dot'),x,76-4.4*v);
  if(previous!==deg){
   previous=deg;
   get('ring').setAttribute('ry',deg===90?0:44*Math.cos(i));
   get('line').setAttribute('visibility',deg===90?'visible':'hidden');
   get('wave').setAttribute('points',Array.from({length:101},(_,n)=>(160+n*1.5)+','+(76-4.4*k*Math.cos(n*pi/50)).toFixed(3)).join(' '));
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.rv===deg)));
   get('deg').value=deg+'°';
   get('explain').textContent=deg===0?'All the motion is across the sky. The star still moves at 10 m/s, but the radial velocity stays at zero.':deg===90?'Edge on, we see the full swing from +10 to −10 m/s. Twice per orbit, the radial velocity passes through zero.':'At '+deg+'°, the peak radial speed is '+k.toFixed(2)+' m/s. The star still travels at 10 m/s.';
   angle.setAttribute('aria-valuetext',deg+' degrees, peak radial speed '+k.toFixed(2)+' metres per second');
  }
  get('percent').value=phase.value+'%';
  phase.setAttribute('aria-valuetext',phase.value+' percent of orbit, '+speed+', '+motion);
  state.dataset.sign=zero?'zero':v>0?'away':'approach';
  state.querySelector('strong').textContent=speed;state.lastChild.nodeValue=' · '+motion;
  get('desc').textContent=get('explain').textContent+' At '+phase.value+' percent of the orbit, '+speed+'. '+motion+'.';
 }
 for(const button of buttons)button.onclick=()=>{angle.value=button.dataset.rv;draw()};
 angle.oninput=phase.oninput=draw;
 draw();get('controls').hidden=false;
 window.addEventListener('pageshow',draw);
})();
