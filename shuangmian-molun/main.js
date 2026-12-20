'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
let entry,m,s,timer=null,flash,dir=matchMedia('(pointer:coarse)').matches?1:0;
const games=new Map(),frames=all('.frame'),status=t=>$('#status').textContent=t;
const reverse=([i,k])=>[i,-k],sideName=i=>i?'背面':'正面';
let enabled=true,trial=null;
function clearTrial(){
 if(!trial)return;
 for(const a of trial.animations)a.cancel();
 clearTimeout(trial.timeout);
 trial=null;
 for(const btn of all('.trial'))btn.textContent='试转一格';
}
function renderLinks(){
 $('#boards').classList.toggle('guided',enabled);
 $('.link-panel').classList.toggle('inactive',!enabled);
 $('#links').setAttribute('aria-pressed',enabled);
 frames.forEach((frame,side)=>{
  const plan=transmission(m,s,side);
  const fig=frame.closest('figure'),ids=[...plan.drives].map(d=>d.idx+1);
  fig.querySelector('.effects').textContent=enabled?'联动 '+plan.turns.size+' 盘':'';
  fig.querySelector('.owners').textContent=ids.length?'本面杆位　'+ids.join('、')+' 号':'杆都在对面，本面不联动';
  fig.querySelector('.trial').disabled=!ids.length;
  frame.querySelector('.cables').innerHTML=enabled?cableArt(plan,side):'';
  frame.querySelectorAll('[data-gate]').forEach(el=>{
   const ix=Number(el.dataset.gate),here=s.face[ix]===side;
   el.classList.toggle('coupled',enabled&&here);
   el.setAttribute('aria-pressed',String(here));
   el.setAttribute('aria-label',(ix+1)+' 号杆在'+(here?'本面':'对面')+'，点击移到'+(here?'对面':'本面'));
   el.querySelector('.cap circle').setAttribute('fill','url(#board'+side+'-'+(here?'sky':'ruby')+')');
  });
  frame.querySelectorAll('.wheel').forEach(el=>{
   const d=m.nodes[Number(el.dataset.k)],sign=enabled?(plan.turns.get(d)||0)*(dir||1):0;
   if(d.kind==='drive')el.setAttribute('aria-disabled',String(!plan.drives.has(d)));
   el.classList.toggle('engaged',!!sign);
   el.classList.toggle('cw',sign===1);
   el.classList.toggle('ccw',sign===-1);
   const arrow=el.querySelector('.motion');
   if(arrow.dataset.sign!==String(sign)){
    arrow.innerHTML=sign?motionArc(d.r,sign):'';
    arrow.dataset.sign=String(sign);
   }
  });
 });
}
function testStep(side){
 if(trial?.side===side){clearTrial();status('试转已结束，盘面保持原位。');return}
 stop();
 const plan=chain(m,s,side),animations=[];
 if(!plan.drives.size)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const duration=reduced?1050:2050;
 for(const [d,sign] of plan.turns){
  const rotor=frames[side].querySelector('[data-k="'+d.k+'"] .rotor');
  const base=30*s.pos[side][d.k],dest=base+sign*30*(dir||1);
  const pose=(deg,offset)=>({transform:'rotate('+deg+'deg)',offset});
  const keyframes=[pose(base,0),pose(dest,reduced ? .01 : .34),pose(dest,reduced ? .99 : .69),pose(base,1)];
  animations.push(rotor.animate(keyframes,{duration,easing:'ease-in-out'}));
 }
 all('.trial')[side].textContent='结束试转';
 status(sideName(side)+'试转 '+plan.turns.size+' 盘，自动回位，不计步。');
 trial={side,animations,timeout:setTimeout(()=>{
  clearTrial();status('试转已回位。可以移动拨杆后再对比。');
 },duration+60)};
}
all('.trial').forEach((btn,side)=>btn.onclick=()=>testStep(side));
$('#links').onclick=()=>{clearTrial();enabled=!enabled;renderLinks()};
function time(){
 const x=Math.floor((entry.elapsed+(entry.start?Date.now()-entry.start:0))/1000);
 $('#time').textContent=String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
}
function pause(){
 if(entry&&entry.start){entry.elapsed+=Date.now()-entry.start;entry.start=0;time()}
}
function tick(){if(!entry.start&&!timer)entry.start=Date.now()}
function stop(){clearTrial();clearTimeout(timer);timer=null;$('#auto').textContent='自动演示'}
function paint(r=null){
 clearTimeout(flash);
 const scores=tally(m,s);
 frames.forEach((frame,side)=>{
  all('figure b')[side].textContent=scores[side]+' / '+m.nodes.length;
  all('.track div')[side].style.width=scores[side]/m.nodes.length*100+'%';
  frame.querySelectorAll('.wheel').forEach(el=>{
   const k=+el.dataset.k,v=s.pos[side][k],rot=el.querySelector('.rotor');
   rot.style.transform='rotate('+(30*v)+'deg)';
   el.classList.toggle('off',!!mod(v));
   el.classList.toggle('lit',!!r&&r.side===side&&r.turns.has(m.nodes[k]));
  });
 });
 renderLinks();
 if(r)flash=setTimeout(()=>all('.lit').forEach(el=>el.classList.remove('lit')),550);
 $('#undo').disabled=!entry.hist.length;$('#again').disabled=!entry.seq.length;
 $('#moves').textContent=entry.hist.filter(a=>a[1]).length;
 time();
}
function done(){
 pause();$('#won p').textContent=m.t.name+' · 用时 '+$('#time').textContent+' · 转动 '+$('#moves').textContent+' 次';
 status('正反两面已全部归位。');$('#won').showModal()
}
function move(id,delta,side){
 stop();
 if(delta&&s.face[id]!==side){
  status((id+1)+' 号杆在对面。先点编号把杆移到本面，再转金轮。');
  return;
 }
 tick();
 const a=[id,delta],r=act(m,s,a);entry.hist.push(a);paint(r);
 if(r&&win(m,s))done();
 else if(r)status(sideName(side)+'的 '+r.drives.size+' 只金轮一起转，共带动 '+r.turns.size+' 盘。对面保持不动。');
 else status((id+1)+' 号杆已移到'+sideName(s.face[id])+'。正反两面的杆位已同步更新。');
}
function mount(){
 frames.forEach((el,side)=>{
  el.innerHTML=draw(m,side,s,'board');
  el.querySelectorAll('[data-gate],[data-drive]').forEach(b=>{
   const gate=b.hasAttribute('data-gate'),id=Number(gate?b.dataset.gate:b.dataset.drive);
   const direction=e=>{
    const rc=b.getBoundingClientRect();
    return dir||(e.clientX<rc.left+rc.width/2?-1:1);
   };
   b.onclick=e=>move(id,gate?0:direction(e),side);
   b.onkeydown=e=>{if(['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();move(id,gate?0:e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:dir||1,side)
   }};
  });
 });
 paint();
}
function reset(kind){
 stop();pause();
 let obj=kind==='new'?generate(m):kind==='again'?{s:structuredClone(entry.orig),seq:entry.seq}:{s:start(m),seq:[]};
 s=obj.s;entry={s,seq:obj.seq,orig:structuredClone(s),hist:[],elapsed:0,start:0};games.set(m.id,entry);
 mount();status(kind==='new'?'盘面已打乱。拨动金齿轮，让两面的指针都指向盘心金点。':kind==='again'?'已回到本题初始状态。':'点编号移动拨杆。转任意本面金轮，所有在本面的杆对应的金轮一起转。');
}
function choose(i){
 if(m?.id===i)return;
 stop();pause();m=layout(i);entry=games.get(i);
 all('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 $('#detail').textContent=m.t.detail;$('#explain').textContent=m.t.name+'每面有 '+m.nodes.length+' 盘、'+m.axes.length+' 根拨杆。'+m.t.detail;
 if(!entry){reset('clear');return}
 s=entry.s;mount();status('已保留本题进度。继续拨动金轮或移动拨杆。')
}
const icons=['M1 13L7 3H19L25 13L19 23H7Z','M13 1L16 6L22 4L20 10L25 13L20 16L22 22L16 20L13 25L10 20L4 22L6 16L1 13L6 10L4 4L10 6Z','M2 2H24V24H2ZM2 13H24M13 2V24','M13 1a12 12 0 1 1 0 24a12 12 0 1 1 0 -24M13 4a9 9 0 1 1 0 18a9 9 0 1 1 0 -18'];
types.forEach((t,i)=>{
 const b=document.createElement('button');b.innerHTML='<svg viewBox="0 0 26 26" stroke="currentColor" fill="none" stroke-width="1.35"><path d="'+icons[i]+'"/><circle cx="13" cy="13" r="4"/></svg>'+t.name+'<span>'+t.count+' 盘</span>';
 b.onclick=()=>choose(i);$('nav').append(b)
});
$('#new').onclick=$('#more').onclick=()=>reset('new');
$('#again').onclick=()=>reset('again');$('#clear').onclick=()=>reset('clear');
$('#rays').onclick=()=>{
 const on=$('#boards').classList.toggle('show-rays');
 $('#rays').setAttribute('aria-pressed',String(on));
 $('#rays').textContent=on?'隐藏向心线':'显示向心线';
};
$('#help').onclick=()=>{stop();$('#rules').showModal()};
$('#check').onclick=()=>{
 stop();const [a,b]=tally(m,s);
 if(win(m,s)){if(entry.hist.some(x=>x[1]))done();else status('当前两面均已归位，点「打乱盘面」开始一道新题。')}
 else {paint();status('还有 '+(m.nodes.length-a)+' 个正面盘、'+(m.nodes.length-b)+' 个背面盘未归位，请看橙色虚线。')}
};
function showDir(){
 $('#dir').textContent=dir===0?'转向 · 左右分区':dir===1?'顺时针 ↻':'逆时针 ↺';
}
$('#dir').onclick=()=>{
 dir=dir===0?1:dir===1?-1:0;showDir();clearTrial();renderLinks();
 status(dir?'点金齿轮的任意位置，按所选方向转动一格。':'点金轮左半边逆时针转，右半边顺时针转。')
};
$('#undo').onclick=()=>{
 stop();if(!entry.hist.length)return;
 const a=reverse(entry.hist.pop()),r=act(m,s,a);paint(r);
 if(win(m,s))pause();status(win(m,s)?'两面已归位。':'已撤销上一步。')
};
$('#rate').onchange=()=>document.documentElement.style.setProperty('--duration',Math.min(.25,.4/Number($('#rate').value))+'s');
$('#auto').onclick=()=>{
 if(timer){stop();status('演示已暂停。可以继续演示或手动操作。');return}
 if(win(m,s))reset('new');
 pause();
 const steps=[];
 for(const a of [...entry.seq,...entry.hist]){
  const b=steps.at(-1);
  if(b&&a[0]===b[0]&&a[1]===-b[1])steps.pop();else steps.push(a);
 }
 const total=steps.length;
 $('#auto').textContent='暂停演示';
 function next(){
  if(!steps.length){stop();paint();return}
  const a=reverse(steps.pop()),r=act(m,s,a);entry.hist.push(a);paint(r);
  status('演示 '+(total-steps.length)+' / '+total+'　'+(r?'拨动金轮，'+sideName(r.side)+'联动。':'移动拨杆到'+sideName(s.face[a[0]])+'。'));
  if(!r)for(let el of all('[data-gate="'+a[0]+'"]'))el.animate([{filter:'brightness(2.4)'},{filter:'brightness(1)'}],400);
  if(win(m,s)){stop();status('演示完成，两面已归位。点击「重试本题」自己试一次。');return}
  timer=setTimeout(next,780/Number($('#rate').value));
 }
 timer=setTimeout(next,450)
};
// Optional links open a solved diagram with specified pins on the front.
const query=new URLSearchParams(location.search);
const initialLayout=types.findIndex(t=>t.count===Number(query.get('board')));
showDir();choose(initialLayout<0?0:initialLayout);
if(initialLayout>=0&&query.has('front')){
 const front=query.get('front').split(',').map(Number);
 if(front.every(v=>Number.isInteger(v)&&v>=1&&v<=m.axes.length)){
  s.face=m.axes.map(d=>front.includes(d.idx+1)?0:1);
  entry.orig=structuredClone(s);paint();
  status('已载入指定杆位。点正面或背面的「试转一格」核对联动。');
 }
}
setInterval(time,500);
