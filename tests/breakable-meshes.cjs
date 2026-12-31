const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const T=require('../game/three.min.js');

const context=vm.createContext({T,Int8Array,Uint8Array,upland:()=>0});
for(const file of ['architecture.js','street.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../game',file),'utf8'),context);
}
const makeProps=vm.runInContext('breakableMeshes',context);

test('batched props break independently and release their debris',()=>{
 const scene=new T.Scene(),material=new T.ShaderMaterial();
 const {add,finish,update}=makeProps(scene,material,()=>0);
 const draw=batch=>batch.box(0,0,0,2,1,1,0x895940);
 const first=add(10,.25,20,2,1,1,8,draw);
 const second=add(14,.25,20,2,1,1,8,draw);
 finish();

 assert.equal(scene.children.length,1);
 const [batch]=scene.children;
 const {index}=batch.geometry,original=index.array.slice();
 const count=index.count/2;
 first.breakApart(1,0,10);
 assert.equal(first.broken,true);
 assert.equal(first.breakApart,null);
 assert(index.array.subarray(0,count).every(i=>i===0));
 assert.deepEqual(index.array.subarray(count),original.subarray(count));

 second.breakApart(1,0,10);
 const [,firstDebris,secondDebris]=scene.children;
 assert.deepEqual(firstDebris.position.toArray(),[10,.25,20]);
 assert.deepEqual(secondDebris.position.toArray(),[14,.25,20]);
 assert.deepEqual(secondDebris.geometry.index.array,firstDebris.geometry.index.array);
 update(1);
 assert(secondDebris.position.x<14);
 update(25);
 assert.deepEqual(scene.children,[batch]);
});
