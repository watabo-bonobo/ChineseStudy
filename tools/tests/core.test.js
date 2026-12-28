const assert=require("assert");
global.window={};require(require("path").join(__dirname,"../../js/core.js"));require(require("path").join(__dirname,"../../js/words.js"));
const C=window.XMCore, W=window.WORDS;
const mem={}; const st={get:(k,d)=>k in mem?JSON.parse(mem[k]):d,set:(k,v)=>mem[k]=JSON.stringify(v)};
mem.prog=JSON.stringify({"w:还是":{b:3,n:4,t:1,g:2,due:5},"s:你好":{b:1,n:1,t:1,g:0,due:5}});
const R=C.Records(st); assert.equal(R.get("w:还是").st,2); assert.equal(R.get("s:你好").st,0);
const items=W.map(w=>({key:"w:"+w.w}));
let t0=Date.UTC(2027,0,1,1);
let p=C.plan(R,items,{now:t0}); console.log("plan1",p.review.map(x=>x.key+" / "+x.why),p.fresh,p.later);
assert.ok(p.review.find(x=>x.key==="w:还是")); assert.equal(p.fresh.length,5);
// learn fresh: meet, hear ok -> stage1, say ok -> stage2
const k=p.fresh[0]; R.meet(k,t0); assert.equal(R.get(k).st,0);
R.grade(k,2,"hear",t0); assert.equal(R.get(k).st,1); assert.equal(R.get(k).b,1);
R.grade(k,2,"say",t0+C.DAY); assert.equal(R.get(k).st,2);
R.grade(k,0,"say",t0+5*C.DAY); assert.equal(R.get(k).st,2); assert.equal(R.get(k).b,0); assert.equal(R.get(k).lapse,1);
console.log("why",C.why(R.get(k),t0+5*C.DAY+3*C.HOUR));
R.used(k,t0+6*C.DAY); assert.equal(R.get(k).st,3);
// review cap: make 30 due
items.slice(10,40).forEach(it=>{R.meet(it.key,t0);R.grade(it.key,2,"hear",t0)});
p=C.plan(R,items,{now:t0+3*C.DAY}); console.log("cap",p.review.length,p.fresh.length,p.later); assert.equal(p.review.length,8); assert.equal(p.fresh.length,4);
// off
R.setOff(items[10].key,true); p=C.plan(R,items,{now:t0+3*C.DAY}); assert.ok(!p.review.find(x=>x.key===items[10].key));
console.log(C.tally(R,items));
console.log(C.nextLabel(t0+C.DAY,t0), C.nextLabel(t0+3*C.DAY,t0), C.nextLabel(t0+20*C.DAY,t0));
const txt=C.prepText({scene:{title:"初めての会食",setting:"取引先と"},words:W.slice(0,4)}); console.log(txt);
assert.deepEqual(C.parseUsed(txt+"\n\n好的！\n熊猫:还是、的话、不存在",W.map(w=>w.w)),["还是","的话"]);
assert.deepEqual(C.parseUsed("熊猫：なし",W.map(w=>w.w)),[]);
console.log("ok");
