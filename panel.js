// DSH's authenticated Connection owns this exact, owner-only Fetch route.
// Use the same schema, revision checks and review receipts as tasks.py.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {localTime} from './logic.js';

const endpoint='taskdesk/v1';
const keys=['title','owner','status','follow','due','step','source'];
const states=['待整理','进行中','等反馈','已完成','已取消'];
const validId=/^[0-9a-f]{64}$/;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
class InputError extends Error {}
function check(ok,message='请求无效，请刷新后重试。'){
  if(!ok) throw new InputError(message);
}

function validate(data){
  check(object(data));
  const t={};
  for (const k of keys){
    const s=data[k];
    check(typeof s==='string'&&!s.includes('\0')&&s.length<=(['title','step'].includes(k)?4000:180),'请检查任务字段长度和内容。');
    t[k]=s.trim();
  }
  check(t.title,'请填写任务名称。');
  check(states.includes(t.status),'状态不正确。');
  t.follow=t.follow.replace('T',' ');
  for(const day of [t.due,t.follow.slice(0,10)]){
    if(!day) continue;
    const d=new Date(day+'T00:00:00Z');
    check(/^\d{4}-\d\d-\d\d$/.test(day)&&!day.startsWith('0000')&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===day,'请检查日期。');
  }
  check(!t.follow||/^.{10} (?:[01]\d|2[0-3]):[0-5]\d$/.test(t.follow),'请检查跟进时间。');
  return t;
}

function open(dir){
  const {DatabaseSync}=createRequire(import.meta.url)('node:sqlite');
  const db=new DatabaseSync(path.join(dir,'tasks.sqlite3'));
  try {
    db.exec('PRAGMA busy_timeout=450;'+
      'CREATE TABLE IF NOT EXISTS task_meta (task INTEGER PRIMARY KEY,project TEXT,priority TEXT);'+
      'CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, owner TEXT, status TEXT, follow TEXT, due TEXT, step TEXT, source TEXT, created TEXT, updated TEXT, rev INTEGER NOT NULL);'+
      'CREATE TABLE IF NOT EXISTS events (seq INTEGER PRIMARY KEY, task INTEGER, snapshot TEXT NOT NULL);'+
      'CREATE INDEX IF NOT EXISTS events_by_id ON events (task);'+
      'CREATE TABLE IF NOT EXISTS reviewed (key TEXT PRIMARY KEY, result INTEGER NOT NULL, decided TEXT NOT NULL);');
    return db;
  } catch(e) {db.close();throw e;}
}
const queryTasks="SELECT t.*,coalesce(m.project,'') project,coalesce(m.priority,'P2') priority FROM tasks t LEFT JOIN task_meta m ON m.task=t.id";
function save(db,t,when,id,rev,meta={}){
  const project=meta.project??'',priority=meta.priority||'P2';
  check(typeof project==='string'&&project.length<=60&&!project.includes('\0')&&['P0','P1','P2','P3'].includes(priority),'请检查项目名称或优先级。');
  const values=keys.map(k=>t[k]);
  if(id!==undefined){
    check(Number.isSafeInteger(id)&&Number.isSafeInteger(rev));
    const row=db.prepare('UPDATE tasks SET title=?,owner=?,status=?,follow=?,due=?,step=?,source=?,updated=?,rev=rev+1 WHERE id=? AND rev=?').run(...values,when,id,rev);
    check(row.changes===1,'其他窗口已修改这条任务，请重新载入后再编辑。');
  } else {
    const dupe=db.prepare("SELECT id FROM tasks WHERE lower(title)=lower(?) AND owner=? AND status NOT IN ('已完成','已取消')").get(t.title,t.owner);
    check(!dupe,'已有同名任务 #'+dupe?.id+'，可修改名称或更新原任务。');
    id=db.prepare('INSERT INTO tasks(title,owner,status,follow,due,step,source,created,updated,rev) VALUES(?,?,?,?,?,?,?,?,?,1)').run(...values,when,when).lastInsertRowid;
  }
  db.prepare('INSERT OR REPLACE INTO task_meta VALUES(?,?,?)').run(id,project.trim(),priority);
  const row=db.prepare(queryTasks+' WHERE t.id=?').get(id);
  db.prepare('INSERT INTO events(task,snapshot) VALUES(?,?)').run(id,JSON.stringify(row));
  return id;
}

