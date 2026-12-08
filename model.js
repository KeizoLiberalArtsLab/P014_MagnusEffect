// Dimensionless circular cross-section. Positive spin is clockwise on screen.
export function velocity(x, y, flow, spin) {
  const r2 = x*x + y*y;
  if (r2 < 1) return [0, 0];
  const strength = spin / 600 * 1.5;
  return [flow * (1 - (x*x-y*y)/(r2*r2)) - strength*y/r2,
    -flow*2*x*y/(r2*r2) + strength*x/r2];
}
export function relativeForce(flow, spin) { return flow / 10 * spin / 180; }
export function stepParticle(p, dt, flow, spin) {
  const a=velocity(p.x,p.y,flow,spin);
  const b=velocity(p.x+a[0]*dt/2,p.y+a[1]*dt/2,flow,spin);
  const x=p.x+b[0]*dt,y=p.y+b[1]*dt;
  return x*x+y*y>1.001 ? {x,y} : null;
}
