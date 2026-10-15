# Goldfish最近入库独立发行副本

本仓库只保存 goldfish/goldfish-recent-arrivals 的独立展示与发行副本，唯一源码位置以Goldfish platform-contracts.json登记为准，不把本仓库提升为第二开发源。

- 用户只读或先方案时不写入；按明确批准范围执行。
- 代码修改须回到契约唯一源并遵守Goldfish插件公约、库外构建和升级留存流程；不在此制造与现用安装不一致的新版本。
- 文档修改用分支和PR。固定源码、版本记录、标签和发行资产不覆盖、不移动。
- docs/central-version-0.1.2.json是中央记录原文，其中源码提交、归档路径和tag属于集中仓库；docs/publication-0.1.2.json才是本独立发行映射，不是全局自动化契约。
- origin=unconfirmed保留；不因有仓库或manifest作者字段就改判原创或新增许可证。
- 不上传data.json、真实文件路径记录、笔记、设备映射、凭据、会话、日志、node_modules或缓存。
- 本版共享页眉在插件包外，不擅自捆绑或改源码消除依赖；缺失影响如实说明。
- 在库外运行原build/test，清理构建脚本创建的确切临时目录；不安装依赖、不回写现用运行文件来通过验证。
- 工程、下载、部署、真实运行、设置、实际回退、其他设备与Sync分别报告。
- 新知识库完整运行、许可证审查、公开和历史补录另行批准。

## 双仓固定版本交付

映射唯一源为集中仓库 `catalog/project-repositories.json`（vaultId + pluginId），[详细规范](https://github.com/goldfishsnow/obsidian-self-plugins/blob/main/docs/PROJECT-DELIVERY.md)集中维护。本仓库已登记为 required=true；只有本次批准包含 GitHub 交付时，才执行相应发布与核验。唯一开发源保持原知识库登记位置，集中与独立仓库均为受控副本。

从可信的集中仓库副本运行 `python3 -B tools/project_delivery.py check --vault goldfish --plugin goldfish-recent-arrivals --version <version> --remote`，使用本次明确的固定版本，保存报告与 checkedAt。默认本地检查不算远端完成；原升级 status、F2/Goldfish工程与本机部署、真实功能、设置、其他设备和 Sync 证据分别保留。首次或同版补录不伪造升级前凭据。

分别报告集中留存、独立发布与跨仓一致性；失败不覆盖旧版/标签/资产，不自动回退现用插件。未登记项目、新映射、历史补录、可见性、许可和特殊资产范围仍需明确批准。旧工具按 pluginId 选择有歧义时停止。此规则由执行者按任务执行，没有后台自动同步或自动发布器。
