# 白泽视觉 BAIZE VISUAL · 广告传媒工作室官网

一个以「平面设计 × 视频制作」为双业务模块的广告传媒工作室官网，纯静态多页站点（首页精简导流 + 独立子页承载完整内容），无构建步骤，直接打开 `index.html` 即可预览。

> 当前品牌为 **白泽视觉 BAIZE VISUAL**；32 个案例与文案为示例内容（覆盖平面设计 12、商业广告片 8、室内设计 9 与工装空间 3，平面除餐饮外还含宠物、护肤、数码音频、城市户外等品类），上线前请按下方清单核对；联系方式已更新为真实信息：邮箱 `1466623341@qq.com`、微信 `BaiZeVisualStudio`。

---

## 预览方式

- 直接双击打开 `index.html`；或
- 在本目录启动本地服务后访问：

```bash
python -m http.server 8080
# 打开 http://localhost:8080
```

推荐使用本地服务预览表单生成邮件、复制等需要浏览器安全上下文的功能。

---

## 页面结构（多页化，参考品牌官网的「顶栏 → 子按钮 → 子页」结构）

顶栏主导航在首页与所有子页保持一致：`首页`、`关于我们 ▾`、`业务范围 ▾`、`精选案例 ▾`、`价格表` + `提交需求`。带 ▾ 的主菜单悬停 / 聚焦展开二级子按钮，点击主菜单进入落地页、点击子按钮直达对应子页；移动端为全屏菜单（含分组子链接）。登录 / 注册系统与客户评价模块已整体移除（见下文「设计团队与个人作品集」）。

**首页 `index.html`（精简版，不再堆全部内容）**
1. **首屏 Hero**：主标题「让品牌被看见，也被记住。」+ 海报与影片叠放主视觉 + 双 CTA
2. **服务跑马灯**：品牌设计、包装设计、海报主视觉、菜单版式、商业广告片、美食 TVC、品牌传播片、短视频、室内设计、工装空间
3. **业务范围（02）**：`设计。视频。` 两张概览卡（各含 3–4 条子业务入口，分别链到 4 个服务页与 4 个案例分类页）+「查看价格表与参考起价 / 业务范围总览」入口
4. **精选案例（03）**：4 个分类子目录入口卡（→ `cases/graphic|video|interior|retail.html`）+ 每类 2 个、共 8 个代表项目（点击仍可开案例弹窗）+「浏览全部 32 个案例档案」入口
5. **价格速览（04）**：平面 / 室内 / 工装 / 视频 4 张卡片（起步价 + 3 档档位），点进 `packages.html` 对应价格表；完整 11 档价格表、周期、修改轮次、不含项与「下单前你会拿到这些」全部在价格表页
6. **关于白泽视觉（05）**：工作室配图 +「先识万物，再落一笔。」+ 一句简介 + 入口 → `about.html`（品牌故事、理念与手记、主理人 & 设计师、合作流程都在关于页）
7. **联系我们**：朱橙色大标题、邮箱一键复制、微信二维码卡片 + 右下角悬浮咨询卡（真实提交表单）
8. **页脚**：导航、联系方式与巨型 BAIZE VISUAL 字标

**独立子页（全部共用同一套顶栏 / 移动菜单 / 页尾 CTA / 主站页脚）**
- `about.html`：品牌故事（工作室的由来 + 配图）、理念与手记（好的设计 / 好的影像 + 四条原则）、主理人 & 设计师、合作流程
- `packages.html`：完整价格表（4 类产出 11 档）+ 下单前保障 + 服务入口；支持 `?id=` / `?package=` 高亮对应价格行，点「询价」带套餐参数回首页需求单自动预选
- `services/index.html`：业务范围总览（四条业务线卡片 + 价格入口 + 案例分类入口）
- `services/graphic-design.html` / `interior-design.html` / `retail-design.html` / `video-production.html`：四条业务线服务落地页
- `cases/index.html`：全部 32 个案例档案目录；`cases/graphic|video|interior|retail.html`：四个分类子目录页
- `cases/<id>.html`：32 个独立案例详情页（概念案例声明、15 秒概念片段、起点→结果、课题、做法、亮点、规格、交付清单、带入案例名的咨询入口、相关案例）
- `faq.html`：11 条常见问题（FAQ 源片段在 `faq-source.html`）；`designers/heyonglin.html`：视觉设计师何雍麟的个人履历与作品集；`llms.txt`：面向 AI 搜索的站点说明

---

## 交互功能

