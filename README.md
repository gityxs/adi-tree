# ADI-Tree-by-LSP

一个基于 [The Modding Tree](https://github.com/Acamaeda/The-Modding-Tree) 的增量游戏（Antimatter Dimensions 风格）。
纯静态、零外部依赖：双击 `index.html` 或 `启动游戏.bat` 就能离线玩；手机用单文件版 `index-mobile.html`。

- **在线游玩**：https://GITHUB_USERNAME.github.io/GITHUB_REPO/（部署后替换成实际地址）
- 手机单文件版：同上地址加 `index-mobile.html`
- 当前版本：`0.2.93`

## 本地运行

```
双击 index.html          # 桌面（多文件版，推荐 Chrome / Edge）
双击 index-mobile.html   # 手机或单文件版（全部资源内联，适合 file:// 打开）
```

多文件版通过 `js/mod.js` 的 `modFiles` 逐个加载层文件，因此**必须用 HTTP 打开**才最稳；
`file://` 下若浏览器限制 XHR，就改用单文件版 `index-mobile.html`。

## 目录

| 路径 | 作用 |
|---|---|
| `index.html` / `index-mobile.html` | 多文件版 / 单文件版入口 |
| `js/layers/` | 游戏内容（各层机制），`js/mod.js` 里写死加载顺序 |
| `js/technical/` | 内嵌 TMT 引擎与 break_eternity / Vue |
| `css/` | 样式 |
| `docs-ai/` | 开发文档（规则、公式、模板），**不对外发布** |
| `test/` `tools/` | 无头模拟、构建与浏览器验证脚本，**不对外发布** |
| `saves/` | 测试存档，**不对外发布** |

## 部署到 GitHub Pages

仓库自带 `.github/workflows/deploy-pages.yml`：push 到 `master`/`main` 时，**只把游戏本体**
（`index.html`、`index-mobile.html`、`css/`、`js/`、图片、`README.md`）打包上传为 Pages 站点，
**不会**公开 `docs-ai/`、`test/`、`tools/`、`saves/`。

启用：仓库 **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**，推送后等 Actions 变绿即可。

## 存档

- 存档保存在浏览器 localStorage，键名 `adi-tree-by-lsp`。
- 手机 `file://` 打开时 localStorage 可能被禁（夸克等），**长期保存请用游戏内的「导出存档码」**。
- 换浏览器 / 换设备请走导出-导入。

## 致谢 / 许可

- 引擎：[The Modding Tree](https://github.com/Acamaeda/The-Modding-Tree)（MIT）及其 `break_eternity.js`、`Vue 2`。
- 游戏内容（数值、公式、机制）由本项目作者设计。
