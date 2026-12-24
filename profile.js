/*!
 * 白泽视觉 BAIZE VISUAL — 个人主页交互（本地体验模式）
 * 依赖 account.js（window.BaizeAccount）与 community-store.js（可选，用于统计买家秀数量）。
 */
(function () {
  'use strict';

  var A = window.BaizeAccount;
  if (!A) return;

  var state = {
    user: null,
    avatarDraft: '',
    saving: false,
    applying: false
  };

  function $(sel) { return document.querySelector(sel); }

  function setMsg(text, type) {
    var el = $('#pf-msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'pf-msg' + (type ? ' is-' + type : '');
  }

  function initialOf(name) {
    var s = String(name || '').trim();
    return s ? Array.from(s)[0] : '白';
  }

  function updateCounters() {
    var nick = $('#pf-nickname');
    var bio = $('#pf-bio');
    var nc = $('#pf-nickname-count');
    var bc = $('#pf-bio-count');
    if (nick && nc) nc.textContent = String(nick.value.length) + ' / ' + A.NICK_MAX;
    if (bio && bc) bc.textContent = String(bio.value.length) + ' / ' + A.BIO_MAX;
  }

  function currentDraft() {
    var nickEl = $('#pf-nickname');
    var bioEl = $('#pf-bio');
    return {
      nickname: nickEl ? nickEl.value.trim() : (state.user ? state.user.nickname : ''),
      bio: bioEl ? bioEl.value.trim() : (state.user ? state.user.bio : ''),
      avatar: state.avatarDraft || ''
    };
  }

  function updatePreview() {
    if (!state.user) return;
    var draft = currentDraft();
    var nick = draft.nickname || (state.user.nickname || '');
    var bio = draft.bio;

    var avatarBox = $('#pf-preview-avatar');
    if (avatarBox) avatarBox.innerHTML = A.avatarHtml({ nickname: nick, avatar: draft.avatar }, 'ac-avatar--xl');

    var nameEl = $('#pf-preview-name');
    if (nameEl) nameEl.textContent = nick || '—';

    var bioEl = $('#pf-preview-bio');
    if (bioEl) {
      if (bio) {
        bioEl.textContent = bio;
        bioEl.classList.remove('is-placeholder');
      } else {
        bioEl.textContent = '还没有填写简介，写一句让大家认识你。';
        bioEl.classList.add('is-placeholder');
      }
    }

    var editBox = $('#pf-avatar-box');
    if (editBox) editBox.innerHTML = A.avatarHtml({ nickname: nick, avatar: draft.avatar }, 'ac-avatar--lg');

    var removeBtn = $('#pf-avatar-remove');
    if (removeBtn) removeBtn.hidden = !draft.avatar;

    var phone = $('#pf-preview-phone');
    if (phone) phone.textContent = A.maskPhone(state.user.phone);
    var joined = $('#pf-preview-date');
    if (joined) joined.textContent = A.fmtDate(state.user.createdAt);

    updateCounters();
  }

  function populateForm(user) {
    var nickEl = $('#pf-nickname');
    var bioEl = $('#pf-bio');
    state.applying = true;
    if (nickEl) nickEl.value = user.nickname || '';
    if (bioEl) bioEl.value = user.bio || '';
    state.applying = false;
    updatePreview();
  }

  async function loadReviewCount(user) {
    var countEl = $('#pf-preview-count');
    var linkEl = $('#pf-review-link');
    if (!countEl) return;
    try {
      var store = window.BaizeCommunity;
      if (!store || typeof store.listReviews !== 'function') return;
      var list = await store.listReviews();
      var mine = (list || []).filter(function (r) { return r.userId === user.id; }).length;
      countEl.textContent = '已发布 ' + mine + ' 条买家秀';
      if (linkEl) linkEl.href = 'community.html#buyer-show';
    } catch (e) {
      countEl.textContent = '已发布 0 条买家秀';
    }
  }

  function renderGuest() {
    var guest = $('#profile-guest');
    var member = $('#profile-member');
    if (guest) guest.hidden = false;
    if (member) member.hidden = true;
    setMsg('');
  }

  async function renderMember(user) {
    state.user = user;
    state.avatarDraft = user.avatar || '';
    var guest = $('#profile-guest');
    var member = $('#profile-member');
    if (guest) guest.hidden = true;
    if (member) member.hidden = false;
    var phoneEl = $('#pf-phone');
    if (phoneEl) phoneEl.textContent = A.maskPhone(user.phone);
    populateForm(user);
    await loadReviewCount(user);
  }

  async function refresh() {
    var user = null;
    try { user = await A.getCurrentUser(); } catch (e) { user = null; }
    if (user) await renderMember(user);
    else {
      state.user = null;
      state.avatarDraft = '';
      renderGuest();
    }
  }

  function bind() {
    var form = $('#profile-form');
    var nickEl = $('#pf-nickname');
    var bioEl = $('#pf-bio');
    var avatarInput = $('#pf-avatar-input');
    var avatarRemove = $('#pf-avatar-remove');
    var logoutBtn = $('#pf-logout');

    if (nickEl) {
      nickEl.addEventListener('input', function () {
        setMsg('');
        updatePreview();
      });
    }
    if (bioEl) {
      bioEl.addEventListener('input', function () {
        setMsg('');
        updatePreview();
      });
    }
    if (avatarInput) {
      avatarInput.addEventListener('change', async function (e) {
        var file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        setMsg('正在处理头像…', '');
        try {
          var data = await A.compressAvatar(file);
          state.avatarDraft = data;
          updatePreview();
          setMsg('头像已选择，点击「保存修改」后生效。', 'success');
        } catch (err) {
          setMsg((err && err.message) || '头像处理失败，请换一张图片', 'error');
        }
      });
    }
    if (avatarRemove) {
      avatarRemove.addEventListener('click', function () {
        state.avatarDraft = '';
        updatePreview();
        setMsg('已移除头像，点击「保存修改」后生效。', 'success');
      });
    }
    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (state.saving || !state.user) return;
        setMsg('');
        var draft = currentDraft();
        if (draft.nickname.length < A.NICK_MIN || draft.nickname.length > A.NICK_MAX) {
          setMsg('显示名称请控制在 ' + A.NICK_MIN + '–' + A.NICK_MAX + ' 个字符', 'error');
          if (nickEl) nickEl.focus();
          return;
        }
        if (draft.bio.length > A.BIO_MAX) {
          setMsg('个人简介请控制在 ' + A.BIO_MAX + ' 字以内', 'error');
          if (bioEl) bioEl.focus();
          return;
        }
        state.saving = true;
        var btn = $('#pf-save');
        if (btn) { btn.disabled = true; btn.textContent = '保存中…'; }
        try {
          var updated = await A.updateProfile({
            nickname: draft.nickname,
            bio: draft.bio,
            avatar: draft.avatar
          });
          state.user = updated;
          state.avatarDraft = updated.avatar || '';
          populateForm(updated);
          setMsg('已保存，右上角的名称与头像已同步更新。', 'success');
          A.toast('个人资料已保存');
        } catch (err) {
          setMsg((err && err.message) || '保存失败，请重试', 'error');
        } finally {
          state.saving = false;
          if (btn) { btn.disabled = false; btn.textContent = '保存修改'; }
        }
      });
    }
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async function () {
        await A.logout();
        A.toast('已退出登录');
      });
    }

    window.addEventListener('baize:authchange', function (e) {
      var user = e && e.detail ? e.detail.user : null;
      if (user) {
        // 如果只是资料更新（同一账号），保留提示文案；登录新账号时清空
        var same = state.user && state.user.id === user.id;
        renderMember(user).then(function () {
          if (!same) setMsg('');
        });
      } else {
        state.user = null;
        state.avatarDraft = '';
        renderGuest();
      }
    });
  }

  async function init() {
    bind();
    await refresh();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
