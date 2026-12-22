# TaskDesk for DeepSeek Harness

从 DSH 新对话中找出需要跟进的事。插件在本地识别个人承诺、交付日期和协作催办，把命中的原句放入待确认清单。Windows 看板支持批量确认、修改、忽略和提醒。正式任务需要本人确认。

例如在 DSH 里说“明天上午十点找小王要测试日志，周五前交付”。看板会建议把小王列为负责人，明天 10:00 跟进，周五截止。

## 安装插件与看板

需要支持插件的 DeepSeek Harness。Windows 看板使用带有 tkinter 的 Python 3.9 或更高版本。请先运行 DSH 一次，再完全退出对应的桌面版或终端程序。每个配置只需安装一次，下面两种安装方式任选其一。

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

建议在包地址末尾添加 `#完整提交哈希` 以固定已审查的版本。插件以可直接加载的 JavaScript 分发，无构建脚本。此命令只安装 DSH 插件。另从本仓库下载或克隆完整代码来运行看板，无需再次安装插件。

## 使用与验收

1. 重启 DSH。在仓库目录双击“启动看板.cmd”，或执行 `python -X utf8 desk.py`。
2. 在 DSH 输入“调用 taskdesk_status 检查插件状态”。检查返回值中的 enabled 及 errors。状态工具只返回统计，不回传任务正文。
3. 单独发一条“明天上午十点找小王要测试日志，周五前交付”。等几秒，在看板点“待确认”，核对两种日期。可编辑、入库或忽略测试项。
4. 对复杂讨论，可要求 DSH “用 taskdesk_propose 从这次对话里整理尚未完成的事项，加入候选”。该操作使用现有 DSH 模型，需本人审核。
5. 按 Ctrl+Alt+J 可以补记对话外的任务。看板窗口内用 Ctrl+L。输入“@小王 明天10:00 要日志”可立即设置跟进。导出时可把当前列表复制到空白 Excel 模板的 A2。

## 识别范围与提醒

- 默认只识别安装此插件的配置下新发出的用户文字，匹配本地规则，不扫描旧会话、邮件或其他应用。助手回复里的待办清单、额外关键词均可在“识别设置”中启用。
- 规则可能漏识别或误判。建议一项任务写成一句。超长内容、部分问句及否定句会跳过。相同原句按本机自然日去重，近义改写可能产生额外候选。日期按工作电脑时间计算，截止列只保存日期。
- 周一到周五 11:30 和 17:20，有待确认项时提示集中审核。每天检查跟进时刻和到期事项，周一至周五 17:30 汇总今日未结。保持电脑唤醒、看板运行或最小化。不会自动发消息给同事。

## 数据与升级

运行目录和任务数据分开。Windows 默认数据路径为 `%USERPROFILE%\.taskdesk-dsh\data`。也可以为 DSH 和看板同时设置同一个绝对目录 `TASKDESK_DATA_DIR`。多配置默认共用队列。候选原句、任务、历史和配置在本机明文保存。请用仅本人可访问的目录，不要把实际数据上传到仓库。

要跳过一条消息，以 `#不记录 ` 开头。要全面暂停，在看板关闭识别。该设置只限制此插件，DSH 本身仍按其配置处理消息。敏感词过滤不能保证捕获所有机密内容。

从旧的解压版迁移时，先退出旧看板和 DSH，备份原有 data，移除旧插件链接。仅当新数据目录不存在时，再将原 data 复制到上述位置。请勿覆盖新数据。原看板目录内的数据库不能自动迁移。

若用 Git 克隆安装，退出 DSH 后在项目目录执行 `git pull --ff-only` 再重新启动。ZIP 用户可解压新版本后用安装窗口重新添加。卸载可使用安装窗口，或在桌面版自带的命令目录执行 `.\dsh.cmd plugin --profile desktop remove dsh-taskdesk`。Web 版执行 `dsh plugin --profile web remove dsh-taskdesk`。卸载只移除插件，保留个人数据。

## 测试与扩展

`python -X utf8 -B verify.py` 在临时副本中验证本地队列和看板。有独立 Node.js 18 或更高版本时还会模拟 DSH 事件与工具注册。此测试不能替代真实 DSH 加载验收。有关自定义规则，请参阅[扩展说明](扩展说明.md)。

参考 [DSH 插件打包与安装](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.zh.md) 和[桌面版命令](https://github.com/deepseek-ai/deepseek-harness/blob/master/apps/desktop/README.zh.md)。
