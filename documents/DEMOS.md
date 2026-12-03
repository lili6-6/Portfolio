# 实习试玩

| 作品 | 网站入口 |
| --- | --- |
| 军事仓库（DEPOT 07） | `website/demos/military-warehouse/index.html` |
| Z 字雪脊 | `website/demos/alpine-switchback-benchmark/index.html`，自动进入 player.html |

试玩原始 ZIP 位于 `assets/internships/loopit/demo-packages/`。网页目录完整保留原包结构，资源已与原始 ZIP 校验一致。

在根目录运行 `node scripts/preview.cjs`，从作品集实习模块进入试玩。两个网页均可作为静态内容部署，无需安装 npm 依赖；须通过 HTTP 加载 ES Module、WASM、GLB 等资源。
