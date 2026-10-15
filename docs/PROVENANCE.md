# 固定版本来源

本次为既有0.1.2的首次独立私有发行，不是升级。

| 项目 | 对应关系 |
|---|---|
| 中央仓库 | [obsidian-self-plugins](https://github.com/goldfishsnow/obsidian-self-plugins)，需要私人仓库访问权限 |
| 中央固定源码 | [52074115 / goldfish/goldfish-recent-arrivals](https://github.com/goldfishsnow/obsidian-self-plugins/tree/520741158fa7c1041bce00377bb58b563a2fb47b/goldfish/goldfish-recent-arrivals) |
| 中央原发行 | [goldfish/goldfish-recent-arrivals/v0.1.2](https://github.com/goldfishsnow/obsidian-self-plugins/releases/tag/goldfish/goldfish-recent-arrivals/v0.1.2) |
| 中央记录原文 | [central-version-0.1.2.json](central-version-0.1.2.json) |
| 独立发布映射 | [publication-0.1.2.json](publication-0.1.2.json) |
| 独立标签 | v0.1.2 |

8项源码/文档与中央source.files逐文件一致；其中说明书和CHANGELOG原来位于唯一source目录同级，中央归档已将它们归入单插件目录，本次沿用该固定结构。

中央记录中的source.commitSha、source.archiveRelativePath、runtime.archiveRelativePath与tag属于中央仓库。独立仓库提交不同，通过文件哈希对应；不把中央提交拼接为独立仓库历史。

runtime.zip和version.json均从中央Release下载、核验后原样发布，另提供相同三个运行文件。原始记录assetNames描述中央两资产；独立仓库五资产范围见publication映射。共享页眉不包含在ZIP中。

新增README、AGENTS、gitignore及docs内包装资料不属于原8项源码清单。原说明书原样保留，其“无定时器”和Sync描述需结合[依赖说明](DEPENDENCIES.md)理解，不是本次新增验证结论。

当前契约origin为unconfirmed，不因源包可重建就推断原创权属。无新许可证声明、不改现行契约、不启用自动同步。后续全局映射和持续交付另行批准。