- 固定导航：滚动后毛玻璃底、当前分区高亮；顶部渐变滚动进度条
- 设计层次：首屏与分区瑞士网格、描边大字、竖排边注、虚线轨迹环与双轨反向跑马灯
- 动效系统：标题逐行裁切揭示、`data-parallax` / `data-parallax-x` 滚动视差、手绘下划线绘制、卡片漂浮、案例扫光与箭头弹出、业务卡鼠标光晕、首屏 3D 微倾与按钮磁吸（均尊重 `prefers-reduced-motion`，移动端自动降级）
- 移动端全屏导航弹窗（原生 `<dialog>`，支持 ESC、焦点管理）
- 首页精选逻辑：默认只显示 6 个 `data-featured="true"` 的案例；「查看全部 20 个案例」切换展开 / 收起；按业务筛选时展示该业务全部案例并重排错位节奏
- 业务卡片「查看平面设计 / 视频制作案例」：自动筛选并滚动到案例区
- 案例详情弹窗：概念案例标签与买家场景、15 秒概念片段视频（仅视频 / AI 案例）、「起点 → 结果」对照卡、多图配套画廊（主视觉 / 物料细节特写 / 同品牌配套案例）、项目规格卡、课题 / 做法 / 创意亮点 / 配套交付清单 / 相关案例、按当前筛选结果翻页（← →，ESC 关闭）；「咨询类似项目」会把案例名写进隐藏字段 `reference`、预选项目类型、预填说明并打开咨询卡
- Showreel：真实 `assets/video/showreel.mp4`（1280×720 H.264 + AAC，39 秒），12 个镜头（11 个案例画面 Ken Burns 运动 + 品牌结束卡）、烧录中文字幕、原创程序合成配乐；`<dialog>` 内原生 `<video controls>` 播放，打开自动播放（被拦截时自动静音播放），关闭自动暂停；首屏影片卡与「视频制作」模块的「播放 Showreel」均复用 `data-reel-open`
- 右下角悬浮项目咨询卡：`position: fixed` 跟随滚动始终可见，小尺寸弹窗式卡片（默认收起为「聊个项目」胶囊按钮，避免遮挡首屏海报与 Showreel 卡片；点开即展开），内含表单 + 微信二维码 + 复制微信号；字段为称呼、联系方式、项目类型、期望上线时间、预算范围、简单说明（外加隐藏的参考案例与蜜罐字段）；提交走 Web3Forms 真实接口，成功显示咨询编号与 1–2 工作日回复承诺，失败自动降级为「用邮件发送 / 复制需求到微信」；提交成功后卡片内自动滚动到反馈区
- 精细指针设备上的「查看 / 播放」自定义光标标签

---

## 目录结构

