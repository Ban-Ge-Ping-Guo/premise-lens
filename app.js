'use strict';
const amp={
  "title": "反相放大器",
  "type": "inverting",
  "input": {
    "vin": 0.1,
    "ri": 1000,
    "rf": 9000,
    "gain": 100,
    "bias": 10,
    "rail": 0.5,
    "noBias": true,
    "infinite": false,
    "clamp": false
  },
  "assumptions": [
    {
      "id": "A",
      "label": "开环增益趋于无穷",
      "on": false
    },
    {
      "id": "B",
      "label": "输入偏置电流为零",
      "on": true
    },
    {
      "id": "L",
      "label": "输出未受限幅",
      "on": true
    }
  ],
  "steps": [
    {
      "id": "S1",
      "formula": "Iᵢ = (Vᵢ − V₋) / Rᵢ",
      "note": "输入支路欧姆定律，正方向指向求和节点。",
      "requires": [
        []
      ]
    },
    {
      "id": "S2",
      "formula": "I𝒇 = (V₋ − Vₒ) / R𝒇",
      "note": "反馈支路从求和节点指向输出。",
      "requires": [
        []
      ]
    },
    {
      "id": "S3",
      "formula": "Iᵢ = I𝒇 + Iᵦ",
      "note": "取偏置电流流入反相端为正。即使输出削顶，节点仍满足电流守恒。",
      "requires": [
        [
          "S1",
          "S2"
        ]
      ]
    },
    {
      "id": "S4",
      "formula": "Iᵢ = I𝒇",
      "note": "要直接消去偏置项，需要输入端不取电流。",
      "requires": [
        [
          "S3",
          "B"
        ]
      ]
    },
    {
      "id": "S5",
      "formula": "V₋ ≈ V₊ = 0",
      "note": "虚地近似需要负反馈线性工作，且开环增益足够大。此处按无限增益极限判断。",
      "requires": [
        [
          "A",
          "L"
        ]
      ]
    },
    {
      "id": "S6",
      "formula": "Vₒ ≈ −(R𝒇 / Rᵢ) Vᵢ",
      "note": "用虚地代入两支路电流并整理。某个输入下恰好相同，仍不能补足推导依据。",
      "requires": [
        [
          "S4",
          "S5"
        ]
      ]
    }
  ]
};
const divider={
  "title": "空载分压公式",
  "type": "custom",
  "assumptions": [
    {
      "id": "D",
      "label": "输出测量端已断开",
      "on": false
    },
    {
      "id": "Z",
      "label": "测量端输入阻抗无限大",
      "on": true
    },
    {
      "id": "P",
      "label": "两电阻均为有限正值",
      "on": true
    }
  ],
  "steps": [
    {
      "id": "I",
      "formula": "Iₗ = 0",
      "note": "端口断开或接理想电压表，测量支路都不取电流。",
      "requires": [
        [
          "D"
        ],
        [
          "Z"
        ]
      ]
    },
    {
      "id": "K",
      "formula": "I₁ = I₂ + Iₗ",
      "note": "节点电流守恒。",
      "requires": [
        []
      ]
    },
    {
      "id": "S",
      "formula": "I₁ = I₂",
      "note": "代入零负载电流。",
      "requires": [
        [
          "I",
          "K"
        ]
      ]
    },
    {
      "id": "V",
      "formula": "Vₒ = Vᵢ R₂ / (R₁ + R₂)",
      "note": "串联电流相等且分母非零。",
      "requires": [
        [
          "P",
          "S"
        ]
      ]
    }
  ]
};
let doc,answer,selected;
const symbols={vin:'输入 V',ri:'Rᵢ · Ω',rf:'R𝒇 · Ω',gain:'开环增益 A',bias:'偏置 μA',rail:'摆幅 ±V'};
const switching={infinite:'A · 开环增益取无穷大',noBias:'B · 忽略输入偏置电流',clamp:'L · 启用有限输出摆幅'};
function load(data){
  const next=Proof.evaluate(data);
  doc=structuredClone(data);answer=next;
  const special=!!answer.model;
  by('title').textContent=doc.title;
  by('numbers').hidden=by('physics').hidden=!special;
  by('fields').innerHTML=special?Object.entries(symbols).map(([key,title])=>field(key,title,doc.input[key])).join(''):'';
  by('controls').innerHTML=(special?Object.entries(switching).map(([id,label])=>({id,label,on:doc.input[id]})):doc.assumptions)
    .map((a,i)=>'<label class="tick"><input type="checkbox" data-key="'+a.id+'" id="choice'+i+'" '+(a.on?'checked':'')+'>'+esc(special?a.label:a.id+' · '+a.label)+'</label>').join('');
  by('tip').textContent=special?'条件 L 根据未限幅输出与摆幅自动判断。切换理想增益后，先观察 S5。':'试着逐个撤回条件，检查另一条推导路径能否保留结论。';
  selected=null;render();
}
function diagram(){
  const nodes=[...answer.assumed,...answer.steps];
  // Move premises next to their first consumer and order each layer by
  // downstream destinations. Long edges take a channel above the nodes.
  const ranks={...answer.levels};
  const uses=new Map(nodes.map(n=>[n.id,answer.steps.filter(s=>s.requires.flat().includes(n.id))]));
  for(const n of nodes.slice().sort((a,b)=>ranks[b.id]-ranks[a.id])){
    const users=uses.get(n.id);
    if(users.length)ranks[n.id]=Math.min(...users.map(s=>ranks[s.id]))-1;
  }
  const groups=new Map();
  for(const node of nodes){
    const l=ranks[node.id];
    if(!groups.has(l))groups.set(l,[]);
    groups.get(l).push(node);
  }
  const levels=[...groups.keys()].sort((a,b)=>a-b);
  const maxlen=Math.max(...nodes.map(n=>n.id.length));
  const box=Math.max(66,maxlen*10+18),spacing=box+65;
  const w=Math.max(480,(levels.length-1)*spacing+box+60),h=Math.max(188,Math.max(...[...groups.values()].map(g=>g.length))*64+12);
  const centers=new Map(),ancestors=new Set([selected]);
  function mark(id){
    const step=answer.steps.find(n=>n.id===id);
    for(const dep of step?.requires.flat()||[])if(!ancestors.has(dep)){ancestors.add(dep);mark(dep)}
  }
  mark(selected);
  const slot=new Map();
  for(const l of levels.slice().reverse()){
    const score=n=>uses.get(n.id).reduce((a,b)=>a+slot.get(b.id),0)/(uses.get(n.id).length||1);
    groups.get(l).sort((a,b)=>score(a)-score(b)).forEach((n,k)=>slot.set(n.id,k));
  }
  levels.forEach((l,i)=>{
    const group=groups.get(l);
    group.forEach((n,k)=>centers.set(n.id,[w/2+spacing*(i-(levels.length-1)/2),h*(k+1)/(group.length+1)]));
  });
  let svg='<svg xmlns="http://www.w3.org/2000/svg" style="min-width:'+Math.round(w*.75)+'px;min-height:'+Math.round(h*.75)+'px" viewBox="0 0 '+w+' '+h+'"><rect width="'+w+'" height="'+h+'" fill="#132c3c"/>';
  for(const node of answer.steps){
    const [x,y]=centers.get(node.id);
    node.requires.forEach((g,i)=>g.forEach(id=>{
      const [a,b]=centers.get(id);
      const left=a+box/2,right=x-box/2;
      const dep=nodes.find(n=>n.id===id);
      const live=answer.steps.includes(dep)?dep.ok:dep.on;
      const path=right-left<spacing?'M'+left+' '+b+'C'+(left+32)+' '+b+' '+(right-32)+' '+y+' '+right+' '+y:
        'M'+left+' '+b+'H'+(left+14)+'V12H'+(right-14)+'V'+y+'H'+right;
      svg+='<path d="'+path+'" fill="none" stroke="'+(live?'#77d6ba':'#ffae82')+'" stroke-width="2.3" stroke-opacity="'+(ancestors.has(node.id)?1:.5)+'" '+(live?'':'stroke-dasharray="5 4"')+'/>';
    }));
  }
  for(const node of nodes){
    const [x,y]=centers.get(node.id),input=Object.hasOwn(node,'label')&&!answer.steps.includes(node);
    const ok=input?node.on:node.ok;
    const color=ok?'#8ce5c6':'#ffb78a';
    svg+='<g data-hit="'+node.id+'"><title>'+esc(input?node.label:node.formula)+'</title><rect x="'+(x-box/2)+'" y="'+(y-18)+'" width="'+box+'" height="36" rx="'+(input?18:5)+'" fill="'+(ok?'#134745':'#58382d')+'" stroke="'+(node.id===selected?'white':color)+'" stroke-width="'+(node.id===selected?3:1.5)+'"/><text x="'+x+'" y="'+(y+6)+'" text-anchor="middle" fill="'+color+'" font-family="monospace" font-size="17">'+node.id+'</text></g>';
  }
  by('graph').innerHTML=svg+'</svg>';
}
function reasons(step){
  return step.requires.map((g,i)=>(step.live[i]?'✓ ':'× ')+(g.join(' + ')||'基础关系')).join('　或　');
}
function repair(step){
  return step.restore.map(g=>g.join(' + ')).join(' 或 ');
}
function focusNode(id){
  selected=id;diagram();
  const n=answer.steps.find(s=>s.id===id),a=answer.assumed.find(s=>s.id===id);
  by('detail').innerHTML=n?'<div class="formula">'+n.id+'　'+esc(n.formula)+'</div><p>'+esc(n.note)+'</p><p class="muted">'+reasons(n)+(n.ok?'':'　·　补回 '+repair(n))+'</p>':
    '<b>'+a.id+' · '+esc(a.label)+'</b>　'+(a.on?'成立':'撤回');
}
function render(){
  answer=Proof.evaluate(doc);
  doc.assumptions=answer.assumed;
  by('source').value=JSON.stringify(doc,null,2);
  const first=answer.first,m=answer.model;
  by('result').textContent=first?'第一个缺少依据的步骤是 '+first+'。其余步骤分别核对。':'每一步都有至少一条完整依据。';
  by('result').className='notice'+(first?'':' ok');
  by('steps').innerHTML=answer.steps.map(n=>'<div><div class="bar"><button data-step="'+n.id+'">'+n.id+' · '+esc(n.formula)+'</button><b class="'+(n.ok?'good':'hot')+'">'+(n.ok?'有依据':'缺依据')+'</b></div><p class="muted">'+reasons(n)+(n.ok?'':'　·　最少补回 '+repair(n))+'</p></div>').join('');
  focusNode(selected||first||answer.steps.at(-1).id);
  if(!m){by('metrics').innerHTML='';return}
  const values=[['理想输出 V',m.ideal],['模型输出 V',m.vo],['求和点 V',m.vn]];
  by('metrics').innerHTML='<div class="stats">'+values.map(([label,val])=>'<div><small>'+label+'</small><strong>'+fmt(val)+'</strong></div>').join('')+'</div><p>'+
    (m.clipped?'已限幅 · 线性候选 '+fmt(m.unbounded)+' V 超出范围，停止使用闭环线性增益。':'未限幅 · 线性增益 '+fmt(m.slope)+' V/V')+'　输出偏差 '+fmt(m.vo-m.ideal)+' V</p>';
  by('balance').textContent='电流核对 · Iᵢ '+fmt(m.ii*1e6)+' μA，I𝒇 '+fmt(m.feedback*1e6)+' μA，Iᵦ '+fmt(m.ib*1e6)+' μA。';
}
by('controls').onchange=e=>{
  const key=e.target.dataset.key;
  if(doc.type==='inverting')doc.input[key]=e.target.checked;
  else doc.assumptions.find(a=>a.id===key).on=e.target.checked;
  selected=null;render();
};
by('fields').onchange=guard(e=>{
  const f=e.target;
  const trial={...doc.input,[f.id]:f.valueAsNumber};
  try { Proof.amplifier(trial) }catch(err){f.value=doc.input[f.id];throw err}
  doc.input=trial;selected=null;render();
});
by('graph').onclick=e=>{const hit=e.target.closest('[data-hit]');if(hit)focusNode(hit.dataset.hit)};
by('steps').onclick=e=>{if(e.target.dataset.step){focusNode(e.target.dataset.step);by('detail').scrollIntoView({block:'nearest'})}};
by('amp').onclick=guard(()=>load(amp));
by('alt').onclick=guard(()=>load(divider));
for(const mode of ['ideal','finite','limited'])by(mode).onclick=()=>load({...amp,input:{...amp.input,infinite:mode==='ideal',clamp:mode==='limited'}});
by('apply').onclick=guard(()=>load(JSON.parse(by('source').value)));
loadFile(text=>load(JSON.parse(text)));
by('save').onclick=()=>jsonFile('derivation',doc);
by('snapshot').onclick=()=>save('dependencies.svg',by('graph').firstElementChild.outerHTML);
by('report').onclick=()=>{
  const lines=[doc.title,'',...answer.assumed.map(a=>a.id+' '+a.label+' '+(a.on?'✓':'×')),''];
  for(const n of answer.steps)lines.push(n.id+'  '+n.formula,n.note,reasons(n),n.ok?'有效':'缺依据，补回 '+repair(n),'');
  if(answer.model)lines.push('参数（电阻 Ω、电压 V、bias μA）',JSON.stringify(doc.input),'计算结果（SI）',JSON.stringify(answer.model));
  save('notes.txt',lines.join('\n'));
};
load(amp);
