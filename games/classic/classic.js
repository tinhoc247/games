/* Trắc nghiệm Classic – phần dùng chung: chuẩn bị câu hỏi, hiển thị, chấm điểm */
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NS='classic/', CODE=(new URLSearchParams(location.search).get('ctl')||new URLSearchParams(location.search).get('rep')||new URLSearchParams(location.search).get('code')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const TYPES=['single','multiple','list','matching','classify','selectfill','imagepoint','ordering','dragfill','classify2','blank'];
const clean=s=>String(s??'').normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim().replace(/[.]+$/,'');
/* xáo trộn cố định theo mã + số câu, để tải lại trang vẫn ra đúng thứ tự */
function perm(n,seed){let h=7;for(const c of seed)h=(h*31+c.charCodeAt(0))>>>0;const a=[...Array(n).keys()];for(let i=n-1;i>0;i--){h=(h*1664525+1013904223)>>>0;const j=(h>>>16)%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
/* tách câu hỏi thành phần công khai q (gửi học sinh) và đáp án key (chỉ admin giữ) */
function prep(x,seed){const q={type:x.type,question:x.question,img:x.image||''};let key=x.answer;const lab=v=>v&&typeof v=='object'?v.label||'':v;
  if(x.type=='single'||x.type=='multiple'){const p=perm(x.options.length,seed),inv=k=>p.indexOf(+k);if(x.options.every(o=>/^(đúng|sai|true|false)\.?$/i.test(lab(o).trim())))p.sort((a,b)=>a-b);q.options=p.map(k=>lab(x.options[k]));const oi=x.optionImages;if(oi)q.oimg=p.map(k=>oi[k]?.src||oi[k]||'');key=x.type=='single'?inv([].concat(key)[0]):[].concat(key).map(inv)}
  if(x.type=='list')q.items=x.items.map(i=>({l:i.label,o:i.options})),key=x.items.map(i=>i.answer);
  if(x.type=='matching'){const p=perm(x.right.length,seed),o=p.map(k=>lab(x.right[k]));q.items=x.left.map(l=>({l:lab(l),o}));key=x.left.map((_,i)=>p.indexOf(+x.correctMap[i]))}
  if(x.type=='classify'){q.items=x.items.map(lab);q.zones=x.zones.map(lab)}
  if(x.type=='selectfill'){q.tpl=x.template;q.options=x.options;if(x.blankOptions)q.allow=x.blankOptions.map(b=>b.allowed)}
  if(x.type=='imagepoint')key={pts:x.points,a:[].concat(x.answer)};
  if(x.type=='ordering'){const o=x.answerOrder||x.items.map((_,i)=>i),p=perm(x.items.length,seed);if(p.every((v,i)=>v==o[i]))p.push(p.shift());q.items=p.map(k=>lab(x.items[k]));key=o.map(k=>p.indexOf(+k))}
  if(x.type=='classify2'){q.items=x.items.map(i=>({t:lab(i),img:i?.image||''}));q.zones=x.zones.map(lab)}
  if(x.type=='dragfill'){q.options=x.options.map(lab);q.tpl=x.template||'';if(x.layout=='email')q.tpl=[...(x.emailFields||[]).map(f=>f.label+': {'+f.blank+'}'),'Chủ đề: '+(x.emailSubject||''),x.emailGreeting||'','{'+x.emailContentBlank+'}',x.emailSign||''].join('\n')}
  if(x.type=='blank'){q.tpl=x.template;key=x.answer.map(a=>[].concat(a))}
  if(x.orderIndependent&&x.type=='dragfill')q.any=true;
  return{q,key,ex:x.explain||''}}
function grade(t,key,a,q){if(a==null)return false;
  const same=list=>Array.isArray(a)&&key.every((k,i)=>a[i]!=null&&list[a[i]]===list[k]);
  if(t=='ordering')return same(q.items);
  if(t=='dragfill'){if(!q.any)return same(q.options);const s=v=>JSON.stringify(v.map(i=>q.options[i]??null).sort());return Array.isArray(a)&&s(a)===s(key)}
  if(t=='classify2')return same(q.zones);
  if(t=='blank')return Array.isArray(a)&&key.every((k,i)=>k.some(v=>clean(v)==clean(a[i])));
  if(t=='single')return a===key;
  if(t=='multiple')return Array.isArray(a)&&a.length==key.length&&key.every(k=>a.includes(k));
  if(t=='imagepoint')return key.a.some(i=>{const p=key.pts[i],x=p.x??100-(p.right||0)-(p.width||0);return p.width==null?Math.hypot(a.x-x,a.y-p.y)<5:a.x>=x&&a.x<=x+p.width&&a.y>=p.y&&a.y<=p.y+p.height});
  return Array.isArray(a)&&[].concat(key).every((k,i)=>[].concat(k).includes(a[i]))}
function ansText(q,key){const t=q.type;
  if(t=='single')return[q.options[key]];
  if(t=='multiple')return key.map(k=>q.options[k]);
  if(t=='list'||t=='matching')return q.items.map((r,i)=>r.l+' → '+r.o[[].concat(key[i])[0]]);
  if(t=='classify')return q.items.map((s,i)=>s+' → '+q.zones[key[i]]);
  if(t=='selectfill')return[q.tpl.replace(/\{(\d+)\}/g,(m,k)=>'['+q.options[key[k]]+']')];
  const fill=f=>[q.tpl.replace(/\{(\d+)\}/g,(m,k)=>'['+f(k)+']')];
  if(t=='dragfill')return fill(k=>q.options[key[k]]).concat(q.any?['Các từ có thể đổi chỗ cho nhau.']:[]);
  if(t=='blank')return fill(k=>key[k].join(' / '));
  if(t=='ordering')return key.map((k,i)=>(i+1)+'. '+q.items[k]);
  if(t=='classify2')return q.items.map((s,i)=>(s.t||'Hình '+(i+1))+' → '+q.zones[key[i]]);
  return key.a.map(i=>key.pts[i].label||'Vùng khoanh trên hình')}
/* câu trả lời học sinh đã chọn, cùng dạng chữ với ansText để so sánh với đáp án đúng */
function mineText(q,a){try{if(!q)return null;if(a==null)return['Em chưa trả lời câu này.'];
  if(q.type=='imagepoint')return['Vị trí em đã chọn trên hình.'];
  if(q.type=='blank')return ansText(q,a.map(x=>[x||'(để trống)']));
  return ansText({...q,any:false},a)}catch(e){return null}}
/* vẽ câu hỏi; trả về hàm đọc đáp án (null = chưa chọn đủ) */
function draw(box,q,lock){const t=q.type,d=lock?' disabled':'';let get;
  const sel=(o,i,ok)=>`<select data-i="${i}"${d}><option value="">Chọn…</option>${o.map((v,j)=>ok&&!ok.includes(j)?'':`<option value="${j}">${esc(v)}</option>`).join('')}</select>`;
  let h=`<h2>${esc(q.question)}</h2>`;if(q.img)h+=`<div class="pic"><img src="${esc(q.img)}" alt="Hình của câu hỏi"></div>`;
  if(t=='single'||t=='multiple')h+=`<p class="tip">${t=='single'?'Chọn 1 đáp án':'Chọn tất cả đáp án đúng'}</p><div class="opts">${q.options.map((o,i)=>`<label><input type="${t=='single'?'radio':'checkbox'}" name="o" value="${i}"${d}><span>${q.oimg?.[i]?`<img src="${esc(q.oimg[i])}" alt="">`:''}${esc(o)}</span></label>`).join('')}</div>`;
  if(t=='list'||t=='matching')h+=q.items.map((r,i)=>`<div class="row"><span>${esc(r.l)}</span>${sel(r.o,i)}</div>`).join('');
  if(t=='selectfill')h+=`<p class="fill">${esc(q.tpl).replace(/\{(\d+)\}/g,(m,k)=>sel(q.options,k,q.allow?.[k]))}</p>`;
  if(t=='blank')h+=`<p class="fill">${esc(q.tpl).replace(/\{(\d+)\}/g,(m,k)=>`<input data-i="${k}" maxlength="60" autocomplete="off" aria-label="Chỗ trống ${+k+1}"${d}>`)}</p>`;
  const drag=['classify','classify2','dragfill','ordering'].includes(t);if(drag)h+='<div class="dd"></div>';
  box.innerHTML=h;box.dataset.lock=lock?'1':'';if(drag)return dragger(box,q);const all=s=>[...box.querySelectorAll(s)],full=a=>a.length&&a.every(v=>v!=null)?a:null;
  if(t=='single')get=()=>{const c=box.querySelector('input:checked');return c?+c.value:null};
  else if(t=='multiple')get=()=>{const a=all('input:checked').map(e=>+e.value);return a.length?a:null};
  else if(t=='imagepoint'){let p=null;const w=box.querySelector('.pic');if(w&&!lock)w.onclick=e=>{const r=w.getBoundingClientRect();p={x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100};let m=w.querySelector('i')||w.appendChild(document.createElement('i'));m.style.left=p.x+'%';m.style.top=p.y+'%'};get=()=>p}
  else if(t=='blank')get=()=>full(all('input').sort((a,b)=>a.dataset.i-b.dataset.i).map(e=>e.value.trim()||null));
  else get=()=>{const a=[];all('select').forEach(s=>a[s.dataset.i]=s.value===''?null:+s.value);return full(Array.from(a,v=>v??null))};
  return get}
/* kéo thả bằng chuột; cũng có thể bấm chọn thẻ rồi bấm vào ô */
function dragger(box,q){const t=q.type,el=box.querySelector('.dd'),zone=t=='classify',ord=t=='ordering';
  const words=zone?q.items:t=='dragfill'?q.options:q.zones,n=zone?q.items.length:t=='dragfill'?(q.tpl.match(/\{\d+\}/g)||[]).length:q.items?.length;
  const v=ord?q.items.map((_,i)=>i):Array(n).fill(null);let pick=null;
  const chip=(c,x='')=>`<span class="chip${pick===c?' on':''}" draggable="true" data-c="${c}">${x}${esc(words[c])}</span>`;
  const slot=i=>`<span class="slot" data-t="${i}">${v[i]!=null?chip(v[i]):''}</span>`;
  function paint(){
    if(ord){el.innerHTML=v.map((c,i)=>`<div class="item" draggable="true" data-c="${i}" data-t="${i}">☰ ${esc(q.items[c])}</div>`).join('');return}
    const free=words.map((_,c)=>c).filter(c=>zone?v[c]==null:t=='classify2'||!v.includes(c));
    let h=`<div class="tray" data-t="-1">${free.map(c=>chip(c)).join('')}</div>`;
    if(zone)h+=q.zones.map((z,k)=>`<div class="zone" data-t="${k}"><b>${esc(z)}</b><div>${v.map((x,c)=>x===k?chip(c):'').join('')}</div></div>`).join('');
    else if(t=='classify2')h+=q.items.map((s,i)=>`<div class="row"><span>${s.img?`<img src="${esc(s.img)}" alt="">`:''}${esc(s.t)}</span>${slot(i)}</div>`).join('');
    else h+=`<p class="fill">${esc(q.tpl).replace(/\{(\d+)\}/g,(m,k)=>slot(+k))}</p>`;
    el.innerHTML=h}
  function move(c,to){if(box.dataset.lock||c==null)return;
    if(ord){if(to<0)return;v.splice(to,0,v.splice(c,1)[0])}
    else if(zone)v[c]=to<0?null:to;
    else{if(t=='dragfill')v.forEach((x,i)=>{if(x===c)v[i]=null});if(to>=0)v[to]=c}
    pick=null;paint()}
  let from=null,src=null;
  el.ondragstart=e=>{const c=e.target.closest('[data-c]');from=+c.dataset.c;src=c.closest('.slot')?.dataset.t;e.dataTransfer.setData('text','')};
  el.ondragover=e=>e.preventDefault();
  el.ondrop=e=>{e.preventDefault();const d=e.target.closest('[data-t]');if(!d||from==null||box.dataset.lock)return;if(t=='classify2'&&src!=null)v[src]=null;move(from,+d.dataset.t);from=null};
  el.onclick=e=>{if(box.dataset.lock)return;const c=e.target.closest('[data-c]'),d=e.target.closest('[data-t]');
    if(ord){if(!c)return;if(pick===null){pick=+c.dataset.c;c.classList.add('on')}else move(pick,+c.dataset.c);return}
    if(pick!==null&&d)return move(pick,+d.dataset.t);
    if(!c)return;const s=c.closest('[data-t]');
    if(s.classList.contains('tray')){pick=pick===+c.dataset.c?null:+c.dataset.c;paint()}
    else if(zone)move(+c.dataset.c,-1);else{v[+s.dataset.t]=null;paint()}};
  paint();return()=>v.every(x=>x!=null)?v.slice():null}
const face=id=>Object.hasOwn(AVD,id)?avH(id):'';
const people=l=>`<p><b>${l.length} bạn đã vào phòng</b></p><div class="people">${l.map(p=>`<span>${face(p.a)}${esc(p.n)}</span>`).join('')}</div>`;
const put=(e,h)=>{if(e&&e.__h!==h){e.__h=h;e.innerHTML=h}};
const rank=b=>Object.entries(b||{}).map(([id,v])=>({id,...v})).sort((a,b)=>b.s-a.s||b.r-a.r);
const table=(b,me,top,tm)=>`<table><tr><th>Hạng</th><th>Tên</th><th>Câu đúng</th><th>Điểm</th>${tm?'<th>Thời gian</th>':''}</tr>${rank(b).map((p,i)=>[p,i]).filter(([p,i])=>!top||i<top||p.id==me).map(([p,i],k)=>`<tr style="--i:${k}" class="${p.id==me?'me':''}"><td>${['🥇','🥈','🥉'][i]||i+1}</td><td>${face(p.a)} ${esc(p.n)}</td><td>${p.q?p.r+'/'+p.q:p.r}</td><td>${p.s}</td>${tm?`<td>${tm[p.id]!=null?secTxt(tm[p.id]):'—'}</td>`:''}</tr>`).join('')}</table>`;
/* giải thích: mỗi ý một dòng (tách theo xuống dòng, dấu ; và hết câu), viết hoa đầu dòng và có dấu chấm cuối */
const expParts=s=>String(s??'').split(/\n+/).flatMap(l=>l.split(/;\s*|(?<=[^\d][.!?])\s+(?=\p{Lu})/u)).map(x=>x.trim()).filter(Boolean).map(x=>{x=x[0].toUpperCase()+x.slice(1);return /[.!?:…)]$/.test(x)?x:x+'.'});
const expHtml=s=>{const p=expParts(s);return p.length<2?`<p>${esc(s)}</p>`:`<ul class="exp-l">${p.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`};
const secTxt=s=>(Math.round(s*10)/10).toString().replace('.',',')+' giây';
const solution=v=>`<div class="sol">${v.mine?`<div class="mine ${v.okm?'ok':'no'}"><b>${v.okm?'✔':'✘'} Em đã chọn</b><ul>${v.mine.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>`:''}<div class="ans"><b>✔ Đáp án đúng</b><ul>${v.ans.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>${v.ex?`<div class="exp"><b>💡 Giải thích</b>${expHtml(v.ex)}</div>`:''}</div>`;
const summary=s=>`<h2>Những câu bị sai nhiều</h2>${(s||[]).map(v=>`<details><summary><b class="${v.pc>=50?'hi':''}">${v.pc}% sai</b> Câu ${v.i+1}: ${esc(v.q)}</summary>${solution(v)}</details>`).join('')||'<p>Chưa có câu nào được chấm.</p>'}`;
/* đồng hồ theo giờ máy chủ, để máy chỉnh sai giờ vẫn đếm đúng */
let OFF=0,CLOCK;const now=()=>Date.now()+OFF;
async function syncClock(path){const a=Date.now(),s=await Hub.fb(path,'PUT',{'.sv':'timestamp'});OFF=s-(a+Date.now())/2}
/* chuông: trình duyệt chỉ cho phát tiếng sau khi người dùng đã bấm vào trang */
let AC;addEventListener('pointerdown',()=>{try{AC=AC||new AudioContext();AC.resume()}catch(e){}});
function beep(f,at=0){if(!AC||AC.state!='running')return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+at;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.16)}
function countdown(end,done,dur,quiet){clearInterval(CLOCK);if(!end)return;let last;const warn=Math.min(10,Math.ceil(dur/2));
  const run=()=>{const ms=Math.max(0,end-now()),s=Math.ceil(ms/1000),e=$('#time');
    if(e){if(!e.firstElementChild)e.innerHTML='<span role="timer"></span><div class="bar"><i></i></div>';e.firstChild.textContent='⏱ '+s+' giây'+(s&&s<=5?' – Sắp hết giờ!':'');e.querySelector('i').style.width=Math.min(100,ms/dur/10)+'%';e.className=s<=5?'alarm':s<=warn?'warn':''}
    if(s!==last){last=s;if(!quiet?.()){if(!s)beep(300);else if(s<=5){beep(1050);beep(1050,.2)}else if(s==warn)beep(700)}}
    if(!s){clearInterval(CLOCK);done()}};CLOCK=setInterval(run,200);run()}

/* ---- dùng chung cho admin và học sinh: ảnh trong thư viện, bảng xếp hạng chế độ tự luyện ---- */
async function url(s){if(!s||/^(https?|data):/.test(s))return s||'';const m=s.match(/^lib:(\w+):(\w+)$/);return m?await Hub.fb('libimg/'+m[1]+'/'+m[2])||'':'https://cdn.jsdelivr.net/gh/tinhoc247/ic3-images@main/'+encodeURI(s)}
async function images(x){x.image=await url(x.image||x.preImage);for(const i of x.items||[])if(i?.image)i.image=await url(i.image);const o=x.optionImages;if(o)for(const k in o)o[k]=await url(o[k]?.src||o[k]);return x}
/* Tự luyện: mỗi bạn ghi 1 bản ghi tiến độ ở self/<mã>/<id> = {a:JSON{n,a,s,r,c,t}} (s điểm, r câu đúng, c số câu đã làm, t tổng ms) */
const SC='sc',PTS=100;
async function selfBoard(at,extra){const A=await at('self')||{},b={};
  for(const id in extra||{})b[id]={n:extra[id].name||'',a:extra[id].av||'',s:0,r:0,c:0,t:0};
  for(const id in A){try{const v=JSON.parse(A[id].a);b[id]={n:String(v.n||'').slice(0,20),a:v.a||'',s:+v.s||0,r:+v.r||0,c:+v.c||0,t:+v.t||0}}catch(e){}}
  return Object.entries(b).filter(([,v])=>v.n).map(([id,v])=>({id,...v})).sort((a,b)=>b.s-a.s||b.r-a.r||a.t-b.t||b.c-a.c)}
const tableSelf=(l,me,N)=>l.length?`<table><tr><th>Hạng</th><th>Tên</th><th>Tiến độ</th><th>Câu đúng</th><th>Điểm</th></tr>${l.map((p,i)=>`<tr style="--i:${i}" class="${p.id==me?'me':''}"><td>${['🥇','🥈','🥉'][i]||i+1}</td><td>${face(p.a)} ${esc(p.n)}</td><td>${p.c}/${N}${p.c>=N?' ✓':''}</td><td>${p.r}/${N}</td><td>${p.s}</td></tr>`).join('')}</table>`:'<p>Chưa có bạn nào vào.</p>';
