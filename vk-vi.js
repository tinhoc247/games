/* Bộ gõ Telex / VNI cho bàn phím ảo (#vk) – dùng chung cho phòng chờ mọi game */
(function(){
let IM='telex';try{IM=localStorage.getItem('vkIM')||IM}catch(e){}
const T=['\u0301','\u0300','\u0309','\u0303','\u0323'],V=/[aăâeêioôơuưy]/i,MK=/[ăâêôơư]/i;
const nfc=s=>s.normalize('NFC'),like=(c,n)=>c===c.toLowerCase()?n:n.toUpperCase();
function split(w){let tone=-1;const b=[...w].map(c=>{const d=[...c.normalize('NFD')].filter(x=>{const i=T.indexOf(x);if(i<0)return true;tone=i;return false});return nfc(d.join(''))});return{b,tone}}
function place(b,tone){if(tone<0)return b.join('');let s=0;const w=b.join('').toLowerCase();if(/^(qu|gi)[aăâeêioôơuưy]/.test(w))s=2;
  const v=[];for(let i=s;i<b.length;i++){if(V.test(b[i]))v.push(i);else if(v.length)break}if(!v.length)return b.join('');
  const m=v.filter(i=>MK.test(b[i])),last=v[v.length-1];
  const i=m.length?m[m.length-1]:v.length==1?v[0]:last<b.length-1?last:v.length==3?v[1]:v[0];
  return b.map((c,j)=>j==i?nfc(c+T[tone]):c).join('')}
/* đổi nguyên âm cuối cùng khớp trong bảng; gõ lại lần nữa thì bỏ dấu và giữ phím */
function mark(b,map){for(let i=b.length-1;i>=0;i--){const l=b[i].toLowerCase(),to=map[l];if(to){
    if(to==='ơ'&&i&&b[i-1].toLowerCase()==='u')b[i-1]=like(b[i-1],'ư');b[i]=like(b[i],to);return 1}
    for(const k in map)if(map[k]===l){if(l==='ơ'&&i&&b[i-1].toLowerCase()==='ư')b[i-1]=like(b[i-1],'u');b[i]=like(b[i],k);return 2}}return 0}
function type(word,k,mode){let{b,tone}=split(word);const c=k.toLowerCase(),has=b.some(x=>V.test(x));let r=0,t=-2;
  if(mode==='telex'){t='sfrxj'.indexOf(c);if(c==='z'&&tone>=0){tone=-1;r=1}
    else if(t>=0&&has){if(tone===t){tone=-1;r=2}else{tone=t;r=1}}
    else if('aeo'.includes(c))r=mark(b,{[c]:{a:'â',e:'ê',o:'ô'}[c]});
    else if(c==='w'){r=mark(b,{a:'ă',o:'ơ',u:'ư'});if(!r&&!has){b.push(like(k,'ư'));r=1}}
    else if(c==='d'&&/^[dđ]/i.test(b[0]||'')){const d=b[0].toLowerCase()==='đ';b[0]=like(b[0],d?'d':'đ');r=d?2:1}}
  else if(mode==='vni'){t='12345'.indexOf(c);if(c==='0'&&tone>=0){tone=-1;r=1}
    else if(t>=0&&has){if(tone===t){tone=-1;r=2}else{tone=t;r=1}}
    else if(c==='6')r=mark(b,{a:'â',e:'ê',o:'ô'});else if(c==='7')r=mark(b,{o:'ơ',u:'ư'});else if(c==='8')r=mark(b,{a:'ă'});
    else if(c==='9'&&/^[dđ]/i.test(b[0]||'')){const d=b[0].toLowerCase()==='đ';b[0]=like(b[0],d?'d':'đ');r=d?2:1}}
  if(r!==1)b.push(k);          /* không biến đổi (hoặc hoàn tác) → thêm chữ như thường */
  return place(b,tone)}
window.vkType=type;
function bar(){const K=document.getElementById('vk');if(!K||!K.classList.contains('full')||K.querySelector('.vim'))return;
  K.insertAdjacentHTML('afterbegin','<div class="vr vim">'+[['telex','Telex'],['vni','VNI'],['off','Tắt dấu']].map(([v,n])=>'<button type="button" data-im="'+v+'"'+(v===IM?' class="on"':'')+'>'+n+'</button>').join('')+'</div>')}
new MutationObserver(bar).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('#vk button');if(!x)return;
  if(x.dataset.im){e.stopPropagation();IM=x.dataset.im;try{localStorage.setItem('vkIM',IM)}catch(_){}
    x.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===x));return}
  const k=x.getAttribute('data-k'),inp=document.querySelector('input[inputmode="none"]');
  if(IM==='off'||!k||!/^[a-z0-9]$/i.test(k)||!inp||inp.type==='password'||!x.closest('#vk.full'))return;
  const v=inp.value,cut=v.lastIndexOf(' ')+1,nv=v.slice(0,cut)+type(v.slice(cut),k,IM);
  if(nv===v+k)return;                              /* chữ thường: để bàn phím tự xử lý */
  e.stopPropagation();if(nv.length>(+inp.getAttribute('maxlength')||99))return;
  inp.value=nv;inp.dispatchEvent(new Event('input',{bubbles:true}))},true);
})();
