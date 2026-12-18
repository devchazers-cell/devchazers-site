/* DevChazers visual helpers: responsive navigation and subtle brand-red particles. */
(function () {
  var b = document.getElementById('burger'), n = document.querySelector('#hd nav');
  if (b && n) {
    var close = function () { n.classList.remove('open'); b.textContent = '☰'; b.setAttribute('aria-expanded', 'false'); };
    b.addEventListener('click', function () {
      var o = n.classList.toggle('open'); b.textContent = o ? '✕' : '☰'; b.setAttribute('aria-expanded', String(o));
    });
    n.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    addEventListener('hashchange', close);
  }
  var cv = document.getElementById('particles'); if (!cv) return;
  var cx = cv.getContext('2d'), W = 0, H = 0, P = [], reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function size() {
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
    var sx = W ? w / W : 1, sy = H ? h / H : 1; W = cv.width = w; H = cv.height = h;
    P.forEach(function (p) { p.x *= sx; p.y *= sy; }); return true;
  }
  function reset(){ P=[]; for(var i=0;i<(innerWidth<700?24:42);i++) P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.18,vy:(Math.random()-.5)*.18,r:Math.random()*1.4+.5,a:Math.random()*.35+.12}); }
  size(); reset();
  function draw(){
    cx.clearRect(0,0,W,H);
    for(var i=0;i<P.length;i++){
      var p=P[i]; if(!reduce){p.x+=p.vx;p.y+=p.vy;}
      if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;
      cx.beginPath();cx.arc(p.x,p.y,p.r,0,Math.PI*2);cx.fillStyle='rgba(255,59,48,'+p.a+')';cx.fill();
    }
  }
  addEventListener('resize',function(){if(size())reset();});
  if(reduce){draw();return;}
  (function loop(){if(!document.hidden&&cv.getBoundingClientRect().bottom>0)draw();requestAnimationFrame(loop);})();
})();