```text
.
├─ index.html                 精简首页（导流到各子页）
├─ about.html                 关于我们（品牌故事 / 理念 / 主理人 & 设计师 / 合作流程）
├─ packages.html              完整价格表（4 类产出 11 档 + 下单前保障）
├─ site-shell.js              共享页头 / 下拉子目录 / 移动菜单 / 页尾 CTA / 主站页脚模板
├─ site-nav.js                全站通用导航交互（滚动态、下拉、移动菜单、入场显隐）
├─ faq-source.html            FAQ 源片段（供生成器解析，勿与生成的 faq.html 混淆）
├─ styles.css                 设计系统、布局、动效与响应式
├─ seo-pages.css              首页 FAQ 与独立静态页样式
├─ script.js                  交互、案例数据、Showreel 播放与表单提交
├─ seo-pages.js               静态子页：一键复制微信号 / 邮箱与轻提示
├─ build-seo-pages.js         SEO 静态页生成器（从案例/FAQ 数据重建 cases/、services/、faq.html、sitemap.xml、llms.txt）
├─ faq.html                   常见问题独立页
├─ cases/                     案例目录与 20 个独立案例档案页
├─ services/                  平面设计 / 视频制作 / 室内设计 / 工装空间服务落地页
├─ llms.txt                   面向 AI 搜索的站点说明
├─ 404.html                   品牌化 404 页面（GitHub Pages 等会自动使用）
├─ robots.txt                 允许搜索引擎收录并指向 sitemap
├─ sitemap.xml                站点地图（26 条 URL，域名 baizesheji.com）
├─ CNAME                      自定义域名（GitHub Pages 用）
├─ deploy/                    ★ 发布包：仅包含上线所需文件，整文件夹上传即可
├─ baizevisual-site.zip       发布包备份
├─ README.md
└─ assets/
   ├─ favicon.png              浏览器图标（96×96，由 Logo 神兽图形生成）
   ├─ apple-touch-icon.png     主屏幕图标（180×180，完整 Logo）
   ├─ logo/
   │  ├─ baize-original.png    你提供的原始 Logo（281×284，未修改）
   │  ├─ baize-logo.png        去白底完整 Logo（202×282，透明 PNG）
   │  └─ baize-symbol.png      去白底神兽图形（202×236，透明 PNG，用于页头/菜单/页脚）
   ├─ contact/wechat-qr.png    微信二维码（480×480，编码微信号 BaiZeVisualStudio；建议替换为微信「我的二维码」真实截图，同名覆盖即可）
   ├─ video/
   │  ├─ showreel.mp4          首页 Showreel（39.17s，1280×720，H.264 + AAC）
   │  ├─ showreel-poster.jpg   首屏影片卡与播放器封面
   │  └─ cases/<id>.mp4|jpg    12 条视频 / AI 案例的 15 秒概念片段与封面（960×540）
   └─ images/
      ├─ hotpot-brand.webp        鼎沸火锅 · 品牌视觉与底料包装（平面）
      ├─ hotpot-film.webp         鼎沸火锅 · 品牌 TVC 商业广告片（兼首屏影片卡）
      ├─ coffee-brand.webp        山野咖啡 · 包装（平面）
      ├─ coffee-film.webp         山野咖啡 · 品牌形象片
      ├─ bbq-brand.webp           炙夜烧烤 · 品牌识别与夜宵季物料（平面）
      ├─ bbq-film.webp            炙夜烧烤 · 夜宵季商业广告片
      ├─ festival-poster.webp     浮光艺术节 · 海报（兼首屏海报卡）
      ├─ nova-headphones.webp     NOVA 耳机 · 产品创意片
      ├─ fragrance-brand.webp     栖木香氛 · 产品
      ├─ lake-film.webp           向湖而行 · 文旅短片
      ├─ milk-tea-brand.webp      青柠茶事 · 新茶饮品牌视觉与杯型包装（平面）
      ├─ milk-tea-film.webp       青柠茶事 · 夏日新品上市广告片
      ├─ bakery-brand.webp        麦时烘焙 · 门店视觉与面包包装系统（平面）
      ├─ seafood-film.webp        潮汕小海鲜 · 招牌砂锅粥商业广告片
      ├─ noodle-brand.webp        一碗阳春 · 面馆品牌识别与外卖物料（平面）
      ├─ fried-chicken-film.webp  脆响炸鸡 · 新品短视频广告
      ├─ <案例名>_detail.webp     20 张配套物料 / 质感细节特写（详情弹窗画廊用）
      ├─ og-cover.jpg             1200×630 社交分享封面（微信/搜索引擎/社交卡片）
      └─ source/                  20 张 PNG 高清原图（仅供存档，不参与网页加载）
```

网页实际按需加载 20 张案例主图 + 20 张细节特写 WebP；`source/` 中的 PNG 原图不会被请求。

---

## 品牌与 Logo 处理

- **品牌名**：白泽视觉 / BAIZE VISUAL
- **Logo 来源**：`assets/logo/baize-original.png`（用户提供的 281×284 PNG）
- **网页用透明 PNG**：由原图去除白底后裁切得到，未改变神兽造型、字体与配色
  - `baize-symbol.png`：只保留神兽与「泽」字图形，用于页头、移动端菜单、页脚
  - `baize-logo.png`：完整竖版 Logo「神兽 + 白泽视觉 + BAIZE VISUAL」，可用于其他宣传物料
- **深色背景处理**：原 Logo 深蓝色线条在墨黑底上对比不足，因此移动端菜单与页脚把神兽图形放在暖纸色圆角底板上，再搭配暖白色 HTML 字标
- **页头字标**：「白泽视觉」使用与全站一致的展示字体排版，「BAIZE VISUAL®」为小号英文；这样可以保证不同字号下的清晰度
- **首屏旋转徽章**：外圈改为 `BAIZE VISUAL ✦ GRAPHIC + MOTION ✦`，中心为「泽」字
- **页脚巨型字标**：`BAIZE`（实心）+ `VISUAL`（描边）+ `®`
- 如需在页头直接使用整张竖版 Logo 图片，可把 `.brand` 内 HTML 字标替换为 `<img src="assets/logo/baize-logo.png">`，但页头高度有限，整图文字会偏小，不推荐

