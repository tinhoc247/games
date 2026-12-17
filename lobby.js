/* lobby.js – màn hình vào phòng dùng chung: toàn màn hình, đủ nhân vật, phím ảo (cách chơi chỉ hiện ở phòng chờ). Không có phần nào dính đáy. */
(function(){
  var css='.lbx{position:fixed!important;inset:0!important;z-index:900!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;overflow:hidden auto!important;display:flex!important;flex-direction:column;box-sizing:border-box;transform:none!important;animation:none!important;background:linear-gradient(135deg,#dde3ff,#f7e8f3)!important;padding:20px 16px calc(20px + var(--vkh,0px))!important}'
  +'.lbp{transform:none!important;animation:none!important;filter:none!important;backdrop-filter:none!important}.lbx>i.fl{display:none}'
  +'.lbw{width:100%;max-width:1220px;margin:auto;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start;justify-content:center}'
  +'.lbm,.lbx .lbw>.ht-guide{box-sizing:border-box;border-radius:24px;box-shadow:0 14px 34px -14px #4b32c955}'
  +'.lbm{flex:999 1 560px;max-width:840px;min-width:0;background:#fdf4dc;padding:22px 26px 28px;text-align:center;color:#5a3b1e}'
  +'.lbm h1,.lbm h2,.lbm p,.lbm .hint{color:#5a3b1e!important;margin:4px 0}'
  +'.lbx .lbw>.ht-guide{flex:1 1 330px;max-width:840px;margin:0;background:#fff}'
  +'.lbm .vkw{display:block;position:relative;margin:10px 0}.lbm .vkw>input{width:100%;box-sizing:border-box;height:62px;font-size:21px;font-weight:700;background:#fff!important;color:#333!important;border:2px solid #a9713f;border-radius:16px;padding-left:18px}'
  +'.lbm div#avs,.lbm div.avs{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:10px;width:100%;max-height:none!important;height:auto!important;overflow:visible!important;margin:14px 0!important;padding:0}'
  +'.lbm div#avs>button,.lbm div.avs>button{box-sizing:border-box;width:100%!important;max-width:72px;height:auto!important;aspect-ratio:1;justify-self:center;margin:0!important;padding:3px!important;background:none;border:3px solid transparent;border-radius:18px;box-shadow:none!important}'
  +'.lbm div#avs>button.on,.lbm div.avs>button.on{background:#fff;border-color:#e8a818}'
  +'.lbm div#avs svg,.lbm div.avs svg{display:block;width:100%;height:100%}'
  +'.lbm .lbgo{display:block!important;width:min(100%,360px)!important;min-height:60px;margin:8px auto 0!important;font-size:21px!important;font-weight:800;border:0;border-radius:16px;background:#4338ca!important;color:#fff!important;box-shadow:0 5px 0 #2e2a8f!important;cursor:pointer}'
  +'@media(max-width:600px){.lbx{padding:10px 8px calc(10px + var(--vkh,0px))!important}.lbm{padding:14px 12px 20px}.lbm div#avs,.lbm div.avs{grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:6px}}';
  css+='.lbx,.lbx>.lbw,.lbw>.lbm{zoom:1!important}.lbx>.lbw>.lbm{flex:1 1 100%;max-width:1500px;padding:14px 22px 18px}.lbm .ebadge{display:none!important}'
  +'.lbx .lbm div#avs,.lbx .lbm div.avs{grid-template-columns:repeat(auto-fill,minmax(var(--cell,62px),1fr))}'
  +'.lbx .lbm div#avs>button,.lbx .lbm div.avs>button{max-width:var(--cell,72px)}';
  css+='.lbx .lbm>*:not(.vkw):not(#avs):not(div.avs):not(.lbgo):not(#jE):not(#je):not(#msg):not(#mps):not(:has(#jN,#jn,#nm,#avs,div.avs,.lbgo)){display:none!important}';
  var s=document.createElement('style');s.textContent=css;document.head.appendChild(s);

  /* chọn cỡ nhân vật lớn nhất mà cả khung vẫn nằm gọn trong màn hình */
  function fit(){
    var c=document.querySelector('.lbx'),m=c&&c.querySelector('.lbm');if(!m)return;
    for(var z=112;z>=34;z-=3){m.style.setProperty('--cell',z+'px');if(m.offsetHeight<=c.clientHeight-40)break}
  }
  addEventListener('resize',fit);
  function scan(){
    var inp=document.querySelector('input#jN,input#jn,input#nm'),card=null;
    var w=inp&&inp.closest('.lbw');if(w)card=w.parentElement;else if(inp){card=inp.parentElement;while(card&&card!==document.body&&!card.querySelector('#avs,div.avs'))card=card.parentElement;if(card===document.body)card=null}
    document.querySelectorAll('.lbx').forEach(function(e){if(e!==card)e.classList.remove('lbx')});
    if(!card)return;
    card.classList.add('lbx');
    for(var p=card.parentElement;p&&p!==document.body;p=p.parentElement)p.classList.add('lbp');
    if(card.querySelector('.lbw')){fit();return}
    var btn=card.querySelector('#jB,#jb,#go,button[onclick="join()"],button[onclick="doJoin()"]');
    if(!btn)return;
    var wrap=document.createElement('div'),main=document.createElement('div');
    wrap.className='lbw';main.className='lbm';
    var guide=card.querySelector('.ht-guide');
    [].slice.call(card.childNodes).forEach(function(n){if(n!==guide&&!(n.matches&&n.matches('i.fl')))main.appendChild(n)});
    btn.classList.add('lbgo');
    wrap.appendChild(main);card.appendChild(wrap);
    if(guide)guide.remove(); /* hướng dẫn chỉ hiện ở phòng chờ */
    fit();
  }
  new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
  var last=0;
  setInterval(function(){
    var k=document.getElementById('vk'),h=k&&getComputedStyle(k).display!=='none'?k.offsetHeight:0;
    if(h===last)return;last=h;
    document.documentElement.style.setProperty('--vkh',h+'px');
    var c=document.querySelector('.lbx'),i=c&&c.querySelector('.vkw');
    if(h&&i)c.scrollTop+=i.getBoundingClientRect().top-24;
  },200);
  scan();
})();

