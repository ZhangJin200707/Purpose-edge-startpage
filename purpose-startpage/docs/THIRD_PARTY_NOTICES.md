# 第三方素材与许可说明

Purpose 的运行时为原生 HTML、CSS 与 JavaScript，不包含第三方 JavaScript 库、CSS 框架、统计脚本或远程资源。

## 内嵌字体

- 字体：LXGW WenKai GB Light（霞鹜文楷 GB Light），Version 1.520
- 版权：Copyright 2022–2025 LXGW；Copyright 2020 The Klee Project Authors
- 许可：SIL Open Font License 1.1（OFL-1.1）
- 上游项目：<https://github.com/lxgw/LxgwWenKaiGB>

`src/purpose-font.woff2` 是为网页内嵌制作的字体子集，保留 GB2312 常用字、ASCII、拉丁字符、常用标点与界面用字，并转换为 WOFF2。子集同样按 SIL OFL 1.1 分发，完整许可原文见 `licenses/OFL-LXGWWenKaiGB.txt`。字体通过构建内嵌到 `index.html`，不从网络加载。

## 默认背景与截图

- `src/default-bg.webp` 是项目原创的 3840×2160 浅灰色抽象渐变背景，不含文字、照片或第三方美术素材，随项目按 MIT License 分发。
- `docs/screenshots/` 中的截图由本项目页面在隔离的演示配置下生成，不含真实用户的配置、壁纸或使用记录。

## 代码与图标

HTML、CSS、JavaScript、内联 SVG 图标、Edge 计时扩展、构建脚本、文档与默认背景由 Purpose 项目贡献者编写，按根目录 `LICENSE` 的 MIT License 分发。
