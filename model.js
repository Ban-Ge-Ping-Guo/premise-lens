'use strict';
const Proof=(()=>{
  function amplifier(p){
    for(const [name,min,max] of [
      ['vin',-100,100],['ri',1,1e8],['rf',1,1e8],['gain',1,1e10],['bias',-1e5,1e5],['rail',.001,200]
    ])if(!Number.isFinite(p?.[name])||p[name]<min||p[name]>max)
      throw Error(name+' 范围为 '+min+' 到 '+max+'。');
    for(const key of ['noBias','infinite','clamp'])if(typeof p[key]!=='boolean')throw Error('请填写布尔开关 '+key);
    // Positive current flows into the inverting input. The other input is grounded.
    const g=p.rf/p.ri,ib=p.noBias?0:p.bias*1e-6;
    const ideal=-g*p.vin;
    const unbounded=(ideal+p.rf*ib)/(p.infinite?1:1+(1+g)/p.gain);
    const vo=p.clamp?Math.min(p.rail,Math.max(-p.rail,unbounded)):unbounded;
    const clipped=vo!==unbounded;
    const vn=clipped?(g*p.vin+vo-p.rf*ib)/(1+g):p.infinite?0:-vo/p.gain;
    return {vo,ideal,vn,unbounded,clipped,ib,ii:(p.vin-vn)/p.ri,feedback:(vn-vo)/p.rf,
      slope:clipped?null:-g/(p.infinite?1:1+(1+g)/p.gain)};
  }
  function validate(doc){
    if(!doc||!['inverting','custom'].includes(doc.type)||!Array.isArray(doc.steps)||!doc.steps.length||
      !Array.isArray(doc.assumptions)||doc.steps.length>40||doc.assumptions.length>12)
      throw Error('需要 1–40 步推导和最多 12 个条件。');
    const text=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
    if(!text(doc.title,100))throw Error('请提供标题。');
    const nodes=new Map();
    for(const n of [...doc.assumptions,...doc.steps]){
      if(!n||!/^[_a-zA-Z][_a-zA-Z0-9]{0,11}$/.test(n.id)||typeof n.id!=='string'||nodes.has(n.id))
        throw Error('ID 必须唯一，使用字母、数字、下划线，最长 12 位，不以数字开头。');
      nodes.set(n.id,n);
    }
    if(doc.type==='inverting'){
      if(doc.assumptions.length!==3||!['A','B','L'].every(k=>doc.assumptions.some(a=>a.id===k)))
        throw Error('内置模型需要 A、B、L 三个条件。自定义请将 type 改为 custom。');
      amplifier(doc.input);
    }
    for(const n of doc.assumptions)if(!text(n.label,100)||typeof n.on!=='boolean')throw Error(n.id+' 需要 label 与布尔值 on');
    for(const step of doc.steps){
      if(!text(step.formula,500)||!text(step.note,800)||!Array.isArray(step.requires)||!step.requires.length||step.requires.length>10)
        throw Error(step.id+' 需要公式、说明和 1–10 组依据。');
      for(const group of step.requires){
        if(!Array.isArray(group)||group.length>20)throw Error(step.id+' 的每条依据必须是 ID 数组，至多 20 项。');
        for(const id of group)if(!nodes.has(id))throw Error(step.id+' 引用了未定义的节点 '+id);
      }
    }
    // Topological levels also determine the layout. Reject cycles in unused branches.
    const levels=new Map(doc.assumptions.map(a=>[a.id,0])),visiting=new Set();
    function level(id){
      if(levels.has(id))return levels.get(id);
      if(visiting.has(id))throw Error('检测到循环依赖 '+id);
      visiting.add(id);
      const v=1+Math.max(0,...nodes.get(id).requires.flat().map(level));
      visiting.delete(id);levels.set(id,v);return v;
    }
    for(const step of doc.steps)level(step.id);
    return levels;
  }
  function evaluate(doc){
    const levels=validate(doc);
    const model=doc.type==='inverting'?amplifier(doc.input):null;
    const inputs=model?{A:doc.input.infinite,B:model.ib===0,L:!model.clipped}:null;
    const assumed=doc.assumptions.map(n=>({...n,on:model?inputs[n.id]:n.on}));
    const ordered=doc.steps.slice().sort((a,b)=>levels.get(a.id)-levels.get(b.id));
    const disabled=assumed.filter(a=>!a.on).map(a=>a.id);
    const active=new Set(assumed.filter(a=>a.on).map(a=>a.id));
    const run=set=>{
      for(const n of ordered)if(n.requires.some(group=>group.every(id=>set.has(id))))set.add(n.id);
      return set;
    };
    const valid=run(new Set(active));
    // Enumerate at most 4096 enablement masks and compare their cardinalities.
    // Keep up to eight minimum-cardinality repairs per step.
    const repairs=new Map();
    for(let mask=1;mask<(1<<disabled.length);mask++){
      const add=disabled.filter((_,i)=>(1<<i)&mask);
      const trial=run(new Set([...active,...add]));
      for(const n of ordered)if(!valid.has(n.id)&&trial.has(n.id)){
        let best=repairs.get(n.id);
        if(!best||best[0].length>add.length){best=[];repairs.set(n.id,best)}
        if(!best.length||best[0].length===add.length&&best.length<8)best.push(add);
      }
    }
    const steps=doc.steps.map(n=>({...n,ok:valid.has(n.id),restore:repairs.get(n.id)||[],
      live:n.requires.map(group=>group.every(id=>valid.has(id)))}));
    return {assumed,steps,model,levels:Object.fromEntries(levels),first:steps.find(s=>!s.ok)?.id||null};
  }
  return {validate,evaluate,amplifier};
})();
if(typeof module!=='undefined')module.exports=Proof;
