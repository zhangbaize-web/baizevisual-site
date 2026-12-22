/* ==========================================================================
   白泽视觉 BAIZE VISUAL — Interactions
   - Sticky header & active nav
   - Scroll reveal
   - Case filtering & detail modal
   - Showreel preview (auto-mixed case stills)
   - Mobile menu dialog
   - Contact form -> mailto draft
   - Copy-to-clipboard, toast, custom cursor label
   ========================================================================== */
(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------
     Shared helpers
     ------------------------------------------------------------------ */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  let toastTimer = 0;
  const toastEl = $('#toast');

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
  }

  function lockScroll() {
    if (document.body.classList.contains('is-locked')) return;
    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    document.body.style.setProperty('--sbw', `${scrollbarWidth}px`);
    document.body.classList.add('is-locked');
  }

  function unlockScroll() {
    document.body.classList.remove('is-locked');
    document.body.style.removeProperty('--sbw');
  }

  /* ------------------------------------------------------------------
     Header state & active nav link
     ------------------------------------------------------------------ */
  const header = $('#site-header');
  const navLinks = $$('.nav__link');
  const navMap = new Map(navLinks.map((link) => [link.dataset.nav, link]));

  function onScrollHeader() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 20);
    if (window.scrollY < 140) {
      navLinks.forEach((link) => link.classList.remove('is-active'));
    }
  }

  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => link.classList.remove('is-active'));
          const activeLink = navMap.get(entry.target.id);
          if (activeLink) activeLink.classList.add('is-active');
        });
      },
      { rootMargin: '-42% 0px -52% 0px', threshold: 0 }
    );

    ['about', 'services', 'work', 'process', 'contact'].forEach((id) => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* ------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------ */
  const revealEls = $$('.reveal');
  if (!('IntersectionObserver' in window) || prefersReducedMotion) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.06 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------
     Case filtering
     ------------------------------------------------------------------ */
  const filterButtons = $$('.filter');
  const projectCards = $$('.project');
  let activeFilter = 'all';

  function layoutProjectOffsets() {
    let visibleIndex = 0;
    projectCards.forEach((card) => {
      if (card.hidden) {
        card.classList.remove('is-offset');
        return;
      }
      card.classList.toggle('is-offset', visibleIndex % 2 === 1);
      visibleIndex += 1;
    });
  }

  function applyFilter(filter, options = {}) {
    const { scroll = false, animate = true } = options;
    const valid = filter === 'all' || filter === 'graphic' || filter === 'video' || filter === 'ai';
    if (!valid) return;

    activeFilter = filter;

    filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    let order = 0;
    projectCards.forEach((card) => {
      const matches = filter === 'all' || card.dataset.category === filter;
      card.hidden = !matches;
      if (!matches) return;

      card.classList.add('is-visible');
      if (animate && !prefersReducedMotion && typeof card.animate === 'function') {
        card.animate(
          [
            { opacity: 0, transform: 'translateY(26px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ],
          {
            duration: 640,
            delay: order * 70,
            easing: 'cubic-bezier(0.22, 0.75, 0.22, 1)',
            fill: 'backwards'
          }
        );
      }
      order += 1;
    });

    layoutProjectOffsets();

    if (scroll) {
      const workSection = document.getElementById('work');
      if (workSection) {
        workSection.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
      }
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all'));
  });

  $$('[data-jump-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.jumpFilter || 'all', { scroll: true });
    });
  });

  layoutProjectOffsets();

  /* ------------------------------------------------------------------
     Project data & modal
     ------------------------------------------------------------------ */
  const PROJECTS = {
    'hotpot-brand': {
      index: 1,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '鼎沸火锅',
      sub: '品牌视觉与包装系统',
      image: 'assets/images/hotpot-brand.webp',
      alt: '鼎沸火锅品牌视觉：朱红底料包装袋、米白礼盒、铜锅红油锅底与鲜切牛肉置于暖色石面',
      services: ['品牌策略', 'VI 系统', '底料包装', '菜单设计'],
      challenge:
        '鼎沸火锅从社区街边店开进商场，老客认的是那口红油，新客看到的却只是又一家火锅店。它需要一套既保留川渝烟火气、又能同时管住门店、外卖与零售底料的视觉系统。',
      approach:
        '我们从「一锅沸腾」出发，把翻滚的红油、升腾的蒸汽与九宫格的秩序提炼成一枚旋涡火纹徽章，用朱红、米白与炭黑建立高识别配色。大字标与带方言感的短句版式负责热闹，清晰的锅底分级与食材图标负责专业；这套语言一路延展到菜单、围裙、门头，以及可以带回家的底料零售装。',
      deliverables: [
        '品牌定位与口号梳理',
        '主视觉与「沸腾」火纹徽章',
        '火锅底料零售包装 4 款',
        '菜单 / 桌卡 / 围裙 / 外卖贴纸',
        '门头灯箱与社媒模板'
      ]
    },
    'hotpot-film': {
      index: 2,
      category: 'video',
      categoryLabel: '视频制作',
      year: '2026',
      title: '鼎沸火锅',
      sub: '品牌 TVC 商业广告片 · 00\'30"',
      image: 'assets/images/hotpot-film.webp',
      alt: '火锅商业广告片画面：筷子夹起毛肚浸入翻滚的红油锅底，热气升腾',
      services: ['广告创意', '美食摄影', '剪辑调色'],
      challenge:
        '火锅广告很容易拍成「食材大合集」，但鼎沸想让人记住的是「一桌人、一口锅」的热闹。30 秒里既要讲清牛油锅底与鲜切食材，又要留下夜宵场景的情绪，还得能拆成竖版信息流素材。',
      approach:
        '我们用「沸腾」当节奏器：牛油在铜锅里慢慢融化，辣椒与花椒下锅爆香，毛肚在红油里七上八下，最后落到满桌碰杯。镜头从微距推到群像，同期声放大咕嘟声、涮筷声与笑声；暖橙色的食欲与夜色青的克制对比，让屏幕这头也能闻到香。',
      deliverables: [
        '30 秒 TVC 创意与分镜',
        '美食微距 + 门店夜场拍摄',
        '主片 00\'30" + 15" 竖版 × 3',
        '声音设计 / 配乐 / 调色',
        '抖音 / 视频号 / 外卖平台投放版'
      ]
    },
    'ai-anime': {
      index: 3,
      category: 'ai',
      categoryLabel: 'AI 漫剧',
      year: '2026',
      title: '山海夜行',
      sub: 'AI 漫剧 · 写实动画风格',
      image: 'assets/images/ai-anime.webp',
      alt: 'AI 漫剧《山海夜行》写实动画画面：雨夜古街红灯笼下，束发佩剑的年轻剑客回身望向镜头',
      services: ['AI 剧本', '角色设定', '写实动画', '配音配乐'],
      challenge:
        '《山海夜行》是一部玄幻向的 AI 漫剧：主角要在一集 80 秒里立住性格，画面还要接近国漫电影的写实动画质感。最大的难题是角色一致性——同一张脸、同一身衣甲，要在 30 多个镜头里都不跑形；同时单集周期必须压进两周，才能支撑周更。',
      approach:
        '我们为角色建立三视图、表情库与材质规范（皮肤、金属、布料），先用 AI 生成关键帧，再以图生视频补足动作与镜头运动，并由分镜师逐镜头校正朝向与兵器。打斗段落加入手持感运镜与速度线，高光与雾气统一成青蓝夜色加灯笼暖橙的电影级调色——保留写实动画的质感，也保留漫剧该有的爽感。',
      deliverables: [
        '世界观与角色小传梳理',
        '写实动画角色三视图与表情库',
        'EP01 成片 01\'20" + 竖版切片 × 3',
        '配音 / 环境音 / 原创配乐',
        '下集预告与平台封面'
      ]
    },
    'ai-live': {
      index: 4,
      category: 'ai',
      categoryLabel: 'AI 漫剧',
      year: '2026',
      title: '未接来电',
      sub: 'AI 漫剧 · 纯真人写实风格',
      image: 'assets/images/ai-live.webp',
      alt: 'AI 漫剧《未接来电》纯真人写实画面：夜晚便利店内，穿米色风衣的年轻女性接听电话、神情警觉',
      services: ['AI 剧本', '真人写实', '分镜剪辑', '配音配乐'],
      challenge:
        '纯真人写实的 AI 漫剧最怕「一眼假」：眼神、手指、口型和光影只要有一处不对，观众就会出戏。《未接来电》想在都市悬疑赛道做出接近实拍的质感，还要保持每周两集的更新节奏。',
      approach:
        '我们先按实拍流程做人物定妆与光影 LUT 参考，再批量生成真人级镜头：统一演员脸型与服装细节，逐镜头精修手部、眼神与口型，并用胶片颗粒和自然肤质把 AI 痕迹藏起来。表演强调微表情与呼吸节奏，冷白日光灯与窗外霓虹红蓝对撞，让便利店的日常感变成悬疑的压迫感。',
      deliverables: [
        '人物小传与定妆参考',
        '真人写实镜头生成与逐帧精修',
        'EP01 成片 00\'55" + 竖版切片 × 3',
        '配音 / 口型对齐 / 环境音设计',
        '平台封面与追更预告'
      ]
    },
    'coffee-brand': {
      index: 5,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '山野咖啡',
      sub: '品牌焕新与包装系统',
      image: 'assets/images/coffee-brand.webp',
      alt: '山野咖啡包装：米白色咖啡袋、橙色咖啡杯与咖啡豆置于暖色石材上',
      services: ['品牌策略', '视觉识别', '包装设计'],
      challenge:
        '山野咖啡原本是一个只在本地市集出现的精品咖啡摊。它需要一套能进入精品货架、也能在社交媒体被一眼认出的视觉系统，而不是另一张「山系风」的通用脸。',
      approach:
        '我们从「把山野装进口袋」出发，设计了一个由太阳、山峰与波纹组成的徽章式图形，用炭黑与朱橙在米白包装上建立强对比。粗颗粒纸张质感、统一的信息层级与模块化标签系统，让不同豆种可以低成本延展，同时保持货架上的整体识别度。',
      deliverables: [
        '品牌定位与命名梳理',
        '主视觉与徽章图形',
        '包装系统（3 款豆种）',
        '杯套 / 贴纸 / 手提袋',
        '电商详情页模板'
      ]
    },
    'coffee-film': {
      index: 6,
      category: 'video',
      categoryLabel: '视频制作',
      year: '2026',
      title: '山野咖啡',
      sub: '品牌形象片 · 01\'00"',
      image: 'assets/images/coffee-film.webp',
      alt: '品牌形象片画面：浓缩咖啡从手柄流入米白咖啡杯，热气与金色逆光交织',
      services: ['脚本策划', '摄影', '后期制作'],
      challenge:
        '当包装已经会「说话」，影片需要回答另一个问题：这一杯咖啡，为什么值得等？在不能依赖大段口播的前提下，如何让人感受到咖啡的温度与讲究？',
      approach:
        '以「萃取」为线索，用微距、蒸汽与逆光把一杯浓缩的诞生拍成一场小小的仪式。剪辑节奏由慢到快，再回到安静；声音设计突出咖啡油脂的细响与环境声，让观众在 60 秒里感到温度。',
      deliverables: [
        '创意脚本与分镜',
        '棚拍 + 门店场景拍摄',
        '主片 01\'00" + 15" 切条 × 3',
        '调色 / 声音设计 / 混音',
        '竖版适配与字幕'
      ]
    },
    'bbq-brand': {
      index: 7,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2025',
      title: '炙夜烧烤',
      sub: '品牌识别与夜宵季物料',
      image: 'assets/images/bbq-brand.webp',
      alt: '炙夜烧烤品牌视觉：炭黑包装盒与牛皮纸菜单、搪瓷盘烤串和一杯啤酒，背景是炭火',
      services: ['品牌识别', '包装与菜单', '夜宵季主视觉'],
      challenge:
        '从路边摊升级成夜宵小馆，炙夜最怕的是「贵了却还像摊」：既想甩掉油烟味的廉价感，又不能丢掉炭火现烤的江湖气。同时，它需要把烤串、精酿和夜宵套餐卖成一整套组合。',
      approach:
        '视觉用「炭火橙 × 深夜蓝 × 米白」讲夜晚与火的关系：标志从火星和斜签中提炼出利落的火纹图形，粗黑大字与手写菜单并置，既有秩序也有烟火气。防油牛皮纸串袋、搪瓷盘与发光灯箱延续同一套语言，夜宵季海报用一句「今夜开烤」把时段变成理由。',
      deliverables: [
        '品牌定位与命名建议',
        '主标识与火星纹样',
        '烤串纸袋 / 锡纸盒 / 围裙',
        '菜单、桌牌与套餐组合视觉',
        '门头灯箱与夜宵季系列海报'
      ]
    },
    'bbq-film': {
      index: 8,
      category: 'video',
      categoryLabel: '视频制作',
      year: '2025',
      title: '炙夜烧烤',
      sub: '夜宵季商业广告片 · 00\'20"',
      image: 'assets/images/bbq-film.webp',
      alt: '烧烤商业广告片画面：牛肉串与青葱在炭火上滋滋作响，火星与火焰在夜色中升起',
      services: ['创意脚本', '夜拍执行', '剪辑调色'],
      challenge:
        '夜宵季只有 20 秒，要在划手机的瞬间把人看饿，还要讲清「炭火现烤」这块招牌。客户希望这条片子既能投信息流，也能剪成门店大屏的循环素材。',
      approach:
        '全片让火来做节拍器：炭火明灭、油脂滴落爆起火星、撒料的手、举杯的碰撞，快切与慢动作交替推进。冷调的蓝调夜空把炭火橙衬得更烫，最后 3 秒落到门店灯箱与套餐信息，把「馋」推向「现在就去」。',
      deliverables: [
        '20 秒商业广告脚本与分镜',
        '炭火微距 + 门店夜拍',
        '主片 00\'20" + 6" 竖版 × 3',
        '拟音设计与节奏剪辑',
        '外卖平台 / 社媒 / 大屏循环版'
      ]
    },
    'festival-poster': {
      index: 9,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '浮光艺术节',
      sub: '主视觉与海报系统',
      image: 'assets/images/festival-poster.webp',
      alt: '浮光艺术节主视觉海报：橙色太阳、钴蓝圆弧与几何图形',
      services: ['主视觉', '海报系统', '活动物料'],
      challenge:
        '一个以「光」为命题的城市艺术节，需要在信息繁杂的街头，用一张海报让人停下来。它既要足够当代，又不能显得冷漠；既要热闹，也要有秩序。',
      approach:
        '主视觉以朱橙太阳与钴蓝圆弧构成视觉中心，叠加网点、错版与星芒元素，在复古印刷质感里保留当代节奏。系统可延展至 3:4、1:1 与横版场景，从户外大牌到票根、工作证都保持统一识别。',
      deliverables: [
        '主视觉与色彩系统',
        '系列海报 3 款',
        '票务与导视物料',
        '社媒模板与动态海报',
        '周边延展（帆布袋 / 贴纸）'
      ]
    },
    'nova-headphones': {
      index: 10,
      category: 'video',
      categoryLabel: '视频制作',
      year: '2026',
      title: 'NOVA 耳机',
      sub: '产品创意片 · 00\'45"',
      image: 'assets/images/nova-headphones.webp',
      alt: 'NOVA 耳机产品创意片画面：黑色头戴式耳机悬浮在蓝橙光线交织的深色空间',
      services: ['概念创意', '3D 视觉', '动效合成'],
      challenge:
        '一款主打降噪与沉浸感的新耳机，要在没有参数口播的情况下，让人「看见」声音。影片既要有科技感，又不能变成冷冰冰的参数演示。',
      approach:
        '我们用一圈钴蓝光环代表声场，让产品悬浮在深色空间里，橙色轮廓光勾出耳罩的体量。极简场景与精密的光线运动，把卖点转译为直觉的视觉体验；45 秒里只讲一件事：戴上它，世界安静下来。',
      deliverables: [
        '概念分镜与动态预演',
        '产品 CG 与场景搭建',
        '主片 00\'45" + 竖版 15" × 2',
        '动效合成与调色',
        '发布会暖场循环版'
      ]
    },
    'fragrance-brand': {
      index: 11,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2025',
      title: '栖木香氛',
      sub: '品牌识别与电商视觉',
      image: 'assets/images/fragrance-brand.webp',
      alt: '栖木香氛产品视觉：两瓶琥珀色与浅绿色香水置于洞石上，瓶标带抽象叶脉图形',
      services: ['品牌识别', '包装设计', '电商视觉'],
      challenge:
        '一个新晋东方香氛品牌，希望在不过度堆砌传统符号的前提下，建立安静、有质感、可被记住的品牌形象，并让产品在同质化的电商页面里脱颖而出。',
      approach:
        '视觉围绕「回到植物生长的节奏」展开：以低饱和鼠尾草绿、琥珀色与暖米白建立色谱，瓶标只保留一片抽象叶脉图形。包装采用可回收纸浆内托与无塑封结构，电商视觉延续同一套自然光与石材语言。',
      deliverables: [
        '品牌故事与识别系统',
        '瓶身与包装设计',
        '香卡 / 礼盒 / 快递盒',
        '电商主图与详情页',
        '社媒内容模板'
      ]
    },
    'lake-film': {
      index: 12,
      category: 'video',
      categoryLabel: '视频制作',
      year: '2026',
      title: '向湖而行',
      sub: '文旅短片 · 01\'45"',
      image: 'assets/images/lake-film.webp',
      alt: '文旅短片画面：晨雾笼罩的湖面上，一人划着小木船前行',
      services: ['创意脚本', '拍摄执行', '剪辑调色'],
      challenge:
        '目的地不缺风景，缺的是一个让人想出发的理由。如何在 105 秒里，让一座安静的湖不只停留在「好看」，而是变成一种让人想亲身体验的生活状态？',
      approach:
        '我们把镜头交给一条小船：清晨、薄雾、桨声。全片用克制的旁白和大量环境声，把「慢下来」变成可感知的旅行体验。成片同时剪出横版形象片与竖版社媒短片，兼顾品牌调性与传播效率。',
      deliverables: [
        '创意脚本与分镜',
        '2 天拍摄执行',
        '主片 01\'45" + 竖版 30" × 3',
        '调色与声音设计',
        '字幕与多平台版本'
      ]
    }
  };

  const projectOrder = Object.keys(PROJECTS);
  const projectModal = $('#project-modal');
  const modalMedia = projectModal ? $('.project-modal__media', projectModal) : null;
  const modalImage = $('#modal-image');
  const modalTitle = $('#modal-title');
  const modalBody = projectModal ? $('.project-modal__body', projectModal) : null;
  let currentProjectId = null;

  function formatIndex(value) {
    return String(value).padStart(2, '0');
  }

  function renderProject(id) {
    const project = PROJECTS[id];
    if (!project || !projectModal) return;

    projectModal.dataset.cat = project.category;
    if (modalMedia) modalMedia.style.setProperty('--modal-bg', `url("${project.image}")`);
    if (modalImage) {
      modalImage.src = project.image;
      modalImage.alt = project.alt;
    }

    const stamp = $('#modal-stamp');
    const cat = $('#modal-cat');
    const year = $('#modal-year');
    const sub = $('#modal-sub');
    const tags = $('#modal-tags');
    const challenge = $('#modal-challenge');
    const approach = $('#modal-approach');
    const deliverables = $('#modal-deliverables');
    const count = $('#modal-count');

    if (stamp) stamp.textContent = `CASE ${formatIndex(project.index)}`;
    if (cat) cat.textContent = project.categoryLabel;
    if (year) year.textContent = project.year;
    if (modalTitle) modalTitle.textContent = project.title;
    if (sub) sub.textContent = project.sub;
    if (tags) {
      tags.replaceChildren(
        ...project.services.map((service) => {
          const chip = document.createElement('span');
          chip.textContent = service;
          return chip;
        })
      );
    }
    if (challenge) challenge.textContent = project.challenge;
    if (approach) approach.textContent = project.approach;
    if (deliverables) {
      deliverables.replaceChildren(
        ...project.deliverables.map((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          return li;
        })
      );
    }
    if (count) count.textContent = `${formatIndex(project.index)} / ${formatIndex(projectOrder.length)}`;
  }

  function animateModalContent() {
    if (prefersReducedMotion) return;
    if (modalImage && typeof modalImage.animate === 'function') {
      modalImage.animate(
        [
          { opacity: 0, transform: 'scale(0.985)' },
          { opacity: 1, transform: 'scale(1)' }
        ],
        { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
    }
    if (modalTitle && typeof modalTitle.animate === 'function') {
      modalTitle.animate(
        [
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        { duration: 380, easing: 'cubic-bezier(0.22, 0.75, 0.22, 1)' }
      );
    }
  }

  function openProject(id) {
    if (!projectModal || !PROJECTS[id]) return;
    const isSwitching = projectModal.open;
    currentProjectId = id;
    renderProject(id);
    if (modalBody) modalBody.scrollTop = 0;

    if (!projectModal.open) {
      projectModal.showModal();
      lockScroll();
    } else {
      animateModalContent();
    }
  }

  function closeProjectModal() {
    if (!projectModal || !projectModal.open) return;
    unlockScroll();
    projectModal.close();
  }

  function stepProject(direction) {
    if (!currentProjectId) return;
    const index = projectOrder.indexOf(currentProjectId);
    const nextIndex = (index + direction + projectOrder.length) % projectOrder.length;
    openProject(projectOrder[nextIndex]);
  }

  if (projectModal) {
    $$('[data-project]').forEach((trigger) => {
      trigger.addEventListener('click', () => openProject(trigger.dataset.project));
    });

    $$('[data-project-close]', projectModal).forEach((btn) => {
      btn.addEventListener('click', closeProjectModal);
    });

    projectModal.addEventListener('click', (event) => {
      if (event.target === projectModal) closeProjectModal();
    });

    projectModal.addEventListener('close', unlockScroll);

    projectModal.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepProject(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepProject(1);
      }
    });

    const prevBtn = $('#modal-prev');
    const nextBtn = $('#modal-next');
    if (prevBtn) prevBtn.addEventListener('click', () => stepProject(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepProject(1));
  }

  /* ------------------------------------------------------------------
     Showreel preview
     ------------------------------------------------------------------ */
  const REEL = [
    {
      image: 'assets/images/ai-anime.webp',
      alt: 'Showreel 预览画面：AI 漫剧《山海夜行》写实动画剑客回眸',
      caption: '山海夜行 · 写实动画 AI 漫剧',
      en: 'AI ANIME DRAMA · 01',
      position: '50% 32%'
    },
    {
      image: 'assets/images/ai-live.webp',
      alt: 'Showreel 预览画面：AI 漫剧《未接来电》真人写实画面',
      caption: '未接来电 · 真人写实 AI 漫剧',
      en: 'AI LIVE-ACTION · 02',
      position: '50% 32%'
    },
    {
      image: 'assets/images/hotpot-film.webp',
      alt: 'Showreel 预览画面：筷子夹起毛肚浸入翻滚的红油锅底',
      caption: '鼎沸火锅 · 商业广告片',
      en: 'COMMERCIAL FILM · 03',
      position: '50% 50%'
    },
    {
      image: 'assets/images/hotpot-brand.webp',
      alt: 'Showreel 预览画面：鼎沸火锅底料包装与铜锅',
      caption: '鼎沸火锅 · 品牌视觉',
      en: 'BRAND IDENTITY · 04',
      position: '50% 50%'
    },
    {
      image: 'assets/images/bbq-film.webp',
      alt: 'Showreel 预览画面：炭火上的烤串与飞溅火星',
      caption: '炙夜烧烤 · 夜宵季广告',
      en: 'COMMERCIAL FILM · 05',
      position: '50% 50%'
    },
    {
      image: 'assets/images/coffee-film.webp',
      alt: 'Showreel 预览画面：浓缩咖啡萃取特写',
      caption: '山野咖啡 · 品牌形象片',
      en: 'BRAND FILM · 06',
      position: '50% 55%'
    },
    {
      image: 'assets/images/coffee-brand.webp',
      alt: 'Showreel 预览画面：山野咖啡包装与咖啡杯',
      caption: '山野咖啡 · 品牌包装',
      en: 'PACKAGING · 07',
      position: '50% 50%'
    },
    {
      image: 'assets/images/bbq-brand.webp',
      alt: 'Showreel 预览画面：炙夜烧烤包装与烤串',
      caption: '炙夜烧烤 · 品牌视觉',
      en: 'BRAND IDENTITY · 08',
      position: '50% 50%'
    }
  ];

  const SLIDE_MS = 4000;
  const REEL_TOTAL_MS = SLIDE_MS * REEL.length;

  const reelDialog = $('#reel-modal');
  const reelLayers = [$('#reel-layer-a'), $('#reel-layer-b')].filter(Boolean);
  const reelRange = $('#reel-range');
  const reelTime = $('#reel-time');
  const reelCaption = $('#reel-caption');
  const reelCaptionEn = $('#reel-caption-en');
  const reelToggle = $('#reel-toggle');

  let reelElapsed = 0;
  let reelRaf = 0;
  let reelPlaying = false;
  let reelLastTs = 0;
  let reelSlide = -1;
  let reelFront = 0;
  let reelPreloaded = false;

  function formatClock(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  function preloadReel() {
    if (reelPreloaded) return;
    reelPreloaded = true;
    REEL.forEach((slide) => {
      const img = new Image();
      img.src = slide.image;
    });
  }

  function updateReelCaption(slide) {
    if (reelCaption) reelCaption.textContent = slide.caption;
    if (reelCaptionEn) reelCaptionEn.textContent = slide.en;

    if (!prefersReducedMotion && reelCaption && typeof reelCaption.animate === 'function') {
      reelCaption.animate(
        [
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        { duration: 480, easing: 'cubic-bezier(0.22, 0.75, 0.22, 1)' }
      );
      if (reelCaptionEn) {
        reelCaptionEn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: 'ease' });
      }
    }
  }

  function setReelSlide(index) {
    if (index === reelSlide || !reelDialog) return;
    const slide = REEL[index];
    const previousLayer = reelLayers[reelFront];
    const nextFront = 1 - reelFront;
    const incomingLayer = reelLayers[nextFront];

    if (!slide || !incomingLayer) return;

    reelSlide = index;

    incomingLayer.src = slide.image;
    incomingLayer.alt = slide.alt;
    incomingLayer.style.objectPosition = slide.position;

    // Reset the old layer once its fade-out has finished; if it is reused as
    // the incoming layer the new src replaces it before fading back in.
    if (previousLayer) {
      previousLayer.classList.remove('is-active');
      previousLayer.alt = '';
    }
    incomingLayer.classList.add('is-active');
    reelFront = nextFront;

    updateReelCaption(slide);
  }

  function updateReelUI() {
    const progress = Math.max(0, Math.min(1, reelElapsed / REEL_TOTAL_MS));
    if (reelRange) {
      reelRange.value = String(reelElapsed / 1000);
      reelRange.style.setProperty('--pct', `${(progress * 100).toFixed(2)}%`);
    }
    if (reelTime) {
      reelTime.textContent = `${formatClock(reelElapsed)} / ${formatClock(REEL_TOTAL_MS)}`;
    }
  }

  function reelTick(timestamp) {
    if (!reelPlaying) return;
    if (!reelLastTs) reelLastTs = timestamp;
    const delta = Math.min(Math.max(timestamp - reelLastTs, 0), 120);
    reelLastTs = timestamp;

    reelElapsed += delta;
    if (reelElapsed >= REEL_TOTAL_MS) {
      reelElapsed %= REEL_TOTAL_MS;
    }

    const nextIndex = Math.min(REEL.length - 1, Math.floor(reelElapsed / SLIDE_MS));
    if (nextIndex !== reelSlide) setReelSlide(nextIndex);

    updateReelUI();
    reelRaf = window.requestAnimationFrame(reelTick);
  }

  function setReelPlaying(playing) {
    reelPlaying = playing;
    if (reelToggle) {
      reelToggle.classList.toggle('is-paused', !playing);
      reelToggle.setAttribute('aria-label', playing ? '暂停预览' : '继续播放预览');
    }

    window.cancelAnimationFrame(reelRaf);
    if (playing) {
      reelLastTs = performance.now();
      reelRaf = window.requestAnimationFrame(reelTick);
    }
  }

  function resetReelVisual() {
    if (!reelDialog || reelLayers.length < 2) return;
    reelLayers.forEach((layer) => {
      layer.classList.remove('is-active');
      layer.alt = '';
    });
    // Make the first layer the incoming layer for slide 0.
    reelFront = 1;
    reelSlide = -1;
    setReelSlide(0);
  }

  function openReel() {
    if (!reelDialog) return;
    preloadReel();

    if (!reelDialog.open) {
      reelElapsed = 0;
      reelLastTs = performance.now();
      resetReelVisual();
      updateReelUI();
      reelDialog.showModal();
      lockScroll();
      setReelPlaying(true);
    } else if (!reelPlaying) {
      setReelPlaying(true);
    }
  }

  function closeReel() {
    if (!reelDialog || !reelDialog.open) return;
    unlockScroll();
    reelDialog.close();
  }

  if (reelDialog && reelLayers.length === 2) {
    $$('[data-reel-open]').forEach((trigger) => {
      trigger.addEventListener('click', openReel);
    });

    $$('[data-reel-close]', reelDialog).forEach((btn) => {
      btn.addEventListener('click', closeReel);
    });

    reelDialog.addEventListener('click', (event) => {
      if (event.target === reelDialog) closeReel();
    });

    reelDialog.addEventListener('close', () => {
      setReelPlaying(false);
      unlockScroll();
    });

    if (reelToggle) {
      reelToggle.addEventListener('click', () => setReelPlaying(!reelPlaying));
    }

    if (reelRange) {
      reelRange.addEventListener('input', () => {
        const seconds = Number.parseFloat(reelRange.value);
        if (Number.isNaN(seconds)) return;
        reelElapsed = Math.min(REEL_TOTAL_MS - 1, Math.max(0, seconds * 1000));
        const index = Math.min(REEL.length - 1, Math.floor(reelElapsed / SLIDE_MS));
        if (index !== reelSlide) setReelSlide(index);
        updateReelUI();
      });
    }
  }

  /* ------------------------------------------------------------------
     Mobile menu dialog
     ------------------------------------------------------------------ */
  const menuDialog = $('#menu-dialog');
  const menuOpenBtn = $('#menu-open');
  const menuCloseBtn = $('#menu-close');

  function openMenu() {
    if (!menuDialog || menuDialog.open) return;
    menuDialog.showModal();
    lockScroll();
    if (menuOpenBtn) menuOpenBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    if (!menuDialog || !menuDialog.open) return;
    unlockScroll();
    menuDialog.close();
  }

  if (menuDialog) {
    if (menuOpenBtn) menuOpenBtn.addEventListener('click', openMenu);
    if (menuCloseBtn) menuCloseBtn.addEventListener('click', closeMenu);

    $$('a[href^="#"]', menuDialog).forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    menuDialog.addEventListener('click', (event) => {
      if (event.target === menuDialog) closeMenu();
    });

    menuDialog.addEventListener('close', () => {
      unlockScroll();
      if (menuOpenBtn) menuOpenBtn.setAttribute('aria-expanded', 'false');
    });
  }

  /* ------------------------------------------------------------------
     Contact form -> mailto draft
     ------------------------------------------------------------------ */
  const contactForm = $('#contact-form');
  if (contactForm) {
    const statusEl = $('#form-status');
    const serviceWrap = $('[data-field="service"]', contactForm);
    const serviceError = $('#err-service');
    const emailLink = $('.contact__mail > a');
    const contactEmail = emailLink && emailLink.textContent ? emailLink.textContent.trim() : '1466623341@qq.com';

    const textFields = {
      name: {
        input: $('#cf-name'),
        error: $('#err-name'),
        validate: (value) => (value.trim() ? '' : '请告诉我怎么称呼你。')
      },
      contact: {
        input: $('#cf-contact'),
        error: $('#err-contact'),
        validate: (value) => (value.trim() ? '' : '请留下微信、手机或邮箱，方便我们回复你。')
      },
      message: {
        input: $('#cf-message'),
        error: $('#err-message'),
        validate: (value) => (value.trim() ? '' : '简单说说项目情况，哪怕只有一两句话。')
      }
    };

    function setTextError(key, message) {
      const field = textFields[key];
      if (!field || !field.input || !field.error) return;
      const wrap = field.input.closest('.field');
      field.error.textContent = message;
      if (wrap) wrap.classList.toggle('has-error', Boolean(message));
      field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }

    function validateService() {
      const checked = contactForm.querySelector('input[name="service"]:checked');
      const message = checked ? '' : '请选择一个你想了解的业务方向。';
      if (serviceError) serviceError.textContent = message;
      if (serviceWrap) serviceWrap.classList.toggle('has-error', Boolean(message));
      return Boolean(checked);
    }

    Object.keys(textFields).forEach((key) => {
      const field = textFields[key];
      if (!field.input) return;
      field.input.addEventListener('input', () => {
        const wrap = field.input.closest('.field');
        if (wrap && wrap.classList.contains('has-error') && field.validate(field.input.value) === '') {
          setTextError(key, '');
        }
      });
      field.input.addEventListener('blur', () => {
        if (!field.input.value.trim()) return;
        setTextError(key, field.validate(field.input.value));
      });
    });

    $$('input[name="service"]', contactForm).forEach((radio) => {
      radio.addEventListener('change', () => {
        if (radio.checked) {
          if (serviceError) serviceError.textContent = '';
          if (serviceWrap) serviceWrap.classList.remove('has-error');
        }
      });
    });

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      let firstInvalid = null;

      Object.keys(textFields).forEach((key) => {
        const field = textFields[key];
        if (!field.input) return;
        const message = field.validate(field.input.value);
        setTextError(key, message);
        if (message && !firstInvalid) firstInvalid = field.input;
      });

      const serviceValid = validateService();
      if (!serviceValid && !firstInvalid) {
        firstInvalid = contactForm.querySelector('input[name="service"]');
      }

      if (statusEl) {
        statusEl.hidden = true;
        statusEl.textContent = '';
      }

      if (firstInvalid) {
        firstInvalid.focus({ preventScroll: true });
        const fieldWrap = firstInvalid.closest('.field');
        if (fieldWrap) {
          fieldWrap.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'center'
          });
        }
        return;
      }

      const formData = new FormData(contactForm);
      const name = String(formData.get('name') || '').trim();
      const contact = String(formData.get('contact') || '').trim();
      const service = String(formData.get('service') || '').trim();
      const budget = String(formData.get('budget') || '先聊需求，再确定预算').trim();
      const message = String(formData.get('message') || '').trim();

      const subject = `【项目咨询】${service} - ${name}`;
      const bodyLines = [
        '你好，白泽视觉：',
        '',
        `称呼：${name}`,
        `联系方式：${contact}`,
        `需求类型：${service}`,
        `预算范围：${budget}`,
        '',
        '项目简述：',
        message,
        '',
        '（此邮件由白泽视觉官网表单生成）'
      ];
      const mailto = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\r\n'))}`;

      const mailLink = document.createElement('a');
      mailLink.href = mailto;
      mailLink.style.display = 'none';
      document.body.appendChild(mailLink);
      mailLink.click();
      mailLink.remove();

      if (statusEl) {
        statusEl.hidden = false;
        statusEl.textContent = `邮件草稿已准备好。如果邮件客户端没有自动打开，请直接发送邮件至 ${contactEmail}，或再次点击发送按钮。`;
      }
      showToast('已生成邮件草稿，请在邮件客户端中确认发送');
    });
  }

  /* ------------------------------------------------------------------
     Copy-to-clipboard
     ------------------------------------------------------------------ */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      // Fall through to legacy fallback.
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-1000px';
      textarea.style.left = '-1000px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);
      const ok = document.execCommand('copy');
      textarea.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy || '';
      const successMessage = btn.dataset.copyMsg || '已复制';
      const ok = await copyText(text);
      if (!ok) {
        showToast(`复制失败，请手动复制：${text}`);
        return;
      }
      showToast(successMessage);
      const originalLabel = btn.dataset.originalLabel || btn.textContent;
      btn.dataset.originalLabel = originalLabel;
      btn.textContent = '已复制 ✓';
      window.setTimeout(() => {
        btn.textContent = originalLabel;
      }, 1600);
    });
  });

  /* ------------------------------------------------------------------
     Custom cursor label (fine pointers only)
     ------------------------------------------------------------------ */
  if (finePointer && !prefersReducedMotion) {
    const cursorEl = $('#cursor-label');
    const cursorText = cursorEl ? $('span', cursorEl) : null;

    if (cursorEl && cursorText) {
      let pointerX = -200;
      let pointerY = -200;
      let cursorRaf = 0;
      let cursorActive = false;

      const paintCursor = () => {
        cursorEl.style.setProperty('--cx', `${pointerX}px`);
        cursorEl.style.setProperty('--cy', `${pointerY}px`);
        cursorRaf = 0;
      };

      window.addEventListener(
        'mousemove',
        (event) => {
          pointerX = event.clientX;
          pointerY = event.clientY;
          if (!cursorRaf) cursorRaf = window.requestAnimationFrame(paintCursor);

          const target = event.target instanceof Element ? event.target.closest('[data-cursor]') : null;
          if (target) {
            const label = target.getAttribute('data-cursor') || '查看';
            if (!cursorActive || cursorText.textContent !== label) {
              cursorText.textContent = label;
              cursorEl.classList.add('is-active');
              cursorActive = true;
            }
          } else if (cursorActive) {
            cursorEl.classList.remove('is-active');
            cursorActive = false;
          }
        },
        { passive: true }
      );

      const hideCursor = () => {
        cursorEl.classList.remove('is-active');
        cursorActive = false;
      };

      document.addEventListener('mouseleave', hideCursor);
      document.documentElement.addEventListener('mouseleave', hideCursor);
      window.addEventListener('blur', hideCursor);
      // The pointer may stay still while the page scrolls underneath it, so
      // always dismiss the label and wait for the next real mouse movement.
      window.addEventListener('scroll', hideCursor, { passive: true });
    }
  }
})();
