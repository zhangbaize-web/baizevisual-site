/*!
 * 白泽视觉 — 首页评价预览
 * 读取当前浏览器本地存储里的评价（最多 3 条），支持图片或短视频；没有则保留空状态。
 */
(function () {
  'use strict';

  var videoUrls = [];

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function stars(n) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<span class="' + (i <= n ? 'is-on' : '') + '" aria-hidden="true">★</span>';
    return '<span class="buyer-card__stars" aria-label="' + n + ' 星">' + out + '</span>';
  }

  function fmtDate(ts) {
    var d = new Date(ts || Date.now());
    function p(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
  }

  function mediaHtml(r) {
    if (r.video && r.video.blob) {
      var url = URL.createObjectURL(r.video.blob);
      videoUrls.push(url);
      return '<div class="buyer-card__media buyer-card__media--video">' +
        '<video src="' + esc(url) + '" muted playsinline preload="metadata" controls></video>' +
        '<span class="buyer-card__count">短视频</span>' +
      '</div>';
    }
    var images = Array.isArray(r.images) ? r.images : [];
    if (images.length) {
      return '<div class="buyer-card__media"><img src="' + esc(images[0]) + '" alt="' + esc(r.shopName) + ' 的客户成品图" loading="lazy" width="720" height="540">' +
        (images.length > 1 ? '<span class="buyer-card__count">共 ' + images.length + ' 张</span>' : '') + '</div>';
    }
    return '<div class="buyer-card__media buyer-card__media--text" aria-hidden="true"><span>' + esc(r.shopName) + '</span></div>';
  }

  function cardHtml(r) {
    return '<article class="buyer-card">' +
      mediaHtml(r) +
      '<div class="buyer-card__body">' +
        '<div class="buyer-card__top"><strong>' + esc(r.shopName) + '</strong>' + stars(r.rating) + '</div>' +
        '<p class="buyer-card__text">' + esc(r.content) + '</p>' +
        '<p class="buyer-card__meta">' + esc(r.authorName) + ' · ' + fmtDate(r.createdAt) + ' · 本地保存</p>' +
      '</div>' +
    '</article>';
  }

  async function init() {
    var wrap = document.getElementById('home-buyer-show');
    if (!wrap) return;
    var store = window.BaizeCommunity;
    if (!store) return;
    try {
      var reviews = await store.listReviews();
      if (!reviews || !reviews.length) return; // 保留空状态
      var latest = reviews.slice(0, 3);
      wrap.innerHTML = latest.map(cardHtml).join('');
      wrap.classList.remove('buyer-show__grid--empty');
      var notice = document.getElementById('buyer-show-notice');
      if (notice) notice.hidden = false;
    } catch (e) {
      // 本地存储不可用时不打扰首页浏览，保留空状态
    }
  }

  window.addEventListener('pagehide', function () {
    videoUrls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    videoUrls = [];
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
