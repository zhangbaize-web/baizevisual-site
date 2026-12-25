#!/usr/bin/env node
/**
 * 白泽视觉 SEO 静态页面生成器
 * 从 index.html（FAQ 区块）与 script.js（PROJECTS / DETAIL_EXTRAS）生成：
 *   - cases/index.html 与 cases/<id>.html（按 5 大设计类别分目录的可索引案例档案页）
 *   - services/graphic-design.html、video-production.html、ai-comic.html、interior-design.html、retail-design.html
 *   - faq.html
 *   - sitemap.xml、llms.txt
 * 并同步首页 FAQPage 结构化数据。
 * 运行：node build-seo-pages.js
 */
const fs = require('fs');
const path = require('path');

const BASE = __dirname;
const SITE = 'https://baizevisual.dpdns.org';
const VER = '20261226c';
const DATE = '2026-12-25';

const read = (p) => fs.readFileSync(path.join(BASE, p), 'utf8');
const write = (p, text) => {
  const full = path.join(BASE, p);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text, 'utf8');
};
const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const ld = (obj) => JSON.stringify(obj).replace(/<\//g, '<\\/');

/* ---------- 平面设计成品图集：直接复用 script.js 中对应案例的成套图集（效果图首位） ---------- */
function renderGraphicKit(project, prefix = '../', label = '平面设计成品图集') {
  const items = project.gallery || [];
  const en = project.category === 'interior' ? 'EFFECT / FLOOR PLAN / MATERIAL / STORAGE'
    : project.category === 'retail' ? 'EFFECT / FLOOR PLAN / MATERIAL / SIGNAGE'
    : 'EFFECT / LOGO / POSTER / VI';
  return `      <section class="seo-section" id="graphic-kit">
        <div class="seo-section__head"><h2>${esc(project.title)} · ${esc(label)}</h2><span>${en}</span></div>
        <div class="graphic-kit__grid">
          ${items.map((g, i) => `<button class="graphic-kit__item" type="button" data-lightbox data-lightbox-caption="${esc(g.caption || `${project.title} 方案成品`)}"><img src="${prefix}${g.image}" alt="${esc(g.alt)}" loading="lazy" decoding="async"><span><b>${String(i + 1).padStart(2, '0')}</b> ${esc((g.caption || '').replace(/^\d+\s*·\s*/, '') || '方案成品')}</span></button>`).join('')}
        </div>
        <p class="graphic-kit__note">点击任意一张可放大查看。以上为「${esc(project.title)}」自研概念案例的成套方案图，首图为空间或品牌效果图，后接单独 LOGO、海报、VI 规范或平面布置、材质色彩、收纳 / 导视等配套图纸。</p>
      </section>`;
}

function extractObject(src, name) {
  const start = src.indexOf(`const ${name} = {`);
  if (start < 0) throw new Error(`Cannot find ${name}`);
  const brace = src.indexOf('{', start);
  let depth = 0, inStr = null, escNext = false;
  for (let i = brace; i < src.length; i++) {
    const c = src[i];
    if (escNext) { escNext = false; continue; }
    if (inStr) {
      if (c === '\\') escNext = true;
      else if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return new Function('return ' + src.slice(brace, i + 1))();
    }
  }
  throw new Error(`Unclosed object ${name}`);
}

const js = read('script.js');
const PROJECTS = extractObject(js, 'PROJECTS');
const EXTRAS = extractObject(js, 'DETAIL_EXTRAS');
const META = extractObject(js, 'CASE_META');
const IDS = Object.keys(PROJECTS).sort((a, b) => PROJECTS[a].index - PROJECTS[b].index);

const CAT_LABEL = { all: '全部案例', graphic: '平面设计', video: '视频制作', ai: 'AI 漫剧', interior: '室内设计', retail: '工装空间' };
const CAT_EN = { graphic: 'GRAPHIC DESIGN', video: 'VIDEO PRODUCTION', ai: 'AI COMIC DRAMA', interior: 'INTERIOR DESIGN', retail: 'COMMERCIAL SPACE' };
const CAT_ORDER = ['graphic', 'video', 'ai', 'interior', 'retail'];
const SAMPLE_EXCEPTIONS = { 'bbq-film': '含夜拍合成', 'nova-headphones': '含 3D / CG 合成' };

function projectOf(id) {
  const p = { ...PROJECTS[id], ...(EXTRAS[id] || {}), ...(META[id] || {}) };
  p.id = id;
  const candidateDetail = p.image.replace(/\.webp$/, '_detail.webp');
  p.detailImage = fs.existsSync(path.join(BASE, candidateDetail))
    ? candidateDetail
    : (p.gallery && p.gallery[1] ? p.gallery[1].image : p.image);
  p.page = `cases/${id}.html`;
  p.concept = true;
  p.badge =
    p.category === 'ai'
      ? '自研概念样片 · AI 辅助创作'
      : p.category === 'video'
        ? '自研概念短片 · AI 辅助创作'
        : '自研概念案例 · 概念提案';
  if (p.category === 'video' || p.category === 'ai') {
    p.video = `assets/video/cases/${id}.mp4`;
    p.videoPoster = `assets/video/cases/${id}.jpg`;
  }
  p.before = p.before || (p.challenge || '').slice(0, 48);
  p.after = p.after || (p.approach || '').slice(0, 48);
  p.scenario = p.scenario || (p.services || []).join(' / ');
  return p;
}

const PACKAGES = [
  {
    no: '01',
    name: '新店视觉启动包',
    fit: '准备开业的新店（单店 / 首店）',
    price: '¥6,800',
    cycle: '2–3 周',
    revision: '2 轮（方向确认后 1 轮集中修改 + 交付前 1 轮细节微调）',
    includes: ['超级符号 + LOGO / VI 基础：一个能被记住的记忆符号，标志、标准字、标准色、辅助图形与基础规范', '会卖货的菜单 1 套：按点单动线排版，含品类分级、招牌标注与价格版式', '货架级包装 / 开业物料 3–5 件：外卖袋、贴纸、杯套、围裙、门头等选 3 类', '开业海报 1 张 + 社媒模板 3 张 + 基础印刷工艺建议'],
    excludes: '门店空间设计、实拍摄影、印刷制作费、额外延展物料',
    adds: 'AI 菜品视觉延展、门店导视、菜单增补、包装打样'
  },
  {
    no: '02',
    name: '新品上市传播包',
    fit: '有新品或营销节点的餐饮品牌',
    price: '¥9,800',
    cycle: '2–3 周',
    revision: '2 轮（主视觉确认后 1 轮集中修改 + 成片交付前 1 轮细节微调）',
    includes: ['新品主视觉 1 套：超级符号延展的横版 + 竖版，适配门店屏与线上', '社媒图 6–9 张：方图 / 竖图按平台裁切', '15 秒竖版短视频 1 条：Seedance 2.6 影视级全 AI 制作，分镜、AI 影像生成、电影感调色、字幕与原生音效，无需出镜', '封面、投放文案与首屏 3 秒钩子建议'],
    excludes: '达人投放与媒介预算、产品包装重做、真人实拍与出镜',
    adds: '追加 15 秒切片 ×2、包装 / 菜单联动、AI 漫剧单集'
  },
  {
    no: '03',
    name: '品牌焕新 / 单条美食 TVC',
    fit: '老店升级，或已有明确视频需求',
    price: '¥12,800 起（焕新）· ¥18,800 起（TVC）',
    cycle: '焕新 3–4 周 · 单条 TVC 2–3 周',
    revision: '2 轮（方向 / 分镜确认后 1 轮集中修改 + 交付前 1 轮细节微调）',
    includes: ['品牌焕新：品牌诊断（现有视觉与触点梳理）+ 超级符号与核心识别焕新（LOGO / 色彩 / 字体 / 版式整体或局部）+ 高频物料 3–5 件', '单条美食 TVC：创意脚本与分镜 + Seedance 2.6 影视级 AI 影像（美食微距、蒸汽与慢镜氛围，4K 10-bit，无需出镜与实拍）', 'TVC 成片：15 / 30 秒主片 + 2 条竖版切片，含电影感调色、原生拟音配乐与字幕'],
    excludes: '媒介投放费、真人实拍与出镜、三维动画与复杂特效',
    adds: '追加竖版切片 ×3、AI 漫剧单集、包装 / 菜单联动'
  }
];
/* 按服务类型区分套餐，避免 AI 漫剧 / 视频页出现餐饮 VI 套餐 */
const SERVICE_PACKAGES = {
  graphic: [
    PACKAGES[0],
    PACKAGES[1],
    {
      id: 'brand-refresh', no: '03', name: '品牌焕新', type: '品牌焕新（诊断 + 识别升级）',
      fit: '老店升级、视觉体系梳理',
      price: '¥12,800 起', cycle: '3–4 周',
      revision: '2 轮（方向确认后 1 轮集中修改 + 交付前 1 轮细节微调）',
      includes: ['品牌诊断：现有视觉与门店 / 外卖 / 社媒触点梳理，找出记忆点缺口', '超级符号 + 核心识别焕新：一个主记忆符号，LOGO、标准色、字体与版式整体或局部升级', '货架级高频物料 3–5 件：菜单、包装、门头、海报等按实际触点选用', '新版模块化视觉应用规范 1 份，便于后续延展'],
      excludes: '门店空间设计、实拍摄影、印刷制作费、媒介投放费',
      adds: 'AI 菜品视觉延展、门店导视、外卖平台视觉联动、包装打样'
    }
  ],
  video: [
    {
      id: 'short-video', no: '01', name: '15 秒竖版短视频', type: '视频制作 / 商业广告片',
      fit: '新品上新、社媒投放、门店屏轮播',
      price: '¥4,800 起', cycle: '1–2 周',
      revision: '2 轮（脚本 / 分镜确认后 1 轮 + 成片交付前 1 轮细节微调）',
      includes: ['15 秒竖版成片 1 条（9:16，适配抖音 / 小红书 / 视频号）', 'Seedance 2.6 影视级全 AI 制作：创意脚本、分镜、AI 影像生成、电影感调色、字幕与原生音效，无需出镜与实拍', '封面与首屏 3 秒钩子建议'],
      excludes: '真人实拍与出镜、达人投放与媒介预算、三维特效',
      adds: '追加 15 秒切片 ×2、横版版本、包装 / 菜单联动'
    },
    {
      id: 'food-tvc', no: '02', name: '单条美食 TVC / 广告片', type: '单条美食 TVC / 广告片',
      fit: '品牌主片、门店投放、招商与外卖首页',
      price: '¥18,800 起', cycle: '2–3 周（全 AI 制作，无需拍摄日）',
      revision: '2 轮（方向 / 分镜确认后 1 轮集中修改 + 交付前 1 轮细节微调）',
      includes: ['创意脚本与分镜 + Seedance 2.6 影视级 AI 影像（美食微距、蒸汽与慢镜氛围，4K 10-bit，无需本人出镜、无需实拍）', '15 / 30 秒主片 1 条，含剪辑、电影感调色、原生拟音配乐与字幕', '竖版切片 2 条，适配社媒与门店屏'],
      excludes: '媒介投放费、真人实拍与出镜、三维动画与复杂特效',
      adds: '追加竖版切片 ×3、AI 漫剧单集、包装 / 菜单联动'
    },
    {
      id: 'brand-film', no: '03', name: '品牌传播片 / 多平台成片包', type: '视频制作 / 商业广告片',
      fit: '品牌形象升级、多平台同步投放',
      price: '¥28,800 起', cycle: '3–4 周（全 AI 制作，无需拍摄日）',
      revision: '2 轮（脚本与分镜确认后 1 轮集中修改 + 交付前 1 轮细节微调）',
      includes: ['品牌脚本、分镜与 Seedance 2.6 影视级 AI 影像（门店场景、产品微距与氛围画面，单段最长 30 秒，无需出镜与实拍）', '30 秒主片 1 条 + 30 秒延展版（由两段 30 秒镜头组接，最长 60 秒），含电影感调色、原生音效配乐、字幕与基础动效', '多平台竖版切片 4 条 + 封面模板'],
      excludes: '媒介投放费、真人实拍与出镜、三维动画与复杂特效',
      adds: '多语种配音、AI 漫剧单集、平面主视觉联动'
    }
  ],
  ai: [
    {
      id: 'ai-pilot', no: '01', name: 'AI 漫剧单集样片', type: 'AI 漫剧 / 剧情短片',
      fit: '先验证风格、角色与节奏，再决定连载',
      price: '¥6,800 起', cycle: '1–2 周',
      revision: '2 轮（角色设定 / 分镜确认后 1 轮 + 成片交付前 1 轮细节微调）',
      includes: ['60–90 秒竖屏成片 1 集，约 25–40 个镜头', '剧本改编与分镜、主角 1–2 位角色设定与场景资产', '配音 / 配乐 / 音效 / 字幕，交付可发布的成片与封面'],
      excludes: '真人实拍、三维建模、超过 2 位主要角色的群戏、后续集数',
      adds: '追加角色、续集单集、多语种配音、竖版切片与封面延展'
    },
    {
      id: 'ai-trial', no: '02', name: 'AI 漫剧试播集（3 集）', type: 'AI 漫剧试播集（3 集）',
      fit: '账号起号、连续剧情测试',
      price: '¥16,800 起（3 集打包）', cycle: '2–3 周',
      revision: '3 轮（角色与分镜确认后 1 轮集中修改 + 每集交付前 1 轮微调）',
      includes: ['3 集 × 60–90 秒竖屏成片，约 60–120 个镜头', '统一角色与场景资产库、贯穿试播集的剧本与分镜', '统一声音风格、配音配乐字幕，附系列封面与切片', '2 集可按单集 ¥6,800 × 2 计（¥13,600）；3 集打包 ¥16,800，比单买省 ¥3,600'],
      excludes: '真人实拍、三维建模、大群戏与复杂打斗、投放预算',
      adds: '追加集数、角色扩展、多语种配音、宣发物料联动'
    },
    {
      id: 'ai-series', no: '03', name: 'AI 漫剧整季 / 连载定制', type: 'AI 漫剧 / 剧情短片',
      fit: '有稳定更新计划的品牌号或内容号',
      price: '按集数与制作规格报价', cycle: '4 周起，按更新节奏排期',
      revision: '每集 2 轮（分镜确认后 1 轮 + 成片交付前 1 轮）',
      includes: ['整季剧本拆解、角色与场景资产库、统一视觉 / 声音规范', '按约定集数交付 60–90 秒竖屏成片，逐集校色与一致性检查', '连载封面、切片与发布节奏建议'],
      excludes: '真人实拍、三维建模、大群戏与复杂打斗、平台投放预算',
      adds: '追加角色与支线、多语种版本、配套平面 / 短视频宣发'
    }
  ],
  interior: [
    {
      id: 'interior-room', no: '01', name: '单空间改造方案', type: '室内设计 / 单空间改造方案',
      fit: '电竞房 / 书房 / 儿童房 / 客厅单间改造',
      price: '¥4,800 起', cycle: '1–2 周',
      revision: '2 轮（平面与风格确认后 1 轮集中修改 + 交付前 1 轮细节微调）',
      includes: ['单空间平面布置与动线建议', '该空间效果图 1–2 张（按视角计）', '材质色卡、灯光色温与基础照明建议', '收纳分格清单与预算结构'],
      excludes: '全屋设计、施工与主材、家电与软装采购',
      adds: '追加空间、全屋效果图、软装清单'
    },
    {
      id: 'interior-home', no: '02', name: '全屋住宅方案', type: '室内设计 / 全屋住宅方案',
      fit: '老房焕新 / 改善三居 / 新式公寓',
      price: '¥12,800 起', cycle: '2–4 周',
      revision: '2 轮（平面动线确认后 1 轮集中修改 + 交付前 1 轮细节微调）',
      includes: ['现场复尺与全屋平面布置、动线优化', '客餐厅、卧室、餐厨等关键空间效果图', '全屋材质色卡、灯光分层与施工避坑提示', '通顶柜体分格、分区收纳清单与软装预算结构'],
      excludes: '施工、主材、定制柜体制作、软装采购',
      adds: '追加效果图视角、施工图深化、现场复尺差旅'
    },
    {
      id: 'interior-visual', no: '03', name: '效果图与软装清单', type: '室内设计 / 效果图与软装清单',
      fit: '已有平面方案，需要效果图或软装落地',
      price: '¥2,800 起', cycle: '1 周',
      revision: '2 轮（视角与材质确认后 1 轮 + 交付前 1 轮细节微调）',
      includes: ['按已有平面方案出效果图（按空间张数计）', '材质与灯光核对，避免与现场条件冲突', '软装选型清单与预算结构建议'],
      excludes: '平面方案设计、施工与采购',
      adds: '追加视角、材质替换、预算清单细化'
    }
  ],
  retail: [
    {
      id: 'retail-store', no: '01', name: '门店空间方案', type: '工装空间 / 门店空间方案',
      fit: '餐饮 / 咖啡 / 茶饮单店',
      price: '¥18,800 起', cycle: '2–4 周',
      revision: '2 轮（平面动线与门头方向确认后 1 轮 + 交付前 1 轮细节微调）',
      includes: ['店铺平面布置、座位规划与顾客动线', '门头立面与室内空间效果图', '商用材质色卡、灯光分层与耐用选型', '导视陈列基础落位与施工避坑提示'],
      excludes: '施工、消防报审、设备与制作费',
      adds: '品牌 VI 联动、全套导视深化、多店复制'
    },
    {
      id: 'retail-brand', no: '02', name: '品牌空间一体化', type: '工装空间 / 品牌空间一体化',
      fit: '新品牌首店 / 连锁升级，平面与空间一起做',
      price: '¥28,800 起', cycle: '4–6 周',
      revision: '2 轮（品牌与空间方向确认后 1 轮 + 交付前 1 轮细节微调）',
      includes: ['品牌 LOGO / VI 转译到空间的门头、材质与色彩规范', '门头立面、室内效果图与导视陈列全套落位', '包装、菜单、外卖物料与空间语言联动核对', '开幕物料清单与多店复制要点'],
      excludes: '施工、消防报审、设备与制作费',
      adds: '多店复制规范、开业传播片'
    }
  ]
};
PACKAGES.forEach((p, i) => { p.id = p.id || ['new-store', 'launch-combo', 'home-tier-03'][i]; });
const ALL = IDS.map(projectOf);

/* ---------- 解析首页 FAQ，生成 FAQPage 结构化数据 ---------- */
function parseFaq(html) {
  const section = html.match(/<section class="section faq"[\s\S]*?<\/section>/);
  if (!section) throw new Error('FAQ section not found in index.html');
  const items = [];
  for (const m of section[0].matchAll(/<details class="faq__item"[^>]*>\s*<summary>(?:<span>\d+<\/span>)?([\s\S]*?)<\/summary>\s*<div class="faq__answer">([\s\S]*?)<\/div>/g)) {
    const question = m[1].replace(/<[^>]+>/g, '').trim();
    const answer = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    items.push({ question, answer });
  }
  if (!items.length) throw new Error('No FAQ items parsed');
  return items;
}
const FAQ = parseFaq(read('index.html'));
const FAQ_JSON = {
  '@type': 'FAQPage',
  '@id': `${SITE}/#faq`,
  mainEntity: FAQ.map((q) => ({
    '@type': 'Question',
    name: q.question,
    acceptedAnswer: { '@type': 'Answer', text: q.answer }
  }))
};
{
  const html = read('index.html');
  const m = html.match(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/);
  if (!m) throw new Error('Home JSON-LD block not found');
  const graph = JSON.parse(m[2]);
  graph['@graph'] = graph['@graph'].filter((node) => node['@type'] !== 'FAQPage');
  const webIdx = graph['@graph'].findIndex((node) => node['@type'] === 'WebSite');
  graph['@graph'].splice(webIdx >= 0 ? webIdx : graph['@graph'].length, 0, FAQ_JSON);
  const formatted = JSON.stringify(graph, null, 2).replace(/<\//g, '<\\/')
    .split('\n').map((line) => '  ' + line).join('\n');
  write('index.html', html.replace(m[0], `${m[1]}\n${formatted}\n  ${m[3]}`));
}

/* ---------- 页面模板 ---------- */
function head({ title, description, canonical, ogImage = `${SITE}/assets/images/og-cover.jpg`, ogType = 'website', depth = 1, jsonld }) {
  const prefix = '../'.repeat(depth);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta name="theme-color" content="#F3EFE6">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:site_name" content="白泽视觉 BAIZE VISUAL">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:image" content="${ogImage}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${canonical}">
  <link rel="icon" type="image/png" href="${prefix}assets/favicon.png">
  <link rel="apple-touch-icon" href="${prefix}assets/apple-touch-icon.png">
  <link rel="stylesheet" href="${prefix}styles.css?v=${VER}">
  <link rel="stylesheet" href="${prefix}seo-pages.css?v=${VER}">
  <script src="${prefix}seo-pages.js?v=${VER}" defer></script>
  <script src="${prefix}account.js?v=${VER}" defer></script>
  <script type="application/ld+json">${ld(jsonld)}</script>
</head>
<body class="seo-page">
  <a class="skip-link" href="#main">跳到主要内容</a>
  <header class="seo-topbar">
    <a class="seo-topbar__brand" href="${prefix}">
      <img src="${prefix}assets/logo/baize-symbol.png" alt="" width="30" height="36">
      <span><strong>白泽视觉</strong><small>BAIZE VISUAL</small></span>
    </a>
    <nav class="seo-topbar__nav" aria-label="页面导航">
      <a href="${prefix}services/graphic-design.html">平面设计</a>
      <a href="${prefix}services/video-production.html">视频制作</a>
      <a href="${prefix}services/ai-comic.html">AI 漫剧</a>
          <a href="${prefix}cases/index.html">案例档案</a>
          <a href="${prefix}faq.html">常见问题</a>
          <a href="${prefix}community.html">客户评价</a>
          <a class="seo-topbar__cta" href="${prefix}index.html#contact">提交需求 ↗</a>
    </nav>
  </header>
  <main id="main">`;
}

function crumbs(items, depth = 1) {
  const prefix = '../'.repeat(depth);
  const links = [`<a href="${prefix}">首页</a>`, ...items.slice(0, -1).map(([label, href]) => `<a href="${href}">${esc(label)}</a>`), `<span aria-current="page">${esc(items[items.length - 1][0])}</span>`];
  return `<nav class="seo-breadcrumb" aria-label="面包屑导航">${links.join('<i aria-hidden="true">/</i>')}</nav>`;
}

function crumbJson(items, url) {
  const list = [[ '首页', `${SITE}/` ], ...items.map(([label, href]) => [label, href.startsWith('http') ? href : `${SITE}/${href.replace(/^\.\.\//, '').replace(/^\//, '')}`])];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: list.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item }))
  };
}

function foot(depth = 1, caseId = '') {
  const prefix = '../'.repeat(depth);
  const consult = `${prefix}index.html${caseId ? `?case=${caseId}` : ''}#contact`;
  return `  </main>
  <section class="seo-cta" aria-labelledby="seo-cta-title">
    <div class="seo-cta__inner">
      <div>
        <p class="seo-kicker" style="color:var(--acid)">START A PROJECT</p>
        <h2 id="seo-cta-title">有项目要做？先拿方向与报价。</h2>
        <p>提交后会立即显示咨询编号；主创会在 1–2 个工作日内先回方向和范围，再给报价。可签合同、可开票、分阶段付款。也可以直接加微信或发邮件：1466623341@qq.com · 微信 BaiZeVisualStudio · 支持全国远程协作。</p>
        <div class="seo-cta__actions">
          <a class="seo-cta__btn" href="${consult}">提交需求，拿方案与报价 ↗</a>
          <button class="seo-cta__btn seo-cta__btn--ghost" type="button" data-copy="BaiZeVisualStudio" data-copy-msg="微信号已复制，打开微信搜索添加">复制微信号</button>
          <a class="seo-cta__btn seo-cta__btn--ghost" href="mailto:1466623341@qq.com">直接发邮件</a>
        </div>
      </div>
      <figure class="seo-qr">
        <img src="${prefix}assets/contact/wechat-qr.png" alt="白泽视觉微信号文本二维码：扫码显示 BaiZeVisualStudio，非官方名片码，可复制后在微信搜索添加" width="480" height="480" loading="lazy">
        <figcaption>
          <span>扫码识别 ID · 复制后搜索添加</span>
          <strong>BaiZeVisualStudio</strong>
          <small>或点「复制微信号」，在微信「添加朋友」里搜索添加</small>
        </figcaption>
      </figure>
    </div>
  </section>
  <footer class="seo-footer">
    <div class="seo-footer__inner">
      <span>© 2026 白泽设计·白泽视觉 BAIZE VISUAL · 广告传媒工作室 · 平面设计 × 视频制作 × AI 漫剧</span>
      <span><a href="${prefix}">返回首页</a> · <a href="${prefix}cases/index.html">全部案例</a> · <a href="${prefix}index.html#packages">套餐与起价</a> · <a href="${prefix}faq.html">常见问题</a> · <a href="${prefix}community.html">客户评价</a> · <a href="${prefix}sitemap.xml">站点地图</a></span>
    </div>
  </footer>
</body>
</html>
`;
}

function hero({ kicker, title, lead, tags = [], ghost = 'BAIZE', crumb, actions = true, depth = 1 }) {
  const prefix = '../'.repeat(depth);
  return `    <section class="seo-hero">
      <div class="seo-hero__ghost" aria-hidden="true">${esc(ghost)}</div>
      <div class="seo-hero__inner">
        ${crumb}
        <p class="seo-kicker">${esc(kicker)}</p>
        <h1 class="seo-h1">${title}</h1>
        <p class="seo-lead">${lead}</p>
        ${tags.length ? `<div class="seo-tags">${tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
        ${actions ? `<div class="seo-hero__actions"><a class="btn btn--ink" href="${prefix}index.html#contact" data-magnetic>提交需求，拿方案与报价 ↗</a><a class="link-arrow" href="${prefix}cases/index.html"><span>浏览案例档案</span><i aria-hidden="true">→</i></a></div>` : ''}
      </div>
    </section>
`;
}

/* ---------- 1. 案例档案页 ---------- */
for (const p of ALL) {
  const canonical = `${SITE}/${p.page}`;
  const url = p.page;
  const title = `${p.title} ${p.sub}｜${p.categoryLabel}概念案例 - 白泽视觉`;
  const description = `白泽视觉${p.categoryLabel}自研概念案例《${p.title} · ${p.sub}》：${p.before.slice(0, 46)}…含起点与结果、做法、${p.video ? '15 秒概念片段、' : ''}创意亮点与交付清单。`;
  const related = (p.related || []).map(projectOf).filter(Boolean);
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      crumbJson([['案例档案', `${SITE}/cases/index.html`], [`${p.title} ${p.sub}`, canonical]], url),
      {
        '@type': 'CreativeWork',
        '@id': `${canonical}#work`,
        name: `${p.title} ${p.sub}`,
        headline: `${p.title} ${p.sub}`,
        description: `${p.before} ${p.after} ${p.challenge}`,
        abstract: `${p.title} ${p.sub} 为白泽视觉自研概念案例（${p.badge}），非商业客户成片。`,
        image: `${SITE}/${p.image}`,
        dateCreated: p.year,
        inLanguage: 'zh-CN',
        genre: p.categoryLabel,
        keywords: [...p.services, p.categoryLabel, p.title, '概念案例'].join('、'),
        creator: { '@id': `${SITE}/#studio` },
        publisher: { '@id': `${SITE}/#studio` },
        url: canonical
      }
    ]
  };
  let html = head({ title, description, canonical, ogImage: `${SITE}/${p.image}`, ogType: 'article', jsonld });
  html += hero({
    kicker: `CASE ${String(p.index).padStart(2, '0')} · ${CAT_EN[p.category]} · 自研概念案例`,
    title: `${esc(p.title)}<br><em>${esc(p.sub)}</em>`,
    lead: `${esc(p.before)}`,
    tags: [p.badge, p.categoryLabel, p.year, ...(SAMPLE_EXCEPTIONS[p.id] ? [`样片：${SAMPLE_EXCEPTIONS[p.id]}，不在标准套餐内`] : []), ...p.services],
    ghost: `0${p.index}`,
    crumb: crumbs([['案例档案', 'index.html'], [`${p.title} ${p.sub}`, '']], 1)
  });
  html += `    <div class="seo-main">
      <section class="seo-section">
        <figure style="margin:0">
          <img class="case-cover" src="../${p.image}" alt="${esc(p.alt)}" width="1600" height="1168" fetchpriority="high">
          <figcaption class="case-caption">${esc(p.alt)}</figcaption>
        </figure>
        <div class="case-notice" role="note">
          <strong>${esc(p.badge)}</strong>
          <p>本页为团队自研概念案例${p.category === 'ai' ? '与 AI 辅助创作样片' : p.category === 'video' ? '与 AI 辅助创作概念短片' : p.category === 'interior' || p.category === 'retail' ? '与空间装修概念方案' : '与概念提案'}，用于展示方法、审美与交付标准；非真实客户委托，正式商业项目在取得客户授权后脱敏展示。${SAMPLE_EXCEPTIONS[p.id] ? `<br><strong>样片说明：</strong>本样片${SAMPLE_EXCEPTIONS[p.id]}，不在全 AI 标准套餐内，同类需求可单独评估。` : ''}</p>
        </div>
        <div class="case-consult">
          <a class="btn btn--ink" href="../index.html?case=${p.id}#contact">咨询类似项目（已带入案例名） ↗</a>
          <a class="link-arrow" href="../index.html#packages"><span>查看套餐与参考起价</span><i aria-hidden="true">→</i></a>
        </div>
      </section>

      ${p.gallery && p.gallery.length ? renderGraphicKit(p, '../', p.category === 'interior' ? '室内设计成套方案图' : p.category === 'retail' ? '工装空间成套方案图' : '平面设计成品图集') : ''}

      ${p.video ? `<section class="seo-section" id="clip">
        <div class="seo-section__head"><h2>概念片段 · 15 秒</h2><span>WATCH · 15 SEC</span></div>
        <video class="case-video" controls playsinline preload="metadata" poster="../${p.videoPoster}" width="960" height="540">
          <source src="../${p.video}" type="video/mp4">
          <a href="../${p.video}">打开 15 秒概念片段</a>
        </video>
        <p class="case-video-caption">${esc(p.badge)} · 非商业成片。15 秒片段由概念画面动态重剪，用于展示镜头节奏与调色方向；完整提案版见下方交付清单，支持 9:16 竖版切片。</p>
      </section>` : ''}

      <section class="seo-section case-grid-2">
        <div class="case-blocks">
          <article class="case-block">
            <h3><span>01</span> 面临的课题</h3>
            <p>${esc(p.challenge)}</p>
          </article>
          <article class="case-block">
            <h3><span>02</span> 我们的做法</h3>
            <p>${esc(p.approach)}</p>
          </article>
          <article class="case-block case-shift">
            <h3><span>03</span> 从什么状态，到什么结果</h3>
            <div class="case-shift__grid">
              <div class="case-shift__col"><span>起点 / BEFORE</span><p>${esc(p.before)}</p></div>
              <div class="case-shift__arrow" aria-hidden="true">→</div>
              <div class="case-shift__col case-shift__col--after"><span>结果 / AFTER</span><p>${esc(p.after)}</p></div>
            </div>
            <p class="case-evidence-note">以上为概念设定与产出说明。</p>
          </article>
          <article class="case-block">
            <h3><span>04</span> 创意与执行亮点</h3>
            <ul class="case-highlights">${(p.highlights || []).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
          </article>
        </div>
        <aside>
          <div class="seo-section__head"><h2>项目规格</h2><span>SPECS</span></div>
          <dl class="case-specs">
            <div><dt>项目性质</dt><dd>自研概念案例 · 非商业成片</dd></div>
            ${(p.specs || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
          </dl>
          <div class="seo-section__head" style="margin-top:28px"><h2>微信咨询</h2><span>WECHAT</span></div>
          <div class="seo-qr seo-qr--inline">
            <img src="../assets/contact/wechat-qr.png" alt="白泽视觉微信号文本二维码：扫码显示 BaiZeVisualStudio，非官方名片码，可复制后在微信搜索添加" width="480" height="480" loading="lazy">
            <div>
              <span>扫码显示 ID · 复制后搜索添加</span>
              <strong>BaiZeVisualStudio</strong>
              <button class="seo-copy" type="button" data-copy="BaiZeVisualStudio" data-copy-msg="微信号已复制，打开微信搜索添加">一键复制微信号</button>
            </div>
          </div>
          <div class="seo-section__head" style="margin-top:28px"><h2>服务标签</h2><span>SERVICES</span></div>
          <div class="seo-tags">${p.services.map((s) => `<span>${esc(s)}</span>`).join('')}</div>
        </aside>
      </section>

      <section class="seo-section case-grid-2">
        <div>
          <div class="seo-section__head"><h2>交付内容</h2><span>DELIVERABLES</span></div>
          <ul class="case-list">${p.deliverables.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
          ${p.deliveryNote ? `<p class="seo-prose" style="margin-top:18px;font-size:13px">交付说明：${esc(p.deliveryNote)}</p>` : ''}
        </div>
        <div>
          <div class="seo-section__head"><h2>${p.category === 'interior' || p.category === 'retail' ? '另一空间视角' : '配套物料细节'}</h2><span>DETAIL</span></div>
          <figure style="margin:0">
            <img class="case-cover" src="../${p.detailImage}" alt="${esc(p.title)} ${p.category === 'interior' || p.category === 'retail' ? '另一空间视角效果图' : '配套物料与质感细节特写'}" width="1200" height="992" loading="lazy" decoding="async">
            <figcaption class="case-caption">${esc(p.title)} ${p.category === 'interior' || p.category === 'retail' ? '另一空间视角效果图' : '配套物料与质感细节特写'}</figcaption>
          </figure>
        </div>
      </section>

      ${related.length ? `<section class="seo-section">
        <div class="seo-section__head"><h2>相关案例</h2><span>RELATED WORK</span></div>
        <div class="case-related">
          ${related.map((r) => `<a class="case-related__card" href="${r.id}.html"><img src="../${r.image}" alt="${esc(r.alt)}" width="1600" height="1168" loading="lazy" decoding="async"><div class="case-related__body"><small>${esc(r.badge)}</small><strong>${esc(r.title)} ${esc(r.sub)}</strong></div></a>`).join('')}
        </div>
      </section>` : ''}
    </div>
`;
  html += foot(1, p.id);
  write(p.page, html);
}

/* ---------- 2. 案例目录页 ---------- */
{
  const canonical = `${SITE}/cases/index.html`;
  const title = '全部案例档案｜平面设计、视频制作、AI 漫剧、室内设计与工装空间 - 白泽视觉';
  const description = `浏览白泽视觉全部 ${ALL.length} 个自研概念案例：平面设计、商业广告片、AI 漫剧、不同风格的室内设计装修方案，以及餐饮咖啡茶饮工装空间方案；每个案例均含效果图、平面图纸、起点与结果、做法及交付清单。`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      crumbJson([['案例档案', canonical]], 'cases/index.html'),
      {
        '@type': 'CollectionPage',
        '@id': `${canonical}#collection`,
        name: title,
        description,
        url: canonical,
        inLanguage: 'zh-CN',
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: ALL.length,
          itemListElement: ALL.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: `${p.title} ${p.sub}`, url: `${SITE}/${p.page}` }))
        }
      }
    ]
  };
  let html = head({ title, description, canonical, jsonld });
  html += hero({
    kicker: `SELECTED WORK / ${ALL.length} CASES`,
    title: '全部案例<em>档案</em>',
    lead: `按 5 个设计大类子目录浏览白泽视觉的 ${ALL.length} 个自研概念案例：平面设计、视频制作、AI 漫剧、室内设计与工装空间。每个案例都有独立页面，完整记录「起点 → 结果」、课题、做法、成套效果图与平面图纸、交付清单；所有案例均为概念提案或 AI 辅助创作样片，用于展示方法与交付标准。`,
    tags: [`全部 ${ALL.length}`, ...CAT_ORDER.map((c) => `${CAT_LABEL[c]} ${String(ALL.filter((p) => p.category === c).length).padStart(2, '0')}`), '自研概念案例'],
    ghost: 'WORK',
    crumb: crumbs([['案例档案', '']], 1)
  });
  html += `    <div class="seo-main">
      <nav class="seo-filter-bar" aria-label="按设计大类查看案例">
        <a class="is-active" href="index.html">全部 ${ALL.length}</a>
        ${CAT_ORDER.map((cat) => `<a href="index.html#${cat}">${CAT_LABEL[cat]} ${String(ALL.filter((p) => p.category === cat).length).padStart(2, '0')}</a>`).join('\n        ')}
      </nav>
      ${CAT_ORDER.map((cat) => `
      <section class="seo-section" id="${cat}">
        <div class="seo-section__head"><h2>${CAT_LABEL[cat]}</h2><span>${CAT_EN[cat]} · ${ALL.filter((p) => p.category === cat).length} CASES</span></div>
        <div class="seo-card-grid">
          ${ALL.filter((p) => p.category === cat).map((p) => `<a class="seo-card" href="${p.id}.html"><img src="../${p.image}" alt="${esc(p.alt)}" width="1600" height="1168" loading="lazy" decoding="async"><div class="seo-card__body"><div class="seo-card__meta"><span>${esc(p.badge)}</span><span>${esc(p.year)}</span></div><h3>${esc(p.title)} · ${esc(p.sub)}</h3><p>${esc(p.scenario)} · ${esc(p.services.join(' / '))}</p></div></a>`).join('')}
        </div>
      </section>`).join('')}
    </div>
`;
  html += foot(1);
  write('cases/index.html', html);
}

