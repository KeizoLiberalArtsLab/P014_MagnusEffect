import {velocity,relativeForce,stepParticle} from './model.js';
const $=id=>document.getElementById(id), canvas=$('scene'),ctx=canvas.getContext('2d');
const flow=20;
let w=800,h=490,scale=60,spin=180,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,phase=0,last=0,particles=[],lines=[];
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
function makeLines(){lines=[];const ex=w/(2*scale),ey=h/(2*scale);const starts=[];for(let y=-ey+.12;y<ey;y+=.3)starts.push([-ex,y]);for(let x=-ex;x<ex;x+=.4){if(velocity(x,-ey,flow/10,spin)[1]>.05)starts.push([x,-ey]);if(velocity(x,ey,flow/10,spin)[1]<-.05)starts.push([x,ey]);}for(const [sx,sy] of starts){let x=sx,y=sy,path=[];for(let i=0;i<700;i++){path.push(point(x,y));const v=velocity(x,y,flow/10,spin),speed=Math.hypot(...v);if(speed<.001)break;const p=stepParticle({x,y},.055/speed,flow/10,spin);if(!p)break;x=p.x;y=p.y;if(Math.abs(x)>ex+.1||Math.abs(y)>ey+.1)break;}if(path.length>3)lines.push(path);}}
function update(){spin=+$('spin').value;$('spinValue').textContent=Math.abs(spin)+' rpm';canvas.setAttribute('aria-label',`${spin>0?'野球ボール・バックスピン':spin<0?'バレーボール・トップスピン':'バレーボール・回転なし'}、周囲の模式的な流線とマグヌス力`);const f=relativeForce(flow,spin);$('forceValue').textContent=Math.abs(f).toFixed(2)+(f===0?' ／ 力なし':f>0?' ／ 上向き':' ／ 下向き');makeLines();draw();}
function resize(){const rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;const dpr=devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);scale=Math.min(w/12,h/7);seed();makeLines();draw();}
function draw(){ctx.clearRect(0,0,w,h);ctx.fillStyle='#102c40';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#214153';ctx.lineWidth=1;for(let x=w/2%scale;x<w;x+=scale){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=h/2%scale;y<h;y+=scale){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
if($('showLines').checked){ctx.strokeStyle='#59c9da88';ctx.lineWidth=1.2;for(const path of lines){ctx.beginPath();path.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();if(path.length>35){const a=path[20],b=path[25],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l)arrow(...a,(b[0]-a[0])/l*10,(b[1]-a[1])/l*10,'#6bd9e0',1);}}}
if($('showParticles').checked){ctx.fillStyle='#b3f5f3';for(const p of particles){const [x,y]=point(p.x,p.y);ctx.beginPath();ctx.arc(x,y,1.7,0,Math.PI*2);ctx.fill();}}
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
  // Curved blue/yellow panels keep the volleyball recognizable in a flat view.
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
ctx.font='bold 17px system-ui';ctx.fillStyle='#ebf4f6';ctx.textAlign='center';ctx.fillText(spin===0?'回転なし':spin>0?'バックスピン':'トップスピン',cx,cy+scale+54);ctx.font='14px system-ui';ctx.fillStyle='#c9e2ec';ctx.fillText(spin>0?'野球ボール':spin<0?'バレーボール':'バレーボール ／ フローターサーブの例',cx,cy+scale+77);ctx.textAlign='start';
const f=relativeForce(flow,spin);if(f){const length=140*Math.abs(f)/(1+Math.abs(f)),ax=cx;arrow(ax,cy,0,-Math.sign(f)*length,'#ffb36f',5,true);ctx.fillStyle='#ffca96';ctx.font='bold 15px system-ui';ctx.fillText('マグヌス力',ax+scale+24,Math.max(80,Math.min(h-35,cy-Math.sign(f)*(length+16))));}}
function frame(t){const dt=Math.min((t-last)/1000||0,.04);last=t;if(!paused){phase+=spin/60*Math.PI*2*dt*.15;const ex=w/(2*scale),ey=h/(2*scale);particles=particles.map(p=>{const next=stepParticle(p,dt*1.2,flow/10,spin);return !next||Math.abs(next.x)>ex||Math.abs(next.y)>ey?{x:-ex,y:(Math.random()*2-1)*ey}:next;});draw();}requestAnimationFrame(frame);}
function pauseLabel(){$('pause').textContent=paused?'再生':'一時停止';$('pause').setAttribute('aria-pressed',String(paused));}
$('spin').addEventListener('input',update);for(const id of ['showLines','showParticles'])$(id).addEventListener('change',draw);
$('reverse').onclick=()=>{$('spin').value=-spin;update();};$('zero').onclick=()=>{$('spin').value=0;update();};$('pause').onclick=()=>{paused=!paused;pauseLabel();};$('reset').onclick=()=>{$('spin').value=180;phase=0;seed();update();};new ResizeObserver(resize).observe(canvas);update();pauseLabel();requestAnimationFrame(frame);
