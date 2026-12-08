import assert from 'node:assert/strict';
import {velocity,relativeForce} from '../model.js';
assert.equal(relativeForce(10,180),1);
assert.equal(relativeForce(10,-180),-1);
assert.equal(relativeForce(0,180),0);
assert.equal(relativeForce(10,0),0);
for(const spin of [-600,0,600])for(let a=0;a<Math.PI*2;a+=.1){const x=Math.cos(a)*1.000001,y=Math.sin(a)*1.000001,v=velocity(x,y,1,spin);assert(Math.abs(x*v[0]+y*v[1])<.00001);}
const top=velocity(0,-1.01,1,180),bottom=velocity(0,1.01,1,180);
assert(top[0]>bottom[0]);
assert.deepEqual(velocity(2,3,1,180).map((v,i)=>i?-v:v),velocity(2,-3,1,-180));
console.log('Model passed: force direction, zero flow/spin, surface impermeability, symmetry.');
