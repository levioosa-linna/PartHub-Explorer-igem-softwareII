// Exercise the real event handlers with a small DOM double. This is not a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const source=fs.readFileSync(__dirname+'/../studio.js','utf8')
const html=fs.readFileSync(__dirname+'/../index.html','utf8')
const events={},el={},cache={}
function stub(id){
 const attrs={}
 return el[id]={id,style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},
 firstElementChild:{setAttribute(){}},lastElementChild:{setAttribute(){}},
 setAttribute(k,v){attrs[k]=v},getAttribute(k){return attrs[k]||'0 0 680 392'},
 set innerHTML(s){this.markup=s;for(let m of s.matchAll(/ id="([^"]+)"/g))stub(m[1])},
 get innerHTML(){return this.markup},showModal(){this.open=true},close(){this.open=false},select(){},focus(){}}
}
stub('root').innerHTML=html
const localStorage={setItem(k,v){cache[k]=v},getItem(k){return cache[k]}}
const ctx={document:{addEventListener(k,fn){events[k]=fn},getElementById:id=>el[id]},localStorage,location:{hash:''},performance:{now:()=>0},requestAnimationFrame:fn=>fn(300),cancelAnimationFrame(){},matchMedia:()=>({matches:false}),clearTimeout(){},setTimeout(){}}
vm.runInNewContext(source,ctx)
const click=(k,n=0)=>events.click({target:{closest:()=>({dataset:{do:k,n}})}})
const confirm=name=>{el.answer.value=name;el.form.onsubmit({preventDefault(){}})}
const state=()=>JSON.parse(cache['rap.demo.v2'])
assert.match(el.detail.innerHTML,/P-01/)
click('page',0);click('row',1);click('page',1);click('node',0)
click('save');confirm('来源');click('node',3);click('filter',2);click('local')
assert.match(el.detail.innerHTML,/P-07/)
click('save');confirm('核对');click('page',2)
assert.match(el.desk.innerHTML,/3 项不同/)
click('restore',0);assert.equal(state().current.id,0)
click('page',2);click('delete',1);assert.equal(state().list.length,1)
click('undo');assert.equal(state().list.length,2);click('redo');assert.equal(state().list.length,1)
click('rename',0);confirm('<b>abc</b>');assert.match(el.desk.innerHTML,/&lt;b&gt;/)
const before=cache['rap.demo.v2']
click('tour');click('next');click('node',4);click('next');click('next')
assert.match(el.desk.innerHTML,/3 项不同/);click('next');click('next')
assert.equal(before,cache['rap.demo.v2']);assert.equal(el.desk.hidden,false)
click('reset');confirm('');assert.equal(state().list.length,0);click('undo')
assert.equal(cache['rap.demo.v2'],before)
console.log('PASS event simulations: compare, restore, undo/redo, escape labels, guide isolation, reset')