---

## 视觉系统

| Token | 色值 | 用途 |
| --- | --- | --- |
| `--paper` | `#F3EFE6` | 暖纸底色、深色背景上的 Logo 底板 |
| `--paper-2` | `#EAE4D8` | 流程区底色、卡片层次 |
| `--ink` | `#121210` | 正文、深色区块 |
| `--flame` | `#FF5A2A` | 平面设计模块、强调、联系区 |
| `--cobalt` | `#2B3BFF` | 视频制作模块、表单焦点 |
| `--acid` | `#DFFF4F` | 荧光标记、Showreel 进度、点缀 |

- 标题：`Arial Black` 优先 + 苹方 / 微软雅黑重字重，紧凑负字距
- 强调衬线：`Iowan Old Style / Palatino / Georgia / 宋体` 斜体
- 圆角、间距、字号均使用 `clamp()`，主要断点：`1120 / 1000 / 980 / 900 / 760 / 640 / 400px`
- 全局变量集中在 `styles.css` 顶部 `:root`，改色改字体优先从这里入手
- 品牌字标样式位于 `styles.css` 的 `.brand`、`.brand__mark`、`.brand__text` 与 `.brand--light` 规则

---

## 上线前替换清单

### 1. 联系方式

- 邮箱：`1466623341@qq.com`（已更新为真实邮箱；`index.html` 中多处 `mailto:`、联系区与页脚、JSON-LD；表单生成邮件时会自动读取表单里联系邮箱链接的文字，`script.js` 中默认回退值已同步为新邮箱）
- 微信：`BaiZeVisualStudio`（已更新为真实微信号，出现在联系区与页脚；如后续更换需同步这两处）
- 所在地：`中国 · 支持远程协作`
- 回复时效：`1–2 个工作日内`
- 表单字段与选项写在 `index.html` 的 `#contact-form` 中（`#cf-type` 项目类型、`#cf-launch` 期望上线时间、`#cf-budget` 预算范围），按实际报价体系调整即可

### 2. 品牌信息与社交链接

- 当前全站已统一为「白泽视觉 / BAIZE VISUAL」，无旧品牌残留
- 如需更换 Logo，替换 `assets/logo/baize-symbol.png`（神兽图形）、`assets/favicon.png`、`assets/apple-touch-icon.png`，并保持 `.brand__mark` 的宽高比
- 备案号、社交媒体链接（小红书 / 站酷 / B 站等）当前未放置，正式上线后可在页脚补充
- 首页 `og:image` 已改为绝对地址 `https://baizesheji.com/assets/images/og-cover.jpg`；若更换域名，请同步修改 canonical、og:url、og:image 与 JSON-LD 中的域名

### 3. 案例内容

案例信息分三处维护，`data-project` 的 id 需要一一对应：

1. `index.html` 中 `.work__grid` 内的 20 张案例卡片：分类、图片、标题、副标题、服务标签、片长角标、筛选用的 `data-category`（`graphic` / `video` / `ai`）
2. `script.js` 中的 `PROJECTS` 对象：详情弹窗使用的标题、副标题、图片、服务标签、课题、做法、交付清单
3. `script.js` 中的 `DETAIL_EXTRAS` 对象：项目规格、创意亮点、交付说明、相关案例 id（会合并进 `PROJECTS`）。画廊由 `buildGallery()` 自动生成：主图 + `<案例名>_detail.webp` 细节特写 + 首个相关案例主图，新增案例时按同名规则补一张 `_detail.webp` 即可

当前 20 个案例与配图均为**自研概念案例 / AI 辅助创作样片**（鼎沸火锅、炙夜烧烤、青柠茶事、麦时烘焙、一碗阳春、潮汕小海鲜、脆响炸鸡及《山海夜行》《未接来电》《长安夜市》《最后一班地铁》等均为概念设定，不是真实客户委托），配图与 15 秒概念片段由 AI 辅助创作与概念画面动态重剪。全站已明确标注「自研概念案例 / 概念提案 / AI 辅助创作 / 非商业成片」，并声明不含真实客户名称、评价、销量数据。

后续拿到真实商业项目时：在取得客户授权后替换图片与文字，并同步调整 `script.js` 中 `CASE_META`、`build-seo-pages.js` 的案例页声明。**不要编造客户名字、销量提升、客户评价或交付周期**。案例「起点 → 结果」写在 `script.js` 的 `CASE_META`（`scenario` / `before` / `after`），卡片短句在 `.workbuddy/rebuild-work-grid.js` 的 `SHIFT` 表里，改完运行 `node .workbuddy/rebuild-work-grid.js` 重新生成首页案例卡片（注意该脚本会重建首页 `#work-grid`）。

