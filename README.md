# 高数期末作战指挥中心

适用于同济《高等数学》第八版上册的 30 天复习网站。默认计划覆盖 2026 年 12 月 4 日至 2027 年 1 月 2 日，考试日期为 2027 年 1 月 3 日，以北京时间计算。

当前版本 **V1.1 — Formula Library**。详见[更新日志](CHANGELOG.md)。

## 本地运行

安装 Python 3 后，在本文件所在目录执行：

```powershell
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

打开 [本地预览](http://127.0.0.1:8080/)。也可用桌面浏览器直接打开 `docs/index.html` 阅读离线版本。长期学习建议使用固定的 HTTPS 地址，便于浏览器在同一站点保留进度。

## 技术架构

| 文件 | 用途 |
| --- | --- |
| `docs/index.html` | 网站入口 |
| `docs/styles.css` | 桌面和移动端布局、浅色及深色模式 |
| `docs/app.js` | 导航、学习记录、练习、错题、公式、模拟考试、备份与恢复 |
| `docs/content.js` | 七章课程正文 |
| `docs/catalog.js` | 题目目录、练习题库和 30 天计划 |
| `docs/formula-content.js` | 七章公式卡、课节关联与题型索引 |
| `docs/formula-library.js` 和 `docs/formula-library.css` | 公式模式、演示、复习计划、统计及打印 |
| `docs/katex/` | 随站点提供的 KaTeX 0.16.22、字体与许可证 |
| `docs/.nojekyll` | 让 GitHub Pages 直接发布静态文件 |

应用使用原生 HTML、CSS 和 JavaScript。页面跳转使用 URL 片段，例如 `#course/1/1-3`。所有资源使用相对路径，可直接在域名根目录或项目子路径下托管。部署无需构建工具、环境变量、服务器程序、数据库、账户后端或 CDN 下载。原 ChatGPT Sites 的部署清单和托管项目标识未纳入独立源码。

## 部署到 GitHub Pages

1. 将本目录提交到 GitHub 仓库的 `main` 分支。使用 GitHub Free 时选择公开仓库。
2. 打开该仓库的 **Settings → Pages**，将 **Source** 设为 **Deploy from a branch**。
3. 选择 **main** 和 **/docs**，点击 **Save**。等待 Pages 部署成功后，打开页面显示的站点地址。
4. 保持 **Enforce HTTPS** 开启。验证时直接打开首页和 `#course/1/1-3`，检查数学公式、保存进度和刷新后的恢复。

[GitHub Pages 官方部署说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

要迁移到其他静态托管平台，可把 `docs/` 配置为发布目录，构建命令留空。托管根目录应直接包含 `index.html`，无需设置重写规则。

## 学习数据迁移和备份

- 学习记录保存在原有 `localStorage` 键 `calculus-final-v1` 下，备份结构仍为 `version: 1`。包含知识点掌握状态、每日时长、作答、错题、自录题、公式收藏和模拟考试记录。
- 浏览器按站点地址隔离数据。能访问旧地址时，在旧站点的「数据与设置」下载完整 JSON，再在新站点选择该文件，检查后确认恢复。确认恢复会替换新站点在当前浏览器里的记录。
- 已下载的原版 JSON 也可直接导入。CSV 用于查看日常打卡和用时，跨设备恢复使用完整 JSON。
- V1.1 的完整 JSON 增加了 `formulaStudy` 字段。在「数据与设置」也可只导出或恢复公式学习 JSON。恢复 V1.0 完整备份时会保留当前公式记录，恢复公式专用备份时会保留其他学习数据。
- 学习数据不会上传到静态托管平台。普通浏览窗口保存的进度与隐私浏览窗口独立。

## 验收

用普通窗口打开发布地址，确认中文与公式正常。完成一次作答并刷新，确认记录仍在。随后下载 JSON，在另一浏览器恢复，确认学习时长、错题和成绩一致。iPhone 上在 Safari 和 Chrome 各打开一次发布地址，验证页面及文件选择器能正常使用。
