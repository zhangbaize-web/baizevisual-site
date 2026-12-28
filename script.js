/* ==========================================================================
   白泽视觉 BAIZE VISUAL — Interactions
   - Sticky header & active nav
   - Scroll reveal
   - Case filtering & detail modal
   - Showreel (real concept film video)
   - Mobile menu dialog
   - Contact form -> real submission (Web3Forms)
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

  // 展开 / 收起右下角悬浮咨询卡。收起时让整个浮层（除胶囊按钮外）不拦截点击，
  // 避免挡住首屏海报与 Showreel 卡片。
  function setInquiryPanel(open) {
    const widget = document.getElementById('inquiry-widget');
    if (!widget) return;
    widget.dataset.state = open ? 'open' : 'collapsed';
    widget.style.pointerEvents = open ? '' : 'none';
    const fab = widget.querySelector('[data-inquiry-open]');
    if (fab) {
      fab.setAttribute('aria-expanded', open ? 'true' : 'false');
      fab.style.pointerEvents = open ? '' : 'auto';
    }
    const panel = document.getElementById('inquiry-panel');
    if (open && panel) panel.scrollTop = 0;
  }

  /* ------------------------------------------------------------------
     Header state & active nav link
     ------------------------------------------------------------------ */
  const header = $('#site-header');
  // 仅旧版单页锚点导航（带 data-nav）参与滚动高亮；多页改造后主导航为跨页链接，高亮由页面自身 is-active 固定
  const navLinks = $$('.nav__link[data-nav]');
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

    ['about', 'services', 'work', 'packages', 'process', 'contact'].forEach((id) => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* ------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------ */
  const revealEls = $$('.reveal');
  $$('.reveal').forEach((container) => {
    $$('.reveal-line', container).forEach((line, index) => {
      line.style.setProperty('--li', String(index));
    });
  });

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
     Motion upgrade: progress bar, parallax, glow, tilt, magnetic
     ------------------------------------------------------------------ */
  const scrollProgress = $('#scroll-progress > span');
  const parallaxEls = $$('[data-parallax], [data-parallax-x]');
  let motionTicking = false;

  function updateScrollMotion() {
    motionTicking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    if (scrollProgress) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / max)).toFixed(4)})`;
    }
    if (prefersReducedMotion) return;

    const vh = window.innerHeight || 1;
    parallaxEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -vh * 0.5 || rect.top > vh * 1.5) return;
      const centerOffset = rect.top + rect.height / 2 - vh / 2;
      const yFactor = parseFloat(el.dataset.parallax || '0');
      const xFactor = parseFloat(el.dataset.parallaxX || '0');
      const x = xFactor ? `${(-centerOffset * xFactor).toFixed(1)}px` : '0px';
      const y = yFactor ? `${(-centerOffset * yFactor).toFixed(1)}px` : '0px';
      el.style.translate = `${x} ${y}`;
    });
  }

  function requestScrollMotion() {
    if (motionTicking) return;
    motionTicking = true;
    window.requestAnimationFrame(updateScrollMotion);
  }

  window.addEventListener('scroll', requestScrollMotion, { passive: true });
  window.addEventListener('resize', requestScrollMotion, { passive: true });
  updateScrollMotion();

  if (finePointer && !prefersReducedMotion) {
    $$('[data-glow]').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
      });
    });

    $$('[data-tilt]').forEach((art) => {
      const strength = parseFloat(art.dataset.tilt || '6');
      art.addEventListener('pointermove', (event) => {
        const rect = art.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        art.style.setProperty('--tilt-y', `${(nx * strength * 2).toFixed(2)}deg`);
        art.style.setProperty('--tilt-x', `${(-ny * strength * 2).toFixed(2)}deg`);
      });
      art.addEventListener('pointerleave', () => {
        art.style.setProperty('--tilt-y', '0deg');
        art.style.setProperty('--tilt-x', '0deg');
      });
    });

    $$('[data-magnetic]').forEach((btn) => {
      btn.addEventListener('pointermove', (event) => {
        const rect = btn.getBoundingClientRect();
        const nx = (event.clientX - rect.left - rect.width / 2) / rect.width;
        const ny = (event.clientY - rect.top - rect.height / 2) / rect.height;
        btn.style.setProperty('--mag-x', `${(nx * 16).toFixed(1)}px`);
        btn.style.setProperty('--mag-y', `${(ny * 12).toFixed(1)}px`);
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
      });
    });
  }

  /* ------------------------------------------------------------------
     Case filtering
     ------------------------------------------------------------------ */
  const WORK_GROUPS = [
    ['graphic', '01', '平面设计', 'GRAPHIC DESIGN'],
    ['video', '02', '视频制作', 'VIDEO PRODUCTION'],
    ['interior', '03', '室内设计', 'INTERIOR DESIGN'],
    ['retail', '04', '工装空间', 'COMMERCIAL SPACE']
  ];
  const workGrid = $('#work-grid');
  function organizeWorkGroups() {
    if (!workGrid) return;
    const cards = [...workGrid.querySelectorAll('.project')];
    workGrid.innerHTML = '';
    WORK_GROUPS.forEach(([cat, no, zh, en]) => {
      const head = document.createElement('div');
      head.className = 'work__group-head';
      head.dataset.group = cat;
      head.innerHTML = `<span class="work__group-no">${no}</span><span class="work__group-zh">${zh}</span><span class="work__group-en">${en}</span><span class="work__group-count" data-group-count="${cat}"></span>`;
      workGrid.appendChild(head);
      cards.filter((c) => c.dataset.category === cat).forEach((c) => workGrid.appendChild(c));
    });
  }
  organizeWorkGroups();

  const filterButtons = $$('.filter');
  const projectCards = $$('.project');
  let activeFilter = 'all';
  let workExpanded = false;

  function updateWorkToggle() {
    const toggle = $('#work-toggle');
    if (!toggle) return;
    toggle.hidden = activeFilter !== 'all';
    toggle.setAttribute('aria-expanded', workExpanded ? 'true' : 'false');
    const label = $('[data-work-toggle-label]', toggle);
    const featuredCount = projectCards.filter((c) => c.dataset.featured === 'true').length;
    if (label) label.textContent = workExpanded ? `收起，只看 ${featuredCount} 个精选` : `查看全部 ${projectCards.length} 个案例`;
  }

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
    const valid = filter === 'all' || WORK_GROUPS.some((g) => g[0] === filter);
    if (!valid) return;

    activeFilter = filter;

    filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    let order = 0;
    const featuredOnly = filter === 'all' && !workExpanded;
    projectCards.forEach((card) => {
      const matches =
        filter === 'all'
          ? !featuredOnly || card.dataset.featured === 'true'
          : card.dataset.category === filter;
      card.hidden = !matches;
      if (!matches) return;

      card.classList.add('is-visible');
      if (animate && !prefersReducedMotion && typeof card.animate === 'function') {
        card.animate(
          [
            { opacity: 0, transform: 'translateY(30px) scale(0.96)', filter: 'blur(4px)' },
            { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0)' }
          ],
          {
            duration: 660,
            delay: Math.min(order, 10) * 55,
            easing: 'cubic-bezier(0.22, 0.75, 0.22, 1)',
            fill: 'backwards'
          }
        );
      }
      order += 1;
    });

    $$('.work__group-head').forEach((head) => {
      const cat = head.dataset.group;
      const n = projectCards.filter((c) => !c.hidden && c.dataset.category === cat).length;
      head.hidden = n === 0;
      const count = head.querySelector('.work__group-count');
      if (count) count.textContent = `${String(n).padStart(2, '0')} 个案例`;
    });
    $$('[data-jump-filter]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.jumpFilter === filter);
    });

    layoutProjectOffsets();
    updateWorkToggle();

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

  /* 顶部导航「精选案例」下拉子目录 */
  const navDrop = $('#nav-work-drop');
  const navDropLink = navDrop ? $('.nav__link--drop', navDrop) : null;
  const closeNavDrop = () => {
    if (!navDrop) return;
    navDrop.classList.remove('is-open');
    if (navDropLink) navDropLink.setAttribute('aria-expanded', 'false');
  };
  if (navDrop && navDropLink) {
    navDropLink.addEventListener('click', (e) => {
      e.preventDefault();
      const willOpen = !navDrop.classList.contains('is-open');
      navDrop.classList.toggle('is-open', willOpen);
      navDropLink.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
    navDrop.addEventListener('mouseleave', closeNavDrop);
    document.addEventListener('click', (e) => {
      if (!navDrop.contains(e.target)) closeNavDrop();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNavDrop();
    });
  }

  $$('[data-drop-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.dropFilter || 'all';
      closeNavDrop();
      const menu = $('#menu-dialog');
      if (menu && menu.open) menu.close();
      if (cat === 'all') workExpanded = true;
      applyFilter(cat, { scroll: true });
    });
  });

  $$('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeNavDrop();
      const menu = $('#menu-dialog');
      if (menu && menu.open) menu.close();
      applyFilter('interior', { animate: false });
      openProject(btn.dataset.openProject);
    });
  });

  const initialCat = new URLSearchParams(window.location.search).get('cat');
  if (initialCat && WORK_GROUPS.some((g) => g[0] === initialCat)) {
    applyFilter(initialCat, { animate: false });
  }

  const workToggle = $('#work-toggle');
  if (workToggle) {
    workToggle.addEventListener('click', () => {
      workExpanded = !workExpanded;
      applyFilter('all');
      if (!workExpanded) {
        const workSection = document.getElementById('work');
        if (workSection) {
          workSection.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start'
          });
        }
      }
    });
  }

  layoutProjectOffsets();
  // 首页默认只露出 6 个精选案例；其余通过「查看全部」或业务筛选展开
  applyFilter('all', { animate: false });

  /* ------------------------------------------------------------------
     Project data & modal
     ------------------------------------------------------------------ */
  const PROJECTS = {

    'tuxi-brand': {
      index: 37,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '兔喜',
      sub: '宠物烘焙 LOGO 与包装视觉',
      image: 'assets/images/tuxi-brand.webp',
      alt: '兔喜品牌视觉效果图：米白牛皮纸宠物零食自封袋印有兔子与麦穗图形，旁边是试吃小袋、木盖玻璃罐与橙色陶瓷碗装骨头饼干',
      gallery: [
        { image: 'assets/images/tuxi-brand.webp', alt: '兔喜品牌视觉效果图：印有兔子麦穗标志的米白零食袋、试吃小袋、木盖玻璃罐与橙色陶瓷碗装骨头饼干', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/tuxi-logo.webp', alt: '兔喜 LOGO 规范图：兔子抱麦穗超级符号、中英文字标、单色反白与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/tuxi-poster.webp', alt: '兔喜品牌主视觉海报：暖橙底白色兔子符号与「手作一口，毛孩子都爱」大字', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/tuxi-materials.webp', alt: '兔喜包装与门店物料：名片、封口贴、吊牌、圆形贴纸与社媒模板', caption: '04 · 包装与门店物料' }
      ],
      services: ['LOGO 设计', '超级符号', '包装延展', '电商视觉'],
      challenge:
        '宠物零食货架上挤满了卡通猫狗与「天然」「手作」的字样，兔喜想用一枚能注册、印在袋子上也不糊的图形，让「给毛孩子的手作烘焙」被一眼认出，而不是靠堆满包装的文字去解释。',
      approach:
        '我们从品牌名里的「兔」与「喜」入手，把一只闭眼微笑的兔子与一束麦穗合成一枚圆润的线描符号：兔子是陪伴，麦穗是天然食材。暖橙负责食欲、深棕负责信任；标志、中英文字标与方形徽记三件套统一之后，再延展到自封袋、封口贴、吊牌与社媒模板，整套包装只靠一枚符号就能被记住。',
      deliverables: [
        '品牌标识与「兔子抱麦穗」超级符号',
        '中英文字标与方形社媒徽记',
        '零食自封袋与试吃小袋版式',
        '封口贴 / 吊牌 / 圆形贴纸',
        '社媒与电商主图模板'
      ]
    },
    'shanzhi-brand': {
      index: 38,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '山止咖啡',
      sub: '精品咖啡 LOGO 与包装系统',
      image: 'assets/images/shanzhi-brand.webp',
      alt: '山止咖啡品牌视觉效果图：墨绿色咖啡豆袋印有双峰与咖啡豆图形，旁边是挂耳小盒、深青色陶瓷杯与散落咖啡豆，背景是晨雾山峦',
      gallery: [
        { image: 'assets/images/shanzhi-brand.webp', alt: '山止咖啡品牌视觉效果图：墨绿咖啡豆袋、挂耳小盒、手冲咖啡与咖啡豆置于岩石台面，背景晨雾山峦', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/shanzhi-logo.webp', alt: '山止咖啡 LOGO 规范图：双峰与咖啡豆超级符号、中英文字标、单色反白与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/shanzhi-poster.webp', alt: '山止咖啡品牌主视觉海报：墨绿底白色山峰符号与「山高路远，一杯即止」大字', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/shanzhi-materials.webp', alt: '山止咖啡包装与门店物料：名片、封口贴、吊牌、圆形贴纸与社媒模板', caption: '04 · 包装与门店物料' }
      ],
      services: ['LOGO 设计', '品牌识别', '咖啡包装', '门店物料'],
      challenge:
        '精品咖啡越来越像：不是手写英文，就是咖啡豆加叶子。山止主打高山手冲，「山」既是产地也是心气，它需要一枚不像咖啡馆、更像山本身的标识，把「安静克制」做出来。',
      approach:
        '我们把两座山峰的轮廓与一颗咖啡豆叠合成一枚墨绿线描符号：山是海拔与产地，豆是杯中事，山形的两笔与咖啡豆的中缝共用同一条线——远看是山，近看是豆。墨绿单色贯穿，靠米白留白与清晰网格出质感，再延展到豆袋、挂耳盒、杯垫与海报。',
      deliverables: [
        '品牌标识与「山形咖啡豆」超级符号',
        '中英文字标与方形社媒徽记',
        '咖啡豆袋与挂耳盒版式',
        '封口贴 / 杯垫 / 吊牌',
        '社媒与电商主图模板'
      ]
    },
    'qiyunli-brand': {
      index: 39,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '栖云里',
      sub: '山间民宿 LOGO 与导视物料',
      image: 'assets/images/qiyunli-brand.webp',
      alt: '栖云里品牌视觉效果图：木质地台房卡牌与米白欢迎卡印有云朵屋檐图形，旁边是黄铜钥匙流苏、青瓷茶杯与亚麻布巾，窗外云雾山景',
      gallery: [
        { image: 'assets/images/qiyunli-brand.webp', alt: '栖云里品牌视觉效果图：印有云朵屋檐标志的木牌与欢迎卡、黄铜钥匙、青瓷茶杯与亚麻布巾置于原木台面', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/qiyunli-logo.webp', alt: '栖云里 LOGO 规范图：云朵屋檐弯月超级符号、中英文字标、单色反白与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/qiyunli-poster.webp', alt: '栖云里品牌主视觉海报：青绿底白色云朵符号与「住进云里，睡个好觉」大字', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/qiyunli-materials.webp', alt: '栖云里民宿物料：房卡、门牌吊牌、封口贴、圆形贴纸与社媒模板', caption: '04 · 民宿物料与导视' }
      ],
      services: ['LOGO 设计', '民宿品牌识别', '导视与门牌', '房卡与物料'],
      challenge:
        '山间民宿的卖点是云海与慢生活，但大多数民宿的标识只是把风景照印上门牌。栖云里想要一个能在木牌、房卡、钥匙牌上刻出来的简洁线描图形，让人还没入住就先感到安静。',
      approach:
        '我们把一朵云、一道人字屋檐与一弯月牙叠成同一根线：屋檐从云里长出来，月牙是山里的夜。青绿对应山雾，深灰对应木与瓦；线条细而圆润，刻在木头上、烫在卡纸上都清楚。标识之外只配一句「住进云里，睡个好觉」，其余留白交给山。',
      deliverables: [
        '品牌标识与「云朵屋檐」超级符号',
        '中英文字标与方形社媒徽记',
        '门牌 / 房卡 / 钥匙牌形制',
        '欢迎卡与导视物料',
        '社媒与预订平台主图模板'
      ]
    },
    'xianwai-brand': {
      index: 40,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '弦外',
      sub: '独立音乐工作室 LOGO 与视觉物料',
      image: 'assets/images/xianwai-brand.webp',
      alt: '弦外品牌视觉效果图：深蓝色唱片封套与品牌册烫金印有声波琴弦圆形标志，旁边是深蓝名片、黑金耳机与黑胶唱机',
      gallery: [
        { image: 'assets/images/xianwai-brand.webp', alt: '弦外品牌视觉效果图：深蓝唱片封套与品牌册上的金色声波琴弦标识、深蓝名片、黑金耳机与黑胶唱机', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/xianwai-logo.webp', alt: '弦外 LOGO 规范图：声波琴弦圆形超级符号、中英文字标、单色反白与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/xianwai-poster.webp', alt: '弦外品牌主视觉海报：深蓝底白色声波符号与「弦外之音，余韵自长」大字', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/xianwai-materials.webp', alt: '弦外音乐工作室物料：唱片封套、名片、吊牌、圆形贴纸与社媒模板', caption: '04 · 物料与周边' }
      ],
      services: ['LOGO 设计', '音乐厂牌视觉', '唱片封套', '名片与周边'],
      challenge:
        '独立音乐工作室最怕「像夜店」——霓虹、波形、耳机堆在一起反而廉价。弦外做的是克制的声音美学，需要的是一枚像乐器、也像声场的几何标志，安静但有分量。',
      approach:
        '我们把琴弦与声波放进同一个圆：中间是几根竖直的琴弦和音符点，两侧是对称衰减的声波柱，合起来是一枚唱片，也是一只耳朵。深蓝打底，暖金只留给弦上的点，像夜里一点余音。图形与字标保持等线宽，延展到唱片封套、名片、贴纸都只需单色加金。',
      deliverables: [
        '品牌标识与「声波琴弦」超级符号',
        '中英文字标与方形社媒徽记',
        '唱片封套与品牌册版式',
        '名片 / 贴纸 / 吊牌周边',
        '社媒与歌单封面模板'
      ]
    },
    'qinglan-brand': {
      index: 41,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '青岚',
      sub: '高山茶 LOGO 与包装识别',
      image: 'assets/images/qinglan-brand.webp',
      alt: '青岚品牌视觉效果图：墨绿色茶叶铁罐印有圆形叶片山水线描标志，旁边是玻璃公道杯、白瓷品茗杯与小茶罐，背景竹帘与晨雾山色',
      gallery: [
        { image: 'assets/images/qinglan-brand.webp', alt: '青岚品牌视觉效果图：墨绿茶叶铁罐上的圆形叶片山水标识、玻璃公道杯、白瓷品茗杯与小茶罐置于石面', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/qinglan-logo.webp', alt: '青岚 LOGO 规范图：圆形叶片山水超级符号、中英文字标、单色反白与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/qinglan-poster.webp', alt: '青岚品牌主视觉海报：墨绿底白色叶片符号与「一盏青岚，半山云雾」大字', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/qinglan-materials.webp', alt: '青岚茶叶包装与物料：名片、封口贴、吊牌、圆形贴纸与社媒模板', caption: '04 · 茶叶包装与物料' }
      ],
      services: ['LOGO 设计', '茶叶包装', '东方视觉', '电商与社媒'],
      challenge:
        '茶叶品牌最容易陷入两种套路：传统水墨印章，或者极简英文字母。青岚的茶来自高山云雾，需要一枚既有东方意境、又能印在铁罐与小袋上不糊的圆形符号。',
      approach:
        '在圆里画一片叶子、两道山脊和三缕云气：叶子是茶，山脊是海拔，曲线是雾。所有元素用同一粗细的墨绿线条勾出，圆既像盖碗俯视，也像一枚茶印。墨绿、米白与浅灰定下青雅基调，包装不堆字，只留圆标、茶名与一句「一盏青岚，半山云雾」。',
      deliverables: [
        '品牌标识与圆形「叶 · 山 · 云」超级符号',
        '中英文字标与方形社媒徽记',
        '茶叶铁罐与自封袋版式',
        '封口贴 / 吊牌 / 圆形贴纸',
        '社媒与电商主图模板'
      ]
    },
    'shanwu-brand': {
      index: 42,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '山雾叙',
      sub: '高山云雾茶 LOGO 与包装',
      image: 'assets/images/shanwu-brand.webp',
      alt: '山雾叙品牌视觉效果图：米白纸面上平铺深墨绿茶叶礼盒印有圆形山峦云雾徽记与字标，旁边是金盖茶罐、牛皮纸袋、名片、吊牌与圆形贴纸',
      gallery: [
        { image: 'assets/images/shanwu-brand.webp', alt: '山雾叙品牌视觉效果图：深墨绿礼盒、金盖茶罐、牛皮纸手提袋、名片与吊牌上的圆形山峦云雾徽记', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/shanwu-logo.webp', alt: '山雾叙 LOGO 规范图：圆形山峦云雾线描徽记、中英文字标、单色反白与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/shanwu-poster.webp', alt: '山雾叙品牌主视觉海报：墨绿底白色圆形山峦徽记与「云雾入杯，山色成叙」大字', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/shanwu-materials.webp', alt: '山雾叙茶叶包装与物料：名片、封口贴、吊牌、圆形贴纸与社媒模板', caption: '04 · 茶叶包装与物料' }
      ],
      services: ['LOGO 设计', '东方视觉', '茶叶包装', '礼盒与物料'],
      challenge:
        '茶叶货架上多是书法字、山水插画与烫金堆料，看着像土特产。山雾叙做的是高山云雾茶：它需要一枚克制的线描徽记，把「高山、云雾、东方草木」说清楚，印在礼盒、铁罐与牛皮纸上都能一眼认出，而不是靠满版插画解释产地。',
      approach:
        '我们把「山」写成层叠等高线，把「雾」写成山脚流动的波纹，收进一枚细圆环徽记：远看是山雾，近看是等高线与茶梯田。字标用现代宋体、英文拉宽字距；墨绿、米白与哑金三色定调，包装只留徽记、茶名与「高山云雾茶 · 东方草木风味」一行小字，礼盒、金盖铁罐、牛皮纸袋与吊牌共用一套网格。',
      deliverables: [
        '品牌标识与圆形「山峦云雾」线描徽记',
        '中英文字标与方形社媒徽记',
        '茶叶礼盒与金盖铁罐版式',
        '牛皮纸手提袋与名片 / 卡片',
        '吊牌 / 圆形贴纸与社媒模板'
      ]
    },
    'yunxiu-brand': {
      index: 43,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '云岫茶事',
      sub: '生态茶园 LOGO 与 VI 系统',
      image: 'assets/images/yunxiu-brand.webp',
      alt: '云岫茶事品牌视觉效果图：深色石面上深墨绿手提袋、礼盒、茶叶罐与名片印有米白山峰茶垄徽记与字标，旁边是一盏茶汤与干茶叶',
      gallery: [
        { image: 'assets/images/yunxiu-brand.webp', alt: '云岫茶事品牌视觉效果图：深墨绿手提袋、礼盒、茶叶罐与名片上的山峰茶垄徽记，石面、茶盏与干茶叶', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/yunxiu-logo.webp', alt: '云岫茶事 LOGO 规范图：山峰茶垄线描徽记、中英文字标、单色反白与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/yunxiu-poster.webp', alt: '云岫茶事品牌主视觉海报：墨绿底白色山峰徽记与「云出山岫，茶归本味」大字', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/yunxiu-materials.webp', alt: '云岫茶事茶叶包装与物料：名片、封口贴、吊牌、圆形贴纸与社媒模板', caption: '04 · 茶叶包装与物料' }
      ],
      services: ['LOGO 设计', '品牌 VI', '茶叶包装', '礼盒与物料'],
      challenge:
        '云岫茶事的茶园在云线之上，主打一口山场本味。但散装茶袋上只有茶名与产地，摆进礼盒和门店就变成「谁家都一样」。它需要一套从徽记、色彩到礼盒与手提袋都统一的识别：让一罐茶看起来值钱，也让新客一眼记住「山峰 + 茶垄」。',
      approach:
        '我们从「云出山岫」取形：把三座折线山峰与层叠茶垄合成一枚圆润的叶片轮廓徽记，上半是山，下半是茶垄梯田，一条线把产地与杯中事连起来。深墨绿与米白做主色、线条保持等粗；礼盒烫哑金，手提袋与茶叶罐统一用米白反白徽记，VI 从名片、封口贴、吊牌一路延展到礼盒、纸袋与社媒模板。',
      deliverables: [
        '品牌标识与「山峰茶垄」线描徽记',
        '中英文字标与方形社媒徽记',
        '礼盒与烫哑金版式',
        '手提纸袋与茶叶罐',
        '名片 / 封口贴 / 吊牌与社媒模板'
      ]
    },
    'hotpot-brand': {
      index: 1,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '鼎沸火锅',
      sub: '品牌视觉与包装系统',
      image: 'assets/images/hotpot-brand.webp',
      alt: '鼎沸火锅品牌视觉：朱红底料包装袋、米白礼盒、铜锅红油锅底与鲜切牛肉置于暖色石面',
      gallery: [
        { image: 'assets/images/hotpot-brand.webp', alt: '鼎沸火锅品牌视觉效果图：朱红底料包装袋、米白礼盒、铜锅红油锅底与鲜切牛肉置于暖色石面', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/hotpot-logo.webp', alt: '鼎沸火锅单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/hotpot-poster.webp', alt: '鼎沸火锅品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/hotpot-vi.webp', alt: '鼎沸火锅 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/hotpot-menu.webp', alt: '鼎沸火锅会卖货的双页菜单设计稿：锅底分级、鲜切食材与价格版式', caption: '05 · 会卖货的菜单设计' },
        { image: 'assets/images/hotpot-materials.webp', alt: '鼎沸火锅门店与外卖物料设计：门头灯箱、桌卡、围裙、封口贴与社媒模板', caption: '06 · 门店与外卖物料' },
        { image: 'assets/images/hotpot-brand_detail.webp', alt: '鼎沸火锅配套物料与质感细节特写', caption: '07 · 配套物料细节' }
      ],
      services: ['超级符号', '模块化 VI', '底料包装', '会卖货的菜单'],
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
      sub: '概念美食 TVC 提案 · 00\'30"',
      image: 'assets/images/hotpot-film.webp',
      alt: '火锅商业广告片画面：筷子夹起毛肚浸入翻滚的红油锅底，热气升腾',
      services: ['广告创意', 'Seedance 2.6', '剪辑调色'],
      challenge:
        '火锅广告很容易拍成「食材大合集」，但鼎沸想让人记住的是「一桌人、一口锅」的热闹。30 秒里既要讲清牛油锅底与鲜切食材，又要留下夜宵场景的情绪，还得能拆成竖版信息流素材。',
      approach:
        '我们用「沸腾」当节奏器：牛油在铜锅里慢慢融化，辣椒与花椒下锅爆香，毛肚在红油里七上八下，最后落到满桌碰杯。全片由 AI 生成微距与场景镜头，无需出镜与实拍；配合放大的咕嘟声、涮筷声与笑声，暖橙色的食欲与夜色青的克制对比，让屏幕这头也能闻到香。',
      deliverables: [
        '30 秒 TVC 创意与分镜',
        'AI 生成美食微距 + 门店夜场影像（无需出镜实拍）',
        '主片 00\'30" + 15" 竖版 × 3',
        '声音设计 / 配乐 / 调色',
        '抖音 / 视频号 / 外卖平台投放版'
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
      gallery: [
        { image: 'assets/images/coffee-brand.webp', alt: '山野咖啡品牌视觉效果图：米白色咖啡袋、橙色咖啡杯与咖啡豆置于暖色石材上', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/coffee-brand-logo.webp', alt: '山野咖啡单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/coffee-brand-poster.webp', alt: '山野咖啡品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/coffee-brand-vi.webp', alt: '山野咖啡 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/coffee-brand-materials.webp', alt: '山野咖啡门店与外带物料设计：招牌、桌卡、包装贴与社媒模板', caption: '05 · 门店与外带物料' },
        { image: 'assets/images/coffee-brand_detail.webp', alt: '山野咖啡配套物料与质感细节特写', caption: '06 · 配套物料细节' }
      ],
      services: ['超级符号', '视觉识别', '货架级包装'],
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
      sub: '品牌形象片提案 · 01\'00"',
      image: 'assets/images/coffee-film.webp',
      alt: '品牌形象片画面：浓缩咖啡从手柄流入米白咖啡杯，热气与金色逆光交织',
      services: ['脚本策划', 'Seedance 2.6', '后期制作'],
      challenge:
        '当包装已经会「说话」，影片需要回答另一个问题：这一杯咖啡，为什么值得等？在不能依赖大段口播的前提下，如何让人感受到咖啡的温度与讲究？',
      approach:
        '以「萃取」为线索，用 AI 生成的微距、蒸汽与逆光镜头，把一杯浓缩的诞生做成一场小小的仪式，全程无需出镜与实拍。剪辑节奏由慢到快，再回到安静；声音设计突出咖啡油脂的细响与环境声，让观众在 60 秒里感到温度。',
      deliverables: [
        '创意脚本与分镜',
        'AI 生成影棚级微距 + 门店场景影像',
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
      gallery: [
        { image: 'assets/images/bbq-brand.webp', alt: '炙夜烧烤品牌视觉效果图：炭黑包装盒与牛皮纸菜单、搪瓷盘烤串和一杯啤酒，背景是炭火', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/bbq-brand-logo.webp', alt: '炙夜烧烤单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/bbq-brand-poster.webp', alt: '炙夜烧烤品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/bbq-brand-vi.webp', alt: '炙夜烧烤 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/bbq-brand-materials.webp', alt: '炙夜烧烤门店与外带物料设计：招牌、桌卡、包装贴与社媒模板', caption: '05 · 门店与外带物料' },
        { image: 'assets/images/bbq-brand_detail.webp', alt: '炙夜烧烤配套物料与质感细节特写', caption: '06 · 配套物料细节' }
      ],
      services: ['品牌识别', '货架级包装', '夜宵季主视觉'],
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
      sub: '夜宵季概念广告 · 00\'20"',
      image: 'assets/images/bbq-film.webp',
      alt: '烧烤商业广告片画面：牛肉串与青葱在炭火上滋滋作响，火星与火焰在夜色中升起',
      services: ['创意脚本', '夜场氛围合成', '剪辑调色'],
      challenge:
        '夜宵季只有 20 秒，要在划手机的瞬间把人看饿，还要讲清「炭火现烤」这块招牌。这条片子既要能投信息流，也要能剪成门店大屏的循环素材。',
      approach:
        '全片让火来做节拍器：炭火明灭、油脂滴落爆起火星、撒料的手、举杯的碰撞，快切与慢动作交替推进。冷调的蓝调夜空把炭火橙衬得更烫，最后 3 秒落到门店灯箱与套餐信息，把「馋」推向「现在就去」。',
      deliverables: [
        '20 秒商业广告脚本与分镜',
        '炭火微距 + 门店夜场画面（样片含实拍 / 合成素材）',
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
      gallery: [
        { image: 'assets/images/festival-poster.webp', alt: '浮光艺术节主视觉效果图：橙色太阳、钴蓝圆弧与几何图形构成的海报', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/festival-poster-logo.webp', alt: '浮光艺术节单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/festival-poster-poster.webp', alt: '浮光艺术节品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/festival-poster-vi.webp', alt: '浮光艺术节 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/festival-poster-materials.webp', alt: '浮光艺术节门店与外带物料设计：招牌、桌卡、包装贴与社媒模板', caption: '05 · 门店与外带物料' },
        { image: 'assets/images/festival-poster_detail.webp', alt: '浮光艺术节配套物料与质感细节特写', caption: '06 · 配套物料细节' }
      ],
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
      sub: '产品概念短片 · 00\'45"',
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
      gallery: [
        { image: 'assets/images/fragrance-brand.webp', alt: '栖木香氛品牌视觉效果图：两瓶琥珀色与浅绿色香水置于洞石上，瓶标带抽象叶脉图形', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/fragrance-brand-logo.webp', alt: '栖木香氛单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/fragrance-brand-poster.webp', alt: '栖木香氛品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/fragrance-brand-vi.webp', alt: '栖木香氛 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/fragrance-brand-materials.webp', alt: '栖木香氛门店与外带物料设计：招牌、桌卡、包装贴与社媒模板', caption: '05 · 门店与外带物料' },
        { image: 'assets/images/fragrance-brand_detail.webp', alt: '栖木香氛配套物料与质感细节特写', caption: '06 · 配套物料细节' }
      ],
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
      sub: '文旅概念短片 · 01\'45"',
      image: 'assets/images/lake-film.webp',
      alt: '文旅短片画面：晨雾笼罩的湖面上，一人划着小木船前行',
      services: ['创意脚本', 'Seedance 2.6', '剪辑调色'],
      challenge:
        '目的地不缺风景，缺的是一个让人想出发的理由。如何在 105 秒里，让一座安静的湖不只停留在「好看」，而是变成一种让人想亲身体验的生活状态？',
      approach:
        '我们把镜头交给一条小船：清晨、薄雾、桨声，全部由 AI 影像生成，无需实拍与出镜。全片用克制的旁白和大量环境声，把「慢下来」变成可感知的旅行体验。成片同时剪出横版形象片与竖版社媒短片，兼顾品牌调性与传播效率。',
      deliverables: [
        '创意脚本与分镜',
        'AI 生成晨雾湖面、船只与空镜影像',
        '主片 01\'45" + 竖版 30" × 3',
        '调色与声音设计',
        '字幕与多平台版本'
      ]
    },
    'milk-tea-brand': {
      index: 13,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '青柠茶事',
      sub: '新茶饮品牌视觉与杯型包装',
      image: 'assets/images/milk-tea-brand.webp',
      alt: '青柠茶事品牌视觉：青柠绿茶透明杯、米白杯套与牛皮纸手提袋，搭配鲜切青柠与冰块置于浅色石材上',
      gallery: [
        { image: 'assets/images/milk-tea-brand.webp', alt: '青柠茶事品牌视觉效果图：青柠绿茶透明杯、米白杯套与牛皮纸手提袋，搭配鲜切青柠与冰块', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/milk-tea-brand-logo.webp', alt: '青柠茶事单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/milk-tea-brand-poster.webp', alt: '青柠茶事品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/milk-tea-brand-vi.webp', alt: '青柠茶事 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/milk-tea-brand-materials.webp', alt: '青柠茶事门店与外带物料设计：招牌、桌卡、包装贴与社媒模板', caption: '05 · 门店与外带物料' },
        { image: 'assets/images/milk-tea-brand_detail.webp', alt: '青柠茶事配套物料与质感细节特写', caption: '06 · 配套物料细节' }
      ],
      services: ['品牌识别', '杯型与杯套', '手提袋', '门店物料'],
      challenge:
        '新茶饮赛道里「清爽」几乎成了通用词。青柠茶事想把「真鲜果、现捣青柠」变成一眼能认出的品牌资产，而不是又一套千篇一律的小清新绿色，同时还要控制杯套、贴纸、手提袋的单件成本。',
      approach:
        '我们把一枚切面青柠提炼成放射状的八瓣几何徽章，用青柠绿与米白建立轻盈但不廉价的配色。为了让透明杯里的茶汤成为主角，杯套只留出一条窄环与一枚徽章；牛皮纸袋采用单色专色印刷，既压住成本，也把「鲜果现做」的清爽感一路带到外卖路上。',
      deliverables: [
        '品牌标识与青柠徽章系统',
        '杯型 / 杯套 / 封膜视觉',
        '牛皮纸手提袋与外卖贴纸',
        '菜单牌与点单小卡',
        '社媒与新品上市模板'
      ]
    },
    'milk-tea-film': {
      index: 14,
      category: 'video',
      categoryLabel: '视频制作',
      year: '2026',
      title: '青柠茶事',
      sub: '夏日新品概念广告 · 00\'25"',
      image: 'assets/images/milk-tea-film.webp',
      alt: '青柠茶事夏日新品广告片画面：青柠汁倒入冰茶，冰块飞溅、水珠在逆光中凝结',
      services: ['广告创意', 'Seedance 2.6', '剪辑调色'],
      challenge:
        '新品上市要在信息流前 3 秒抓住人，又要让「现捣青柠」的清爽感透过屏幕传出来。25 秒里没有代言人、没有口播，全靠画面与声音把「想喝」这件事讲清楚。',
      approach:
        '我们用 AI 生成升格慢镜，把青柠汁撞上冰块的一瞬间做成主视觉：果肉纤维、气泡、飞溅的水珠在逆光里被拉成通透的层次，无需出镜与实拍。剪辑由一声清脆的冰块碰撞起拍，节奏跟着捣柠檬的动作走，最后落回满杯茶汤与品牌徽章，清爽得有温度。',
      deliverables: [
        '25 秒新品广告创意与分镜',
        'AI 生成升格慢镜 + 逆光水珠细节',
        '主片 00\'25" + 6" / 15" 竖版切条',
        '拟音与轻快节奏配乐',
        '信息流 / 门店屏 / 外卖平台版本'
      ]
    },
    'bakery-brand': {
      index: 15,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '麦时烘焙',
      sub: '门店视觉与面包包装系统',
      image: 'assets/images/bakery-brand.webp',
      alt: '麦时烘焙品牌视觉：牛皮纸面包袋与麦穗图形、酸种面包与可颂置于橡木案板',
      gallery: [
        { image: 'assets/images/bakery-brand.webp', alt: '麦时烘焙品牌视觉效果图：牛皮纸面包袋与麦穗图形、酸种面包与可颂置于橡木案板', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/bakery-brand-logo.webp', alt: '麦时烘焙单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/bakery-brand-poster.webp', alt: '麦时烘焙品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/bakery-brand-vi.webp', alt: '麦时烘焙 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/bakery-brand-materials.webp', alt: '麦时烘焙门店与外带物料设计：招牌、桌卡、包装贴与社媒模板', caption: '05 · 门店与外带物料' },
        { image: 'assets/images/bakery-brand_detail.webp', alt: '麦时烘焙配套物料与质感细节特写', caption: '06 · 配套物料细节' }
      ],
      services: ['品牌识别', '烘焙包装', '门店物料'],
      challenge:
        '社区烘焙店最怕「好看但不好用」：面包每天现烤、品类随季节变化，包装必须便宜、好折、能快速封口，还要让货架上的几十种面包看起来像同一个品牌，并带出刚出炉的手作温度。',
      approach:
        '视觉以一支单线麦穗为核心，搭配暖麦金与陶土棕，用未漂白牛皮纸和裸粉封签把「少加工」的质感做实。我们按面包尺寸建立 3 种通用袋型，只用一枚可换日期的封签区分品类，既减少库存，也让门店每天换品不换视觉。',
      deliverables: [
        '品牌标识与麦穗辅助图形',
        '3 种规格牛皮纸面包袋',
        '品类封签 / 价格卡 / 封口贴纸',
        '门头、价目板与取餐台物料',
        '包装印刷工艺与用纸建议'
      ]
    },
    'seafood-film': {
      index: 16,
      category: 'video',
      categoryLabel: '视频制作',
      year: '2026',
      title: '潮汕小海鲜',
      sub: '砂锅粥概念广告 · 00\'30"',
      image: 'assets/images/seafood-film.webp',
      alt: '潮汕小海鲜商业广告片画面：砂锅海鲜粥与白灼虾在暖光下升腾热气',
      services: ['广告创意', 'Seedance 2.6', '剪辑调色'],
      challenge:
        '海鲜粥的卖点是「鲜」和「烫」，但屏幕既闻不到香也摸不到温度。客户希望这条 30 秒广告片能同时投门店大屏与本地生活信息流，把夜宵与家庭聚餐两类客人都带进来。',
      approach:
        '全片围绕「一锅热气」展开：砂锅揭盖的瞬间蒸汽扑向镜头，虾与贝类在浓稠米汤里若隐若现，暖钨光打在汤面上把鲜亮质感推出来；再用一段克制的环境声和捞粥的手部特写收尾。画面全部由 AI 生成，无需出镜与实拍；深青蓝背景把暖色食物衬得更热，也留出落版空间。',
      deliverables: [
        '30 秒商业广告创意与分镜',
        'AI 生成砂锅粥 / 白灼海鲜镜头',
        '主片 00\'30" + 15" 竖版 × 2',
        '同期声采集 / 调色 / 混音',
        '大屏横版与信息流投放版'
      ]
    },
    'noodle-brand': {
      index: 17,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2025',
      title: '一碗阳春',
      sub: '面馆品牌识别与外卖物料',
      image: 'assets/images/noodle-brand.webp',
      alt: '一碗阳春品牌识别：青花瓷碗阳春面、靛蓝米白外卖袋与筷套置于浅色石面',
      gallery: [
        { image: 'assets/images/noodle-brand.webp', alt: '一碗阳春品牌视觉效果图：青花瓷碗阳春面、靛蓝米白外卖袋与筷套置于浅色石面', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/noodle-brand-logo.webp', alt: '一碗阳春单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/noodle-brand-poster.webp', alt: '一碗阳春品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/noodle-brand-vi.webp', alt: '一碗阳春 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/noodle-brand-materials.webp', alt: '一碗阳春门店与外带物料设计：招牌、桌卡、包装贴与社媒模板', caption: '05 · 门店与外带物料' },
        { image: 'assets/images/noodle-brand_detail.webp', alt: '一碗阳春配套物料与质感细节特写', caption: '06 · 配套物料细节' }
      ],
      services: ['品牌识别', '外卖包装', '菜单版式'],
      challenge:
        '一碗清汤面讲究「简」，但简不等于随便。面馆想从街边老店做成可复制的小连锁，既要留住青花瓷碗与清汤的东方秩序，又要把外卖袋、汤面分装和菜单做得干净、耐看、方便打包。',
      approach:
        '我们取靛蓝与米白两色，用一只极简线描面碗做标识，把「清汤、细则、见本味」写进版式的留白里。外卖袋做防油内覆膜，汤碗与面盒用同色系贴纸区分，菜单按「汤面 / 浇头 / 小菜」重排信息层级，让堂食与外卖都保持同一份安静的体面。',
      deliverables: [
        '品牌标识与靛蓝米白配色系统',
        '外卖袋 / 汤面分装盒贴纸',
        '筷子套 / 纸巾 / 桌卡',
        '堂食菜单与外卖菜单版式',
        '门头与灯箱建议'
      ]
    },
    'fried-chicken-film': {
      index: 18,
      category: 'video',
      categoryLabel: '视频制作',
      year: '2026',
      title: '脆响炸鸡',
      sub: '新品概念短视频 · 00\'15"',
      image: 'assets/images/fried-chicken-film.webp',
      alt: '脆响炸鸡新品广告片画面：金黄酥脆炸鸡被掰开，碎屑与热气在暖光中飞溅',
      services: ['创意脚本', 'Seedance 2.6', '社媒切条'],
      challenge:
        '炸鸡短视频的对手不是别的品牌，而是用户划走屏幕的那 0.5 秒。客户要的是一条 15 秒里能听出「咔嚓」、看得出「爆汁」、还能直接投信息流的新品广告。',
      approach:
        '开场 1 秒就是双手掰开鸡腿的瞬间：脆皮裂开、碎屑飞溅、热气裹着金光冲出来。我们用 AI 生成升格慢镜锁住爆汁与掉渣的节奏，无需出镜与实拍，再叠上刻意放大的拟音，把「脆响」变成听觉记忆点；最后 2 秒落到新品名称与到店提示。',
      deliverables: [
        '15 秒短视频脚本与分镜',
        'AI 生成升格慢镜 + 拟音制作',
        '主片 00\'15" + 6" 强钩子版',
        '竖版 9:16 与 1:1 投放适配',
        '字幕包装与上线规格整理'
      ]
    },
    'interior-shanghai': {
      index: 21,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '静安 · 留白与温木',
      sub: '89㎡ 两室一厅 · 老房焕新',
      image: 'assets/images/interior-shanghai.webp',
      alt: '上海静安 89㎡ 老房改造客厅效果图：奶白墙面、浅橡木人字拼地板、亚麻沙发与藤编收纳柜',
      gallery: [
        { image: 'assets/images/interior-shanghai.webp', alt: '上海静安 89㎡ 老房改造客厅效果图：奶白墙面、浅橡木人字拼地板、亚麻沙发与藤编收纳柜', caption: '01 · 客厅空间效果图' },
        { image: 'assets/images/interior-shanghai-room.webp', alt: '上海静安 89㎡ 老房主卧效果图：低矮橡木地台床、嵌入式衣柜与柔和窗光', caption: '02 · 主卧空间效果图' },
        { image: 'assets/images/interior-shanghai-plan.webp', alt: '静安 89㎡ 平面布置与动线图：采光、玄关通顶收纳与厨房 U 型台面', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-shanghai-mood.webp', alt: '静安 89㎡ 材质色彩与灯光方案：奶白、浅橡木、亚麻与鼠尾草绿', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-shanghai-storage.webp', alt: '静安 89㎡ 分区收纳清单与预算结构建议', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ['老房焕新', '通顶收纳', '采光优化'],
      challenge:
        '中心区的老公房，常见层高低、采光被阳台隔断吃掉、收纳不足且水电老化。业主是一对有孩子的年轻夫妻，希望在不牺牲预算的前提下，把家做得亮、好打理、够收纳。',
      approach:
        '先处理水电与防水等隐蔽工程，再拆掉客厅与阳台之间的隔墙让南向自然光贯通；用奶白与浅橡木建立温和底色，玄关与客厅整墙做通顶收纳，藤编柜门透气遮乱。家具选可拆洗棉麻与细腿小体量，让 89㎡ 住出接近 100㎡ 的松弛感。',
      deliverables: [
        '现场复尺与平面布置图',
        '动线与采光改造方案',
        '全屋材质色卡与灯光分层',
        '定制柜体尺寸与分格图',
        '软装清单与预算结构建议'
      ]
    },
    'interior-shenzhen': {
      index: 22,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '南山 · 松弛的秩序',
      sub: '118㎡ 三室两厅 · 改善型家庭',
      image: 'assets/images/interior-shenzhen.webp',
      alt: '深圳南山 118㎡ 改善三居效果图：客餐厨一体横厅、暖灰微水泥地面、胡桃木岛台与落地窗',
      gallery: [
        { image: 'assets/images/interior-shenzhen.webp', alt: '深圳南山 118㎡ 改善三居效果图：客餐厨一体横厅、暖灰微水泥地面、胡桃木岛台与落地窗', caption: '01 · 客餐厨效果图' },
        { image: 'assets/images/interior-shenzhen-room.webp', alt: '深圳南山 118㎡ 餐厨与岛台效果图：胡桃木餐桌、奶咖隐形柜与柔和吊灯', caption: '02 · 餐厨空间效果图' },
        { image: 'assets/images/interior-shenzhen-plan.webp', alt: '南山 118㎡ 平面布置与动线图：岛台居中、三房错峰与独立家政区', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-shenzhen-mood.webp', alt: '南山 118㎡ 材质色彩与灯光方案：暖灰微水泥、奶咖柜门与胡桃木', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-shenzhen-storage.webp', alt: '南山 118㎡ 分区收纳清单与预算结构建议', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ['改善型三居', '客餐厨一体', '隐形收纳'],
      challenge:
        '二胎加长辈同住，杂物多、动线长，又不想把家做成"满墙柜子"的收纳仓库。业主希望公共区能一起待着，私密区又各自安静。',
      approach:
        '打通厨房与餐厅，把岛台做成备餐、早餐与亲子互动中心；整侧做通顶隐形收纳墙，把鞋、清洁电器与囤货全部收进柜内。三间房按长辈靠公卫、儿童房靠主卧错落排布，并独立出家政区，让阳台留给景观与光线。',
      deliverables: [
        '横厅与三房平面布置图',
        '岛台与隐形柜深化尺寸',
        '材质色卡与磁吸轨道灯位图',
        '全屋收纳分区清单',
        '软装与家电预留清单'
      ]
    },
    'interior-beijing': {
      index: 23,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '朝阳 · 一平米也不浪费',
      sub: '76㎡ 小三居 · 学区房改造',
      image: 'assets/images/interior-beijing.webp',
      alt: '北京朝阳 76㎡ 学区小三居客厅效果图：通顶白橡木收纳墙、飘窗抽屉卡座与暖白墙面',
      gallery: [
        { image: 'assets/images/interior-beijing.webp', alt: '北京朝阳 76㎡ 学区小三居客厅效果图：通顶白橡木收纳墙、飘窗抽屉卡座与暖白墙面', caption: '01 · 客厅空间效果图' },
        { image: 'assets/images/interior-beijing-room.webp', alt: '北京朝阳 76㎡ 书房客卧两用效果图：浅橡木书桌、通顶书柜与榻榻米地箱', caption: '02 · 书房空间效果图' },
        { image: 'assets/images/interior-beijing-plan.webp', alt: '朝阳 76㎡ 平面布置与动线图：收纳墙、窗边卡座与一房两用', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-beijing-mood.webp', alt: '朝阳 76㎡ 材质色彩与灯光方案：暖白、浅白橡木与亚麻灰蓝', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-beijing-storage.webp', alt: '朝阳 76㎡ 分区收纳清单与预算结构建议', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ['小户型扩容', '一房两用', '通顶收纳'],
      challenge:
        '学区房面积紧凑却要塞下三间房、书桌、钢琴与两代人的储物，预算又不能无限加。最怕做满柜子后更压抑，或柜子做完沙发放不下。',
      approach:
        '先定柜体再定家具：客厅整面通顶收纳墙把电视嵌进去，窗边改抽屉卡座替代占地方餐桌椅；书房做书桌加榻榻米地箱，平时学习、来客变客房。全屋暖白与浅白橡木、平顶无复杂吊顶，把预算集中花在隐蔽工程与定制柜上。',
      deliverables: [
        '紧凑三居平面与柜体深化图',
        '窗边卡座与榻榻米结构图',
        '材质色卡与护眼灯光方案',
        '每平米收纳分区清单',
        '小体量家具尺寸建议'
      ]
    },
    'interior-esports': {
      index: 24,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '暗夜光域 · 独立电竞房',
      sub: '28㎡ 一室 · 电竞 + 临时客卧',
      image: 'assets/images/interior-esports.webp',
      alt: '28㎡ 独立电竞房效果图：深灰微水泥、胡桃木吸音格栅、L 型双屏电竞桌与折叠沙发床',
      gallery: [
        { image: 'assets/images/interior-esports.webp', alt: '28㎡ 独立电竞房效果图：深灰微水泥、胡桃木吸音格栅、L 型双屏电竞桌与折叠沙发床', caption: '01 · 电竞工作区效果图' },
        { image: 'assets/images/interior-esports-room.webp', alt: '电竞房休息区效果图：木质吸音格栅、折叠沙发床、洞洞板收纳与通顶展示柜', caption: '02 · 休息与客卧区效果图' },
        { image: 'assets/images/interior-esports-plan.webp', alt: '暗夜光域 · 独立电竞房 平面布置与动线图', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-esports-mood.webp', alt: '暗夜光域 · 独立电竞房 材质色彩与灯光方案', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-esports-storage.webp', alt: '暗夜光域 · 独立电竞房 收纳清单与预算结构', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ["电竞房","声学吸音","理线与散热"],
      challenge:
        '普通卧室改电竞房，常出现屏幕正对窗户反光、开黑回声大、线材与设备堆在桌面、偶尔留宿又没地方睡的问题；全屋做暗色又容易压抑。',
      approach:
        '背墙用竖向木质吸音格栅压住回声，深灰微水泥哑光墙避免屏幕反光；L 型胡桃木桌先按双屏、主机与机箱风道定尺寸，再排插座与网口，设备全部上墙或入槽。窗侧放折叠沙发床兼顾客卧，用 2700K 背光与 4000K 任务光分层，暗调但细腻耐看。',
      deliverables: [
        '设备清单与桌面点位深化图',
        '平面布置与通行尺寸图',
        '吸音与遮光材料选型表',
        '三层色温灯光点位图',
        '洞洞板与柜体收纳清单'
      ]
    },
    'interior-loft': {
      index: 25,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '轻氧 Loft · 新式青年公寓',
      sub: '45㎡ 挑高夹层 · 开放餐厨',
      image: 'assets/images/interior-loft.webp',
      alt: '45㎡ 挑高 Loft 新式青年公寓效果图：黑色细钢框玻璃夹层、开放岛台与落地窗',
      gallery: [
        { image: 'assets/images/interior-loft.webp', alt: '45㎡ 挑高 Loft 新式青年公寓效果图：黑色细钢框玻璃夹层、开放岛台与落地窗', caption: '01 · 下层客厅与餐厨效果图' },
        { image: 'assets/images/interior-loft-room.webp', alt: 'Loft 夹层卧室效果图：钢框玻璃栏杆、奶油白软包床、悬浮床头柜与开放衣柜', caption: '02 · 夹层卧室效果图' },
        { image: 'assets/images/interior-loft-plan.webp', alt: '轻氧 Loft · 新式青年公寓 平面布置与动线图', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-loft-mood.webp', alt: '轻氧 Loft · 新式青年公寓 材质色彩与灯光方案', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-loft-storage.webp', alt: '轻氧 Loft · 新式青年公寓 收纳清单与预算结构', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ["新式公寓","钢结构夹层","可变家具"],
      challenge:
        '挑高公寓面积不大，却要同时满足独居、居家办公与朋友小聚；夹层做满显压抑，开放厨房又要面对排烟与收纳不足。',
      approach:
        '夹层只放睡眠与开放衣柜，活动与待客全部留在下层；黑色细钢框玻璃栏杆让挑高与落地窗光线贯通。下层以奶油白与浅橡木为底，岛台把餐厨合二为一，沙发、边几与书架都选轻量可移动款，楼梯下方做抽屉与鞋柜，把每一平米留给生活。',
      deliverables: [
        '夹层与下层平面布置图',
        '钢梯与玻璃栏杆尺寸建议',
        '开放厨房排烟与插座点位',
        '材质色卡与灯光分层方案',
        '楼梯下与夹层收纳清单'
      ]
    },
    'interior-wabi': {
      index: 26,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '静屿 · 侘寂奶油两居',
      sub: '62㎡ 两室一厅 · 无主灯',
      image: 'assets/images/interior-wabi.webp',
      alt: '62㎡ 侘寂奶油风两居效果图：微水泥肌理、弧形门洞、隐形通顶柜与米白模块沙发',
      gallery: [
        { image: 'assets/images/interior-wabi.webp', alt: '62㎡ 侘寂奶油风两居效果图：微水泥肌理、弧形门洞、隐形通顶柜与米白模块沙发', caption: '01 · 客厅空间效果图' },
        { image: 'assets/images/interior-wabi-room.webp', alt: '侘寂奶油风餐厨效果图：奶油色一体岛台、弧形门洞、原木圆桌与藤编餐椅', caption: '02 · 餐厨与过道效果图' },
        { image: 'assets/images/interior-wabi-plan.webp', alt: '静屿 · 侘寂奶油两居 平面布置与动线图', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-wabi-mood.webp', alt: '静屿 · 侘寂奶油两居 材质色彩与灯光方案', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-wabi-storage.webp', alt: '静屿 · 侘寂奶油两居 收纳清单与预算结构', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ["侘寂风","微水泥","无主灯","隐形收纳"],
      challenge:
        '两居日常杂物不少，但想要安静、留白、有光影的家；零散柜体容易显乱，复杂吊顶又压低层高。',
      approach:
        '用整面同色隐形通顶柜把杂物收进墙里，门洞与岛台转角做圆弧柔化边界；墙面与顶面延续燕麦色微水泥肌理，无主灯以暗藏灯带和防眩射灯为主，白天靠自然光在肌理上出层次，陶器与干枝只留少量，让留白本身成为设计。',
      deliverables: [
        '两居平面与隐形柜深化图',
        '圆弧门洞与岛台收口建议',
        '微水泥基层验收要点',
        '无主灯分层与色温方案',
        '全屋分区收纳与软装清单'
      ]
    },
    'interior-vintage': {
      index: 27,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '旧时光 · 中古复古一居',
      sub: '58㎡ 一室一厅 · 胡桃木基调',
      image: 'assets/images/interior-vintage.webp',
      alt: '58㎡ 中古复古一居效果图：胡桃木人字拼、焦糖皮沙发、藤编单椅与墨绿背景墙',
      gallery: [
        { image: 'assets/images/interior-vintage.webp', alt: '58㎡ 中古复古一居效果图：胡桃木人字拼、焦糖皮沙发、藤编单椅与墨绿背景墙', caption: '01 · 客厅空间效果图' },
        { image: 'assets/images/interior-vintage-room.webp', alt: '中古复古卧室效果图：胡桃木床架、藤编床头屏风、黄铜壁灯与墨绿墙面', caption: '02 · 卧室空间效果图' },
        { image: 'assets/images/interior-vintage-plan.webp', alt: '旧时光 · 中古复古一居 平面布置与动线图', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-vintage-mood.webp', alt: '旧时光 · 中古复古一居 材质色彩与灯光方案', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-vintage-storage.webp', alt: '旧时光 · 中古复古一居 收纳清单与预算结构', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ["中古风","胡桃木","藤编","复古灯光"],
      challenge:
        '喜欢老家具的温润与故事感，又怕深木色加复古元素堆在一起显沉、显旧，收纳和现代电器也得藏得体面。',
      approach:
        '把深胡桃木控制在人字拼地板、边柜与床架约三成比例，墙面留暖白并只用一面墨绿做背景；焦糖皮沙发与藤编单椅定调，黄铜灯具和拉手只做细节点缀。全屋色温压在 2400–3000K，午后斜阳与暖灯带出老电影般的质感，老物件与现代化收纳各得其所。',
      deliverables: [
        '一居平面与家具尺度图',
        '地板拼法与墙面分色方案',
        '实木 / 藤编 / 黄铜材质清单',
        '暖调灯光与开关回路建议',
        '展示型与隐藏型收纳分区表'
      ]
    },
    'interior-french': {
      index: 28,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '柔光 · 轻法式奶油两居',
      sub: '86㎡ 两室一厅 · 弧形门洞',
      image: 'assets/images/interior-french.webp',
      alt: '86㎡ 轻法式奶油两居效果图：弧形门洞、极细 PU 线条、圆角通顶柜与拱形壁龛',
      gallery: [
        { image: 'assets/images/interior-french.webp', alt: '86㎡ 轻法式奶油两居效果图：弧形门洞、极细 PU 线条、圆角通顶柜与拱形壁龛', caption: '01 · 客厅空间效果图' },
        { image: 'assets/images/interior-french-room.webp', alt: '轻法式奶油风餐厅效果图：弧形门洞、圆润岛台、藤编餐椅与拱形壁龛灯带', caption: '02 · 餐厅与过渡空间效果图' },
        { image: 'assets/images/interior-french-plan.webp', alt: '柔光 · 轻法式奶油两居 平面布置与动线图', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-french-mood.webp', alt: '柔光 · 轻法式奶油两居 材质色彩与灯光方案', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-french-storage.webp', alt: '柔光 · 轻法式奶油两居 收纳清单与预算结构', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ["轻法式","弧形门洞","无拉手圆角柜","3000K 暖光"],
      challenge:
        '想要法式的温柔氛围，又怕厚重雕花、水晶灯和复杂背景墙让 86㎡ 显拥挤；墙漆、柜门与瓷砖三个白还容易打架。',
      approach:
        '硬装做减法，只保留弧形门洞、拱形壁龛与 8–15mm 极细 PU 线条勾轮廓；整墙圆角无拉手通顶柜把杂物藏进墙里，墙漆、柜门与砖统一同一色系色号。浅橡木人字拼地板通铺，棉麻弧形沙发与羊羔绒单椅承托氛围，3000K 暖光从壁龛灯带与黄铜壁灯里漫出来。',
      deliverables: [
        '两居平面与弧形门洞尺寸图',
        'PU 细线与圆角柜体收口建议',
        '墙漆 / 柜门 / 砖同色色卡',
        '3000K 暖光分层点位图',
        '全屋分区收纳与软装清单'
      ]
    },
    'interior-italian': {
      index: 29,
      category: 'interior',
      categoryLabel: '室内设计',
      year: '2026',
      title: '沉境 · 意式深色横厅',
      sub: '128㎡ 三室两厅 · LDK 横厅',
      image: 'assets/images/interior-italian.webp',
      alt: '128㎡ 意式深色极简横厅效果图：黑岩板悬浮电视墙、胡桃木通顶柜与黑框玻璃厨房',
      gallery: [
        { image: 'assets/images/interior-italian.webp', alt: '128㎡ 意式深色极简横厅效果图：黑岩板悬浮电视墙、胡桃木通顶柜与黑框玻璃厨房', caption: '01 · 横厅空间效果图' },
        { image: 'assets/images/interior-italian-room.webp', alt: '意式深色主卧与开放衣帽间效果图：胡桃木墙板、悬浮床箱与玻璃金属层板灯带', caption: '02 · 主卧与衣帽间效果图' },
        { image: 'assets/images/interior-italian-plan.webp', alt: '沉境 · 意式深色横厅 平面布置与动线图', caption: '03 · 平面布置与动线' },
        { image: 'assets/images/interior-italian-mood.webp', alt: '沉境 · 意式深色横厅 材质色彩与灯光方案', caption: '04 · 材质色彩与灯光' },
        { image: 'assets/images/interior-italian-storage.webp', alt: '沉境 · 意式深色横厅 收纳清单与预算结构', caption: '05 · 收纳清单与预算结构' }
      ],
      services: ["意式极简","LDK 横厅","悬浮电视墙","隐形门"],
      challenge:
        '深色意式很容易只靠「全屋刷黑」做出压抑感；电视墙堆满岩板、格栅与灯槽后，几年看腻又难拆改。',
      approach:
        '用黑岩板、黑镜、胡桃木与深棕皮革四种材质交替，靠哑光与反光对比出层次；电视墙只做悬浮岩板与细长地台，保持立面安静，卧室门与通顶柜同色隐形。深色空间先保证基础照度，再用磁吸轨道和悬浮灯带勾出轮廓，暖灰地面与浅灰羊毛地毯托底，深而不闷。',
      deliverables: [
        '横厅与三房平面布置图',
        '悬浮电视墙与隐形门收口图',
        '岩板 / 黑镜 / 木饰面对花标准',
        '基础 + 重点 + 氛围三层灯光方案',
        '衣帽间与全屋隐形收纳清单'
      ]
    },
    'pet-brand': {
      index: 33,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '尾巴星球',
      sub: '宠物鲜粮品牌识别与包装系统',
      image: 'assets/images/pet-brand.webp',
      alt: '尾巴星球品牌视觉：暖橘星球爪印粮袋、玻璃储粮罐与橙色陶瓷宠物碗置于浅木台面，猫在背景虚化',
      gallery: [
        { image: 'assets/images/pet-brand.webp', alt: '尾巴星球品牌视觉：暖橘星球爪印粮袋、玻璃储粮罐与橙色陶瓷宠物碗置于浅木台面，猫在背景虚化', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/pet-brand-logo.webp', alt: '尾巴星球单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/pet-brand-poster.webp', alt: '尾巴星球品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/pet-brand-vi.webp', alt: '尾巴星球 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/pet-brand-materials.webp', alt: '尾巴星球包装与门店物料设计：招牌、包装、标签与社媒模板', caption: '05 · 包装与门店物料' }
      ],
      services: ["品牌识别","包装设计","电商视觉"],
      challenge:
        '宠物食品货架同质化严重：大部分品牌只堆肉块与萌宠照片，主粮、零食与日用线各做各的，线上详情页和线下包装看不出是同一家。',
      approach:
        '以「星球 + 爪印」为核心记忆符号：一颗带环的暖橘星球里藏着一枚爪印，远看是符号、近看才认出宠物。奶油白与鼠尾草绿作底，暖橘只给主粮线、绿色给零食与日用，靠色带即可分辨产品线；包装统一用大色块、清晰克重与阶段标识，电商主图延用同一套自然光与亚麻布语言。',
      deliverables: [
        '品牌定位与口号梳理',
        '超级符号与 LOGO 系统',
        '主粮袋 / 零食袋 / 储粮罐标签',
        '门店立牌与电商主图模板',
        '基础 VI 规范与印刷工艺建议'
      ]
    },
    'skincare-brand': {
      index: 34,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '青屿',
      sub: '植萃护肤品牌视觉与包装',
      image: 'assets/images/skincare-brand.webp',
      alt: '青屿护肤品牌视觉：苔绿滴管精华瓶与哑光面霜罐置于洞石苔藓上，瓶标带叶脉水滴图形',
      gallery: [
        { image: 'assets/images/skincare-brand.webp', alt: '青屿护肤品牌视觉：苔绿滴管精华瓶与哑光面霜罐置于洞石苔藓上，瓶标带叶脉水滴图形', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/skincare-brand-logo.webp', alt: '青屿单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/skincare-brand-poster.webp', alt: '青屿品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/skincare-brand-vi.webp', alt: '青屿 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/skincare-brand-materials.webp', alt: '青屿包装与门店物料设计：招牌、包装、标签与社媒模板', caption: '05 · 包装与门店物料' }
      ],
      services: ["品牌识别","瓶标与包装","电商视觉"],
      challenge:
        '新锐护肤品牌都强调温和与植萃，页面和瓶身多是白底加叶子，消费者很难在同类货架上分辨差别，也很难记住名字。',
      approach:
        '把「岛屿上的叶与雾」收进一个圆形徽章：外圈是岛、内里是叶脉与水滴，用低饱和苔绿统摄全局，米白留白让成分表与功效层级清晰可读。瓶标用哑光不干胶与压凹工艺，礼盒、手提袋与详情页共享同一套细线网格，整体安静、克制、专业。',
      deliverables: [
        '品牌定位与命名视觉',
        '超级符号与 LOGO 系统',
        '精华瓶标 / 面霜盒 / 礼盒',
        '详情页与社媒模板',
        '基础 VI 规范与材质工艺建议'
      ]
    },
    'tech-brand': {
      index: 35,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '墨声',
      sub: '数码音频品牌识别与包装',
      image: 'assets/images/tech-brand.webp',
      alt: '墨声音频品牌视觉：深灰头戴降噪耳机与便携音箱、深色包装盒置于微水泥台面，蓝色轮廓光',
      gallery: [
        { image: 'assets/images/tech-brand.webp', alt: '墨声音频品牌视觉：深灰头戴降噪耳机与便携音箱、深色包装盒置于微水泥台面，蓝色轮廓光', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/tech-brand-logo.webp', alt: '墨声单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/tech-brand-poster.webp', alt: '墨声品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/tech-brand-vi.webp', alt: '墨声 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/tech-brand-materials.webp', alt: '墨声包装与门店物料设计：招牌、包装、标签与社媒模板', caption: '05 · 包装与门店物料' }
      ],
      services: ["品牌识别","包装与参数视觉","电商与社媒视觉"],
      challenge:
        '硬件产品参数强，但品牌视觉还停留在通用科技蓝与渐变色；包装、说明书、电商详情页彼此割裂，卖点很难一眼看懂。',
      approach:
        '从声音本身提取图形：一道耳机弧线框住声波竖条，收成圆形徽章，深空黑打底、雾银给信息、电光蓝只用来标示关键交互与参数。包装用硬朗网格与大字型号，开箱卡片和详情页延续等宽数字与表格式排版，让科技感来自秩序而不是炫光。',
      deliverables: [
        '品牌定位与命名视觉',
        '超级符号与 LOGO 系统',
        '包装盒 / 铭牌 / 开箱卡',
        '电商详情页与参数模块模板',
        '基础 VI 规范与工艺建议'
      ]
    },
    'outdoor-brand': {
      index: 36,
      category: 'graphic',
      categoryLabel: '平面设计',
      year: '2026',
      title: '野行',
      sub: '城市户外品牌识别与吊牌系统',
      image: 'assets/images/outdoor-brand.webp',
      alt: '野行户外品牌视觉：橄榄绿冲锋衣、卡其帆布双肩包与橙色山峰罗盘吊牌置于岩石上，背景晨雾山脊',
      gallery: [
        { image: 'assets/images/outdoor-brand.webp', alt: '野行户外品牌视觉：橄榄绿冲锋衣、卡其帆布双肩包与橙色山峰罗盘吊牌置于岩石上，背景晨雾山脊', caption: '01 · 品牌视觉效果图' },
        { image: 'assets/images/outdoor-brand-logo.webp', alt: '野行单独 LOGO 图：超级符号徽章、中英文字标与方形徽记', caption: '02 · 单独 LOGO 与标识组合' },
        { image: 'assets/images/outdoor-brand-poster.webp', alt: '野行品牌主视觉海报设计', caption: '03 · 品牌主视觉海报' },
        { image: 'assets/images/outdoor-brand-vi.webp', alt: '野行 VI 视觉识别基础规范：标准色、安全区、辅助图形与字体', caption: '04 · VI 规范' },
        { image: 'assets/images/outdoor-brand-materials.webp', alt: '野行包装与门店物料设计：招牌、包装、标签与社媒模板', caption: '05 · 包装与门店物料' }
      ],
      services: ["品牌识别","吊牌与织标","包装与社媒视觉"],
      challenge:
        '冲锋衣、背包与露营线经常各做一套 logo，面料科技与尺码信息挤在洗水标上；品牌想从「性价比装备」升级到有主张的城市户外品牌。',
      approach:
        '用「山脊 + 罗盘」合成一枚可读的超级符号：锯齿山线压住轮廓，罗盘指针用野行橙点出方向。主色取松林绿与沙岩白，橙色只做路标式提示；吊牌、织标、洗水标与包装腰封共享编号系统，像装备清单一样直接耐读，社媒排版沿用等高线与路径折线。',
      deliverables: [
        '品牌定位与口号梳理',
        '超级符号与 LOGO 系统',
        '服装吊牌 / 织标 / 洗水标规范',
        '包装腰封与露营贴纸系统',
        '社媒与电商模板'
      ]
    },
    'retail-hotpot': {
      index: 30,
      category: 'retail',
      categoryLabel: '工装空间',
      year: '2026',
      title: '鼎沸火锅 · 静安店',
      sub: '94㎡ 商场餐饮店 · 品牌空间落地',
      image: 'assets/images/retail-hotpot.webp',
      alt: '鼎沸火锅静安商场店效果图：朱红与炭黑主调、黄铜吊灯、卡座与暖色石面',
      gallery: [
        { image: 'assets/images/retail-hotpot.webp', alt: '鼎沸火锅静安商场店效果图：朱红与炭黑主调、黄铜吊灯、卡座与暖色石面', caption: '01 · 门店空间效果图' },
        { image: 'assets/images/retail-hotpot-room.webp', alt: '鼎沸火锅等位区与入口效果图：火纹装饰墙、等位长凳与朱红迎宾台', caption: '02 · 等位区效果图' },
        { image: 'assets/images/retail-hotpot-facade.webp?v=20261226j', alt: '鼎沸火锅静安店门头立面效果图：朱红釉面砖与炭黑铝板、黄铜徽标与「鼎沸火锅」字标招牌、通透玻璃门面', caption: '03 · 门头立面效果图' },
        { image: 'assets/images/retail-hotpot-plan.webp', alt: '鼎沸火锅静安店平面布置与动线图：等位、明档、卡座与外卖分流', caption: '04 · 平面布置与动线' },
        { image: 'assets/images/retail-hotpot-mood.webp', alt: '鼎沸火锅静安店材质色彩与灯光方案：沸腾朱红、炭黑、米白与黄铜', caption: '05 · 材质色彩与灯光' },
        { image: 'assets/images/retail-hotpot-signage.webp', alt: '鼎沸火锅静安店空间导视陈列落位与预算结构', caption: '06 · 导视陈列与预算结构' }
      ],
      services: ['餐饮空间', '门头设计', '品牌 VI 落地', '动线与排烟'],
      challenge:
        '商场餐饮店既要过消防、排烟与食安验收，又要在整条餐饮层里被一眼认出。鼎沸已有完整品牌视觉，空间必须和包装、菜单、外卖贴纸说同一套语言。',
      approach:
        '把「沸腾」火纹转成等位区釉面砖背景，朱红与炭黑做门头和卡座基调，黄铜只做灯具与收边点缀。平面按「等位 → 入座 → 明档出餐 → 结账」单向排布，外卖取餐口贴收银不穿堂；堂食旁边设置品牌打卡墙与底料零售陈列，让过路客流直接转化为进店与带走。',
      deliverables: [
        '商场店平面布置与座位数规划',
        '门头立面、招牌灯光与等位区视觉深化',
        '材质色卡与灯光分层',
        '空间导视与陈列落位图',
        '与包装、菜单统一的 VI 落地清单'
      ]
    },
    'retail-coffee': {
      index: 31,
      category: 'retail',
      categoryLabel: '工装空间',
      year: '2026',
      title: '山野咖啡 · 南山店',
      sub: '58㎡ 街角咖啡店 · 堂食 + 豆零售',
      image: 'assets/images/retail-coffee.webp',
      alt: '山野咖啡南山街角店效果图：米白墙面、朱橙吧台、浅橡木货架与临街外摆',
      gallery: [
        { image: 'assets/images/retail-coffee.webp', alt: '山野咖啡南山街角店效果图：米白墙面、朱橙吧台、浅橡木货架与临街外摆', caption: '01 · 门店空间效果图' },
        { image: 'assets/images/retail-coffee-room.webp', alt: '山野咖啡吧台与零售豆货架效果图：浅橡木层架、米白豆袋与朱橙杯具', caption: '02 · 吧台陈列效果图' },
        { image: 'assets/images/retail-coffee-facade.webp?v=20261226j', alt: '山野咖啡南山店门头立面效果图：暖白墙面、浅橡木格栅、黑色雨棚与「山野咖啡」字标招牌', caption: '03 · 门头立面效果图' },
        { image: 'assets/images/retail-coffee-plan.webp', alt: '山野咖啡南山店平面布置与动线图：点单出品分流、豆货架与外摆', caption: '04 · 平面布置与动线' },
        { image: 'assets/images/retail-coffee-mood.webp', alt: '山野咖啡南山店材质色彩与灯光方案：燕麦纸白、山野朱橙与浅橡木', caption: '05 · 材质色彩与灯光' },
        { image: 'assets/images/retail-coffee-signage.webp', alt: '山野咖啡南山店空间导视陈列落位与预算结构', caption: '06 · 导视陈列与预算结构' }
      ],
      services: ['咖啡门店', '门头设计', '零售陈列', '外摆与立面'],
      challenge:
        '街角店的自然客流靠立面和光线，但 58㎡ 同时要放吧台、手冲、座位、豆零售与外摆，很容易变成拥挤的"咖啡仓库"。',
      approach:
        '两面临街都保留大窗与外摆，用米白墙和浅橡木把自然光留足，只用朱橙在吧台立面与杯具上点缀。点单与出品分走内外两侧，豆货架正对入口把零售变成体验，菜单板用模块化磁吸标签，换季上新不重做立面。',
      deliverables: [
        '街角店平面与外摆布置图',
        '门头立面、雨棚与招牌灯光设计',
        '吧台设备与手冲区尺寸',
        '豆货架陈列与标签系统',
        '材质色卡与灯光方案',
        '与包装同版式的门店导视清单'
      ]
    },
    'retail-tea': {
      index: 32,
      category: 'retail',
      categoryLabel: '工装空间',
      year: '2026',
      title: '青柠茶事 · 朝阳店',
      sub: '42㎡ 快取茶饮店 · 点单 + 自提',
      image: 'assets/images/retail-tea.webp',
      alt: '青柠茶事朝阳快取店效果图：青柠绿与米白主调、不锈钢取餐台与等候凳',
      gallery: [
        { image: 'assets/images/retail-tea.webp', alt: '青柠茶事朝阳快取店效果图：青柠绿与米白主调、不锈钢取餐台与等候凳', caption: '01 · 门店空间效果图' },
        { image: 'assets/images/retail-tea-room.webp?v=20261226j', alt: '青柠茶事门头效果图：米白立面、青柠切片霓虹圆标与两侧「LIME TEA STUDIO · 青柠茶事」字标、临街点单窗', caption: '02 · 门头立面效果图' },
        { image: 'assets/images/retail-tea-facade.webp?v=20261226j', alt: '青柠茶事朝阳店快取点单与取餐窗口立面效果图：青柠绿与暖白灯箱、圆形切片标识与「青柠茶事」字标、双窗口', caption: '03 · 点单与取餐窗口立面' },
        { image: 'assets/images/retail-tea-plan.webp', alt: '青柠茶事朝阳店平面布置与动线图：点单、制作、取餐单向不回头', caption: '04 · 平面布置与动线' },
        { image: 'assets/images/retail-tea-mood.webp', alt: '青柠茶事朝阳店材质色彩与灯光方案：茶汤米白、青柠绿与牛皮纸', caption: '05 · 材质色彩与灯光' },
        { image: 'assets/images/retail-tea-signage.webp', alt: '青柠茶事朝阳店空间导视陈列落位与预算结构', caption: '06 · 导视陈列与预算结构' }
      ],
      services: ['新茶饮门店', '门头设计', '快取动线', '门头超级符号'],
      challenge:
        '商圈快取店面积只有 42㎡，高峰期要接住外卖与自提两股人流，门口一堵就直接影响成交；同时门头必须在十几米外就能被认出来。',
      approach:
        '门头只保留一枚青柠八瓣放射圆标与四个字，用背发光在商圈里抢眼；室内按「点单 → 制作 → 取餐」单向排布，取餐口贴门侧，外卖骑手不必进店。后场做足原料与杯材仓储，前场不鼓励久坐，把面积让给出杯效率。',
      deliverables: [
        '快取店平面与单向动线图',
        '制冰净水与设备产能预留',
        '门头立面、招牌灯箱与点单取餐窗口设计',
        '材质色卡与操作区照明',
        '与杯套、手提袋统一的门店视觉'
      ]
    }

  };

  /* ------------------------------------------------------------------
     Enriched case details: specs, highlights, delivery notes & related cases
     ------------------------------------------------------------------ */
  const DETAIL_EXTRAS = {

    'tuxi-brand': {
      specs: [['行业', '宠物消费 · 手作宠物烘焙'], ['客户类型', '新品牌首店 / 电商起步'], ['项目周期', '3 周'], ['交付规格', '印刷 CMYK + 电商主图']],
      highlights: ['把兔子与麦穗合成一枚闭眼微笑的线描符号，一眼读懂「宠物 + 手作烘焙」', '暖橙负责食欲、深棕负责信任，两色印刷就能撑起整条包装', '符号、字标、方形徽记三件套，袋装、贴纸、头像统一识别'],
      deliveryNote: '附自封袋刀版、贴纸尺寸与烫金 / 覆膜工艺建议，新口味只需替换口味标签。',
      related: ['pet-brand', 'bakery-brand']
    },
    'shanzhi-brand': {
      specs: [['行业', '餐饮 · 精品咖啡'], ['客户类型', '高山手冲 / 自有烘焙'], ['项目周期', '3 周'], ['交付规格', '印刷 CMYK + 电商主图']],
      highlights: ['两座山峰与一颗咖啡豆共用一条线：远看是山，近看是豆', '墨绿单色 + 米白留白，安静克制的精品咖啡气质', '豆袋、挂耳盒、杯垫共用一套网格，换豆种不换版式'],
      deliveryNote: '附豆袋刀版、标签模切尺寸与专色印刷建议，不同海拔豆种按标签色区分。',
      related: ['coffee-brand', 'qinglan-brand']
    },
    'qiyunli-brand': {
      specs: [['行业', '文旅 · 山间设计师民宿'], ['客户类型', '山居民宿升级'], ['项目周期', '3 周'], ['交付规格', '木刻 / 印刷 / 烫金']],
      highlights: ['云朵、屋檐与月牙共用一条线：屋檐从云里长出，月牙是山里的夜', '青绿对应山雾、深灰对应木瓦，线描细而圆润，木刻与烫金都清晰', '一套图形延展到门牌、房卡、钥匙牌与布草刺绣'],
      deliveryNote: '附门牌木刻尺寸、房卡烫金建议与布草刺绣线稿，方便山居现场施工。',
      related: ['fragrance-brand', 'shanzhi-brand']
    },
    'xianwai-brand': {
      specs: [['行业', '文化娱乐 · 独立音乐制作'], ['客户类型', '独立工作室 / 厂牌'], ['项目周期', '3 周'], ['交付规格', '印刷 CMYK + 烫金 + 电子屏']],
      highlights: ['琴弦与声波合为同一枚圆形符号，像唱片也像一只耳朵', '深蓝 + 暖金点缀，甩掉夜店霓虹感，安静但有分量', '单色 + 烫金即可落地，封套、名片、贴纸共用一套版式'],
      deliveryNote: '附封套刀版、烫金区域示意与社媒歌单封面模板，单曲发行可快速套用。',
      related: ['festival-poster', 'nova-headphones']
    },
    'qinglan-brand': {
      specs: [['行业', '食品饮料 · 高山茶'], ['客户类型', '高山云雾茶 / 自有茶园'], ['项目周期', '3 周'], ['交付规格', '印刷 CMYK + 铁罐印铁']],
      highlights: ['圆里画一片叶、两道山脊、三缕云气：像盖碗，也像茶印', '墨绿单色线描，铁罐与自封袋上不糊，成本也压得住', '留白版式只留圆标、茶名与一句话，气质清雅不堆字'],
      deliveryNote: '附铁罐印铁尺寸、自封袋刀版与烫哑金建议，不同茶类按标签色带区分。',
      related: ['shanzhi-brand', 'milk-tea-brand']
    },
    'shanwu-brand': {
      specs: [['行业', '食品饮料 · 高山云雾茶'], ['客户类型', '高山茶园 / 自有茶山'], ['项目周期', '3 周'], ['交付规格', '印刷 CMYK + 烫哑金 + 铁罐印铁']],
      highlights: ['把「山」写成层叠等高线、把「雾」写成山脚波纹，收进一枚细圆环徽记', '墨绿、米白、哑金三色，礼盒与铁罐只靠一枚徽记就能认出', '礼盒、铁罐、牛皮纸袋、吊牌共用一套网格，换茶季不换版式'],
      deliveryNote: '附礼盒刀版、铁罐印铁尺寸与烫哑金 / 压凹工艺建议，不同茶季按内衬标签色区分。',
      related: ['qinglan-brand', 'yunxiu-brand']
    },
    'yunxiu-brand': {
      specs: [['行业', '食品饮料 · 生态茶园'], ['客户类型', '高山茶园 / 礼盒装茶'], ['项目周期', '3 周'], ['交付规格', '印刷 CMYK + 烫哑金 + 礼盒刀版']],
      highlights: ['三座折线山峰 + 层叠茶垄合成一枚叶片轮廓徽记：上为山、下为茶', '深墨绿与米白双主色，烫哑金点缀，礼盒与纸袋一眼成套', '从名片、封口贴、吊牌延展到礼盒、手提袋与社媒模板，一套版式通用'],
      deliveryNote: '附礼盒刀版、烫金区域示意与纸袋尺寸，茶季礼盒可沿用同一套版式更换内衬。',
      related: ['qinglan-brand', 'shanwu-brand']
    },
    'hotpot-brand': {
      specs: [['行业', '餐饮 · 川渝火锅'], ['客户类型', '商场新店 / 零售底料'], ['项目周期', '4 周'], ['交付规格', '印刷 CMYK + 社媒切图']],
      highlights: ['把沸腾红油与九宫格秩序提炼成「旋涡火纹」徽章，门店与零售装共用一套图形', '大字标与方言短句负责热闹，锅底分级与食材图标负责点单效率', '底料零售装延展到礼盒与外卖贴纸，让堂食之外也能带品牌回家'],
      deliveryNote: '源文件按印刷、门店、线上三类分文件夹整理，并附纸张、烫金与覆膜工艺建议。',
      related: ['coffee-brand', 'bbq-brand']
    },
    'hotpot-film': {
      specs: [['行业', '餐饮 · 川渝火锅'], ['成片时长', '00\'30" + 15" × 3'], ['项目周期', '3 周'], ['投放场景', '信息流 / 门店屏 / 外卖平台']],
      highlights: ['以「沸腾」为剪辑节拍器，融油、爆香、七上八下到碰杯层层推进', '微距到群像的景别递进，让食欲与热闹在一支片子里同时成立', '同期声放大咕嘟声、涮筷声与笑声，补足屏幕闻不到的香气'],
      deliveryNote: '交付横版主片与竖版切条，附字幕文件与各平台码率、封面规格清单。',
      related: ['hotpot-brand', 'bbq-film']
    },
    'coffee-brand': {
      specs: [['行业', '餐饮 · 精品咖啡'], ['客户类型', '市集摊位升级'], ['项目周期', '3 周'], ['交付规格', '印刷 CMYK + 电商版']],
      highlights: ['太阳、山峰与波纹组成徽章式图形，把「把山野装进口袋」变成可延展资产', '炭黑与朱橙在米白包装上建立强对比，货架识别度高', '模块化标签系统让不同豆种低成本延展，不改版式只换信息'],
      deliveryNote: '含豆种标签模板与杯套印刷尺寸表，门店可自行增补新品。',
      related: ['coffee-film', 'bakery-brand']
    },
    'coffee-film': {
      specs: [['行业', '餐饮 · 精品咖啡'], ['成片时长', '01\'00" + 15" × 3'], ['项目周期', '2 周'], ['投放场景', '门店屏 / 社媒 / 电商']],
      highlights: ['以「萃取」为线索，用微距、蒸汽与逆光把一杯浓缩拍成小小的仪式', '剪辑由慢到快再回到安静，让 60 秒有完整的呼吸节奏', '声音设计突出油脂细响与环境声，不用大段口播也能感到温度'],
      deliveryNote: '交付主片、竖版切条与无字幕母版，方便后续替换多语言字幕。',
      related: ['coffee-brand', 'bakery-brand']
    },
    'bbq-brand': {
      specs: [['行业', '餐饮 · 夜宵烧烤'], ['客户类型', '路边摊升级小馆'], ['项目周期', '4 周'], ['交付规格', '印刷 + 门头灯箱']],
      highlights: ['炭火橙 × 深夜蓝 × 米白建立夜晚与火的关系，甩掉廉价感又留住江湖气', '标志从火星与斜签提炼，粗黑大字与手写菜单并置，有秩序也有烟火', '防油牛皮纸串袋、搪瓷盘与发光灯箱共用一套语言'],
      deliveryNote: '附防油纸材与灯箱色温建议，确保夜景下的实际显色与设计稿一致。',
      related: ['bbq-film', 'hotpot-brand']
    },
    'bbq-film': {
      specs: [['行业', '餐饮 · 夜宵烧烤'], ['成片时长', '00\'20" + 6" × 3'], ['项目周期', '2 周'], ['投放场景', '信息流 / 门店大屏 / 外卖']],
      highlights: ['让炭火做节拍器：明灭、滴油爆火星、撒料与举杯快切交替', '蓝调夜空把炭火橙衬得更烫，20 秒里把「馋」推到「现在就去」', '最后 3 秒落门店灯箱与套餐信息，兼顾氛围与转化'],
      deliveryNote: '含大屏循环版与竖版强钩子版，附封面与投放文案建议。注：本样片含夜拍合成，不在全 AI 标准套餐内，同类夜场需求可单独评估。',
      related: ['bbq-brand', 'hotpot-film']
    },
    'festival-poster': {
      specs: [['行业', '文化活动 · 艺术节'], ['客户类型', '城市公共活动'], ['项目周期', '3 周'], ['交付规格', '大牌 / 票务 / 周边']],
      highlights: ['朱橙太阳与钴蓝圆弧构成视觉中心，在街头一眼可辨', '网点、错版与星芒叠印，复古印刷质感里保留当代节奏', '一套主视觉覆盖 3:4、1:1 与横版，从户外大牌延到票根与工作证'],
      deliveryNote: '交付可编辑主视觉源文件与多尺寸导出规范，便于主办方后续加场延展。',
      related: ['fragrance-brand', 'nova-headphones']
    },
    'nova-headphones': {
      specs: [['行业', '消费电子'], ['成片时长', '00\'45" + 15" × 2'], ['项目周期', '3 周'], ['交付规格', '发布会 / 社媒投放']],
      highlights: ['用一圈钴蓝光环把「降噪与声场」转译为直觉视觉', '橙色轮廓光勾出耳罩体量，极简场景让产品成为唯一主角', '45 秒只讲一件事：戴上它，世界安静下来'],
      deliveryNote: '交付主片、竖版切条与发布会暖场循环版，含无损音频母版。注：本样片为 3D / CG 概念样片，不在全 AI 标准套餐内，同类三维 / CG 需求可单独评估。',
      related: ['lake-film', 'festival-poster']
    },
    'fragrance-brand': {
      specs: [['行业', '美妆 · 东方香氛'], ['客户类型', '新晋品牌'], ['项目周期', '4 周'], ['交付规格', '包装 + 电商视觉']],
      highlights: ['低饱和鼠尾草绿、琥珀色与暖米白建立安静的识别色谱', '瓶标只留一片抽象叶脉，克制地避开传统符号堆砌', '可回收纸浆内托与无塑封结构，让质感与环保同时成立'],
      deliveryNote: '附瓶标刀版、香卡工艺与电商主图模板，方便后续上新香型。',
      related: ['festival-poster', 'coffee-brand']
    },
    'lake-film': {
      specs: [['行业', '文旅目的地'], ['成片时长', '01\'45" + 30" × 3'], ['项目周期', '2 周（全 AI 制作）'], ['投放场景', '形象片 / 社媒传播']],
      highlights: ['把镜头交给一条小船，用清晨、薄雾与桨声建立沉浸感', '克制旁白加大量环境声，把「慢下来」变成可感知的体验', '同一套素材剪出横版形象片与竖版短片，兼顾调性与传播效率'],
      deliveryNote: '交付 4K 母版、社媒竖版与字幕文件，含可用空镜清单。',
      related: ['nova-headphones', 'seafood-film']
    },
    'milk-tea-brand': {
      specs: [['行业', '餐饮 · 新茶饮'], ['客户类型', '区域连锁 / 夏日上新'], ['项目周期', '3 周'], ['交付规格', '印刷 + 门店物料']],
      highlights: ['把切面青柠提炼成八瓣放射徽章，成为可长期复用的品牌资产', '透明杯为主角，杯套只留窄环与一枚徽章，不抢茶汤的清爽感', '牛皮纸袋单色专色印刷，压住单件成本也延续鲜果现做的气质'],
      deliveryNote: '含杯型印刷展开图、专色色值与外卖贴纸模板，便于门店补货。',
      related: ['milk-tea-film', 'coffee-brand']
    },
    'milk-tea-film': {
      specs: [['行业', '餐饮 · 新茶饮'], ['成片时长', '00\'25" + 6" / 15"'], ['项目周期', '2 周'], ['投放场景', '信息流 / 门店屏 / 外卖']],
      highlights: ['AI 升格慢镜锁住青柠汁撞上冰块的瞬间，让清爽感有画面证据', '逆光呈现果肉纤维、气泡与水珠，把透明度做成通透层次', '以一声冰块碰撞起拍，节奏跟着捣柠檬的动作走到产品落版'],
      deliveryNote: '交付横版主片与两种长度竖版切条，附封面与投放文字建议。',
      related: ['milk-tea-brand', 'fried-chicken-film']
    },
    'bakery-brand': {
      specs: [['行业', '餐饮 · 社区烘焙'], ['客户类型', '日烤现售门店'], ['项目周期', '3 周'], ['交付规格', '包装印刷 + 门店物料']],
      highlights: ['单线麦穗与暖麦金、陶土棕建立手作但有秩序的温度', '3 种通用袋型覆盖每日现烤的多品类，减少包材库存', '只用一枚可换日期的封签区分品类，换品不换视觉'],
      deliveryNote: '附袋型刀版、封签印刷建议与价目板模板，门店可独立更新每日品项。',
      related: ['coffee-brand', 'coffee-film']
    },
    'seafood-film': {
      specs: [['行业', '餐饮 · 潮汕海鲜'], ['成片时长', '00\'30" + 15" × 2'], ['项目周期', '2 周'], ['投放场景', '门店大屏 / 本地生活信息流']],
      highlights: ['以砂锅揭盖的蒸汽扑镜头开场，把「烫」拍得有触感', '暖钨光打在浓稠汤面与鲜亮海鲜上，深青蓝背景反衬食欲', '捞粥手部特写与克制环境声收尾，兼顾夜宵与家庭聚餐场景'],
      deliveryNote: '交付横版大屏循环版与竖版信息流版，附落版信息与字幕文件。',
      related: ['hotpot-film', 'noodle-brand']
    },
    'noodle-brand': {
      specs: [['行业', '餐饮 · 中式面馆'], ['客户类型', '老店连锁化'], ['项目周期', '3 周'], ['交付规格', '外卖包材 + 堂食菜单']],
      highlights: ['靛蓝与米白两色加一只线描面碗，把「简」做成可复制的秩序', '外卖袋做防油内覆膜，汤面分装用同色贴纸区分，打包更利落', '菜单按汤面 / 浇头 / 小菜重排层级，堂食与外卖共用一套逻辑'],
      deliveryNote: '含外卖盒贴纸尺寸与菜单栅格模板，便于新增门店与菜品时直接套用。',
      related: ['bakery-brand', 'seafood-film']
    },
    'fried-chicken-film': {
      specs: [['行业', '餐饮 · 炸鸡快餐'], ['成片时长', '00\'15" + 6" 强钩子版'], ['项目周期', '2 周'], ['投放场景', '信息流 / 社媒']],
      highlights: ['开场 1 秒即双手掰开鸡腿，脆皮裂开与碎屑飞溅直接给出强钩子', 'AI 升格慢镜锁住爆汁与掉渣，放大「咔嚓」拟音做听觉记忆', '最后 2 秒落新品名称与到店提示，把食欲转化为行动'],
      deliveryNote: '交付 9:16、1:1 投放版本与无字幕母版，附封面与首屏文案建议。',
      related: ['milk-tea-film', 'bbq-film']
    },
    'interior-shanghai': {
      specs: [['城市 / 面积', '上海静安 · 89㎡'], ['户型', '两室一厅 · 老公房'], ['居住需求', '年轻家庭自住改善'], ['方案范围', '平面 / 材质 / 收纳 / 软装']],
      highlights: ['拆掉阳台隔墙让南向采光直接进客厅，老房白天基本不用开灯', '玄关与客厅整墙通顶收纳，鞋、外套、玩具、行李一次收完', '奶白 + 浅橡木 + 藤编的低饱和语言，耐看也好打理'],
      deliveryNote: '含现场复尺、平面布置、材质色卡、柜体分格与软装清单；施工报价以现场复尺与本地工长报价为准。',
      related: ['interior-shenzhen', 'interior-beijing']
    },
    'interior-shenzhen': {
      specs: [['城市 / 面积', '深圳南山 · 118㎡'], ['户型', '三室两厅 · 改善型'], ['面向人群', '二胎 + 长辈同住家庭'], ['方案范围', '平面 / 材质 / 收纳 / 软装']],
      highlights: ['打通餐厨、岛台居中，备餐与亲子互动在同一动线上完成', '整侧隐形收纳墙把杂物藏起来，横厅保持完整开阔', '长辈房靠公卫、儿童房靠主卧，独立家政区不占景观阳台'],
      deliveryNote: '含横厅与三房平面、岛台与隐形柜深化尺寸、灯光点位与收纳分区清单。',
      related: ['interior-shanghai', 'interior-beijing']
    },
    'interior-beijing': {
      specs: [['城市 / 面积', '北京朝阳 · 76㎡'], ['户型', '紧凑小三居 · 学区房'], ['面向人群', '有学龄儿童的城市家庭'], ['方案范围', '平面 / 柜体 / 材质 / 软装']],
      highlights: ['先定柜体再定家具，通顶收纳墙把电视嵌进柜体，视觉多出一间房', '窗边抽屉卡座替代占地餐桌椅，坐人与储物二合一', '书房做书桌 + 榻榻米地箱，一房两用应对学习与来客'],
      deliveryNote: '含紧凑三居平面、柜体深化与护眼灯光方案，附小体量家具尺寸清单。',
      related: ['interior-shanghai', 'interior-shenzhen']
    },
    'interior-esports': {
      specs: [['空间 / 面积', '独立房间 · 28㎡'], ['用途', '电竞工作 + 临时客卧'], ['风格', '暗调现代 · 木质吸音'], ['方案范围', '平面 / 材质 / 灯光 / 收纳']],
      highlights: ['先定桌面设备再排插座网口，桌面无外露线材', '吸音格栅与双层遮光帘同时解决回声与控光', '折叠沙发床收起是休息角，展开即变临时客卧'],
      deliveryNote: '含平面布置、桌面与电路点位、材质灯光及收纳清单；主机散热与独立回路须由现场电工复核。',
      related: ["interior-loft","interior-shanghai"]
    },
    'interior-loft': {
      specs: [['空间 / 面积', '挑高公寓 · 45㎡'], ['层高', '约 4.2m · 夹层一室'], ['风格', '轻盈现代 · 奶油白 + 浅橡木'], ['方案范围', '平面 / 夹层 / 材质 / 收纳']],
      highlights: ['夹层只安排睡眠，玻璃栏杆让挑高光线贯通不压抑', '岛台一体化餐厨，独居与聚会两种模式随时切换', '楼梯下做抽屉与鞋柜，开放书架兼作隔断'],
      deliveryNote: '含双层平面、钢梯与玻璃栏杆尺寸、厨房排烟及收纳清单；钢结构与夹层须先确认物业规定并由专业结构方复核。',
      related: ["interior-esports","interior-wabi"]
    },
    'interior-wabi': {
      specs: [['空间 / 面积', '改善两居 · 62㎡'], ['户型', '两室一厅 · 无主灯'], ['风格', '侘寂奶油 · 低饱和'], ['方案范围', '平面 / 材质 / 灯光 / 收纳']],
      highlights: ['整墙隐形通顶柜与墙面齐平，客厅保持完整留白', '弧形门洞与暗藏灯带柔化边界，见光不见灯', '统一燕麦色微水泥与原木，靠材质肌理而非造型出质感'],
      deliveryNote: '含两居平面、隐形柜收口、微水泥基层要求与无主灯点位；微水泥施工对基层平整度要求较高，需现场验收。',
      related: ["interior-vintage","interior-shenzhen"]
    },
    'interior-vintage': {
      specs: [['空间 / 面积', '一室一厅 · 58㎡'], ['户型', '客厅 + 卧室 + 餐厨'], ['风格', '中古复古 · 胡桃木基调'], ['方案范围', '平面 / 材质 / 灯光 / 收纳']],
      highlights: ['深胡桃木只占三成，暖白留白避免整屋发沉', '真材实料优先：人字拼、藤编、焦糖皮与做旧黄铜', '2400–3000K 暖调分层，配合斜阳出复古电影感'],
      deliveryNote: '含一居平面、墙面分色、木质与五金选型及灯光收纳清单；老房电路与地板基层须现场复尺后确认。',
      related: ["interior-wabi","interior-shanghai"]
    },
    'interior-french': {
      specs: [['空间 / 面积', '改善两居 · 86㎡'], ['户型', '两室一厅 · 弧形门洞'], ['风格', '轻法式奶油 · 低饱和暖调'], ['方案范围', '平面 / 材质 / 灯光 / 收纳']],
      highlights: ['弧形门洞、壁龛与柜体圆角统一半径，避免一处圆一处方', 'PU 线条压在 8–15mm，只勾轮廓不堆厚重雕花', '墙漆、柜门与砖同批比对色号，避免「三种白打架」'],
      deliveryNote: '含两居平面、弧线收口、同色色卡与暖光点位；弧形门洞须确认墙体非承重后再改造。',
      related: ["interior-wabi","interior-vintage"]
    },
    'interior-italian': {
      specs: [['空间 / 面积', '改善三居 · 128㎡'], ['户型', '三室两厅 · LDK 横厅'], ['风格', '意式深色极简 · 材质碰撞'], ['方案范围', '平面 / 材质 / 灯光 / 收纳']],
      highlights: ['黑岩板、黑镜、胡桃木与皮革交替，用反光与纹理避免整屋发闷', '电视墙保持安静，不做满墙岩板加格栅灯槽的固化造型', '深色空间先定基础照度，再叠加重点与氛围光'],
      deliveryNote: '含横厅平面、悬浮电视墙与隐形门收口、木饰面对花标准及三层灯光方案；深色墙板建议先做样板段验收。',
      related: ["interior-vintage","interior-shenzhen"]
    },
    'pet-brand': {
      specs: [['行业', '宠物 · 鲜粮'], ['客户类型', '新消费品牌'], ['项目周期', '4 周'], ['交付规格', '包装 + 电商视觉']],
      highlights: ['星球藏爪印：远看是图标，近看才认出宠物，货架上更容易被记住', '暖橘 / 奶油白 / 鼠尾草绿按产品线配色，主粮、零食、日用一眼区分', '粮袋、罐贴、小袋共用一套标签网格，补货上新不必重做视觉'],
      deliveryNote: '附粮袋刀版、罐贴尺寸与电商主图模板，方便按 SKU 延展；印刷工艺建议已写入交付文件，印刷制作费不含。',
      related: ["skincare-brand","fragrance-brand"]
    },
    'skincare-brand': {
      specs: [['行业', '美妆 · 护肤'], ['客户类型', '新锐护肤'], ['项目周期', '4 周'], ['交付规格', '瓶标 + 礼盒 + 电商']],
      highlights: ['圆形徽章把岛、叶脉与水滴合成一个记忆点，放大缩小都成立', '低饱和苔绿 + 米白 + 沙陶三色，温和专业又不撞脸', '瓶标、礼盒与详情页共用细线网格，上新成本更低'],
      deliveryNote: '附瓶标刀版、礼盒压凹与烫印建议、详情页模板；化妆品标签合规文字请以实际备案为准。',
      related: ["fragrance-brand","pet-brand"]
    },
    'tech-brand': {
      specs: [['行业', '数码 · 音频'], ['客户类型', '消费电子品牌'], ['项目周期', '5 周'], ['交付规格', '包装 + 电商 + 参数视觉']],
      highlights: ['耳机弧线 + 声波竖条收进一个圆形徽章，直接对应产品核心', '深空黑 + 雾银 + 电光蓝，把科幻感收成克制的高级科技感', '包装、铭牌与详情页共用一套参数网格，新品迭代不用重排'],
      deliveryNote: '附包装盒结构示意、铭牌工艺与详情页模块；航空电池标签与电子产品标识须按实际型号另行核对。',
      related: ["nova-headphones","outdoor-brand"]
    },
    'outdoor-brand': {
      specs: [['行业', '户外 · 服饰'], ['客户类型', '城市户外品牌'], ['项目周期', '5 周'], ['交付规格', '吊牌 + 织标 + 包装 + 社媒']],
      highlights: ['山脊与罗盘合成一个徽章，远看是山、近看指针，适合织标和印花', '松林绿 + 沙岩白 + 野行橙，橙色只做路标提示，硬朗而有方向感', '吊牌、洗标与包装用同一套编号网格，多品类扩充不乱'],
      deliveryNote: '附吊牌与织标尺寸、面料印花建议、包装腰封刀版；面料成分与洗水标内容须按实际检测结果标注。',
      related: ["tech-brand","hotpot-brand"]
    },
    'retail-hotpot': {
      specs: [['城市 / 面积', '上海静安 · 94㎡'], ['业态', '商场火锅餐饮店'], ['座位', '约 42 座（卡座 + 散座）'], ['方案范围', '平面 / 门头 / 材质 / 导视 / VI 落地']],
      highlights: ['门头用朱红釉面砖 + 炭黑铝板 + 黄铜徽标，在商场餐饮层一眼被认出', '把「沸腾」火纹转成等位区釉面砖背景，品牌图形变成空间记忆点', '等位、明档、出餐、外卖取餐单向分流，高峰期不穿堂', '堂食与底料零售陈列并置，把过路客流转化为进店与带走'],
      deliveryNote: '含平面布置、门头与等位区深化、材质灯光与空间导视落位；消防排烟须按商场要求报审。',
      related: ['retail-coffee', 'hotpot-brand']
    },
    'retail-coffee': {
      specs: [['城市 / 面积', '深圳南山 · 58㎡'], ['业态', '街角精品咖啡店'], ['座位', '约 18 座 + 外摆'], ['方案范围', '平面 / 门头 / 材质 / 导视 / VI 落地']],
      highlights: ['门头用暖白墙 + 浅橡木格栅 + 黑色雨棚收边，圆形徽记做主招与侧招', '两面临街大窗与外摆把自然光和过路人一起引进来', '点单与出品分走内外两侧，豆货架正对入口把零售变成体验', '模块化磁吸菜单标签，换季上新不重做门头与立面'],
      deliveryNote: '含街角店平面、吧台设备与豆货架尺寸、灯光方案与门店导视清单。',
      related: ['retail-tea', 'coffee-brand']
    },
    'retail-tea': {
      specs: [['城市 / 面积', '北京朝阳 · 42㎡'], ['业态', '快取茶饮门店'], ['模式', '点单 + 自提 + 外卖'], ['方案范围', '平面 / 门头 / 导视 / VI 落地']],
      highlights: ['门头只用一枚青柠圆标与四个字，十几米外即可识别', '临街门头与商场侧点单窗口统一用青柠圆标与暖白金属板，双面都被看见', '点单 → 制作 → 取餐单向不回头，骑手不进店', '按高峰单量反推制冰、净水与冷藏产能，再定台面长度'],
      deliveryNote: '含快取平面、设备产能预留、门头标识与导视落位；外摆须确认属地管理要求。',
      related: ['retail-coffee', 'milk-tea-brand']
    }

  };

  Object.entries(DETAIL_EXTRAS).forEach(([id, extra]) => {
    if (PROJECTS[id]) Object.assign(PROJECTS[id], extra);
  });

  /* 案例证据与买家场景（CASE_META）
     - scenario: 买家场景，用于首页推荐与案例页说明
     - before / after: 从什么状态到什么结果（自研概念案例的设定起点与产出）
     - featured: 首页默认只展示精选案例（featured: true），其余可展开或按业务筛选
     站内案例均为自研概念案例 / AI 辅助创作样片，用于展示方法与交付标准。 */
  const CASE_META = {

    'tuxi-brand': {
      featured: true,
      scenario: '宠物烘焙 · 品牌 LOGO',
      before: '想做宠物零食，手里却只有一堆卡通猫狗素材：没有一个能注册商标、印在袋子上也不糊的符号。',
      after: '一枚「兔子抱麦穗」线描符号 + 暖橙 / 深棕配色，从 LOGO 到自封袋、贴纸、社媒头像一套认得出。'
    },
    'shanzhi-brand': {
      featured: true,
      scenario: '精品咖啡 · 品牌 LOGO',
      before: '主打高山手冲，却和别家咖啡馆一样用着咖啡豆加英文手写体，说不出「山」在哪里。',
      after: '一枚墨绿「山形咖啡豆」符号 + 克制的留白网格，从豆袋到杯垫都像来自同一座山。'
    },
    'qiyunli-brand': {
      featured: true,
      scenario: '山间民宿 · 品牌 LOGO',
      before: '民宿风景很好，标识却是风景照加一行手写字，印在房卡、木牌上完全不像一个品牌。',
      after: '一枚「云里屋檐」线描符号 + 青绿 / 深灰配色，门牌、房卡、钥匙牌一眼统一，安静先于入住。'
    },
    'xianwai-brand': {
      featured: true,
      scenario: '独立音乐工作室 · 品牌 LOGO',
      before: '做的是克制高级的声音，用过的标志却是霓虹波形加耳机剪影，看上去像夜店而非工作室。',
      after: '一枚深蓝底暖金点的「声波琴弦」圆形符号，配烫金工艺，唱片封套与名片一眼高级。'
    },
    'qinglan-brand': {
      featured: true,
      scenario: '高山茶 · 品牌 LOGO',
      before: '茶叶包装堆满书法、印章与山水插画，放在货架上像土特产，看不出海拔与气质。',
      after: '一枚圆形「叶 · 山 · 云」线描符号 + 墨绿 / 米白配色，铁罐上一枚圆标就够，清雅可辨。'
    },
    'shanwu-brand': {
      featured: true,
      scenario: '高山云雾茶 · 品牌 LOGO 与包装',
      before: '货架堆满书法、印章与山水插画，看着像土特产，喝不出海拔与风味。',
      after: '一枚圆形「山峦云雾」线描徽记 + 墨绿 / 米白 / 哑金，礼盒与铁罐一枚徽记就够，安静高级。'
    },
    'yunxiu-brand': {
      featured: true,
      scenario: '生态茶园 · 品牌 LOGO 与 VI',
      before: '散装茶袋只有茶名与产地，礼盒和门店各做各的，看不出山场与品质。',
      after: '一枚「山峰茶垄」徽记 + 深墨绿 / 米白 + 烫哑金，礼盒、纸袋、茶罐连成一套，安静有分量。'
    },
    'hotpot-brand': {
      featured: true,
      scenario: '火锅开店 · 品牌全案',
      before: '社区街边店要开进商场：门店、外卖与零售底料各说各话，新客只当它是「又一家火锅」。',
      after: '一枚「沸腾」火纹徽章 + 朱红 / 米白 / 炭黑系统，一套语言覆盖菜单、门头、围裙与可带走的底料零售装。'
    },
    'hotpot-film': {
      scenario: '火锅品牌 · 食欲广告',
      before: '只有底料和铜锅的菜品图，缺少「一桌人一口锅」的记忆点，也拆不出竖版投放素材。',
      after: '以「沸腾」为节奏的 30 秒概念片：融化、爆香、涮烫到碰杯，并切出 3 条 15 秒竖版。'
    },
    'coffee-brand': {
      scenario: '咖啡品牌 · 包装焕新',
      before: '只在本地市集出现的咖啡摊，包装换过很多稿，却没有能在货架上被一眼认出的符号。',
      after: '太阳 / 山峰 / 波纹徽章 + 炭黑朱橙配色，3 款豆种共享一套包装系统，延展成本可控。'
    },
    'coffee-film': {
      featured: true,
      scenario: '咖啡品牌 · 品牌形象片',
      before: '包装已经会说话，品牌却还没有一条能解释「这杯咖啡为什么值得等」的影片。',
      after: '以「萃取」为线索的 60 秒概念短片：微距、逆光与蒸汽把一杯浓缩拍成小仪式，并切出 3 条 15 秒竖版。'
    },
    'bbq-brand': {
      featured: true,
      scenario: '烧烤夜宵 · 品牌识别',
      before: '炭火味很足，但包装、菜单与夜宵季物料各做各的，看不出是同一家店。',
      after: '炭黑 + 牛皮纸 + 火星橙的识别系统，从包装到夜宵季物料一次统一。'
    },
    'bbq-film': {
      scenario: '烧烤品牌 · 夜宵季广告',
      before: '夜宵季想投信息流，手里只有静态菜品照，前 3 秒抓不住人。',
      after: '20 秒概念广告：炭火火星、油脂滴落与碰杯声做前 3 秒钩子，另配竖版切片。'
    },
    'festival-poster': {
      scenario: '艺术节 · 主视觉',
      before: '活动信息散落在多张海报里，售票页与现场物料没有统一记忆点。',
      after: '暖橙 × 紫的几何字体主视觉，一套版式延展到海报、门票与社媒。'
    },
    'nova-headphones': {
      scenario: '消费电子 · 新品短片',
      before: '新品只有参数表和渲染图，「空间感」这个卖点很难被一眼听懂。',
      after: '45 秒概念短片用声波与光带把空间音频视觉化，并切出竖版信息流素材。'
    },
    'fragrance-brand': {
      scenario: '香氛品牌 · 包装系统',
      before: '东方香氛定位很雅，但瓶标堆满传统符号，货架上反而没有记忆点。',
      after: '鼠尾草绿 + 琥珀 + 米白的安静色谱，一片抽象叶脉瓶标撑起整条香型。'
    },
    'lake-film': {
      scenario: '文旅目的地 · 形象片',
      before: '风景素材很多，却剪不出一条让人想「慢下来」的片子。',
      after: '以一条小船串起清晨、薄雾与桨声的 105 秒概念片，另剪 3 条 30 秒社媒短片。'
    },
    'milk-tea-brand': {
      scenario: '新茶饮 · 杯型包装',
      before: '区域连锁每次上新都重做杯套与手提袋，门店补货和物料成本越来越高。',
      after: '八瓣青柠徽章 + 窄环杯套，透明杯当主角，牛皮纸袋单色印刷压住单件成本。'
    },
    'milk-tea-film': {
      featured: true,
      scenario: '新茶饮 · 新品短视频',
      before: '夏日新品需要一条「看着就凉快」的短视频，现有素材却只有产品摆拍。',
      after: '25 秒概念广告：青柠汁撞冰块、气泡与捣柠檬节奏，交付横版主片 + 两种竖版。'
    },
    'bakery-brand': {
      scenario: '社区烘焙 · 包装系统',
      before: '每天现烤的品类太多，包材与价签频繁更换，门店视觉越来越乱。',
      after: '单线麦穗 + 暖麦金，3 种通用袋型加一枚可换日期封签，换品不换视觉。'
    },
    'seafood-film': {
      scenario: '潮汕海鲜 · 门店广告',
      before: '砂锅粥的「烫」与「鲜」只能靠文字说明，短视频里缺少食欲钩子。',
      after: '30 秒概念广告：揭盖蒸汽开场，暖钨光打在汤面，横版大屏 + 竖版信息流。'
    },
    'noodle-brand': {
      scenario: '中式面馆 · 连锁化',
      before: '老店准备开分店，外卖袋、汤面分装与菜单全凭店员经验。',
      after: '靛蓝 + 米白的线描面碗系统，外卖袋、贴纸与堂食菜单共用一套逻辑。'
    },
    'fried-chicken-film': {
      featured: true,
      scenario: '炸鸡快餐 · 新品短视频',
      before: '新品要在 15 秒内让人记住「脆」，现有摆拍素材既没有声音也没有动作。',
      after: '1 秒掰开鸡腿的强钩子 + 高速碎屑与「咔嚓」拟音，交付 9:16 与 1:1 两个版本。'
    },
    'pet-brand': {
      scenario: '宠物消费 · 品牌包装',
      before: '宠物粮包装只堆肉块与萌宠照片，主粮、零食、日用各做各的，货架上认不出是同一家。',
      after: '星球藏爪印的超级符号 + 暖橘 / 奶油白 / 鼠尾草绿色带系统，一套语言覆盖全 SKU。'
    },
    'skincare-brand': {
      scenario: '护肤美妆 · 品牌视觉',
      before: '白底加叶子的护肤包装满街都是，瓶标信息堆叠，货架上记不住，价格也卖不上去。',
      after: '苔绿圆形叶脉徽章 + 三色克制色谱，瓶标、礼盒与详情页用同一套细线秩序。'
    },
    'tech-brand': {
      scenario: '数码硬件 · 品牌包装',
      before: '通用科技蓝加渐变色，包装、说明书与详情页像三个品牌，卖点没人看得懂。',
      after: '耳机弧线框住声波竖条的圆形徽章，黑银蓝三色 + 参数化网格，一整套科技秩序。'
    },
    'outdoor-brand': {
      scenario: '城市户外 · 品牌识别',
      before: '冲锋衣、背包、露营各用各的标，面料与尺码信息挤在洗标上，看不出品牌主张。',
      after: '山脊 + 罗盘超级符号，松林绿与野行橙的路标式系统，从吊牌到社媒一套语气。'
    },
  };

  Object.entries(CASE_META).forEach(([id, meta]) => {
    if (PROJECTS[id]) Object.assign(PROJECTS[id], meta);
  });

  Object.entries(PROJECTS).forEach(([id, project]) => {
    project.id = id;
    project.concept = true;
    project.badge =
      project.category === 'video'
        ? '自研概念短片 · AI 辅助创作'
        : '自研概念案例 · 概念提案';
    if (project.category === 'video') {
      project.video = `assets/video/cases/${id}.mp4`;
      project.videoPoster = `assets/video/cases/${id}.jpg`;
    }
  });

  const projectOrder = Object.keys(PROJECTS);
  const projectModal = $('#project-modal');
  const modalMedia = projectModal ? $('.project-modal__media', projectModal) : null;
  const modalImage = $('#modal-image');
  const modalTitle = $('#modal-title');
  const modalBody = projectModal ? $('.project-modal__body', projectModal) : null;
  const modalThumbs = $('#modal-gallery-thumbs');
  const modalGalleryCaption = $('#modal-gallery-caption');
  const modalGalleryCount = $('#modal-gallery-count');
  let currentProjectId = null;
  let currentGallery = [];
  let currentGalleryIndex = 0;

  function formatIndex(value) {
    return String(value).padStart(2, '0');
  }

  function visibleProjectOrder() {
    return projectOrder.filter((id) => activeFilter === 'all' || PROJECTS[id].category === activeFilter);
  }

  function buildGallery(project) {
    if (Array.isArray(project.gallery) && project.gallery.length) {
      return project.gallery.slice();
    }
    const items = [
      {
        image: project.image,
        alt: project.alt,
        caption: `主视觉 · ${project.title} ${project.sub}`
      },
      {
        image: project.image.replace(/\.webp$/, '_detail.webp'),
        alt: `${project.title} 配套物料与质感细节`,
        caption: project.detailCaption || '配套物料与质感细节特写'
      }
    ];

    (project.related || []).slice(0, 1).forEach((id) => {
      const related = PROJECTS[id];
      if (related) {
        items.push({
          image: related.image,
          alt: related.alt,
          caption: `配套案例 · ${related.title} ${related.sub}`
        });
      }
    });

    return items;
  }

  function renderGallery(index, animate = false) {
    if (!currentGallery.length) return;
    currentGalleryIndex = (index + currentGallery.length) % currentGallery.length;
    const shot = currentGallery[currentGalleryIndex];

    if (modalImage) {
      modalImage.src = shot.image;
      modalImage.alt = shot.alt;
      if (modalMedia) modalMedia.style.setProperty('--modal-bg', `url("${shot.image}")`);
      if (animate && !prefersReducedMotion && typeof modalImage.animate === 'function') {
        modalImage.animate(
          [
            { opacity: 0, transform: 'scale(0.985)' },
            { opacity: 1, transform: 'scale(1)' }
          ],
          { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        );
      }
    }
    if (modalGalleryCaption) modalGalleryCaption.textContent = shot.caption;
    if (modalGalleryCount) {
      modalGalleryCount.textContent = `${formatIndex(currentGalleryIndex + 1)} / ${formatIndex(currentGallery.length)}`;
    }
    if (modalThumbs) {
      Array.from(modalThumbs.children).forEach((btn, i) => {
        const active = i === currentGalleryIndex;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
  }

  function renderProject(id) {
    const project = PROJECTS[id];
    if (!project || !projectModal) return;

    projectModal.dataset.cat = project.category;

    const stamp = $('#modal-stamp');
    const cat = $('#modal-cat');
    const year = $('#modal-year');
    const sub = $('#modal-sub');
    const tags = $('#modal-tags');
    const specs = $('#modal-specs');
    const challenge = $('#modal-challenge');
    const approach = $('#modal-approach');
    const highlights = $('#modal-highlights');
    const deliverables = $('#modal-deliverables');
    const deliveryNote = $('#modal-delivery-note');
    const relatedList = $('#modal-related');
    const count = $('#modal-count');

    if (stamp) stamp.textContent = `CASE ${formatIndex(project.index)}`;
    if (cat) cat.textContent = project.categoryLabel;
    if (year) year.textContent = project.year;
    if (modalTitle) modalTitle.textContent = project.title;
    if (sub) sub.textContent = project.sub;

    const badge = $('#modal-badge');
    const scenario = $('#modal-scenario');
    const beforeEl = $('#modal-before');
    const afterEl = $('#modal-after');
    if (badge) badge.textContent = project.badge || '自研概念案例';
    if (scenario) scenario.textContent = project.scenario ? `买家场景：${project.scenario}` : '';
    if (beforeEl) beforeEl.textContent = project.before || '';
    if (afterEl) afterEl.textContent = project.after || '';

    const modalVideo = $('#modal-video');
    const modalVideoWrap = $('#modal-video-wrap');
    if (modalVideo && modalVideoWrap) {
      modalVideo.pause();
      if (project.video) {
        modalVideoWrap.hidden = false;
        modalVideo.muted = true;
        modalVideo.dataset.autoplay = '1';
        modalVideo.poster = project.videoPoster || '';
        modalVideo.src = project.video;
        modalVideo.load();
        const videoNote = $('#modal-video-note');
        if (videoNote) {
          videoNote.textContent = `已静音自动播放 · 点右下角喇叭开声音｜15 秒概念片段 · ${project.badge} · Seedance 2.6 影视级全 AI 制作、无需出镜，非商业客户成片；完整提案版约 ${project.sub.match(/\d{2}'\d{2}"/)?.[0] || '30 秒'}，支持 9:16 竖版切片。`;
        }
      } else {
        modalVideoWrap.hidden = true;
        delete modalVideo.dataset.autoplay;
        modalVideo.removeAttribute('src');
        modalVideo.removeAttribute('poster');
        modalVideo.load();
      }
    }

    if (tags) {
      tags.replaceChildren(
        ...project.services.map((service) => {
          const chip = document.createElement('span');
          chip.textContent = service;
          return chip;
        })
      );
    }

    if (specs) {
      specs.replaceChildren(
        ...(project.specs || []).map(([label, value]) => {
          const wrap = document.createElement('div');
          const dt = document.createElement('dt');
          dt.textContent = label;
          const dd = document.createElement('dd');
          dd.textContent = value;
          wrap.append(dt, dd);
          return wrap;
        })
      );
    }

    if (challenge) challenge.textContent = project.challenge;
    if (approach) approach.textContent = project.approach;

    if (highlights) {
      highlights.replaceChildren(
        ...(project.highlights || []).map((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          return li;
        })
      );
    }

    if (deliverables) {
      deliverables.replaceChildren(
        ...project.deliverables.map((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          return li;
        })
      );
    }

    if (deliveryNote) {
      deliveryNote.textContent = project.deliveryNote || '';
      deliveryNote.hidden = !project.deliveryNote;
    }

    if (relatedList) {
      const relatedItems = (project.related || [])
        .map((relId) => ({ id: relId, project: PROJECTS[relId] }))
        .filter((item) => item.project);
      relatedList.replaceChildren(
        ...relatedItems.map(({ id: relId, project: related }) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'case-related__item';
          btn.setAttribute('aria-label', `查看配套案例：${related.title} ${related.sub}`);

          const img = document.createElement('img');
          img.src = related.image;
          img.alt = '';
          img.loading = 'lazy';
          img.width = 160;
          img.height = 116;

          const text = document.createElement('span');
          const strong = document.createElement('strong');
          strong.textContent = related.title;
          const small = document.createElement('small');
          small.textContent = related.sub;
          text.append(strong, small);

          btn.append(img, text);
          btn.addEventListener('click', () => openProject(relId));
          return btn;
        })
      );
    }

    currentGallery = buildGallery(project);
    if (modalThumbs) {
      modalThumbs.replaceChildren(
        ...currentGallery.map((shot, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'case-gallery__thumb';
          btn.setAttribute('aria-label', `查看第 ${i + 1} 张：${shot.caption}`);
          const img = document.createElement('img');
          img.src = shot.image;
          img.alt = '';
          img.loading = 'lazy';
          btn.appendChild(img);
          btn.addEventListener('click', () => renderGallery(i, true));
          return btn;
        })
      );
    }
    renderGallery(0);

    const visibleOrder = visibleProjectOrder();
    const position = visibleOrder.indexOf(id);
    const scopeLabel = activeFilter === 'all' ? '' : `${project.categoryLabel} · `;
    if (count) {
      count.textContent = `${scopeLabel}${formatIndex(position + 1)} / ${formatIndex(visibleOrder.length)}`;
    }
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
    currentProjectId = id;
    renderProject(id);
    if (modalBody) modalBody.scrollTop = 0;

    if (!projectModal.open) {
      projectModal.showModal();
      lockScroll();
    } else {
      animateModalContent();
    }
    const autoVideo = $('#modal-video');
    if (autoVideo && autoVideo.dataset.autoplay === '1') {
      autoVideo.muted = true;
      const playPromise = autoVideo.play();
      if (playPromise && playPromise.catch) playPromise.catch(() => {});
    }
  }

  function closeProjectModal() {
    if (!projectModal || !projectModal.open) return;
    const mv = $('#modal-video');
    if (mv) mv.pause();
    unlockScroll();
    projectModal.close();
  }

  function stepProject(direction) {
    if (!currentProjectId) return;
    const order = visibleProjectOrder();
    if (!order.length) return;
    const index = order.indexOf(currentProjectId);
    const nextIndex = index === -1 ? 0 : (index + direction + order.length) % order.length;
    openProject(order[nextIndex]);
  }

  /* 套餐索引：用固定 ID 保存选择，避免仅靠项目类型文本误判 */
  const PACKAGE_INDEX = {
    'new-store': { type: '新店视觉启动包（品牌 / 包装 / 菜单）', label: '新店视觉启动包' },
    'launch-combo': { type: '新品上市传播包（主视觉 / 社媒 / 15 秒视频）', label: '新品上市传播包' },
    'brand-refresh': { type: '品牌焕新（诊断 + 识别升级）', label: '品牌焕新' },
    'food-tvc': { type: '单条美食 TVC / 广告片', label: '单条美食 TVC / 广告片' },
    'short-video': { type: '15 秒竖版短视频（社媒 / 门店屏）', label: '15 秒竖版短视频' },
    'brand-film': { type: '品牌传播片 / 多平台成片包', label: '品牌传播片 / 多平台成片包' },
    'interior-room': { type: '室内设计 / 单空间改造方案', label: '单空间改造方案' },
    'interior-home': { type: '室内设计 / 全屋住宅方案', label: '全屋住宅方案' },
    'interior-visual': { type: '室内设计 / 效果图与软装清单', label: '效果图与软装清单' },
    'retail-store': { type: '工装空间 / 门店空间方案', label: '门店空间方案' },
    'retail-brand': { type: '工装空间 / 品牌空间一体化', label: '品牌空间一体化' },
    '品牌焕新 / 单条美食 TVC': { type: '品牌焕新（诊断 + 识别升级）', label: '品牌焕新 / 单条美食 TVC' }
  };

  function findPackage(id, name) {
    if (id && PACKAGE_INDEX[id]) return { id, ...PACKAGE_INDEX[id] };
    if (name && PACKAGE_INDEX[name]) return { id: '', ...PACKAGE_INDEX[name] };
    if (name) {
      const found = Object.keys(PACKAGE_INDEX).find((key) => PACKAGE_INDEX[key].label === name);
      if (found) return { id: found, ...PACKAGE_INDEX[found] };
    }
    return null;
  }

  function applyPackageSelection({ id = '', name = '', type = '', label = '' }) {
    const known = findPackage(id, name);
    const resolved = known || { id, type, label: label || name || type };
    const pkgId = $('#cf-package-id');
    if (pkgId) pkgId.value = resolved.id || '';

    const typeSelect = $('#cf-type');
    const wantedType = resolved.type || type;
    if (typeSelect && wantedType) {
      Array.from(typeSelect.options).forEach((opt) => {
        if (opt.value === wantedType) typeSelect.value = wantedType;
      });
      const wrap = typeSelect.closest('.field');
      if (wrap) wrap.classList.remove('has-error');
      const err = $('#err-type');
      if (err) err.textContent = '';
    }

    const message = $('#cf-message');
    if (message) {
      const labelText = resolved.label || label || name || type;
      if (message.dataset.userEdited !== '1') {
        message.value = `想了解「${labelText}」，请把交付清单、周期与报价发我。`;
      }
      const wrap = message.closest('.field');
      if (wrap) wrap.classList.remove('has-error');
      const err = $('#err-message');
      if (err) err.textContent = '';
    }
    return resolved;
  }

  const initialMessage = $('#cf-message');
  if (initialMessage) {
    initialMessage.addEventListener('input', () => {
      initialMessage.dataset.userEdited = '1';
    });
  }

  function prefillInquiryFromCase(id, options = {}) {
    const project = PROJECTS[id];
    if (!project) return false;
    const { smooth = true } = options;

    setInquiryPanel(true);

    const referenceInput = $('#cf-reference');
    if (referenceInput) referenceInput.value = `《${project.title} · ${project.sub}》（案例编号 ${formatIndex(project.index)}）`;

    const typeSelect = $('#cf-type');
    if (typeSelect) {
      const wantedMap = { graphic: '平面设计 / 品牌视觉', video: '视频制作 / 商业广告片', interior: '室内设计 / 全屋住宅方案', retail: '工装空间 / 门店空间方案' };
      const wanted = wantedMap[project.category];
      Array.from(typeSelect.options).forEach((opt) => {
        if (opt.value === wanted) typeSelect.value = wanted;
      });
      const wrap = typeSelect.closest('.field');
      if (wrap) wrap.classList.remove('has-error');
      const err = $('#err-type');
      if (err) err.textContent = '';
    }

    const message = $('#cf-message');
    if (message && message.dataset.userEdited !== '1') {
      const reference = `参考案例：《${project.title} · ${project.sub}》，想了解类似项目的方案、周期与报价。`;
      const existing = message.value.trim();
      if (!existing) {
        message.value = reference;
      } else if (!existing.includes(`《${project.title} · ${project.sub}》`)) {
        message.value = `${existing}\n\n${reference}`;
      }
      const wrap = message.closest('.field');
      if (wrap) wrap.classList.remove('has-error');
      const err = $('#err-message');
      if (err) err.textContent = '';
    }
    const pkgId = $('#cf-package-id');
    if (pkgId) pkgId.value = '';

    const contactSection = document.getElementById('contact');
    if (contactSection && smooth) {
      contactSection.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start'
      });
    }

    window.setTimeout(
      () => {
        if (message) message.focus({ preventScroll: true });
      },
      smooth && !prefersReducedMotion ? 560 : 120
    );

    showToast(`已带入「${project.title}」案例参考，补充需求后直接提交即可`);
    return true;
  }

  function inquireSimilar() {
    const project = PROJECTS[currentProjectId];
    if (!project) return;
    closeProjectModal();
    prefillInquiryFromCase(project.id);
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
      if (event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        renderGallery(currentGalleryIndex + (event.key === 'ArrowRight' ? 1 : -1), true);
      } else if (event.key === 'ArrowLeft') {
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

    const galleryPrev = $('#modal-gallery-prev');
    const galleryNext = $('#modal-gallery-next');
    if (galleryPrev) galleryPrev.addEventListener('click', () => renderGallery(currentGalleryIndex - 1, true));
    if (galleryNext) galleryNext.addEventListener('click', () => renderGallery(currentGalleryIndex + 1, true));

    const inquiryBtn = $('#modal-inquiry');
    if (inquiryBtn) inquiryBtn.addEventListener('click', inquireSimilar);
  }

  /* ------------------------------------------------------------------
     Showreel (real 39s concept film, native video)
     ------------------------------------------------------------------ */
  const reelDialog = $('#reel-modal');
  const reelVideo = $('#reel-video');

  function openReel() {
    if (!reelDialog) return;
    if (!reelDialog.open) {
      reelDialog.showModal();
      lockScroll();
    }
    if (reelVideo) {
      try {
        if (reelVideo.ended) reelVideo.currentTime = 0;
        reelVideo.muted = false;
        const played = reelVideo.play();
        if (played && typeof played.catch === 'function') {
          played.catch(() => {
            // Autoplay with sound can be blocked; fall back to muted playback.
            reelVideo.muted = true;
            const retry = reelVideo.play();
            if (retry && typeof retry.catch === 'function') retry.catch(() => {});
          });
        }
      } catch (error) {
        // Ignore playback errors; native controls remain available.
      }
    }
  }

  function closeReel() {
    if (!reelDialog || !reelDialog.open) return;
    if (reelVideo) reelVideo.pause();
    unlockScroll();
    reelDialog.close();
  }

  if (reelDialog) {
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
      if (reelVideo) reelVideo.pause();
      unlockScroll();
    });

    if (reelVideo) {
      reelVideo.addEventListener('ended', () => {
        const btn = reelVideo.closest('.reel-stage');
        if (btn) btn.classList.add('is-ended');
      });
      reelVideo.addEventListener('play', () => {
        const stage = reelVideo.closest('.reel-stage');
        if (stage) stage.classList.remove('is-ended');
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
     Floating inquiry widget (bottom-right, follows scroll)
     ------------------------------------------------------------------ */
  const inquiryWidget = $('#inquiry-widget');
  if (inquiryWidget) {
    const inquiryFab = $('.inquiry-widget__fab', inquiryWidget);
    const inquiryClose = $('[data-inquiry-close]', inquiryWidget);
    const inquiryPanel = $('#inquiry-panel', inquiryWidget);

    function setInquiryOpen(open) {
      setInquiryPanel(open);
    }

    // Default collapsed so the floating card never blocks the hero poster / Showreel card.
    // Any「提交需求」/「填写需求单」/「咨询类似项目」入口都会把它展开。
    setInquiryOpen(false);

    $$('[data-inquiry-open]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        setInquiryOpen(true);
        if (trigger === inquiryFab) {
          const nameInput = $('#cf-name', inquiryWidget);
          if (nameInput) window.setTimeout(() => nameInput.focus({ preventScroll: true }), 120);
        }
      });
    });

    if (inquiryClose) {
      inquiryClose.addEventListener('click', () => setInquiryOpen(false));
    }

    $$('a[href="#contact"]').forEach((link) => {
      link.addEventListener('click', () => setInquiryOpen(true));
    });

    let scrollTicking = false;
    window.addEventListener('scroll', () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        inquiryWidget.classList.toggle('is-scrolled', window.scrollY > 40);
        scrollTicking = false;
      });
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
     Contact form -> real submission (Web3Forms / Formspree)
     ------------------------------------------------------------------ */
  const FORM_CONFIG = {
    // Web3Forms 公共 Access Key：提交后邮件直达 1466623341@qq.com
    web3formsKey: '34ca3440-a5fa-44cb-afd6-585c0da6395c',
    // 可选备用：Formspree 表单 ID（例如 'mqkrvjvz'），留空则不使用
    formspreeId: '',
    notifyEmail: '1466623341@qq.com',
    wechat: 'BaiZeVisualStudio'
  };

  const contactForm = $('#contact-form');
  if (contactForm) {
    const statusEl = $('#form-status');
    const submitBtn = $('.btn--submit', contactForm);
    const submitDefaultHtml = submitBtn ? submitBtn.innerHTML : '提交需求 <span aria-hidden="true">↗</span>';
    const fields = {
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
      type: {
        input: $('#cf-type'),
        error: $('#err-type'),
        validate: (value) => (value.trim() ? '' : '请选择一个项目类型；不确定就选「还没想好」。')
      },
      launch: {
        input: $('#cf-launch'),
        error: $('#err-launch'),
        validate: (value) => (value.trim() ? '' : '请选择期望的上线时间；没定就选「还没确定」。')
      },
      message: {
        input: $('#cf-message'),
        error: $('#err-message'),
        validate: (value) => (value.trim() ? '' : '简单说说项目情况，哪怕只有一两句话。')
      }
    };

    function setFieldError(key, message) {
      const field = fields[key];
      if (!field || !field.input || !field.error) return;
      const wrap = field.input.closest('.field');
      field.error.textContent = message;
      if (wrap) wrap.classList.toggle('has-error', Boolean(message));
      field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }

    Object.keys(fields).forEach((key) => {
      const field = fields[key];
      if (!field.input) return;
      const eventName = field.input.tagName === 'SELECT' ? 'change' : 'input';
      field.input.addEventListener(eventName, () => {
        const wrap = field.input.closest('.field');
        if (wrap && wrap.classList.contains('has-error') && field.validate(field.input.value) === '') {
          setFieldError(key, '');
        }
      });
      field.input.addEventListener('blur', () => {
        if (!field.input.value.trim()) return;
        setFieldError(key, field.validate(field.input.value));
      });
    });

    function collectLead() {
      const formData = new FormData(contactForm);
      return {
        name: String(formData.get('name') || '').trim(),
        contact: String(formData.get('contact') || '').trim(),
        type: String(formData.get('type') || '').trim(),
        launch: String(formData.get('launch') || '').trim(),
        budget: String(formData.get('budget') || '先聊再定').trim(),
        reference: String(formData.get('reference') || '').trim(),
        packageId: String(formData.get('package_id') || '').trim(),
        message: String(formData.get('message') || '').trim(),
        honey: String(formData.get('_honey') || '').trim(),
        page: window.location.href
      };
    }

    function briefLines(lead) {
      return [
        `称呼：${lead.name}`,
        `联系方式：${lead.contact}`,
        `项目类型：${lead.type}`,
        `期望上线：${lead.launch}`,
        `预算范围：${lead.budget}`,
        lead.reference ? `参考案例：${lead.reference}` : '',
        '',
        '项目说明：',
        lead.message
      ].filter((line, index, arr) => line !== '' || (index > 0 && arr[index - 1] !== ''));
    }

    function makeTicket() {
      const d = new Date();
      const y = String(d.getFullYear()).slice(2);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
      return `BZ-${y}${m}${day}-${rand}`;
    }

    function resetFormStatus() {
      if (!statusEl) return;
      statusEl.hidden = true;
      statusEl.className = 'form-status';
      statusEl.replaceChildren();
    }

    function showStatus(kind, title, detail) {
      if (!statusEl) return null;
      statusEl.hidden = false;
      statusEl.className = `form-status is-${kind}`;
      statusEl.replaceChildren();
      const strong = document.createElement('strong');
      strong.textContent = title;
      statusEl.appendChild(strong);
      if (detail) {
        const p = document.createElement('p');
        p.textContent = detail;
        statusEl.appendChild(p);
      }
      // Inside the floating card, bring the feedback into view after the panel reflows.
      if (statusEl.closest('.inquiry-widget')) {
        window.setTimeout(() => {
          try {
            statusEl.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          } catch (error) {
            // Ignore scroll failures; the message is still in the DOM.
          }
        }, 80);
      }
      return statusEl;
    }

    function showFallback(lead, reason) {
      const box = showStatus(
        'warn',
        '提交没有成功，请用下面任一方式发送',
        `${reason || '网络或表单服务暂时不可用'}。你的内容已保留，点一下即可发送，不需要重新填写。`
      );
      if (!box) return;
      const actions = document.createElement('div');
      actions.className = 'form-status__actions';

      const mailBtn = document.createElement('button');
      mailBtn.type = 'button';
      mailBtn.className = 'status-btn';
      mailBtn.textContent = '用邮件发送这份需求';
      mailBtn.addEventListener('click', () => {
        const subject = `【项目咨询】${lead.type} · ${lead.name}`;
        const body = ['你好，白泽视觉：', '', ...briefLines(lead), '', '（此邮件由白泽视觉官网表单生成）'].join('\r\n');
        const mailto = `mailto:${FORM_CONFIG.notifyEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        const a = document.createElement('a');
        a.href = mailto;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('已唤起邮件草稿，请确认发送');
      });

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'status-btn status-btn--ghost';
      copyBtn.textContent = '复制需求，粘贴到微信';
      copyBtn.addEventListener('click', async () => {
        const ok = await copyText(`【项目咨询】\r\n${briefLines(lead).join('\r\n')}`);
        showToast(ok ? `需求已复制，添加微信 ${FORM_CONFIG.wechat} 后粘贴即可` : `复制失败，请手动复制微信号：${FORM_CONFIG.wechat}`);
      });

      actions.append(mailBtn, copyBtn);
      box.appendChild(actions);
    }

    async function submitToProvider(lead, ticket) {
      const payload = {
        subject: `【官网咨询 ${ticket}】${lead.type} · ${lead.name}`,
        from_name: '白泽视觉官网表单',
        name: lead.name,
        contact: lead.contact,
        type: lead.type,
        launch: lead.launch,
        budget: lead.budget,
        reference: lead.reference || '未指定',
        package_id: lead.packageId || '未指定',
        message: lead.message,
        page: lead.page,
        lead_id: ticket,
        botcheck: false
      };

      if (FORM_CONFIG.web3formsKey) {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: FORM_CONFIG.web3formsKey, ...payload })
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.success) return 'web3forms';
        throw new Error((data && (data.message || data.error)) || `Web3Forms HTTP ${res.status}`);
      }

      if (FORM_CONFIG.formspreeId) {
        const res = await fetch(`https://formspree.io/f/${FORM_CONFIG.formspreeId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) return 'formspree';
        throw new Error(`Formspree HTTP ${res.status}`);
      }

      throw new Error('尚未配置表单接收通道');
    }

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      resetFormStatus();

      let firstInvalid = null;
      Object.keys(fields).forEach((key) => {
        const field = fields[key];
        if (!field.input) return;
        const message = field.validate(field.input.value);
        setFieldError(key, message);
        if (message && !firstInvalid) firstInvalid = field.input;
      });

      if (firstInvalid) {
        firstInvalid.focus({ preventScroll: true });
        const fieldWrap = firstInvalid.closest('.field');
        if (fieldWrap) {
          fieldWrap.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: contactForm.closest('.inquiry-widget') ? 'nearest' : 'center'
          });
        }
        return;
      }

      const lead = collectLead();
      // Honeypot: bots fill hidden fields; accept silently without sending.
      if (lead.honey) {
        showStatus('success', '已收到你的需求 ✓', '主创会在 1–2 个工作日内先回方向与范围，再给报价。');
        return;
      }

      // 轻量频率限制：减少误触与批量刷单，保护表单免费额度
      const COOLDOWN_MS = 20000;
      const lastSubmitKey = 'bz_last_submit_at';
      try {
        const last = Number(window.localStorage.getItem(lastSubmitKey) || 0);
        if (last && Date.now() - last < COOLDOWN_MS) {
          showStatus('warn', '提交太频繁，请稍后再试', '刚才已经收到一条需求，请等 20 秒后再提交；着急可直接复制微信联系。');
          return;
        }
        window.localStorage.setItem(lastSubmitKey, String(Date.now()));
      } catch (error) {
        // localStorage unavailable: continue without throttling.
      }

      const ticket = makeTicket();
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
        submitBtn.innerHTML = '提交中…';
      }

      try {
        await submitToProvider(lead, ticket);
        contactForm.reset();
        const referenceInput = $('#cf-reference');
        if (referenceInput) referenceInput.value = '';
        const messageInput = $('#cf-message');
        if (messageInput) delete messageInput.dataset.userEdited;
        const box = showStatus(
          'success',
          `已收到你的需求 ✓ 咨询编号 ${ticket}`,
          `主创会亲自看这份需求，1–2 个工作日内按你留的微信或邮箱先回方向与范围，再给报价。凭编号加微信可追进度；着急可点下面按钮复制微信 ${FORM_CONFIG.wechat} 添加，备注「官网咨询」会更快。`
        );
        if (box) {
          const actions = document.createElement('div');
          actions.className = 'form-status__actions';
          const copyBtn = document.createElement('button');
          copyBtn.type = 'button';
          copyBtn.className = 'status-btn';
          copyBtn.textContent = `复制微信 ${FORM_CONFIG.wechat}`;
          copyBtn.addEventListener('click', async () => {
            const ok = await copyText(FORM_CONFIG.wechat);
            showToast(ok ? '微信号已复制，打开微信添加即可' : `复制失败，请手动搜索：${FORM_CONFIG.wechat}`);
          });
          actions.appendChild(copyBtn);
          box.appendChild(actions);
        }
        showToast(`需求已提交，咨询编号 ${ticket}`);
      } catch (error) {
        try { window.localStorage.removeItem(lastSubmitKey); } catch (e) { /* ignore */ }
        showFallback(lead, '表单服务暂时不可用');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
          submitBtn.innerHTML = submitDefaultHtml;
        }
      }
    });
  }

  /* ?case=<id>：从案例页/分享链接进入时，自动带上案例名并打开咨询卡
     ?package=<name>：从套餐卡片进入时，自动预选套餐类型并打开咨询卡 */
  (function openCaseFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const caseId = params.get('case');
    if (caseId && PROJECTS[caseId]) {
      prefillInquiryFromCase(caseId, { smooth: false });
      return;
    }

    const packageName = params.get('package');
    if (!packageName) return;
    applyPackageSelection({ id: params.get('id') || '', name: packageName });
    setInquiryPanel(true);
    showToast('已选好套餐，填好称呼和联系方式即可提交');
  })();

  /* 套餐卡片：选中套餐 → 打开咨询卡并预选项目类型 */
  $$('[data-package]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPackageSelection({
        id: btn.dataset.packageId || '',
        name: btn.dataset.package || '',
        type: btn.dataset.type || ''
      });

      setInquiryPanel(true);

      const contact = document.getElementById('contact');
      if (contact) {
        contact.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
      }

      window.setTimeout(
        () => {
          const nameInput = $('#cf-name');
          if (nameInput) nameInput.focus({ preventScroll: true });
        },
        prefersReducedMotion ? 0 : 520
      );
      showToast('已选好套餐，填好称呼和联系方式即可提交');
    });
  });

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