`index.html` 中筛选按钮上的数量（全部 32 / 平面设计 12 / 视频制作 08 / 室内设计 09 / 工装空间 03）与案例标题、正文里的年份 `2025 — 2026` 也需随实际内容同步。新增分类时，还需同步 `script.js` 中 `applyFilter` 的合法值判断与 `styles.css` 中对应的 `.project__cat--*` / `.project-modal[data-cat="*"]` 配色。

### 4. Showreel 与案例概念片段（已是真实视频）

当前站点已经**不是静帧预览**，而是真实可播放的 MP4：

- 首页 Showreel：`assets/video/showreel.mp4`（39.17 秒，1280×720，H.264 + AAC，约 7 MB），由 11 个案例画面（Ken Burns 推拉 / 平移 + 交叉溶解）+ 品牌结束卡组成，画面内烧录中文字幕，配乐为 `.workbuddy/video/make_audio.py` 生成的 100 BPM 原创合成音乐；封面 `assets/video/showreel-poster.jpg`。
- 案例概念片段：12 条视频案例各有一条 15 秒 `assets/video/cases/<id>.mp4`（960×540，约 0.8–1.7 MB）与封面 `.jpg`，同时用于弹窗播放器和 `cases/<id>.html` 独立页；画面内烧录「自研概念案例 / 非商业成片 · 15″ 片段」标识。
- **定位说明**：这些视频是「概念短片 / AI 影像实验」性质（概念画面动态重剪 + 合成配乐），**不是已交付的商业客户 TVC**；全站文案、视频角标与案例页均已如实标注，不直接包装成已交付商业广告片。后续补拍真实商业成片后，可直接用同名文件覆盖 `assets/video/showreel.mp4` 与 `assets/video/cases/<id>.mp4`（并更新封面与说明文字），无需改动播放器结构。
- 重新生成视频（可选）：`python .workbuddy/video/make_audio.py` 生成配乐 `bed.wav`，再 `cd .workbuddy/video && python make_videos.py all`（依赖本机 ffmpeg 与微软雅黑字体；结束卡 `.workbuddy/video/endcard.html` 可用 Chrome 无头截图生成 `endcard.png`）。修改案例标题后需重跑以同步烧录字幕。

### 5. 联系表单（真实提交，Web3Forms 直达邮箱）

`#contact-form` 位于右下角悬浮咨询卡内（首页、案例页、服务页的「填写需求单 / 填写项目咨询」都会打开它）。字段：称呼、联系方式、项目类型、期望上线时间、预算范围、简单说明；另含隐藏的参考案例 `reference` 与蜜罐 `_honey`。

- **提交通道**：`script.js` 顶部 `FORM_CONFIG.web3formsKey = '34ca3440-a5fa-44cb-afd6-585c0da6395c'`，请求 `https://api.web3forms.com/submit`，通知邮件发送到 Web3Forms 账号绑定的邮箱 `1466623341@qq.com`。该 Key 是公开的访问标识（不是密钥），可在 Web3Forms 后台查看提交记录、换绑邮箱或新建 Key。
- **已验证**：2026-12-24 从浏览器端真实提交返回 `200 {"success":true}`，测试邮件已送达 QQ 邮箱（含一条主题为「【官网表单联调】端到端提交测试」的记录；如不需要可在邮箱删除）。
- **成功反馈**：显示咨询编号（如 `BZ-261224-LF5T`）、1–2 个工作日回复承诺与「复制微信」按钮；表单自动重置。若提交失败，自动保留内容并提供「用邮件发送这份需求 / 复制需求到微信」两个兜底按钮，不会让访客白填。
- **可选备用通道**：`FORM_CONFIG.formspreeId` 填入 Formspree 表单 ID 可切换；不填不影响。
- **回复流程建议**：收到通知邮件后先回一句确认（可复制模板：「收到，已看到你的需求，我会在 1–2 个工作日内给你完整方案和报价。——白泽视觉」），再在承诺时间内给完整答复。
- **咨询类似项目**：首页弹窗的「咨询类似项目」与案例页的 `../index.html?case=<id>#contact` 都会把案例名写进 `reference`、预选项目类型、预填说明并打开咨询卡；`?package=<套餐名>` 同样可预选套餐。
- **微信二维码**：`assets/contact/wechat-qr.png` 是编码微信号 `BaiZeVisualStudio` 的二维码（扫码后显示 ID，需复制到微信添加，页面文案已如实写明「扫码识别 ID」）。**建议替换为你微信「我的二维码」的真实截图**（同名覆盖即可，并同步修改 `alt` 文案里的“扫码识别”为“扫码添加”）。全站首页联系区、悬浮咨询卡、案例页侧栏、每个子页底部 CTA 均展示二维码与「一键复制微信号」。

