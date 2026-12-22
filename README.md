# TaskDesk for DeepSeek Harness

**1.2.1 · DSH 内置界面**　在 DeepSeek Harness 左侧打开「任务台」，即可审核新对话里识别出的待办。侧栏数字显示未处理的候选数量。审核和任务管理都在 DSH 内完成，无需单独启动 Python 看板。

例如在 DSH 里说“明天上午十点找小王要测试日志，周五前交付”。看板会建议把小王列为负责人，明天 10:00 跟进，周五截止。

## 直接在 DSH 安装

1. 在 DSH 侧栏打开「插件」→「添加插件」。在安装框粘贴 `github:LiuYuchen7/gpt_release`，选择安装并启用。也可以[下载 1.2.1 插件包](https://raw.githubusercontent.com/LiuYuchen7/gpt_release/main/dist/dsh-taskdesk-1.2.1.tgz)，将文件保存在工作电脑上，粘贴本地文件的绝对路径，无需解压。
2. 重启 DSH，单击左侧「任务台」。若入口被折叠，可在「更多」里找，或前往插件详情选择「打开任务台」。
3. 在 DSH 中单独发送「明天上午十点找小王要测试日志，周五前交付」。打开「待确认」，检查下次跟进和截止日期，点「确认入库」或「忽略」。单条编辑支持 Ctrl + Enter。批量操作按原始内容处理。

**升级旧版**　使用远程来源安装的用户可在插件页移除旧的 `dsh-taskdesk`，再按上面的方法添加新版。保留个人数据目录。使用本地 Git 链接时，请在退出 DSH 后更新项目并重启。无需在同一个配置上重复安装。

### 任务台能做什么

| 位置 | 操作 |
| --- | --- |
| 待确认 | 查看命中原因和原句，修改任务、负责人、状态、跟进时间、截止日期和进展。勾选后能批量确认或忽略，单次最多 100 条。 |
| 今日跟进 | 查看截至今天已到跟进日或截止日的未结任务，过期任务标红。 |
| 全部未结、已归档 | 按名称、负责人或关键词查找，记录进展、标记完成、取消或重新打开。 |
| 识别设置 | 暂停自动识别，选择识别规则、助手清单和自定义词。 |

面板在可见时约每 12 秒刷新列表，侧栏数字约每 25 秒更新。也可手动刷新。候选保存前不会进入正式列表。新建任务会直接入库。两个窗口同时编辑时，较旧的版本不能覆盖较新的修改。

本插件按 DSH 0.3.0-rc.4 的客户端和 Connection 接口开发，需要支持客户端插件、所有者认证路由及内置 SQLite 的 Web 或桌面端运行时。只有 DSH 主机的所有者身份可访问任务数据。请在个人环境使用，多个配置默认共用同一用户的本地数据。如果缺少这些接口，可使用下方独立看板。

## 其他安装方式与可选的 Windows 看板

需要系统提醒、全局快捷键或 Excel 导出时，可另外启动带 tkinter 的 Python 3.9+ 看板。已经安装插件的用户只需下载完整项目并双击「启动看板.cmd」。使用以下命令安装前，请先运行 DSH 一次，再完全退出对应的桌面版或终端程序。

### 方式一，获取完整项目

可直接[下载完整 ZIP](https://github.com/LiuYuchen7/gpt_release/archive/refs/heads/main.zip)，解压到固定位置，双击“本地自检.cmd”，通过后双击“安装或卸载插件.cmd”。

已安装 Git 时，也可在工作电脑的 PowerShell 中执行下列命令。

```powershell
git clone https://github.com/LiuYuchen7/gpt_release.git dsh-taskdesk
Set-Location dsh-taskdesk
python -X utf8 -B verify.py
python -X utf8 setup_plugin.py
```

安装窗口中选定 DSH 命令与配置名，点击“安装插件”。桌面版选 `desktop`，运行 `dsh web` 的用户选 `web`。安装后请保留项目文件夹。

**桌面版**需要使用安装目录下的 `resources\runtime\cli\bin\dsh.cmd`，可用“浏览”手动选中。如果系统上还有 npm 安装的 dsh，请勿用它管理 desktop 配置。

### 方式二，从 GitHub 直接添加插件

选择与你的 DSH 配置对应的一条命令。GitHub 仓库名为 `gpt_release`，安装和卸载时显示的插件包名为 `dsh-taskdesk`。

```powershell
# 桌面版，在桌面版安装目录的 resources\runtime\cli\bin 文件夹中打开 PowerShell
.\dsh.cmd plugin --profile desktop add github:LiuYuchen7/gpt_release

# 终端启动 Web 版
dsh plugin --profile web add github:LiuYuchen7/gpt_release
```

建议在包地址末尾添加 `#完整提交哈希` 以固定已审查的版本。插件以可直接加载的 JavaScript 分发，无构建脚本。以上命令包含 DSH 内的任务台。独立 Windows 看板可按需下载。

## 使用与验收

1. 重启 DSH。若要使用独立看板，在仓库目录双击“启动看板.cmd”，或执行 `python -X utf8 desk.py`。
2. 在 DSH 输入“调用 taskdesk_status 检查插件状态”。检查返回值中的 enabled 及 errors。状态工具只返回统计，不回传任务正文。
3. 单独发一条“明天上午十点找小王要测试日志，周五前交付”。等几秒，在看板点“待确认”，核对两种日期。可编辑、入库或忽略测试项。
4. 对复杂讨论，可要求 DSH “用 taskdesk_propose 从这次对话里整理尚未完成的事项，加入候选”。该操作使用现有 DSH 模型，需本人审核。
5. 独立看板运行时，按 Ctrl+Alt+J 可以补记对话外的任务。看板窗口内用 Ctrl+L。输入“@小王 明天10:00 要日志”可立即设置跟进。导出时可把当前列表复制到空白 Excel 模板的 A2。

## 识别范围与提醒

- 默认只识别安装此插件的配置下新发出的用户文字，匹配本地规则，不扫描旧会话、邮件或其他应用。助手回复里的待办清单、额外关键词均可在“识别设置”中启用。
- 规则可能漏识别或误判。建议一项任务写成一句。超长内容、部分问句及否定句会跳过。相同原句按本机自然日去重，近义改写可能产生额外候选。日期按工作电脑时间计算，截止列只保存日期。
- 仅独立 Windows 看板提供定时提醒。周一到周五 11:30 和 17:20，有待确认项时提示集中审核。每天检查跟进时刻和到期事项，周一至周五 17:30 汇总今日未结。保持电脑唤醒、看板运行或最小化。不会自动发消息给同事。

## 数据与升级

运行目录和任务数据分开。Windows 默认数据路径为 `%USERPROFILE%\.taskdesk-dsh\data`。也可以为 DSH 和看板同时设置同一个绝对目录 `TASKDESK_DATA_DIR`。多配置默认共用队列。候选原句、任务、历史和配置在本机明文保存。请用仅本人可访问的目录，不要把实际数据上传到仓库。

要跳过一条消息，以 `#不记录 ` 开头。要全面暂停，在看板关闭识别。该设置只限制此插件，DSH 本身仍按其配置处理消息。敏感词过滤不能保证捕获所有机密内容。

从旧的解压版迁移时，先退出旧看板和 DSH，备份原有 data，移除旧插件链接。仅当新数据目录不存在时，再将原 data 复制到上述位置。请勿覆盖新数据。原看板目录内的数据库不能自动迁移。

若用 Git 克隆安装，退出 DSH 后在项目目录执行 `git pull --ff-only` 再重新启动。ZIP 用户可解压新版本后用安装窗口重新添加。卸载可使用安装窗口，或在桌面版自带的命令目录执行 `.\dsh.cmd plugin --profile desktop remove dsh-taskdesk`。Web 版执行 `dsh plugin --profile web remove dsh-taskdesk`。卸载只移除插件，保留个人数据。

## 测试与扩展

`python -X utf8 -B verify.py` 在临时副本中验证本地队列和看板。有独立 Node.js 18 或更高版本时还会模拟 DSH 事件与工具注册。此测试不能替代真实 DSH 加载验收。有关自定义规则，请参阅[扩展说明](扩展说明.md)。

参考 [DSH 插件打包与安装](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.zh.md) 和[桌面版命令](https://github.com/deepseek-ai/deepseek-harness/blob/master/apps/desktop/README.zh.md)。
