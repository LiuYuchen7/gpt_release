"""Interactive local bundle installer for existing DSH profiles. No elevation."""
from pathlib import Path
import os
import re
import shutil
import subprocess
import tkinter as tk
from tkinter import ttk, messagebox, filedialog

HERE=Path(__file__).resolve().parent
PKG='dsh-taskdesk'
def command(cli,profile,action):
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,63}',profile):
        raise ValueError('配置名只允许英文字母、数字、点、横线和下划线。')
    if Path(cli).name.lower() not in ('dsh','dsh.cmd','dsh.exe','dsh.bat') or not Path(cli).is_file():
        raise ValueError('请选择 DSH 官方命令 dsh.cmd 或 dsh.exe。')
    if any(c in cli or c in str(HERE) for c in '"\n\r&|<>%!^'):
        raise ValueError('命令路径含特殊字符，请改用 README 中的手动安装方法。')
    return [cli,'plugin','--profile',profile]+{'add':['add',str(HERE)],'remove':['remove',PKG],'list':['list']}[action]
def main():
    root=tk.Tk()
    root.title('TaskDesk 插件管理')
    root.option_add('*Font',('Microsoft YaHei UI',10))
    root.configure(bg='#F5F8FA',padx=20,pady=18)
    def label(text,bold=False):
        tk.Label(root,text=text,bg='#F5F8FA',fg='#16314A',font=('Microsoft YaHei UI',14 if bold else 10,'bold' if bold else 'normal'),
                 justify='left',anchor='w',wraplength=610).pack(fill='x',pady=5)
    label('将对话识别接入 DeepSeek Harness',True)
    label('先运行过一次 DSH，再完全退出要修改的桌面版或终端会话。每个配置单独安装。请将解压目录保留在固定位置。')
    label('1   选择 DSH 命令')
    line=tk.Frame(root,bg='#F5F8FA')
    line.pack(fill='x')
    exe=tk.StringVar(value=shutil.which('dsh.cmd') or shutil.which('dsh.exe') or '')
    def choose():
        f=filedialog.askopenfilename(title='请选择 dsh.cmd 或 dsh.exe',filetypes=[('DSH','dsh.cmd dsh.exe dsh.bat'),('所有文件','*.*')])
        if f:exe.set(f)
    ttk.Button(line,text='浏览',command=choose).pack(side='right',padx=(8,0))
    ttk.Entry(line,textvariable=exe,width=65).pack(fill='x',expand=True,ipady=4)
    label('没有自动找到时，请在桌面版安装目录中选择 resources/runtime/cli/bin/dsh.cmd。')
    label('2   选择你正在使用的配置名')
    profile=tk.StringVar(value='desktop')
    ttk.Combobox(root,textvariable=profile,values=['desktop','web','tui','headless']).pack(fill='x',ipady=4)
    label('桌面版用 desktop。终端运行 dsh web 用 web。其他情况请填写启动命令中实际使用的配置名。')
    label('安装后，此配置下的新对话会按本地规则提取待办，命中的原句将明文保存在用户目录 .taskdesk-dsh/data 中。可在看板暂停或调整规则。')
    note=tk.StringVar(value='已就绪。操作详情会显示在旁边的终端窗口。')
    def run(action):
        try:
            args=command(exe.get().strip(),profile.get().strip(),action)
            if action!='list' and not messagebox.askokcancel('核对命令',subprocess.list2cmdline(args)+'\n\n仅变更所选 DSH 配置的插件。任务数据保留。'):return
            print(subprocess.list2cmdline(args),flush=True)
            process=subprocess.Popen(args,cwd=HERE,shell=False)
            for b in buttons:b.configure(state='disabled')
            note.set('命令执行中，请查看终端窗口。如需交互，请在终端内完成。')
            def poll():
                code=process.poll()
                if code is None:
                    root.after(400,poll)
                    return
                for b in buttons:b.configure(state='normal')
                if code==0:
                    note.set('命令已成功。'+('请在终端查看插件列表。' if action=='list' else '请重新启动对应的 DSH 配置。'))
                else:note.set(f'命令退出码 {code}。请检查终端报错、配置名和 DSH 版本。')
            poll()
        except (ValueError,OSError) as exc:messagebox.showerror('命令未执行',str(exc))
    row=tk.Frame(root,bg='#F5F8FA')
    row.pack(fill='x',pady=12)
    buttons=[]
    for action,title in [('add','安装插件'),('list','查看插件列表'),('remove','卸载插件')]:
        b=ttk.Button(row,text=title,command=lambda a=action:run(a))
        b.pack(side='left',padx=(0,12))
        buttons.append(b)
    tk.Label(root,textvariable=note,fg='#096C62',bg='#F5F8FA',wraplength=600,justify='left').pack(anchor='w')
    root.mainloop()
if __name__=='__main__':main()
