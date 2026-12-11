/* qfit.js – đi cùng qfit.css, dùng chung cho TẤT CẢ game (v1.27).
   1) Gắn class "qf" lên hộp thoại CÂU HỎI (#modal .box có <h3> + đáp án/nút kiểm tra) để qfit.css áp dụng.
   2) Thay các ô <select> của câu hỏi nối / điền chỗ trống bằng ô chọn TỰ XUỐNG HÀNG:
      <select> gốc vẫn còn (ẩn) và luôn giữ đúng giá trị, nên code chấm điểm của từng game không phải sửa gì. */
(function(){
  'use strict';
  var d=document,dd=null,ddFor=null;
  var Q='.opt,.tbar,#ol,#fa,.area,.rw,#chk';
  var SEL=/^(sel|sf)\d+$/;

  function isQuestion(box){return !!(box.querySelector('h3')&&box.querySelector(Q))}

  function label(s){
    var o=s.options[s.selectedIndex];
    if(!o||s.value==='')return null;
    return o.text;
  }
  function sync(s){
    var w=s._qf;if(!w)return;
    var b=w.firstChild,t=label(s);
    var txt=t===null?'Chọn đáp án…':t,sp=b.firstChild;
    if(sp.textContent!==txt)sp.textContent=txt;   /* chỉ ghi khi đổi, tránh vòng lặp MutationObserver */
    if(b.classList.contains('ph')!==(t===null))b.classList.toggle('ph',t===null);
    if(b.disabled!==!!s.disabled)b.disabled=!!s.disabled;
  }

  function enhance(s){
    if(s._qf||!SEL.test(s.id||''))return;
    var w=d.createElement('span');w.className='qf-sw'+(s.closest('.area')?' in':'');
    var b=d.createElement('button');b.type='button';b.className='qf-b';
    b.innerHTML='<span></span><i>▾</i>';
    b.setAttribute('aria-haspopup','listbox');
    w.appendChild(b);
    s.parentNode.insertBefore(w,s.nextSibling);
    s.style.display='none';s._qf=w;
    b.addEventListener('click',function(e){e.stopPropagation();if(s.disabled)return;dd&&ddFor===s?closeDd():openDd(s,b)});
    b.addEventListener('keydown',function(e){if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!s.disabled){e.preventDefault();openDd(s,b)}});
    sync(s);
  }

  function closeDd(){if(dd){dd.remove();dd=null;ddFor=null}}

  function openDd(s,b){
    closeDd();
    dd=d.createElement('div');dd.className='qf-dd';dd.setAttribute('role','listbox');ddFor=s;
    Array.prototype.forEach.call(s.options,function(o,i){
      var it=d.createElement('div');
      it.className='qf-o'+(o.value===''?' nil':'')+(i===s.selectedIndex&&o.value!==''?' on':'');
      it.tabIndex=-1;it.setAttribute('role','option');
      it.textContent=o.value===''?'— Bỏ chọn —':o.text;
      it.addEventListener('click',function(e){
        e.stopPropagation();s.value=o.value;closeDd();
        s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));
        sync(s);try{b.focus({preventScroll:true})}catch(x){}
      });
      dd.appendChild(it);
    });
    d.body.appendChild(dd);
    /* đặt vị trí: ngay dưới ô chọn (hoặc phía trên nếu dưới không đủ chỗ), rộng ít nhất 260px, không tràn màn hình */
    var vw=d.documentElement.clientWidth||innerWidth,vh=innerHeight,r=b.getBoundingClientRect(),
        w=Math.min(Math.max(r.width,Math.min(560,vw-16)),vw-16),
        left=Math.max(8,Math.min(r.left,vw-w-8)),
        below=vh-r.bottom-8,above=r.top-8,
        want=Math.min(dd.scrollHeight+8,vh*.7),
        down=below>=Math.min(want,260)||below>=above,
        room=Math.max(120,down?below:above);
    dd.style.width=w+'px';dd.style.left=left+'px';
    dd.style.maxHeight=Math.min(room,vh*.7)+'px';
    if(down)dd.style.top=(r.bottom+4)+'px';else dd.style.bottom=(vh-r.top+4)+'px';
    var on=dd.querySelector('.qf-o.on');if(on)dd.scrollTop=Math.max(0,on.offsetTop-40);
  }

  d.addEventListener('pointerdown',function(e){if(dd&&!dd.contains(e.target)&&!(e.target.closest&&e.target.closest('.qf-b')))closeDd()},true);
  d.addEventListener('keydown',function(e){
    if(!dd)return;
    if(e.key==='Escape'){e.stopPropagation();closeDd();return}
    var items=Array.prototype.slice.call(dd.querySelectorAll('.qf-o')),i=items.indexOf(d.activeElement);
    if(e.key==='ArrowDown'){e.preventDefault();(items[i+1]||items[0]).focus()}
    else if(e.key==='ArrowUp'){e.preventDefault();(items[i-1]||items[items.length-1]).focus()}
    else if((e.key==='Enter'||e.key===' ')&&i>=0){e.preventDefault();items[i].click()}
  },true);
  addEventListener('resize',closeDd);
  d.addEventListener('scroll',function(e){if(dd&&!dd.contains(e.target))closeDd()},true);

  function scan(){
    var modal=d.getElementById('modal');if(!modal)return;
    Array.prototype.forEach.call(modal.querySelectorAll('.box'),function(box){
      var q=isQuestion(box);
      if(box.classList.contains('qf')!==q)box.classList.toggle('qf',q);
      if(q)Array.prototype.forEach.call(box.querySelectorAll('select'),function(s){enhance(s);if(s._qf)sync(s)});
    });
    if(dd&&ddFor&&!d.body.contains(ddFor))closeDd();
  }

  function start(){
    var modal=d.getElementById('modal');
    if(!modal){return}
    new MutationObserver(scan).observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
    scan();
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
})();
