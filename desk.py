"""Windows follow-up board. All data access goes through tasks.py."""
import ctypes
import datetime as dt
import os
import queue
import threading
import tkinter as tk
from tkinter import ttk, messagebox, filedialog
import tasks as db
import review

INK="#16314A"
TEAL="#096C62"
MUTED="#526B7C"
CANVAS="#F4F7FA"
WHITE="#FFFFFF"
FONT="Microsoft YaHei UI"
def label(parent, text, size=10, color=INK, bold=False, **kw):
    return tk.Label(parent,text=text,font=(FONT,size,"bold" if bold else "normal"),
                    foreground=color,background=parent.cget("bg"),**kw)

def button(parent, text, cmd, primary=False):
    return tk.Button(parent,text=text,command=cmd,relief="flat",borderwidth=0,
                     bg=TEAL if primary else "#E6EEF3",fg=WHITE if primary else INK,
                     activebackground="#C4E9E2",activeforeground=INK,cursor="hand2",
                     font=(FONT,10),padx=12,pady=6)

def later(day, hour=9):
    return db.stamp((db.clock()+dt.timedelta(days=day)).replace(hour=hour,minute=0))

def hotkey(events):
    # A system hotkey only. This does not monitor typing or the clipboard.
    from ctypes import wintypes
    u=ctypes.windll.user32
    if not u.RegisterHotKey(None,1,0x4003,ord("J")):
        events.put("busy")
        return
    events.put("ready")
    msg=wintypes.MSG()
    try:
        while u.GetMessageW(ctypes.byref(msg),None,0,0)>0:
            if msg.message==0x0312 and msg.wParam==1:
                events.put("show")
    finally:
        u.UnregisterHotKey(None,1)