### 6. 其他

- 案例中的片长（`01'45"` 等）、流程说明、交付周期均为示例文案，请按真实业务修改
- **缓存刷新**：`index.html` 引用样式与脚本时带有版本号（`styles.css?v=...`、`script.js?v=...`）。以后修改 CSS/JS 后请把版本号改成新值（如 `20261224a`），否则访客浏览器和 CDN 可能在约 10 分钟内仍用旧文件；只改 HTML 或图片不需要改版本号
- 无障碍：已包含跳转主内容链接、语义化标题层级、表单标签、`aria-live` 提示与键盘关闭弹窗，替换内容时请保留这些属性

---

## 部署（已完成 · 域名 baizesheji.com）

站点已上线：**https://baizesheji.com/**（HTTP 自动跳 HTTPS）。

| 项目 | 当前配置 |
| --- | --- |
| GitHub 仓库 | `https://github.com/zhangbaize-web/baizevisual-site`（Public） |
| Pages 源 | `main` 分支 / `/(root)`，Deploy from a branch |
| 自定义域名 | `baizesheji.com`（仓库根目录 `CNAME` 文件） |
| 域名注册 / 管理 | 腾讯云（注册时间 2026-12-27，到期 2027-12-27，所有者 张泽泉） |
| 名称服务器 | DNSPod：`height.dnspod.net`、`keith.dnspod.net` |

DNSPod 解析记录（2026-12-27 配置，权威解析已生效）：

| 类型 | 主机记录 | 值 | TTL |
| --- | --- | --- | --- |
| A | `@` | `185.199.108.153` | 600 |
| A | `@` | `185.199.109.153` | 600 |
| CNAME | `www` | `zhangbaize-web.github.io.` | 600 |

> DNSPod 免费版对同一子域名的多条 A 记录（负载均衡）有数量限制，目前 `@` 只保留 `185.199.108.153` / `185.199.109.153` 两条（GitHub Pages 可正常识别并签发证书）；若日后升级套餐，可再补 `185.199.110.153`、`185.199.111.153` 两条。GitHub Pages 设置中已开启 **Enforce HTTPS**，`http://` 与 `www` 都会 301 到 `https://baizesheji.com`。旧域名 `baizevisual.dpdns.org` 已不再指向本仓库（访问为 404）。

> 站点源文件在根目录（`index.html`、`styles.css`、`script.js`、`assets/` 等），`deploy/` 是与之对应的发布副本，同时也是一个已初始化的 git 仓库（`main` 分支）。

### 设计团队与个人作品集（2026-12-27）

- **登录系统与客户评价已整体移除**：`account.js`、`account.css`、`profile.html`、`profile.js`、`community.html`、`community.css`、`community-store.js`、`community-ui.js`、`buyer-show-home.js` 均已从仓库与页面删除；顶栏、移动菜单、页脚、sitemap、llms 中不再有「客户评价」与「登录 / 注册」入口，旧地址 `community.html` / `profile.html` 返回 404。
- **主理人档案**：保留占位（姓名、照片、城市、团队构成等资料确认中）。
- **已入驻设计师 · 何雍麟（Anakin）**：资料来自其个人作品集 PDF（2026）。西安美术学院艺术设计硕士（视觉传达艺术方向）、广西外国语学院艺术学学士（艺术设计学）；2022–2023 任广州市啊一柠檬茶餐饮有限公司视觉设计师，2021–2022 任广州市胜狮广告有限公司视觉设计师；擅长品牌视觉、字体设计、Logo 设计、排版设计与书籍装帧，英语 CET-6、日语 N2，熟练 AI / PS / CDR 与 Midjourney。关于页卡片位于 `about.html#designers`，带「查看何雍麟个人作品 →」跳转按钮；其余 2 个席位（视频 / 动效、插画 / AI 视觉）仍为待入驻占位。导航「关于我们」子目录、移动菜单与页脚同步增加「何雍麟作品集」入口。
- **个人作品集页** `designers/heyonglin.html`：履历（教育 / 工作 / 专业方向）+ 四章作品——01 视觉设计（11 图：荣记点心品牌、快去野 2023 阳光出游季、快乐多巴胺、餐饮品牌海报）、02 字体设计（3 图：标题字体与文字组设计）、03 Logo 设计（7 图：品牌标志合集、鳄鱼主题公园、宋韵轩）、04 书籍设计（6 图：六本书籍封面）；点击任意作品可放大查看（原生 `<dialog>` 灯箱）。图片位于 `assets/images/designer/`（27 张 WebP），由 `.workbuddy/designer-heyonglin/build-page.js` 生成页面；原 PDF 不随站点发布，联系电话等隐私信息未放到公网页面。
- **资料维护**：后续如需增删作品，把对应图放进 `assets/images/designer/` 并修改 `.workbuddy/designer-heyonglin/build-page.js` 中的图注数组后重新运行即可。

