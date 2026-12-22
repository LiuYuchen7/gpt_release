"""Local review of suggestions. Never execute an instruction embedded in a message."""
import json
import os
import re
import tkinter as tk
import uuid
from tkinter import ttk, messagebox
from pathlib import Path
import tasks as db

DEFAULTS=dict(enabled=True,assistant=False,promise=True,handoff=True,deadline=True,keywords=True,words=[])
LABELS=[("enabled","启用对话识别"),("promise","个人承诺，如“我来整理核对结果”"),
        ("handoff","协作催办，如“催小王回传日志”"),("deadline","有日期的工作，如“周五交付”"),
        ("assistant","同时识别 DSH 回复中的待办前缀与未勾选项"),("keywords","使用下方的自定义词")]
VALID=re.compile(r"[0-9a-f]{64}")
def read(path):
    if path.is_symlink() or path.stat().st_size>64000:
        raise ValueError("文件无效")
    return json.loads(path.read_text(encoding="utf-8-sig"))
def write(path,obj):
    t=path.with_name(path.name+'.'+uuid.uuid4().hex+'.tmp')
    try:
        t.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
        os.replace(t,path)
    finally:
        t.unlink(missing_ok=True)
class Queue:
    def __init__(self,con,folder=None):
        self.con=con
        self.folder=Path(folder or db.DB.parent)
        self.pending=self.folder/'pending'
        self.seen=self.folder/'seen'
        self.cfg=self.folder/'capture.json'
        self.heartbeat=self.folder/'plugin-status.json'
        self.errors=0
        for p in (self.pending,self.seen):
            p.mkdir(parents=True,exist_ok=True)
    def settings(self):
        if not self.cfg.exists():return DEFAULTS.copy()
        result={**DEFAULTS,**read(self.cfg)}
        if any(type(result[k]) is not bool for k,v in LABELS) or not isinstance(result['words'],list) or not all(isinstance(w,str) for w in result['words']):
            raise ValueError('设置无效。')
        return result
    def state(self):
        if not self.settings()['enabled']:return '已暂停，已有候选保留'
        if not self.heartbeat.exists():return '尚未检测到插件启动记录'
        info=read(self.heartbeat)
        return '最近加载 '+str(info.get('loaded','—'))+'    已检查 '+str(info.get('checked',0))+' 条    '+str(info.get('warning',''))
    def cleanup(self,key):
        if not VALID.fullmatch(key): raise ValueError("编号无效")
        # Keep only a non-text key for deduplication.
        (self.seen/key).touch(exist_ok=True)
        (self.pending/(key+'.json')).unlink(missing_ok=True)
    def items(self):
        items=[]
        self.errors=0
        for p in self.pending.glob('*.json'):
            if not VALID.fullmatch(p.stem):continue
            try:
                if (self.seen/p.stem).exists() or self.con.execute("SELECT 1 FROM reviewed WHERE key=?",(p.stem,)).fetchone():
                    self.cleanup(p.stem)
                    continue
                d=read(p)
                if (not isinstance(d,dict) or d.get('v')!=1 or d.get('id')!=p.stem or
                    not isinstance(d.get('task'),dict) or set(d['task'])!=set(db.FIELDS) or
                    not all(isinstance(x,str) for x in d['task'].values()) or
                    d['task']['status'] not in db.STATES[:3] or
                    not all(isinstance(d.get(k),str) and '\x00' not in d[k] for k in ('reason','at','notes'))):
                    raise ValueError('候选格式不正确')
                d['task']=db.check(d['task'])
                items.append(d)
            except (KeyError,TypeError,ValueError,OSError):
                self.errors+=1
        return sorted(items,key=lambda d:d['at'],reverse=True)
    def decide(self,item,accept,edited=None):
        key=item['id']
        if not VALID.fullmatch(key):raise ValueError("候选编号无效")
        if not (self.pending/(key+'.json')).is_file():raise ValueError("这条候选已经处理。")
        if accept:
            task=db.save(self.con,edited if edited is not None else item['task'],proposal=key)
        else:
            with self.con:
                self.con.execute('INSERT INTO reviewed VALUES (?,?,?)',(key,0,db.stamp(db.clock())))
            task=None
        try:self.cleanup(key)
        except OSError:pass  # The committed decision is authoritative. Reconcile on next poll.
        return task