class Board:
    def __init__(self,root,con,live=True):
        self.root,self.con=root,con
        self.view="today"
        self.seen=set()
        self.eventq=queue.Queue()
        self.editor=None
        self.pop=None
        self.version=None
        self.rows=[]
        root.title("任务跟进")
        root.configure(bg=CANVAS)
        root.geometry(f"{min(1200,root.winfo_screenwidth()-50)}x{min(740,root.winfo_screenheight()-100)}")
        root.minsize(840,490)
        root.option_add("*Font",(FONT,10))
        style=ttk.Style()
        style.theme_use("clam")
        style.configure("Treeview",rowheight=36,font=(FONT,10),foreground=INK,background=WHITE,
                        fieldbackground=WHITE,borderwidth=0)
        style.configure("Treeview.Heading",font=(FONT,10,"bold"),background="#E5EDF2",foreground=INK,relief="flat",padding=7)
        style.map("Treeview",background=[("selected","#CBEDE8")],foreground=[("selected","#104E4A")])
        top=tk.Frame(root,bg=INK,padx=20,pady=13)
        top.pack(fill="x")
        label(top,"任务跟进",16,WHITE,True).pack(side="left")
        self.day=label(top,"",10,"#BDD8E4")
        self.day.pack(side="left",padx=18)
        self.shortcut=label(top,"Ctrl + L  快速记录",10,"#B1E9E1")
        self.shortcut.pack(side="right")
        self.review=review.Review(self,(button,label))
        self.review.badge=button(top,"待确认  0",self.review.show)
        self.review.badge.pack(side="left",padx=6)
        button(top,"识别设置",self.review.settings).pack(side="left",padx=4)
        main=tk.Frame(root,bg=CANVAS,padx=18,pady=12)
        main.pack(fill="both",expand=True)
        row=tk.Frame(main,bg=CANVAS)
        row.pack(fill="x",pady=(0,10))
        label(row,"随手记",11,TEAL,True).pack(side="left",padx=(0,12))
        button(row,"详细新建",lambda:self.edit()).pack(side="right",padx=(8,0))
        button(row,"记下  Enter",self.capture,True).pack(side="right",padx=(8,0))
        self.quick=tk.Entry(row,font=(FONT,12),relief="flat",highlightthickness=1,
                            highlightbackground="#CBD9E0",highlightcolor=TEAL,fg=INK)
        self.quick.pack(fill="x",expand=True,ipady=6)
        self.quick.bind("<Return>",lambda e:self.capture())
        nav=tk.Frame(main,bg=CANVAS)
        nav.pack(fill="x",pady=(0,10))
        self.tabs={}
        for key in ("today","inbox","waiting","missing","open","closed"):
            b=button(nav,db.VIEWS[key],lambda k=key:self.setview(k))
            b.configure(padx=9)
            b.pack(side="left",padx=(0,4))
            self.tabs[key]=b
        self.query=tk.StringVar()
        self.search=ttk.Entry(nav,textvariable=self.query,width=16)
        self.search.pack(side="right",ipady=4)
        label(nav,"筛选",9,MUTED).pack(side="right",padx=6)
        self.query.trace_add("write",lambda *args:self.draw())
        table=tk.Frame(main,bg=WHITE)
        table.pack(fill="both",expand=True)
        cols=("id","action","title","owner","follow","due","step","status")
        self.tree=ttk.Treeview(table,columns=cols,show="headings",selectmode="browse")
        for k,name,width in zip(cols,("编号","提醒","任务","负责人","下次跟进","截止日期","下一步或进展","状态"),(62,110,268,92,148,111,210,85)):
            self.tree.heading(k,text=name,anchor="w")
            self.tree.column(k,width=width,minwidth=width,stretch=k in ("title","step"),anchor="w")
        for tag,c,bg in (("red","#A22C20","#FFF0EF"),("orange","#8B4C05","#FFF6E2"),("gray",MUTED,"#F5F8F9"),("teal",TEAL,"#EBF8F6")):
            self.tree.tag_configure(tag,foreground=c,background=bg)
        sy=ttk.Scrollbar(table,orient="vertical",command=self.tree.yview)
        sx=ttk.Scrollbar(table,orient="horizontal",command=self.tree.xview)
        self.tree.configure(yscrollcommand=sy.set,xscrollcommand=sx.set)
        sy.pack(side="right",fill="y")
        sx.pack(side="bottom",fill="x")
        self.tree.pack(fill="both",expand=True)
        self.empty=label(table,"",11,MUTED,justify="center",pady=10)
        self.tree.bind("<Double-1>",lambda e:self.edit_selected() if self.tree.identify_row(e.y) else None)
        self.tree.bind("<Return>",lambda e:self.edit_selected())
        actions=tk.Frame(main,bg=CANVAS)
        actions.pack(fill="x",pady=(12,6))
        for name,cmd in (("编辑",self.edit_selected),("半小时后",lambda:self.change("30")),
                         ("明早再跟",lambda:self.change("tomorrow")),("完成",lambda:self.change("done")),
                         ("历史",self.show_history)):
            button(actions,name,cmd,name=="编辑").pack(side="left",padx=(0,6))
        button(actions,"导出 CSV",self.export).pack(side="right")
        button(actions,"复制到表格",self.copy).pack(side="right",padx=6)
        self.status=label(main,"",9,MUTED,anchor="w")
        self.status.pack(fill="x")
        self.info("一句原话存到待整理。输入「@小王 明天10:00 要测试日志」可直接设提醒。保持看板运行才会弹窗。")
        root.bind("<Control-l>",lambda e:self.focus_quick())
        root.bind("<Control-f>",lambda e:self.search.focus_set())
        root.bind("<Escape>",lambda e:self.query.set(""))
        self.refresh()
        self.review.poll()
        self.quick.focus_set()
        if live:
            if os.name=="nt":
                threading.Thread(target=hotkey,args=(self.eventq,),daemon=True).start()
            root.after(250,self.events)
            root.after(1000,self.poll)

    def info(self,msg):
        self.status.config(text=msg)
    def focus_quick(self):
        if self.editor and self.editor.winfo_exists():
            self.editor.lift()
            return
        self.root.deiconify()
        self.root.lift()
        self.root.attributes("-topmost",True)
        self.root.after(180,lambda:self.root.attributes("-topmost",False))
        self.quick.focus_force()
        self.quick.icursor("end")
    def events(self):
        while not self.eventq.empty():
            event=self.eventq.get()
            if event=="show": self.focus_quick()
            elif event=="ready": self.shortcut.config(text="Ctrl + Alt + J   唤起随手记")
            else: self.shortcut.config(text="全局快捷键被占用，窗口内用 Ctrl + L")
        self.root.after(200,self.events)
    def poll(self):
        try:
            self.review.poll()
            now=db.clock()
            self.review.notify(now)
            v=(self.con.execute("PRAGMA data_version").fetchone()[0],now.date())
            if self.version!=v:
                self.version=v
                self.refresh()
            due=db.alerts(self.rows,now,self.seen)
            if due: self.remind(due)
        except Exception as exc:
            self.info("刷新失败，稍后重试。"+str(exc))
        finally:
            self.root.after(3500,self.poll)
    def remind(self,items):
        if self.pop and self.pop.winfo_exists():
            self.pop.destroy()
            items=db.select(self.rows,"today")
        p=self.pop=tk.Toplevel(self.root,bg=WHITE,padx=20,pady=16)
        p.title("跟进提醒")
        p.attributes("-topmost",True)
        label(p,f"有 {len(items)} 件事需要跟进",14,TEAL,True).pack(anchor="w",pady=(0,8))
        for t in items[:5]:
            title=t["title"][:34]+("…" if len(t["title"])>34 else "")
            label(p,f'#{t["id"]}   {t["owner"] or "待分配"}   {title}',wraplength=430,justify="left").pack(anchor="w",pady=2)
        line=tk.Frame(p,bg=WHITE)
        line.pack(fill="x",pady=(15,0))
        def show():
            p.destroy()
            self.focus_quick()
            self.setview("today")
        button(line,"查看今日跟进",show,True).pack(side="left")
        button(line,"知道了",p.destroy).pack(side="right")
        p.bell()
    def refresh(self):
        self.rows=db.records(self.con)
        now=db.clock()
        self.day.config(text=now.strftime("%Y年%m月%d日")+"  周"+"一二三四五六日"[now.weekday()])
        for k,b in self.tabs.items():
            count=len(db.select(self.rows,k))
            b.config(text=f"{db.VIEWS[k]} {count}",bg=TEAL if self.view==k else "#E6EEF3",
                     fg=WHITE if self.view==k else INK)
        self.draw()
    def setview(self,view):
        self.view=view
        self.query.set("")
        self.refresh()
    def draw(self):
        selected=self.tree.selection()
        self.visible=db.select(self.rows,self.view,self.query.get())
        self.tree.delete(*self.tree.get_children())
        self.empty.place_forget()
        if not self.visible:
            msg="当前筛选没有结果" if self.query.get() else ("今天没有要跟进的任务" if self.view=="today" else "这里还没有任务")
            self.empty.config(text=msg+"\n可以在上方记一句，或用 DSH 整理待办")
            self.empty.place(relx=.5,rely=.48,anchor="center")
        for t in self.visible:
            a=t["action"]
            tag="red" if a in ("已逾期","跟进晚于截止") else "orange" if a in ("今天截止","补跟进时间","补负责人") else "gray" if t["status"] in db.CLOSED else "teal" if a in ("今日催办","今日跟进") else ""
            vals=[str(t[c] or "—").replace("\n"," ") for c in self.tree["columns"]]
            self.tree.insert("","end",iid=str(t["id"]),values=vals,tags=(tag,))
        if selected and self.tree.exists(selected[0]): self.tree.selection_set(selected[0])
    def capture(self):
        raw=self.quick.get().strip()
        if not raw:
            self.quick.focus_set()
            return
        try:
            t=db.save(self.con,db.quick_fields(raw))
        except Exception as err:
            messagebox.showwarning("未保存",str(err),parent=self.root)
            return
        self.quick.delete(0,"end")
        self.setview("inbox" if not t["follow"] else "open")
        self.tree.selection_set(str(t["id"]))
        self.tree.see(str(t["id"]))
        self.quick.focus_set()
        if t["follow"]:
            self.info(f'已记下 #{t["id"]}    {t["owner"]}    将在 {t["follow"]} 提醒你。请保持看板运行。')
        else:
            self.info(f'已记下 #{t["id"]}。原话尚未解析，可让 DSH 整理待整理项，或双击设置提醒。')
    def current(self):
        ids=self.tree.selection()
        if not ids:
            self.info("请先选中一行任务。")
            return None
        return next((r for r in self.visible if str(r["id"])==ids[0]),None)
    def change(self,what):
        t=self.current()
        if not t: return
        if t["status"] in db.CLOSED:
            self.info("已归档的任务可双击编辑状态后重新打开。")
            return
        if what=="done": delta={"status":"已完成"}
        else:
            f=later(1) if what=="tomorrow" else db.stamp(db.clock()+dt.timedelta(minutes=30))
            delta={"follow":f}
            if t["status"]=="待整理": delta["status"]="进行中"
        try:
            db.save(self.con,delta,t["id"],t["rev"])
            self.info(f'已更新 #{t["id"]}  '+delta.get("follow","已完成")+"。双击任务可更改。")
        except Exception as err: messagebox.showerror("未更新",str(err),parent=self.root)
        self.refresh()
    def edit_selected(self):
        t=self.current()
        if t: self.edit(t)
    def edit(self,t=None,proposal=None):
        parent=self.review.window if proposal else self.root
        p=self.editor=tk.Toplevel(parent,bg=WHITE,padx=22,pady=18)
        p.title("确认候选" if proposal else "编辑任务" if t else "新建任务")
        p.transient(parent)
        p.grab_set()
        p.columnconfigure(1,weight=1)
        label(p,"核对后加入看板" if proposal else "新建任务" if not t else f'编辑任务  #{t["id"]}',14,INK,True).grid(row=0,column=0,columnspan=2,sticky="w",pady=(0,8))
        vals={}
        for i,key in enumerate(db.FIELDS,1):
            label(p,db.HEAD[i-1],10,MUTED).grid(row=i,column=0,sticky="w",pady=8,padx=(0,16))
            vals[key]=tk.StringVar(value=proposal["task"][key] if proposal else t[key] if t else ("进行中" if key=="status" else ""))
            if key=="status": w=ttk.Combobox(p,textvariable=vals[key],values=db.STATES,state="readonly")
            else: w=ttk.Entry(p,textvariable=vals[key],width=48)
            w.grid(row=i,column=1,sticky="ew",ipady=3)
            if key=="title": w.focus_set()
        shortcuts=tk.Frame(p,bg=WHITE)
        shortcuts.grid(row=8,column=0,columnspan=2,sticky="w",pady=(7,5))
        for name,cmd in (("半小时后",lambda:db.stamp(db.clock()+dt.timedelta(minutes=30))),("明天 09:00",lambda:later(1)),
                         ("明天 14:00",lambda:later(1,14)),("清空跟进",lambda:"")):
            button(shortcuts,name,lambda c=cmd:vals["follow"].set(c())).pack(side="left",padx=(0,5))
        label(p,"日期用 YYYY-MM-DD，跟进可加 HH:MM。只填日期默认 09:00。",9,MUTED).grid(row=9,column=0,columnspan=2,sticky="w",pady=6)
        def commit(e=None):
            try:
                fields={k:v.get() for k,v in vals.items()}
                if proposal:
                    changed=self.review.q.decide(proposal,True,fields)
                    self.review.poll()
                else:
                    changed=db.save(self.con,fields,t["id"] if t else None,t["rev"] if t else None)
            except Exception as err:
                messagebox.showerror("未保存",str(err),parent=p)
                return
            p.destroy()
            self.refresh()
            self.info(f'已保存 #{changed["id"]}  '+db.mark(changed,db.clock()))
        button(p,"保存  Enter",commit,True).grid(row=10,column=1,sticky="e",pady=(6,0))
        button(p,"取消",p.destroy).grid(row=10,column=0,sticky="w",pady=(6,0))
        p.bind("<Return>",commit)
        p.bind("<Escape>",lambda e:p.destroy())
        self.edit_vars=vals
        self.commit=commit
    def show_history(self):
        t=self.current()
        if not t:return
        p=tk.Toplevel(self.root,bg=WHITE,padx=14,pady=14)
        p.title(f'任务历史  #{t["id"]}')
        out=tk.Text(p,wrap="word",width=64,height=22,relief="flat",fg=INK,font=(FONT,10))
        out.pack(fill="both",expand=True)
        for item in db.history(self.con,t["id"]):
            out.insert("end",f'第 {item["rev"]} 版    {item["updated"]}\n')
            for k,h in zip(db.FIELDS,db.HEAD):
                if item[k]:out.insert("end",h+"    "+item[k]+"\n")
            out.insert("end","\n")
        out.config(state="disabled")
    def export(self):
        if not self.visible:
            self.info("当前列表为空。")
            return
        name=filedialog.asksaveasfilename(parent=self.root,title="导出当前列表",defaultextension=".csv",
                     initialfile=db.VIEWS[self.view]+db.clock().strftime("_%Y%m%d_%H%M.csv"),filetypes=[("CSV","*.csv")])
        if name:
            try:
                db.csv_out(name,self.visible)
                self.info(f"已导出当前列表，共 {len(self.visible)} 条。")
            except OSError as e: messagebox.showerror("未导出",str(e),parent=self.root)
    def copy(self):
        if not self.visible:
            self.info("当前列表为空。")
            return
        text="\r\n".join("\t".join(row) for row in db.excel_rows(self.visible))
        self.root.clipboard_clear()
        self.root.clipboard_append(text)
        self.info(f"已复制当前 {len(self.visible)} 条记录。打开空白跟进表，在 A2 粘贴。超过 1000 条请分批或导出 CSV。")

def main():
    root=tk.Tk()
    root.withdraw()
    try:
        con=db.connect()
        Board(root,con)
        root.deiconify()
        root.mainloop()
        con.close()
    except Exception as e:
        messagebox.showerror("任务看板未能启动",str(e),parent=root)
        raise

if __name__=="__main__":
    main()
