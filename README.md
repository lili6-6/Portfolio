# 刘嘉琳 · 游戏开发作品集

刘嘉琳 · 西安邮电大学 · 数字媒体技术（大三）。

作品集包含 Loopit 世界模型引擎开发实习、Unity 项目、Agent 工具链、音乐作品与获奖记录。能力重点覆盖 WorldKit 引擎搭建、Atlas 资产库建设、游戏交互和实时场景开发；实习开发工具以 Codex、Antigravity 为主。

在线地址：[Portfolio](https://lili6-6.github.io/Portfolio/)。

## 目录用途

| 目录 | 用途 | 纳入 Git |
| --- | --- | --- |
| `website/` | 完整静态网站，包含页面、引用素材与两个试玩 | 是 |
| `assets/` | 按作品、实习、音乐、个人照片和奖项分类的原始素材及加工素材 | 否 |
| `资料/` | 简历、Word、PPT、旧打包及目录迁移记录 | 否 |
| `documents/` | 内容、素材和维护规范 | 是 |
| `scripts/` | 本地预览工具 | 是 |

原始素材与网站资源相互独立。网站实际使用的素材放在 `website/assets/`，完整试玩放在 `website/demos/`。部署时以 `website/` 为站点根目录。

## 本地预览

安装 Node.js 后，双击根目录的 `start-preview.cmd`，或执行：

```powershell
node scripts/preview.cjs
```

打开终端显示的地址（默认 `http://127.0.0.1:4173/`）。服务只提供 `website/` 下的页面和资源。两个试玩包含 ES Module、模型和 WASM，需通过 HTTP 打开。

## 实习与试玩

2026.09—2026.12 于 Loopit 担任世界模型引擎开发实习生，参与 WorldKit 运行时架构、资产工具链及 Skill 工作流建设；以 Jialin Liu 署名参与 [Zing-1.0 技术报告](https://arxiv.org/abs/2611.27336)。

- 军事仓库：`website/demos/military-warehouse/index.html`
- Z 字雪脊：`website/demos/alpine-switchback-benchmark/index.html`
- 两个 ZIP 原包：`assets/internships/loopit/demo-packages/`

## 维护与校验

修改网页请编辑 `website/index.html`。原始素材先归入 `assets/` 对应项目，将网页使用的副本放入 `website/assets/`，并更新相对路径。试玩内部目录应整体保留。

本次目录迁移的文件映射与 SHA-256 记录位于本地 `资料/整理记录/`，迁移前网页也保留在该目录。

## 部署准备

本地验证覆盖素材校验、网站页面与资源的 HTTP 访问、桌面与手机布局、项目筛选和两个试玩的实际场景渲染。截图与验证记录保存在本地 `资料/整理记录/`。

`.github/workflows/deploy.yml` 已配置为只上传 `website/` 目录内容，按 [GitHub Pages 官方工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) 准备。首次使用前，在仓库 Settings → Pages → Build and deployment 中将 Source 设为 GitHub Actions。之后推送 main 分支的网站变更，或手动运行工作流即可发布。


## 实习展示素材

已接入作者提供的 2026-12-02 实习交付素材：Playground 与 Atlas 截图、三组白模／模型渲染对照、军事仓库和雪山演出，以及架构关系图。原始交付包完整保存在 `assets/internships/loopit/materials-20261202/`；网页精选版本放在 `website/assets/internships/loopit/`。

视频使用原片，点击后加载；本地预览支持 HTTP Range，以便分段读取和拖动播放进度。
