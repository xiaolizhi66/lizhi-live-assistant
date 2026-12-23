# 荔枝直播助手

给使用 **Windows 版抖音直播伴侣** 的主播。连接直播间后，助手可以念出进场欢迎、礼物感谢和关注感谢，也可以用你写好的话术回应弹幕。直播间需要联网，语音在本机合成，无需填写语音服务密钥。

**[下载 Windows x64 安装程序](https://github.com/xiaolizhi66/lizhi-live-assistant/releases/download/v1.0.0/LizhiLiveAssistant-Setup-x64.exe)**　·　[查看 v1.0.0 全部文件](https://github.com/xiaolizhi66/lizhi-live-assistant/releases/tag/v1.0.0)　·　[试听夜澜谢礼](docs/yelan-gift.wav)　·　[反馈问题](https://github.com/xiaolizhi66/lizhi-live-assistant/issues)

由[荔枝（xiaolizhi66）](https://github.com/xiaolizhi66)独立开发，与抖音官方无隶属关系。**二次开发须保留来源**，分发时请保留 [LICENSE](LICENSE) 中的完整版权及许可声明，详见[二次开发与来源标注](#二次开发与来源标注)。

[下载安装](#下载安装) · [第一次开播](#第一次开播) · [自定义话术](#自定义话术) · [选择音色](#选择音色) · [常见问题](#常见问题) · [数据与隐私](#数据与隐私) · [构建与验证](#构建与验证)

![荔枝直播助手控制台，左侧设置六类自动播报，右侧选择声音和快捷互动](docs/dashboard.png)

## 下载安装

需要 Windows 10 或 11 的 64 位系统和 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)。第一次用，可以先装主程序，听过效果后再决定是否加装 AI 女声。

| 想使用的音色 | 需要下载 | 运行条件 |
| --- | --- | --- |
| 30 款自然音色，含 24 个女声和 6 个男声 | [安装程序](https://github.com/xiaolizhi66/lizhi-live-assistant/releases/download/v1.0.0/LizhiLiveAssistant-Setup-x64.exe)，约 382 MB | 无需独立显卡 |
| 自然音色和额外 6 款 AI 情感女声 | 同一个安装程序，加下方 4 个 ZIP，共额外约 6.73 GB | 支持 CUDA 的 NVIDIA 显卡和兼容驱动 |

### 只安装主程序

双击 `LizhiLiveAssistant-Setup-x64.exe`，按向导操作。安装后从桌面或开始菜单打开「荔枝直播助手」，点「试听音色」即可试用。GitHub 自动生成的 `Source code` 压缩包供开发者使用，里面没有安装程序。

### 同时安装 AI 情感女声

从同一版本下载下面 **全部 4 个分卷**，保留原文件名。不要解压、拼接或把分卷放进子文件夹。下载文件和完整安装目录保存在同一个盘时，建议先留出 16 GB 空间。

[分卷 1 · 1.83 GB](https://github.com/xiaolizhi66/lizhi-live-assistant/releases/download/v1.0.0/LizhiVoice-1of4.zip)　·　[分卷 2 · 1.63 GB](https://github.com/xiaolizhi66/lizhi-live-assistant/releases/download/v1.0.0/LizhiVoice-2of4.zip)　·　[分卷 3 · 1.63 GB](https://github.com/xiaolizhi66/lizhi-live-assistant/releases/download/v1.0.0/LizhiVoice-3of4.zip)　·　[分卷 4 · 1.63 GB](https://github.com/xiaolizhi66/lizhi-live-assistant/releases/download/v1.0.0/LizhiVoice-4of4.zip)

```text
下载目录/
├── LizhiLiveAssistant-Setup-x64.exe    ← 只运行这个文件
├── LizhiVoice-1of4.zip
├── LizhiVoice-2of4.zip
├── LizhiVoice-3of4.zip
└── LizhiVoice-4of4.zip
```

1. 等 5 个文件都下载完，再打开 EXE。安装向导会自动识别分卷，默认选择「完整安装」。如果只看到精简安装，检查是否有文件被浏览器改成了带 `(1)` 的名字。
2. 点击安装，向导会逐卷校验并解压。模型和 Python 环境已包含在内。**安装程序只读取本地文件**，缺卷时请补齐后重新打开。
3. 启动助手，在「声音设置」里选择「情感女声 · 本地 AI」下的一个音色。等到「已就绪」，点「礼物感谢」旁的喇叭，检查能否合成一条新话术。

**补装或更新**时，右键 Windows 托盘图标，选择「退出荔枝直播助手」。把同一版本的安装文件放好，再次运行 EXE 并选原安装目录。已有 `Shengban-Voice-Windows-x64.zip` 的用户可以沿用原单包，安装向导会优先读取它。确认正常使用后可以移走下载的 ZIP，保留安装目录里的 `Shengban-Voice` 文件夹。

<details>
<summary>如何检查下载有没有损坏？</summary>

从同一版本下载 [SHA256SUMS.txt](https://github.com/xiaolizhi66/lizhi-live-assistant/releases/download/v1.0.0/SHA256SUMS.txt)。在下载目录打开 PowerShell，运行下面的命令，逐个对照文件名和 SHA-256 值。只下载主程序时，核对 EXE 即可。

```powershell
Get-ChildItem -File -Path .\LizhiLiveAssistant-Setup-x64.exe, .\LizhiVoice-*of4.zip |
    Get-FileHash -Algorithm SHA256 |
    Format-List Path, Hash
```

此版本的 EXE 未做 Windows 代码签名，请核对来源和校验值。哈希值大小写不影响比较。若有差异，请从同一版本重新下载对应文件，校验通过后再安装。

</details>

## 第一次开播

### 先确认直播伴侣能收到声音

1. 戴上耳机，在助手里点「试听音色」。再点一次「快捷互动 → 欢迎大家」，确认能听到一整句。这两步都可以在未连接直播间时完成。
2. 打开抖音直播伴侣的音频设置，让扬声器采集助手正在播放的输出设备。再点一次「欢迎大家」，观察直播伴侣的扬声器音量条是否随之跳动。
3. 先录一小段，回放检查人声、音乐和助手的音量。如果声卡已经混入了电脑声音，避免再采集同一路声音。采集整个桌面音频时，其他应用的通知也可能被录进去。

### 再连接房间

1. 开播后，在电脑浏览器里打开自己的直播间，复制 `https://live.douyin.com/房间号` 或只复制数字部分。手机分享的短链接请先在浏览器中打开。
2. 粘贴到控制台并点「连接直播间」。点「查看直播间」进入内嵌的静音网页，按页面需要完成登录或验证，确认聊天区和送礼信息可见。
3. 点「返回控制台」，请朋友发送「你好」。默认开启的关键词互动会回复一条预设话术。检查顶部是否出现「已收到互动」，再到「播报记录」确认结果。
4. 确认声音和连接都正常后，可以最小化或点右上角的 **×**。助手会留在系统托盘继续播报。双击托盘图标或再次打开快捷方式可恢复窗口。

| 想做什么 | 怎么操作 |
| --- | --- |
| 立刻打断当前语音并清空队列 | 点底部「停止播报」，后续新互动仍可触发 |
| 临时只用手动播报 | 关闭「自动播报」总开关，保留快捷互动 |
| 只停某一类消息 | 关掉该行右侧的开关 |
| 停止接收直播间通知 | 点「断开连接」 |
| 彻底退出并释放语音进程 | 点任务栏右下角的 ∧，右键助手图标，选择「退出荔枝直播助手」 |

## 自定义话术

打开「话术管理」，选择「自动播报」或「快捷互动」，点对应行的铅笔。**每行一句，每句最多 100 字**。空行和完全重复的句子会在保存时去掉。每组默认有 8 句，按随机顺序用完一轮再打乱。有多句时，上轮最后一句和下轮第一句也会错开。只保留一句就会固定播报。

| 场景 | 初始开关 | 同昵称默认间隔 | 可直接使用的话术 |
| --- | --- | ---: | --- |
| 进场欢迎 | 开 | 30 秒 | `{昵称}，你来啦！今天想聊点什么？` |
| 礼物感谢 | 开 | 0 秒，连击另行合并 | `谢谢{昵称}送来的{数量}个{礼物}！` |
| 关注感谢 | 开 | 30 秒 | `谢谢{昵称}的关注，咱们下次开播见！` |
| 点赞感谢 | 关 | 60 秒 | `{昵称}，看到你的小心心啦！` |
| 弹幕朗读 | 关 | 10 秒 | `{昵称}说，{弹幕}` |
| 关键词互动 | 开 | 20 秒 | `我在呢，{昵称}，欢迎来聊天！` |

例如，把下面三行一起粘贴到「礼物感谢」。有人送出 3 个小心心时，助手会从中选一句，把 `{数量}` 换成 3，把 `{礼物}` 换成小心心。

```text
哇，{昵称}，谢谢你送来的{数量}个{礼物}！
{昵称}，你的{礼物}收到啦，给你比个心。
谢谢{昵称}！这{数量}个{礼物}让我开心了好一会儿。
```

- **只想回应问候**时，保持「弹幕朗读」关闭，在「关键词互动」填入 `你好，在吗，晚上好`。弹幕包含其中任意一个词就会触发。即使两项都打开，匹配时也只走关键词回复。
- **想听某一句**时，把光标放在那一行，点「试听本句」。控制台每行的小喇叭会随机试听该组话术。正在开播时，试听也可能传到直播间。
- **想手动带动气氛**时，点「欢迎大家」「感谢支持」「求个关注」或「活跃气氛」。这四组各自保存话术，每点击一次播一句，无需连接房间。

## 选择音色

**随机的是话术，音色始终由你选择。** 更换音色时，已经出声的一句会播完，待播内容使用新的设置。想让欢迎和谢礼听起来更一致，可以把「情感」固定为「温柔」「欢快」或「原声」。

| 音色组 | 适合怎样试 | 试听文件 |
| --- | --- | --- |
| 自然音色 | 先用「晚晴」试轻柔聊天，用「云岚」比较不同语气 | 云岚 [欢快](docs/yunlan-bright.wav) / [温柔](docs/yunlan-warm.wav)、[桃桃](docs/taotao.wav)、[糯米](docs/nuomi.wav) |
| 情感女声 · 本地 AI | 先选「夜澜」，设为「温柔」和 1.0×，再试自己的谢礼话术 | 夜澜 [进场欢迎](docs/yelan-join.wav) / [礼物感谢](docs/yelan-gift.wav) / [感谢支持](docs/yelan-thanks.wav) |
| 系统备用 | 使用 Windows 已安装的中文语音，仅支持原声 | 在本机选择后试听 |

![夜澜的声音设置，已开启低显存模式](docs/yelan.png)

AI 包包含 **夜澜 · 微醺御姐、绮月 · 磁性御姐、晚棠 · 慵懒轻语、知意 · 俏皮甜御、清荷 · 耳畔柔声、星妍 · 明媚笑音**。六款音色共用一个本地模型。

- **自动情感**。自然音色会按场景选择语气，例如欢迎用欢快，谢礼用温柔，弹幕用原声。AI 情感女声在自动模式下沿用当前音色的欢快试听样音。手动选择一档后，按该档样音合成。
- **低显存**。默认开启。合成后清理临时显存，空闲 60 秒后把主要权重转到内存，下一句会自动唤醒。待机仍会占用少量显存。两种模式使用相同的模型、精度和参考音频。切换到自然音色或退出助手可结束 AI 语音进程。
- **响应速度**。AI 女声在 1.0× 下对进场、礼物和关注边合成边播放。其他语速先合成整句。开播前建议点场景旁的小喇叭试播一次，单点「试听音色」会播放样音，无法检验模型是否已唤醒。首次加载、礼物连击、待播队列和显卡负载都会影响延迟。

## 常见问题

**先看「播报记录」，再决定检查哪一环。** 可以先点一次「欢迎大家」做对照。手动播报正常，说明本机播放通路基本可用。

| 现象 | 建议按顺序检查 |
| --- | --- |
| 直播间有人进来，助手没有记录 | 检查总开关、进场开关和同昵称间隔。点「查看直播间」，确认开播状态、登录和聊天区。网页长时间没更新时，断开后重新连接。 |
| 直播间有送礼动画，但没有谢礼 | 检查内嵌网页的聊天区或底部是否出现送礼文字。礼物名称识别不到时会用「礼物」代替。连续送出同款礼物时会先合并数量，谢礼会优先排在普通欢迎前面。 |
| 有新增粉丝，却没有关注播报 | 确认「关注感谢」已开启。助手还会尝试识别当前网页收到的新增关注消息。如果网页没有收到对应通知，助手无法只凭粉丝数变化确认是谁关注。 |
| 人多时有些消息没念 | 相同通知短时间内会去重，单个昵称还受场景间隔限制。待播队列最多 12 条，可先关闭完整弹幕朗读和点赞感谢，给欢迎和谢礼留位置。 |
| 有记录但本机没声音 | 看记录里的播放结果，检查助手音量、Windows 音量合成器和输出设备。换一款自然音色，再用场景旁的喇叭试播。 |
| 自己听得见，观众听不见 | 在直播伴侣里确认扬声器音量条会随助手声音跳动，检查是否静音、采集设备是否选对，再录一小段回放。 |
| 录制有回声、杂音或破音 | 未开播时戴耳机试听，对比直播伴侣的录制。只有录制异常时，检查声卡和桌面音频是否重复采集，音量条是否持续触顶。 |
| 找不到 AI 女声或显示「加载失败」 | 检查四个分卷是否完整、安装时是否选了「完整安装」、显卡与驱动是否支持 CUDA。安装目录下 `Shengban` 和 `Shengban-Voice` 应该在同一层。 |
| 点了 × 仍在播报 | × 会收起到托盘。只想停自动互动就关总开关，结束进程请用托盘菜单退出。 |

仍然无法解决时，可以[提交 Issue](https://github.com/xiaolizhi66/lizhi-live-assistant/issues)。请写明软件版本、Windows 版本、音色、语速、是否开启低显存、操作步骤和播报记录显示的结果。涉及 AI 女声时可补充显卡型号。截图请遮住个人账号、观众昵称、房间号和登录信息。

## 数据与隐私

- 助手在内嵌网页读取互动，在本机合成并播放声音。无需手动粘贴 Cookie。程序不会代发弹幕、点赞或送礼。连接和登录会访问抖音网页。
- 音色、话术、开关和上次的房间号保存在本机。WebView2 用户数据目录为 `%LOCALAPPDATA%\Shengban\WebView`，可能包含登录状态。卸载会保留该目录，请勿将其随源码或问题报告上传。
- 「播报记录」保留本次运行最近 100 条，退出程序后清空。朗读前会过滤链接和部分特殊字符，仍可能读出不合适的内容。希望只念预设话术时，建议保持「弹幕朗读」关闭。
- 识别受网页布局、登录状态、平台下发范围和网络影响。礼物数量来自网页消息，只用于互动，结算请以平台数据为准。更多操作见[随软件提供的使用说明](docs/guide.txt)。

---

## 开发与维护

源代码包含桌面端、前端、离线语音脚本、合成样音和测试。构建缓存、二进制安装包、模型、Python 运行环境和个人配置均未提交。`Shengban` 是程序沿用的内部目录名，界面名为「荔枝直播助手」。

### 代码目录

一条礼物消息从网页到扬声器会经过以下步骤，定位漏播时可以从前往后检查。

1. `src/live/reader.js` 观察当前房间新显示的消息，`src/live/messages.js` 解析昵称、礼物和数量。
2. `src/core/rules.js` 过滤重复事件，合并同一观众的同款礼物。`src/core/phrases.js` 为当前场景选句。
3. `src/core/player.js` 将谢礼排到普通互动之前。当前语音播完，再播放下一条。
4. `src/desktop/Speech.cs` 把话术交给选定的语音引擎。前端播放合成结果，并在「播报记录」写入结果。

<details>
<summary>展开完整模块索引</summary>

| 路径 | 职责 |
| --- | --- |
| `src/desktop/Program.cs` | Windows 窗口、单实例控制、控制台与本机功能的消息通道 |
| `src/desktop/Tray.cs` | 托盘图标、关闭时隐藏、恢复窗口和彻底退出 |
| `src/desktop/RoomView.cs` | 内嵌的静音直播间、房间地址检查、转交网页通知 |
| `src/desktop/Speech.cs` | 选择语音引擎，读取预览音频，调用 Windows 系统备用音色 |
| `src/desktop/VoiceActor.cs` | 管理情感女声的本地进程、加载状态、串行合成和退出清理 |
| `src/voice/` | 本地情感女声清单、离线合成脚本、参考语音和试听音频 |
| `src/voice/low_vram.py`、`weight_store.py` | 在内存中查找文字向量，空闲时释放主要权重的显存，唤醒时恢复权重 |
| `src/voice/live_audio.py`、`src/core/pcm.js` | 保留整句上下文，分段解码并按同一音频时钟播放 24 kHz 单声道 PCM |
| `src/desktop/VoiceCatalog.cs` | 音色编号、风格分组、语气对应的模型位置和试听文件名 |
| `src/desktop/NeuralSpeech.cs` | 模型加载、语气节奏、离线合成与 WAV 编码 |
| `src/desktop/SpeechAudio.cs` | 离线人声低频清理、窄带抑噪、音量控制和首尾淡化 |
| `src/desktop/previews/` | 24 个女声和 6 个男声的原声、欢快和温柔试听片段 |
| `src/live/reader.js` | 在直播间网页中观察新增的聊天行和底部通知 |
| `src/live/follows.js` | 从当前房间网页收到的互动消息中补充识别关注 |
| `src/live/messages.js` | 解析房间号和互动类型，区分弹幕、进场、关注、点赞和送礼 |
| `src/core/scenes.js` | 场景、自动语气、默认开关、冷却时间与初始话术 |
| `src/core/phrases.js` | 话术分行去重、分组随机抽取和跨轮防重复 |
| `src/core/rules.js` | 消息去重、连击归并、关键词匹配及话术变量替换 |
| `src/core/player.js` | 播放队列、优先级、语速音量和停止控制 |
| `src/ui/` | 控制台、房间状态、编辑弹窗、播放记录、样式与图标 |
| `tests/` | 消息和规则单测、Windows 语音合成测试、桌面交互测试 |
| `scripts/build.ps1` | 准备依赖、编译、测试和打包 |
| `scripts/installer.iss` | 中文安装向导、可选情感语音包、桌面和开始菜单快捷方式、卸载 |
| `scripts/voices.ps1` | 下载并校验语音模型与 Windows x64 推理依赖 |
| `scripts/VoicePack.cs` | 构建时生成 30 个音色对应的 90 组语音参数 |
| `docs/` | 给主播的操作指南和控制台预览 |
| `dist/` | 本地构建产物，已从 Git 排除 |

</details>

### 构建与验证

在 Windows x64 上安装 Git，打开 PowerShell，获取源码。如果已经下载了源码，直接进入包含 `scripts` 的项目根目录。

```powershell
git clone https://github.com/xiaolizhi66/lizhi-live-assistant.git
Set-Location lizhi-live-assistant
```

主程序使用系统自带的 .NET Framework 4.x 编译器。首次构建会从 NuGet 下载指定版本的 WebView2 SDK 和 Windows SDK Contracts 并校验 SHA-256，缓存位于 `.cache/`。界面自带 Phosphor Icons 2.1.2 字体及许可。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1
```

构建完成后运行 `dist\Shengban\Shengban.exe`。便携版压缩包位于 `dist\Shengban-Windows-x64.zip`。在另一台电脑上使用时需解压整个包，保留同目录下的文件。

首次构建还会下载 [Kokoro v1.1 中文模型](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 的 [sherpa-onnx 非量化版本](https://k2-fsa.github.io/sherpa/onnx/tts/pretrained_models/kokoro.html) 和 NuGet 的 sherpa-onnx 1.13.8 运行库。发布目录包含完整模型，无需联网合成。自然音色在合成时调整语速，按模型原生的 24 kHz 输出单声道 PCM WAV。执行完整测试需要 Node.js 24 和 WebView2 运行时。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 -Test
```

默认测试使用本地模拟通知和独立的 WebView2 测试目录，桌面测试静音，不连接真实直播间。测试覆盖内嵌网页切换、首次播报前最小化、收起到托盘后的进场、谢礼和关注播放、恢复窗口、断开连接及从托盘退出。测试截图保存在 `.cache/desktop/dashboard.png`。只跑规则测试可执行 `node --test tests/core.test.mjs`。

### 打包 Windows 安装程序

主程序构建通过后，可用 [Inno Setup 7](https://jrsoftware.org/isdl.php) 打开并编译 `scripts/installer.iss`，生成 `dist\荔枝直播助手-安装.exe`。若已将编译器加入 PATH，可直接执行以下命令。

```powershell
ISCC.exe scripts\installer.iss
```

发布页将生成的 EXE 命名为 `LizhiLiveAssistant-Setup-x64.exe`。EXE 自带主程序和 30 款自然音色，安装范围为当前 Windows 用户，不添加开机启动项。

语音分卷各自是完整的 ZIP，保存 `Shengban-Voice/` 下互不重叠的文件。向导会按 SHA-256 校验并分别解压到同一个安装目录。手动拼接分卷会损坏归档。重新打包时需同步更新 `scripts/installer.iss` 每一卷的 `Hash` 和解压字节总数 `ExternalSize`，并核对以下情况。

| 安装程序所在目录 | 预期行为 |
| --- | --- |
| 只有 EXE | 可安装主程序和基础音色 |
| EXE 和部分分卷 | 提示缺失文件，可选择只装主程序或退出后补齐 |
| EXE 和全部 4 卷 | 默认完整安装，也可手动选精简安装 |
| EXE 和原版单包 | 优先校验并使用单包，避免重复解压 |

## 二次开发与来源标注

项目原创代码采用 [MIT 许可证](LICENSE)，允许修改和商用。发布二次开发版本时，请随源码保留完整的许可文件，发布可执行程序时也要随包提供。默认构建脚本会将许可文件复制到 `licenses/LizhiLiveAssistant.txt`。

建议在衍生项目的 README 或软件「关于」页同时注明来源，方便使用者找到上游。可直接使用下方文字。

> 本软件基于荔枝（xiaolizhi66）开发的[荔枝直播助手](https://github.com/xiaolizhi66/lizhi-live-assistant)二次开发，原项目采用 MIT 许可证。

## 第三方组件

第三方代码、字体、模型、词典及运行库按各自的许可分发。

- 图标使用 [Phosphor Icons](src/ui/icons/LICENSE)，仓库保留其原始许可。
- 语音引擎、模型和词典的来源见[语音组件说明](src/desktop/licenses/speech.txt)及 [ONNX Runtime 许可](src/desktop/licenses/onnxruntime.txt)。构建时会复制模型包及 WebView2 SDK 随附的许可文件。
- `src/desktop/previews/`、`src/voice/` 和 `docs/` 中的 WAV 文件是合成样音。模型来源和用途见[音色和情感](#音色和情感)。分发打包程序或另行提供模型时，请单独核对所含组件及模型的许可要求。

## 接入边界

输入房间号连接后，助手在主窗口内加载对应的抖音网页。点击「查看直播间」显示该页，返回控制台或切换页面时，直播间继续在后台接收新通知。是否显示消息取决于直播间、登录状态和网页布局。网页更改时先检查 `src/live/reader.js` 的选择器，再为 `src/live/messages.js` 增加对应格式的测试。礼物数量根据页面文字推断，不能用作礼物结算依据。

关注还会在本机从当前网页已有的直播消息连接里识别。只转交新增关注的昵称和通知，不另建连接，不保存原始数据帧。解析参考[公开消息结构](https://github.com/saermart/DouyinLiveWebFetcher/blob/main/protobuf/douyin.proto)和[互动动作说明](https://github.com/opedium/douyin-live-proto/blob/master/docs/complete_payload_reference.md)。如果平台未提供通知或更改格式，无法据此确认关注人。桌面端计时确认礼物数量，队列空闲且本地情感女声能提前合成时先等 500 毫秒，连击更新后等 1100 毫秒。

主页设置由 WebView2 的本机存储保存，浏览器配置目录位于 `%LOCALAPPDATA%\Shengban\WebView`。首次读取旧设置时，各组保留原话术并补入七句默认文案，以后保存到 `settings-v2`。每组每轮随机抽取且不重复，冷却期间跳过的事件不消耗话术。系统备用组只列出已安装的中文音色。程序不需要粘贴 Cookie，不会自动发送弹幕。

## 音色和情感

六款本地情感女声的原始样音由 [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) 生成，每款三段。本机用 [Qwen3-TTS 0.6B Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base) 和 [faster-qwen3-tts](https://github.com/andimarafioti/faster-qwen3-tts) 合成新话术。脚本通过标准输入输出接收音色、语气、话术，返回 WAV 或 PCM 片段，使用离线模式，不启动网络服务。实时合成直接参考当前的试听文件。「自动」始终沿用欢快试听样音，手动选择时使用对应档位的试听样音。

启动时先预热所选音色，不播放预热语音。情感女声在 1.0× 时对进场、谢礼和关注使用流式播放，保留一个编码帧作为衔接上下文，逐段平滑调节增益，波形与整句归一化的 WAV 会有细微差异。其他语速走整句播放以保持音调。评估延迟时需要从网页收到事件算到首个有效声音样本，另行记录加载、排队、连击和显卡繁忙情况。

主程序构建包含脚本和试听。独立的 `dist/Shengban-Voice/` 里放置 `runtime/python.exe` 及其依赖和 `model/` 下的模型文件。它与 `dist/Shengban/` 同级。六款情感女声共用一个 GPU 进程。切换到其他音色组或退出时结束该进程。系统备用和情感女声用播放器调整语速，Kokoro 直接按设定语速合成。

可选语音环境使用 Python 3.11。已测试的主要依赖为 `torch 2.11.0+cu128`、`transformers 4.57.3`、`qwen-tts 0.1.1`、`faster-qwen3-tts 0.3.2`、`numpy 2.2.6` 和 `soundfile 0.13.1`。将 Qwen3-TTS 0.6B Base 模型及其 `speech_tokenizer` 子目录放在 `model/` 下。主程序构建脚本不会下载可选环境。开发时可以将[同一版本的四个分卷](#同时安装-ai-情感女声)分别解压到 `dist/`，得到以下结构。

```text
dist/
├── Shengban/
│   └── Shengban.exe
└── Shengban-Voice/
    ├── runtime/python.exe
    └── model/
        ├── model.safetensors
        └── speech_tokenizer/model.safetensors
```

本地情感女声默认启用低显存模式。启动参数 `--low-vram` 保留原模型的 BF16 精度、采样设置和参考音频，把文字查表放在 CPU 上。每句合成后释放空闲缓存，60 秒没有新请求时释放大块权重的显存。支持 CUDA 虚拟内存的驱动会保留地址和 CUDA 图，唤醒时从系统内存恢复权重。其他驱动沿用原来的权重迁移和图重建流程。关闭开关可恢复常驻 GPU 的原模式。低显存模块按随包的 faster-qwen3-tts 0.3.2 实现，更新引擎后需复测待机唤醒和两种模式的 WAV 一致性。

选择便携版时，将 `dist/Shengban-Windows-x64.zip` 和 `dist/Shengban-Voice-Windows-x64.zip` 解压到同一个目录。主程序的构建脚本只重建第一个包。已安装独立语音包且显存空闲时，可执行 `dist\Shengban-Voice\runtime\python.exe -I tests\voice_actor_smoke.py` 检查情感女声试听和实时合成，不播放声音。

界面使用 [Kokoro v1.1 中文音色编号](https://k2-fsa.github.io/sherpa/onnx/tts/all/Chinese-English/kokoro-multi-lang-v1_1.html) 保存偏好，中文名和风格按试听效果标注。构建时从原始 `voices.bin` 读取参数，保留每行前 128 个音色参数，根据[模型的韵律预测部分](https://github.com/hexgrad/kokoro/blob/main/kokoro/model.py)调整后 128 个参数。欢快和温柔采用不同的韵律偏移、语速及停顿。原声保持原始参数。「自动」按场景选用上述语气，不分析弹幕中的情绪。

更换音色、试听话术或韵律参数后，在独立测试目录生成试听，再构建发布包。程序运行期间不要覆盖其所在目录。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 -Test
.cache\desktop\VoiceSmoke.exe --samples
Copy-Item .cache/desktop/previews/* -Destination src/desktop/previews -Recurse -Force
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 -Test
```
