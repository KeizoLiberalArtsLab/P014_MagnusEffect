import assert from 'node:assert/strict';
import {launchState,traceTrajectory,trajectoryAcceleration,GRAVITY,LAUNCH,stateAt} from '../trajectory.js';
const start=launchState(),base=traceTrajectory(0);
const exactTime=(start.vy+Math.sqrt(start.vy**2+2*GRAVITY*LAUNCH.height))/GRAVITY;
assert(Math.abs(base.at(-1).t-exactTime)<1e-5);
assert(Math.abs(base.at(-1).x-start.vx*exactTime)<.001);
for(const spin of [-600,-180,-10,10,180,600]){
  const trace=traceTrajectory(spin),end=trace.at(-1);
  assert.equal(end.y,0);assert(end.t>0&&end.t<20);assert(end.x<0);
  for(const p of trace){
    for(const n of Object.values(p))assert(Number.isFinite(n));
    const energy=.5*(p.vx**2+p.vy**2)+GRAVITY*p.y;
    // A perpendicular Magnus force does no work, including the landing step.
    assert(Math.abs(energy-(.5*LAUNCH.speed**2+GRAVITY*LAUNCH.height))<1e-7);
  }
  const a=trajectoryAcceleration(start,spin);
  assert(Math.abs(a.ax*start.vx+(a.ay+GRAVITY)*start.vy)<1e-10);
}
assert(stateAt(traceTrajectory(180),.5).y>stateAt(base,.5).y);
assert(stateAt(traceTrajectory(-180),.5).y<stateAt(base,.5).y);
assert.equal(stateAt(base,100).y,0);
console.log('Trajectory passed: analytic parabola, spin direction, landing, finite states, and energy conservation.');

for(const degrees of [0,10,20]){
  const angle=degrees*Math.PI/180,start=launchState(angle),base=traceTrajectory(0,angle);
  const exact=(start.vy+Math.sqrt(start.vy**2+2*GRAVITY*LAUNCH.height))/GRAVITY;
  assert(Math.abs(base.at(-1).t-exact)<1e-8);
  assert(Math.abs(base.at(-1).x-start.vx*exact)<1e-7);
  if(degrees===0)assert.equal(start.vy,0);
  for(const spin of [-600,600]){
    const trace=traceTrajectory(spin,angle);
    assert.equal(trace[0].vx,start.vx);assert.equal(trace[0].vy,start.vy);
    assert.equal(trace.at(-1).y,0);assert(trace.at(-1).t<20);
  }
}
console.log('Launch angles passed: 0, 10, 20 degrees and both spin extremes.');
