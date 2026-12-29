/* ==========================================================================
   白泽视觉 · 共享站点外壳（页头 / 移动端菜单 / 页尾 CTA / 主站页脚）
   所有页面（首页、关于、业务表、业务、案例、FAQ）共用同一套导航与页脚，
   主菜单点击进落地页，悬停 / 聚焦展开二级子按钮，再跳转到对应子页面。
   ========================================================================== */
'use strict';

const NAV = {
  about: [
    ['about.html#origin', '品牌故事', '白泽之名与工作室的由来'],
    ['about.html#idea', '理念与手记', '好的设计不只负责好看'],
    ['about.html#founder', '主理人 &amp; 设计师', '主理人档案与设计师席位'],
    ['about.html#process', '合作流程', '聊清楚 → 定方向 → 做出来 → 交到手'],
    ['faq.html', '常见问题', '周期 / 报价 / 交付']
  ],
  services: [
    ['services/graphic-design.html', '平面设计', '品牌 · LOGO / VI · 包装 · 菜单', 'hotpot-logo.webp', '12'],
    ['services/interior-design.html', '室内设计', '住宅 · 多风格 · 效果图与收纳', 'interior-shanghai.webp', '09'],
    ['services/retail-design.html', '工装空间', '门店空间 · 门头立面 · 导视', 'retail-hotpot.webp', '03'],
    ['services/video-production.html', '视频制作', 'Seedance 2.6 商业广告片', 'coffee-film.webp', '08']
  ],
  work: [
    ['cases/graphic.html', '01 平面设计', '品牌 · LOGO · VI · 海报 · 包装', 'hotpot-brand.webp', '12', 'graphic'],
    ['cases/video.html', '02 视频制作', '广告片 · 品牌形象片 · 短视频', 'coffee-film.webp', '08', 'video'],
    ['cases/interior.html', '03 室内设计', '电竞房 · 新式公寓 · 侘寂 / 法式 / 中古 / 意式', 'interior-shanghai.webp', '09', 'interior'],
    ['cases/retail.html', '04 工装空间', '门店空间 · 门头立面 · 导视', 'retail-hotpot.webp', '03', 'retail']
  ],
  brands: [
    ['pet-brand', '宠物'], ['skincare-brand', '护肤'], ['tech-brand', '数码音频'], ['outdoor-brand', '户外生活'],
    ['fragrance-brand', '香氛'], ['festival-poster', '艺术节'], ['hotpot-brand', '餐饮']
  ],
  styles: [
    ['interior-shanghai', '留白温木'], ['interior-shenzhen', '松弛秩序'], ['interior-beijing', '紧凑小三居'],
    ['interior-esports', '电竞房'], ['interior-loft', '新式公寓'], ['interior-wabi', '侘寂奶油'],
    ['interior-vintage', '中古复古'], ['interior-french', '轻法式奶油'], ['interior-italian', '意式深色']
  ]
};

