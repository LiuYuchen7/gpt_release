// Each detector receives a single user-authored item. No side effects.
const days = /今天|明天|明早|明晚|今晚|后天|周[一二三四五六日天]|星期[一二三四五六日天]|[0-9]{1,2}月[0-9]{1,2}日|[0-9]{4}-\d{1,2}-\d{1,2}/u;
const action = /处理|解决|验收|交付|交给|修复|回复|答复|核对|提交|联系|回传|反馈|发给|发出|发送|验证|确认|发版|上线|整理|输出|提供|完成|发布|汇报|测试|复测|开会|排查|跟踪|提醒|检查|评审|通知|同步|补齐|安排|交稿|开评审会|更新|上传|拉会|回归|对齐|发送|整理|部署|催|收集|找.{1,16}要|给.{0,14}发/u;
export const detectors=[
  {id:'handoff', label:'协作催办', run:({text})=>/催(?:促|办|下|一下)?|等.{1,18}(?:反馈|回复|结果|回传|提供|发来|回信|给)|跟进|追一下|找.{1,18}要|问一下|负责|确认进度|盯一下|对接|提醒.{1,16}(?:给|交|回复|回传)/u.test(text)},
  {id:'promise', label:'个人承诺', run:({text})=>/我(?:这边|们)?(?:来|会|负责|要|得|需要|答应|承诺|计划|准备)|提醒我|记得|别忘|回头我|请记录|记一下|记个待办|待办[：:]|行动项[：:]|TODO\b|^\s*[-*]?\s*\[ \]/iu.test(text)},
  {id:'deadline',label:'有日期的工作',run:({text})=>days.test(text)&&(action.test(text)||/截止|到期|下班前|提测|提交|交件|前交|需在|之前发|前发/u.test(text))},
  {id:'keywords',label:'自定义词',run:({text,words})=>words.some(w=>text.toLocaleLowerCase().includes(w.toLocaleLowerCase()))}
];
