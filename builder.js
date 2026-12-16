/* Pricing builder: totals and a prefilled email. No checkout. */
(function(){
  var b=document.querySelector('[data-builder]'); if(!b) return;
  var $=function(k){return b.querySelector('[data-s="'+k+'"]')};
  var fmt=function(n){return '$'+n.toLocaleString('en-US')};
  function state(){
    var f=b.querySelector('input[name=film]:checked');
    var o=b.querySelector('input[name=founder]:checked');
    var ex=[].slice.call(b.querySelectorAll('input[name=extra]:checked'));
    var film={name:f.dataset.name,price:+f.dataset.price};
    var founder=o.value==='yes';
    var fp=+o.dataset.price;
    var exPrice=0, exNames=[], ask=false;
    ex.forEach(function(e){exNames.push(e.dataset.name);exPrice+= +e.dataset.price; if(e.value==='after') ask=true;});
    return {film:film,founder:founder,fp:fp,exNames:exNames,exPrice:exPrice,ask:ask,total:film.price+fp+exPrice};
  }
  function brief(s){
    return 'Film: '+s.film.name+' (from '+fmt(s.film.price)+')\n'+
      'Founder on camera: '+(s.founder?'Yes (+'+fmt(s.fp)+')':'No')+'\n'+
      'Extras: '+(s.exNames.length?s.exNames.join(', '):'None')+'\n'+
      'Starts from: '+fmt(s.total)+(s.ask?' plus monthly work':'')+'\n\n'+
      'Product link:\nLaunch date:\nA film you like:\n';
  }
  function update(){
    var s=state();
    $('film').textContent=s.film.name; $('filmp').textContent=fmt(s.film.price);
    $('founder').textContent=s.founder?'Founder on camera':'Product only'; $('founderp').textContent=s.founder?'+'+fmt(s.fp):'$0';
    $('extras').textContent=s.exNames.length?s.exNames.join(', '):'None';
    $('extrasp').textContent=s.exPrice?'+'+fmt(s.exPrice):(s.ask?'Ask':'$0');
    $('total').textContent=fmt(s.total);
    $('ask').hidden=!s.ask;
    $('mail').href='mailto:hello@eyeballfilms.com?subject='+encodeURIComponent(s.film.name+(s.founder?' with founder on camera':''))+'&body='+encodeURIComponent(brief(s));
  }
  b.addEventListener('change',update);
  $('copy').addEventListener('click',function(){
    var t=brief(state()), btn=this;
    var done=function(){btn.textContent='Copied';setTimeout(function(){btn.textContent='Copy my film brief'},1800)};
    try{navigator.clipboard.writeText(t).then(done,function(){})}catch(e){}
  });
  update();
})();
