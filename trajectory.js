// Teaching model: gravity plus a Magnus acceleration perpendicular to velocity.
// The gain is illustrative; it does not represent measured coefficients of a ball.
export const LAUNCH = {speed:35, angle:20*Math.PI/180, height:1.8};
export const GRAVITY = 9.81;
export const MAGNUS_GAIN = .08; // 1/s at 180 rpm
export const TRAJECTORY_STEP = 1/120;
export function launchState(angle=LAUNCH.angle){
  return {x:0,y:LAUNCH.height,vx:-LAUNCH.speed*Math.cos(angle),vy:LAUNCH.speed*Math.sin(angle),t:0};
}
export function trajectoryAcceleration(s,spin){
  const k=MAGNUS_GAIN*spin/180;
  return {ax:k*s.vy,ay:-GRAVITY-k*s.vx};
}
export function trajectoryStep(s,spin,dt=TRAJECTORY_STEP){
  const derivative=p=>{const a=trajectoryAcceleration(p,spin);return {x:p.vx,y:p.vy,vx:a.ax,vy:a.ay};};
  const shifted=(d,f)=>({x:s.x+d.x*f,y:s.y+d.y*f,vx:s.vx+d.vx*f,vy:s.vy+d.vy*f});
  const a=derivative(s),b=derivative(shifted(a,dt/2)),c=derivative(shifted(b,dt/2)),d=derivative(shifted(c,dt));
  const next={t:s.t+dt};
  for(const key of ['x','y','vx','vy'])next[key]=s[key]+dt*(a[key]+2*b[key]+2*c[key]+d[key])/6;
  return next;
}
export function traceTrajectory(spin,angle=LAUNCH.angle){
  let s=launchState(angle);const path=[s];
  for(let i=0;i<2400;i++){
    const next=trajectoryStep(s,spin);
    if(next.y<=0){
      let low=0,high=TRAJECTORY_STEP;
      for(let j=0;j<32;j++){
        const middle=(low+high)/2;
        if(trajectoryStep(s,spin,middle).y>0)low=middle;else high=middle;
      }
      const end=trajectoryStep(s,spin,(low+high)/2);
      end.y=0;path.push(end);return path;
    }
    path.push(next);s=next;
  }
  return path;
}
export function stateAt(path,time){
  const i=Math.min(path.length-2,Math.max(0,Math.floor(time/TRAJECTORY_STEP)));
  const a=path[i],b=path[i+1],f=Math.max(0,Math.min(1,(time-a.t)/(b.t-a.t)));
  const state={};for(const key of ['x','y','vx','vy','t'])state[key]=a[key]+f*(b[key]-a[key]);
  return state;
}
