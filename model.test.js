'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('./model');
const example=require('./example.json');
const custom=require('./divider.json');
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-10,actual+' vs '+expected);
test('finite gain changes virtual ground but leaves KCL intact',()=>{
  const {model:m,first,steps}=M.evaluate(example);
  near(m.slope,-90/11);near(m.vo,-9/11);near(m.vn,9/1100);
  assert.equal(first,'S5');assert.equal(steps[3].ok,true);
  assert.deepEqual(steps.at(-1).restore,[['A']]);
});
test('ideal limit and independent bias',()=>{
  const input={...example.input,infinite:true};
  assert.equal(M.evaluate({...example,input}).first,null);
  const v=M.evaluate({...example,input:{...input,noBias:false}});
  near(v.model.vo,-.81);assert.equal(v.first,'S4');
});
test('clamped solution conserves current over several parameter choices',()=>{
  for(const vin of [-2,-.1,0,.1,2])for(const infinite of [true,false])for(const noBias of [true,false]){
    const m=M.amplifier({...example.input,clamp:true,vin,infinite,noBias});
    near(m.ii,m.feedback+m.ib);
    if(Math.abs(vin)>=.1){near(m.vo,-Math.sign(vin)*.5);assert.equal(m.slope,null)}
  }
});
test('different derivations can independently support the same statement',()=>{
  const b=structuredClone(custom);
  assert.equal(M.evaluate(b).first,null);
  b.assumptions[1].on=false;
  assert.deepEqual(M.evaluate(b).steps.at(-1).restore,[['D'],['Z']]);
  b.assumptions[2].on=false;
  assert.deepEqual(M.evaluate(b).steps.at(-1).restore,[['D','P'],['Z','P']]);
});
test('document order is independent of evaluation order',()=>{
  const b=structuredClone(custom);b.steps.reverse();
  assert.equal(M.evaluate(b).first,null);
  b.assumptions[1].on=false;assert.equal(M.evaluate(b).first,'V');
});
test('reject invalid graphs, including cyclic alternative paths',()=>{
  const b=structuredClone(custom);
  b.steps[0].requires.push(['V']);
  assert.throws(()=>M.validate(b),/循环/);
  b.steps[0].requires=[['broken']];
  assert.throws(()=>M.validate(b),/未定义/);
  b.steps[0].id='Z';
  assert.throws(()=>M.validate(b),/唯一/);
  assert.throws(()=>M.amplifier({...example.input,ri:0}));
});
