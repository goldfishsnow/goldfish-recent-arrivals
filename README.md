# 最近入库 · Goldfish / Obsidian

> **当前状态：已并入 goldfish-plugins，本仓库只读归档**。以下为历史说明，最新版本见 [goldfish-plugins](https://github.com/goldfishsnow/goldfish-plugins)。

记录插件启用之后新出现的文件，按今天、昨天和更早查看；支持类型筛选、搜索、打开文件和定位文件树。

**插件 ID：`goldfish-recent-arrivals` · 固定版本：`0.1.2` · 显示名：06.03〔治理〕最近入库**

这是 Goldfish 版本的独立私有展示与发行副本，仍由知识库契约登记的开发目录维护。它与 AI-02 的 `vault-recent-arrivals` 是不同身份，不能互相替换。

| 我要做什么 | 入口 |
|---|---|
| 下载固定运行包 | [Release v0.1.2](https://github.com/goldfishsnow/goldfish-recent-arrivals/releases/tag/v0.1.2) |
| 安装及使用 | [快速使用](docs/USAGE.md) · [原版说明书](说明书.md) |
| 核对宿主与共享模块 | [依赖与环境](docs/DEPENDENCIES.md) |
| 构建与测试 | [构建说明](docs/BUILD.md) |
| 核对版本来源 | [版本来源](docs/PROVENANCE.md) · [发布映射](docs/publication-0.1.2.json) |
| 查看变化或报告问题 | [CHANGELOG](CHANGELOG.md) · [Issues](https://github.com/goldfishsnow/goldfish-recent-arrivals/issues) |

## 功能与边界

- 布局就绪后监听新增、重命名和删除事件，不扫描或回填启用前的已有文件。
- 最多保留200条文件路径与时间，不保存笔记正文；删除后保留“文件已移除”提示。
- 按日常内容、全部记录、技术与维护查看，并按类型和文件名/路径筛选。
- 点击记录打开文件，尝试在左侧文件树展开定位；文件树未打开或定位失败时明确提示。
- 页眉“打开说明书”和“复制给 AI”依赖 Goldfish 的共享运行模块；该模块不在单插件ZIP中。

没有后台网络或周期轮询。事件保存使用600毫秒合并延时，用户定位操作有短暂的有界重试；因此不能把原说明书中的“无定时器”概括解释为源码完全没有 setTimeout。

## 下载与安装

[Assets](https://github.com/goldfishsnow/goldfish-recent-arrivals/releases/tag/v0.1.2) 提供固定运行ZIP、中央版本JSON原文，以及同一包的 `main.js`、`manifest.json`、`styles.css` 单独文件，共五项资产。

安装前阅读[快速使用](docs/USAGE.md)和[共享依赖说明](docs/DEPENDENCIES.md)。GitHub自动生成的 Source code ZIP 不是插件安装包。包中没有 `data.json`、真实入库记录、其他插件或共享页眉代码；它不是完整Goldfish环境恢复包。

## 验证状态

8个固定源码/文档文件与中央记录一致；在M5库外执行原构建脚本，输出main.js与固定运行包哈希一致。Node测试入口通过，无npm依赖安装。构建是将 `src/plugin.js` 复制为 `main.js` 并检查语法，不是TypeScript编译。

本次没有部署、重载或运行真实Obsidian，没有验证用户体验、设置兼容、实际回退、其他设备或Sync。manifest声明Obsidian最低1.4.0、仅桌面；设计目标为macOS/Linux/Windows，不代表各平台均已实测。

## 维护、来源与许可

唯一开发源仍在Goldfish契约登记的 `03-插件/goldfish-recent-arrivals/source`，本仓库不自动同步、不改变现用插件。代码反馈先走维护者审阅及原知识库工程流程；文档修改可用分支和PR。

现行契约将来源标为 **待确认（unconfirmed）**：原说明书提到界面与规则接近AI-02最近入库，但尚无充分代码来源说明。本次没有将其改判完全原创，也没有新增许可证。见[来源与许可状态](docs/LICENSE-STATUS.md)。仓库保持私有，公开须另行审查和批准。

[集中归档仓库](https://github.com/goldfishsnow/obsidian-self-plugins)继续保留固定身份、源码与运行文件证据。既有0.1.2固定版不变；已接入[双仓固定版本交付规范](https://github.com/goldfishsnow/obsidian-self-plugins/blob/main/docs/PROJECT-DELIVERY.md)及集中身份映射。后续经批准交付时须保存本次远端检查报告，并分别记录本机升级和真实运行证据；不宣称自动更新或发布。
