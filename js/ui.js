(function () {
  const style = document.createElement('style');
  style.textContent = `
    .pilar-toast-container {
      position: fixed; top: 20px; right: 20px; z-index: 9999;
      display: flex; flex-direction: column; gap: 10px; max-width: 340px;
    }
    .pilar-toast {
      padding: 12px 16px; border-radius: 8px; color: #fff; font-size: 13px;
      font-weight: 600; font-family: inherit; line-height: 1.4;
      box-shadow: 0 10px 15px rgba(0,0,0,0.12); cursor: pointer;
      animation: pilarToastIn 200ms ease; display: flex; align-items: flex-start; gap: 8px;
    }
    .pilar-toast.success { background-color: #10B981; }
    .pilar-toast.error { background-color: #EF4444; }
    .pilar-toast.info { background-color: #374151; }
    .pilar-toast.leaving { opacity: 0; transform: translateX(20px); transition: all 200ms ease; }
    .pilar-toast > .icon { margin-top: 2px; font-size: 15px; }
    @keyframes pilarToastIn {
      from { opacity: 0; transform: translateX(20px); }
      to { opacity: 1; transform: translateX(0); }
    }
    .pilar-modal-overlay {
      position: fixed; inset: 0; background: rgba(17,24,39,0.55); z-index: 9998;
      display: none; align-items: center; justify-content: center; padding: 20px;
    }
    .pilar-modal-overlay.show { display: flex; }
    .pilar-modal {
      background: #fff; border-radius: 14px; padding: 24px; width: 100%;
      max-width: 460px; max-height: 90vh; overflow-y: auto;
      box-shadow: 0 20px 40px rgba(0,0,0,0.2); font-family: inherit;
      animation: pilarModalIn 180ms ease;
    }
    .pilar-modal:focus { outline: none; }
    @keyframes pilarModalIn {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .pilar-modal-title { font-size: 17px; font-weight: 700; color: #111827; margin-bottom: 10px; }
    .pilar-modal-body { font-size: 13px; color: #4B5563; line-height: 1.6; margin-bottom: 20px; }
    .pilar-modal-body p { margin: 0 0 8px; }
    .pilar-modal-body p:last-child { margin-bottom: 0; }
    .pilar-modal-body .form-label { margin-top: 2px; }
    .pilar-modal-body .form-input { margin-bottom: 12px; }
    .pilar-modal-body .form-input:last-child { margin-bottom: 0; }
    .pilar-modal-actions { display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap; }
    .pilar-modal-btn {
      padding: 10px 20px; border: none; border-radius: 8px; font-size: 13px;
      font-weight: 600; cursor: pointer; font-family: inherit;
    }
    .pilar-modal-btn.cancel { background: #F3F4F6; color: #374151; }
    .pilar-modal-btn.primary { background: #7B1E2B; color: #fff; }
    .pilar-modal-btn.success { background: #10B981; color: #fff; }
    .pilar-modal-btn.danger { background: #EF4444; color: #fff; }
    .pilar-doc-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
    .pilar-doc-list li {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding: 10px 12px; background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px;
      font-size: 13px; color: #374151;
    }
    .pilar-doc-list .doc-status { font-size: 11px; font-weight: 700; color: #065F46; background: #D1FAE5; padding: 3px 8px; border-radius: 999px; white-space: nowrap; }
    .pilar-notif-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
    .pilar-notif-list li { padding: 10px 12px; background: #F9FAFB; border-left: 3px solid #7B1E2B; border-radius: 6px; }
    .pilar-notif-list .notif-time { display: block; font-size: 11px; color: #9CA3AF; margin-top: 3px; }

    /* Dashboard mobile shell */
    .mobile-header { display: none; }
    .logo-icon { overflow: hidden; background-color: #fff; flex-shrink: 0; }
    .logo-icon img, .logo-mark img {
      width: 100%; height: 100%; object-fit: cover; display: block; border-radius: inherit;
    }
    .sidebar-overlay { display: none; }
    .table-responsive { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .table-responsive .data-table { min-width: 680px; }
    .table-responsive .compare-table { min-width: 640px; }

    @media (max-width: 768px) {
      .mobile-header {
        display: flex; align-items: center; gap: 10px;
        position: sticky; top: 0; z-index: 200; height: 56px;
        padding: 0 16px; background: #fff; border-bottom: 1px solid #E5E7EB;
      }
      .mobile-menu-btn {
        width: 40px; height: 40px; border-radius: 8px; flex-shrink: 0;
        border: 1px solid #E5E7EB; background: #fff; color: #374151;
        font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center;
      }
      .mobile-menu-btn:active { background: #F3F4F6; }
      .mobile-header-logo { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 800; color: #111827; }
      .mobile-header-logo .logo-mark {
        width: 28px; height: 28px; border-radius: 6px; background: #fff; color: #fff;
        overflow: hidden; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800;
      }
      .mobile-header-logo .logo-mark img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .sidebar-overlay {
        display: none; position: fixed; inset: 0; z-index: 250;
        background: rgba(17,24,39,0.5);
      }
      .sidebar-overlay.show { display: block; }
      .sidebar {
        display: flex !important; transform: translateX(-100%);
        transition: transform 250ms ease; z-index: 300;
        width: 260px; max-width: 85vw; box-shadow: 0 10px 30px rgba(0,0,0,0.2);
      }
      .sidebar.open { transform: translateX(0); }
      .main-content { margin-left: 0 !important; padding: 16px !important; }

      .topbar { flex-wrap: wrap; align-items: flex-start; gap: 12px; margin-bottom: 18px; }
      .topbar-title { font-size: 20px; line-height: 1.25; }
      .topbar-actions { flex-wrap: wrap; gap: 8px; }
      .topbar-actions .btn-primary { flex: 1 1 100%; width: 100%; padding: 10px 16px; }
      .card { padding: 16px; }
      .form-grid-2 { grid-template-columns: 1fr !important; }
      .stats-grid { gap: 12px; }
      .stat-card { padding: 14px; gap: 10px; }
      .stat-icon { width: 40px; height: 40px; font-size: 18px; }
      .stat-number { font-size: 20px; }
      .content-grid { gap: 16px; }
      .bimbel-card-footer button { padding: 10px 8px; min-height: 40px; }
      .btn-xs { padding: 8px 12px; min-height: 36px; }
      .search-quick { flex-direction: column; gap: 8px; margin-bottom: 16px; }
      .search-quick input, .search-quick select, .search-quick button { width: 100%; min-width: 0; }
      .pilar-toast-container { top: 12px; left: 12px; right: 12px; max-width: none; }
      .pilar-modal-overlay { padding: 12px; }
      .pilar-modal { padding: 20px; border-radius: 12px; }
      .pilar-modal-actions { flex-direction: column-reverse; }
      .pilar-modal-actions .pilar-modal-btn { width: 100%; padding: 12px 16px; }
      .profile-avatar-card { display: flex; flex-direction: column; align-items: center; }
    }

    @media (max-width: 600px) {
      .verify-info-grid { grid-template-columns: 1fr !important; }
      .verify-actions { min-width: 0 !important; width: 100%; }
      .verify-actions button { width: 100%; }
      .report-summary-grid { grid-template-columns: 1fr !important; }
      .table-search input { min-width: 0 !important; flex: 1 1 100%; }
      .table-search select { flex: 1 1 45%; min-width: 0; }
    }

    @media (max-width: 900px) {
      .settings-grid { grid-template-columns: 1fr !important; }
    }

    @media (max-width: 420px) {
      .stats-grid { grid-template-columns: 1fr 1fr; }
      .main-content { padding: 12px !important; }
      .card { padding: 14px; }
    }
  `;
  document.head.appendChild(style);

  let toastContainer = null;
  function getToastContainer() {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'pilar-toast-container';
      document.body.appendChild(toastContainer);
    }
    return toastContainer;
  }

  window.showToast = function (message, type) {
    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `pilar-toast ${type || 'success'}`;
    const toastIcon = type === 'error' ? 'circle-x' : type === 'info' ? 'info' : 'circle-check';
    toast.innerHTML = (typeof icon === 'function' ? icon(toastIcon) : '') + `<span>${escapeHtml(message)}</span>`;
    toast.addEventListener('click', () => removeToast(toast));
    container.appendChild(toast);
    setTimeout(() => removeToast(toast), 3200);
  };

  function removeToast(toast) {
    if (!toast || !toast.parentNode) return;
    toast.classList.add('leaving');
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 200);
  }

  let activeKeyHandler = null;

  window.openDialog = function (options) {
    const opts = options || {};
    const overlay = document.createElement('div');
    overlay.className = 'pilar-modal-overlay show';
    const modal = document.createElement('div');
    modal.className = 'pilar-modal' + (opts.modalClass ? ' ' + opts.modalClass : '');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.tabIndex = -1;

    const title = document.createElement('div');
    title.className = 'pilar-modal-title';
    title.textContent = opts.title || 'Konfirmasi';
    modal.appendChild(title);

    const body = document.createElement('div');
    body.className = 'pilar-modal-body';
    if (typeof opts.body === 'string') {
      body.innerHTML = opts.body;
    } else if (opts.body instanceof Node) {
      body.appendChild(opts.body);
    } else if (opts.message) {
      body.textContent = opts.message;
    }
    modal.appendChild(body);

    const actions = document.createElement('div');
    actions.className = 'pilar-modal-actions';

    function cleanup() {
      if (activeKeyHandler) {
        document.removeEventListener('keydown', activeKeyHandler);
        activeKeyHandler = null;
      }
      overlay.remove();
    }

    function close() {
      cleanup();
      if (typeof opts.onCancel === 'function') opts.onCancel();
    }

    if (!opts.hideCancel) {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'pilar-modal-btn cancel';
      cancelBtn.textContent = opts.cancelText || 'Batal';
      cancelBtn.addEventListener('click', close);
      actions.appendChild(cancelBtn);
    }

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = `pilar-modal-btn ${opts.confirmClass || 'primary'}`;
    confirmBtn.textContent = opts.confirmText || 'Konfirmasi';
    confirmBtn.addEventListener('click', () => {
      if (typeof opts.onConfirm === 'function') {
        const result = opts.onConfirm({ overlay, body, close });
        if (result === false) return;
      }
      cleanup();
    });
    actions.appendChild(confirmBtn);
    if (opts.hideCancel) confirmBtn.dataset.autoClose = 'true';
    modal.appendChild(actions);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) close();
    });

    activeKeyHandler = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', activeKeyHandler);

    if (opts.autoFocus === false) {
      setTimeout(() => modal.focus({ preventScroll: true }), 30);
    } else {
      const firstField = modal.querySelector('input, textarea, select');
      if (firstField) setTimeout(() => firstField.focus(), 30);
      else confirmBtn.focus();
    }

    return { overlay, body, close };
  };

  window.escapeHtml = function (value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  window.toggleSidebar = function () {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (!sidebar) return;
    const open = sidebar.classList.toggle('open');
    if (overlay) overlay.classList.toggle('show', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };

  window.closeSidebar = function () {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('show');
    document.body.style.overflow = '';
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSidebar();
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('table.data-table, table.compare-table').forEach(table => {
      if (table.parentElement && table.parentElement.classList.contains('table-responsive')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-responsive';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });
  });
})();
