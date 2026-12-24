(()=>{
 const byId=id=>document.getElementById(id);
 const turn=byId('turn');
 const buttons=document.querySelectorAll('.av-presets button');
 const speed=v=>v.toFixed(1);
 function draw(){
  const deg=Number(turn.value);
  const a=deg*Math.PI/180;
  const vx=8*Math.sin(a),vy=8*Math.cos(a);
  const label=deg===0?'No turn':Math.abs(deg)+'° '+(deg>0?'right':'left');
  byId('angle').textContent=label;
  turn.setAttribute('aria-valuetext',label);
  for(const btn of buttons)btn.setAttribute('aria-pressed',String(deg===Number(btn.dataset.deg)));
  for(const [frame,u,x] of [['planet',0,82],['sun',12,12]]){
   const dx=u+vx;
   byId('exit-'+frame).setAttribute('d','M'+x+' 80l'+(7*dx).toFixed(4)+' '+(-7*vy).toFixed(4));
   byId('speed-'+frame).textContent=speed(Math.hypot(dx,vy));
  }
  byId('result').textContent=deg===0?
   'With no turn, the arrows overlap in each view. Both observers see the craft keep its original speed.':
   label+'. From the Sun, speed '+(deg>0?'rises':'falls')+' from 14.4 to '+speed(Math.hypot(12+vx,vy))+' km/s. From the planet, it’s 8 km/s before and after.';
 }
 for(const btn of buttons)btn.addEventListener('click',()=>{turn.value=btn.dataset.deg;draw()});
 turn.addEventListener('input',draw);
 addEventListener('pageshow',draw);
 draw();byId('interactive').hidden=false;
})();
