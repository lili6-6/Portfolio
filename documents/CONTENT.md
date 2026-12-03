# 内容与代码规范

## 页面入口与资源路径

网站入口为 `website/index.html`，部署和本地服务都以 `website/` 为根目录。页面中的静态资源使用相对路径，例如：

```html
<img src="assets/projects/glowborn/images/project2_1.jpg" alt="GlowBorn 主界面">
<a href="demos/military-warehouse/index.html">军事仓库 · 在线试玩</a>
```

页面不得依赖站点目录以外的本地原件。外部新窗口链接使用 `target="_blank" rel="noopener noreferrer"`。

## 页面数据

CSS 集中于页面前部的 style；技术能力、项目、获奖、证书和音乐作品保存在内嵌脚本的 `skills`、`projects`、`awards`、`certificates`、`otherWorks` 数组中。实习模块目前为静态 HTML。

## 表达风格

面向游戏开发技术岗，使用简洁、具体的职责和成果表述。重点说明架构、系统实现、工程交付与个人贡献。公司背景、论文署名及发表状态应有依据；尚未验证的能力不写成已完成适配。

新增素材先放入根目录 `assets/` 的相应分类，再将网站要使用的版本复制到 `website/assets/` 并更新引用。

## 求职内容组织

按具体技术对象、承担的开发工作和实现结果组织描述。首页优先展示 WorldKit 引擎与 Atlas 资产库；Codex、Antigravity 属于开发方法，Skill 为配套流程沉淀。个人项目中的历史工具记录按实际情况保留。

实践概况统计企业实习、个人项目、技术报告、发布和获奖记录，不计数试玩场景。时间线按开始时间倒序，明确实习与项目类型。避免用未测量的比例、效率数据或未完成适配强化成果。

写法参考：[MIT 项目、行动与结果框架](https://capd.mit.edu/resources/career-toolkit-crafting-an-effective-resume/)、[UT Dallas 技术简历建议](https://engineering.utdallas.edu/engage/students/technical-resume-best-standards-and-practices/)。

技术能力写可迁移的知识、方法和解决问题的范围，不按资产库、控制系统等具体实习工作拆卡，也不复述项目任务。公司、平台和工作成果的具体内容放在实习或项目经历中；开发工具可在能力中保留。

实习截图与视频由作者后续提供，未提供时使用占位。自动化验证产生的截图仅作为本地检查记录，不默认放入网站展示或原始素材库。
