'use strict';
// The preview and the live move share chain(). The preview never writes to the puzzle.
function transmission(m,s,side){
 const plan=chain(m,s,side);
 const {drives,turns:active}=plan;
 const edges=[],seen=new Set();
 function link(a,b,bend){
  if(!active.has(a)||!active.has(b)||a===b)return;
  const k=Math.min(a.k,b.k)+'/'+Math.max(a.k,b.k);
  if(!seen.has(k)){edges.push({a,b,bend});seen.add(k)}
 }
 const {axes,hub,inner,small,crown}=m;
 for(const [a,b] of m.lines){
  if(m.id===2&&b===hub)continue;
  link(a,b);
 }
 for(const d of drives){
  const i=d.idx;
  if(m.id===3&&!active.has(small[Math.floor(i/2)]))link(inner[i],hub);
  if(m.id!==2)continue;
  // The two concentric parts of the square dial have separate inputs.
  for(const e of drives){
   if(d===e)continue;
   const row=d.y===e.y,col=d.x===e.x;
   if(!row&&!col)continue;
   if(row)link(inner[i],crown);
   if(col)link(inner[i],hub);
   // A closed middle pin may be bypassed. Avoid drawing through that wheel.
   if(Math.abs(d.x-e.x)+Math.abs(d.y-e.y)!==484)continue;
   if((row&&d.y===0)||(col&&d.x===0))continue;
   const mid=axes.find(x=>x.x===(d.x+e.x)/2&&x.y===(d.y+e.y)/2);
   if(!drives.has(mid))link(d,e,row?{x:0,y:d.y*.21}:{x:d.x*.21,y:0});
  }
 }
 // Start paths at every pin that belongs to this face, in board order.
 const depth=new Map([...drives].map(d=>[d,0]));
 for(const [source,level] of depth){
  for(const {a,b} of edges){
   const next=a===source?b:b===source?a:null;
   if(next&&!depth.has(next))depth.set(next,level+1);
  }
 }
 for(const e of edges)if(depth.get(e.b)<depth.get(e.a))[e.a,e.b]=[e.b,e.a];
 return {...plan,edges,depth};
}
function motionArc(r,sign){
 const rr=r+3;
 // Put the arrowhead on the upper diagonal, away from the home mark.
 const angle=sign===1?-40:-140;
 const end=point(angle,rr),start=point(angle-sign*106,rr);
 const sweep=sign===1?1:0;
 const tip=angle+90*sign,scale=rr<29 ? .88 : 1.12;
 return '<path d="M'+start+' A'+rr+' '+rr+' 0 0 '+sweep+' '+end+'" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>'+
  '<path d="M9 0L-4 -6.5L-3 0L-4 6.5Z" transform="translate('+end+') rotate('+tip+') scale('+scale+')" fill="currentColor" stroke="#092224" stroke-width="1.1"/>';
}
function cableArt(plan,side){
 if(side!==plan.side||!plan.edges.length)return '';
 const xy=p=>(side?-p.x:p.x)+','+p.y;
 const paths=plan.edges.map(({a,b,bend})=>'M'+xy(a)+(bend?'Q'+xy(bend)+' ':'L')+xy(b)).join(' ');
 return '<path d="'+paths+'" stroke="#052f2d" stroke-width="9"/><path d="'+paths+'" stroke="#37d3bc" stroke-width="5"/><path class="pulse" d="'+paths+'" stroke="#e4ffdf" stroke-width="3" stroke-dasharray="7 10"/>';
}
if(typeof module!=='undefined')module.exports={transmission,motionArc,cableArt};
