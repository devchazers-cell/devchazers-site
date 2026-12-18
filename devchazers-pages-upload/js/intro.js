/* Lightweight DevChazers intro. Plays on a fresh visit and real reloads, not app navigation. */
(function(){
  var root=document.documentElement,el=document.getElementById('intro');
  if(!el||!root.classList.contains('intro')) return;
  try{sessionStorage.setItem('dc_intro_seen','1');}catch(e){}
  var cv=el.querySelector('canvas'),cx=cv&&cv.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2),W=0,H=0,P=[],raf=0,done=false;
  function size(){if(!cv||!cx)return;W=cv.width=Math.round(innerWidth*dpr);H=cv.height=Math.round(innerHeight*dpr);}
  size();
  for(var i=0;i<42;i++){var a=Math.random()*Math.PI*2,r=Math.max(W,H)*(.35+Math.random()*.48);P.push({x:W/2+Math.cos(a)*r,y:H/2+Math.sin(a)*r,a:a,r:Math.random()*1.8+.45,d:Math.random()*.45});}
  var t0=performance.now();
  function draw(now){if(!cx)return;var t=(now-t0)/1000;cx.clearRect(0,0,W,H);P.forEach(function(p){var k=Math.max(0,Math.min(1,(t-p.d)/1.15)),e=1-Math.pow(1-k,3),tx=W/2+Math.cos(p.a+t*.7)*Math.min(W,H)*.16,ty=H/2+Math.sin(p.a+t*.7)*Math.min(W,H)*.16,x=p.x+(tx-p.x)*e,y=p.y+(ty-p.y)*e;cx.globalAlpha=Math.min(.8,k*.9);cx.fillStyle='#ff4136';cx.beginPath();cx.arc(x,y,p.r*dpr,0,Math.PI*2);cx.fill();});if(t<2.5&&!done)raf=requestAnimationFrame(draw);}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) raf=requestAnimationFrame(draw);
  function finish(){if(done)return;done=true;cancelAnimationFrame(raf);el.classList.add('out');try{sessionStorage.setItem('dc_intro_seen','1');}catch(e){}setTimeout(function(){root.classList.remove('intro');root.classList.add('intro-done');el.classList.add('gone');},760);}
  var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timer=setTimeout(finish,reduced?1250:2550);el.querySelector('.skip').addEventListener('click',function(){clearTimeout(timer);finish();});
  addEventListener('keydown',function(e){if(e.key==='Escape'){clearTimeout(timer);finish();}},{once:true});
  addEventListener('resize',size);
})();
