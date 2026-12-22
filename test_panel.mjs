// Run in verify.py's disposable copy. Never point tests at the user's task store.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
assert.ok(fs.existsSync(path.join(root,'.test-sandbox')));
const dir=path.join(root,'panel-store');
process.env.TASKDESK_DATA_DIR=dir;
const plugin=await import('./index.js');
let route,receive,bundle;
plugin.apply({
  tools:{register(){}},on:(topic,fn)=>{if(topic==='session/event')receive=fn;},
  inject(names,fn){assert.deepEqual(names,['connection']);fn({connection:{fetch:{register:r=>{route=r;}}}});},
});
globalThis.window={__ModuleLoader__:{load:entry=>{bundle=entry;}}};
await import('./client.js');
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
assert.equal(pkg.name,bundle.id);
assert.equal(pkg.dsh.client.platform,'web');
assert.equal(pkg.exports['./client'],'./client.js');
const slots={};
bundle.factory(()=>({})).apply({
  effect:f=>f(),locale:{register(){}},slots:{inject:(key,f)=>f(),register:(spec,c)=>{slots[spec.name]={spec,c};}},
});
assert.equal(slots.main.spec.key,slots['sidebar.panellist'].spec.id);
assert.ok(slots['plugins.detail.actions']);
assert.equal(route.path,'/api/taskdesk/v1');
const send=async payload=>{
  const msg={type:'client-request',rpcId:'test-one',method:'taskdesk/v1',payload};
  const res=await route.fetch(new Request('http://localhost'+route.path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(msg)}));
  assert.equal(res.status,200);
  const reply=await res.json();
  assert.equal(reply.rpcId,msg.rpcId);
  return reply.result;
};
const ok=async p=>{const r=await send(p);assert.ok(r.ok,r.error?.message);return r.value;};
const reject=async p=>assert.equal((await send(p)).ok,false);
const emit=text=>receive({}, {time:Date.now(),type:'user/message',surfaceOp:'append',data:{role:'user',source:{kind:'user'},content:text}});
emit('明天催小王回传测试日志');emit('明天催小张回传报告');emit('我来确认版本');
assert.deepEqual(await ok({action:'count'}),{count:3});
const original=await ok({action:'list'});
assert.equal(original.tasks.length,0);
const ids=original.pending.map(p=>p.id);
const review={action:'review',decision:'accept'};
await reject({...review,ids:[ids[0],'../other']});
await reject({...review,ids:[ids[0]],task:{...original.pending[0].task,due:'2027-02-29'}});
assert.equal((await ok({action:'list'})).tasks.length,0);
const result=await ok({...review,ids:ids.slice(0,2)});
assert.equal(result.tasks.length,2);
await reject({...review,ids:[ids[0]]});
const [last]=result.pending;
const after=await ok({...review,ids:[last.id],decision:'skip'});
assert.equal(after.tasks.length,2);assert.equal(after.pending.length,0);
const task=after.tasks[0];
const save={action:'save',id:task.id,rev:task.rev,task:{...task,owner:'小刘',status:'已完成'}};
const next=await ok(save);
assert.equal(next.tasks.find(t=>t.id===task.id).rev,2);
await reject(save);
const other=next.tasks.find(t=>t.status!=='已完成');
const withMeta=await ok({action:'save',id:other.id,rev:other.rev,task:{...other,title:'找小王要 Flash 测试日志',owner:'小王',project:'BMC',priority:'P0'}});
emit('小王已经把日志发过来了，初步判断是分区配置问题');
const linked=(await ok({action:'list'})).pending[0];
assert.equal(linked.match,other.id);
const base=withMeta.tasks.find(t=>t.id===other.id);
await reject({action:'save',link:linked.id,id:other.id,rev:other.rev,task:base});
const merged=await ok({action:'save',link:linked.id,id:other.id,rev:base.rev,task:{...base,step:linked.task.title}});
assert.equal(merged.tasks.length,2);assert.equal(merged.pending.length,0);
const edited=merged.tasks.find(t=>t.id===other.id);
const resultBatch=await ok({action:'save',batch:[{id:edited.id,rev:edited.rev}],status:'进行中'});
assert.equal(resultBatch.tasks.find(t=>t.id===other.id).priority,'P0');
emit('#'+other.id+' 已修改，回归通过');
const progress=(await ok({action:'list'})).pending[0];
assert.equal(progress.match,other.id);
await ok({action:'review',decision:'skip',ids:[progress.id]});
const prefs={action:'settings',config:{...next.config,enabled:false},before:next.config};
await ok(prefs);await reject(prefs);emit('明天跟进第三件事');
assert.deepEqual(await ok({action:'count'}),{count:0});
console.log('OK  panel slots, RPC, bulk rollback, accept/skip, dates, stale edits and capture settings');
