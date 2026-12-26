docs.push({title:'RC 充电响应',type:'custom',assumptions:[
 {id:'C',label:'理想恒定电容 C > 0',on:true},{id:'R',label:'理想恒定电阻 R > 0',on:true},
 {id:'E',label:'输入为恒定电压 E',on:true},{id:'Z',label:'初始电压为零',on:false}],
 steps:[
 {id:'I',formula:'i = C · du/dt',note:'正电流流入电容电压的正端。电容是线性时不变量。',requires:[['C']]},
 {id:'K',formula:'E = Ri + u',note:'串联回路中，电源电压等于电阻与电容两端电压之和。',requires:[['R','E']]},
 {id:'D',formula:'RC · du/dt + u = E',note:'代入电容电流关系，得到一阶常系数微分方程。',requires:[['I','K']]},
 {id:'U',formula:'u(t) = E + (u₀ − E) exp(−t/RC)',note:'通解保留初始电容电压 u₀。式中指数为 −t/(RC)，t ≥ 0。',requires:[['D']]},
 {id:'F',formula:'u(t) = E(1 − exp(−t/RC))',note:'令初始电压为零，才得到常见的零状态响应。',requires:[['U','Z']]}]});
let doc,res,chosen,history=[],branchOnly=false;
const gold='#ffd263',cold='#ff916e',paper='#f4f1e7',bg='#132339';
begin('推导条件实验室','PREMISE LENS','<select id="preset" aria-label="推导示例"><option>空载分压器</option><option>反相放大器</option><option>RC 充电</option><option disabled>自定义推导</option></select>'+btn('json','编辑推导图')+btn('save','保存工程 ↓')+btn('notes','推导笔记 ↓'),
 '<main><section><div class="bar"><div><h1 id="title"></h1><p id="summary"></p></div><div class="row">'+btn('undo','↶ 撤销')+btn('only','只看前置关系')+'</div></div><div id="diagram"></div><button id="magnify">放大细看　＋</button><div class="bar"><small><em>━　依据成立</em>　　　 <strong>┄　缺少依据</strong>　　　 双圈为当前选中项</small><small id="total"></small></div><div id="conditions" class="row"></div></section><aside><div id="info"></div><div id="params"></div></aside></main><footer class="bar"><p>点左侧条件切换假设，点公式检查依据。只需满足一组备选依据，同组内须全部满足。</p><div class="row">'+btn('newCond','＋ 条件')+btn('newStep','＋ 推导步骤')+btn('svg','下载关系图 ↓')+'</div></footer>',
 svg(38,34,line('M6 5Q17 5 19 17T33 29M6 29Q17 29 19 17T33 5',gold,2)+dot(6,5,4,gold)+dot(6,29,4,cold)+dot(33,5,4,gold)+dot(33,29,4,gold)))