/* Phòng chờ: cách chơi trải nhiều cột, tự thu nhỏ cho vừa cửa sổ (không phải cuộn). */
(function(){
  var css='.wrm{position:fixed!important;inset:0!important;z-index:900!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;box-sizing:border-box;overflow:hidden auto!important;display:block!important;transform:none!important;animation:none!important;text-align:center;background:#fdf4dc!important;color:#5a3b1e!important;padding:12px 16px!important}'
  +'.wrm>h1,.wrm>h2,.wrm>p{color:#5a3b1e!important;margin:4px 0!important}.wrm>i.fl{display:none}'
  +'.wrm>.ht-code{margin:0 auto 18px!important;padding:6px 14px}.wrm>.ht-code b{font-size:40px}'
  +'.wrm>.ht-guide{width:100%;max-width:1500px!important;margin:8px auto!important;box-sizing:border-box}'
  +'.wrm>.ht-guide .ht-body ol{columns:340px;column-gap:28px}.wrm>.ht-guide .ht-body li{break-inside:avoid}';
  css+='.wrm>*:not(.wrt):not(.ht-code):not(.ht-guide):not(#who):not(.plist):not(.chip):not(.wr-n):not(:has(input,button:not(.kick))){display:none!important}'
  +'.wrm>.wrt{font-size:30px;line-height:1.3;margin:0 0 8px!important}.wrm>.wr-n{font-weight:800;margin:8px 0 4px!important}'
  +'.wrm .chip,.wrm .pc,.wrm .people>span{display:inline-flex;align-items:center;gap:6px;margin:4px;padding:4px 10px;border-radius:12px;background:#e0f2fe;color:#0c4a6e;font-weight:700}'
  +'.wrm .chip svg,.wrm .pc svg,.wrm .people svg{width:36px;height:36px}';
  var s=document.createElement('style');s.textContent=css;document.head.appendChild(s);
  var id=(location.pathname.match(/games\/([^\/]+)/)||[])[1];
  function tidy(c){
    var g=window.HowTo&&HowTo.GUIDES[id];
    if(g&&!c.querySelector(':scope>.wrt')){var h=document.createElement('h1');h.className='wrt';h.textContent=g.icon+' '+g.name;c.insertBefore(h,c.firstChild)}
    [].forEach.call(c.children,function(e){if(e.tagName==='P'&&/trong phòng|vào phòng|quán\)/.test(e.textContent))e.classList.add('wr-n')});
  }
  function zoom(c,z){[].forEach.call(c.children,function(e){e.style.zoom=z})}
  function fit(){
    var g=document.querySelector('.ht-guide'),c=g&&g.parentElement;
    if(c&&(c===document.body||!c.querySelector(':scope>.ht-code')||c.querySelector('input#jN,input#jn,input#nm')))c=null;
    document.querySelectorAll('.wrm').forEach(function(e){if(e!==c){e.classList.remove('wrm');zoom(e,'');var t=e.querySelector(':scope>.wrt');if(t)t.remove()}});
    if(!c)return;
    c.classList.add('wrm');tidy(c);
    for(var p=c.parentElement;p&&p!==document.body;p=p.parentElement)p.classList.add('lbp');
    var z=1;zoom(c,'');
    while(z>.6&&Math.min(c.scrollHeight,g.getBoundingClientRect().bottom+c.scrollTop+120)>c.clientHeight+2){z-=.04;zoom(c,z)}
  }
  new MutationObserver(fit).observe(document.documentElement,{childList:true,subtree:true});
  addEventListener('resize',fit);document.addEventListener('toggle',fit,true);
  fit();
})();