function pendingItem(dir,id){
  check(typeof id==='string'&&validId.test(id));
  const file=path.join(dir,'pending',id+'.json');
  const st=fs.lstatSync(file,{throwIfNoEntry:false});
  check(st&&st.isFile()&&st.size<=64000,'候选已处理或不可用，请刷新。');
  const item=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  check(item?.v===1&&item.id===id&&[item.at,item.reason,item.notes].every(v=>typeof v==='string'));
  const task=validate(item.task);
  check(states.indexOf(task.status)<3);
  return {id,task,at:item.at,reason:item.reason,notes:item.notes};
}

function cleanup(dir,id){
  try {
    const marker=path.join(dir,'seen',id);
    if(!fs.existsSync(marker))fs.writeFileSync(marker,'',{flag:'wx',mode:0o600});
    fs.unlinkSync(path.join(dir,'pending',id+'.json'));
  }catch{/* A committed SQLite receipt is enough to reconcile on the next read. */}
}
// Ambiguous matches never change a task. Expose a suggestion for review only.
function suggest(item,tasks){
  const line=item.task.title;
  const explicit=line.match(/#(\d+)\b/);
  const tokens=s=>new Set((s.toLowerCase().match(/[a-z0-9]{3,}/g)||[])
    .concat(Array.from(s.matchAll(/(?=([\u4e00-\u9fff]{2}))/g),m=>m[1]).filter(w=>!['今天','明天','已经','完成','确认','跟进','处理'].includes(w))));
  if(!explicit&&!/进展|对话整理/.test(item.reason))return null;
  const words=tokens(line);
  const rank=tasks.filter(t=>states.indexOf(t.status)<3).map(t=>{
    const score=explicit?(Number(explicit[1])===t.id?99:0):[...tokens(t.title+' '+t.project+' '+t.owner)].reduce((n,w)=>n+(words.has(w)?1:0),0);
    return {id:t.id,score};
  }).sort((a,b)=>b.score-a.score);
  return rank[0]?.score>=2&&rank[0].score>(rank[1]?.score||0)?rank[0].id:null;
}
function snapshot(db,env){
  const {dir,config,stat,detectors}=env;
  const pending=[];
  let invalid=0;
  const reviewed=db.prepare('SELECT 1 FROM reviewed WHERE key=?');
  for(const file of fs.readdirSync(path.join(dir,'pending'))){
    const id=file.slice(0,-5);
    if(!file.endsWith('.json')||!validId.test(id))continue;
    if(reviewed.get(id)){cleanup(dir,id);continue;}
    try {pending.push(pendingItem(dir,id));}catch{invalid++;}
  }
  const cfg=config();
  const tasks=db.prepare(queryTasks+' ORDER BY t.updated DESC,t.id DESC').all();
  for(const item of pending) item.match=suggest(item,tasks);
  return {
    now:localTime(new Date()),invalid,version:stat.version,checked:stat.checked,errors:stat.errors,
    pending:pending.sort((a,b)=>b.at.localeCompare(a.at)),
    tasks,
    rules:detectors.map(({id,label})=>({id,label})),config:cfg,
  };
}

function updateSettings(env,p){
  const current=env.config();
  check(object(p.config)&&JSON.stringify(p.before)===JSON.stringify(current),'识别设置已变化，请重新打开设置。');
  for(const key of ['enabled','assistant',...env.detectors.map(d=>d.id)]){
    if(!Object.hasOwn(p.config,key))continue;
    check(typeof p.config[key]==='boolean');
    current[key]=p.config[key];
  }
  const words=p.config.words;
  check(Array.isArray(words)&&words.length<=32&&words.every(s=>typeof s==='string'&&s.trim().length>0&&s.length<=40),'最多 32 个关键词，每个不超过 40 个字。');
  current.words=[...new Set(words.map(s=>s.trim()))];
  env.write(path.join(env.dir,'capture.json'),current);
}

function dispatch(env,p){
  if(object(p)&&p.action==='count'){
    return {count:fs.readdirSync(path.join(env.dir,'pending')).filter(f=>f.endsWith('.json')&&validId.test(f.slice(0,-5))).length};
  }
  check(object(p)&&['list','review','save','settings'].includes(p.action));
  const db=open(env.dir);
  try {
    if(p.action==='settings')updateSettings(env,p);
    if(p.action==='save'||p.action==='review'){
      const now=localTime(new Date()),resolved=[];
      db.exec('BEGIN IMMEDIATE');
      try {
        if(p.action==='save'){
          if(p.batch){
            check(Array.isArray(p.batch)&&p.batch.length>0&&p.batch.length<=100&&states.includes(p.status));
            for(const entry of p.batch){
              const old=db.prepare(queryTasks+' WHERE t.id=?').get(entry.id);
              check(old,'任务已移除。');
              save(db,validate({...old,status:p.status}),now,entry.id,entry.rev,old);
            }
          } else {
          check(object(p.task));
          const source=p.id===undefined?'任务台':db.prepare('SELECT source FROM tasks WHERE id=?').get(p.id)?.source;
          if(p.link){
            pendingItem(env.dir,p.link);
            check(Number.isSafeInteger(p.id)&&!db.prepare('SELECT 1 FROM reviewed WHERE key=?').get(p.link),'候选已处理。');
            db.prepare('INSERT INTO reviewed VALUES (?,?,?)').run(p.link,p.id,now);
            resolved.push(p.link);
          }
          save(db,validate({...p.task,source}),now,p.id,p.rev,p.task);
          }
        }else{
          check(['accept','skip'].includes(p.decision)&&Array.isArray(p.ids)&&p.ids.length>0&&p.ids.length<=100,'每次请选择 1 至 100 条候选。');
          check(!p.task||(p.ids.length===1&&p.decision==='accept'));
          for(const id of p.ids){
            check(typeof id==='string'&&validId.test(id));
            check(!db.prepare('SELECT 1 FROM reviewed WHERE key=?').get(id),'这条候选已处理，请刷新。');
            const item=pendingItem(env.dir,id);
            const t=p.task?validate({...p.task,source:item.task.source}):item.task;
            check(states.indexOf(t.status)<3,'确认时请选择未结状态。');
            const result=p.decision==='accept'?save(db,t,now,undefined,undefined,p.task):0;
            db.prepare('INSERT INTO reviewed VALUES (?,?,?)').run(id,result,now);
            resolved.push(id);
          }
        }
        db.exec('COMMIT');
      } catch(e) {db.exec('ROLLBACK');throw e;}
      for(const id of resolved)cleanup(env.dir,id);
    }
    return snapshot(db,env);
  } finally {db.close();}
}

export function registerPanel(ctx,env){
  // Use DSH's built-in owner boundary, including on the desktop transport.
  // This plugin never opens a port or registers any model-callable write tool.
  ctx.connection.fetch.register({
    path:'/api/'+endpoint,methods:['POST'],requestBody:'buffered',
    async fetch(request){
      if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return new Response(null,{status:415});
      const body=await request.text();
      if(body.length>64000)return new Response(null,{status:413});
      let msg;
      try {msg=JSON.parse(body);}catch{return new Response(null,{status:400});}
      if(msg?.type!=='client-request'||msg.method!==endpoint||typeof msg.rpcId!=='string'||msg.rpcId.length>180)return new Response(null,{status:400});
      let result;
      try {result={ok:true,value:dispatch(env,msg.payload)};}
      catch(e){
        const message=e instanceof InputError?e.message:
          e.code==='ERR_UNKNOWN_BUILTIN_MODULE'?'当前 DSH 缺少内置 SQLite，请升级 DSH 或使用 Windows 看板。':
          '暂时无法访问任务数据，请检查本机数据目录后重试。';
        result={ok:false,error:{code:'TASKDESK',message,details:{}}};
      }
      return Response.json({type:'server-response',rpcId:msg.rpcId,result},{headers:{'cache-control':'no-store'}});
    },
  });
}