/* ---------- 3. FAQ 页 ---------- */
{
  const canonical = `${SITE}/faq.html`;
  const title = '常见问题｜餐饮品牌设计、广告片与 AI 漫剧的周期、报价与交付 - 白泽视觉';
  const description = '白泽视觉常见问题：餐饮品牌设计、商业广告片与 AI 漫剧的参考起价、制作周期、修改轮次、交付清单、付款方式、合同与发票、异地协作。参考起价 ¥4,800 起，可签合同、可开票。';
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [crumbJson([['常见问题', canonical]], 'faq.html'), FAQ_JSON]
  };
  let html = head({ title, description, canonical, depth: 0, jsonld });
  html += hero({
    kicker: 'FAQ / 常见问题',
    title: '合作之前，<em>你大概会问这些</em>',
    lead: '这里把服务范围、套餐与参考起价、制作周期、修改轮次、交付标准、付款与开票一次说清楚。还有具体问题，直接提交需求单、发邮件或加微信；主创会在 1–2 个工作日内先回方向与范围，再给报价。',
    tags: ['平面设计报价', '广告片周期', '餐饮品牌设计', 'AI 漫剧'],
    ghost: 'FAQ',
    crumb: crumbs([['常见问题', '']], 0),
    depth: 0
  });
  html += `    <div class="seo-main">
      <section class="seo-section">
        <div class="faq__list">
          ${FAQ.map((f, i) => `<details class="faq__item"${i === 0 ? ' open' : ''}><summary><span>${String(i + 1).padStart(2, '0')}</span>${esc(f.question)}</summary><div class="faq__answer"><p>${esc(f.answer)}</p></div></details>`).join('')}
        </div>
      </section>
      <section class="seo-section">
        <div class="seo-section__head"><h2>继续了解</h2><span>EXPLORE</span></div>
        <div class="seo-card-grid">
          <a class="seo-card" href="services/graphic-design.html"><div class="seo-card__body"><div class="seo-card__meta"><span>GRAPHIC</span><span>服务详情</span></div><h3>平面设计与餐饮品牌全案</h3><p>品牌识别、包装菜单、门店物料与交付清单</p></div></a>
          <a class="seo-card" href="services/video-production.html"><div class="seo-card__body"><div class="seo-card__meta"><span>VIDEO</span><span>服务详情</span></div><h3>商业广告片与短视频制作</h3><p>全 AI 视频制作、无需出镜，脚本到多平台成片</p></div></a>
          <a class="seo-card" href="services/ai-comic.html"><div class="seo-card__body"><div class="seo-card__meta"><span>AI COMIC</span><span>服务详情</span></div><h3>AI 漫剧制作</h3><p>写实动画与纯真人写实两种风格</p></div></a>
        </div>
      </section>
    </div>
`;
  html += foot(0);
  write('faq.html', html);
}

