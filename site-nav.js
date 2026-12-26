/* 白泽视觉 · 全站通用导航交互（页头滚动状态 / 下拉子目录 / 移动端菜单 / 入场显隐）
   首页另加载 script.js 处理案例筛选、详情弹窗、咨询表单等；本文件在所有页面通用，重复绑定均为幂等。 */
(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 页头滚动态 */
  const header = $('#site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 下拉子目录：悬停 / 聚焦由 CSS 展开；这里补 aria-expanded、Esc 关闭与点击外部收起 */
  const dropItems = $$('.nav__item--drop');
  if (dropItems.length) {
    const setOpen = (item, open) => {
      item.classList.toggle('is-open', open);
      const link = $('.nav__link--drop', item);
      if (link) link.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    dropItems.forEach((item) => {
      item.addEventListener('mouseenter', () => setOpen(item, true));
      item.addEventListener('mouseleave', () => setOpen(item, false));
      item.addEventListener('focusin', () => setOpen(item, true));
      item.addEventListener('focusout', (event) => {
        if (!item.contains(event.relatedTarget)) setOpen(item, false);
      });
    });
    document.addEventListener('click', (event) => {
      dropItems.forEach((item) => {
        if (!item.contains(event.target)) setOpen(item, false);
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') dropItems.forEach((item) => setOpen(item, false));
    });
  }

  /* 移动端菜单 */
  const menuDialog = $('#menu-dialog');
  const menuOpenBtn = $('#menu-open');
  const menuCloseBtn = $('#menu-close');
  if (menuDialog) {
    const lock = () => document.body.classList.add('is-locked');
    const unlock = () => document.body.classList.remove('is-locked');
    const openMenu = () => {
      if (menuDialog.open) return;
      menuDialog.showModal();
      lock();
      if (menuOpenBtn) menuOpenBtn.setAttribute('aria-expanded', 'true');
    };
    const closeMenu = () => {
      if (!menuDialog.open) return;
      menuDialog.close();
      unlock();
      if (menuOpenBtn) menuOpenBtn.setAttribute('aria-expanded', 'false');
    };
    if (menuOpenBtn) menuOpenBtn.addEventListener('click', openMenu);
    if (menuCloseBtn) menuCloseBtn.addEventListener('click', closeMenu);
    $$('a[href]', menuDialog).forEach((link) => link.addEventListener('click', () => closeMenu()));
    menuDialog.addEventListener('click', (event) => {
      if (event.target === menuDialog) closeMenu();
    });
    menuDialog.addEventListener('close', () => {
      unlock();
      if (menuOpenBtn) menuOpenBtn.setAttribute('aria-expanded', 'false');
    });
  }

  /* 入场显隐（页面头部已先加 html.js，无脚本时内容默认可见） */
  const revealEls = $$('.reveal');
  if (revealEls.length) {
    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -7% 0px', threshold: 0.06 }
      );
      revealEls.forEach((el) => {
        el.style.setProperty('--li', '0');
        $$('.reveal-line', el).forEach((line, index) => line.style.setProperty('--li', String(index)));
        observer.observe(el);
      });
    }
  }

  /* 年份 */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