class Review:
    def __init__(self,board,buttons,queue=None):
        self.board=board
        self.button,self.label=buttons
        self.q=queue or Queue(board.con)
        self.window=None
        self.current={}
        self.status=''
        self.preferences=None
        self.last_summary=None
        self.tip=None
    def poll(self):
        try:
            rows=self.q.items()
            state=self.q.state()
            if self.q.errors:state+=f'    {self.q.errors} 份候选格式异常'
        except Exception:
            self.badge.configure(text='检查插件设置',bg='#A22C20')
            self.board.info('请检查 data 文件夹的权限和 capture.json 设置。')
            return
        self.badge.configure(text=f'待确认  {len(rows)}',bg='#FFC96A' if rows else '#E6EEF3',fg='#16314A')
        if self.window and self.window.winfo_exists():self.sub.config(text=state)
        updated={d['id']:d for d in rows}
        new=set(updated)-set(self.current)
        if new:
            self.board.info(f'DSH 发现 {len(new)} 条新候选。点击顶栏“待确认”核对原话、负责人和时间。')
        if updated!=self.current:
            self.current=updated
            if self.window and self.window.winfo_exists():self.populate()
        self.board.root.title(f'任务跟进    {len(rows)} 条待确认' if rows else '任务跟进')
    def notify(self,now):
        if not self.current or now.weekday()>4:return
        hm=now.strftime('%H:%M')
        period='17:20' if hm>='17:20' else '11:30' if hm>='11:30' else ''
        key=(now.date(),period)
        if not period or key==self.last_summary:return
        if self.board.editor and self.board.editor.winfo_exists():return
        self.last_summary=key
        if self.window and self.window.winfo_exists() and self.window.state()=='normal':return
        if self.tip and self.tip.winfo_exists():self.tip.destroy()
        p=self.tip=tk.Toplevel(self.board.root,bg='white',padx=18,pady=15)
        p.title('DSH 待办回顾')
        p.attributes('-topmost',True)
        self.label(p,f'DSH 中有 {len(self.current)} 条待确认任务',12,'#16314A',True).pack(pady=(0,12))
        def open_review():
            p.destroy()
            self.board.root.deiconify()
            self.show()
        self.button(p,'现在核对',open_review,True).pack(side='left')
        self.button(p,'知道了',p.destroy).pack(side='right')
    def populate(self):
        ids=self.tree.selection()
        self.tree.delete(*self.tree.get_children())
        for key,d in self.current.items():
            t=d['task']
            self.tree.insert('','end',iid=key,values=(t['title'],t['owner'] or '待确认',t['follow'] or '未指定',t['due'] or '未指定',d['at']))
        self.tree.selection_set([k for k in ids if k in self.current] or list(self.current)[:1])
        self.detail()
    def detail(self,*args):
        sel=self.tree.selection()
        if not sel:
            self.msg.configure(text='暂时没有候选。可在 DSH 里说“明天上午十点找小王要测试日志，周五交付”。')
            return
        if len(sel)>1:
            self.msg.configure(text=f'已选 {len(sel)} 项。可一起加入或忽略，编辑时请只选一项。')
            return
        d=self.current[sel[0]]
        t=d['task']
        self.msg.configure(text=f'{t["source"]}    {d["reason"]}    {d["notes"]}\n{t["title"]}')
    def process(self,action):
        items=[self.current[k] for k in self.tree.selection() if k in self.current]
        if not items:return
        if action=='edit':
            if len(items)==1:self.board.edit(proposal=items[0])
            return
        if action=='skip' and not messagebox.askyesno('确认忽略',f'忽略选中的 {len(items)} 条候选？将清除插件保存的候选原文，DSH 中的对话不变。',parent=self.window):return
        errors=[]
        for d in items:
            try:self.q.decide(d,action=='save')
            except Exception as exc:errors.append(str(exc))
        self.poll()
        self.board.refresh()
        self.board.info(f'已处理 {len(items)-len(errors)} 条。未成功的候选会保留。')
        if errors:messagebox.showwarning('部分候选未能处理','\n'.join(errors[:5]),parent=self.window)
    def show(self):
        if self.window and self.window.winfo_exists():
            self.window.deiconify()
            self.window.lift()
            self.poll()
            return
        p=self.window=tk.Toplevel(self.board.root,bg='#F4F7FA',padx=18,pady=14)
        p.title('DSH 候选任务')
        p.geometry(f'{min(1060,p.winfo_screenwidth()-50)}x{min(580,p.winfo_screenheight()-90)}')
        top=tk.Frame(p,bg='#F4F7FA')
        top.pack(fill='x')
        self.label(top,'待确认的任务',15,'#16314A',True).pack(side='left')
        self.button(top,'识别设置',self.settings).pack(side='right')
        self.sub=self.label(p,'',9,'#526B7C')
        self.sub.pack(anchor='w',pady=(4,10))
        tools=tk.Frame(p,bg='#F4F7FA')
        tools.pack(side='bottom',fill='x',pady=(12,0))
        for k,n in (('save','加入看板'),('edit','编辑后加入'),('skip','忽略')):
            self.button(tools,n,lambda a=k:self.process(a),k=='save').pack(side='left',padx=(0,8))
        self.button(tools,'关闭',p.destroy).pack(side='right')
        self.msg=self.label(p,'',10,'#124F4A',anchor='w',justify='left',wraplength=900)
        self.msg.pack(side='bottom',fill='x',pady=(12,0))
        self.msg.bind('<Configure>',lambda e:self.msg.configure(wraplength=max(300,e.width-10)))
        area=tk.Frame(p,bg='#FFFFFF')
        area.pack(fill='both',expand=True)
        self.tree=ttk.Treeview(area,columns=('task','owner','follow','due','date'),show='headings',selectmode='extended')
        for k,h,w in zip(self.tree['columns'],('对话原句','负责人','下次跟进','截止日','发现时间'),(360,92,154,115,154)):
            self.tree.heading(k,text=h,anchor='w')
            self.tree.column(k,width=w,minwidth=w,stretch=(k=='task'),anchor='w')
        for direction in ('vertical','horizontal'):
            v=direction=='vertical'
            bar=ttk.Scrollbar(area,orient=direction,command=self.tree.yview if v else self.tree.xview)
            bar.pack(side='right' if v else 'bottom',fill='y' if v else 'x')
            if v:self.tree.configure(yscrollcommand=bar.set)
            else:self.tree.configure(xscrollcommand=bar.set)
        self.tree.pack(fill='both',expand=True)
        self.tree.bind('<<TreeviewSelect>>',self.detail)
        self.tree.bind('<Double-1>',lambda e:self.process('edit') if self.tree.identify_row(e.y) else None)
        self.tree.bind('<Control-a>',lambda e:self.tree.selection_set(self.tree.get_children()))
        p.bind('<Escape>',lambda e:p.destroy())
        self.poll()
        self.populate()
    def settings(self):
        if self.preferences and self.preferences.winfo_exists():
            self.preferences.lift()
            return
        p=self.preferences=tk.Toplevel(self.board.root,bg='white',padx=22,pady=18)
        p.title('DSH 识别设置')
        try:cfg=self.q.settings()
        except Exception:cfg=DEFAULTS.copy()
        self.label(p,'从哪些对话中找任务',14,'#16314A',True).pack(anchor='w')
        self.label(p,'对当前安装此插件的所有 DSH 配置生效。保存后从下一条消息生效。',9,'#526B7C').pack(anchor='w',pady=(5,10))
        self.checks={}
        for key,name in LABELS:
            var=tk.BooleanVar(value=cfg[key])
            self.checks[key]=var
            tk.Checkbutton(p,text=name,bg='white',activebackground='white',variable=var).pack(anchor='w',pady=3)
        words=ttk.Entry(p,width=58)
        words.insert(0,'，'.join(cfg['words']))
        words.pack(fill='x',ipady=4,pady=(4,5))
        self.label(p,'可填“提测单，回归窗口”等短语。输入 #不记录 开头可跳过整条消息。',9,'#526B7C').pack(anchor='w')
        self.label(p,'只保存命中原句和时间。已忽略的候选不会自动再出现。',9,'#526B7C').pack(anchor='w',pady=(0,12))
        def commit():
            custom=[s.strip() for s in re.split('[,，、]',words.get()) if s.strip()]
            if len(custom)>32 or any(len(x)>40 for x in custom):
                messagebox.showwarning('自定义词','最多 32 个词，每个不超过 40 个字。',parent=p)
                return
            try:write(self.q.cfg,{**cfg,**{k:v.get() for k,v in self.checks.items()},'words':custom})
            except OSError as exc:
                messagebox.showerror('保存失败',str(exc),parent=p)
                return
            p.destroy()
            self.poll()
        self.button(p,'保存设置',commit,True).pack(side='right')
        self.save_settings=commit
