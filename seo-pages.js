/* 白泽视觉静态子页交互：一键复制微信号 / 邮箱 + 轻提示 */
(() => {
  'use strict';

  let toastTimer = 0;
  let toastEl = null;

  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'seo-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
  }

  function legacyCopy(text) {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, area.value.length);
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // fall through to legacy copy
      }
    }
    return legacyCopy(text);
  }

  document.addEventListener('click', async (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-copy]') : null;
    if (!target) return;
    event.preventDefault();
    const text = target.getAttribute('data-copy') || '';
    if (!text) return;
    const ok = await copyText(text);
    if (!ok) {
      showToast(`复制失败，请手动复制：${text}`);
      return;
    }
    showToast(target.getAttribute('data-copy-msg') || '已复制');
    const original = target.getAttribute('data-label') || target.textContent;
    target.setAttribute('data-label', original);
    target.textContent = '已复制 ✓';
    window.setTimeout(() => {
      target.textContent = original;
    }, 1600);
  });
})();