function install(obj,focus=chosen,preset=$('preset').selectedIndex,record=true){
 obj=structuredClone(obj)
 if(Array.isArray(obj?.assumptions))obj.assumptions=obj.assumptions.map(n=>({id:n.id,label:n.label,on:n.on}))
 if(Array.isArray(obj?.steps))obj.steps=obj.steps.map(n=>({id:n.id,formula:n.formula,note:n.note,requires:n.requires}))
 let r=Proof.evaluate(obj)
 if(record&&doc){history.push([doc,chosen,$('preset').selectedIndex]);if(history.length>64)history.shift()}
 doc=obj;res=r;chosen=Object.hasOwn(res.levels,focus)?focus:res.first||res.steps.at(-1).id;$('preset').selectedIndex=preset;draw()
}
const change=(fn,focus=chosen,preset)=>{let draft=structuredClone(doc);fn(draft);install(draft,focus,preset)}
function sample(i){install(structuredClone(docs[i]),['S','S5','F'][i],i)}
$('preset').onchange=e=>{let i=e.target.selectedIndex;e.target.selectedIndex=doc.title===docs[0].title?0:doc.type==='inverting'?1:doc.title===docs[2].title?2:3;sample(i)}
function draw(){
 let s=res.steps.find(a=>a.id===chosen),a=res.assumed.find(a=>a.id===chosen),n=s||a,valid=s?s.ok:a.on,model=res.model;
 set('title',doc.title);put('summary',res.first?'第一处失去依据　<strong>'+res.first+'　'+esc(res.steps.find(t=>t.id===res.first).formula.slice(0,54))+'</strong>':'所有推导步骤都有依据。可试着撤去一项条件。')
 set('total',res.steps.filter(x=>x.ok).length+' / '+res.steps.length+' 步成立')
 document.querySelector('[data-do="undo"]').disabled=!history.length;
 document.querySelector('[data-do="only"]').classList.toggle('on',branchOnly);
 document.querySelector('[data-do="newCond"]').disabled=!!model||doc.assumptions.length===12;
 document.querySelector('[data-do="newStep"]').disabled=doc.steps.length===40
 put('conditions',res.assumed.map(v=>btn('toggle|'+v.id,'<i>'+v.id+'</i>'+esc(v.label)+(model&&v.id==='L'?' · 自动':''),v.on?'yes':'no',model&&v.id==='L')).join(''))
 const basis=s?s.requires.map((bundle,i)=>'<div class="row basis"><small>'+(i?'或':'依据')+'</small>'+(bundle.length?bundle.map(id=>btn('focus|'+id,id)).join('<small>＋</small>'):'<em>基础关系</em>')+(s.live[i]?'<em>✓</em>':'<strong>×</strong>')+'</div>').join(''):'';
 let repair=s&&!s.ok?'<div class="repair"><p>最少补齐以下任意一组条件</p><div class="row">'+s.restore.map((g,i)=>btn('fix|'+i,'恢复 '+g.join(' + '),'on')).join('')+'</div></div>':''
 put('info','<div class="bar"><span class="mono">'+n.id+'　/　'+(s?'推导步骤':'前置条件')+'</span>'+(valid?'<em>● 有依据</em>':'<strong>○ 未满足</strong>')+'</div><h2>'+esc(n.formula||n.label)+'</h2><p>'+esc(n.note||(model?'条件取决于放大器模型，调整下方参数观察。':'手动切换这项假设，查看哪些步骤依赖它。'))+'</p>'+basis+repair+'<div class="row bottom">'+(s?btn('prev','上一步','',s===res.steps[0])+btn('next','下一步','',s===res.steps.at(-1)):model&&a.id==='L'?'':btn('toggle|'+a.id,a.on?'撤去条件':'恢复条件'))+btn('modify','编辑此项')+'</div>')
 if(model){
  let p=doc.input;
  put('params','<div class="bar"><b>反相放大器</b><strong>'+(model.clipped?'已削顶':'')+'</strong><em>'+fmt(model.vo)+' V</em></div><p>理想输出 '+fmt(model.ideal)+' V　反相端 '+fmt(model.vn)+' V</p><div class="fields">'+[['vin','输入 V'],['ri','Rᵢ / Ω'],['rf','R𝒇 / Ω'],['gain','开环增益'],['bias','偏置 μA'],['rail','限幅 ±V']].map(([k,t])=>'<label>'+t+'<input type="number" step="any" data-num="'+k+'" value="'+p[k]+'" '+((k==='gain'&&p.infinite||k==='bias'&&p.noBias||k==='rail'&&!p.clamp)?'disabled':'')+'></label>').join('')+'</div><div class="row">'+btn('clamp',p.clamp?'关闭限幅':'开启限幅',p.clamp?'on':'')+btn('ideal','理想极限')+btn('finite','有限增益')+'</div>')
 }else{
  put('params','<div class="bar"><b>逐步检查</b><small>按原文顺序</small></div><div class="list">'+res.steps.map(t=>btn('focus|'+t.id,'<span>'+t.id+'</span><span>'+esc(t.formula)+'</span>'+(t.ok?'<em>✓</em>':'<strong>×</strong>'),t.id===chosen?'on':'')).join('')+'</div>')
 }
 graph()
}
function graph(){
 const nodes=[...res.assumed,...res.steps],by=new Map(nodes.map(z=>[z.id,z])),levels=Array.from({length:Math.max(...Object.values(res.levels))+1},()=>[]);
 for(let n of nodes)levels[res.levels[n.id]].push(n);
 if(!levels[0].length)levels.shift()
 const W=Math.max(915,levels.length*196+54),H=Math.max(480,Math.max(...levels.map(l=>l.length))*136+32),
 positions=Object.create(null),tone=n=>(n.on??n.ok)?gold:cold,seen=new Set()
 function visit(id){if(seen.has(id))return;seen.add(id);by.get(id).requires?.flat().forEach(visit)}
 visit(chosen)
 levels.forEach((l,i)=>l.forEach((n,j)=>{positions[n.id]=[levels.length===1?W/2:106+i*(W-216)/(levels.length-1),Math.round((H-38)*(j+.5)/l.length)]}))
 let links='',dots='',textColor='#ced8e3'
 for(let n of nodes){
  let [x,y]=positions[n.id],color=tone(n),pick=n.id===chosen,dim=branchOnly&&!seen.has(n.id),name=n.label||n.formula,r=pick?40:32;
  for(let k of new Set(n.requires?.flat()||[])){
   let [u,v]=positions[k],mid=(x+u)/2,ok=by.get(k).ok??by.get(k).on,bright=seen.has(n.id)&&seen.has(k),D='M'+u+' '+v+'C'+mid+' '+v+' '+mid+' '+y+' '+x+' '+y
   if(res.levels[n.id]-res.levels[k]>1){
    let rail=H-12-Math.min(4,res.levels[k])*4;
    D='M'+u+' '+v+'C'+(u+91)+' '+v+' '+(u+45)+' '+rail+' '+(u+135)+' '+rail+'H'+(x-135)+'C'+(x-45)+' '+rail+' '+(x-91)+' '+y+' '+x+' '+y
   }
   links+='<g opacity="'+(branchOnly&&!bright?.08:bright?.92:.58)+'">'+line(D,ok?gold:cold,bright?2.1:1.5,ok?'':'stroke-dasharray="5 7"')+(ok&&bright?line(D,paper,3,'class="beam" stroke-linecap="round" stroke-dasharray="1 43"'):'')+'</g>'
  }
  let length=0,label='';
  for(let a of name){length+=/[\u4e00-\u9fff]/.test(a)?1:a===' '?.27:.55;if(length>12){label+='…';break}label+=a}
  let art=(pick?dot(x,y,r+12,color+'0a',color+'60',1)+dot(x,y,r+6,'none',color,1):'')+dot(x,y,r,pick?color:bg,color,1.7)+txt(x,y+9,n.id,pick?bg:color,Math.min(29,95/n.id.length))
  art+='<text x="'+x+'" y="'+(y+r+30)+'" text-anchor="middle" font-size="16" fill="'+(pick?paper:textColor)+'" paint-order="stroke" stroke="'+bg+'" stroke-width="6">'+esc(label)+'</text>'
  if(n.label)art+=dot(x+24,y-24,6,n.on?gold:bg,tone(n),1.7)
  dots+='<g opacity="'+(dim?.25:1)+'">'+group(n.label&&(!res.model||n.id!=='L')?'toggle|'+n.id:'focus|'+n.id,name,art)+'</g>'
 }
 let g=$('diagram');g.style.setProperty('--w',W>1100?W+'px':'685px');g.style.setProperty('--h',H>600?H+'px':'335px')
 put('diagram',svg(W,H,'<rect width="'+W+'" height="'+H+'" fill="'+bg+'"/>'+links+dots))
}
function toggle(k){change(d=>{
 if(d.type==='custom'){let a=d.assumptions.find(a=>a.id===k);a.on=!a.on}
 else if(k==='A')d.input.infinite=!d.input.infinite
 else if(k==='B'){d.input.noBias=!d.input.noBias;if(!d.input.noBias&&!d.input.bias)d.input.bias=10}
})}
function changeNode(mode){
 const s=doc.steps.find(z=>z.id===chosen),a=doc.assumptions.find(z=>z.id===chosen),fresh=mode!=='modify',step=fresh?mode==='newStep':!!s;
 let id=(step?'S':'A')+1;for(let n=2;Object.hasOwn(res.levels,id);n++)id=(step?'S':'A')+n;
 let init=fresh?step?{id,formula:'',note:'',requires:[[chosen]]}:{id,label:'',on:true}:s||a;
 edit(fresh?step?'新增推导步骤':'新增条件':'修改 '+chosen,JSON.stringify(init,null,2),step?'formula 填公式，note 填解释。requires 用嵌套数组写前置条件，例如 [["A","B"],["C"]] 表示同时有 A 和 B，或单独有 C。基础关系填 [[]]。':'label 为条件描述，on 为初始状态。内置放大器的开关由实际模型决定。',source=>{
  let n=JSON.parse(source)
  if(!fresh&&n.id!==chosen)throw Error('为保留各节点的引用，请在完整推导图中改 ID。')
  change(d=>{let l=step?d.steps:d.assumptions;if(fresh)l.push(n);else l[l.findIndex(t=>t.id===chosen)]=n},n.id,3)
 })
}
$('params').onchange=e=>{
 const k=e.target.dataset.num;if(!k)return;
 try{change(d=>d.input[k]=e.target.valueAsNumber)}catch(ex){draw();warn(ex.message)}
}
$('params').onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input'))e.target.blur()}
act((k,v)=>{
 let i=res.steps.findIndex(s=>s.id===chosen)
 if(k==='toggle')return toggle(v)
 if(k==='focus')chosen=v
 if(k==='only')branchOnly=!branchOnly
 if(k==='prev'||k==='next')chosen=res.steps[i+(k==='prev'?-1:1)].id
 if(k==='fix')return change(d=>{
  for(let id of res.steps[i].restore[v]){
   if(!res.model)d.assumptions.find(a=>a.id===id).on=true
   else if(id==='A')d.input.infinite=true
   else if(id==='B')d.input.noBias=true
   else if(id==='L')d.input.clamp=false
  }
 })
 if(k==='undo')return install(...history.pop(),false)
 if(k==='clamp')return change(d=>d.input.clamp=!d.input.clamp)
 if(k==='ideal'||k==='finite')return change(d=>Object.assign(d.input,{infinite:k==='ideal',clamp:false,noBias:true}))
 if(k==='json')return edit('编辑推导图',JSON.stringify(doc,null,2),'可导入工程 JSON。自定义图使用 custom，可有 0–12 个条件、1–40 步推导。只验证依赖是否得到支持，不检验公式本身的数学正误。',s=>install(JSON.parse(s),null,3))
 if(['modify','newCond','newStep'].includes(k))return changeNode(k)
 if(k==='save')return save('proof.json',JSON.stringify(doc,null,2))
 if(k==='svg')return save('proof.svg',$('diagram').querySelector('svg').outerHTML)
 if(k==='notes')return save('proof.txt',[doc.title,...res.assumed.map(a=>a.id+' '+a.label+' '+(a.on?'成立':'撤去')),...res.steps.map(s=>s.id+' '+s.formula+' '+(s.ok?'有依据':'缺少依据')+'\n'+s.note+'\n依据 '+s.requires.map(g=>g.join(' + ')||'基础关系').join(' 或 ')),...(res.model?[JSON.stringify(doc.input),JSON.stringify(res.model)]:[])].join('\n\n'))
 draw()
})
sample(0)
const canvasPanel=$('magnify').previousElementSibling;
$('magnify').onclick=()=>{
 let expanded=canvasPanel.classList.toggle('expanded')
 $('magnify').textContent=expanded?'适应窗口　−':'放大细看　＋'
}
