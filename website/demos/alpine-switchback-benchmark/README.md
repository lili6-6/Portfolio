# Z 字雪脊 · 独立网页 Benchmark 发布包

本目录为完全自包含的静态网页发布包，**无需安装依赖、不依赖外部 CDN 或后端服务**，可直接部署到任意静态网页托管，或在本机一键起服务用浏览器打开。

## 网页打开方式

### 方式一：本机一键打开（Windows）
直接双击 `start-web.cmd`，会自动启动本地 HTTP 服务并在默认浏览器中打开页面（默认 `http://127.0.0.1:5192/`，端口被占用时会自动顺延）。

也可在命令行手动启动：
```powershell
node serve.cjs 5192 --open
# 或使用任意静态服务器，例如：
python -m http.server 5192 --bind 127.0.0.1
```

> 说明：由于浏览器安全策略限制 ES Module / `fetch` / `.wasm` / `.glb` 资源无法通过 `file://` 直接加载，请通过本地 HTTP 服务或静态网页托管打开。

### 方式二：部署到任意网页托管（根路径或子路径均可）
将本目录内全部静态文件（`index.html`、`player.html`、`assets/`、`case-assets/`、`compiled/`、`model/`、`runtime/`、`scene/`、`world-assets.json` 等）上传至 Nginx、OSS、GitHub Pages、Cloudflare Pages、Vercel 等静态站点即可直接访问。

## 页面入口与 URL 参数

- `index.html` / `player.html`：主场景入口（自动跳转至 `player.html`）
- `profiles.html`：四档画质选择入口
- `ski-baseline.html`：无 UI 滑雪基线版本
- 常用参数（可自由组合）：
  - 画质：`?quality=white`（白模） / `color`（彩模） / `material`（彩模+材质） / `lit`（彩模+材质+光影）
  - 起点：`?start=descent`（陡坡自由滑降） / `lake`（冰湖起点） / `glacier`（冰洞入口）
  - 镜头：`?shot=follow`（人物跟随） / `free`（自由相机） / 其余 50 个预设机位 ID
  - 演出模式：`?take=01&sequence=full&quality=lit`（50 秒五镜完整演出）

## 常用操作

- **移动与骑乘**：`WASD` 移动/加减速转向，`Shift` 冲刺/加速，`Space` 跳跃，`F` 上下附近载具（双板、单板、雪地滑板、雪地摩托、悬浮板、山地车、越野摩托、火箭翼），`V` 切换追尾/肩越/第一人称，`R` 重置
- **画质与镜头工具**：`P` 画质面板，`C` 勘景与演出面板，`H` 隐藏/显示工具栏，`G` 自由相机开关，`0` 回到人物跟随，`1–9` 切换预设机位
