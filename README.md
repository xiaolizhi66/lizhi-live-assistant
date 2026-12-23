# 荔枝直播助手

配合抖音直播伴侣使用的 Windows x64 桌面工具。连接直播间后，可用本地合成的语音欢迎观众、感谢礼物和关注，也能朗读弹幕、回应关键词。本项目由[荔枝](https://github.com/xiaolizhi66)独立开发，与抖音官方无隶属关系。

> **二次开发须保留来源。** 分发包含本项目全部或实质性部分的源码、修改版或安装包时，必须保留 [LICENSE](LICENSE) 中的完整版权声明和许可声明，包括原作者、项目名和[原仓库地址](https://github.com/xiaolizhi66/lizhi-live-assistant)。

![荔枝直播助手控制台](docs/dashboard.png)

## 快速开始

1. 源码仓库包含应用代码、测试和合成试听样音。首次使用请按下方[构建与验证](#构建与验证)生成主程序。已有安装程序时，双击 `荔枝直播助手-安装.exe` 即可安装。
2. 打开助手，选择音色并试听，按[开播与音频设置说明](docs/guide.txt)检查直播伴侣的扬声器电平。
3. 填入开播页面的房间号或链接，点击「连接直播间」。在「话术管理」里每行写一句，同一场景的多句话术会随机轮播。

主程序提供 30 款自然音色。另有 6 款可选的[本地 AI 情感女声](docs/yelan.png)，需要支持 CUDA 的 NVIDIA 显卡。模型、Python 运行环境、安装程序和个人配置均不随源码提交。连接直播间需要网络，语音在本机合成。

点右上角的 × 会收起到 Windows 系统托盘，直播连接、播报和记录继续运行。双击托盘图标或再次启动快捷方式恢复窗口。更新、卸载或结束播报进程前，右键托盘图标选择「退出荔枝直播助手」。沿用原有本机设置目录。

## 代码目录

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

## 构建与验证

在 Windows x64 项目根目录执行。使用系统自带的 .NET Framework 4.x 编译器。首次构建会从 NuGet 下载指定版本的 WebView2 SDK 和 Windows SDK Contracts 并校验 SHA-256，缓存位于 `.cache/`。界面自带 Phosphor Icons 2.1.2 字体及许可。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1
```

构建完成后运行 `dist\Shengban\Shengban.exe`。便携版压缩包位于 `dist\Shengban-Windows-x64.zip`。在另一台电脑上使用时需解压整个包，保留同目录下的文件。

首次构建还会下载 [Kokoro v1.1 中文模型](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 的 [sherpa-onnx 非量化版本](https://k2-fsa.github.io/sherpa/onnx/tts/pretrained_models/kokoro.html) 和 NuGet 的 sherpa-onnx 1.13.8 运行库。发布目录包含完整模型，无需联网合成。自然音色在合成时调整语速，按模型原生的 24 kHz 输出单声道 PCM WAV。执行完整测试需要 Node.js 24 和 WebView2 运行时。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 -Test
```

默认测试使用本地模拟通知和独立的 WebView2 测试目录，桌面测试静音，不连接真实直播间。测试覆盖内嵌网页切换、首次播报前最小化、收起到托盘后的进场、谢礼和关注播放、恢复窗口、断开连接及从托盘退出。测试截图保存在 `.cache/desktop/dashboard.png`。只跑规则测试可执行 `node --test tests/core.test.mjs`。

主程序构建通过后，可用 [Inno Setup 7](https://jrsoftware.org/isdl.php) 打开并编译 `scripts/installer.iss`，生成 `dist\荔枝直播助手-安装.exe`。若已将编译器加入 PATH，可直接执行以下命令。

```powershell
ISCC.exe scripts\installer.iss
```

安装程序将主程序和 30 款自然音色打包进 EXE。外部语音包按 SHA-256 校验后解压，更新语音包时需同步修改脚本中的 `Hash` 和解压字节总数 `ExternalSize`。只分发 EXE 时可独立安装基础音色。安装采用当前 Windows 用户范围，不添加开机启动项。卸载保留 WebView2 配置和自定义话术。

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

可选语音环境使用 Python 3.11。已测试的主要依赖为 `torch 2.11.0+cu128`、`transformers 4.57.3`、`qwen-tts 0.1.1`、`faster-qwen3-tts 0.3.2`、`numpy 2.2.6` 和 `soundfile 0.13.1`。将 Qwen3-TTS 0.6B Base 模型及其 `speech_tokenizer` 子目录放在 `model/` 下。该环境需单独准备，主程序构建脚本不会下载它。安装向导会识别与 EXE 放在一起的 `Shengban-Voice-Windows-x64.zip`。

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