/* Toàn màn hình từ phòng chờ; đang chơi mà thu nhỏ / chuyển tab / thoát toàn màn hình thì khoá và làm mờ. */
(function(){
  var d=document,e=d.documentElement,rq=e.requestFullscreen||e.webkitRequestFullscreen;
  var canFs=!!rq&&(d.fullscreenEnabled||d.webkitFullscreenEnabled)!==false,locked=false,ov,muted=[],ac=false;
  var id=(location.pathname.match(/games\/([^\/]+)/)||[])[1];
  function isFs(){return !!(d.fullscreenElement||d.webkitFullscreenElement)}
  function goFs(){
    if(!canFs||isFs())return;
    try{var p=rq.call(e,{navigationUI:'hide'});if(p&&p.then)p.then(check,function(x){if(x&&x.name!=='NotAllowedError'&&navigator.userActivation&&navigator.userActivation.isActive){canFs=false;check()}})}catch(x){canFs=false}
  }
  function playing(){
    try{
      if(id==='doi-vang'||id==='bao-ve')return !!ME&&!!S&&S.status==='running'&&!ENDED;
      if(id==='chay-dua'||id==='dua-xe')return !!window.__racePlaying&&window.__racePlaying();
      if(id==='kho-bau')return phase==='play';
      if(id==='cafe'){var g=d.getElementById('game'),t=d.getElementById('endTitle');return !!g&&!g.hidden&&!(t&&t.getClientRects().length)}
      return !!window.__playing&&!!window.__playing();
    }catch(x){return false}
  }
  function lock(){
    if(locked)return;locked=true;
    if(!ov){
      ov=d.createElement('div');ov.id='pzo';
      ov.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;color:#fff;background:rgba(15,23,42,.72);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);cursor:pointer;touch-action:none';
      ov.innerHTML='<div style="font-size:72px;line-height:1">🔒</div><div style="font-size:28px;font-weight:800">Game đang tạm khoá</div><div style="font-size:17px;max-width:440px;line-height:1.45">Em đã rời màn hình game. Bấm vào đây để quay lại chơi tiếp nhé!</div>';
      ov.addEventListener('click',function(ev){ev.stopPropagation();goFs();if(!canFs||isFs())unlock()});
    }
    d.body.appendChild(ov);ov.style.display='flex';e.classList.add('pz-on');
    try{if(typeof AC!=='undefined'&&AC&&AC.state==='running'){AC.suspend();ac=true}}catch(x){}
    d.querySelectorAll('video,audio').forEach(function(m){if(!m.paused){m.pause();muted.push(m)}});
    if(d.activeElement&&d.activeElement.blur)d.activeElement.blur();
    window.dispatchEvent(new Event('blur')); /* nhả các phím đang giữ */
    d.dispatchEvent(new Event('hub-lock'));
  }
  function unlock(){
    if(!locked)return;locked=false;ov.style.display='none';e.classList.remove('pz-on');
    try{if(ac)AC.resume()}catch(x){}ac=false;
    muted.forEach(function(m){var p=m.play();if(p&&p.catch)p.catch(function(){})});muted=[];
    d.dispatchEvent(new Event('hub-unlock'));
  }
  function check(){
    var away=d.hidden||(canFs&&!isFs());
    if(locked){if(!away||!playing())unlock()}
    else if(away&&playing())lock();
  }
  var st=d.createElement('style');st.textContent='html.pz-on *{animation-play-state:paused!important}';d.head.appendChild(st);
  ['visibilitychange','fullscreenchange','webkitfullscreenchange'].forEach(function(n){d.addEventListener(n,check)});
  setInterval(check,500);
  /* Trình duyệt chỉ cho vào toàn màn hình khi người chơi bấm: bắt ở nút vào phòng, phòng chờ và trong trận. */
  d.addEventListener('click',function(ev){
    var t=ev.target.closest&&ev.target.closest('button,.wrm');
    if(t&&!locked&&t.id!=='fsb'&&(t.matches('.lbgo,.wrm,#jB,#jb,#go')||t.closest('.wrm')||playing()))goFs();
  },true);
  d.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target.matches&&ev.target.matches('input#jN,input#jn,input#nm'))goFs()},true);
  new MutationObserver(function(){var w=d.querySelector('.wrm');if(w&&!w._fs){w._fs=1;goFs()}}).observe(e,{subtree:true,attributes:true,attributeFilter:['class']});
  ['keydown','keyup','keypress'].forEach(function(n){window.addEventListener(n,function(ev){if(locked){ev.stopImmediatePropagation();ev.preventDefault()}},true)});
})();
