import fs from 'node:fs';
import path from 'node:path';
import {homedir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {DEFAULT,extract,localTime,proposalFromModel} from './logic.js';
import {detectors} from './plugins/registry.js';
import {registerPanel} from './panel.js';

export const name='taskdesk';
export const inject=['tools','sessions'];
const dir=process.env.TASKDESK_DATA_DIR ? path.resolve(process.env.TASKDESK_DATA_DIR) : path.join(homedir(),'.taskdesk-dsh','data');
const pending=path.join(dir,'pending');
const seen=path.join(dir,'seen');
const configFile=path.join(dir,'capture.json');
const statusFile=path.join(dir,'plugin-status.json');
const valid=/^[0-9a-f]{64}\.json$/;
const stat={version:'2.0.0',loaded:localTime(new Date()),checked:0,proposed:0,errors:0,warning:''};

function write(file,payload){
  const tmp=path.join(path.dirname(file),randomUUID()+'.tmp');
  try{
    fs.writeFileSync(tmp,JSON.stringify(payload),{encoding:'utf8',mode:0o600,flag:'wx'});
    fs.renameSync(tmp,file);
  }finally{
    try{fs.unlinkSync(tmp);}catch{}
  }
}
function config(){
  const cfg={...DEFAULT};
  if(!fs.existsSync(configFile))return cfg;
  const obj=JSON.parse(fs.readFileSync(configFile,'utf8').replace(/^\uFEFF/,''));
  if(!obj||typeof obj!=='object'||Array.isArray(obj))throw new Error('Invalid preferences');
  for(const key of ['enabled','assistant',...detectors.map(p=>p.id)]){
    if(Object.hasOwn(obj,key)){
      if(typeof obj[key]!=='boolean')throw new Error('Invalid toggle');
      cfg[key]=obj[key];
    }
  }
  if(Array.isArray(obj.words)) cfg.words=obj.words.filter(w=>typeof w==='string'&&w.trim()&&w.length<=40).map(w=>w.trim()).slice(0,32);
  return cfg;
}
function report(reason){
  stat.errors++; stat.warning=reason;
  if(stat.errors<=3)console.warn('[taskdesk] '+reason);
}
function record(){
  try{write(statusFile,stat);}catch(e){report('无法更新本地连接状态 '+(e.code||''));}
}
function deliver(proposal){
  const filename=proposal.id+'.json';
  const dest=path.join(pending,filename);
  if(fs.existsSync(dest)||fs.existsSync(path.join(seen,proposal.id)))return;
  write(dest,proposal);
  stat.proposed++;
}
function receive(_session,event){
  try{
    if(!event||!['user/message','assistant/message'].includes(event.type))return;
    if(event.surfaceOp && event.surfaceOp!=='append' && event.surfaceOp?.op!=='append')return;
    const human=event.type==='user/message';
    if(human&&event.data?.source?.kind!=='user')return;
    const cfg=config();
    if(!cfg.enabled||(!human&&!cfg.assistant))return;
    const msg=human?event.data:event.data?.message;
    if(!msg?.content||(!human&&msg.role&&msg.role!=='assistant'))return;
    const raw=Array.isArray(msg.content)?msg.content.filter(x=>x?.type==='text'&&typeof x.text==='string').map(x=>x.text).join('\n'):typeof msg.content==='string'?msg.content:'';
    if(!raw.trim()||/^\s*(?:#不记录|\/private\b)/iu.test(raw))return;
    const at=typeof event.time==='number'?new Date(event.time):new Date();
    stat.checked++;
    stat.last=localTime(new Date());
    cfg.track=human&&fs.existsSync(path.join(dir,'tasks.sqlite3'));
    const found=extract(raw,human?'user':'assistant',at,cfg,detectors,id=>report('规则失败 '+id));
    for(const item of found)deliver(item);
    record();
  }catch(e){report('未能识别或保存本次消息，请检查捕获设置与 data 文件夹的写入权限。'+(e.code||''));record();}
}
export function apply(ctx){
  try{
    for(const folder of [pending,seen])fs.mkdirSync(folder,{recursive:true,mode:0o700});
    record();
  }catch{
    console.warn('[taskdesk] 请检查用户数据目录的写入权限。插件未启用。');
    return;
  }
  ctx.on('session/event',receive);
  // Optional in headless profiles. DSH owns authentication and route lifetime.
  ctx.inject?.(['connection'], web => {
    if (web.connection.fetch?.register) registerPanel(web,{dir,config,write,stat,detectors});
  });
  ctx.tools.register({
    name:'taskdesk_propose',
    description:'仅在用户明确要求整理待办或更新指定任务时使用。若用户明确给出任务编号，填写 relatedId 并在 title 概括最新进展，包括已完成的结果，等待审核。其他情况不要填编号。新建待办时归纳当前对话里仍未解决的工作。每次一项，排除假设、示例、已完成和标记不记录的消息，只把简短候选交由本人审核，不会创建正式任务。未知字段留空，禁止猜测日期和人名。暂停识别时不可用。',
    parameters:{type:'object',additionalProperties:false,required:['title'],properties:{
      relatedId:{type:'integer',minimum:1,description:'用户明确给出的原任务编号，不得猜测'},
      title:{type:'string',description:'简短准确的可执行任务，最多 240 字'},
      owner:{type:'string',description:'负责人姓名。本人写自己，未知留空'},
      follow:{type:'string',description:'下次跟进 YYYY-MM-DD HH:MM，未知留空'},
      due:{type:'string',description:'交付日 YYYY-MM-DD，未知留空'}
    }},
    output:{schema:{type:'string'},render:(_args,value)=>[{type:'text',text:value}]},
    async execute(args){
      if(!config().enabled)throw new Error('对话识别已暂停。');
      const linked=args.relatedId!==undefined;
      if(linked&&(!Number.isSafeInteger(args.relatedId)||args.relatedId<1||typeof args.title!=='string'))throw Error('请核对原任务编号');
      const item=proposalFromModel(linked?{...args,title:'#'+args.relatedId+' '+args.title}:args,new Date()), old=stat.proposed;
      if(linked)item.reason='模型整理进展';
      deliver(item);
      record();
      return stat.proposed===old?'同日已有相同候选，本次未重复添加。':'已加入本机待确认清单，尚未创建正式任务。';
    }
  });
  ctx.tools.register({
    name:'taskdesk_status',
    description:'查询本机任务插件是否运行、启用的规则和待确认数量。仅返回统计，不会读取对话原文或确认任务。',
    parameters:{type:'object',properties:{},additionalProperties:false},
    output:{schema:{type:'string'},render:(_args,value)=>[{type:'text',text:value}]},
    async execute(){
      const cfg=config();
      return JSON.stringify({...stat,enabled:cfg.enabled,assistant:cfg.assistant,
        detectors:detectors.filter(x=>cfg[x.id]!==false).map(x=>x.label),
        pending:fs.readdirSync(pending).filter(f=>valid.test(f)).length});
    }
  });
}
