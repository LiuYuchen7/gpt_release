// Browser half of the DSH bundle. React and the authenticated transport come from DSH.
(function(){
const css=makeStyles();
function makeStyles(){return `
.td-root{
 --ink:#182437;--sub:#607086;--line:#dfe5ee;--soft:#f5f7fb;--surface:#fff;--tint:#edf3ff;
 --blue:#2457d4;--accent:#2457d4;--ok:#118065;--warning:#99520d;--bad:#bb3548;
 box-sizing:border-box;container:td / inline-size;position:relative;isolation:isolate;
 height:100%;min-height:0;width:100%;min-width:0;overflow:auto;background:var(--surface);color:var(--ink);
 font:14px/1.55 "Segoe UI","PingFang SC","Microsoft YaHei UI",sans-serif;letter-spacing:normal;text-align:left;
 padding:clamp(14px,2.6%,32px);display:flex;flex-direction:column;gap:18px;
}
.td-root *{box-sizing:border-box}
.td-root h1,.td-root h2,.td-root p,.td-root fieldset{margin:0;padding:0;border:0;min-width:0}
.td-root h1{font-size:22px;letter-spacing:-.5px;font-weight:700;line-height:1.3}
.td-root h2{font-size:17px;font-weight:650;line-height:1.5}
.td-root small{color:var(--sub);font-size:12px;font-weight:400}
.td-root svg{flex:none;display:block}
.td-root button,.td-root input,.td-root select,.td-root textarea{font:inherit;color:inherit;letter-spacing:normal}
.td-root button{background:none;border:0;cursor:pointer;padding:0;line-height:1.4}
.td-root button:disabled,.td-root fieldset:disabled{opacity:.53;cursor:default}
.td-root button:focus-visible,.td-root input:focus-visible,.td-root textarea:focus-visible,.td-root select:focus-visible{
 outline:2px solid var(--blue);outline-offset:2px}
.td-root .td-flex,.td-root .td-line,.td-root .td-foot,.td-root .td-batch,.td-root .td-meta,.td-root .td-confirm{
 display:flex;align-items:center;gap:9px;min-width:0}
.td-root .td-flex,.td-root .td-batch{justify-content:space-between}
.td-root .td-brand{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--accent);color:white}
.td-root .td-live{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--ok);margin-left:5px;white-space:nowrap}
.td-root .td-live.off{color:var(--sub)}
.td-root .td-live:before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.td-root .td-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:9px;background:var(--surface);
 border:1px solid var(--line);height:35px;padding:0 13px;white-space:nowrap;font-size:13px;font-weight:550}
.td-root .td-btn:not(:disabled):hover{background:var(--soft);color:var(--blue);border-color:var(--blue)}
.td-root .td-btn.primary{color:white;background:var(--accent);border-color:transparent}
.td-root .td-btn.primary:not(:disabled):hover{color:#fff;background:#1949bd;border-color:transparent}
.td-root .td-btn.ghost,.td-root .td-btn.square{background:none;border-color:transparent;color:var(--sub);padding:0 8px}
.td-root .td-btn.square{width:34px}
.td-root .td-btn.narrow{display:none}
.td-root .td-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.td-root .td-tabs button{display:flex;align-items:center;gap:9px;min-width:0;min-height:60px;padding:12px 16px;
 border:1px solid var(--line);border-radius:12px;color:var(--sub);white-space:nowrap;font-size:14px;font-weight:550}
.td-root .td-tabs b{font-size:22px;line-height:1.3;font-weight:650;margin-left:auto;color:var(--ink);font-variant-numeric:tabular-nums}
.td-root .td-tabs button:hover{background:var(--soft)}
.td-root .td-tabs button[aria-pressed=true]{border-color:var(--blue);color:var(--blue);background:var(--tint)}
.td-root .td-tabs button[aria-pressed=true] b{color:var(--blue)}
.td-root .td-split{display:grid;grid-template-columns:minmax(275px,42%) minmax(0,1fr);overflow:hidden;flex:1;
 min-height:410px;border:1px solid var(--line);border-radius:15px}
.td-root .td-list{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--soft);
 border-right:1px solid var(--line);padding:15px 12px 0;gap:10px}
.td-root .td-search{display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--line);
 border-radius:9px;padding:0 11px;color:var(--sub);min-height:38px}
.td-root .td-search input{background:none;color:var(--ink);outline:none;border:0;width:100%;font-size:13px;padding:0}
.td-root .td-search:focus-within{border-color:var(--blue)}
.td-root ::placeholder{color:var(--sub);opacity:.87}
.td-root .td-batch{font-size:12px;color:var(--sub);min-height:30px;padding:0 3px 0 12px}
.td-root .td-batch label{display:flex;align-items:center;gap:9px}
.td-root .td-batch .td-btn{height:28px;font-size:12px;padding:0 9px}
.td-root input[type=checkbox]{width:15px;height:15px;flex:none;margin:0;accent-color:var(--accent);cursor:pointer}
.td-root .td-rows{overflow:auto;min-height:0;display:flex;flex-direction:column;gap:8px;padding:2px 2px 12px;scrollbar-width:thin}
.td-root .td-row{display:flex;align-items:flex-start;gap:9px;position:relative;background:var(--surface);border:1px solid var(--line);
 border-radius:10px;padding:13px 11px;flex:none;color:var(--ink)}
.td-root .td-row.active{border-color:var(--blue);background:var(--tint)}
.td-root .td-row:hover{border-color:var(--blue)}
.td-root .td-row>input{margin-top:3px}
.td-root .td-row>svg{color:var(--sub);align-self:center}
.td-root .td-row.active>svg{color:var(--blue)}
.td-root .td-entry{flex:1;min-width:0;text-align:left}
.td-root .td-itemtitle{font-size:14px;line-height:1.55;font-weight:600;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.td-root .td-meta{margin-top:9px;gap:6px 11px;color:var(--sub);font-size:12px;flex-wrap:wrap}
.td-root .td-meta>span{display:flex;align-items:center;gap:4px;max-width:100%;overflow-wrap:anywhere}
.td-root .td-tag{font-size:11px;font-weight:550;background:color-mix(in srgb,currentColor 9%,transparent);color:var(--blue);padding:3px 7px;border-radius:5px}
.td-root .td-tag.amber,.td-root .td-warn{color:var(--warning)}
.td-root .td-tag.red{color:var(--bad)}
.td-root .td-tag.green{color:var(--ok)}

.td-root .td-editor{padding:20px 23px 0;display:flex;flex-direction:column;gap:15px;min-width:0;overflow:auto;scrollbar-width:thin}
.td-root .td-edhead small{max-width:50%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.td-root .td-quote{padding:12px 14px;background:var(--soft);border-radius:10px;line-height:1.6;font-size:13px;overflow-wrap:anywhere}
.td-root .td-quote .td-line{font-size:12px;color:var(--blue);gap:6px;margin-bottom:5px}
.td-root .td-quote p{max-height:88px;overflow:auto;white-space:pre-wrap}
.td-root fieldset,.td-root .td-field{display:flex;flex-direction:column;gap:13px}
.td-root .td-field{font-size:13px;gap:5px;font-weight:550;min-width:0}
.td-root .td-field input,.td-root .td-field select,.td-root .td-field textarea{min-width:0;width:100%;height:37px;
 font-size:14px;font-weight:400;color:var(--ink);padding:6px 9px;background:var(--surface);border:1px solid var(--line);border-radius:8px}
.td-root .td-field textarea{height:auto;resize:vertical;min-height:52px}
.td-root .td-pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.td-root .td-pair.dates{grid-template-columns:1.35fr 1fr}
.td-root .td-pair.dates input{font-size:13px;padding-inline:6px}
.td-root .td-foot{justify-content:flex-end;padding:14px 0;margin-top:auto;border-top:1px solid var(--line);position:sticky;bottom:0;background:var(--surface)}
.td-root .td-foot>.td-btn:first-child{margin-right:auto}
.td-root .td-empty{display:flex;align-items:center;justify-content:center;text-align:center;flex-direction:column;gap:12px;padding:24px}
.td-root .td-empty:only-child{grid-column:1/-1}
.td-root .td-empty>span{width:66px;height:66px;border-radius:22px;background:var(--tint);color:var(--blue);display:grid;place-items:center}
.td-root .td-empty strong{font-size:18px}
.td-root .td-empty p,.td-root .td-settings p{max-width:380px;line-height:1.8;color:var(--sub);font-size:13px}
.td-root .td-empty .td-btn{margin-top:6px}
.td-root .td-toast{display:flex;align-items:center;gap:6px;position:absolute;z-index:3;bottom:20px;left:50%;transform:translateX(-50%);
 padding:10px 16px;background:var(--ink);color:var(--surface);border-radius:10px;box-shadow:0 4px 20px #07182b1a;pointer-events:none;white-space:nowrap}
.td-root .td-confirm,.td-root .td-error{display:flex;align-items:center;flex-wrap:wrap;padding:10px 14px;border-radius:10px;gap:8px;
 font-size:13px;color:var(--ink);background:var(--tint)}
.td-root .td-confirm strong{margin-right:auto}
.td-root .td-error{color:var(--bad);background:color-mix(in srgb,var(--bad) 8%,var(--surface))}
.td-root .td-settings{width:min(100%,630px);margin:0 auto;display:flex;flex-direction:column;gap:14px}
.td-root .td-settings p{max-width:none}
.td-root .td-settings-box{border:1px solid var(--line);border-radius:14px;padding:4px 19px 16px}
.td-root .td-settings-box .td-field{margin:14px 0 6px}
.td-root .td-toggle{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:14px 0;border-bottom:1px solid var(--line);cursor:pointer}
.td-root .td-toggle small{display:block;margin-top:3px}
.td-root .td-toggle input[role=switch]{appearance:none;width:37px;height:21px;border-radius:20px;background:var(--sub);padding:3px}
.td-root .td-toggle input:checked{background:var(--accent)}
.td-root .td-toggle input:before{content:"";display:block;width:15px;height:15px;border-radius:50%;background:white}
.td-root .td-toggle input:checked:before{transform:translateX(16px)}
.td-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;
 border-radius:12px;background:#2858cf;color:white;font:600 11px/1 "Segoe UI",sans-serif}
.td-count.dot{width:6px;min-width:6px;height:6px;padding:0}
@container td (max-width:840px){
 .td-root .td-tabs button{font-size:13px;padding:10px;gap:7px;min-height:50px}
 .td-root .td-tabs b{font-size:19px}
 .td-root .td-editor{padding:14px 15px 0}
 .td-root .td-pair.dates{grid-template-columns:1fr}
 .td-root .td-row>svg{display:none}
}
@container td (max-width:680px){
 .td-root .td-split{display:flex;flex-direction:column}
 .td-root .td-list{border:none;flex:1}
 .td-root .td-split.show-detail .td-list,.td-root .td-split:not(.show-detail) .td-editor{display:none}
 .td-root .td-editor,.td-root .td-empty{flex:1}
 .td-root .td-split.is-empty .td-list{flex:none}
 .td-root .td-btn.narrow{display:inline-flex}
 .td-root .td-row>svg{display:block}
 .td-root .wide,.td-root .td-tabs svg{display:none}
 .td-root .td-tabs button{justify-content:center}
 .td-root .td-tabs b{margin:0;font-size:16px}
 .td-root .td-pair.dates{grid-template-columns:1.35fr 1fr}
}
@container td (max-width:465px){
 .td-root .td-brand,.td-root .td-live{display:none}
 .td-root h1{font-size:19px}
 .td-root .td-tabs{gap:5px}
 .td-root .td-tabs button{flex-direction:column-reverse;gap:2px;font-size:12px;padding:7px 3px}
 .td-root .td-btn{padding:0 9px;font-size:12px}
 .td-root .td-pair.dates{grid-template-columns:1fr}
 .td-root .td-list{padding:10px 8px 0}
 .td-root .td-line,.td-root .td-foot{gap:5px}
}
:root[data-ds-theme=dark] .td-root,.td-root[data-dark=true]{
 color-scheme:dark;--surface:#1b2028;--soft:#141921;--line:#343d4d;--ink:#eef2f9;--sub:#a2b1c5;--blue:#96b8ff;
 --tint:#1d3051;--ok:#73d7ba;--bad:#ff939d;--warning:#f4bf78}

.td-root .vnav{display:flex;gap:6px;overflow:auto;padding:14px 0;flex:none}
.td-root .vnav .td-btn{padding:0 14px}
.td-root .td-tabs{margin-top:0}
.td-root .workspace{flex:1;min-height:370px;overflow:auto;scrollbar-width:thin}
.workspace .metrics,.workspace .lanes,.workspace .overview{display:grid;gap:12px;grid-template-columns:repeat(5,minmax(0,1fr))}
.td-root .metrics button,.td-root .overview section,.td-root .sheet,.td-root .schedule,.td-root .cal,.td-root .workcard{
 background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:18px;text-align:left;color:var(--sub)}
.td-root .metrics button:hover,.td-root .workcard:hover{border-color:var(--blue)}
.td-root .metrics button:first-child{background:#15443d;color:#bfe5d7}
.metrics button b{display:block;font-size:30px;color:var(--ink);font-weight:600;margin-top:8px}
.metrics button:first-child b{color:#f0ffd9}
.workspace .urgent{color:var(--bad)}
.workspace .overview{grid-template-columns:1.5fr 1fr;margin-top:16px}
.workspace h2,.workspace strong{color:var(--ink)}
.workspace h2{margin:0 0 12px}
.td-root .focusrow{display:flex;align-items:center;text-align:left;gap:12px;width:100%;padding:16px 0;border-top:1px solid var(--line)}
.focusrow span:nth-child(2){flex:1;color:var(--ink);font-weight:600;overflow-wrap:anywhere}
.focusrow small{display:block;margin-top:7px}
.workspace .bars{display:flex;height:120px;align-items:end;justify-content:space-around;margin:0 0 24px;font-size:11px}
.bars div{text-align:center}
.bars i{display:block;background:var(--blue);width:18px;border-radius:4px;margin:6px auto}
.workspace .filters{flex-wrap:wrap;margin-bottom:14px}
.td-root .workspace select,.workspace input[type=search]{border-radius:7px;padding:8px;background:var(--surface);border:1px solid var(--line);font-size:13px}
.workspace .sheet{overflow:auto;padding:10px}
.workspace table{border-collapse:collapse;width:100%;white-space:nowrap;font-size:13px}
.workspace td{border-top:1px solid var(--line);padding:13px 8px;color:var(--ink)}
.workspace td button{text-align:left;min-width:180px;max-width:360px;white-space:normal;overflow-wrap:anywhere}
.td-root .workspace .rank{font:600 12px/1.5 monospace;padding:3px 7px;background:var(--tint);border:0;border-radius:6px;color:var(--blue)}
.td-root .workspace .P0{background:#ffe6e3;color:#a12c26}
.td-root .workspace .P1{background:#fff0ce;color:#8c5411}
.td-root .workspace .P3{background:var(--soft);color:var(--sub)}
.workspace .lanes{grid-template-columns:repeat(5,minmax(196px,1fr));overflow:auto;min-height:300px}
.lanes section{background:var(--line);border-radius:12px;padding:12px}
.td-root button.workcard{display:block;width:100%;padding:14px;margin-top:10px;overflow-wrap:anywhere}
.workcard strong{display:block;margin:11px 0;font-size:14px}
.td-root .cal{display:grid;grid-template-columns:repeat(7,minmax(95px,1fr));overflow:auto;padding:12px;margin-top:14px}
.cal>div,.cal>small{padding:8px;min-width:0}
.cal>div{min-height:82px;border-top:1px solid var(--line)}
.cal .now{background:var(--tint);font-weight:bold}
.cal .muted{opacity:.6}
.td-root .cal button{display:block;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:12px;background:var(--soft);padding:4px;margin-top:4px;border-radius:4px}
.td-root .schedule button{display:grid;grid-template-columns:30% 1fr 92px;gap:14px;width:100%;align-items:center;padding:16px 0;border-top:1px solid var(--line);font-size:13px;text-align:left}
.schedule button span{overflow-wrap:anywhere}
.schedule button div{height:12px;background:var(--soft);position:relative;border-radius:4px}
.schedule i,.schedule em{position:absolute;height:100%;border-radius:4px}
.schedule em{width:1px;top:-9px;height:30px;background:#de9b4d}
.schedule .td-flex{margin-bottom:16px}
.workspace .quiet{padding:24px 0;text-align:center;color:var(--sub)}
@container td (max-width:740px){.workspace .overview{grid-template-columns:1fr}.workspace .metrics{grid-template-columns:repeat(3,1fr);gap:6px}.td-root .metrics button{font-size:12px;padding:12px}.metrics button b{font-size:21px}.td-root .vnav .td-btn{padding-inline:10px}.td-root .schedule button{gap:6px}}
/* Ink and jade workspace */
.td-root{--blue:#116b5d;--accent:#116b5d;--ink:#162f2b;--sub:#617671;--soft:#f4f7f5;--line:#dfe7e3;--tint:#e4f3ed;
 background:var(--soft);padding:clamp(10px,2%,25px);gap:0;font-family:"Inter","PingFang SC","Microsoft YaHei UI",sans-serif}
.td-root[data-dark=true]{--surface:#172824;--soft:#101e1c;--line:#314a44;--ink:#ecf6f0;--sub:#a5bdb7;--blue:#83d8bf;--tint:#1d4037}
.td-root .td-top{background:linear-gradient(110deg,#102f2e,#174c43 58%,#103331);color:white;position:relative;
 overflow:hidden;border-radius:16px;min-height:94px;flex:none;padding:17px 24px;isolation:isolate}
.td-root .td-landscape{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.td-root .td-eyebrow{display:block;font:600 10px/1.5 "Segoe UI",sans-serif;color:#acdccb;letter-spacing:2.4px;margin-bottom:4px}
.td-root h1{font-size:25px;letter-spacing:1px}
.td-root .td-live{color:#ccf5df;font-size:11px;background:#0e302c66;padding:3px 9px;border:1px solid #bff5de38;border-radius:20px;align-self:end}
.td-root .td-live.off{color:#f3cf95}
.td-root .td-top .td-btn{border-color:#ffffff36;background:#163c36ba;color:#fff}
.td-root .td-top .td-btn.primary{background:#d9f5ca;color:#153f34;font-weight:650;padding-inline:16px}
.td-root .td-btn.primary:not(:disabled):hover{background:#0a5146;color:white}
.td-root .td-top .td-btn:not(:disabled):hover{background:white;color:#124035}
.td-root .td-tabs{display:flex;gap:clamp(10px,3cqw,38px);margin:8px 4px 15px;border-bottom:1px solid var(--line)}
.td-root .td-tabs button,.td-root .td-tabs button[aria-pressed=true]{padding:0 3px;min-height:48px;gap:8px;background:none;border:none;border-radius:0}
.td-root .td-tabs button[aria-pressed=true]{box-shadow:inset 0 -3px var(--blue);font-weight:700}
.td-root .td-tabs button:hover{color:var(--blue)}
.td-root .td-tabs b{font:600 12px/21px "Segoe UI",sans-serif;min-width:22px;padding:0 6px;background:var(--line);color:var(--sub);border-radius:7px}
.td-root .td-tabs button[aria-pressed=true] b{background:var(--accent);color:#fff}
.td-root .td-split{border:none;border-radius:0;gap:16px;grid-template-columns:minmax(274px,40%) minmax(0,1fr);min-height:450px}
.td-root .td-list,.td-root .td-editor,.td-root .td-empty,.td-root .td-settings{background:var(--surface);border:1px solid var(--line);border-radius:15px;box-shadow:0 3px 10px #19353205}
.td-root .td-settings{padding:22px}
.td-root .td-list{padding:16px 0 0;gap:8px;overflow:hidden}
.td-root .td-search{margin:0 16px;background:var(--soft);border-color:transparent}
.td-root .td-batch{padding:0 18px}
.td-root .td-rows{gap:0;padding:0 0 12px}
.td-root .td-row,.td-root .td-row:hover,.td-root .td-row.active{border:0;border-top:1px solid var(--line);border-radius:0;padding:16px 18px;gap:12px}
.td-root .td-row:not(.active):hover{background:var(--soft)}
.td-root .td-row.active{box-shadow:inset 3px 0 var(--blue)}
.td-root .td-row.active .td-itemtitle{color:var(--blue)}
.td-root .td-meta{margin-top:10px}
.td-root .td-tag{border-radius:6px;font-size:12px}
.td-root .td-editor{gap:16px;padding:21px clamp(16px,2.4cqw,30px) 0}
.td-root .td-edhead h2{font-size:18px}
.td-root .td-edhead small{font-variant-numeric:tabular-nums}
.td-root .td-quote{background:none;padding:0;color:var(--sub)}
.td-root .td-quote p{border-left:2px solid var(--line);padding-left:10px}
.td-root .td-quote summary{cursor:pointer;color:var(--blue);font-size:12px;line-height:22px}
.td-root .td-field{gap:7px;color:var(--sub);font-size:12px;font-weight:550}
.td-root fieldset{gap:17px}
.td-root .td-field input,.td-root .td-field select,.td-root .td-field textarea{height:41px;padding:8px 11px;border-radius:9px;background:var(--soft);border-color:transparent}
.td-root .td-field textarea{height:auto}
.td-root fieldset>.td-field:first-child textarea{font-weight:600;font-size:17px;letter-spacing:.1px;line-height:1.6;background:transparent;border:1px solid var(--line)}
.td-root .td-foot{padding:15px 0;flex-wrap:wrap}
.td-root .td-foot .primary{height:39px;padding-inline:20px;box-shadow:0 3px 6px #10594d17}
.td-root .td-empty{background:radial-gradient(ellipse at 50% 0%,var(--tint),var(--surface) 68%)}
.td-count{background:#116b5d}
@container td (max-width:680px){
 .td-root .td-top{min-height:76px;padding:12px 14px}
 .td-root .td-tabs{justify-content:space-between;gap:2px}
 .td-root .td-tabs button,.td-root .td-tabs button[aria-pressed=true]{gap:4px;font-size:12px;padding:0 2px}
 .td-root .td-editor{padding:14px 16px 0}
 .td-root .td-landscape{opacity:.45}
 .td-root .td-settings{padding:12px}
}
@container td (max-width:465px){
 .td-root .td-tabs button,.td-root .td-tabs button[aria-pressed=true]{padding:6px 2px}
 .td-root .td-top .td-btn.primary{padding:0 8px}
 .td-root .td-eyebrow{font-size:9px;letter-spacing:1px}
 .td-root .td-row{padding:13px}
 .td-root .td-foot .primary{padding:0 12px}
}
`;}
window.__ModuleLoader__.load({
  id: 'dsh-taskdesk',
  meta(){return {stylesheets:{'taskdesk.css':{text:()=>css}}};},
  factory(require) {
    const React=require('react');
    const {createElement:h,useState:state,useEffect:effect,useRef:ref}=React;
    const panelId='taskdesk';
    const paths={
      inbox:'M3 14 6 4h12l3 10v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z M3 14h5l1.5 3h5l1.5-3h5',
      focus:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2 M7 3v4 M17 3v4 M3 10h18 M9 15l2 2 4-4',
      tasks:'M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h4',
      done:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M7.5 12l3 3 6-6',
      logo:'M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9 M8 11l4 4 9-10',
      search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0 M16 16l5 5',
      person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2',
      clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
      plus:'M12 5v14 M5 12h14', tick:'M4 12l5 5L20 6', close:'M5 5l14 14 M19 5 5 19',
      refresh:'M20 10a8 8 0 1 0-1 7 M20 4v6h-6',
      options:'M4 6h6 M14 6h6 M4 12h10 M18 12h2 M4 18h3 M11 18h9 M10 4v4 M17 10v4 M8 16v4',
      chat:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2 M8 9h8 M8 13h5',
      arrow:'M9 6l6 6-6 6',back:'M15 6l-6 6 6 6', flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
    };
    function icon(key,size=16){
      return h('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',
        strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:paths[key]}));
    }
    const btn=(label,onClick,cls='',glyph,props={})=>h('button',{type:'button',className:'td-btn '+cls,onClick,...props},
      glyph&&icon(glyph),label);
    const fields=['project','priority','title','owner','status','follow','due','step','source'];
    const states=['待整理','进行中','等反馈','已完成','已取消'];
    const tabs=[['inbox','待确认'],['focus','今日跟进'],['tasks','全部未结'],['done','已归档']];
    const blank={project:'',priority:'P2',title:'',owner:'',status:'待整理',follow:'',due:'',step:'',source:'任务台'};
    const clean=t=>Object.fromEntries(fields.map(k=>[k,t[k]||'']));
    const closed=t=>states.slice(3).includes(t.status);
    const visibleDate=(d,today)=>d?(d.slice(0,10)===today?'今天':d.slice(0,4)===today.slice(0,4)?d.slice(5,10).replace('-','/'):d.slice(0,10))+d.slice(10):'';
    function group(data,tab,q){
      const day=data.now.slice(0,10);
      const open=data.tasks.filter(t=>!closed(t));
      const byDate=t=>[t.follow||'9999',t.due?t.due+' 23:59':'9999'].sort()[0];
      open.sort((a,b)=>byDate(a).localeCompare(byDate(b))||b.id-a.id);
      const lists={inbox:data.pending, focus:open.filter(t=>byDate(t).slice(0,10)<=day),tasks:open,done:data.tasks.filter(closed)};
      const terms=q.trim().toLowerCase().split(/\s+/);
      const rows=lists[tab].filter(r=>{
        const t=r.task||r;
        const hay=[...fields.map(k=>t[k]),r.reason,r.task?'':'#'+r.id].join(' ').toLowerCase();
        return terms.every(w=>hay.includes(w));
      });
      return {lists,rows,day};
    }
    function Empty({tab,query,enabled,openSettings,create}){
      const title=query?'没有匹配的任务':tab==='inbox'?(enabled?'没有待确认的任务':'对话识别已暂停'):
        tab==='focus'?'今天没有到期或需要跟进的任务':tab==='tasks'?'暂无未结任务':'还没有已归档任务';
      return h('div',{className:'td-empty'},h('span',null,icon(query?'search':tab,32)),h('strong',null,title),
        h('p',null,query?'试试任务名称、负责人或关键词。':tab==='inbox'?
          enabled?'在 DSH 对话中说“明天上午十点找小王要测试日志”，再回这里审核。':'恢复后，新消息中识别到的待办会出现在这里。':
          tab==='done'?'完成或取消的任务会保留在这里。':'可以直接添加一项，也可以在对话里提到需要跟进的事。'),
        !query&&tab!=='done'&&(tab==='inbox'&&!enabled?btn('识别设置',openSettings,'','options'):btn('新建任务',create,'','plus')));
    }
    function Settings({data,save,cancel,busy,error}){
      const [cfg,set]=state(data.config);
      const [words,setWords]=state(cfg.words.join('，'));
      const [before]=state(data.config);
      const change=(k,v)=>set(x=>({...x,[k]:v}));
      return h('section',{className:'td-settings'},
        h('div',{className:'td-flex'},btn('返回任务台',cancel,'ghost','back'),h('small',null,'TaskDesk '+data.version)),
        h('h2',null,'识别设置'),
        h('p',null,'仅处理启用后新发出的文字。候选需由你确认才会成为任务。'),
        h('div',{className:'td-settings-box'},
          [['enabled','自动识别对话','在消息开头写「#不记录 」可跳过单条消息。'],
           ['assistant','识别助手回复','仅提取助手清单中明确标注的待办项。'],
           ...data.rules.map(d=>[d.id,d.label])].map(([key,label,desc])=>h('label',{key,className:'td-toggle'},
             h('span',null,label,desc&&h('small',null,desc)),h('input',{type:'checkbox',role:'switch',checked:cfg[key]!==false,
               onChange:e=>change(key,e.target.checked)}))),
          h('label',{className:'td-field'},'自定义关键词',h('input',{value:words,placeholder:'例如 联调，复测，提单',onChange:e=>setWords(e.target.value)})),
          h('small',null,'用逗号分隔，最多 32 个。所有任务和候选原句均保存在本机。')),
        error&&h('div',{role:'alert',className:'td-error'},error),
        h('div',{className:'td-foot'},btn('取消',cancel),btn('保存设置',()=>save({action:'settings',before,config:{...cfg,words:words.split(/[,，\n]/).map(s=>s.trim()).filter(Boolean)}}),'primary','tick',{disabled:busy})));
    }
    const modes=['工作台','列表','看板','日历','时间轴'];
    const shift=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
    function Workspace({view,data,open,commit,go,busy,preset}){
      const [q,search]=state(''),[project,setProject]=state(''),[filter,setFilter]=state(preset),[sort,order]=state('priority');
      const [chosen,pick]=state([]),[month,move]=state(data.now.slice(0,7)+'-01');
      const day=data.now.slice(0,10);
      const late=t=>!closed(t)&&t.due&&t.due<day;
      const due=t=>!closed(t)&&(t.due&&t.due<=day||t.follow&&t.follow.slice(0,10)<=day);
      const projectOf=t=>t.project||'未分类';
      const options=[...new Set(data.tasks.map(projectOf))];
      const list=data.tasks.filter(t=>(!project||projectOf(t)===project)&&(!filter||(filter==='已逾期'?late(t):t.status===filter))&&
        [t.id,t.title,t.owner,t.project,t.priority,t.step].join(' ').toLowerCase().includes(q.toLowerCase()))
        .sort((a,b)=>String(a[sort]||'~').localeCompare(String(b[sort]||'~'))||b.id-a.id);
      const active=list.filter(t=>!closed(t)),today=active.filter(due),delay=active.filter(late);
      const dropdown=(label,value,values,fn)=>h('select',{'aria-label':label,value,onChange:e=>fn(e.target.value)},
        h('option',{value:''},label),values.map(v=>h('option',{key:v},v)));
      const priority=t=>h('b',{className:'rank '+(t.priority||'P2')},t.priority||'P2');
      const badge=t=>h('span',{className:'td-tag '+(late(t)?'red':closed(t)?'green':t.status==='等反馈'?'amber':'')},late(t)?'逾期 · '+t.status:t.status);
      const card=t=>h('button',{key:t.id,className:'workcard',onClick:()=>open(t),draggable:true,onDragStart:e=>e.dataTransfer.setData('application/x-taskdesk',String(t.id))},
        h('div',{className:'td-flex'},priority(t),h('small',null,projectOf(t)+' · #'+t.id)),h('strong',null,t.title),
        h('div',{className:'td-flex'},h('small',null,t.owner||'未分配'),h('small',{className:late(t)?'urgent':''},t.due?'截止 '+visibleDate(t.due,day):visibleDate(t.follow,day))));
      const vacant=h('p',{className:'quiet'},'暂无符合条件的任务');
      const update=(t,changes)=>commit({action:'save',task:{...t,...changes},id:t.id,rev:t.rev},'修改已保存');
      const selected=list.filter(t=>chosen.includes(t.id));
      function table(){
        const cols=[['title','任务'],['priority','优先级'],['project','项目'],['owner','负责人'],['status','状态'],['follow','跟进'],['due','截止']];
        return h('div',{className:'sheet'},
          selected.length>0&&h('div',{className:'td-line'},'已选 '+selected.length,dropdown('批量改状态','',states,s=>s&&commit({action:'save',batch:selected.map(({id,rev})=>({id,rev})),status:s},'已批量更新',()=>pick([]))),btn('取消选择',()=>pick([]))),
          h('table',null,h('thead',null,h('tr',null,h('th',null,h('input',{type:'checkbox','aria-label':'全选任务',checked:!!selected.length&&selected.length===Math.min(list.length,100),onChange:e=>pick(e.target.checked?list.slice(0,100).map(t=>t.id):[])})),cols.map(([k,l])=>h('th',{key:k},btn(l+(k===sort?' ↑':''),()=>order(k),'ghost'))))),
            h('tbody',null,list.map(t=>h('tr',{key:t.id},
              h('td',null,h('input',{type:'checkbox','aria-label':'选择 '+t.title,checked:chosen.includes(t.id),onChange:e=>pick(e.target.checked?[...chosen,t.id].slice(-100):chosen.filter(i=>i!==t.id))})),
              h('td',null,h('button',{onClick:()=>open(t)},'#'+t.id+'  '+t.title)),
              h('td',null,h('select',{'aria-label':'优先级',value:t.priority||'P2',className:'rank '+(t.priority||'P2'),onChange:e=>update(t,{priority:e.target.value})},['P0','P1','P2','P3'].map(v=>h('option',{key:v},v)))),
              h('td',null,projectOf(t)),h('td',null,t.owner||'—'),
              h('td',null,h('select',{'aria-label':'状态',value:t.status,onChange:e=>update(t,{status:e.target.value})},states.map(v=>h('option',{key:v},v)))),
              h('td',null,visibleDate(t.follow,day)||'—'),h('td',{className:late(t)?'urgent':''},visibleDate(t.due,day)||'—'))))),!list.length&&vacant);
      }
      function calendar(){
        const start=shift(month,-(new Date(month).getUTCDay()+6)%7);
        const next=n=>move(shift(month,n).slice(0,7)+'-01');
        return h('div',null,h('div',{className:'td-line'},btn('上月',()=>next(-1)),h('h2',null,month.slice(0,7)),btn('下月',()=>next(32)),btn('今天',()=>move(day.slice(0,7)+'-01'))),
          h('div',{className:'cal'},[...'一二三四五六日'].map(d=>h('small',{key:d},'周'+d)),Array.from({length:42},(_,i)=>{
            const d=shift(start,i);
            return h('div',{key:d,className:d===day?'now':d.slice(0,7)!==month.slice(0,7)?'muted':''},d.slice(8),
              list.filter(t=>t.due===d||t.follow?.startsWith(d)).map(t=>h('button',{key:t.id,title:t.title,onClick:()=>open(t),className:late(t)?'urgent':''},(t.due===d?'截止 ':'跟进 ')+t.title)));
          })));
      }
      function timeline(){
        const dates=active.map(t=>{const a=t.created?.slice(0,10)||day,b=t.due||t.follow?.slice(0,10)||a;return {t,a:a<b?a:b,b:b>a?b:a};});
        if(!dates.length)return vacant;
        const ends=dates.flatMap(x=>[x.a,x.b]).concat(day).sort(),lo=ends[0],hi=ends.at(-1);
        const unit=86400000,span=(Date.parse(hi)-Date.parse(lo))/unit+1;
        const at=d=>(Date.parse(d)-Date.parse(lo))/unit/span*100;
        return h('div',{className:'schedule'},h('div',{className:'td-flex'},'创建至截止或跟进',lo+' — '+hi),dates.map(({t,a,b})=>
          h('button',{key:t.id,onClick:()=>open(t)},h('span',null,t.title),h('div',null,h('i',{style:{left:at(a)+'%',width:(at(b)-at(a)+100/span)+'%',background:late(t)?'#c86a51':'var(--blue)'}}),h('em',{style:{left:at(day)+'%'}})),t.due||t.follow?.slice(0,10)||'未排期')));
      }
      const metrics=[['待确认',data.pending,'inbox'],['今日跟进',today,'focus'],['进行中',active.filter(t=>t.status==='进行中'),'进行中'],['等反馈',active.filter(t=>t.status==='等反馈'),'等反馈'],['已逾期',delay,'已逾期']];
      return h('section',{className:'workspace'},
        view==='工作台'?h(React.Fragment,null,
          h('div',{className:'metrics'},metrics.map(([label,items,k])=>h('button',{key:k,onClick:()=>go(k)},label,h('b',{className:k==='已逾期'?'urgent':''},items.length)))),
          h('div',{className:'overview'},h('section',null,h('h2',null,'优先处理'),(today.length?today:active).slice(0,8).map(t=>h('button',{className:'focusrow',key:t.id,onClick:()=>open(t)},priority(t),h('span',null,t.title,h('small',null,projectOf(t)+' · '+(t.owner||'未分配')+' · '+(t.due||t.follow||'待排期'))),badge(t))),!active.length&&vacant),
            h('section',null,h('h2',null,'近 7 天完成'),h('div',{className:'bars'},Array.from({length:7},(_,i)=>{
              const d=shift(day,i-6),n=list.filter(t=>t.status==='已完成'&&t.updated?.startsWith(d)).length;
              return h('div',{key:d},n,h('i',{style:{height:Math.min(72,n*10+3)+'px'}}),d.slice(5).replace('-','/'));
            })),h('h2',null,'近期截止'),active.filter(t=>t.due&&t.due>=day).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,4).map(card),!active.some(t=>t.due>=day)&&vacant))):
        h(React.Fragment,null,h('div',{className:'td-line filters'},h('input',{type:'search',placeholder:'搜索任务、项目或负责人',value:q,onChange:e=>search(e.target.value)}),dropdown('所有项目',project,options,setProject),dropdown('所有状态',filter,[...states,'已逾期'],setFilter),h('small',null,list.length+' 项')),
          view==='列表'?table():view==='日历'?calendar():view==='时间轴'?timeline():
          h('div',{className:'lanes'},states.map(s=>h('section',{key:s,onDragOver:e=>e.preventDefault(),onDrop:e=>{
            e.preventDefault();const t=list.find(x=>x.id===Number(e.dataTransfer.getData('application/x-taskdesk')));if(t&&t.status!==s&&!busy)update(t,{status:s});
          }},h('strong',null,s+' · '+list.filter(t=>t.status===s).length),list.filter(t=>t.status===s).map(card))))));
    }
    function TaskPanel({call,theme}){
      const dark=React.useSyncExternalStore(theme.subscribe,theme.read,theme.read);
      const [view,show]=state('工作台'),[preset,pre]=state('');
      const [data,setData]=state(null), [tab,selectTab]=state('inbox'), [query,search]=state('');
      const [id,select]=state(null),[draft,edit]=state(null),[checked,mark]=state([]);
      const [mode,setMode]=state('list'),[busy,lock]=state(false),[error,fail]=state(''),[notice,tell]=state('');
      const [confirm,ask]=state(null),[mobile,detail]=state(false);
      const running=ref(false),generation=ref(0),alive=ref(false),panel=ref(null);
      async function reload(silent=false){
        if(running.current)return;
        const n=++generation.current;
        try{
          const next=await call({action:'list'});
          if(alive.current&&generation.current===n){
            setData(next);
            mark(old=>old.filter(k=>next.pending.some(r=>r.id===k)));
            if(!silent){fail('');if(data)tell('列表已刷新');}
          }
        }catch(e){if(alive.current&&generation.current===n)fail(e.message);}
      }
      effect(()=>{
        alive.current=true;reload(true);
        const timer=setInterval(()=>{if(!document.hidden&&panel.current?.getClientRects().length)reload(true);},12000);
        return ()=>{alive.current=false;clearInterval(timer);generation.current++;};
      },[]);
      effect(()=>{if(notice){const t=setTimeout(()=>tell(''),3000);return()=>clearTimeout(t);}},[notice]);
      // Pin the item being read so a new message cannot silently replace it.
      effect(()=>{
        if(!data||mode!=='list'||draft)return;
        const page=group(data,tab,query).rows;
        if(!page.some(item=>item.id===id))select(page[0]?.id??null);
      },[data,mode,tab,query,id,draft]);
      function reset(){edit(null);mark([]);ask(null);fail('');setMode('list');}
      function navigate(fn){
        if(busy)return;
        if(draft){ask({label:'放弃未保存的修改？',action:'放弃修改',go:()=>{reset();fn();}});return;}
        reset();fn();
      }
      function switchTab(key){navigate(()=>{show('');selectTab(key);select(null);search('');detail(false);});}
      function create(){navigate(()=>{show('');setMode('new');select(null);detail(true);});}
      function settings(){navigate(()=>setMode('settings'));}
      async function submit(payload,msg,after){
        if(running.current)return;
        running.current=true;generation.current++;lock(true);fail('');ask(null);
        try {
          const next=await call(payload);
          if(alive.current){setData(next);reset();tell(msg);after?.(next);}
        }catch(e){if(alive.current)fail(e.message);}
        finally{running.current=false;if(alive.current)lock(false);}
      }
      function header(){
        return h('header',{className:'td-flex td-top'},
          h('svg',{className:'td-landscape',viewBox:'0 0 1000 100',preserveAspectRatio:'xMidYMid slice','aria-hidden':true},
            h('circle',{cx:522,cy:42,r:19,fill:'#f8d995'}),
            h('path',{d:'M100 108L320 65 372 76 452 38 495 60 533 50 565 66 626 34 730 81 840 50 960 108Z',fill:'#498173'}),
            h('path',{d:'M80 112L308 83 380 54 477 84 554 60 605 69 694 35 755 53 955 112Z',fill:'#286457'}),
            h('path',{d:'M150 105L328 70 429 97 494 83 552 92 688 58 771 77 866 57 1000 103Z',fill:'#123e38'}),
            h('path',{d:'M375 32q5 -1 8 4q1 -5 7 -7 M399 22q4 0 6 3q2 -4 6 -5',stroke:'#d6e8ca',fill:'none',strokeWidth:1.6})),
          h('div',{className:'td-line'},h('div',null,h('span',{className:'td-eyebrow'},'TASKDESK'),h('h1',null,'任务台')),
            data&&h('span',{className:'td-live'+(data.config.enabled?'':' off')},data.config.enabled?'识别中':'已暂停')),
          h('div',{className:'td-line'},btn(null,()=>reload(),'square','refresh',{'aria-label':'刷新',title:'刷新',disabled:busy}),
            btn(h('span',{className:'wide'},'识别设置'),settings,'','options',{'aria-label':'识别设置',disabled:busy||!data}),
            btn('新建任务',create,'primary','plus',{disabled:busy||!data})));
      }
      const alert=error&&h('div',{role:'alert',className:'td-error'},error,btn('重新载入',()=>{navigate(()=>{select(null);reload();});},'ghost'));
      if(!data||mode==='settings')return h('div',{className:'td-root','data-dark':dark,ref:panel},h('style',null,css),!data?
        h(React.Fragment,null,header(),alert||h('div',{className:'td-empty'},'正在读取任务…')):
        h(Settings,{data,save:p=>submit(p,'识别设置已保存'),cancel:()=>{if(!busy)reset();},busy,error}));

      const {lists,rows,day}=group(data,tab,query);
      const isNew=mode==='new',pending=!isNew&&tab==='inbox';
      const row=isNew?null:rows.find(t=>t.id===id)||rows[0];
      const current=draft?.row||row;
      const changed=draft&&(draft.row?.id!==row?.id||draft.row?.rev!==row?.rev);
      const task=draft?.values||(isNew?blank:current&&clean(current.task||current));
      function set(key,value){edit({row:current,values:{...task,[key]:value}});}
      function choose(r){
        if(checked.length){ask(null);toggle(r.id);return;}
        if(current?.id===r.id&&!isNew){detail(true);return;}
        const go=()=>{select(r.id);detail(true);};
        if(draft||isNew)navigate(go);else{ask(null);fail('');go();}
      }
      function review(ids,decision,values){
        const accept=decision==='accept';
        const go=()=>submit({action:'review',decision,ids,task:values},(accept?'已确认 ':'已忽略 ')+ids.length+' 项',next=>{
          const left=group(next,'inbox',query).rows;
          const pos=Math.max(0,rows.findIndex(t=>t.id===current?.id));
          select(left[Math.min(pos,left.length-1)]?.id??null);
          if(!left.length)detail(false);
        });
        if(!accept||!values){
          const verb=accept?'按原内容确认':'忽略';
          ask({label:verb+'所选 '+ids.length+' 项？',action:accept?'确认入库':'确定忽略',go});
        }else go();
      }
      function persist(status){
        if(changed||busy||confirm||checked.length)return;
        if(pending)return review([current.id],'accept',task);
        const values=status?{...task,status}:task;
        submit({action:'save',id:current?.id,rev:current?.rev,task:values},isNew?'已创建任务':status?'已标记'+status:'修改已保存',next=>{
          if(isNew){selectTab('tasks');search('');select(Math.max(...next.tasks.map(r=>r.id)));}
          else if(status||closed(values)!==closed(current)){detail(false);select(null);}
        });
      }
      function toggle(key){ask(null);mark(old=>old.includes(key)?old.filter(k=>k!==key):old.length<100?[...old,key]:old);}
      function selectAll(){ask(null);mark(checked.length===Math.min(rows.length,100)?[]:rows.slice(0,100).map(r=>r.id));}
      const nav=h(React.Fragment,null,h('div',{className:'vnav'},[...modes,'任务审核'].map(k=>btn(k,()=>navigate(()=>{show(k==='任务审核'?'':k);pre('');selectTab('inbox');search('');select(null);detail(false);}),k===(view||'任务审核')?'primary':'ghost',null,{key:k}))),!view&&h('nav',{className:'td-tabs','aria-label':'任务分类'},tabs.map(([key,label])=>
        h('button',{type:'button',key,onClick:()=>switchTab(key),'aria-pressed':key===tab&&!isNew},
          icon(key,18),h('span',null,label),h('b',null,lists[key].length)))));
      function listItem(r){
        const t=r.task||r;
        const late=t.due&&t.due<day&&!closed(t);
        const date=t.follow||t.due;
        return h('div',{key:r.id,className:'td-row'+(current?.id===r.id?' active':'')},
          pending&&h('input',{type:'checkbox','aria-label':'选择 '+t.title,checked:checked.includes(r.id),
            disabled:busy||!!draft||(!checked.includes(r.id)&&checked.length>=100),onChange:()=>toggle(r.id)}),
          h('button',{type:'button',className:'td-entry',onClick:()=>choose(r),disabled:busy,'aria-current':current?.id===r.id},
            h('div',{className:'td-itemtitle'},t.title),
            h('div',{className:'td-meta'},h('span',{className:'td-tag '+(late?'red':t.status==='等反馈'?'amber':closed(t)?'green':'')},
              late?'已逾期':pending?r.reason.split(' / ')[0]:t.status),
              t.owner&&h('span',null,icon('person',13),t.owner),
              date&&h('span',{title:t.follow?'下次跟进':'截止日期'},icon(t.follow?'clock':'flag',13),visibleDate(date,day)))),
          icon('arrow',15));
      }
      const batch=pending&&rows.length>0&&h('div',{className:'td-batch'},
        h('label',null,h('input',{type:'checkbox',onChange:selectAll,disabled:busy||!!draft,
          checked:checked.length===Math.min(rows.length,100)}),checked.length?'已选 '+checked.length:rows.length>100?'选前 100 项':'全选'),
        checked.length?h('div',{className:'td-line'},btn('忽略',()=>review(checked,'skip'),'ghost'),btn('确认入库',()=>review(checked,'accept'),'primary')):
          h('small',null,'最近识别优先'));
      const list=h('section',{className:'td-list'},
        h('label',{className:'td-search'},icon('search',17),h('input',{type:'search',value:query,disabled:busy||!!draft||isNew,
          placeholder:'搜索任务或负责人','aria-label':'搜索任务或负责人',onChange:e=>{search(e.target.value);mark([]);select(null);detail(false);ask(null);}})),
        batch,h('div',{className:'td-rows'},rows.map(listItem)));
      function input(k,label,options={}){
        const {type='text',...rest}=options;
        const value=k==='follow'?task[k].replace(' ','T'):task[k];
        const attrs={value,onChange:e=>set(k,k==='follow'?e.target.value.replace('T',' '):e.target.value),
          maxLength:k==='title'||k==='step'?4000:180,...rest};
        return h('label',{className:'td-field'},label,k==='status'?
          h('select',attrs,(pending||isNew?states.slice(0,3):states).map(s=>h('option',{key:s,value:s},s))):
          type==='textarea'?h('textarea',attrs):h('input',{...attrs,type}));
      }
      function editor(){
        if(!task)return null;
        const raw=current?.task;
        const linked=raw&&data.tasks.find(t=>t.id===current.match);
        const merge=status=>ask({label:'将原句追加至 #'+linked.id+' 并设为「'+status+'」？',action:'确认更新',go:()=>submit({action:'save',link:current.id,id:linked.id,rev:linked.rev,task:{...linked,status,step:[linked.step,raw.title].filter(Boolean).join('\n')}},'已更新原任务',()=>{select(null);detail(false);})});
        return h('form',{className:'td-editor',onSubmit:e=>{e.preventDefault();persist();},
          onKeyDown:e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();persist();}}},
          h('div',{className:'td-flex td-edhead'},h('div',{className:'td-line'},btn(null,()=>navigate(()=>detail(false)),'square narrow','back',{'aria-label':'返回列表'}),
            h('h2',null,isNew?'新建任务':pending?'审核候选':'任务详情')),
            h('small',null,isNew?'手动添加':pending?current.at:'#'+current.id+' · '+current.source)),
          linked&&!draft&&!checked.length&&h('div',{className:'td-confirm'},h('strong',null,'可能关联 #'+linked.id+' '+linked.title),btn('追加进展',()=>merge(linked.status)),btn('更新并完成',()=>merge('已完成'))),
          raw&&h('details',{key:current.id,className:'td-quote'},h('summary',null,raw.source,'  /  ',current.reason,'　查看原句'),
            h('p',null,raw.title)),raw&&current.notes&&h('small',{className:'td-warn'},current.notes),
          h('fieldset',{disabled:busy||!!checked.length||!!changed},
            input('title','任务名称',{type:'textarea',required:true,rows:2,placeholder:'需要做什么？',autoFocus:isNew}),
            h('div',{className:'td-pair'},input('project','所属项目',{placeholder:'未分类',maxLength:60}),h('label',{className:'td-field'},'优先级',h('select',{value:task.priority||'P2',onChange:e=>set('priority',e.target.value)},['P0','P1','P2','P3'].map(v=>h('option',{key:v},v))))),
            h('div',{className:'td-pair'},input('owner','负责人',{placeholder:'待分配'}),input('status','状态')),
            h('div',{className:'td-pair dates'},input('follow','下次跟进',{type:'datetime-local'}),input('due','截止日期',{type:'date'})),
            task.due&&task.follow.slice(0,10)>task.due&&h('small',{className:'td-warn'},'跟进时间晚于截止日期，请核对。'),
            input('step','下一步 / 进展',{type:'textarea',rows:2,placeholder:'补充进展或下一步安排（选填）'})),
          changed?h('div',{className:'td-error'},'记录已变化。请保留需要的文字后重新载入。',btn('重新载入',()=>{reset();select(null);},'ghost')):
          checked.length?h('small',null,'批量操作使用原内容。取消勾选后可逐条编辑。'):
          h('div',{className:'td-foot'},
            pending?btn('忽略',()=>review([current.id],'skip'),'ghost','close',{disabled:busy}):
              isNew?btn('取消',()=>navigate(()=>detail(false)),'ghost'):
                btn(closed(current)?'重新打开':'标记完成',()=>persist(closed(current)?'进行中':'已完成'),'','done',{disabled:busy}),
            draft&&!isNew&&btn('还原',()=>edit(null),'ghost',null,{disabled:busy}),
            btn(pending?'确认入库':isNew?'创建任务':'保存修改',null,'primary','tick',{type:'submit',disabled:busy||(!draft&&!pending&&!isNew),title:'Ctrl + Enter'})));
      }
      const empty=!task&&!isNew;
      return h('div',{className:'td-root','data-dark':dark,ref:panel},h('style',null,css),header(),nav,
        alert,!!data.invalid&&h('small',{className:'td-warn'},data.invalid+' 条候选文件异常，已跳过。'),
        confirm&&h('div',{className:'td-confirm',role:'alertdialog','aria-label':confirm.label},
          h('strong',null,confirm.label),btn('取消',()=>ask(null)),btn(confirm.action,confirm.go,'primary')),
        view?h(Workspace,{key:view+preset,view,data,commit:submit,busy,preset,
          open:t=>navigate(()=>{show('');selectTab(closed(t)?'done':'tasks');select(t.id);search('');detail(true);}),
          go:k=>{if(k==='inbox'||k==='focus')switchTab(k);else{pre(k);show('列表');}}
        }):h('div',{className:'td-split'+(mobile&&!empty?' show-detail':'')+(empty?' is-empty':'')},
          (query||!empty)&&list,empty?h(Empty,{tab,query,enabled:data.config.enabled,openSettings:settings,create}):editor()),
        notice&&h('div',{className:'td-toast',role:'status'},icon('done'),notice));
    }
    return {
      inject:['slots','connection','layout','locale','theme'],
      apply(ctx){
        ctx.effect(()=>ctx.locale.register('taskdesk',{zh:{panel:'任务台'},en:{panel:'TaskDesk'}}));
        const theme={read:()=>ctx.theme?.getTheme().active.colorScheme==='dark',
          subscribe:listener=>ctx.on?.('theme/change',listener)||(()=>{})};
        const listeners=new Set();
        let lastCount=0,seq=0;
        async function call(payload){
          const request=++seq;
          let result;
          const abort=new AbortController();
          const timer=setTimeout(()=>abort.abort(),12000);
          try {result=await ctx.connection.rpc.call('/api','taskdesk/v1',payload,abort.signal);}
          catch {throw Error('无法连接任务台，请确认当前账号是所有者、已安装新版插件并重启 DSH。');}
          finally{clearTimeout(timer);}
          if(!result.ok)throw Error(result.error.message);
          if(request===seq){
            lastCount=result.value.pending?.length??result.value.count;
            for(const listener of listeners)listener(lastCount);
          }
          return result.value;
        }
        function Badge({wide}){
          const [count,update]=state(lastCount);
          effect(()=>{
            listeners.add(update);
            const refresh=()=>{if(!document.hidden)call({action:'count'}).catch(()=>{});};
            const timer=setInterval(refresh,25000);
            refresh();
            return ()=>{clearInterval(timer);listeners.delete(update);};
          },[]);
          return count?h('span',{className:wide?'td-count':'td-count dot',title:count+' 条待确认'},wide?(count>99?'99+':count):''):null;
        }
        ctx.slots.inject('main',()=>ctx.slots.register({name:'main',key:panelId,locale:'taskdesk'},
          ()=>h(TaskPanel,{call,theme})));
        ctx.slots.inject('sidebar.panellist.trailing',()=>ctx.slots.register({
          name:'sidebar.panellist.trailing',id:panelId,order:15,locale:'taskdesk',
        },Badge));
        ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({
          name:'sidebar.panellist',id:panelId,label:()=>'任务台',order:15,locale:'taskdesk',
        },({size})=>icon('logo',size||18)));
        ctx.slots.inject('plugins.detail.actions',()=>ctx.slots.register({
          name:'plugins.detail.actions',id:panelId,locale:'taskdesk',
        },({subject})=>subject.pkg?.name==='dsh-taskdesk'?
          h('button',{type:'button',onClick:()=>ctx.layout.selectPanel(panelId)},'打开任务台'):null));
      },
    };
  },
});

})();
