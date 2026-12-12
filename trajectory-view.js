import {traceTrajectory,stateAt,trajectoryAcceleration,GRAVITY} from './trajectory.js?v=20261209-angle-1';
export function createTrajectoryView(){
  const canvas=document.getElementById('trajectory'),ctx=canvas.getContext('2d');
  const toggle=document.getElementById('trajectoryPause'),status=document.getElementById('trajectoryStatus');
  const angleInput=document.getElementById('launchAngle'),angleValue=document.getElementById('launchAngleValue');
  let angle=20,baseline=traceTrajectory(0,angle*Math.PI/180);
  let spin=180,path=traceTrajectory(spin,angle*Math.PI/180),clock=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width=800,height=428,last=0;
  const label=()=>{toggle.textContent=paused?'再生':'一時停止';toggle.setAttribute('aria-pressed',String(paused));};
  toggle.onclick=()=>{paused=!paused;label();};
  document.getElementById('trajectoryRestart').onclick=()=>{clock=0;draw();};
  function rebuild(){
    angleValue.textContent=angle+'°';
    baseline=traceTrajectory(0,angle*Math.PI/180);path=traceTrajectory(spin,angle*Math.PI/180);clock=0;draw();
  }
  angleInput.addEventListener('input',()=>{angle=+angleInput.value;rebuild();});
  function draw(){
    const time=Math.min(clock,path.at(-1).t),ball=stateAt(path,time);
    const extent=Math.max(20,...baseline.map(p=>-p.x),...path.map(p=>-p.x))*1.08;
    const ymax=Math.max(5,...baseline.map(p=>p.y),...path.map(p=>p.y))*1.22;
    // Reserve space for the enlarged arrow without changing the plot scale.
    const left=46,right=width-35,top=46+24,ground=height-45-64;
    const xy=p=>[right+p.x/extent*(right-left),ground-p.y/ymax*(ground-top)];
    ctx.clearRect(0,0,width,height);ctx.fillStyle='#102c40';ctx.fillRect(0,0,width,height);
    ctx.lineWidth=1;ctx.font='12px system-ui';ctx.textAlign='center';
    // Choose round distances, using fewer labels on a narrow canvas.
    const targetIntervals=Math.max(2,Math.min(16,Math.floor((right-left)/40)));
    const rawStep=Math.max(5,extent/targetIntervals);
    const unit=10**Math.floor(Math.log10(rawStep));
    const step=(rawStep<=unit?1:rawStep<=2*unit?2:rawStep<=5*unit?5:10)*unit;
    for(let distance=0;distance<=extent;distance+=step){
      const [x]=xy({x:-distance,y:0});
      ctx.strokeStyle='#294b5c';ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,ground);ctx.stroke();
      ctx.fillStyle='#bdd3de';ctx.fillText(String(distance),x,ground+20);
    }
    for(let i=0;i<=3;i++){
      const y=ground-(ground-top)*i/3;ctx.strokeStyle='#294b5c';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
      ctx.fillStyle='#bdd3de';ctx.textAlign='right';ctx.fillText((ymax*i/3).toFixed(0),left-9,y+4);
    }
    ctx.textAlign='left';ctx.font='14px system-ui';ctx.fillStyle='#c7dce6';ctx.fillText('高さ (m)',12,23);
    ctx.textAlign='center';ctx.fillText('投射点からの水平距離 (m)',width/2,height-7);
    const line=(samples,color,dash=[])=>{ctx.strokeStyle=color;ctx.lineWidth=dash.length?2:3;ctx.setLineDash(dash);ctx.beginPath();samples.forEach((p,i)=>{const [x,y]=xy(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();ctx.setLineDash([]);};
    line(baseline,'#bdd3df',[3,6]);
    line([...path.filter(p=>p.t<time),ball],'#ffb36f');
    const origin=xy(path[0]);ctx.fillStyle='#e5f4f8';ctx.beginPath();ctx.arc(...origin,4,0,Math.PI*2);ctx.fill();
    ctx.textAlign='right';ctx.font='14px system-ui';ctx.fillText('投射点',right,top-13);
    const [bx,by]=xy(ball);
    ctx.fillStyle=spin>0?'#fffdf7':'#f8d652';ctx.strokeStyle='#6d9aaf';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(bx,by,8,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.save();ctx.translate(bx,by);ctx.rotate(time*spin/60*Math.PI*2*.15);ctx.strokeStyle=spin>0?'#c84945':'#236cb4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-5,-4);ctx.quadraticCurveTo(5,0,-5,4);ctx.stroke();ctx.restore();
    if(clock<path.at(-1).t){
      // Remove gravity to display only the instantaneous Magnus component.
      const acceleration=trajectoryAcceleration(ball,spin),ax=acceleration.ax,ay=acceleration.ay+GRAVITY;
      const magnitude=Math.hypot(ax,ay),sx=(right-left)/extent,sy=(ground-top)/ymax;
      const px=ax*sx,py=-ay*sy,direction=Math.atan2(py,px),length=128*magnitude/(magnitude+3);
      const head=Math.min(12,length*.45),ex=bx+length*Math.cos(direction),ey=by+length*Math.sin(direction);
      ctx.save();ctx.strokeStyle='#ffb36f';ctx.fillStyle='#ffb36f';ctx.lineWidth=3;ctx.lineCap='butt';
      ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(ex-head*.85*Math.cos(direction),ey-head*.85*Math.sin(direction));ctx.stroke();
      ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-head*Math.cos(direction-.45),ey-head*Math.sin(direction-.45));ctx.lineTo(ex-head*Math.cos(direction+.45),ey-head*Math.sin(direction+.45));ctx.closePath();ctx.fill();
      ctx.font='bold 14px system-ui';
      const alignRight=ex>width-110;
      ctx.textAlign=alignRight?'right':'left';
      const tx=alignRight?ex-9:Math.max(10,ex+9),ty=Math.max(18,Math.min(ground-8,ey));
      ctx.strokeStyle='#102c40';ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeText('マグヌス力',tx,ty);ctx.fillText('マグヌス力',tx,ty);
      ctx.restore();
    }
    const text=`${spin>0?'バックスピン':'トップスピン'} ${Math.abs(spin)} rpm ／ 投射角度 ${angle}° ／ ${time.toFixed(2)} s`;
    if(status.textContent!==text)status.textContent=text;
  }
  new ResizeObserver(()=>{
    const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;const dpr=devicePixelRatio||1;
    canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);draw();
  }).observe(canvas);
  function frame(now){const dt=Math.min(.04,Math.max(0,(now-last)/1000||0));last=now;
    if(!paused&&!document.hidden){clock+=dt*.65;if(clock>path.at(-1).t+1.3)clock=0;draw();}
    requestAnimationFrame(frame);
  }
  label();angleValue.textContent=angle+'°';requestAnimationFrame(frame);
  return {reset(){angle=20;angleInput.value=20;rebuild();},setSpin(value){spin=value;rebuild();canvas.setAttribute('aria-label',`右から左へ投射する${spin>0?'バックスピン':'トップスピン'}のボール。重力のみの放物線とマグヌス力を加えた軌跡の比較。飛行中のボール中心にマグヌス力の矢印を表示。`);draw();}};
}
