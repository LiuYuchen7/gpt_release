"""Self-contained tests. Use an empty temporary directory, never production data."""
import tempfile
import shutil
from pathlib import Path
import sys
import json
import subprocess
import os

ROOT=Path(__file__).resolve().parent
def run():
    with tempfile.TemporaryDirectory(prefix='TaskDesk 插件 ',dir=ROOT) as tmp:
        work=Path(tmp)
        for name in ['desk.py','tasks.py','review.py','setup_plugin.py','test_plugin.mjs','test_panel.mjs','verify.py']:
            shutil.copyfile(ROOT/name,work/name)
        shutil.copytree(ROOT/'plugins',work/'plugins')
        for name in ['package.json','index.js','logic.js','panel.js','client.js','cordis.patch.yml']:
            shutil.copyfile(ROOT/name,work/name)
        os.environ['TASKDESK_DATA_DIR']=str(work/'data')
        (work/'.test-sandbox').touch()
        node=shutil.which('node')
        if node:
            subprocess.run([node,'test_plugin.mjs'],cwd=work,check=True)
            if subprocess.run([node,'-e',"require('node:sqlite')"],cwd=work,capture_output=True).returncode==0:
                subprocess.run([node,'test_panel.mjs'],cwd=work,check=True)
            else:print('当前 Node.js 缺少内置 SQLite，跳过内嵌面板测试。',flush=True)
        else:print('未找到独立 Node.js，跳过模拟 DSH 事件。其余自检继续。',flush=True)
        subprocess.run([sys.executable,'-X','utf8','-B',str(work/'verify.py'),'--child'],cwd=work,check=True)

def local():
    import tkinter as tk
    from tkinter import messagebox
    import tasks as db,review,desk,setup_plugin
    assert (ROOT/'.test-sandbox').exists()
    assert ROOT==db.DB.parent.parent
    def problem(*a,**kw):raise RuntimeError(a)
    messagebox.showerror=messagebox.showwarning=problem
    messagebox.askyesno=lambda *a,**kw:True
    r=tk.Tk()
    r.withdraw()
    embedded=ROOT/'panel-store'/'tasks.sqlite3'
    if embedded.is_file():
        panel_db=db.connect(embedded)
        try:
            saved=db.records(panel_db)
            assert len(saved)==2
            completed=next(t for t in saved if t['status']=='已完成')
            assert completed['owner']=='小刘' and len(db.history(panel_db,completed['id']))==2
            assert not review.Queue(panel_db,embedded.parent).items()
        finally:panel_db.close()
        print('OK  Windows board reads embedded reviews and revision history')
    c=db.connect()
    b=desk.Board(r,c,False)
    v=b.review
    q=v.q
    if not q.items():
        key='1'*64
        review.write(q.pending/(key+'.json'),dict(id=key,v=1,at='2026-12-22 10:00',reason='测试',notes='测试',task=db.check(dict.fromkeys(db.FIELDS,'')|dict(title='示例任务',status='待整理'))))
        v.poll()
    else:
        assert len(q.items())==3
    assert not db.records(c)
    v.show()
    v.window.withdraw()
    assert v.tree.get_children()
    k=next((k for k,o in v.current.items() if o['task']['owner']=='小王'),list(v.current)[0])
    v.tree.selection_set(k)
    item=v.current[k]
    v.process('edit')
    b.editor.withdraw()
    b.edit_vars['title'].set('确认日志')
    b.commit()
    assert len(db.records(c))==1 and db.get(c,1)['title']=='确认日志'
    review.write(q.pending/(k+'.json'),item)
    assert all(o['id']!=k for o in q.items())
    assert len(db.records(c))==1
    if v.current:
        v.tree.selection_set(list(v.current)[0])
        v.process('skip')
        assert len(db.records(c))==1
        v.tree.selection_set(list(v.current))
        v.process('save')
        assert len(db.records(c))==2
    assert not q.items()
    v.settings()
    v.preferences.withdraw()
    v.checks['enabled'].set(False)
    v.save_settings()
    assert not q.settings()['enabled']
    j=q.pending/('2'*64+'.json')
    j.write_text('broken',encoding='utf8')
    assert not q.items() and q.errors==1
    b.quick.insert(0,'@小王 明天10:00 原表功能')
    b.capture()
    assert db.select(db.records(c),'waiting','原表功能')
    assert (ROOT/'cordis.patch.yml').read_text().find('name: dsh-taskdesk')>=0
    pack=json.loads((ROOT/'package.json').read_text(encoding='utf8'))
    assert (ROOT/pack['dsh']['bundle']['patch']).is_file()
    fake=ROOT/'dsh.cmd'
    fake.touch()
    assert setup_plugin.command(str(fake),'desktop','add')[1:]==['plugin','--profile','desktop','add',str(ROOT)]
    assert setup_plugin.command(str(fake),'web','remove')[-1]=='dsh-taskdesk'
    r.destroy()
    c.close()
    print('OK  Windows board, edit, save, skip, replay, settings, existing task features, install commands')
if __name__=='__main__':
    if sys.argv[1:]==['--child']:local()
    else:run()
