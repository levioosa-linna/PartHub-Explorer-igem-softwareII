const {related,change,code,decode,unpack,fresh,diff}=require('../studio.js')
const assert=require('node:assert/strict')
const expected=['04|02,03|06','01|05|03','01||02','|01|07','02|06|','05|07|01','06||04']
for(let i=0;i<7;i++)for(let m=0;m<3;m++){
 const rows=expected[i].split('|').map(v=>v?v.split(',').map(n=>Number(n)-1):[])
 assert.deepEqual(related(i,m),m===0?rows:m===1?[rows[0],rows[1],[]]:[[],[],rows[2]])
}
for(let row=0;row<7;row++)for(let id=0;id<7;id++)for(let filter=0;filter<3;filter++)for(let local of [true,false])for(let zoom of [.75,1,1.25,1.5]){
 const c={row,id,filter,local,zoom}
 assert.deepEqual(decode(code(c)),c)
 const pack={version:2,current:c,list:[{...c,name:'测试'}]}
 assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack))),{current:c,list:pack.list})
}
const orig=fresh(),a=change(orig,'row',1),b=change(a,'node',3)
assert.deepEqual(diff(a,b),[false,true,false,false,false])
assert.equal(change(b,'filter',2).id,3)
assert.equal(change({...b,zoom:1.5},'zoom',1).zoom,1.5)
assert.equal(change({...b,zoom:.75},'zoom',-1).zoom,.75)
for(const code of ['99','7-0-0-0-4','1-0-5-0-4','1-0-1-0-9','1-1-1-4-4'])assert.throws(()=>decode(code))
for(const item of [null,{}, {...a,name:''},{...a,name:'a',id:-1},{...a,name:'X',row:8}])assert.throws(()=>unpack({version:2,current:a,list:[item]}))
console.log('PASS 21 group cases, 1176 view link + JSON round trips, transitions and invalid inputs')
