# 快速使用

## 安装前

本版面向Obsidian桌面端，最低声明版本1.4.0；手机和平板不加载。普通空白知识库首次安装尚未验证。

1. 如已安装，先保存现用运行文件，保留data.json；其中可能包含私人文件路径，不应上传。
2. 从 [v0.1.2 Assets](https://github.com/goldfishsnow/goldfish-recent-arrivals/releases/tag/v0.1.2)取得runtime.zip，或三个单独运行文件。
3. 按[固定中央记录](central-version-0.1.2.json)的runtime.files核对大小、SHA-256和插件身份。
4. 如决定手工安装，将三个文件置于目标知识库 `.obsidian/plugins/goldfish-recent-arrivals/` 根层；不要用Source code ZIP代替运行包，也不要覆盖私人设置。
5. 启用和重载是独立操作，本次发布没有执行。需要页眉双按钮时先核对[共享依赖](DEPENDENCIES.md)。

## 日常使用

通过Ribbon历史图标或命令“打开最近入库”进入。首次为空是预期：插件不会回填既有文件，也不补记禁用期间出现的文件。

查看今天、昨天、更早的记录，使用范围/类型/搜索筛选。点击文件行会打开文件并尝试文件树定位；文件已删除时显示移除状态。更多操作见[原版说明书](../说明书.md)。原说明书中的Obsidian双向链接是知识库语法，GitHub不一定呈现为可点击导航，本页提供独立项目的标准链接入口。

## 设置和Sync

运行记录只保存路径与时间，仍可能敏感。不要把data.json或真实截图作为公开Issue附件。实际同步取决于每台设备的设置及到达情况，不能照搬原文表述为保证；本次没有改Sync开关或验证其他设备。