function siteHeader(prefix = '', active = '') {
  const P = prefix || '';
  const U = (p) => P ? P + p : (p.replace(/^index\.html(?=#|$)/, '') || '#top');
  const cls = (key) => `nav__link${active === key ? ' is-active' : ''}`;
  const dropCls = (key) => `nav__link nav__link--drop${active === key ? ' is-active' : ''}`;
  return `  <!-- ============ Header ============ -->
  <header class="site-header" id="site-header">
    <div class="container site-header__inner">
      <a class="brand" href="${U('index.html')}" aria-label="白泽视觉 BAIZE VISUAL 首页">
        <img class="brand__mark" src="${P}assets/logo/baize-symbol.png?v=20261229a" alt="" width="202" height="236">
        <span class="brand__text">
          <strong>白泽视觉</strong>
          <span>BAIZE VISUAL</span>
        </span>
      </a>

      <nav class="nav" aria-label="主导航">
        <a class="${cls('home')}" href="${P}index.html">首页</a>

        <div class="nav__item nav__item--drop">
          <a class="${dropCls('about')}" href="${U('about.html')}" aria-haspopup="true" aria-expanded="false">关于我们 <span class="nav__caret" aria-hidden="true">▾</span></a>
          <div class="nav__drop nav__drop--list" role="menu" aria-label="关于我们子目录">
            <div class="nav__drop__head"><span>关于白泽视觉</span><small>ABOUT THE STUDIO</small></div>
            ${NAV.about.map(([href, b, em]) => `<a class="nav__drop__link" role="menuitem" href="${U(href)}"><b>${b}</b><em>${em}</em></a>`).join('\n            ')}
          </div>
        </div>

        <div class="nav__item nav__item--drop">
          <a class="${dropCls('services')}" href="${U('services/index.html')}" aria-haspopup="true" aria-expanded="false">业务范围 <span class="nav__caret" aria-hidden="true">▾</span></a>
          <div class="nav__drop nav__drop--svc" role="menu" aria-label="业务范围子目录">
            <div class="nav__drop__head"><span>四条业务线</span><small>SERVICES / 设计 × 视频</small></div>
            ${NAV.services.map(([href, b, em, img, num], i) => `<a class="nav__drop__item" role="menuitem" href="${U(href)}">
              <img src="${P}assets/images/${img}" alt="" loading="lazy">
              <span class="nav__drop__text"><b>0${i + 1} ${b}</b><em>${em}</em></span>
              <span class="nav__drop__num">${num}</span>
            </a>`).join('\n            ')}
            <a class="nav__drop__all" role="menuitem" href="${U('packages.html')}">查看业务表与套餐内容 <span aria-hidden="true">↗</span></a>
          </div>
        </div>

        <div class="nav__item nav__item--drop">
          <a class="${dropCls('work')}" href="${U('cases/index.html')}" aria-haspopup="true" aria-expanded="false">精选案例 <span class="nav__caret" aria-hidden="true">▾</span></a>
          <div class="nav__drop" role="menu" aria-label="精选案例子目录">
            <div class="nav__drop__head"><span>案例子目录</span><small>CASE DIRECTORY / 4 大设计类别</small></div>
            ${NAV.work.map(([href, b, em, img, num, key]) => {
              const chips = key === 'graphic'
                ? `<div class="nav__drop__styles" aria-label="品牌设计领域直达"><span class="nav__drop__styles-label">品牌领域</span>${NAV.brands.map(([id, label]) => `<a href="${U(`cases/${id}.html`)}">${label}</a>`).join('')}</div>`
                : key === 'interior'
                  ? `<div class="nav__drop__styles" aria-label="室内设计风格直达"><span class="nav__drop__styles-label">室内风格</span>${NAV.styles.map(([id, label]) => `<a href="${P}cases/${id}.html">${label}</a>`).join('')}</div>`
                  : '';
              return `<a class="nav__drop__item" role="menuitem" href="${U(href)}">
              <img src="${P}assets/images/${img}" alt="" loading="lazy">
              <span class="nav__drop__text"><b>${b}</b><em>${em}</em></span>
              <span class="nav__drop__num">${num}</span>
            </a>${chips}`;
            }).join('\n            ')}
            <a class="nav__drop__all" role="menuitem" href="${P}cases/index.html">查看全部 39 个案例 <span aria-hidden="true">↗</span></a>
          </div>
        </div>

        <a class="${cls('packages')}" href="${P}packages.html">业务表</a>
      </nav>

      <div class="site-header__actions">
        <a class="btn btn--ink btn--sm site-header__cta" href="${U('index.html#contact')}">提交需求 <span aria-hidden="true">↗</span></a>
        <button class="menu-toggle" type="button" id="menu-open" aria-label="打开导航菜单" aria-haspopup="dialog" aria-controls="menu-dialog" aria-expanded="false">
          <span></span>
          <span></span>
        </button>
      </div>
    </div>
  </header>`;
}

function mobileMenu(prefix = '', active = '') {
  const P = prefix || '';
  const U = (p) => P ? P + p : (p.replace(/^index\.html(?=#|$)/, '') || '#top');
  const links = [
    ['index.html', '首页', 'HOME'],
    ['about.html', '关于我们', 'ABOUT'],
    ['services/index.html', '业务范围', 'SERVICES'],
    ['cases/index.html', '精选案例', 'WORK'],
    ['packages.html', '业务表', 'BUSINESS'],
    ['faq.html', '常见问题', 'FAQ'],
    ['index.html#contact', '联系我们', 'CONTACT']
  ];
  const keyOf = (href) => href.includes('index.html#') ? 'contact' : href.startsWith('about') ? 'about' : href.startsWith('services') ? 'services' : href.startsWith('cases') ? 'work' : href.startsWith('packages') ? 'packages' : href.startsWith('index.html') ? 'home' : '';
  const subs = {
    about: [['about.html#origin', '品牌故事'], ['about.html#idea', '理念与手记'], ['about.html#founder', '主理人 & 设计师'], ['about.html#process', '合作流程'], ['faq.html', '常见问题']],
    services: [['services/graphic-design.html', '平面设计'], ['services/interior-design.html', '室内设计'], ['services/retail-design.html', '工装空间'], ['services/video-production.html', '视频制作'], ['packages.html', '业务表']],
    work: [['cases/graphic.html', '平面设计 19'], ['cases/video.html', '视频制作 08'], ['cases/interior.html', '室内设计 09'], ['cases/retail.html', '工装空间 03'], ['cases/index.html', '全部 39 个案例']]
  };
  let i = 0;
  const body = links.map(([href, zh, en]) => {
    const key = keyOf(href);
    const sub = subs[key]
      ? `\n        <div class="menu-dialog__sub" aria-label="${zh}子目录">${subs[key].map(([h, t]) => `<a href="${U(h)}">${t}</a>`).join('')}</div>`
      : '';
    return `        <a class="menu-dialog__link" href="${U(href)}" style="--i: ${i++}"><small>${String(i).padStart(2, '0')}</small>${zh}<em>${en}</em></a>${sub}`;
  }).join('\n');
  return `  <!-- ============ Mobile menu ============ -->
  <dialog class="menu-dialog" id="menu-dialog" aria-label="网站导航">
    <div class="menu-dialog__inner">
      <div class="menu-dialog__top">
        <a class="brand brand--light" href="${U('index.html')}" aria-label="白泽视觉 BAIZE VISUAL 首页">
          <img class="brand__mark" src="${P}assets/logo/baize-symbol.png?v=20261229a" alt="" width="202" height="236">
          <span class="brand__text">
            <strong>白泽视觉</strong>
            <span>BAIZE VISUAL</span>
          </span>
        </a>
        <button class="menu-close" type="button" id="menu-close" aria-label="关闭导航菜单">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
        </button>
      </div>

      <nav class="menu-dialog__nav" aria-label="移动端导航">
${body}
      </nav>

      <div class="menu-dialog__foot">
        <a href="mailto:1466623341@qq.com">1466623341@qq.com</a>
        <span>设计（平面 / 室内 / 工装）× 视频（商业广告片）· 支持远程协作</span>
      </div>
    </div>
  </dialog>`;
}

function seoCta(prefix = '', consult = '') {
  const P = prefix || '';
  const U = (p) => P ? P + p : (p.replace(/^index\.html(?=#|$)/, '') || '#top');
  const href = consult || U('index.html#contact');
  return `  <section class="seo-cta" aria-labelledby="seo-cta-title">
    <div class="seo-cta__inner">
      <div>
        <p class="seo-kicker" style="color:var(--acid)">START A PROJECT</p>
        <h2 id="seo-cta-title">有项目要做？先拿方向与报价。</h2>
        <p>提交后会立即显示咨询编号；主创会在 1–2 个工作日内先回方向和范围，再给报价。可签合同、可开票、分阶段付款。也可以直接加微信或发邮件：1466623341@qq.com · 微信 BaiZeVisualStudio · 支持全国远程协作。</p>
        <div class="seo-cta__actions">
          <a class="seo-cta__btn" href="${href}">提交需求，拿方案与报价 ↗</a>
          <button class="seo-cta__btn seo-cta__btn--ghost" type="button" data-copy="BaiZeVisualStudio" data-copy-msg="微信号已复制，打开微信搜索添加">复制微信号</button>
          <a class="seo-cta__btn seo-cta__btn--ghost" href="mailto:1466623341@qq.com">直接发邮件</a>
        </div>
      </div>
      <figure class="seo-qr">
        <img src="${P}assets/contact/wechat-qr.png" alt="白泽视觉微信号文本二维码：扫码显示 BaiZeVisualStudio，非官方名片码，可复制后在微信搜索添加" width="480" height="480" loading="lazy">
        <figcaption>
          <span>扫码识别 ID · 复制后搜索添加</span>
          <strong>BaiZeVisualStudio</strong>
          <small>或点「复制微信号」，在微信「添加朋友」里搜索添加</small>
        </figcaption>
      </figure>
    </div>
  </section>`;
}

function siteFooter(prefix = '') {
  const P = prefix || '';
  const U = (p) => P ? P + p : (p.replace(/^index\.html(?=#|$)/, '') || '#top');
  return `  <!-- ============ Footer ============ -->
  <footer class="footer">
    <div class="container">
      <div class="footer__top">
        <div class="footer__brand">
          <a class="brand brand--light" href="${U('index.html')}" aria-label="白泽视觉 BAIZE VISUAL 首页">
            <img class="brand__mark" src="${P}assets/logo/baize-symbol.png?v=20261229a" alt="" width="202" height="236">
            <span class="brand__text">
              <strong>白泽视觉</strong>
              <span>BAIZE VISUAL</span>
            </span>
          </a>
          <p>设计 × 视频。<br>一个团队，两种语言，把品牌想法做成能被看见、也被记住的作品。</p>
        </div>

        <nav class="footer__nav" aria-label="页脚导航">
          <a href="${U('about.html')}">关于白泽视觉</a>
          <a href="${U('about.html#founder')}">主理人 &amp; 设计师</a>
          <a href="${U('packages.html')}">业务表与套餐</a>
          <a href="${U('services/index.html')}">业务范围</a>
          <a href="${U('services/graphic-design.html')}">平面设计服务</a>
          <a href="${U('services/video-production.html')}">视频制作服务</a>
          <a href="${U('cases/index.html')}">全部案例档案</a>
          <a href="${U('faq.html')}">常见问题</a>
          <a href="${U('about.html#process')}">合作流程</a>
        </nav>

        <div class="footer__contact">
          <span class="footer__label">CONTACT</span>
          <a href="mailto:1466623341@qq.com">1466623341@qq.com</a>
          <p>微信：BaiZeVisualStudio</p>
          <p>中国 · 支持远程协作</p>
          <p>可签合同 · 可开票 · 分阶段付款</p>
        </div>

        <a class="footer__top-link" href="${U('index.html#top')}">回到顶部 <span aria-hidden="true">↑</span></a>
      </div>

      <div class="footer__giant" aria-hidden="true">
        <span>BAIZE</span><span class="outline">VISUAL</span>
      </div>

      <div class="footer__bottom">
        <span>© <span id="year">2026</span> 白泽视觉 BAIZE VISUAL. All rights reserved.</span>
        <span>设计 × 视频 · 让品牌被看见，也被记住。</span>
      </div>
    </div>
  </footer>`;
}

module.exports = { siteHeader, mobileMenu, seoCta, siteFooter, NAV };
