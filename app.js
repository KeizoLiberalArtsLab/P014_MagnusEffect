import {velocity,relativeForce,stepParticle} from './model.js';
const $=id=>document.getElementById(id), canvas=$('scene'),ctx=canvas.getContext('2d');
const flow=30;
let w=800,h=490,scale=60,spin=180,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,phase=0,last=0,particles=[],lines=[],lineBands=[],wakePaths=[];
const point=(x,y)=>[w/2+x*scale,h/2+y*scale];
function arrow(x,y,dx,dy,color,width=3,sharp=false){
  const len=Math.hypot(dx,dy);if(len<1)return;
  const a=Math.atan2(dy,dx),head=Math.min(sharp?20:12,len*.4),inset=sharp?head*Math.cos(.4):0;
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=width;ctx.lineCap='butt';
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx-inset*Math.cos(a),y+dy-inset*Math.sin(a));ctx.stroke();
  const spread=sharp?.4:.45;
  ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx-head*Math.cos(a-spread),y+dy-head*Math.sin(a-spread));ctx.lineTo(x+dx-head*Math.cos(a+spread),y+dy-head*Math.sin(a+spread));ctx.closePath();ctx.fill();ctx.restore();
}
function seed(){const extent=w/(2*scale);particles=Array.from({length:220},()=>{let p;do{p={x:(Math.random()*2-1)*extent,y:(Math.random()*2-1)*h/(2*scale)}}while(p.x*p.x+p.y*p.y<1.1);return p});}
// Fixed scale relative to the incoming flow; colors remain comparable across spins.
function speedColor(ratio){
  const stops=[[0,[65,127,240]],[.8,[85,203,224]],[1,[242,231,171]],[1.6,[255,156,79]],[2.5,[242,78,72]]];
  const value=Math.max(0,Math.min(2.5,ratio));
  for(let i=1;i<stops.length;i++)if(value<=stops[i][0]){
    const [lo,a]=stops[i-1],[hi,b]=stops[i],t=(value-lo)/(hi-lo);
    return `rgb(${a.map((c,j)=>Math.round(c+(b[j]-c)*t)).join(',')})`;
  }
}
function makeLines(){lines=[];const ex=w/(2*scale),ey=h/(2*scale);const starts=[];for(let y=-ey+.12;y<ey;y+=.3)starts.push([-ex,y]);for(let x=-ex;x<ex;x+=.4){if(velocity(x,-ey,flow/10,spin)[1]>.05)starts.push([x,-ey]);if(velocity(x,ey,flow/10,spin)[1]<-.05)starts.push([x,ey]);}for(const [sx,sy] of starts){let x=sx,y=sy,path=[];for(let i=0;i<700;i++){const v=velocity(x,y,flow/10,spin),speed=Math.hypot(...v);path.push([...point(x,y),speed/(flow/10)]);if(speed<.001)break;const p=stepParticle({x,y},.055/speed,flow/10,spin);if(!p)break;x=p.x;y=p.y;if(Math.abs(x)>ex+.1||Math.abs(y)>ey+.1)break;}if(path.length>3)lines.push(path);}
  lineBands=Array.from({length:32},()=>new Path2D());
  for(const path of lines)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],ratio=(a[2]+b[2])/2;
    const band=Math.min(31,Math.max(0,Math.floor(ratio/2.5*32)));
    lineBands[band].moveTo(a[0],a[1]);lineBands[band].lineTo(b[0],b[1]);
  }
}
// Trace highlighted downstream paths using the same velocity field as the particles.
function makeWakePaths(){
  wakePaths=[];
  for(const y0 of [-.22,0,.22]){
    let p={x:1.08,y:y0},path=[];
    for(let i=0;i<240;i++){
      const v=velocity(p.x,p.y,flow/10,spin),speed=Math.hypot(...v);
      if(speed<.001)break;
      path.push([...point(p.x,p.y),speed/(flow/10)]);
      const next=stepParticle(p,.025/speed,flow/10,spin);
      if(!next||next.x>Math.min(4.4,w/(2*scale)-.35)||Math.abs(next.y)>h/(2*scale)-.4)break;
      p=next;
    }
    if(path.length>3)wakePaths.push(path);
  }
}
function drawWake(){
  if(!$('showLines').checked)return;
  ctx.save();ctx.lineCap='round';
  for(const path of wakePaths){
    ctx.strokeStyle='#b8f5ff';ctx.lineWidth=9;ctx.globalAlpha=.13;ctx.beginPath();
    path.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.globalAlpha=1;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];ctx.strokeStyle=speedColor((a[2]+b[2])/2);ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    }
    for(const fraction of [.12,.48,.82]){
      const i=Math.min(path.length-7,Math.floor(path.length*fraction)),a=path[i],b=path[i+6];
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(length)arrow(a[0],a[1],(b[0]-a[0])/length*25,(b[1]-a[1])/length*25,speedColor(a[2]),3,true);
    }
  }
  const labelX=Math.min(w-155,w/2+scale*1.3),labelY=37;
  ctx.fillStyle='#102c40ee';ctx.fillRect(labelX-9,labelY-23,158,51);
  ctx.fillStyle='#e6f7fc';ctx.font='bold 15px system-ui';ctx.fillText('ボール後方の流れ',labelX,labelY-4);
  ctx.font='14px system-ui';ctx.fillText(spin>0?'下向きに曲げられる':'上向きに曲げられる',labelX,labelY+18);
  ctx.restore();
}
function update(){const requested=+$('spin').value;spin=requested===0?(spin>0?-10:10):requested;$('spin').value=spin;$('spinValue').textContent=Math.abs(spin)+' rpm';canvas.setAttribute('aria-label',`${spin>0?'バックスピン':'トップスピン'}、周囲の模式的な流線とマグヌス力`);const f=relativeForce(flow,spin);$('forceValue').textContent=Math.abs(f).toFixed(2)+(f===0?' ／ 力なし':f>0?' ／ 上向き':' ／ 下向き');makeLines();makeWakePaths();draw();}
function resize(){const rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;const dpr=devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);scale=Math.min(w/12,h/7);seed();makeLines();makeWakePaths();draw();}
function draw(){ctx.clearRect(0,0,w,h);ctx.fillStyle='#102c40';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#214153';ctx.lineWidth=1;for(let x=w/2%scale;x<w;x+=scale){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=h/2%scale;y<h;y+=scale){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
if($('showLines').checked){
  ctx.lineWidth=1.5;
  lineBands.forEach((path,i)=>{ctx.strokeStyle=speedColor((i+.5)/32*2.5);ctx.stroke(path);});
  for(const path of lines)if(path.length>35){const a=path[20],b=path[25],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l)arrow(a[0],a[1],(b[0]-a[0])/l*10,(b[1]-a[1])/l*10,speedColor(a[2]),1);}
}
if($('showParticles').checked){ctx.fillStyle='#b3f5f3';for(const p of particles){const [x,y]=point(p.x,p.y);ctx.beginPath();ctx.arc(x,y,1.7,0,Math.PI*2);ctx.fill();}}
drawWake();
const cx=w/2,cy=h/2;ctx.fillStyle='#fffdf7';ctx.beginPath();ctx.arc(cx,cy,scale,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#6d9aaf';ctx.lineWidth=2;ctx.stroke();
// Ball artwork is illustrative; both sports use the same flow model.
ctx.save();ctx.translate(cx,cy);ctx.rotate(phase);ctx.beginPath();ctx.arc(0,0,scale-2,0,Math.PI*2);ctx.clip();
if(spin>0){
ctx.strokeStyle='#c84945';ctx.lineWidth=1.5;ctx.lineCap='round';
for(const side of [-1,1]){
  const seam=y=>side*scale*(.33+.48*(y/scale)**2);
  ctx.beginPath();for(let i=0;i<=60;i++){const y=scale*(-1+2*i/60),x=seam(y);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();
  for(let i=0;i<13;i++){
    const y=scale*(-.9+i*.15),x=seam(y),slope=side*.96*y/scale;
    const norm=Math.hypot(1,slope),nx=1/norm,ny=-slope/norm,tx=slope/norm,ty=1/norm;
    const half=scale*.065,offset=scale*.035;
    ctx.beginPath();ctx.moveTo(x-nx*half-tx*offset,y-ny*half-ty*offset);ctx.lineTo(x,y);ctx.lineTo(x+nx*half-tx*offset,y+ny*half-ty*offset);ctx.stroke();
  }
}
}else{
  // Curved blue/yellow panels show the rotation in a flat view.
  ctx.fillStyle='#f8d652';ctx.fillRect(-scale,-scale,scale*2,scale*2);
  for(let panel=0;panel<3;panel++){
    ctx.save();ctx.rotate(panel*Math.PI*2/3);
    ctx.fillStyle='#236cb4';ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(scale*.52,-scale*.12,scale*.9,-scale*.68,scale*.5,-scale*.9);
    ctx.lineTo(scale*1.1,-scale*.2);
    ctx.bezierCurveTo(scale*.82,scale*.3,scale*.3,scale*.36,0,0);ctx.fill();
    ctx.strokeStyle='#23435b';ctx.lineWidth=1.4;
    for(const offset of [0,.25]){
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.bezierCurveTo(scale*(.4+offset),-scale*.06,scale*(.85+offset),-scale*.55,scale*(.5+offset),-scale*1.05);ctx.stroke();
    }
    ctx.restore();
  }
}ctx.restore();
ctx.font='14px system-ui';ctx.fillStyle='#c9e2ec';ctx.fillText('空気の流れ',20,27);arrow(20,45,flow/30*Math.min(110,w/4),0,'#68d4df',3);ctx.fillStyle='#adc5d1';ctx.fillText('流線：模式表示',20,h-18);
if(spin){
  const direction=Math.sign(spin),r=scale+16,start=phase-direction*.95,end=phase+direction*.35;
  ctx.strokeStyle='#ebf4f6';ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(cx,cy,r,start,end,direction<0);ctx.stroke();
  const x=cx+r*Math.cos(end),y=cy+r*Math.sin(end),a=end+direction*Math.PI/2,head=14;
  ctx.fillStyle='#ebf4f6';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-head*Math.cos(a-.45),y-head*Math.sin(a-.45));ctx.lineTo(x-head*Math.cos(a+.45),y-head*Math.sin(a+.45));ctx.closePath();ctx.fill();
}
ctx.font='bold 17px system-ui';ctx.fillStyle='#ebf4f6';ctx.textAlign='center';ctx.fillText(spin>0?'バックスピン':'トップスピン',cx,cy+scale+86);ctx.textAlign='start';
const f=relativeForce(flow,spin);if(f){const length=140*Math.abs(f)/(1+Math.abs(f)),ax=cx;arrow(ax,cy,0,-Math.sign(f)*length,'#ffb36f',5,true);ctx.fillStyle='#ffca96';ctx.font='bold 15px system-ui';ctx.fillText('マグヌス力',ax+scale+24,Math.max(80,Math.min(h-35,cy-Math.sign(f)*(length+16))));}}
function frame(t){const dt=Math.min((t-last)/1000||0,.04);last=t;if(!paused){phase+=spin/60*Math.PI*2*dt*.15;const ex=w/(2*scale),ey=h/(2*scale);particles=particles.map(p=>{const next=stepParticle(p,dt*1.2,flow/10,spin);return !next||Math.abs(next.x)>ex||Math.abs(next.y)>ey?{x:-ex,y:(Math.random()*2-1)*ey}:next;});draw();}requestAnimationFrame(frame);}
function pauseLabel(){$('pause').textContent=paused?'再生':'一時停止';$('pause').setAttribute('aria-pressed',String(paused));}
$('spin').addEventListener('input',update);for(const id of ['showLines','showParticles'])$(id).addEventListener('change',draw);
$('reverse').onclick=()=>{$('spin').value=-spin;update();};$('pause').onclick=()=>{paused=!paused;pauseLabel();};$('reset').onclick=()=>{$('spin').value=180;phase=0;seed();update();};new ResizeObserver(resize).observe(canvas);update();pauseLabel();requestAnimationFrame(frame);
