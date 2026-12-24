(()=>{
 'use strict';
 const by=id=>document.getElementById('ct-'+id),slider=by('phase');
 if(!slider)return;
 function render(){
  const phase=Number(slider.value),t=(phase-50)*.01;
  // Screen coordinates, y down. The polar direction is -2 atan(t).
  // The increasing-t tangent is proportional to (-t,-1).
  const a=Math.atan(t)*180/Math.PI,angle=90-a;
  const label=t===0?'Closest approach':t<0?'Inbound':'Outbound';
  const point='translate('+(209-81*t*t)+' '+(160-162*t)+')';
  by('object').setAttribute('transform',point);
  by('anti').setAttribute('transform','rotate('+(-2*a)+')');
  for(const target of ['velocity','arrow'])by(target).setAttribute('transform','rotate('+(-90-a)+')');
  by('phase-name').textContent=label;
  const value=Number(angle.toFixed(1));
  slider.setAttribute('aria-valuetext',label+', '+value+' degrees between motion and ion tail');
  by('angle').textContent=value+'°';
  const answer=t===0?'At closest approach the ion tail is at right angles to the direction of travel.':t<0?'The comet is approaching the Sun. The ion tail points partly backwards.':'The ion tail now points partly forwards. It still points away from the Sun.';
  by('answer').textContent=answer;
  by('desc').textContent=label+'. '+value+' degrees between the white motion arrow and the blue ion tail. The gold dust tail curves back towards the path.';
  for(const button of buttons)button.setAttribute('aria-pressed',String(Number(button.dataset.ct)===phase));
 }
 const buttons=by('control').querySelectorAll('button');
 for(const button of buttons)button.onclick=()=>{slider.value=button.dataset.ct;render()};
 slider.oninput=render;render();by('control').hidden=false;
})();
