'use strict';
// Plays a manufacturing scene from scenes.js alongside its numbered steps.
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)');
let playerFrame=0,pauseEachStep=false;
function processPlayer(host,name,steps,scene,autoplay){
  cancelAnimationFrame(playerFrame);
  const {seconds,height,draw}=scene,total=seconds.reduce((a,b)=>a+b,0);
  const starts=seconds.map((_,i)=>seconds.slice(0,i).reduce((a,b)=>a+b,0));
  const endOf=i=>starts[i+1]??total;
  const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#icon-'+id+'"/></svg>';
  host.innerHTML='<div class="playerStage"><svg class="scene" viewBox="0 0 600 '+height+'" role="img"></svg>'+
    '<div class="playerBar"><button type="button" class="primary playerToggle"></button>'+
    '<button type="button" class="playerBack" aria-label="Previous step">'+icon('arrow')+'</button>'+
    '<button type="button" class="playerNext" aria-label="Next step">'+icon('arrow')+'</button>'+
    '<input type="range" min="0" max="'+total+'" step=".05" aria-label="Animation position"></div>'+
    '<label class="playerOption"><input type="checkbox"'+(pauseEachStep?' checked':'')+'> Pause after each step</label></div>'+
    '<ol class="playerSteps" aria-label="'+name+' steps">'+steps.map((s,i)=>'<li><button type="button"><span>'+(i+1)+'</span>'+s+'</button></li>').join('')+'</ol>';
  const find=q=>host.querySelector(q),svg=find('.scene'),toggle=find('.playerToggle'),range=find('[type=range]');
  const buttons=[...host.querySelectorAll('.playerSteps button')];
  // A boundary can show either the completed operation or the start of the next one.
  let time=0,playing=false,last=0,shown=-1,finishedStep=null;
  const stepAt=()=>finishedStep??starts.findLastIndex(start=>start<=time);
  function render(){
    const step=stepAt(),p=Math.min(1,(time-starts[step])/seconds[step]);
    // on() gives the progress of part of a step: 0 before it, 1 after it. smooth() eases the same value.
    const on=(k,a=0,b=1)=>step>k?1:step<k?0:Math.max(0,Math.min(1,(p-a)/(b-a)));
    const smooth=(k,a,b)=>{const x=on(k,a,b);return x*x*(3-2*x)};
    svg.innerHTML=draw({step,p,t:time,on,smooth});
    range.value=time;
    if(step===shown)return;
    shown=step;
    const text='Step '+(step+1)+' of '+steps.length+': '+steps[step];
    svg.setAttribute('aria-label',name+'. '+text);
    range.setAttribute('aria-valuetext',text);
    buttons.forEach((b,i)=>{b.classList.toggle('selected',i===step);if(i===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
    find('.playerBack').disabled=step===0;
    find('.playerNext').disabled=step===steps.length-1;
  }
  function setPlaying(on){
    playing=on;
    cancelAnimationFrame(playerFrame);
    toggle.innerHTML=icon(on?'pause':'play')+(on?'Pause':time>=total?'Replay':'Play');
    if(on){last=performance.now();playerFrame=requestAnimationFrame(tick)}
  }
  function tick(now){
    if(!svg.isConnected)return;
    if(!svg.getClientRects().length)return setPlaying(false); // Another section is open.
    const step=stepAt(),end=endOf(step);
    // A slow frame should not skip part of a step.
    time=Math.min(total,time+Math.min(.1,Math.max(0,now-last)/1000));
    last=now;
    if(pauseEachStep&&time>=end){time=end;finishedStep=step}
    const stop=time>=total||finishedStep!==null;
    render();
    if(stop)setPlaying(false);
    else playerFrame=requestAnimationFrame(tick);
  }
  // With reduced motion, choosing a step shows its result instead of playing it.
  function goTo(i){
    finishedStep=lessMotion.matches?i:null;
    time=lessMotion.matches?endOf(i):starts[i];
    render();
    setPlaying(!lessMotion.matches);
  }
  toggle.onclick=()=>{
    if(!playing){
      if(time>=total)time=0;
      finishedStep=null;
      render();
    }
    setPlaying(!playing);
  };
  // The arrows disable themselves at either end, so move focus to the control that still works.
  find('.playerBack').onclick=()=>{goTo(Math.max(0,shown-1));if(shown===0)toggle.focus()};
  find('.playerNext').onclick=()=>{goTo(Math.min(steps.length-1,shown+1));if(shown===steps.length-1)toggle.focus()};
  range.oninput=()=>{finishedStep=null;time=Number(range.value);setPlaying(false);render()};
  find('[type=checkbox]').onchange=e=>{pauseEachStep=e.target.checked};
  buttons.forEach((b,i)=>b.onclick=()=>goTo(i));
  render();
  setPlaying(autoplay&&!lessMotion.matches);
}
