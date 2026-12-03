# 维护与发布流程

## 本地修改与验证

1. 修改 `website/index.html` 或网站资源。
2. 运行 `node scripts/preview.cjs`，通过终端给出的 HTTP 地址预览。
3. 检查资源引用、项目筛选、媒体展示及两个试玩。
4. 确认 `git status` 中没有根目录原始素材或个人资料。

## Git

Git 跟踪 `website/`、维护说明、预览脚本和发布配置。根目录 `assets/`、`资料/`、`.skill/` 保留在本地。

```powershell
git status --short
git diff --check
git add -A
git diff --cached --stat
git commit -m "整理: 分离原始素材与可部署网站"
git push origin main
```

提交和推送按当前用户任务范围执行；本地整理不等于已经上线。

## 部署目录

网站发布的内容必须是 `website/` 目录内部文件，站点根入口是其中的 `index.html`。不应把整个工作区作为部署产物。

本地检查已通过，发布配置为 `.github/workflows/deploy.yml`，仅上传 `website/` 内容。仓库 Settings → Pages → Build and deployment 的 Source 需设为 GitHub Actions；推送 main 分支的网站变更或手动触发工作流后发布。
