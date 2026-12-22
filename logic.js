import {createHash} from 'node:crypto';
import {detectors} from './plugins/registry.js';

export const DEFAULT = {enabled:true, assistant:false, handoff:true, promise:true, deadline:true, keywords:true, words:[]};
const pad=x=>String(x).padStart(2,'0');
export const isoDay=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const localTime=d=>isoDay(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes());
const sensitive=/密码|口令|私钥|验证码|访问令牌|身份证|银行卡|密钥|api[ _-]?key|bearer\s+\S+|access[_ -]?token|password|secret\s*[:=]|sk-[a-z0-9_-]{12,}|-----BEGIN |\b1[3-9]\d{9}\b/iu;
export function proposalKey(item,ref){
  return createHash('sha256').update(isoDay(ref)+'|'+item.normalize('NFKC').replace(/[\s。，,！!]/g,'').toLowerCase()).digest('hex');
}
export function proposalFromModel(value,ref){
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('任务格式无效');
  const {title,owner='',follow='',due=''}=value;
  if(![title,owner,follow,due].every(v=>typeof v==='string'&&!/[\u0000-\u001f]/u.test(v))||
     title.trim().length<2||title.length>240||owner.length>32||sensitive.test(title+' '+owner)||/#不记录|\/private/u.test(title))throw Error('任务内容不适合保存或过长，请简化。');
  if((due&&(!/^\d{4}-\d{2}-\d{2}$/.test(due)||normalizeDay(due,ref)!==due))||
     (follow&&(!/^\d{4}-\d{2}-\d{2} (?:[01]\d|2[0-3]):[0-5]\d$/.test(follow)||normalizeDay(follow.slice(0,10),ref)!==follow.slice(0,10))))throw Error('请检查建议日期格式。');
  const who=owner.trim();
  return {id:proposalKey(title,ref),v:1,at:localTime(ref),role:'summary',reason:'本轮对话整理',notes:'请核对模型归纳的内容',
    task:{title:title.trim(),owner:who,follow,due,status:who==='自己'?'进行中':who?'等反馈':'待整理',source:'DSH 对话整理',step:''}};
}
const dayPattern=/(?:今天|今日|今晚|明天|明日|明早|明晚|后天|(?:本|这|下)?(?:周|星期)[一二三四五六日天]|\d{4}-\d{1,2}-\d{1,2}|\d{1,2}月\d{1,2}[日号])/gu;
const whenPattern=/^\s*(上午|早上|早晨|下午|中午|傍晚|晚上)?\s*(?:(\d{1,2}|[一二三四五六七八九十两]{1,3})(?:[:：](\d{1,2})|[点时](?:(半)|(\d{1,2})分?)?))?/u;
const number=s=>{
  if (/^\d+$/.test(s)) return Number(s);
  const val=c=>'零一二三四五六七八九'.indexOf(c==='两'?'二':c);
  if(!s.includes('十'))return val(s);
  const [a,b]=s.split('十');
  return (a?val(a):1)*10+(b?val(b):0);
};
function normalizeDay(token,ref) {
  const d=new Date(ref); d.setHours(12,0,0,0);
  if(/周|星期/u.test(token)){
    let i='一二三四五六日'.indexOf(token.slice(-1).replace('天','日'));
    let delta=i-((d.getDay()+6)%7);
    if(token.startsWith('下'))delta+=7;
    else if(!/^[本这]/u.test(token)&&delta<0)delta+=7;
    d.setDate(d.getDate()+delta);
  } else if(/^\d/.test(token)) {
    const [y,m,k]=token.includes('-')?token.split('-').map(Number):[ref.getFullYear(),...token.match(/\d+/g).map(Number)];
    if(y<1900||y>9999)return '';
    d.setFullYear(y,m-1,k);
    if(d.getMonth()+1!==m || d.getDate()!==k)return '';
  } else d.setDate(d.getDate()+(/^明/.test(token)?1:token==='后天'?2:0));
  return isoDay(d);
}
function dates(text,ref){
  let due='',follow='';
  const notes=[];
  const found=Array.from(text.matchAll(dayPattern));
  for (const [i,m] of found.entries()){
    const token=m[0], day=normalizeDay(token,ref);
    const after=text.slice(m.index+token.length,found[i+1]?.index??text.length).split(/[，,。；;]/u)[0];
    const before=text.slice(0,m.index).split(/[，,。；;]/u).pop().slice(-10);
    if(!day) {notes.push('日期需确认'); continue;}
    const [duration,part,num,minute,half,minute2]=after.match(whenPattern);
    let hour=num?number(num):0;
    const min=Number(minute||minute2||(half?30:0));
    const period=part||(/晚/u.test(token)?'晚上':'');
    if(!num)hour=({下午:14,晚上:19,傍晚:18,中午:12})[period]||9;
    if(num&&/下午|晚上|傍晚|中午/u.test(period)&&hour<12)hour+=12;
    if(hour<0||hour>23||min>59){notes.push('时间需确认');continue;}
    const time=pad(hour)+':'+pad(min);
    const rest=after.slice(duration.length);
    const chasing=/催|跟进|找.{0,10}要|询问|问一下|追一下|提醒|联系|确认进度/u.test(rest)||/(催办|跟进|再问|提醒时间)(?:定在|在|到|是)?$/u.test(before);
    const delivery=/截止|到期|最晚|不晚于|交付|提交|交稿|提测|验收|交件|交报告|完成|交测试|回传|发给|交结果|交日志|下班前|前给|之前交|前发/u.test(rest)||/^(之?前|交)/u.test(rest)||/(截止|限期|最晚|不晚于|交付|到期)(?:日期|时间)?(?:在|到|是|为|[:：])?$/u.test(before);
    if(delivery&&!chasing){
      if(due&&due!==day)notes.push('多个截止日需确认');
      else due=day;
      if(num||part)notes.push('截止时刻见原话，截止列只保存日期');
    }else{
      if(follow&&follow!==day+' '+time)notes.push('多次跟进需确认');
      else follow=day+' '+time;
      if(!num)notes.push('建议跟进时间 '+time);
    }
  }
  if(!follow)notes.push('未指定跟进时间');
  if(follow&&due&&follow.slice(0,10)>due)notes.push('跟进晚于截止');
  return {due,follow,notes:[...new Set(notes)].join('，')};
}
function person(s){
  if(/我(?:来|会|负责|要|需要)跟进(?:会议|项目|问题|需求|进度|测试|版本|发布|联调|验收|报告|日志)/u.test(s))return '自己';
  const patterns=[
    /由\s*([\p{Script=Han}]{2,4}|[A-Za-z][\w.-]{1,17})\s*负责/u,
    /[@＠]([\p{L}0-9_.-]{1,18})(?:\s|，|,|$)/u,
    /(?:催促?|找|问一下|问问|提醒|联系|等|跟进|让|请)\s*(?:一下|一催|下)?\s*([\p{Script=Han}]{2,4}?|[A-Za-z][\w.-]{1,17})(?=那边|的|给|回|发|提|交|反馈|回复|补|要|确认|看|处理|对接|负责|提供|把|复测|测试|做|整理|检查|修复|验证|拿|上报|更新|安排|跟进|出|同步|[,，。！\s]|$)/u,
    /(?:^|[,，\s])([\p{Script=Han}]{2,4}|[A-Za-z][\w.-]{1,17})(?=负责|承诺|答应|来处理)/u
  ];
  for(const p of patterns){
    const v=s.match(p)?.[1];
    if(v&&!/^(今天|明天|后天|谁|我们|一下|事项|项目|进度|反馈|一下子|这个|提醒|问题|我|自己|交付|明早|结果|时间|下周|周[一二三四五六日天])/u.test(v))return v;
  }
  if(/我(?:来|会|要|负责|得|这边|明|今|下|周|计划|需要|准备|答应|承诺)|提醒我|别忘|我在/u.test(s))return '自己';
  return '';
}
function eligible(text,role){
  if(text.length<3||text.length>420||sensitive.test(text))return false;
  if(/^(?:这是|这只是|请用|下面是|以下是|给你).{0,10}(?:示例|例子|样例|模板|测试用例)|^(?:我|我们)(?:会不会|要不要|能不能|需不需要|是不是|怎么|如何)|^(?:例如|示例|例子|比如|以下是示例|举个例子)[：:]|^(?:[-*]\s*)?\[[xX]\]|(?:不需要|不要|别|不用).{0,10}(?:催|跟进|提醒|下发|回传|交付)|已(?:经)?发了/u.test(text))return false;
  if(/^(?:[例示]如|假如|假设|比如|举例|例子|示例|样例|演示|这句话|测试用例|模拟|翻译|代码|引用|请解释|解释下|帮我翻译|请翻译|如果|假定|假想|请举例|不要记录)/u.test(text))return false;
  if(/(?:不用|无需|不再|不要|不必|取消|不需要)(?:再|去|我|继续)?(?:催|跟进|联系|提醒|处理|提交|记录|安排|交|做|帮|发)|已(?:经)?(?:完成|提交|交付|解决|发给|发出|关闭|验证通过|取消|处理完|搞定)|(?:完成|提交|交付|解决|搞定|发完|处理完)了|不记录|不用记|别记|不要记|仅供参考|^为什么|^怎么|^如何|^请问|[?？]$|[吗么呢]$/u.test(text))return false;
  if(/^(?:帮我|请|你|麻烦你)(?:现在|直接|先)?(?:写|改|分析|设计|制作|生成|总结|翻译|查询|列出|查看|检查|梳理|整理|提取|做个|评估|帮我|把)/u.test(text)&&!/(我来|我负责|我需要|明天|后天|周[一二三四五六日天])/u.test(text))return false;
  return role==='user'||/^(?:[-*]\s*\[ \]|待办[：:]|行动项[：:])/u.test(text);
}

export function extract(text,role,ref,config,registry=detectors,onError=()=>{}){
  if(!config.enabled||typeof text!=='string'||!['user','assistant'].includes(role)||(role==='assistant'&&!config.assistant))return [];
  if(!Number.isFinite(ref.getTime())||text.length>48000||sensitive.test(text)||/(?:^|\n)\s*(?:#不记录|\/private|不记录[：:]|不要记录这)/iu.test(text))return [];
  const ready=text.replace(/\x60\x60\x60[\s\S]*?(?:\x60\x60\x60|$)/g,'\n').replace(/<think>[\s\S]*?<\/think>/ig,'').replace(/^(?:示例|举例|例如|假设|样例|比如)[：:]\s*\n[^\n]+/gmu,'');
  const out=new Map();
  for(const line of ready.split(/[\n；;。]+/u)){
    let original=line.trim().replace(/^\d+[.、)]\s*/u,'');
    const update=config.track===true&&role==='user'&&original.length<=300&&!/[?？]|(?:示例|假设|不要记录|不用|取消跟进)/.test(original)&&/(?:已(?:经)?(?:收到|修复|解决|发来|回传|完成|修改|提交)|测试通过|回归通过|发过来了|初步判断|进展[：:]|#\d+.*(?:通过|完成|进展|已))/.test(original);
    if(!eligible(original,role)&&!update)continue;
    const item=original.replace(/^[-*]\s*(?:\[ \]\s*)?/u,'').replace(/^(待办|行动项)[：:]\s*/u,'').trim();
    if(!item||/^\[[xX]\]/.test(item))continue;
    const hints=update?['进展建议']:[];
    const context=Object.freeze({text:original,role,words:Object.freeze([...(config.words||[])])});
    for(const plugin of registry){
      if(config[plugin.id]===false)continue;
      try {if(plugin.run(context)===true)hints.push(plugin.label);}
      catch {onError(plugin.id);}
    }
    if(role==='assistant')hints.push('助手清单');
    if(!hints.length)continue;
    const timing=dates(item,ref);
    const owner=person(item);
    const waiting=!!owner&&owner!=='自己';
    const status=waiting?'等反馈':owner==='自己'?'进行中':'待整理';
    const key=proposalKey(item,ref);
    out.set(key,{id:key,v:1,at:localTime(ref),role,reason:hints.join(' / '),notes:timing.notes,
      task:{title:item,owner,follow:timing.follow,due:timing.due,status,source:role==='user'?'DSH 用户消息':'DSH 助手清单',step:''}});
    if(out.size>=30)break;
  }
  return [...out.values()];
}
