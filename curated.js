const demo=document.querySelector('[data-reel] video'),pauseButton=document.querySelector('.pause');
if(demo){
 let stopped=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function update(){
  pauseButton.textContent=demo.paused?'▶':'Ⅱ';
  pauseButton.setAttribute('aria-label',demo.paused?'Play demo':'Pause demo')
 }
 demo.addEventListener('play',()=>{if(stopped)demo.pause();update()});
 demo.addEventListener('pause',update);
 pauseButton.onclick=e=>{e.stopPropagation();stopped=!demo.paused;if(stopped)demo.pause();else demo.play().catch(update)};
 demo.parentNode.addEventListener('click',e=>{if(e.target!==pauseButton)stopped=false},true);
 update()
}
