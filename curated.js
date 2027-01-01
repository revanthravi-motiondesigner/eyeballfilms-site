const demo=document.querySelector('[data-reel] video'),pauseButton=document.querySelector('.pause');
if(demo){
 let stopped=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function update(){
  pauseButton.innerHTML=demo.paused?'<svg aria-hidden="true" width="12" height="14" viewBox="0 0 12 14"><path d="M1 1l10 6-10 6z" fill="currentColor"/></svg>':'<svg aria-hidden="true" width="12" height="14" viewBox="0 0 12 14"><path d="M1.5 1h3v12h-3zM7.5 1h3v12h-3z" fill="currentColor"/></svg>';
  pauseButton.setAttribute('aria-label',demo.paused?'Play demo':'Pause demo')
 }
 demo.addEventListener('play',()=>{if(stopped)demo.pause();update()});
 demo.addEventListener('pause',update);
 pauseButton.onclick=e=>{e.stopPropagation();stopped=!demo.paused;if(stopped)demo.pause();else demo.play().catch(update)};
 demo.parentNode.addEventListener('click',e=>{if(!pauseButton.contains(e.target))stopped=false},true);
 update()
}
