/* ============================================
   绣典云端 · 公共脚本（main.js）
   - 当前页导航高亮
   - 商品弹窗显示/关闭
   - 平滑滚动锚点
   - 表单按钮 Toast
   ============================================ */

(function () {
  'use strict';

  // ---------- 导航高亮 ----------
  function highlightNav() {
    const path = location.pathname.split('/').pop() || 'index.html';
    const key = path.replace('.html', '') || 'index';
    document.querySelectorAll('.nav-menu a').forEach(a => {
      const navKey = a.getAttribute('data-nav');
      if (navKey === key || (key === '' && navKey === 'index')) {
        a.classList.add('active');
      } else {
        a.classList.remove('active');
      }
    });
  }

  // ---------- Toast ----------
  function ensureToast() {
    let t = document.getElementById('__xiu_toast');
    if (t) return t;
    t = document.createElement('div');
    t.id = '__xiu_toast';
    t.style.cssText = `
      position: fixed; left: 50%; bottom: 36px; transform: translateX(-50%) translateY(20px);
      padding: 12px 26px; background: linear-gradient(135deg,#2D2419,#574836);
      color: #FBF6E9; font-size: 14px; letter-spacing: 1.5px; border-radius: 999px;
      border: 1px solid rgba(212,164,54,0.6); box-shadow: 0 10px 30px rgba(0,0,0,0.3);
      opacity: 0; transition: all .35s; z-index: 9999; pointer-events: none;
      font-family: var(--font-sans);
    `;
    document.body.appendChild(t);
    return t;
  }

  window.xiuToast = function (msg, duration) {
    const t = ensureToast();
    t.textContent = msg;
    requestAnimationFrame(() => {
      t.style.opacity = '1';
      t.style.transform = 'translateX(-50%) translateY(0)';
    });
    clearTimeout(t._hideTimer);
    t._hideTimer = setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateX(-50%) translateY(20px)';
    }, duration || 2200);
  };

  // ---------- 平滑滚动 ----------
  function smoothAnchor() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href').slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // ---------- 商品/通用弹窗 ----------
  window.xiuModal = {
    open(html) {
      let m = document.getElementById('__xiu_modal');
      if (!m) {
        m = document.createElement('div');
        m.id = '__xiu_modal';
        m.className = 'modal-mask';
        m.style.cssText = `
          position: fixed; inset: 0; background: rgba(45,36,25,0.55); backdrop-filter: blur(6px);
          z-index: 9000; display: flex; align-items: center; justify-content: center;
          opacity: 0; transition: opacity .25s; padding: 32px;
        `;
        m.addEventListener('click', (e) => { if (e.target === m) window.xiuModal.close(); });
        document.body.appendChild(m);
      }
      m.innerHTML = `<div class="modal-card" style="
        background: linear-gradient(160deg, #FBF6E9, #EFE6D2);
        border-radius: 18px; max-width: 720px; width: 100%;
        max-height: 85vh; overflow-y: auto;
        border: 1px solid rgba(212,164,54,0.4);
        box-shadow: 0 30px 80px rgba(0,0,0,0.3);
        padding: 36px 32px; position: relative;
        font-family: var(--font-sans);
        transform: scale(0.95); transition: transform .25s;
      ">${html}<button id="__xiu_modal_close" style="
        position: absolute; top: 14px; right: 16px;
        width: 36px; height: 36px; border-radius: 50%;
        background: rgba(45,36,25,0.08); color: var(--ink);
        font-size: 18px; cursor: pointer;
      ">✕</button></div>`;
      requestAnimationFrame(() => {
        m.style.opacity = '1';
        m.querySelector('.modal-card').style.transform = 'scale(1)';
      });
      document.getElementById('__xiu_modal_close').addEventListener('click', window.xiuModal.close);
      document.body.style.overflow = 'hidden';
    },
    close() {
      const m = document.getElementById('__xiu_modal');
      if (!m) return;
      m.style.opacity = '0';
      setTimeout(() => { m.remove(); document.body.style.overflow = ''; }, 250);
    }
  };

  // ---------- 通用按钮交互 ----------
  function bindCommon() {
    // 凡是带 data-toast 的按钮，点击触发 toast
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toast]');
      if (btn) {
        e.preventDefault();
        window.xiuToast(btn.getAttribute('data-toast'));
      }
    });
  }

  function init() {
    highlightNav();
    smoothAnchor();
    bindCommon();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
