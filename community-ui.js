/*!
 * 白泽视觉 BAIZE VISUAL — 客户买家秀 · 页面交互
 * 依赖 community-store.js（window.BaizeCommunity）。
 * 仅支持登录用户上传合作成品（图片或短视频）并写评价，不含发帖 / 评论功能。
 * 所有用户内容均通过 DOM 转义后渲染，避免脚本注入。
 */
(function () {
  'use strict';

  var store = window.BaizeCommunity;
  var state = {
    user: null,
    reviews: [],
    reviewImages: [],
    reviewVideo: null,
    previewVideoUrl: '',
    videoUrls: [],
    rating: 5
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtDate(ts) {
    var d = new Date(ts || Date.now());
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  var toastTimer = null;
  function toast(text) {
    var el = $('#community-toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 3200);
  }

  function setMsg(el, text, type) {
    if (!el) return;
    el.textContent = text || '';
    el.className = 'cm-form__msg' + (type ? ' is-' + type : '');
  }

  function starsHtml(n) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<span class="' + (i <= n ? 'is-on' : '') + '" aria-hidden="true">★</span>';
    return '<span class="cm-rating" aria-label="' + n + ' 星">' + out + '</span>';
  }

  /* ---------------- 登录态 ---------------- */
  function applyGate() {
    var on = !!state.user;
    var fs = $('#review-fieldset');
    var gate = $('#review-gate');
    if (fs) fs.disabled = !on;
    if (gate) gate.hidden = on;
  }

  function updateCounts() {
    var reviews = state.reviews || [];
    if (state.user) {
      var mine = reviews.filter(function (r) { return r.userId === state.user.id; }).length;
      var el = $('#my-review-count');
      if (el) el.textContent = String(mine);
    }
  }

  async function refreshSession() {
    try {
      state.user = await store.getCurrentUser();
    } catch (e) {
      state.user = null;
    }
    var guest = $('#auth-guest');
    var userBox = $('#auth-user');
    if (guest && userBox) {
      if (state.user) {
        guest.hidden = true;
        userBox.hidden = false;
        $('#user-nickname').textContent = state.user.nickname;
        $('#user-email').textContent = state.user.email;
        $('#user-avatar').textContent = state.user.nickname.slice(0, 1);
      } else {
        guest.hidden = false;
        userBox.hidden = true;
      }
    }
    applyGate();
    updateCounts();
  }

  function setAuthMode(mode) {
    $$('.cm-auth-tab').forEach(function (btn) {
      var on = btn.dataset.authTab === mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var loginForm = $('#login-form');
    var registerForm = $('#register-form');
    if (loginForm) loginForm.hidden = mode !== 'login';
    if (registerForm) registerForm.hidden = mode !== 'register';
    setMsg($('#login-msg'), '');
    setMsg($('#register-msg'), '');
  }

  function openAuth(mode) {
    if (state.user) {
      var card = $('#auth-card');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('你已登录，可以直接上传买家秀');
      return;
    }
    setAuthMode(mode || 'login');
    var anchor = $('#auth-card');
    if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var input = mode === 'register' ? $('#register-email') : $('#login-email');
    if (input) setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) {} }, 380);
  }

  /* ---------------- 买家秀渲染 ---------------- */
  function revokeReviewVideoUrls() {
    (state.videoUrls || []).forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    state.videoUrls = [];
  }

  function reviewMediaHtml(r) {
    if (r.video && r.video.blob) {
      var url = URL.createObjectURL(r.video.blob);
      state.videoUrls.push(url);
      return '<div class="cm-review__media cm-review__media--video">' +
        '<video class="cm-review__video" src="' + esc(url) + '" controls playsinline preload="metadata"' +
        (r.video.type ? ' data-type="' + esc(r.video.type) + '"' : '') + '></video>' +
      '</div>';
    }
    var images = Array.isArray(r.images) ? r.images : [];
    if (!images.length) return '';
    return '<div class="cm-review__media' + (images.length > 1 ? ' is-multi' : '') + '">' + images.map(function (src, i) {
      return '<button type="button" class="cm-photo" data-photo="' + esc(src) + '" aria-label="查看第 ' + (i + 1) + ' 张买家秀图片"><img src="' + esc(src) + '" alt="' + esc(r.shopName) + ' 的买家秀成品图 ' + (i + 1) + '" loading="lazy"></button>';
    }).join('') + '</div>';
  }

  function renderReviews() {
    var wrap = $('#review-list');
    if (!wrap) return;
    revokeReviewVideoUrls();
    var list = state.reviews || [];
    if (!list.length) {
      wrap.innerHTML = '<div class="cm-empty"><strong>还没有买家秀。</strong><p>第一条真实买家秀虚位以待——注册后上传你收到的菜单、包装、海报、门店物料或成片（图片 / 短视频均可），写下真实体验。</p></div>';
      return;
    }
    wrap.innerHTML = list.map(function (r) {
      var canDel = state.user && state.user.id === r.userId;
      var kind = (r.video && r.video.blob) ? '<span class="cm-chip">短视频</span>' : '';
      return '<article class="cm-review" data-review-id="' + esc(r.id) + '">' +
        reviewMediaHtml(r) +
        '<div class="cm-review__body">' +
          '<header class="cm-review__head">' +
            '<div><strong>' + esc(r.shopName) + '</strong>' + starsHtml(r.rating) + '<span class="cm-sr-only">评分 ' + Number(r.rating) + ' / 5</span></div>' +
            '<span class="cm-review__chips">' + kind + '<span class="cm-chip cm-chip--local">仅本机可见</span></span>' +
          '</header>' +
          '<p class="cm-review__text">' + esc(r.content) + '</p>' +
          '<footer class="cm-review__foot">' +
            '<span>' + esc(r.authorName) + ' · ' + fmtDate(r.createdAt) + '</span>' +
            (canDel ? '<button type="button" class="cm-textbtn" data-delete-review="' + esc(r.id) + '">删除</button>' : '') +
          '</footer>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  async function loadData() {
    if (!store) return;
    try {
      state.reviews = (await store.listReviews()) || [];
      renderReviews();
      updateCounts();
    } catch (e) {
      var wrap = $('#review-list');
      if (wrap) {
        wrap.innerHTML = '<div class="cm-empty"><strong>读取本地买家秀失败。</strong><p>' + esc(e.message || '请刷新重试') + '</p></div>';
      }
    }
  }

  /* ---------------- 上传预览（图片最多 3 张，或 1 条短视频） ---------------- */
  function clearReviewImages() {
    state.reviewImages = [];
  }

  function clearReviewVideo() {
    state.reviewVideo = null;
    if (state.previewVideoUrl) {
      try { URL.revokeObjectURL(state.previewVideoUrl); } catch (e) {}
      state.previewVideoUrl = '';
    }
  }

  function renderReviewPreviews() {
    var wrap = $('#review-previews');
    if (!wrap) return;
    var html = state.reviewImages.map(function (src, i) {
      return '<div class="cm-preview"><img src="' + esc(src) + '" alt="待发布买家秀成品图 ' + (i + 1) + '">' +
        '<button type="button" class="cm-preview__remove" data-remove-review-image="' + i + '" aria-label="移除第 ' + (i + 1) + ' 张图片">×</button></div>';
    }).join('');
    if (state.reviewVideo && state.previewVideoUrl) {
      html += '<div class="cm-preview cm-preview--video">' +
        '<video src="' + esc(state.previewVideoUrl) + '" muted playsinline preload="metadata"></video>' +
        '<span class="cm-preview__tag">短视频</span>' +
        '<button type="button" class="cm-preview__remove" data-remove-review-video aria-label="移除短视频">×</button>' +
      '</div>';
    }
    if (!html) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      return;
    }
    wrap.hidden = false;
    wrap.innerHTML = html;
  }

  async function handleReviewFiles(fileList) {
    if (!store) return;
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    var msg = $('#review-msg');
    setMsg(msg, '');

    // 只要选择了视频，就按「短视频单条」处理，并替换已选图片
    var video = files.find(function (f) { return /^video\//i.test(f.type || ''); });
    if (video) {
      if (!/^video\/(mp4|webm)$/i.test(video.type)) {
        setMsg(msg, '视频仅支持 MP4 / WebM 格式', 'error');
        renderReviewPreviews();
        return;
      }
      if (video.size > store.MAX_VIDEO_BYTES) {
        setMsg(msg, '单条视频请不要超过 20MB', 'error');
        renderReviewPreviews();
        return;
      }
      if (video.size < 1024) {
        setMsg(msg, '视频文件内容为空，请重新选择', 'error');
        renderReviewPreviews();
        return;
      }
      clearReviewImages();
      clearReviewVideo();
      state.reviewVideo = { blob: video, type: video.type.toLowerCase(), name: video.name, size: video.size };
      state.previewVideoUrl = URL.createObjectURL(video);
      renderReviewPreviews();
      return;
    }

    // 图片：最多 3 张，选择图片会替换已选视频
    var images = files.filter(function (f) { return /^image\//i.test(f.type || ''); });
    if (!images.length) {
      setMsg(msg, '请选择 JPG / PNG / WebP 图片，或 MP4 / WebM 短视频', 'error');
      renderReviewPreviews();
      return;
    }
    if (state.reviewVideo) {
      clearReviewVideo();
      renderReviewPreviews();
    }
    for (var i = 0; i < images.length; i++) {
      if (state.reviewImages.length >= store.MAX_IMAGES) {
        setMsg(msg, '最多上传 3 张图片，多出的已忽略', 'error');
        break;
      }
      try {
        var data = await store.compressImage(images[i]);
        state.reviewImages.push(data);
      } catch (e) {
        setMsg(msg, e.message || '图片处理失败', 'error');
      }
    }
    renderReviewPreviews();
  }

  /* ---------------- 评分 ---------------- */
  function setRating(n) {
    var value = Math.max(1, Math.min(5, parseInt(n, 10) || 5));
    state.rating = value;
    var input = $('#review-rating');
    if (input) input.value = String(value);
    $$('#review-stars .cm-star').forEach(function (btn) {
      var on = parseInt(btn.dataset.rating, 10) <= value;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------------- 弹窗 ---------------- */
  function openLightbox(src) {
    var dlg = $('#photo-lightbox');
    var img = $('#lightbox-img');
    if (!dlg || !img) return;
    img.src = src;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else img.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindEvents() {
    document.addEventListener('click', function (e) {
      var target = e.target;
      var authBtn = target.closest('[data-open-auth]');
      if (authBtn) {
        openAuth(authBtn.dataset.openAuth);
        return;
      }
      var authTab = target.closest('[data-auth-tab]');
      if (authTab) {
        setAuthMode(authTab.dataset.authTab);
        return;
      }
      var starBtn = target.closest('.cm-star');
      if (starBtn) {
        setRating(starBtn.dataset.rating);
        return;
      }
      var removeReviewImg = target.closest('[data-remove-review-image]');
      if (removeReviewImg) {
        var idx = parseInt(removeReviewImg.dataset.removeReviewImage, 10);
        if (!isNaN(idx)) state.reviewImages.splice(idx, 1);
        renderReviewPreviews();
        return;
      }
      var removeVideo = target.closest('[data-remove-review-video]');
      if (removeVideo) {
        clearReviewVideo();
        renderReviewPreviews();
        return;
      }
      var photo = target.closest('.cm-photo');
      if (photo) {
        openLightbox(photo.dataset.photo);
        return;
      }
      if (target.closest('#lightbox-close')) {
        var dlg = $('#photo-lightbox');
        if (dlg) dlg.close();
        return;
      }
      var delReview = target.closest('[data-delete-review]');
      if (delReview) {
        if (!window.confirm('确定删除这条买家秀吗？删除后无法恢复。')) return;
        store.deleteReview(delReview.dataset.deleteReview).then(function () {
          toast('已删除');
          return loadData();
        }).catch(function (err) { toast(err.message || '删除失败'); });
        return;
      }
    });

    var mediaInput = $('#review-media');
    if (mediaInput) {
      mediaInput.addEventListener('change', function (e) {
        handleReviewFiles(e.target.files).then(function () {
          e.target.value = '';
        }).catch(function (err) {
          setMsg($('#review-msg'), (err && err.message) || '文件处理失败，请重试', 'error');
        });
      });
    }

    var loginForm = $('#login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        var msg = $('#login-msg');
        setMsg(msg, '');
        var btn = loginForm.querySelector('button[type="submit"]');
        btn.disabled = true;
        try {
          await store.login({ email: $('#login-email').value, password: $('#login-password').value });
          loginForm.reset();
          await refreshSession();
          await loadData();
          toast('已登录，欢迎回来');
        } catch (err) {
          setMsg(msg, err.message || '登录失败，请重试', 'error');
        } finally {
          btn.disabled = false;
        }
      });
    }

    var registerForm = $('#register-form');
    if (registerForm) {
      registerForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        var msg = $('#register-msg');
        setMsg(msg, '');
        var pw = $('#register-password').value;
        var confirmPw = $('#register-confirm').value;
        if (pw !== confirmPw) {
          setMsg(msg, '两次输入的密码不一致', 'error');
          return;
        }
        var btn = registerForm.querySelector('button[type="submit"]');
        btn.disabled = true;
        try {
          await store.register({
            nickname: $('#register-nickname').value,
            email: $('#register-email').value,
            password: pw
          });
          registerForm.reset();
          await refreshSession();
          await loadData();
          toast('注册成功，已自动登录');
        } catch (err) {
          setMsg(msg, err.message || '注册失败，请重试', 'error');
        } finally {
          btn.disabled = false;
        }
      });
    }

    var logoutBtn = $('#logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async function () {
        await store.logout();
        await refreshSession();
        await loadData();
        toast('已退出登录');
      });
    }

    var reviewForm = $('#review-form');
    if (reviewForm) {
      reviewForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        var msg = $('#review-msg');
        setMsg(msg, '');
        if (!state.user) {
          setMsg(msg, '请先登录后再上传买家秀', 'error');
          openAuth('login');
          return;
        }
        var btn = reviewForm.querySelector('button[type="submit"]');
        btn.disabled = true;
        try {
          await store.addReview({
            shopName: $('#review-shop').value,
            rating: state.rating,
            content: $('#review-content').value,
            images: state.reviewImages.slice(),
            video: state.reviewVideo
          });
          reviewForm.reset();
          clearReviewImages();
          clearReviewVideo();
          renderReviewPreviews();
          setRating(5);
          await loadData();
          setMsg(msg, '买家秀已发布，目前仅保存在当前浏览器。想公开收录可把图文 / 视频发到 1466623341@qq.com 或微信 BaiZeVisualStudio。', 'success');
          toast('买家秀已发布到本机');
        } catch (err) {
          setMsg(msg, err.message || '发布失败，请重试', 'error');
        } finally {
          btn.disabled = false;
        }
      });
    }

    var lightbox = $('#photo-lightbox');
    if (lightbox) {
      lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) lightbox.close();
      });
    }

    window.addEventListener('pagehide', function () {
      revokeReviewVideoUrls();
      if (state.previewVideoUrl) { try { URL.revokeObjectURL(state.previewVideoUrl); } catch (e) {} }
    });
  }

  async function init() {
    if (!store) {
      var wrap = $('#review-list');
      if (wrap) wrap.innerHTML = '<div class="cm-empty"><strong>买家秀模块加载失败。</strong><p>请刷新页面重试；如果仍无法使用，请通过邮箱 1466623341@qq.com 联系主理人。</p></div>';
      return;
    }
    bindEvents();
    setRating(5);
    await refreshSession();
    await loadData();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 供调试 / 测试检查
  window.__baizeCommunityState = state;
})();