### 2026-12-25 文案优化（缓存版本 20261226f）

- **首屏与服务卡「结果先行」**：首屏副文、平面 / 视频服务卡改为先说客户能得到什么，规格与参数退到服务卡末尾与 FAQ；平面卡补充「工艺与刀版建议写进交付文件、印刷制作费不含」。
- **套餐区**：按类别拆为价格表：平面设计（新店 ¥6,800 / 新品 ¥9,800 / 品牌焕新 ¥12,800）、室内设计（单空间 ¥4,800 / 全屋 ¥12,800 / 效果图与软装 ¥2,800）、工装空间（门店 ¥18,800 / 品牌空间一体化 ¥28,800）、商业广告片（15 秒 ¥4,800 / 美食 TVC ¥18,800 / 品牌传播片 ¥28,800）；「下单前，你会拿到这些」承诺条放在业务模块卡片下方（报价单、方向确认后再制作、可签合同 / 可开票、分阶段付款）。合同 / 发票 / 退款具体条款仍以报价单与合同为准。
- **口径修正**：超过 30 秒的视频由多段镜头组接；NOVA 耳机（含 3D / CG）与炙夜烧烤（含夜拍合成）标注「不在全 AI 标准套餐内，同类需求可单独评估」；修改轮次统一为「2 轮（方向确认后 1 轮 + 交付前 1 轮），超出按报价单另计」。
- **占位与评价区**：主理人改为「主理人档案 · 档案整理中」，可签合同 / 可开票写入档案字段；设计师三席去掉空字段、保留方向与「席位预留」；评价墙空状态改为「整理中 + 查看案例交付清单 / 加微信看过程文件」，本地体验模式说明收进登录弹窗、个人主页与页脚。
- **导航与 CTA**：菜单编号与页面章节对齐为 01–08（含 FAQ）、顺序改为客户评价在前合作流程在后；主 CTA 统一为「提交需求，拿方案与报价」、套餐按钮统一为「用这个套餐询价」、顶栏与页脚为「提交需求」；「咨询编号」补充用途（凭编号加微信追进度）。
- **缓存版本**：全站统一 `20261226f`；已同步 `deploy/` 并重新打包 `baizevisual-site.zip`。

### 以后怎么更新线上网站

- **方式一（网页上传）**：打开 GitHub 仓库 → Add file → Upload files → 拖入修改后的文件 → Commit changes（上传到子目录时先进入对应目录再上传，例如 `assets/images`）。改完源文件后记得先同步到 `deploy/`。
- **方式二（Git 推送）**：在 `deploy/` 中提交后推送到 `origin main`（需要在本机配置 GitHub 登录凭据 / PAT）。

`deploy/` 中的内容即线上内容：上传到 GitHub 仓库根目录即可，GitHub Pages 会在 1–2 分钟内自动重新部署。

### 搜索引擎收录与 SEO 维护

