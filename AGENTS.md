# Portfolio 工作区说明

- `website/` 是完整的静态站点，也是唯一的部署目录。入口为 `website/index.html`。
- `assets/` 存原始素材及加工素材，按项目和实习分类；`资料/` 存简历、文档、演示文稿和旧打包。二者不纳入 Git，也不应成为网页运行时依赖。
- 网站使用的素材副本放在 `website/assets/`，按项目、实习、音乐、个人照片、奖项分类；两个完整试玩放在 `website/demos/`，保留包内相对路径。
- 本地预览运行 `node scripts/preview.cjs`，或双击根目录 `start-preview.cmd`。
- 内容与代码约定见 `documents/CONTENT.md`，素材约定见 `documents/ASSETS.md`，版本与部署流程见 `documents/WORKFLOW.md`。
- 修改后检查本地资源路径、页面脚本和两个试玩；部署只使用 `website/` 内容。
