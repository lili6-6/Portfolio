# DEPOT 07 · 军事仓库独立网页 Benchmark 发布包

本目录为已构建完成的自包含静态网页发布包（采用相对路径构建），**无需 `npm install`、不依赖外部 CDN 或后端服务**，可直接部署到任意静态网页托管，或在本机一键起服务用浏览器打开。

## 网页打开方式

### 方式一：本机一键打开（Windows）
直接双击 `start-web.cmd`，会自动启动本地 HTTP 服务并在默认浏览器中打开页面（默认 `http://127.0.0.1:4174/`，端口被占用时会自动顺延）。

也可在命令行手动启动：
```powershell
node serve.cjs 4174 --open
# 或使用任意静态服务器，例如：
python -m http.server 4174 --bind 127.0.0.1
```

> 说明：由于浏览器安全策略限制 ES Module / `fetch` / `.wasm` / `.glb` 资源无法通过 `file://` 直接加载，请通过本地 HTTP 服务或静态网页托管打开。

### 方式二：部署到任意网页托管（根路径或子路径均可）
将本目录内全部静态文件（`index.html`、`assets/`、`characters/`、`materials/`、`props/`）上传至 Nginx、OSS、GitHub Pages、Cloudflare Pages、Vercel 等静态站点即可直接访问。

## URL 参数

- 画质档位：`?quality=white`（白模） / `color`（彩模） / `materials`（彩模+材质） / `lighting`（彩模+材质+光影，默认）
- 镜头模式：`?camera=fixed`（固定） / `free`（自由） / `follow`（跟随） / `film`（五镜演出）
- 预设视角：`?view=characters` 等（面板下拉框含 10 个机位）
- 五镜演出直达：`?camera=film&clean`（完整 45.5 秒），或 `?shot=1` 至 `?shot=5`（加 `&single` 单独播放该镜）
- 隐藏 UI：`?clean`

## 常用操作

- **机位与面板**：`1–9` 切换前 9 个预设视角，`H` 隐藏/显示左下角设置面板
- **自由镜头**：鼠标左键拖动旋转、滚轮缩放、右键平移
- **演出模式**：`Space` 暂停/继续，`R` 从头重播
