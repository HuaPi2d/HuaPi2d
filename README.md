# huapi2d.xyz

花皮（HuaPi2d）的个人主页，仓库位于 `HuaPi2d/HuaPi2d`，部署在 GitHub Pages，访问域名 `https://huapi2d.xyz/`。视觉风格沿用「花の影」的墨黑与余烬橙体系；视频站入口只在导航栏保留一个按钮，点击后经 18+ 提示框跳转。

## 本地开发

```bash
npm install
npm run sync    # 从 blog.huapi2d.xyz 同步文章数据
npm run dev     # 本地预览
npm run check   # 类型检查
npm run build   # 构建到 dist/
```

## 内容同步

`scripts/sync-content.mjs` 抓取博客首页、分页与 `sitemap.xml`，生成 `src/data/content.json`：

- 文章总数、分类数、最近更新月份（首屏统计）
- 精选文章与最新 4 篇文章
- 「从这里开始」3 篇入门文章

精选与入门文章在 `src/data/curation.json` 里按标题配置。同步失败时会保留已有的 `content.json`，不会中断构建。

## 部署

1. 仓库为 `HuaPi2d/HuaPi2d`，把本目录推送到 `main` 分支。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**；Custom domain 填 `huapi2d.xyz`（`public/CNAME` 保留同值）。
3. DNS（DNSPod）：根域名 `@` 与 `www` 均 CNAME 到 `huapi2d.github.io`；`blog`、`video` 等子域不受影响。
4. 推送后 `.github/workflows/deploy.yml` 自动构建并发布；之后每天北京时间 09:17 自动同步博客并重新部署，也可以在 Actions 页面手动触发。
5. 在 Google Search Console 与 Bing Webmaster Tools 验证 `https://huapi2d.xyz/`，提交 `sitemap.xml`；仓库的 Website 字段填 `https://huapi2d.xyz/`。

## 其他

- 全站唯一视频入口是导航栏按钮，文案与 18+ 提示框在 `src/components/VideoGate.astro`，不渲染视频标题、封面或分类。
- 分享图 `public/og-default.png` 由 `scripts/og-card.html` 截图生成（1200×630）。