/* ---------- 4. 服务落地页 ---------- */
const SERVICES = [
  {
    file: 'services/graphic-design.html',
    kicker: 'SERVICE 01 / GRAPHIC DESIGN',
    h1: '广告传媒工作室｜<em>超级符号与货架级餐饮品牌全案设计</em>',
    lead: '白泽视觉（白泽设计）是一家广告传媒工作室，专做餐饮与新消费品牌：先帮你找到店里最该被记住的那个符号，再用模块化 VI 把它铺满包装、菜单、门头、围裙和外卖页——顾客 3 秒认出你，店员照着用不跑偏，印刷厂拿到文件就能印。火锅、烧烤、咖啡、新茶饮、烘焙、面馆、海鲜等品类都适用；Pantone 专色、烫金 UV、击凸与刀版只给建议、写进交付文件，印刷制作费不含。',
    tags: ['平面设计', '超级符号', '餐饮品牌设计', '货架级包装设计', '模块化 VI', 'LOGO / VI 设计', '菜单设计', '印刷工艺落地'],
    ghost: 'GRAPHIC',
    desc: '白泽视觉（白泽设计）是广告传媒工作室，专做餐饮与新消费品牌平面设计：用超级符号 + 模块化 VI 把门店、包装、菜单、门头与外卖页做成 3 秒能被认出、会卖货的视觉；覆盖火锅、烧烤、咖啡、新茶饮、烘焙、面馆等品类，工艺与刀版建议写进交付文件（印刷制作费不含），参考起价 ¥6,800 起，8 个平面设计概念案例可查。',
    cat: 'graphic',
    table: [
      ['超级符号与 VI', '品牌定位与口号、可被 3 秒记住的超级符号、LOGO 设计、标准色与字体规范、辅助图形、模块化应用规范'],
      ['货架级包装设计', '火锅底料与礼盒、杯型与外卖袋、烘焙纸袋与贴纸、食品零售包装结构，含 Pantone 专色 / 烫金 UV / 击凸等工艺建议'],
      ['会卖货的菜单与版式', '堂食菜单、锅底分级与食材图标、招牌菜视觉权重、外卖菜单、桌卡、价格卡与点单动线排版'],
      ['门店与活动物料', '门头灯箱、围裙、海报、易拉宝、开业与节庆活动主视觉延展，一次设计多场景复用'],
      ['电商与社媒视觉', '店铺首页、商品主图详情、海报模板、小红书 / 抖音图文版式规范']
    ],
    deliverables: [
      '品牌定位与超级符号方向提案（含情绪板、记忆点与货架测试思路）',
      '超级符号 + LOGO 与 VI 基础规范、标准色 / 字体 / 图形系统',
      '按应用场景展开的货架级包装、会卖货菜单、门店与线上物料设计',
      '印刷用 CMYK 文件、Pantone 专色建议、可编辑源文件与多平台切图',
      '纸张、烫金 / UV / 击凸等工艺与刀版建议，以及上线协助（修改轮次见套餐说明，超出另计）'
    ],
    steps: [
      ['01', '需求沟通', '了解品类、门店阶段、目标客群、货架与外卖场景，确认工作范围、周期与报价。'],
      ['02', '方向提案', '给出品牌关键词、超级符号、情绪板与主视觉草案，方向确认后再展开，减少反复。'],
      ['03', '系统延展', '用模块化 VI 从核心符号延展到包装、菜单、门店与线上物料，保持跨场景一致又高效复用。'],
      ['04', '印前交付', '按印刷与线上用途分文件夹整理源文件、切图与专色 / 工艺说明，协助落地。']
    ],
    faqIds: [0, 2, 4, 5, 6]
  },
  {
    file: 'services/video-production.html',
    kicker: 'SERVICE 02 / VIDEO PRODUCTION',
    h1: '商业广告片与美食 TVC｜<em>Seedance 2.6 影视级全 AI 制作，无需出镜</em>',
    lead: '白泽视觉承接商业广告片、美食 TVC、品牌形象片、产品创意片与信息流短视频：不用搭棚、不用请演员、不用排拍摄日。你给产品图、卖点和要投的渠道，我们先出创意与分镜、用关键帧锁定画面风格，再用 Seedance 2.6 逐镜头生成、精修、调色、配音配乐；30 秒主片 + 竖版切片，2–3 周交付。单条最长 30 秒连续一镜到底、最高 4K 10-bit、10 多种语言原生对白与环境拟音、最多 50 路参考素材保持产品 / 角色 / Logo 一致；超过 30 秒的版本由多段镜头组接。',
    tags: ['商业广告片', 'AI 广告片', 'Seedance 2.6', '影视级 AI 视频', '4K 10-bit', '无需出镜', '美食 TVC', '品牌形象片', '产品短视频'],
    ghost: 'VIDEO',
    desc: '白泽视觉用 Seedance 2.6 全 AI 制作商业广告片、美食 TVC、产品创意片、品牌形象片与信息流短视频：不搭棚、不请演员、不排拍摄日；单条最长 30 秒、4K 10-bit、原生对白与拟音，最多 50 路参考素材保持一致，交付主片与抖音 / 视频号 / 外卖平台竖版版本。参考起价：15 秒短视频 ¥4,800 起、单条美食 TVC ¥18,800 起。',
    cat: 'video',
    table: [
      ['商业广告片 / TVC', '30 秒品牌主片、新品上市广告、门店氛围与食欲感美食微距，以 Seedance 2.6 影视级模型生成'],
      ['产品与品牌影片', '产品创意片、品牌形象片、文旅短片、品牌故事短片，无需本人出镜'],
      ['信息流短视频', '抖音 / 视频号 / 外卖平台竖版素材、卖点切片、开箱与制作过程类短内容；多语言 / 批量版本可另行核价'],
      ['AI 影像制作', '创意脚本、分镜脚本、画面风格与光影规范、关键帧锁定、Seedance 2.6 逐镜头生成与一致性精修'],
      ['后期与交付', '粗剪与精剪、电影感调色、原生拟音与混音、配乐、字幕包装、横版 / 竖版 / 方版多规格输出']
    ],
    deliverables: [
      '创意脚本与分镜脚本，确认画面、镜头与节奏后再进入生成',
      'Seedance 2.6 影视级 AI 影像制作（单条最长 30 秒、4K 10-bit、最多 50 路参考锁定一致性，无需出镜与实拍；超过 30 秒由多段镜头组接）',
      '主片成片（如 30 秒 TVC）与 15 秒 / 30 秒竖版投放切片',
      '电影感调色、原生对白与环境拟音、配乐与字幕包装',
      '按抖音、视频号、外卖平台与门店屏幕输出对应规格版本'
    ],
    steps: [
      ['01', '创意与脚本', '明确核心卖点、投放渠道与时长，输出创意方向与分镜脚本。'],
      ['02', '锁定画面规范', '定色调、光影、菜品与场景呈现，先出关键帧与参考素材让你确认风格，无需筹备拍摄与出镜。'],
      ['03', 'Seedance 2.6 生成与后期', '逐镜头生成并精修画面一致性，完成剪辑、电影感调色、原生音效与配乐混音。'],
      ['04', '多版本交付', '按投放平台切出横竖版本，附封面与字幕规范，协助上线。']
    ],
    faqIds: [1, 2, 4, 5, 6, 10]
  },
  {
    file: 'services/ai-comic.html',
    kicker: 'SERVICE 03 / AI COMIC DRAMA',
    h1: 'AI 漫剧制作｜<em>写实动画与纯真人写实风格，影视级生成</em>',
    lead: '白泽视觉做两种风格的 AI 漫剧：写实动画风格（玄幻、古风、武侠、悬疑）与纯真人写实风格（都市情感、生活、悬疑）。先用一集样片验证风格、角色与节奏——单集样片 ¥6,800 起（1–2 周）；试播集 3 集打包 ¥16,800（单集 ¥6,800，分买 ¥20,400；2 集按单集价 ¥13,600），整季 / 连载按集数与规格报价。全流程覆盖剧本、角色三视图 / 场景资产库、分镜、Seedance 2.6 逐镜头生成与精修、配音配乐与竖版成片。',
    tags: ['AI 漫剧制作', '写实动画', '纯真人写实', 'Seedance 2.6', 'AI 短剧', '角色设定', '竖屏连载'],
    ghost: 'AI',
    desc: '白泽视觉提供写实动画与纯真人写实两种风格的 AI 漫剧制作：剧本、角色三视图、场景资产、分镜、Seedance 2.6 逐镜头生成精修、配音配乐与竖版成片。适合先试一集再决定周更：单集样片 ¥6,800 起、3 集试播集打包 ¥16,800、整季按集数定制。',
    cat: 'ai',
    table: [
      ['写实动画风格', '国漫电影级材质与光影，人物适度风格化，适合玄幻、古风、武侠、悬疑题材'],
      ['纯真人写实风格', '真实皮肤、手部与光影质感，贴近实拍剧集，适合都市情感、生活与悬疑题材'],
      ['前期设定', '剧本与分集梗概、人物小传、角色三视图与表情库、场景与光影 LUT 规范'],
      ['画面制作', '关键帧概念图锁定 → Seedance 2.6 图生视频与多参考延展镜头（最多 50 路参考）→ 逐镜头校正朝向与一致性 → 逐帧精修'],
      ['声音与交付', '原生对白 / 后期配音、环境音、原创配乐、EP 成片与竖版切片、追更预告与平台封面']
    ],
    deliverables: [
      '世界观、人物小传与分集剧本 / 梗概',
      '角色三视图、表情库与场景美术规范（保证连载一致性）',
      '分镜脚本与镜头运动设计',
      'Seedance 2.6 影视级生成 + 逐帧精修的单集成片与竖版切片 × 3',
      '配音、环境音、配乐、字幕、追更预告与平台封面'
    ],
    steps: [
      ['01', '定题材与风格', '确认写实动画或纯真人写实、受众平台与更新节奏，完成剧本与角色设定。'],
      ['02', '锁定美术规范', '先产出角色三视图、表情库与场景概念图，作为所有镜头的统一基准。'],
      ['03', '逐镜头生成精修', '用 Seedance 2.6 参考素材能力保持人物与场景一致，逐帧校正五官、手部、服饰与建筑。'],
      ['04', '成片与连载包装', '完成剪辑、配音配乐、调色与封面切片，交付可发布的竖屏内容。']
    ],
    faqIds: [3, 4, 5, 6]
  },
  {
    file: 'services/interior-design.html',
    kicker: 'SERVICE 04 / INTERIOR DESIGN',
    h1: '室内设计｜<em>小红书高赞风格的住宅方案与落地图纸</em>',
    lead: '白泽视觉的室内设计按生活方式定制：老房焕新、改善三居、电竞房、新式公寓、侘寂奶油、轻法式奶油、中古复古与意式深色等风格都能做。先理顺采光、动线与收纳，再统一材质色卡、灯光层次与软装清单；每套方案交付空间效果图、平面布置与动线图、材质色彩与灯光方案、收纳分区与预算结构，方便直接找工长施工或自行落地。',
    tags: ['室内设计', '电竞房设计', '新式公寓', '侘寂奶油风', '轻法式奶油', '中古复古风', '意式深色极简', '老房焕新', '改善型住宅', '平面布置图', '软装清单'],
    ghost: 'INTERIOR',
    desc: '白泽视觉提供多风格室内设计与装修方案：老房焕新、改善三居、电竞房、新式公寓、侘寂奶油、轻法式奶油、中古复古与意式深色的空间效果图、平面布置图、材质色彩与灯光方案、通顶收纳清单与预算结构。站内 9 套自研概念方案展示方法，设计费按面积与改造范围单独评估。',
    cat: 'interior',
    table: [
      ['多风格住宅方案', '按生活方式定制：老房焕新、改善三居、电竞房、新式公寓、侘寂奶油、轻法式奶油、中古复古与意式深色，先解决采光、动线与收纳'],
      ['平面布置与动线', '现场复尺、墙体与门窗调整建议、家具与柜体尺寸、入户到各功能区日常动线'],
      ['空间效果图', '客厅、主卧、餐厨、书房等关键空间的效果图，用于确认材质、颜色与整体氛围'],
      ['材质色彩与灯光', '全屋色卡与面积占比、地面墙面与柜门材质选型、基础 / 重点 / 氛围三层灯光色温'],
      ['收纳与软装清单', '玄关、客厅、餐厨、卧室、阳台分区收纳表，软装选型、预算结构建议与施工避坑提示']
    ],
    deliverables: [
      '现场复尺与平面布置、动线优化方案',
      '关键空间效果图（客厅 / 卧室 / 餐厨 / 书房）',
      '全屋材质色卡、灯光分层与施工避坑提示',
      '定制柜体尺寸与分区收纳清单',
      '软装选型与预算结构建议（施工与主材费不含）'
    ],
    steps: [
      ['01', '房屋与需求沟通', '确认城市、面积、房龄、家庭成员、预算区间与最想解决的痛点。'],
      ['02', '平面与动线方案', '先出平面布置与动线，确认采光、收纳与房间分配，再进入立面与效果图。'],
      ['03', '效果图与材质灯光', '统一材质色卡、灯光色温与软装基调，避免东拼西凑。'],
      ['04', '清单化交付', '交付柜体分格、收纳清单、预算结构与施工提示，方便本地工长落地。']
    ],
    faqIds: [0, 2, 4, 5, 6],
    customPricing: false,
    pricingNote: '室内设计按建筑面积、房龄与改造范围单独评估',
    pricingText: '不同于平面 / 视频标准套餐，装修方案涉及现场复尺、拆改与机电条件，设计费在沟通房屋情况后出具一页报价单。站内九套不同风格概念方案用于展示交付标准与审美方向，不代表已完成的真实住宅委托。'
  },
  {
    file: 'services/retail-design.html',
    kicker: 'SERVICE 05 / COMMERCIAL SPACE',
    h1: '工装空间｜<em>餐饮、咖啡与茶饮门店的品牌一体化设计</em>',
    lead: '白泽视觉的工装空间面向要开店的餐饮与新消费品牌：把已经做好的 LOGO、配色与包装语言直接转译成门头、等位区、吧台、导视和陈列。先定消防、排烟、点单与出餐动线，再定材质灯光和打卡点，让顾客线上认得出、线下愿意进、进店拍得出。鼎沸火锅、山野咖啡、青柠茶事三套自研概念门店方案展示完整做法。',
    tags: ['工装设计', '店铺设计', '餐饮空间设计', '咖啡店设计', '茶饮门店', '门头设计', '品牌 VI 落地', '导视陈列'],
    ghost: 'RETAIL',
    desc: '白泽视觉提供餐饮、咖啡与茶饮门店的工装空间设计：店铺平面与顾客动线、门头立面与室内效果图、商用材质灯光、空间导视陈列及与品牌 VI、包装、外卖物料统一的落地清单。以鼎沸火锅、山野咖啡、青柠茶事三套自研概念门店展示方法，设计费按场地条件与面积单独评估。',
    cat: 'retail',
    table: [
      ['餐饮与零售门店', '火锅、烧烤、咖啡、新茶饮等堂食、快取与街角门店，兼顾品牌形象与经营效率'],
      ['平面与经营动线', '等位、点单、出品、取餐、结账与外卖分流，座位数规划与后场仓储布置'],
      ['门头与空间效果图', '门头立面、等位区、吧台、卡座与外摆效果图，确认进店第一印象与出片效果'],
      ['材质色彩与灯光', '按商用高频选用耐污耐磨材质，基础 / 重点 / 氛围三层灯光，兼顾照度与氛围'],
      ['导视陈列与 VI 落地', '门头灯箱、桌卡、菜单板、打卡墙、取餐口与打包物料，与平面 VI 同版式']
    ],
    deliverables: [
      '店铺平面布置、座位规划与顾客动线图',
      '门头立面与室内空间效果图',
      '商用材质色卡、灯光分层与避坑清单',
      '空间导视与陈列落位图',
      '与 LOGO、包装、菜单、外卖物料统一的落地核对清单'
    ],
    steps: [
      ['01', '场地与业态沟通', '确认面积、商圈、业态、排烟 / 消防 / 水电条件与预计座位或产能。'],
      ['02', '平面与动线先行', '先定点单、出品、取餐与外卖分流，避免开业后堵门或反复改造。'],
      ['03', '门头与空间效果图', '把品牌超级符号与配色转译成门头、等位区、吧台和打卡点。'],
      ['04', '导视落地清单', '交付材质灯光与导视陈列清单，与包装、菜单和外卖物料统一核对。']
    ],
    faqIds: [0, 2, 4, 5, 6],
    customPricing: false,
    pricingNote: '工装空间按场地条件、业态与面积单独评估',
    pricingText: '门店设计须先核对消防、排烟、食安与物业要求，设计费在了解场地与经营需求后出具一页报价单。站内三套概念门店方案用于展示「品牌 + 空间」一体化方法，不代表已完成的真实门店委托；施工、设备与制作费不含。'
  }
];

