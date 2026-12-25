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

  /* ---------- 平面设计成品图集：点击放大查看 ---------- */
  const kitTriggers = Array.from(document.querySelectorAll('[data-lightbox]'));
  if (kitTriggers.length) {
    let dialog = document.getElementById('seo-lightbox');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'seo-lightbox';
      dialog.className = 'seo-lightbox';
      dialog.setAttribute('aria-label', '平面设计成品图放大查看');
      dialog.innerHTML = `<div class="seo-lightbox__inner">
        <button class="seo-lightbox__close" type="button" aria-label="关闭大图">×</button>
        <img class="seo-lightbox__img" alt="">
        <div class="seo-lightbox__bar"><span class="seo-lightbox__caption"></span><div class="seo-lightbox__nav"><button class="seo-lightbox__btn" type="button" data-lb-prev aria-label="上一张">← 上一张</button><button class="seo-lightbox__btn" type="button" data-lb-next aria-label="下一张">下一张 →</button></div></div>
      </div>`;
      document.body.appendChild(dialog);
    }
    let idx = 0;
    const bigImg = dialog.querySelector('.seo-lightbox__img');
    const caption = dialog.querySelector('.seo-lightbox__caption');
    function showShot(i) {
      idx = (i + kitTriggers.length) % kitTriggers.length;
      const source = kitTriggers[idx].querySelector('img');
      bigImg.src = source.src;
      bigImg.alt = source.alt;
      caption.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(kitTriggers.length).padStart(2, '0')} · ${kitTriggers[idx].getAttribute('data-lightbox-caption') || source.alt}`;
    }
    kitTriggers.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        showShot(i);
        if (!dialog.open) dialog.showModal();
      });
    });
    dialog.querySelector('[data-lb-prev]').addEventListener('click', () => showShot(idx - 1));
    dialog.querySelector('[data-lb-next]').addEventListener('click', () => showShot(idx + 1));
    dialog.querySelector('.seo-lightbox__close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); showShot(idx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); showShot(idx + 1); }
    });
  }
})();
