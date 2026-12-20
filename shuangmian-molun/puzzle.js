'use strict';
const types=[
 {name:'六角差动环',n:6,turns:5,count:19,tag:'相邻差动',
 detail:'本面金轮各自带动两侧内盘。相邻两只金轮只有一只转动时，中间的银轮才跟转。'},
 {name:'八芒对转盘',n:8,turns:7,count:25,tag:'隔心对转',
 detail:'每根在本面的杆带动对应金轮和内盘，两侧银轮反向转动。两只金轮共用的银轮只走一格。'},
 {name:'方阵纵横盘',n:8,turns:9,count:32,tag:'横竖传动',
 detail:'相邻两根杆都在本面时，中间的银轮跟转。横向连通时中心外圈跟转，纵向连通时中心星盘跟转。'},
 {name:'十曜连星轮',n:10,turns:11,count:36,tag:'连续传动',
 detail:'本面的杆即使不相邻也一起传动。银轮随相邻金轮转，最内层小盘需对应的一对杆都在本面才跟转。'}
];
const cos=a=>Math.cos(a*Math.PI/180),sin=a=>Math.sin(a*Math.PI/180);
const polar=(r,a)=>({x:r*cos(a),y:r*sin(a)});
const mod=x=>((x%12)+12)%12;
function layout(id){
 const t=types[id],n=t.n,nodes=[],axes=[],inner=[],rim=[],small=[],lines=[],outline=[];
 function node(kind,p,r){let x={kind,...p,r,k:nodes.length};nodes.push(x);return x}
 const crown=id===2?node('crown',{x:0,y:0},43):null;
 const hub=node('hub',{x:0,y:0},[40,40,27,37][id]);
 const square=[[0,-242],[242,-242],[242,0],[242,242],[0,242],[-242,242],[-242,0],[-242,-242]].map(([x,y])=>({x,y}));
 for(let i=0;i<n;i++){
  const a=i*360/n+(id?-90:0),b=a+180/n;
  let pos=id===2?square[i]:polar([180,227,0,275][id],a);
  const d=node('drive',pos,37);d.idx=i;
  d.bead={x:d.x-60*cos(a),y:d.y-60*sin(a)};
  axes.push(d);outline.push(d);
  const f=node('inner',polar([82,86,i%2?170:129,140][id],id? a:b),[30,29,26,28][id]);inner.push(f);
  let mid=polar([158,149,0,205][id],b);
  if(id===2){let p=square[(i+1)%8];mid={x:(pos.x+p.x)/2,y:(pos.y+p.y)/2}}
  let e=node('extra',mid,[31,30,32,31][id]);rim.push(e);
  if(id===0||id===1)outline.push(e);
 }
 if(id===2)for(let y of [-1,1])for(let x of [-1,0,1])small.push(node('minor',{x:x*76,y:y*(x?61:74)},22));
 if(id===3)for(let i=0;i<5;i++)small.push(node('minor',polar(74,i*72-72),24));
 for(let i=0;i<n;i++){
  const d=axes[i],f=inner[i],e=rim[i],next=axes[(i+1)%n];
  lines.push([d,f],[d,e,1],[next,e,1]);
  if(id===0)lines.push([d,inner[(i+n-1)%n]],[f,hub],[d,hub]);
  if(id===1)lines.push([f,hub]);
  if(id===2){
   const map=[[1],[2],[2,5],[5],[4],[3],[0,3],[0]];
   for(let j of map[i])lines.push([f,small[j]],[small[j],hub]);
  }
  if(id===3)lines.push([f,small[Math.floor(i/2)]],[small[Math.floor(i/2)],hub]);
 }
 let maxX=Math.max(...nodes.map(p=>p.x))+57,maxY=Math.max(...nodes.map(p=>Math.abs(p.y)))+57;
 if(id===3)maxX=maxY=332;
 return {id,t,nodes,axes,hub,crown,inner,rim,small,lines,outline,left:-maxX,top:-maxY,w:2*maxX,h:2*maxY};
}
function start(m){return {face:m.axes.map((d,i)=>m.id===0?i%2:([0,0,1,0,0,1,1,0,0,1][i])),pos:[m.nodes.map(()=>0),m.nodes.map(()=>0)]}}
// Exactly one owner per pin. Membership only depends on the pin positions.
function chain(m,s,side){
 const {axes,inner,rim,hub,small,crown}=m,n=axes.length;
 const drives=new Set(axes.filter(d=>s.face[d.idx]===side));
 const visited=new Set([...drives].map(d=>d.idx));
 const local=new Set(),reverse=new Set();
 if(drives.size&&m.id!==2)local.add(hub);
 if(crown)for(const a of drives)for(const b of drives){
  if(a===b)continue;
  if(a.x===b.x)local.add(hub);
  if(a.y===b.y)local.add(crown);
 }
 for(let i of visited){
  const prev=(i+n-1)%n;
  local.add(inner[i]);
  if(!m.id)local.add(inner[prev]);
  if(m.id===1){for(let x of [rim[i],rim[prev]]){local.add(x);reverse.add(x)}}
  if(m.id===2){
   for(let [a,b] of m.lines)if(a===inner[i]&&b.kind==='minor')local.add(b);
   if(visited.has((i+1)%n))local.add(rim[i]);
  }
  if(m.id===3){
   local.add(rim[i]);local.add(rim[prev]);
   if(visited.has(i^1))local.add(small[Math.floor(i/2)]);
  }
 }
 if(!m.id)for(let i=0;i<n;i++)if(visited.has(i)!==visited.has((i+1)%n))local.add(rim[i]);
 const turns=new Map();
 for(const d of drives)turns.set(d,1);
 for(const d of local)turns.set(d,reverse.has(d)?-1:1);
 return {side,drives,local,reverse,turns};
}
function act(m,s,[id,dir]){
 if(!dir){s.face[id]^=1;return null;}
 const plan=chain(m,s,s.face[id]);
 for(const [wheel,sign] of plan.turns)s.pos[plan.side][wheel.k]+=dir*sign;
 return plan;
}
function tally(m,s){return s.pos.map(arr=>arr.filter(v=>!mod(v)).length)}
function win(m,s){return tally(m,s).every(c=>c===m.nodes.length)}
function generate(m,rnd=Math.random){
 let s=start(m),seq=[];
 const pick=a=>a[Math.floor(rnd()*a.length)];
 function run(a){act(m,s,a);seq.push(a)}
 for(let i=0;i<m.t.turns;i++){
  let gate=pick(m.axes);
  run([gate.idx,0]);
  let choice=m.axes.filter(d=>s.face[d.idx]===i%2);
  let e=pick(choice.length?choice:m.axes);
  run([e.idx,rnd()<.5?-1:1]);
 }
 if(win(m,s))run([0,1]);
 return {s,seq};
}
if(typeof module!=='undefined')module.exports={layout,start,act,chain,win,generate,tally};
