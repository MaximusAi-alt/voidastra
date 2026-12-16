(()=>{
 const el=id=>document.getElementById(id);
 let solar=true;
 const format=v=>v.toFixed(1)+' km/s';
 function draw(){
  const deg=Number(el('turn').value),angle=deg*Math.PI/180;
  const u=solar?12:0,x=8*Math.sin(angle),y=8*Math.cos(angle);
  const before=Math.hypot(u,8),after=Math.hypot(u+x,y);
  const origin=solar?30:174,scale=14;
  const cx=origin+u*scale,r=scale*8;
  el('start').setAttribute('cx',origin);
  el('arc').setAttribute('d','M'+(cx-r)+' 154 a'+r+' '+r+' 0 0 1 '+2*r+' 0');
  el('before').setAttribute('d','M'+origin+' 154 l'+u*scale+' '+(-r));
  el('after').setAttribute('d','M'+origin+' 154 l'+(u+x)*scale+' '+(-y*scale));
  el('solar').setAttribute('aria-pressed',String(solar));
  el('local').setAttribute('aria-pressed',String(!solar));
  el('vin').textContent=format(before);
  el('vout').textContent=format(after);
  const label=deg===0?'0° · Straight ahead':Math.abs(deg)+'° '+(deg>0?'right':'left');
  el('angle').textContent=label;
  el('turn').setAttribute('aria-valuetext',label);
  el('result').textContent=!solar?'Both speeds stay at 8 km/s in the planet’s frame. Switch to the Sun to see the effect of the turn.':!deg?'No turn. The two arrows coincide.':'From the Sun, you '+(deg>0?'gain ':'lose ')+format(Math.abs(after-before))+'.';
 }
 for(const id of ['solar','local'])el(id).onclick=()=>{solar=id==='solar';draw()};
 for(const id of ['slow','boost'])el(id).onclick=()=>{solar=true;el('turn').value=id==='slow'?-90:90;draw()};
 el('turn').oninput=draw;
 draw();el('interactive').hidden=false;
})();
