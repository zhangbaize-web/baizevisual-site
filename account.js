/*!
 * 白泽视觉 BAIZE VISUAL — 站内账号（本地体验模式）
 * ---------------------------------------------------------------------------
 * - 登录方式：手机号 + 6 位验证码（未注册手机号验证后自动创建账号）。
 * - 当前站点为静态站、未接入短信与云端：验证码只会显示在登录弹窗内，不会真实发送短信；
 *   账号、头像与简介保存在当前浏览器的 IndexedDB，其他设备 / 访客不可见。
 * - 后续接入真实短信与云端时，只需替换本文件内的数据层实现（sendOtp / verifyOtp / 用户存储），
 *   页面调用方式保持不变。
 * - 暴露 window.BaizeAccount；右上角账号入口、登录弹窗、样式由本文件统一注入全站页面。
 */
(function (global) {
  'use strict';

  /* ======================================================================
     基础配置与工具
     ====================================================================== */
  var DB_NAME = 'baize-account';
  var DB_VERSION = 1;
  var SESSION_KEY = 'baize-account-session';
  var OTP_KEY = 'baize-account-otp';
  var OTP_TTL = 5 * 60 * 1000;
  var RESEND_MS = 60 * 1000;
  var MAX_TRIES = 5;
  var AVATAR_MAX_BYTES = 5 * 1024 * 1024;
  var AVATAR_SIZE = 400;
  var NICK_MIN = 2;
  var NICK_MAX = 16;
  var BIO_MAX = 120;

  var SCRIPT_EL = document.currentScript || (function () {
    var list = document.querySelectorAll('script[src*="account.js"]');
    return list[list.length - 1] || null;
  })();
  var BASE_URL = SCRIPT_EL ? SCRIPT_EL.src.replace(/account\.js(\?.*)?$/, '') : '';
  var ASSET_PREFIX = BASE_URL.replace(/^https?:\/\/[^/]+\//, '') || '';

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
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }

  function cleanPhone(value) {
    return String(value == null ? '' : value).replace(/\D/g, '').slice(0, 11);
  }
  function isValidPhone(phone) {
    return /^1[3-9]\d{9}$/.test(cleanPhone(phone));
  }
  function maskPhone(phone) {
    var p = cleanPhone(phone);
    if (p.length !== 11) return p;
    return p.slice(0, 3) + '****' + p.slice(-4);
  }

  function uid(prefix) {
    var rand;
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      rand = global.crypto.randomUUID();
    } else {
      rand = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + '-' + Math.random().toString(36).slice(2, 10);
    }
    return (prefix || 'id') + '_' + rand;
  }

  function randomCode() {
    var n;
    if (global.crypto && global.crypto.getRandomValues) {
      var arr = new Uint32Array(1);
      global.crypto.getRandomValues(arr);
      n = arr[0];
    } else {
      n = Math.floor(Math.random() * 0xffffffff);
    }
    return String(100000 + (n % 900000));
  }

  /* ======================================================================
     IndexedDB：用户资料（本地）
     ====================================================================== */
  var dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!('indexedDB' in global)) {
        reject(new Error('当前浏览器不支持本地存储，无法保存账号资料'));
        return;
      }
      var req;
      try {
        req = global.indexedDB.open(DB_NAME, DB_VERSION);
      } catch (e) {
        reject(new Error('本地存储初始化失败：' + e.message));
        return;
      }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('users')) {
          var users = db.createObjectStore('users', { keyPath: 'id' });
          users.createIndex('phone', 'phone', { unique: true });
        }
      };
      req.onsuccess = function () {
        var db = req.result;
        db.onversionchange = function () { try { db.close(); } catch (e) {} dbPromise = null; };
        resolve(db);
      };
      req.onerror = function () {
        reject(new Error('本地数据库打开失败：' + ((req.error && req.error.message) || '未知错误')));
      };
    });
    return dbPromise;
  }

  function withStore(mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t;
        try {
          t = db.transaction('users', mode);
        } catch (e) {
          reject(new Error('本地存储不可用：' + e.message));
          return;
        }
        var store = t.objectStore('users');
        var request, value;
        try {
          request = fn(store);
        } catch (e) {
          reject(e);
          return;
        }
        if (request && 'onsuccess' in request) {
          request.onsuccess = function () { value = request.result; };
          request.onerror = function () { /* handled by transaction */ };
        }
        t.oncomplete = function () { resolve(value); };
        t.onerror = function () { reject(new Error((t.error && t.error.message) || '本地存储写入失败，可能空间不足')); };
        t.onabort = function () { reject(new Error((t.error && t.error.message) || '本地存储被中止，可能空间不足')); };
      });
    });
  }

  function publicUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      phone: user.phone,
      nickname: user.nickname,
      avatar: user.avatar || '',
      bio: user.bio || '',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt || user.createdAt
    };
  }

  function getSessionId() {
    try { return global.localStorage.getItem(SESSION_KEY); } catch (e) { return null; }
  }
  function setSessionId(id) {
    try { global.localStorage.setItem(SESSION_KEY, id); } catch (e) {}
  }
  function clearSessionId() {
    try { global.localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  async function findUserByPhone(phone) {
    var all = await withStore('readonly', function (store) { return store.getAll(); });
    return (all || []).find(function (u) { return u.phone === phone; }) || null;
  }

  function emitAuthChange(user) {
    try {
      global.dispatchEvent(new CustomEvent('baize:authchange', { detail: { user: publicUser(user) } }));
    } catch (e) { /* ignore */ }
  }

  async function getCurrentUser() {
    var id = getSessionId();
    if (!id) return null;
    var user = await withStore('readonly', function (store) { return store.get(id); });
    if (!user) { clearSessionId(); return null; }
    return publicUser(user);
  }

  /* ======================================================================
     OTP：手机验证码（本地体验，不发送真实短信）
     ====================================================================== */
  function readOtp() {
    try {
      var raw = global.localStorage.getItem(OTP_KEY);
      if (!raw) return null;
      var rec = JSON.parse(raw);
      if (!rec || !rec.phone || !rec.code) return null;
      return rec;
    } catch (e) { return null; }
  }
  function writeOtp(rec) {
    try { global.localStorage.setItem(OTP_KEY, JSON.stringify(rec)); } catch (e) {}
  }
  function clearOtp() {
    try { global.localStorage.removeItem(OTP_KEY); } catch (e) {}
  }

  async function sendOtp(phoneInput) {
    var phone = cleanPhone(phoneInput);
    if (!isValidPhone(phone)) {
      var ePhone = new Error('请输入正确的 11 位手机号');
      ePhone.field = 'phone';
      throw ePhone;
    }
    var now = Date.now();
    var rec = readOtp();
    if (rec && rec.phone === phone && now - rec.sentAt < RESEND_MS) {
      var waitMs = RESEND_MS - (now - rec.sentAt);
      var eWait = new Error('验证码已发送，请 ' + Math.ceil(waitMs / 1000) + ' 秒后重试');
      eWait.retryAfter = waitMs;
      throw eWait;
    }
    rec = { phone: phone, code: randomCode(), sentAt: now, expiresAt: now + OTP_TTL, tries: 0 };
    writeOtp(rec);
    return { phone: phone, code: rec.code, expiresAt: rec.expiresAt, cooldownMs: RESEND_MS };
  }

  function getOtpState(phoneInput) {
    var phone = cleanPhone(phoneInput);
    var rec = readOtp();
    if (!rec || rec.phone !== phone) return null;
    var now = Date.now();
    if (now > rec.expiresAt) return null;
    return {
      phone: phone,
      code: rec.code,
      expiresAt: rec.expiresAt,
      expiresInMs: rec.expiresAt - now,
      cooldownMs: Math.max(0, rec.sentAt + RESEND_MS - now)
    };
  }

  async function verifyOtp(phoneInput, codeInput) {
    var phone = cleanPhone(phoneInput);
    var code = String(codeInput == null ? '' : codeInput).replace(/\D/g, '');
    if (!isValidPhone(phone)) throw new Error('请输入正确的 11 位手机号');
    if (!/^\d{6}$/.test(code)) throw new Error('请输入 6 位短信验证码');
    var rec = readOtp();
    if (!rec || rec.phone !== phone) throw new Error('请先获取手机验证码');
    var now = Date.now();
    if (now > rec.expiresAt) {
      clearOtp();
      var eExp = new Error('验证码已过期，请重新获取');
      eExp.code = 'expired';
      throw eExp;
    }
    if (rec.tries >= MAX_TRIES) {
      clearOtp();
      var eTries = new Error('验证码尝试次数过多，请重新获取');
      eTries.code = 'expired';
      throw eTries;
    }
    if (rec.code !== code) {
      rec.tries += 1;
      if (rec.tries >= MAX_TRIES) {
        clearOtp();
        var eMax = new Error('验证码尝试次数过多，请重新获取');
        eMax.code = 'expired';
        throw eMax;
      }
      writeOtp(rec);
      throw new Error('验证码不正确，还可尝试 ' + (MAX_TRIES - rec.tries) + ' 次');
    }
    clearOtp();
    var user = await findUserByPhone(phone);
    var isNew = false;
    if (!user) {
      isNew = true;
      user = {
        id: uid('usr'),
        phone: phone,
        nickname: '白泽用户' + phone.slice(-4),
        avatar: '',
        bio: '',
        createdAt: now,
        updatedAt: now
      };
      await withStore('readwrite', function (store) { return store.add(user); });
    }
    setSessionId(user.id);
    emitAuthChange(user);
    return { user: publicUser(user), isNew: isNew };
  }

  async function logout() {
    clearSessionId();
    emitAuthChange(null);
    return true;
  }

  /* ======================================================================
     个人资料
     ====================================================================== */
  function validateNickname(value) {
    var nickname = String(value == null ? '' : value).trim();
    if (nickname.length < NICK_MIN || nickname.length > NICK_MAX) {
      throw new Error('显示名称请控制在 ' + NICK_MIN + '–' + NICK_MAX + ' 个字符');
    }
    return nickname;
  }

  async function updateProfile(patch) {
    var me = await getCurrentUser();
    if (!me) throw new Error('请先登录后再修改资料');
    var rec = await withStore('readonly', function (store) { return store.get(me.id); });
    if (!rec) throw new Error('账号不存在，请重新登录');
    var nickname = patch && patch.nickname !== undefined ? validateNickname(patch.nickname) : rec.nickname;
    var bio = patch && patch.bio !== undefined ? String(patch.bio == null ? '' : patch.bio).trim() : (rec.bio || '');
    if (bio.length > BIO_MAX) throw new Error('个人简介请控制在 ' + BIO_MAX + ' 字以内');
    var avatar = patch && patch.avatar !== undefined ? String(patch.avatar == null ? '' : patch.avatar) : (rec.avatar || '');
    if (avatar && !/^data:image\/(jpeg|png|webp);base64,/.test(avatar)) {
      throw new Error('头像格式不正确，请重新选择图片');
    }
    if (avatar.length > 600 * 1024) throw new Error('头像图片过大，请换一张较小的图片');
    rec.nickname = nickname;
    rec.bio = bio;
    rec.avatar = avatar;
    rec.updatedAt = Date.now();
    await withStore('readwrite', function (store) { return store.put(rec); });
    emitAuthChange(rec);
    return publicUser(rec);
  }

  function compressAvatar(file) {
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('未选择头像图片')); return; }
      if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
        reject(new Error('头像仅支持 JPG / PNG / WebP 格式'));
        return;
      }
      if (file.size > AVATAR_MAX_BYTES) {
        reject(new Error('头像图片请不要超过 5MB'));
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        if (!w || !h) { reject(new Error('无法读取这张图片，请换一张')); return; }
        var side = Math.min(w, h);
        var sx = Math.round((w - side) / 2);
        var sy = Math.round((h - side) / 2);
        var size = Math.min(AVATAR_SIZE, side);
        var canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        var ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('当前浏览器无法处理图片')); return; }
        ctx.fillStyle = '#FBF8F1';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch (e) {
          reject(new Error('头像处理失败，请换一张图片'));
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('图片读取失败，请换一张图片'));
      };
      img.src = url;
    });
  }

  /* ======================================================================
     头像 HTML（全站统一）
     ====================================================================== */
  function avatarHtml(user, extraClass) {
    var cls = 'ac-avatar' + (extraClass ? ' ' + extraClass : '');
    var avatar = user && typeof user.avatar === 'string' ? user.avatar : '';
    var valid = /^data:image\/(jpeg|png|webp);base64,/.test(avatar);
    if (valid) {
      return '<span class="' + cls + '"><img src="' + esc(avatar) + '" alt="" loading="lazy"></span>';
    }
    var name = user && user.nickname ? String(user.nickname).trim() : '';
    var initial = name ? Array.from(name)[0] : '白';
    return '<span class="' + cls + '" aria-hidden="true">' + esc(initial) + '</span>';
  }

  /* ======================================================================
     样式 / 弹窗 / 提示条 注入
     ====================================================================== */
  var cssInjected = false;
  function injectStyles() {
    if (cssInjected || !document.head) return;
    cssInjected = true;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = BASE_URL + 'account.css?v=20261226i';
    link.setAttribute('data-ac-style', '');
    document.head.appendChild(link);
  }
  injectStyles();

  var toastTimer = null;
  function toast(text) {
    var el = $('#ac-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ac-toast';
      el.className = 'ac-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 2800);
  }

  /* ---------------- 登录弹窗 ---------------- */
  var ui = {
    dialog: null,
    form: null,
    phone: null,
    code: null,
    sendBtn: null,
    submitBtn: null,
    demo: null,
    demoCode: null,
    fillBtn: null,
    phoneErr: null,
    codeErr: null,
    formErr: null,
    cooldownTimer: null,
    cooldownEnd: 0
  };

  function buildDialog() {
    if (ui.dialog) return;
    var dlg = document.createElement('dialog');
    dlg.className = 'ac-dialog';
    dlg.id = 'account-dialog';
    dlg.setAttribute('aria-labelledby', 'ac-title');
    dlg.innerHTML =
      '<div class="ac-dialog__panel">' +
        '<button class="ac-dialog__close" type="button" data-ac-close aria-label="关闭登录弹窗">×</button>' +
        '<div class="ac-dialog__brand">' +
          '<img src="' + BASE_URL + 'assets/logo/baize-symbol.png" alt="" width="28" height="34">' +
          '<span><strong>白泽视觉</strong><small>BAIZE VISUAL</small></span>' +
        '</div>' +
        '<p class="ac-dialog__kicker">ACCOUNT / 手机号登录</p>' +
        '<h2 class="ac-dialog__title" id="ac-title">登录 / 注册</h2>' +
        '<p class="ac-dialog__desc">输入手机号获取 6 位验证码；未注册的手机号验证通过后会自动创建账号。</p>' +
        '<form class="ac-form" id="ac-form" novalidate>' +
          '<label class="ac-field" for="ac-phone"><span>手机号</span>' +
            '<div class="ac-phone">' +
              '<b aria-hidden="true">+86</b>' +
              '<input id="ac-phone" name="phone" type="tel" inputmode="numeric" maxlength="11" autocomplete="tel-national" placeholder="请输入 11 位手机号" required>' +
            '</div>' +
          '</label>' +
          '<p class="ac-error" id="ac-phone-err" role="alert"></p>' +
          '<label class="ac-field" for="ac-code"><span>短信验证码</span>' +
            '<div class="ac-code">' +
              '<input id="ac-code" name="code" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="6 位验证码" required>' +
              '<button type="button" class="ac-send" id="ac-send">获取验证码</button>' +
            '</div>' +
          '</label>' +
          '<p class="ac-error" id="ac-code-err" role="alert"></p>' +
          '<div class="ac-demo" id="ac-demo" role="status" hidden>' +
            '<span class="ac-demo__label">本地体验验证码（不会真实发送短信）</span>' +
            '<strong class="ac-demo__code" id="ac-demo-code"></strong>' +
            '<button type="button" class="ac-demo__fill" id="ac-fill">填入验证码</button>' +
          '</div>' +
          '<p class="ac-error" id="ac-form-err" role="alert"></p>' +
          '<button type="submit" class="ac-submit" id="ac-submit">登录 / 注册</button>' +
        '</form>' +
        '<p class="ac-note"><strong>本地体验模式：</strong>当前未接入短信通道与云端，验证码只在本弹窗显示、不会真实发送到手机；账号、头像与简介只保存在当前浏览器，换设备或清理浏览器数据后需重新注册。</p>' +
      '</div>';
    document.body.appendChild(dlg);

    ui.dialog = dlg;
    ui.form = $('#ac-form', dlg);
    ui.phone = $('#ac-phone', dlg);
    ui.code = $('#ac-code', dlg);
    ui.sendBtn = $('#ac-send', dlg);
    ui.submitBtn = $('#ac-submit', dlg);
    ui.demo = $('#ac-demo', dlg);
    ui.demoCode = $('#ac-demo-code', dlg);
    ui.fillBtn = $('#ac-fill', dlg);
    ui.phoneErr = $('#ac-phone-err', dlg);
    ui.codeErr = $('#ac-code-err', dlg);
    ui.formErr = $('#ac-form-err', dlg);

    ui.phone.addEventListener('input', function () {
      var pos = ui.phone.selectionStart;
      var digits = cleanPhone(ui.phone.value);
      if (ui.phone.value !== digits) {
        ui.phone.value = digits;
        try { ui.phone.setSelectionRange(pos, pos); } catch (e) {}
      }
      setErr(ui.phoneErr, '');
      setErr(ui.formErr, '');
      syncOtpView();
    });
    ui.code.addEventListener('input', function () {
      var digits = String(ui.code.value || '').replace(/\D/g, '').slice(0, 6);
      if (ui.code.value !== digits) ui.code.value = digits;
      setErr(ui.codeErr, '');
      setErr(ui.formErr, '');
    });
    ui.sendBtn.addEventListener('click', onSendCode);
    ui.fillBtn.addEventListener('click', function () {
      if (ui.demoCode.textContent) {
        ui.code.value = ui.demoCode.textContent;
        setErr(ui.codeErr, '');
        ui.submitBtn.focus();
      }
    });
    ui.form.addEventListener('submit', onSubmit);
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || (e.target.closest && e.target.closest('[data-ac-close]'))) closeDialog();
    });
    dlg.addEventListener('close', function () {
      stopCooldown();
      document.body.classList.remove('ac-dialog-open');
    });
    dlg.addEventListener('cancel', function () {
      document.body.classList.remove('ac-dialog-open');
    });
  }

  function setErr(el, text) {
    if (el) el.textContent = text || '';
  }

  function stopCooldown() {
    if (ui.cooldownTimer) { clearInterval(ui.cooldownTimer); ui.cooldownTimer = null; }
  }

  function startCooldown(ms) {
    if (!ui.sendBtn) return;
    stopCooldown();
    ui.cooldownEnd = Date.now() + Math.max(0, ms);
    function tick() {
      var left = Math.ceil((ui.cooldownEnd - Date.now()) / 1000);
      if (left > 0) {
        ui.sendBtn.disabled = true;
        ui.sendBtn.textContent = left + 's 后重发';
      } else {
        stopCooldown();
        ui.sendBtn.disabled = false;
        ui.sendBtn.textContent = '重新获取';
      }
    }
    tick();
    ui.cooldownTimer = setInterval(tick, 300);
  }

  function syncOtpView() {
    if (!ui.demo) return;
    var phone = cleanPhone(ui.phone.value);
    var st = isValidPhone(phone) ? getOtpState(phone) : null;
    if (st) {
      ui.demo.hidden = false;
      ui.demoCode.textContent = st.code;
      if (st.cooldownMs > 0) startCooldown(st.cooldownMs);
      else if (!ui.cooldownTimer) {
        ui.sendBtn.disabled = false;
        ui.sendBtn.textContent = '重新获取';
      }
    } else {
      ui.demo.hidden = true;
      ui.demoCode.textContent = '';
      stopCooldown();
      ui.sendBtn.disabled = false;
      ui.sendBtn.textContent = '获取验证码';
    }
  }

  async function onSendCode() {
    setErr(ui.phoneErr, '');
    setErr(ui.formErr, '');
    var phone = cleanPhone(ui.phone.value);
    if (!isValidPhone(phone)) {
      setErr(ui.phoneErr, '请输入正确的 11 位手机号');
      ui.phone.focus();
      return;
    }
    var existing = getOtpState(phone);
    if (existing && existing.cooldownMs > 0) {
      syncOtpView();
      return;
    }
    ui.sendBtn.disabled = true;
    ui.sendBtn.textContent = '发送中…';
    try {
      var res = await sendOtp(phone);
      ui.demo.hidden = false;
      ui.demoCode.textContent = res.code;
      startCooldown(res.cooldownMs);
      setErr(ui.formErr, '');
      ui.code.focus();
    } catch (e) {
      ui.sendBtn.disabled = false;
      ui.sendBtn.textContent = '获取验证码';
      if (e && e.retryAfter) {
        syncOtpView();
        setErr(ui.formErr, e.message || '请稍后重试');
      } else {
        setErr(ui.phoneErr, (e && e.message) || '验证码生成失败，请重试');
      }
    }
  }

  function resetDialog() {
    if (!ui.form) return;
    ui.form.reset();
    stopCooldown();
    ui.demo.hidden = true;
    ui.demoCode.textContent = '';
    setErr(ui.phoneErr, '');
    setErr(ui.codeErr, '');
    setErr(ui.formErr, '');
    ui.sendBtn.disabled = false;
    ui.sendBtn.textContent = '获取验证码';
    ui.submitBtn.disabled = false;
    ui.submitBtn.textContent = '登录 / 注册';
  }

  function openAuth() {
    buildDialog();
    resetDialog();
    if (!ui.dialog.open) {
      if (typeof ui.dialog.showModal === 'function') ui.dialog.showModal();
      else ui.dialog.setAttribute('open', '');
      document.body.classList.add('ac-dialog-open');
    }
    setTimeout(function () { try { ui.phone.focus(); } catch (e) {} }, 60);
  }

  function closeDialog() {
    if (!ui.dialog) return;
    if (typeof ui.dialog.close === 'function') ui.dialog.close();
    else ui.dialog.removeAttribute('open');
    document.body.classList.remove('ac-dialog-open');
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErr(ui.phoneErr, '');
    setErr(ui.codeErr, '');
    setErr(ui.formErr, '');
    var phone = cleanPhone(ui.phone.value);
    var code = String(ui.code.value || '').replace(/\D/g, '');
    if (!isValidPhone(phone)) {
      setErr(ui.phoneErr, '请输入正确的 11 位手机号');
      ui.phone.focus();
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setErr(ui.codeErr, '请输入 6 位短信验证码');
      ui.code.focus();
      return;
    }
    ui.submitBtn.disabled = true;
    ui.submitBtn.textContent = '验证中…';
    try {
      var res = await verifyOtp(phone, code);
      closeDialog();
      resetDialog();
      toast(res.isNew ? '账号已创建，已自动登录' : '登录成功');
    } catch (err) {
      ui.submitBtn.disabled = false;
      ui.submitBtn.textContent = '登录 / 注册';
      if (err && err.code === 'expired') {
        syncOtpView();
        setErr(ui.formErr, (err && err.message) || '验证码已失效，请重新获取');
      } else {
        setErr(ui.codeErr, (err && err.message) || '验证失败，请重试');
      }
    }
  }

  /* ======================================================================
     右上角账号入口（首页 header / 静态子页 topbar）
     ====================================================================== */
  var currentUser = null;

  function guestEntryHtml() {
    return '<button type="button" class="ac-entry ac-entry--guest" data-ac-open="login" aria-haspopup="dialog">' +
      '<span class="ac-entry__ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></svg></span>' +
      '<span class="ac-entry__long">登录 / 注册</span><span class="ac-entry__short">登录</span>' +
    '</button>';
  }

  function userEntryHtml(user) {
    return '<a class="ac-entry ac-entry--user" href="' + BASE_URL + 'profile.html" title="进入个人主页，编辑头像 / 昵称 / 简介">' +
      avatarHtml(user, 'ac-avatar--xs') +
      '<span class="ac-entry__name">' + esc(user.nickname) + '</span>' +
    '</a>';
  }

  function renderEntries() {
    $$('[data-ac-slot]').forEach(function (slot) {
      slot.innerHTML = currentUser ? userEntryHtml(currentUser) : guestEntryHtml();
    });
  }

  function mountEntries() {
    var actions = document.querySelector('.site-header__actions');
    if (actions && !actions.querySelector('[data-ac-slot="home"]')) {
      var slot = document.createElement('span');
      slot.className = 'ac-slot ac-slot--home';
      slot.setAttribute('data-ac-slot', 'home');
      var cta = actions.querySelector('.site-header__cta');
      actions.insertBefore(slot, cta || actions.firstChild);
    }
    var topNav = document.querySelector('.seo-topbar__nav');
    if (topNav && !topNav.querySelector('[data-ac-slot="top"]')) {
      var slot2 = document.createElement('span');
      slot2.className = 'ac-slot ac-slot--top';
      slot2.setAttribute('data-ac-slot', 'top');
      var topCta = topNav.querySelector('.seo-topbar__cta');
      topNav.insertBefore(slot2, topCta || topNav.firstChild);
    }
    renderEntries();
  }

  /* ======================================================================
     全局事件与初始化
     ====================================================================== */
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var opener = target.closest('[data-ac-open], [data-open-auth]');
    if (opener) {
      e.preventDefault();
      openAuth();
      return;
    }
    var closer = target.closest('[data-ac-close]');
    if (closer) {
      e.preventDefault();
      closeDialog();
    }
  });

  global.addEventListener('baize:authchange', function (e) {
    var next = e && e.detail ? e.detail.user : null;
    currentUser = next || null;
    renderEntries();
  });

  global.addEventListener('storage', function (e) {
    if (e.key === SESSION_KEY) {
      getCurrentUser().then(function (user) {
        currentUser = user;
        renderEntries();
        emitAuthChange(user);
      }).catch(function () {});
    }
  });

  async function initUI() {
    mountEntries();
    try {
      currentUser = await getCurrentUser();
    } catch (e) {
      currentUser = null;
    }
    renderEntries();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
  else initUI();

  global.BaizeAccount = {
    ready: true,
    localMode: true,
    NICK_MIN: NICK_MIN,
    NICK_MAX: NICK_MAX,
    BIO_MAX: BIO_MAX,
    cleanPhone: cleanPhone,
    isValidPhone: isValidPhone,
    maskPhone: maskPhone,
    fmtDate: fmtDate,
    avatarHtml: avatarHtml,
    getCurrentUser: getCurrentUser,
    sendOtp: sendOtp,
    getOtpState: getOtpState,
    verifyOtp: verifyOtp,
    logout: logout,
    updateProfile: updateProfile,
    compressAvatar: compressAvatar,
    openAuth: openAuth,
    closeAuth: closeDialog,
    toast: toast
  };
})(window);
