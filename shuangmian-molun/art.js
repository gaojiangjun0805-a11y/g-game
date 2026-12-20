const fixed=x=>Math.abs(x)<1e-10?0:x;
const xy=p=>[fixed(p.x),fixed(p.y)].join(',');
// The fixed frame aims from this rendered axle toward the mirrored hub.
// All player input rotates the child by whole 30-degree steps within that frame.
function bearing(x,y,cx,cy){
 const dx=cx-x,dy=cy-y;
 return dx===0&&dy===0 ? -90 : Math.atan2(dy,dx)*180/Math.PI;
}
const point=(a,r)=>[r*cos(a),r*sin(a)].map(v=>v.toFixed(2)).join(',');
function gear(r,n){
 let points=[];
 for(let i=0;i<n;i++){
  for(let [f,offset] of [[-.5,6],[-.28,6],[-.21,0],[.21,0],[.28,6]]){
   points.push(point((i+f)*360/n,r-offset))
  }
 }return 'M'+points.join('L')+'Z';
}
function draw(m,side,s,prefix){
 const uid=prefix+side+'-', ref=i=>'url(#'+uid+i+')', gold=ref('gold'),dark='#0d2528',ink='#ffe7ad', copper='#815729';
 const X=p=>side?-p.x:p.x;
 const loc=p=>xy({x:X(p),y:p.y});
 const ring=(r,fill,stroke='none',sw=1)=>'<circle r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const path=(d,f='none',c='none',w=1)=>'<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>';
 const group=(content,tr,attr='')=>'<g transform="'+tr+'" '+attr+'>'+content+'</g>';
 const put=(p,v,attr='')=>group(v,'translate('+loc(p)+')',attr);
 const spin=(a,v,attr='')=>group(v,'rotate('+a+')',attr);
 const grad=(id,colors,rad=false)=>'<'+(rad?'radialGradient cx="33%" cy="25%" r="75%"':'linearGradient x2=".35" y2="1"')+' id="'+uid+id+'">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="#'+c+'"/>').join('')+(rad?'</radialGradient>':'</linearGradient>');
 let defs=grad('gold',['ffefb7','c38943','f6cf7d','986032'])+grad('silver',['f1feff','8faab8','c7f6ff','6f95ac'])+grad('field',['29665d','123f40','092629'])+grad('face',['377e71','105053','0a282d'],true)+grad('ruby',['fff9db','ff8063','d83120','6d1510'],true)+grad('sky',['ffffff','69dfff','1387d2','144083'],true);
 let body='',wires='',cover='',jewels='';

 const plates=m.id===3?'M -275 0 A 275 275 0 1 1 275 0 A 275 275 0 1 1 -275 0 Z':'M'+m.outline.map(loc).join('L')+'Z';
 for(const [col,width] of [['#392414',101],[gold,98],['#402819',89],['#e6ba7a',82],[ref('field'),78]])body+=path(plates,col,col,width);
 if(m.id===3)for(let j=0;j<120;j++)body+=spin(j*3,path('M304 0h'+(j%5?4:8),'none','#cca262',j%5?1.4:2.8));
 let track='',rim='';
 for(const [a,b,t] of m.lines)if(t)rim+='M'+loc(a)+'L'+loc(b);else track+='M'+loc(a)+'L'+loc(b);
 for(let [col,w] of [['#0a2225',9],['#947853',4],['#4d4d3f',2]])wires+=path(track,'none',col,w);
 wires+=path(rim,'none','#a0b6b6',2.6);
 for(let d of m.axes){
  let col='#d4ae69';
  wires+=path('M'+loc(d)+'L'+loc(d.bead),'none','#d7a45f',5);
  const up=s.face[d.idx]===side;
  // A recessed socket and a raised cap give the levers distinct silhouettes.
  let q=ring(18,'#100d09',col,1.8)+ring(15,'#352319','#7a542a',1);
  q+='<g class="cap">'+ring(14,ref(up?'sky':'ruby'),'#ffe9b2',1.3)+
    '<text y="5.5" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="16" font-weight="bold" stroke="#13222d" stroke-width="2.6" paint-order="stroke">'+(d.idx+1)+'</text></g>'+
    '<circle class="pin-focus" r="21" fill="none" pointer-events="all"/>';
  jewels+=put(d.bead,q,'class="switch" tabindex="0" role="button" aria-label="'+'金轮'+(d.idx+1)+' 号拨杆" data-gate="'+d.idx+'" aria-pressed="'+(s.face[d.idx]===side)+'"');
 }
 const rays=new Map();
 const cx=fixed(X(m.hub)),cy=fixed(m.hub.y);
 for(let d of m.nodes){
  const x=fixed(X(d)),y=fixed(d.y);
  const r=d.r,drive=d.kind==='drive',hub=d===m.hub,crown=d===m.crown,outer=d.kind==='extra';
  const theta=bearing(x,y,cx,cy);
  const color=outer?ref('silver'):gold;
  const toothed=drive||outer;
  const rr=toothed?r-10:hub?r-7:r-4;
  let disk=ring(r+1.2,'#071b1c','#071b1c',2), rotor='';
  if(crown){
   rotor=ring(41,gold,'#382616',1.5)+ring(38,dark,'#fbdfaa',1);
   for(let j=0;j<12;j++)rotor+=spin(j*30,path('M30 0H37','none',j?'#c6b07b':'#fff6cd',j?2:6));
  }else{
   rotor=toothed?path(gear(r,12),color,'#432e18',1.1):ring(r-1,hub?gold:'#c8a76b','#372414',1.3);
   rotor+=ring(rr+1,'#162527','#714322',1)+ring(rr,hub?'#462915':outer?'#173a4c':ref('face'),outer?'#d4f4ff':'#fae1a4',1.1);
   for(let i=0;i<12;i++)rotor+=spin(i*30,path('M'+(rr-1.3)+' 0h-'+(i%3===0?3.4:1.8),'none',outer?'#c7e7ee':'#cfb785',1.4));
   if(hub){
    for(let j=0;j<2;j++)rotor+=path('M'+[0,120,240].map(a=>point(a+60*j,rr-4)).join('L')+'Z','none','#efc275',1.6);
    rotor+=group(ring(4,'#fffbe2','#87531f',1),'translate('+(rr-3)+' 0)');
    rotor+=ring(9,'#261809',gold,1.4)+ring(5.8,'#ffcf59','#fff9bb',1.3)+ring(2.5,'#fffee8');
   }else{
    const tip=rr-1,neck=tip*.49,shaft=rr*.122;
    const arrow='M0 '+(-shaft)+'H'+neck+'V'+(-tip*.37)+'L'+tip+' 0L'+neck+' '+(tip*.37)+'V'+shaft+'H0Z';
    rotor+='<path class="needle" d="'+arrow+'" fill="'+(outer?'#e6fbff':'#fff1b8')+'" stroke="#26190a" stroke-width="1"/>';
    rotor+=ring(shaft+1.3,color,'#4d3420',1);
    const distance=Math.hypot(cx-x,cy-y),key=theta.toFixed(7);
    if(!rays.has(key)||rays.get(key).distance<distance)rays.set(key,{distance,x,y,theta,tip});
   }
  }
  const turn=30*s.pos[side][d.k];
  disk+=spin(theta,spin(turn,rotor,'class="rotor" style="transform:rotate('+turn+'deg)"'),'class="zero"');
  if(hub||crown)disk+=path('M-3 '+(-r+2)+'h6','none','#fffde0',3);
  disk+='<circle class="hit" r="'+(r+3)+'" fill="none" pointer-events="all" stroke-width="3"/>';
  disk+='<g class="motion" pointer-events="none" aria-hidden="true"></g>';
  const attr='class="wheel '+d.kind+'" data-k="'+d.k+'"'+(drive?' role="button" tabindex="0" data-drive="'+d.idx+'" aria-label="'+'金轮'+(d.idx+1)+' 号"':'');
  cover+=put(d,disk,attr);
 }
 let guides='';
 for(const {x,y,theta,tip} of rays.values()){
  const a=xy({x:x+tip*cos(theta),y:y+tip*sin(theta)});
  guides+='<path d="M'+a+'L'+loc(m.hub)+'"/>';
 }
 const overlay='<g class="rays" visibility="hidden" pointer-events="none" aria-hidden="true" stroke="#fff1a6" stroke-width="1.55" stroke-dasharray="4 3" fill="none">'+guides+'</g>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[m.left,m.top,m.w,m.h].join(' ')+'" stroke-linejoin="round" aria-label="'+m.t.name+(side?'背面':'正面')+'"><defs>'+defs+'</defs>'+body+wires+'<g class="cables" fill="none" pointer-events="none" aria-hidden="true"></g>'+cover+jewels+overlay+'</svg>';
}
