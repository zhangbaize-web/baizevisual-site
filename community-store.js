/*!
 * 白泽视觉 BAIZE VISUAL — 客户买家秀 · 本地存储适配层
 * ---------------------------------------------------------------------------
 * 当前站点未接入云端，买家秀仅保存在当前浏览器 IndexedDB，不会上传服务器，其他访客不可见。
 * 登录账号统一使用 account.js 提供的手机号本地账号（window.BaizeAccount）。
 * 后续接入云端服务时，只需替换本文件内部实现为云端 SDK，上层调用方式保持不变。
 */
(function (global) {
  'use strict';

  var DB_NAME = 'baize-community';
  var DB_VERSION = 1;
  var MAX_IMAGES = 3;
  var MAX_VIDEO_BYTES = 20 * 1024 * 1024;
  var dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!('indexedDB' in global)) {
        reject(new Error('当前浏览器不支持本地存储，无法使用买家秀'));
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
        if (!db.objectStoreNames.contains('reviews')) {
          var reviews = db.createObjectStore('reviews', { keyPath: 'id' });
          reviews.createIndex('createdAt', 'createdAt');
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

  function withStore(name, mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t;
        try {
          t = db.transaction(name, mode);
        } catch (e) {
          reject(new Error('本地存储不可用：' + e.message));
          return;
        }
        var store = t.objectStore(name);
        var request;
        try {
          request = fn(store);
        } catch (e) {
          reject(e);
          return;
        }
        var value;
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

  function uid(prefix) {
    var rand;
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      rand = global.crypto.randomUUID();
    } else {
      rand = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + '-' + Math.random().toString(36).slice(2, 10);
    }
    return (prefix || 'id') + '_' + rand;
  }

  function getCurrentUser() {
    var account = global.BaizeAccount;
    if (!account || typeof account.getCurrentUser !== 'function') {
      return Promise.reject(new Error('账号模块未加载，请刷新页面重试'));
    }
    return account.getCurrentUser();
  }

  /* ---------------- 买家秀 ---------------- */
  async function listReviews() {
    var all = await withStore('reviews', 'readonly', function (store) { return store.getAll(); });
    return (all || []).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  }

  function normalizeVideo(input) {
    if (!input || !input.blob) return null;
    var blob = input.blob;
    if (typeof global.Blob === 'undefined' || !(blob instanceof global.Blob)) throw new Error('视频文件读取失败，请重新选择');
    var type = String(input.type || blob.type || '').toLowerCase();
    if (!/^video\/(mp4|webm)$/.test(type)) throw new Error('视频仅支持 MP4 / WebM 格式');
    if (blob.size > MAX_VIDEO_BYTES) throw new Error('单条视频请不要超过 20MB');
    if (blob.size < 1024) throw new Error('视频文件内容为空，请重新选择');
    return {
      blob: blob,
      type: type,
      name: String(input.name || '').slice(0, 80),
      size: blob.size
    };
  }

  async function addReview(payload) {
    var me = await getCurrentUser();
    if (!me) throw new Error('请先登录后再上传买家秀');
    var shop = String(payload.shopName || '').trim();
    var content = String(payload.content || '').trim();
    var rating = Math.max(1, Math.min(5, parseInt(payload.rating, 10) || 5));
    var images = Array.isArray(payload.images)
      ? payload.images.filter(function (x) { return typeof x === 'string' && x.indexOf('data:image/') === 0; }).slice(0, MAX_IMAGES)
      : [];
    var video = normalizeVideo(payload.video);
    if (shop.length < 1 || shop.length > 40) throw new Error('请填写店铺或品牌名称（1–40 字）');
    if (content.length < 10) throw new Error('评价内容至少 10 个字，方便其他客户参考');
    if (content.length > 500) throw new Error('评价内容请控制在 500 字以内');
    if (video && images.length) throw new Error('图片与短视频请二选一上传');
    if (!video && !images.length) throw new Error('请至少上传 1 张合作成品图片，或 1 条短视频');
    var review = {
      id: uid('rev'),
      userId: me.id,
      authorName: me.nickname,
      authorAvatar: me.avatar || '',
      shopName: shop,
      rating: rating,
      content: content,
      images: images,
      video: video,
      createdAt: Date.now(),
      localOnly: true
    };
    await withStore('reviews', 'readwrite', function (store) { return store.add(review); });
    return review;
  }

  async function deleteReview(id) {
    var me = await getCurrentUser();
    if (!me) throw new Error('请先登录');
    var existing = await withStore('reviews', 'readonly', function (store) { return store.get(id); });
    if (!existing) throw new Error('这条买家秀不存在或已被删除');
    if (existing.userId !== me.id) throw new Error('只能删除自己上传的买家秀');
    await withStore('reviews', 'readwrite', function (store) { return store.delete(id); });
    return true;
  }

  /* ---------------- 图片压缩 ---------------- */
  function compressImage(file, options) {
    var opts = options || {};
    var maxSide = opts.maxSide || 1200;
    var quality = opts.quality || 0.78;
    var maxInputBytes = opts.maxInputBytes || 12 * 1024 * 1024;
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('未选择图片')); return; }
      if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
        reject(new Error('仅支持 JPG、PNG、WebP 格式的图片'));
        return;
      }
      if (file.size > maxInputBytes) {
        reject(new Error('单张图片请不要超过 12MB'));
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        if (!w || !h) { reject(new Error('无法读取这张图片')); return; }
        var scale = Math.min(1, maxSide / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * scale));
        var ch = Math.max(1, Math.round(h * scale));
        var canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('当前浏览器无法处理图片')); return; }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        try {
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch (e) {
          reject(new Error('图片压缩失败，请换一张试试'));
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('图片读取失败，请换一张试试'));
      };
      img.src = url;
    });
  }

  global.BaizeCommunity = {
    ready: true,
    MAX_IMAGES: MAX_IMAGES,
    MAX_VIDEO_BYTES: MAX_VIDEO_BYTES,
    getCurrentUser: getCurrentUser,
    listReviews: listReviews,
    addReview: addReview,
    deleteReview: deleteReview,
    compressImage: compressImage
  };
})(window);
