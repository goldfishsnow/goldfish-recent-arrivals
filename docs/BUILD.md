# 构建与测试

没有声明npm依赖，不需先运行npm install，也不因为没有lockfile就认定工程缺失。

在非知识库、非iCloud的本机克隆目录中：

```sh
node tools/build.js
node --test tests/recent-arrivals.test.cjs
```

原构建脚本对src/plugin.js执行node --check，将它复制到系统临时目录为main.js，再次检查语法并输出JSON：out和sha256。它不把main.js写回本仓库或安装目录。脚本不自动删除该临时目录；核对输出后仅清理本次out所在的准确gra-build-*目录，不用通配符删除其他任务目录。

源码映射为 `src/plugin.js → main.js`，无需TypeScript编译。manifest.json与styles.css直接使用固定文件。生成物仅作为Release资产，源码树不提交main.js。

本次M5实际运行上述两条命令，main.js SHA-256：
`84ecd2c1f4b43054697786eda9815674e9c34f7e69c18df650e48dce176a1de9`

与中央固定运行包及当前安装main.js一致。Node test入口通过（1个测试文件入口，内部含行为断言），构建临时目录已清理。没有npm安装、部署、Obsidian重载、实际回退或其他平台/Sync验证。