function renderPackages(list = PACKAGES, prefix = '../') {
  return `      <section class="seo-section" id="packages">
        <div class="seo-section__head"><h2>套餐与参考起价</h2><span>PACKAGES</span></div>
        <div class="seo-packages">
          ${list.map((p) => `<article class="seo-package">
            <div class="seo-package__top"><span>${p.no}</span><small>${esc(p.fit)}</small></div>
            <h3>${esc(p.name)}</h3>
            <p class="seo-package__price">${esc(p.price)}</p>
            <dl class="seo-package__meta"><div><dt>周期</dt><dd>${esc(p.cycle)}</dd></div><div><dt>修改</dt><dd>${esc(p.revision)}</dd></div></dl>
            <ul>${p.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            <p class="seo-package__extra"><strong>不含</strong>${esc(p.excludes)}<br><strong>可加</strong>${esc(p.adds)}</p>
            <a class="seo-cta__btn" href="${prefix}index.html?package=${encodeURIComponent(p.name)}&amp;id=${encodeURIComponent(p.id)}#packages">用这个套餐询价 ↗</a>
          </article>`).join('')}
        </div>
        <p class="seo-package-foot">以上均为参考起价，不含超出约定工作范围的加项；正式报价单会写明交付清单、排期、修改轮次、付款节点与合同 / 发票信息。预算有限可以先做最急需的一件，按范围报价。需要快速批量草稿或多语言版本时，可切 Seedance 2.6 Flash 并重新核价；超过 30 秒的主片由多段镜头组接，按范围报价。</p>
        <div class="seo-assure" role="group" aria-label="下单前你会拿到">
          <p class="seo-assure__title">下单前，你会拿到这些</p>
          <div class="seo-assure__grid">
            <article><b>一页报价单</b><p>交付清单、排期、修改轮次与付款节点，一次写清。</p></article>
            <article><b>方向确认后再制作</b><p>先看脚本 / 分镜 / 关键帧，方向不对不往下做。</p></article>
            <article><b>可签合同、可开票</b><p>合同 / 保密约定与发票，按报价单确认抬头与票种。</p></article>
            <article><b>分阶段付款</b><p>启动定金 + 方向确认 + 交付尾款，比例写进报价单。</p></article>
          </div>
        </div>
      </section>
`;
}

for (const s of SERVICES) {
  const canonical = `${SITE}/${s.file}`;
  const cases = ALL.filter((p) => p.category === s.cat);
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      crumbJson([['服务详情', canonical]], s.file),
      {
        '@type': 'Service',
        '@id': `${canonical}#service`,
        name: s.h1.replace(/<[^>]+>/g, ''),
        description: s.desc,
        serviceType: s.tags.join('、'),
        provider: { '@id': `${SITE}/#studio` },
        areaServed: { '@type': 'Country', name: '中国' },
        url: canonical,
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: '服务内容',
          itemListElement: s.table.map(([name, desc]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, description: desc, provider: { '@id': `${SITE}/#studio` } } }))
        }
      },
      {
        '@type': 'FAQPage',
        mainEntity: s.faqIds.map((i) => ({
          '@type': 'Question',
          name: FAQ[i].question,
          acceptedAnswer: { '@type': 'Answer', text: FAQ[i].answer }
        }))
      }
    ]
  };
  let html = head({ title: `${s.h1.replace(/<[^>]+>/g, '')} - 白泽视觉`, description: s.desc, canonical, jsonld });
  html += hero({
    kicker: s.kicker,
    title: s.h1,
    lead: s.lead,
    tags: s.tags,
    ghost: s.ghost,
    crumb: crumbs([['服务详情', '']], 1)
  });
  html += `    <div class="seo-main">
      ${s.cat === 'graphic' ? renderGraphicKit(PROJECTS['hotpot-brand'], '../', '平面设计成品图集') : s.cat === 'interior' ? renderGraphicKit(PROJECTS['interior-esports'], '../', '室内设计成套方案图') : s.cat === 'retail' ? renderGraphicKit(PROJECTS['retail-hotpot'], '../', '工装空间成套方案图') : ''}
      <section class="seo-section">
        <div class="seo-section__head"><h2>服务范围</h2><span>WHAT WE DO</span></div>
        <table class="seo-table"><tbody>${s.table.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
      </section>

${s.customPricing ? `<section class="seo-section" id="packages">
        <div class="seo-section__head"><h2>报价方式与服务范围</h2><span>SCOPE &amp; PRICING</span></div>
        <div class="case-notice" role="note"><strong>${esc(s.pricingNote || '按项目范围单独评估')}</strong><p>${esc(s.pricingText || '')}</p></div>
        <p class="seo-prose" style="margin-top:16px">可签合同、可开票，按「方案确认 → 深化设计 → 交付」分阶段付款；正式报价单会写清交付清单、排期、修改轮次与付款节点。施工、主材、设备与制作费不含在设计费内，按本地施工方或供应商实际报价执行。</p>
      </section>` : renderPackages(SERVICE_PACKAGES[s.cat] || PACKAGES, '../')}
      <section class="seo-section case-grid-2">
        <div>
          <div class="seo-section__head"><h2>你会拿到什么</h2><span>DELIVERABLES</span></div>
          <ul class="case-list">${s.deliverables.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
        </div>
        <div>
          <div class="seo-section__head"><h2>周期与报价</h2><span>PRICING</span></div>
          <div class="seo-prose">
            <p>项目按实际工作范围报价。本页对应套餐参考起价：${(SERVICE_PACKAGES[s.cat] || PACKAGES).map((p) => `${esc(p.name)} ${esc(p.price)}`).join('、')}。确认需求、投放渠道与预算范围后，会给出明确的报价单与排期表，写明交付清单、修改轮次与付款节点；可签合同、可开票，采用分阶段付款。</p>
            <p>可先填写 <a href="../index.html#contact">项目咨询卡</a>提交需求（提交后拿到咨询编号，凭编号可在微信追进度）；主创会在 1–2 个工作日内先回方向与范围，再给报价。也可发邮件到 <a href="mailto:1466623341@qq.com">1466623341@qq.com</a> / 微信 BaiZeVisualStudio。</p>
            <p><a href="../faq.html">查看全部常见问题与报价说明 →</a></p>
          </div>
        </div>
      </section>

      <section class="seo-section">
        <div class="seo-section__head"><h2>合作流程</h2><span>PROCESS</span></div>
        <div class="seo-steps">${s.steps.map(([n, t, d]) => `<article class="seo-step"><b>${n}</b><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join('')}</div>
      </section>

      <section class="seo-section">
        <div class="seo-section__head"><h2>相关案例（${cases.length}）</h2><span>SELECTED WORK</span></div>
        <div class="seo-card-grid">
          ${cases.map((p) => `<a class="seo-card" href="../${p.page}"><img src="../${p.image}" alt="${esc(p.alt)}" width="1600" height="1168" loading="lazy" decoding="async"><div class="seo-card__body"><div class="seo-card__meta"><span>${esc(p.categoryLabel)}</span><span>${esc(p.year)}</span></div><h3>${esc(p.title)} · ${esc(p.sub)}</h3><p>${esc(p.services.join(' / '))}</p></div></a>`).join('')}
        </div>
      </section>

      <section class="seo-section">
        <div class="seo-section__head"><h2>常见问题</h2><span>FAQ</span></div>
        <div class="faq__list">
          ${s.faqIds.map((i, idx) => `<details class="faq__item"${idx === 0 ? ' open' : ''}><summary><span>${String(idx + 1).padStart(2, '0')}</span>${esc(FAQ[i].question)}</summary><div class="faq__answer"><p>${esc(FAQ[i].answer)}</p></div></details>`).join('')}
        </div>
      </section>
    </div>
