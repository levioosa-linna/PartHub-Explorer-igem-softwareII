// Independent interface study. All values and relationships below are fictitious.
const points=[[320,190],[110,90],[320,44],[536,106],[110,300],[320,342],[536,295]]
const edges=[[1,0,1],[2,0,1],[0,3,1],[4,1,1],[5,4,1],[6,5,1],[0,5,2],[3,6,2],[1,2,2]]
const label=i=>'P-0'+(i+1), record=i=>'D-0'+(i+1)

const rows=[42,76,58,91,34,64,49], modes=['全部','引用','双生'], pages=['data','net','desk','help']
const fresh=()=>({row:1,id:0,filter:0,local:false,zoom:1})
const start=()=>({current:fresh(),list:[]})
const keys=['row','id','filter','local','zoom']
const describe=c=>[record(c.row),label(c.id),modes[c.filter],c.local?'相邻':'全图',c.zoom*100+'%']
function related(id,m){
 const g=[[],[],[]]
 for(const [a,b,k] of edges)if((!m||k===m)&&(a===id||b===id))
   g[k===2?2:a===id?0:1].push(id===a?b:a)
 return g
}
const valid=c=>c&&Number.isInteger(c.row)&&rows[c.row]!==undefined&&Number.isInteger(c.id)&&!!points[c.id]&&Number.isInteger(c.filter)&&!!modes[c.filter]&&typeof c.local==='boolean'&&[.75,1,1.25,1.5].includes(c.zoom)
function clean(c){
 if(!valid(c))throw Error('不支持的视图')
 return Object.fromEntries(keys.map(k=>[k,c[k]]))
}
function unpack(o){
 if(!o||o.version!==2||!Array.isArray(o.list)||o.list.length>8)throw Error('版本或数量不符')
 return {current:clean(o.current),list:o.list.map(v=>{
  if(!v||typeof v.name!=='string'||!v.name.trim()||v.name.length>24)throw Error('名称无效')
  return {name:v.name,...clean(v)}
 })}
}
function change(c,k,n){
 let v={...c}
 if(k==='row')Object.assign(v,{row:n,id:n,filter:0,local:false,zoom:1})
 if(k==='node')v.id=n
 if(k==='filter')v.filter=n
 if(k==='local')v.local=!v.local
 if(k==='zoom')v.zoom=n?Math.min(1.5,Math.max(.75,v.zoom+n*.25)):1
 return clean(v)
}
const diff=(a,b)=>keys.map(k=>a[k]!==b[k])
const code=c=>[c.row,c.id,c.filter,+c.local,4*c.zoom].join('-')
function decode(str){
 if(!/^\d-\d-\d-[01]-[3456]$/.test(str))throw Error('无效链接')
 const [row,id,filter,l,z]=str.split('-').map(Number)
 return clean({row,id,filter,local:!!l,zoom:z/4})
}
if(typeof module!=='undefined')module.exports={related,unpack,change,diff,code,decode,fresh,clean}
if(typeof document!=='undefined')boot()
function boot(){
 const $=x=>document.getElementById(x),storage='rap.demo.v2'
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const btn=(k,t,n=0,cls='',disabled=false)=>`<button data-do="${k}" data-n="${n}" class="${cls}" ${disabled?'disabled':''}>${t}</button>`
 let model=start(),page='net',past=[],future=[],path=[],tour=-1,sort=false,left=0,right=1,dialogAction,timer
 const snap=()=>JSON.stringify({model,page,path})
 const pack=()=>JSON.stringify({version:2,...model},null,2)
 function toast(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',2600)}
 function persist(){if(tour>=0)return;
  try{localStorage.setItem(storage,pack());saved=true;$('status').textContent='✓ 已自动保存在此浏览器'}catch{saved=false;$('status').textContent='仅当前会话 · 请导出备份'}
 }
 try{let str=localStorage.getItem(storage);if(str)model=unpack(JSON.parse(str))}catch{toast('本地记录不可用，使用默认视图')}
 if(location.hash.startsWith('#v=')){
  try{model.current=decode(location.hash.slice(3));history.replaceState(null,'',location.href.split('#')[0])}catch{toast('请核对分享链接')}
 }
 function commit(fn){
  let before=snap();fn()
  if(before!==snap()){past.push(before);if(past.length>80)past.shift();future=[]}
  persist();paint()
 }
 function rewind(from,to){
  if(!from.length)return
  to.push(snap());({model,page,path}=JSON.parse(from.pop()));tour=-1;persist();paint()
 }
 function ask(title,hint,value,fn){
  dialogAction=fn;$('question').textContent=title;$('hint').textContent=hint
  $('answer').hidden=value===null;$('answer').value=value||'';$('modal').showModal()
  if(value!==null)$('answer').select()
 }
 $('form').onsubmit=e=>{e.preventDefault();let v=$('answer').value.trim()
  if(!$('answer').hidden&&!v)return $('answer').focus()
  $('modal').close();dialogAction(v)}
 const graph=$('graph')
 graph.innerHTML=`<defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#c54b27"/></marker></defs>`+
 edges.map(([a,b,k],i)=>{
  let [x,y]=points[a],[u,v]=points[b],t=38/Math.hypot(x-u,y-v)
  return `<path id="e${i}" class="edge" d="M${x} ${y} L${u+(x-u)*t} ${v+(y-v)*t}" stroke="${k===1?'#c54b27':'#5366a4'}" ${k===1?'marker-end="url(#arrow)"':'stroke-dasharray="7 6"'} />`
 }).join('')+points.map(([x,y],i)=>`<g data-node="${i}" id="n${i}" data-do="node" data-n="${i}" transform="translate(${x} ${y})" role="button" aria-label="${label(i)}" tabindex="0"><circle r="34"/><text text-anchor="middle" y="6">${label(i)}</text></g>`).join('')
 $('jump').innerHTML=points.map((_,i)=>`<option value="${i}">${label(i)}</option>`).join('')
 $('jump').onchange=()=>go('node',+$('jump').value)
 let frame
 function camera(c){
  const [x,y]=points[c.id],w=680/c.zoom,h=392/c.zoom
  const aim=[Math.max(Math.min(0,680-w),Math.min(Math.max(0,680-w),x-w/2)),Math.max(Math.min(0,392-h),Math.min(Math.max(0,392-h),y-h/2)),w,h]
  const src=graph.getAttribute('viewBox').split(' ').map(Number),time=performance.now()
  cancelAnimationFrame(frame)
  function move(t){
   const r=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,(t-time)/210))
   graph.setAttribute('viewBox',aim.map((v,i)=>v+(src[i]-v)*(1-r)**3).join(' '))
   if(r<1)frame=requestAnimationFrame(move)
  }
  frame=requestAnimationFrame(move)
 }
 function network(c){
  const g=related(c.id,c.filter),adj=g.flat()
  $('filters').innerHTML=modes.map((v,i)=>btn('filter',v,i,c.filter===i?'on':'')).join('')
  $('local').classList.toggle('on',c.local);$('local').textContent=c.local?'显示全图':'只看相邻'
  $('scale').textContent=c.zoom*100+'%';$('jump').value=c.id
  edges.forEach(([a,b,k],i)=>{
   let hit=a===c.id||b===c.id,edge=$('e'+i)
   edge.setAttribute('opacity',(c.filter&&c.filter!==k)||(!hit&&c.local)?0:hit?1:.21)
   edge.setAttribute('stroke-width',hit?3:2)
  })
  points.forEach((_,i)=>{
   const n=$('n'+i),cur=i===c.id,near=adj.includes(i)
   n.style.visibility=c.local&&!near&&!cur?'hidden':'visible'
   n.firstElementChild.setAttribute('fill',cur?'#a23616':near?'#ffdfc9':'#eee8e4')
   n.lastElementChild.setAttribute('fill',cur?'white':'#472c27');n.setAttribute('aria-pressed',cur)
  })
  camera(c)
  $('detail').innerHTML=`<small>当前观察点　 /　${adj.length} 个相邻节点</small><h2>${label(c.id)}</h2>`+g.map((v,i)=>c.filter&&c.filter!==(i===2?2:1)?'':`<div class="group"><h3>${['它引用了谁','谁引用了它','双生关系'][i]}　${v.length}</h3>${v.map(n=>btn('node',label(n),n)).join('')||'<small>暂无相关节点</small>'}</div>`).join('')+
  `<div class="call">${!adj.length?'这个筛选下没有邻居。切回“全部”查看其他关系。':c.filter===2?'双生关系没有方向，从另一端看依然成立。':g[0].length?label(c.id)+' → '+label(g[0][0])+'，点右端可反查来源。':g[1].length?label(g[1][0])+' → '+label(c.id)+'，箭头指向当前节点。':'试着切换观察位置。'}</div>${btn('page','比较版本 →',2)}`
  $('crumbs').innerHTML='浏览足迹　'+[...path,c].slice(-7).map((v,i,a)=>i===a.length-1?'<b>'+label(v.id)+'</b>':btn('trail',label(v.id),path.length-a.length+1+i)).join(' › ')
 }
 function data(c){
  const order=rows.map((_,i)=>i);if(sort)order.sort((a,b)=>rows[b]-rows[a])
  $('data').innerHTML=`<div class="row"><h1>记录对比</h1><span class="space"></span>${btn('sort',sort?'按编号':'按示例值降序')}</div><div class="columns"><article><small>编号　/　示例值（无单位）　/　关联起点</small>${order.map(i=>`<button class="datum ${c.row===i?'on':''}" data-do="row" data-n="${i}"><b>${record(i)}</b><span class="track"><b style="width:${rows[i]}%"></b></span><b>${rows[i]}</b><span>${label(i)}</span></button>`).join('')}</article><article><small>当前记录</small><h2>${record(c.row)}</h2><b class="big">${rows[c.row]}</b><p>比全部记录的均值 ${(rows.reduce((a,b)=>a+b,0)/rows.length).toFixed(1)} ${rows[c.row]>rows.reduce((a,b)=>a+b,0)/rows.length?'高':'低'}。</p><div class="call">选中记录会把图的起点设为同编号节点。此映射仅用于演示，之后可以独立切换观察点。</div>${btn('page','打开关系图 →',1,'main')}<p>切换记录会清除浏览足迹，已保存的版本不变。</p></article></div>`
 }
 function desk(c){
  const list=model.list
  left=Math.min(left,list.length-1);if(left<0)left=0
  if(right>=list.length||right<0)right=list.length-1
  const sel=(id,n)=>`<select aria-label="${id==='left'?'左侧版本':'右侧版本'}" id="${id}">${list.map((v,i)=>`<option value="${i}" ${i===n?'selected':''}>${i+1} · ${esc(v.name)}</option>`).join('')}</select>`
  let table='<h2>比较两个版本</h2><p>保存两个不同的观察位置，即可逐项比较记录、节点、筛选与视图。</p>'+btn('page','返回关系图',1)
  if(list.length>=2){
   const a=list[left],b=list[right],d=diff(a,b)
   table=`<h2>版本对比</h2><div class="row">${sel('left',left)} 与 ${sel('right',right)}</div><p>${left===right?'选中了同一版本，请调整一侧。':d.filter(Boolean).length+' 项不同，橙色行标出发生变化的内容。'}</p><table><tr><th>字段</th><th>左侧</th><th>右侧</th></tr>${['记录','节点','关系','范围','缩放'].map((t,i)=>`<tr class="${d[i]?'diff':''}"><td>${t} ${d[i]?'*':''}</td><td>${describe(a)[i]}</td><td>${describe(b)[i]}</td></tr>`).join('')}</table><div class="row strip">${btn('restore','恢复左侧',left)}${btn('restore','恢复右侧',right,'main')}</div>`
  }
  $('desk').innerHTML=`<div class="row"><h1>版本工作区</h1><span class="space"></span>${btn('save','保存当前版本',0,'main')}</div><div class="pair"><article><h2>已保存　${list.length} / 8</h2>${list.map((v,i)=>`<div class="group"><h3>${i+1} · ${esc(v.name)}</h3><small>${describe(v).join('　')}</small><div class="row strip">${btn('restore','恢复',i)}${btn('rename','改名',i)}${btn('delete','删除',i)}</div></div>`).join('')||'<p>还没有版本。可先保存当前视图，再改变节点或筛选。</p>'}</article><article>${table}</article></div>`
  if(list.length>=2)for(let id of ['left','right'])$(id).onchange=e=>{if(id==='left')left=+e.target.value;else right=+e.target.value;desk(c);$(id).focus()}
 }


 const tourNames=['已选 D-02，对应起点 P-02。','沿引用方向到 P-01，已保存为“来源”。','P-04 的双生邻居是 P-07，已保存为“核对”。','对比两个版本，查看节点、关系和范围的差异。','已恢复“来源”，请核对 P-01 和全图。']
 let demo=null
 function step(n){
  tour=n
  const a=fresh(),b={...a,id:3,filter:2,local:true}
  model={current:n===0?{...a,id:1}:n===1||n===4?a:b,list:n===0?[]:[{...a,name:'来源'}]}
  if(n>=2)model.list.push({...b,name:'核对'})
  page=['data','net','net','desk','net'][n];left=0;right=1;path=n===1?[{...a,id:1}]:[]
  past=[];future=[];paint()
 }
 function leave(){
  if(!demo)return
  ;({model,page,path,past,future,left,right,sort}=demo);demo=null;tour=-1;paint()
 }
 function paint(){
  const c=model.current,active=document.activeElement
  if(document.body){document.body.classList.toggle("demo",tour>=0);document.body.dataset.page=page}
  const ref=active&&active.dataset&&active.dataset.do?[active.dataset.do,active.dataset.n]:null
  $('nav').innerHTML=['记录查询','关系网络','版本对比','使用说明'].map((t,i)=>btn('page',t,i,page===pages[i]?'on':'')).join('')
  $('summary').innerHTML=describe(c).map((v,i)=>`<span>${['记录','观察点','筛选','范围','缩放'][i]}<b>${v}</b></span>`).join('')
  $('tour').hidden=tour<0
  $('tour').innerHTML=tour<0?'':`<div class="row"><small>演示 ${tour+1} / 5</small>${tourNames[tour]}<span class="space"></span>${btn('prev','上一步',0,'',!tour)}${btn('next',tour===4?'结束演示':'下一步 →',0,'next')}${btn('leave','退出')}</div>`
  $('undo').disabled=!past.length;$('redo').disabled=!future.length
  $('status').textContent=tour>=0?'演示沙盒 · 退出将返回原进度':saved?'✓ 已自动保存在此浏览器':'仅当前会话 · 请导出备份'
  for(const p of pages){let e=$(p);if(p===page&&e.hidden){e.classList.remove('enter');e.hidden=false;e.classList.add('enter')}else e.hidden=p!==page}
  if(page==='data')data(c)
  if(page==='net')network(c)
  if(page==='desk')desk(c)
  if(page==='help')$('help').innerHTML=`<h1>从记录到可复查的视图</h1><div class="pair"><article><h2>试试这三步</h2><h3>01　选择一条记录</h3><p>每条虚构记录对应一个起点。记录编号保持不变，观察点可以继续移动。</p><h3>02　核对箭头</h3><p>选择 P-01，点 P-04。回看“谁引用了它”，可以找到 P-01。切到双生关系，查看 P-07。</p><h3>03　保存并比较</h3><p>保存前后两个版本，进入版本页。恢复后回到关系图。撤销可恢复误删的版本。</p>${btn('tour','试用五步演示',0,'main')}</article><article><h2>设计边界</h2><p>三个页面对应原作的KineticHub 记录、PartHub 2 关系和 RAP Builder 工作区概念。Builder 在此用于视图版本管理，未运行生物学模型。数据均为虚构。</p><h3>共享与备份</h3><p>分享链接只含当前视图的五个字段。离线或需要传递所有版本时请用 JSON。导入会替换工作区，可撤销。浏览器存储仅供本地使用。</p><h3>键盘</h3><p>Alt + 1 / 2 / 3 切页。Ctrl 或 ⌘ + Z 撤销，配合 Shift 重做。演示中可按方向键，Esc 退出。</p><p>演示模式采用预置情景，可自由点击。下一步载入下一情景，退出恢复之前的状态。</p></article></div>`
  if(ref&&active!==document.activeElement)document.querySelector('[data-do="'+ref[0]+'"]'+(ref[1]?'[data-n="'+ref[1]+'"]':''))?.focus({preventScroll:true})
 }
 function go(k,n=0){
  const c=model.current,l=model.list
  if(k==='tour'){if(document.body)window.scrollTo(0,0);if(!demo)demo={model,page,path,past,future,left,right,sort};step(0);return}
  if(k==='leave'||k==='next'&&tour===4)return leave()
  if(k==='next'||k==='prev')return step(Math.max(0,tour+(k==='next'?1:-1)))
  if(k==='cancel')return $('modal').close()
  if(k==='undo'||k==='redo')return k==='undo'?rewind(past,future):rewind(future,past)
  if(k==='sort'){sort=!sort;return paint()}
  if(k==='save'||k==='rename'){
   if(k==='save'&&l.length>=8)return toast('已满 8 个版本，请先导出或删除。')
   return ask(k==='save'?'保存版本':'修改名称',describe(c).join(' · '),k==='save'?label(c.id)+' · '+modes[c.filter]:l[n].name,name=>{
    commit(()=>{if(k==='rename')l[n].name=name;else{l.push({...c,name});left=Math.max(0,l.length-2);right=l.length-1}})
    toast('版本已保存')
   })
  }
  if(k==='reset')return ask('重置工作区？','将清空当前版本和浏览足迹。可以撤销。',null,()=>commit(()=>{model=start();path=[];page='net';sort=false}))
  if(k==='export'){
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([pack()],{type:'application/json'}));a.download='rap-views.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return
  }
  if(k==='import')return $('file').click()
  if(k==='share'){
   if(!/^https?:$/.test(location.protocol))return toast('离线请导出 JSON。发布后可复制视图链接。')
   const url=location.href.split('#')[0]+'#v='+code(c)
   return navigator.clipboard?.writeText ? navigator.clipboard.writeText(url).then(()=>toast('已复制当前视图链接')).catch(()=>prompt('复制此链接',url)):prompt('复制此链接',url)
  }
  commit(()=>{
   if(k==='page'){page=pages[n];if(document.body)window.scrollTo({top:0,behavior:'instant'})}
   if(k==='delete'){l.splice(n,1);left=0;right=1;toast('版本已删除，可撤销')}
   if(k==='restore'){model.current=clean(l[n]);path=[];page='net';toast('已恢复 '+l[n].name)}
   if(k==='trail'){model.current=path[n];path=path.slice(0,n)}
   if(k==='row')path=[]
   if(k==='node'&&n!==c.id)path=[...path,c].slice(-24)
   if(['row','node','filter','local','zoom'].includes(k))model.current=change(c,k,n)
  })
 }
 $('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return
  try{if(f.size>65536)throw Error()
   const data=unpack(JSON.parse(await f.text()))
   ask('导入 '+data.list.length+' 个版本？','将替换当前工作区，可以撤销。',null,()=>commit(()=>{model=data;page='net';path=[];left=0;right=1}))
  }catch{toast('文件无效，请使用本版导出的 JSON。')}
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)go(b.dataset.do,Number(b.dataset.n||0))})
 document.addEventListener('keydown',e=>{
  if($('modal').open||e.target.matches('input,select,textarea'))return
  if(e.target.matches('[data-node]')&&['Enter',' '].includes(e.key)){e.preventDefault();go('node',+e.target.dataset.n)}
  if(e.altKey&&/^[1-3]$/.test(e.key)){e.preventDefault();go('page',Number(e.key)-1)}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();go(e.shiftKey?'redo':'undo')}
  if(tour>=0&&['ArrowRight','ArrowLeft','Escape'].includes(e.key)){e.preventDefault();go(e.key==='Escape'?'leave':e.key==='ArrowRight'?'next':'prev')}
 })
 let saved=false
 persist();paint()
}