- **站内基础**：全站 27 个可索引页面（首页 + 20 案例档案 + 案例目录 + 3 服务页 + FAQ + 客户评价），每页均有独立 `title`、`description`、`canonical`、Open Graph、`BreadcrumbList` 与业务对应的结构化数据（`AdvertisingAgency` / `FAQPage` / `Service` / `CreativeWork` / `CollectionPage`）；首页图片均补齐了内容 `alt`；`robots.txt`（显式允许 Baiduspider / Sogou / 360Spider / YisouSpider / Bytespider）、`sitemap.xml`（27 条 URL）与 `llms.txt` 均已上线。
- **主体与关键词定位**：公司主体统一为「广告传媒工作室」（品牌名「白泽视觉 BAIZE VISUAL」，别名「白泽设计」）；精准词「白泽设计 / 白泽视觉」与泛词「找设计 / 找设计公司 / 品牌设计 / 商业广告视频制作」已自然布局在首页 TDK、首屏、FAQ（共 12 条并同步 FAQPage 结构化数据）、服务页与 `llms.txt` 中。
- **卖点与噱头口径（缓存版本 `20261224j`）**：视频线统一以 **Seedance 2.6 影视级 AI 视频模型** 为核心卖点（30 秒一镜到底、最高 4K 10-bit、原生多语言对白与拟音、最多 50 路参考素材、批量可切 Seedance 2.6 Flash），全 AI 制作、无需出镜与实拍；平面线统一为「**超级符号 + 模块化 VI + 货架思维**、货架级包装、会卖货的菜单、Pantone 专色 / 烫金 UV / 击凸工艺」。这些均为方法与工具口径，未虚构奖项、客户或销量；若实际项目使用的模型 / 工艺不同，需同步修改首页服务卡、套餐、FAQ 12、3 个服务页与 `llms.txt`。
- **内容生成器**：修改 `script.js` 中的 `PROJECTS` / `DETAIL_EXTRAS` 或首页 FAQ 后，在项目根目录运行 `node build-seo-pages.js`，即可自动重建全部案例页、服务页、FAQ 页、`sitemap.xml` 与 `llms.txt`，并同步首页 `FAQPage` 结构化数据；随后把变动文件同步到 `deploy/` 并上传 GitHub。
- **主动提交（需登录账号）**：
  1. Google Search Console → 添加「网址前缀资源」`https://baizesheji.com/` → DNS 记录验证（DNSPod 添加 TXT）→ 站点地图提交 `sitemap.xml` → 用「网址检查」请求收录首页与服务页
  2. Bing Webmaster Tools → 可直接「从 Google Search Console 导入」→ 提交 `sitemap.xml`
  3. 百度搜索资源平台（`ziyuan.baidu.com`）→ 注册并添加「网站」`https://baizesheji.com/` → 选择「HTML 标签验证」，把拿到的 `<meta name="baidu-site-verification" content="...">` 粘贴到 `index.html` 中 `canonical` 下方的注释位置 → 验证通过后：普通收录提交 `sitemap.xml` + 「手动提交」首页与核心服务页；拿到 API 推送 token 后可调用百度「API 提交」主动推送新页面
  4. 搜狗站长平台（`zhanzhang.sogou.com`）、360 搜索资源平台（`zhanzhang.so.com`）→ 同样验证站点并提交 `sitemap.xml`
  5. 必应 / 搜狗 / 360 也支持从百度或 Google 资源平台导入部分数据，可先完成百度再逐一提交
- **排名预期（务必了解）**：「白泽设计 / 白泽视觉」这类品牌精准词在收录后较容易争取首页第一，但全网已有其他同名「白泽」广告传媒工作室，需要持续发布同名内容、挂官网外链来强化品牌归属；「找设计」这类泛词竞争极大，任何人都无法保证排第一，可争取的是「找设计公司 + 品牌设计 / 商业广告视频 / 火锅品牌设计」等长尾词曝光。已启用自有域名 `baizesheji.com`（.com，腾讯云注册），但站点仍托管在 GitHub Pages（境外），大陆访问偶有波动，会拖慢抓取；若长期主攻国内搜索，建议后续迁移至国内已备案服务器 + 完成 ICP 备案。
- **权重提升建议**：用真实项目与可公开的客户信息替换示例案例，在微信 / 公众号 / 名片 / 社媒简介 / 知乎 / 小红书 / 百家号挂上官网链接，持续发布真实案例或行业文章，获得自然外部链接；不要购买低质外链或堆砌关键词。
- 若将来再次更换域名，需要同步修改 `index.html`（`canonical`、`og:url`、`og:image`、JSON-LD 里的 `https://baizesheji.com/`）、`build-seo-pages.js` 的 `SITE` 常量、`robots.txt`、`sitemap.xml` 与 `CNAME`，再重新运行生成器（本次 `baizevisual.dpdns.org` → `baizesheji.com` 迁移可用 `.workbuddy/migrate-domain.js` 批量处理）。

若部署在中国大陆服务器上并通过公网访问，请按当地要求完成 ICP 备案并在页脚补充备案号。