`;
  html += foot(1);
  write(s.file, html);
}

/* ---------- 5. sitemap.xml 与 llms.txt ---------- */
const PAGES = [
  ['', '1.0', 'weekly'],
  ['services/graphic-design.html', '0.9', 'monthly'],
  ['services/video-production.html', '0.9', 'monthly'],
  ['services/ai-comic.html', '0.8', 'monthly'],
  ['cases/index.html', '0.9', 'weekly'],
  ...ALL.map((p) => [p.page, '0.7', 'monthly']),
  ['faq.html', '0.7', 'monthly'],
  ['community.html', '0.6', 'weekly']
];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map(([p, pr, cf]) => `  <url>
    <loc>${SITE}/${p}</loc>
    <lastmod>${DATE}</lastmod>
    <changefreq>${cf}</changefreq>
    <priority>${pr}</priority>
  </url>`).join('\n')}
</urlset>
`);

write('llms.txt', `# 白泽设计 · 白泽视觉 BAIZE VISUAL

> 广告传媒工作室（亦称「白泽设计」），主营平面设计 × 视频制作 × AI 漫剧，服务全国客户，支持远程协作。平面端以超级符号 + 模块化 VI + 货架思维打造货架级包装与会卖货的菜单；视频端以 Seedance 2.6 影视级 AI 视频模型为核心引擎，30 秒一镜到底、最高 4K 10-bit、原生对白与拟音，全 AI 制作，无需本人出镜、无需实拍与演员场地。适合正在找设计、找广告视频制作或找餐饮品牌全案的客户。
> 官网：${SITE}｜邮箱：1466623341@qq.com｜微信：BaiZeVisualStudio
> 说明：站内 ${ALL.length} 个案例均为团队自研概念案例与 AI 辅助创作样片，不代表已交付的商业客户项目；不包含真实客户名称、评价或销量数据。

## 核心服务
- 平面设计：超级符号与品牌定位、模块化 VI / LOGO 视觉识别、餐饮品牌全案、货架级包装设计、会卖货的菜单与海报版式、门店物料、电商与社媒视觉，含 Pantone 专色 / 烫金 UV / 击凸等印刷工艺落地
- 视频制作（Seedance 2.6 影视级全 AI 制作、无需出镜与实拍）：商业广告片、美食 TVC、产品创意片、品牌形象片、抖音 / 视频号信息流短视频；30 秒连续镜头、4K 10-bit、原生多语言对白与环境拟音、最多 50 路参考锁定一致性，批量版本可切 Seedance 2.6 Flash
- AI 漫剧：写实动画风格与纯真人写实风格，剧本、角色三视图、场景规范、分镜、Seedance 2.6 画面生成精修、配音配乐与竖版成片
- 室内设计：老房焕新、改善三居、电竞房、新式公寓、侘寂奶油、轻法式奶油、中古复古、意式深色等风格，效果图、平面布置与动线、材质色彩与灯光、收纳清单与预算结构（详见 services/interior-design.html）
- 工装空间：餐饮、咖啡与茶饮门店的品牌一体化空间设计，店铺平面与动线、门头与室内效果图、导视陈列落位（详见 services/retail-design.html）

## 套餐与参考起价（按服务类型区分，按范围报价）
- 平面设计：新店视觉启动包 ¥6,800 起、新品上市传播包 ¥9,800 起、品牌焕新 ¥12,800 起（详见 services/graphic-design.html）
- 视频制作：15 秒竖版短视频 ¥4,800 起、单条美食 TVC / 广告片 ¥18,800 起、品牌传播片 / 多平台成片包 ¥28,800 起（详见 services/video-production.html）
- AI 漫剧：单集样片 ¥6,800 起、试播集 3 集打包 ¥16,800（单集 ¥6,800，3 集单买 ¥20,400，2 集按单集价 ¥13,600）、整季 / 连载定制按集数与规格报价（详见 services/ai-comic.html）
- 室内设计：单空间改造方案 ¥4,800 起、全屋住宅方案 ¥12,800 起、效果图与软装清单 ¥2,800 起（详见 services/interior-design.html）\n- 工装空间：门店空间方案 ¥18,800 起、品牌空间一体化 ¥28,800 起（详见 services/retail-design.html）\n- 室内与工装最终按面积、房龄 / 场地条件与改造范围核价，施工、主材、设备与制作费不含

## 首页精选 6 个案例
${ALL.filter((p) => ['hotpot-brand', 'bbq-brand', 'coffee-film', 'ai-anime', 'interior-shanghai', 'retail-hotpot'].includes(p.id)).map((p) => `- ${p.title} ${p.sub}（${p.scenario}）：${p.before} → ${p.after}｜${SITE}/${p.page}`).join('\n')}

## 服务页面
- 平面设计与餐饮品牌全案：${SITE}/services/graphic-design.html
- 商业广告片与视频制作：${SITE}/services/video-production.html
- AI 漫剧制作：${SITE}/services/ai-comic.html
- 室内设计（多风格住宅装修方案）：${SITE}/services/interior-design.html
- 工装空间（店铺与商业空间）：${SITE}/services/retail-design.html
- 常见问题（周期 / 报价 / 套餐 / 交付）：${SITE}/faq.html
- 客户评价（注册后上传合作成品的图片或短视频，并写评价）：${SITE}/community.html
- 全部案例档案：${SITE}/cases/index.html

## 案例档案（${ALL.length}，均为自研概念案例；按平面设计 / 视频制作 / AI 漫剧 / 室内设计 / 工装空间 5 大类分目录）
${ALL.map((p) => `- ${p.title} ${p.sub}（${p.categoryLabel}，${p.badge}）：${SITE}/${p.page}`).join('\n')}
- 注：炙夜烧烤（夜场）与 NOVA 耳机（3D）样片含实拍 / 三维合成，不在全 AI 标准套餐内，同类需求可单独评估。

## Showreel
- 39 秒概念混剪（含原创合成配乐，无声可通过画面字幕理解）：${SITE}/assets/video/showreel.mp4
- 12 条视频与 AI 案例各附 15 秒概念片段，例如：${SITE}/assets/video/cases/hotpot-film.mp4

## 合作与联系
流程：聊清楚 → 定方向 → 做出来 → 交到手；方向确认后再进入制作。提交需求单后立即显示咨询编号；主创会在 1–2 个工作日内先回方向与范围，再给报价，凭编号加微信可追进度。可签合同、可开票、分阶段付款。着急可加微信并备注「官网咨询」。
需求单字段：称呼、联系方式、项目类型、期望上线时间、预算范围、简单说明（从案例页进入会自动带上案例名）。
邮箱 1466623341@qq.com，微信 BaiZeVisualStudio。
`);

console.log(`Generated: ${ALL.length} case pages, 1 case index, ${SERVICES.length} service pages, 1 FAQ page, sitemap.xml (${PAGES.length} URLs), llms.txt; FAQ JSON-LD items: ${FAQ.length}`);
