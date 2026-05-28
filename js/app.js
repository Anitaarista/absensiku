/**
 * AbsensiKu - Main Application Controller
 * SPA Navigation, Page Rendering, Event Handlers
 */

const App = (() => {
  const ITEMS_PER_PAGE = 10;

  const state = {
    currentPage: 'dashboard',
    attendancePage: 1,
    editingId: null,
    deletingId: null,
    dailyStats: [],
    qrDuration: 5,
    activeQrSession: null,
  };

  // ==================== INITIALIZATION ====================
  function init() {
    initTheme();
    route();
  }

  function route() {
    if (!Auth.userExists()) {
      showSetupPage();
    } else if (!Auth.isLoggedIn()) {
      showLoginPage();
    } else if (Auth.isAdmin()) {
      showAdminApp();
    } else {
      showKaryawanApp();
    }
  }

  // ==================== THEME ====================
  function initTheme() {
    const saved = localStorage.getItem('absensi-theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('absensi-theme', next);
    updateThemeLabels();
    // Redraw chart if visible
    if (state.dailyStats.length && Auth.isAdmin() && state.currentPage === 'dashboard') {
      Charts.renderAttendanceChart('attendanceChart', 'chartContainer', state.dailyStats);
    }
  }

  function updateThemeLabels() {
    const theme = document.documentElement.getAttribute('data-theme');
    document.querySelectorAll('.theme-label').forEach(el => {
      el.textContent = theme === 'dark' ? 'Mode Terang' : 'Mode Gelap';
    });
  }

  // ==================== SETUP PAGE ====================
  function showSetupPage() {
    document.getElementById('appRoot').innerHTML = renderSetupPage();
    bindSetupEvents();
  }

  function renderSetupPage() {
    return `
      <div class="login-wrapper">
        <div class="login-card setup-card">
          <div class="login-logo">
            <svg width="56" height="56" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="var(--primary)"/>
              <path d="M10 16L14 20L22 12" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <h1>Selamat Datang di AbsensiKu</h1>
            <p>Buat akun admin untuk memulai</p>
          </div>
          <div id="setupError" class="login-error"></div>
          <form id="setupForm" class="login-form">
            <div class="form-group">
              <label for="setupNama">Nama Lengkap</label>
              <input type="text" id="setupNama" class="input" placeholder="Masukkan nama lengkap" required>
            </div>
            <div class="form-group">
              <label for="setupUsername">Username</label>
              <input type="text" id="setupUsername" class="input" placeholder="Username untuk login" required>
            </div>
            <div class="form-group">
              <label for="setupPassword">Password</label>
              <input type="password" id="setupPassword" class="input" placeholder="Minimal 6 karakter" required minlength="6">
            </div>
            <div class="form-group">
              <label for="setupPassword2">Konfirmasi Password</label>
              <input type="password" id="setupPassword2" class="input" placeholder="Ulangi password" required minlength="6">
            </div>
            <button type="submit" class="btn btn-primary btn-lg login-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              Buat Akun Admin
            </button>
          </form>
        </div>
      </div>
    `;
  }

  function bindSetupEvents() {
    document.getElementById('setupForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nama = document.getElementById('setupNama').value.trim();
      const username = document.getElementById('setupUsername').value.trim();
      const password = document.getElementById('setupPassword').value;
      const password2 = document.getElementById('setupPassword2').value;

      const errorEl = document.getElementById('setupError');

      if (!nama || !username || !password) {
        errorEl.textContent = 'Semua field wajib diisi';
        errorEl.classList.add('visible');
        return;
      }

      if (password.length < 6) {
        errorEl.textContent = 'Password minimal 6 karakter';
        errorEl.classList.add('visible');
        return;
      }

      if (password !== password2) {
        errorEl.textContent = 'Password tidak cocok';
        errorEl.classList.add('visible');
        return;
      }

      const result = await Auth.createAdmin(username, password, nama);
      if (!result.success) {
        errorEl.textContent = result.error;
        errorEl.classList.add('visible');
        return;
      }

      // Auto login after setup
      await Auth.login(username, password);
      showToast('success', 'Berhasil', 'Akun admin berhasil dibuat');
      route();
    });
  }

  // ==================== LOGIN PAGE ====================
  function showLoginPage() {
    document.getElementById('appRoot').innerHTML = renderLoginPage();
    bindLoginEvents();
  }

  function renderLoginPage() {
    return `
      <div class="login-wrapper">
        <div class="login-card">
          <div class="login-logo">
            <svg width="56" height="56" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="var(--primary)"/>
              <path d="M10 16L14 20L22 12" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <h1>AbsensiKu</h1>
            <p>Sistem Absensi Karyawan</p>
          </div>
          <div id="loginError" class="login-error"></div>
          <form id="loginForm" class="login-form">
            <div class="form-group">
              <label for="loginUsername">Username</label>
              <input type="text" id="loginUsername" class="input" placeholder="Masukkan username" required>
            </div>
            <div class="form-group">
              <label for="loginPassword">Password</label>
              <input type="password" id="loginPassword" class="input" placeholder="Masukkan password" required>
            </div>
            <button type="submit" class="btn btn-primary btn-lg login-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
              Masuk
            </button>
          </form>
        </div>
      </div>
    `;
  }

  function bindLoginEvents() {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('loginUsername').value.trim();
      const password = document.getElementById('loginPassword').value;

      const errorEl = document.getElementById('loginError');

      if (!username || !password) {
        errorEl.textContent = 'Username dan password wajib diisi';
        errorEl.classList.add('visible');
        return;
      }

      const result = await Auth.login(username, password);
      if (!result.success) {
        errorEl.textContent = result.error;
        errorEl.classList.add('visible');
        return;
      }

      showToast('success', 'Selamat Datang', `Halo, ${result.session.nama}!`);
      route();
    });
  }

  // ==================== ADMIN APP ====================
  function showAdminApp() {
    const session = Auth.getCurrentSession();
    document.getElementById('appRoot').innerHTML = renderAdminLayout(session);
    bindAdminEvents();
    updateThemeLabels();
    navigateTo('dashboard');
    initCurrentDate();
  }

  function renderAdminLayout(session) {
    return `
      <div class="app-layout">
        <aside class="sidebar" id="sidebar">
          <div class="sidebar-header">
            <div class="logo">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect width="32" height="32" rx="8" fill="var(--primary-light)"/>
                <path d="M10 16L14 20L22 12" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span class="logo-text">AbsensiKu</span>
            </div>
            <button class="sidebar-close" id="sidebarClose" aria-label="Tutup menu">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <nav class="sidebar-nav">
            <div class="nav-section-title">Menu Utama</div>
            <a href="#" class="nav-item active" data-page="dashboard">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
              <span>Dashboard</span>
            </a>
            <a href="#" class="nav-item" data-page="karyawan">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
              <span>Kelola Karyawan</span>
            </a>
            <a href="#" class="nav-item" data-page="absensi">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              <span>Data Absensi</span>
            </a>
            <a href="#" class="nav-item" data-page="qrcode">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/><line x1="21" y1="14" x2="21" y2="14.01"/><line x1="21" y1="21" x2="21" y2="21.01"/><line x1="17" y1="18" x2="17" y2="18.01"/></svg>
              <span>Kode QR</span>
            </a>
            <div class="nav-section-title">Laporan</div>
            <a href="#" class="nav-item" data-page="laporan">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
              <span>Laporan</span>
            </a>
          </nav>
          <div class="sidebar-footer">
            <div class="theme-toggle" id="themeToggle" role="button" tabindex="0" aria-label="Toggle dark mode">
              <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
              <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
              <span class="theme-label">Mode Gelap</span>
            </div>
            <div class="user-info">
              <div class="user-avatar">${session.nama.charAt(0).toUpperCase()}</div>
              <div>
                <div class="user-name">${escapeHtml(session.nama)}</div>
                <div class="user-role">Admin</div>
              </div>
            </div>
            <button class="btn-logout" id="btnLogout">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              Keluar
            </button>
          </div>
        </aside>

        <div class="sidebar-overlay" id="sidebarOverlay"></div>

        <main class="main-content">
          <header class="topbar">
            <button class="hamburger" id="hamburger" aria-label="Buka menu">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div class="topbar-title" id="pageTitle">Dashboard</div>
            <div class="topbar-right">
              <span class="topbar-date" id="currentDate"></span>
            </div>
          </header>

          <section class="page active" id="page-dashboard"></section>
          <section class="page" id="page-karyawan"></section>
          <section class="page" id="page-absensi"></section>
          <section class="page" id="page-qrcode"></section>
          <section class="page" id="page-laporan"></section>
        </main>
      </div>

      <!-- Edit Attendance Modal -->
      <div class="modal-overlay" id="editModal">
        <div class="modal">
          <div class="modal-header">
            <h3>Edit Data Absensi</h3>
            <button class="modal-close" id="modalClose" aria-label="Tutup">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <form id="editForm">
              <input type="hidden" id="editId">
              <div class="form-group">
                <label for="editNama">Nama Karyawan</label>
                <input type="text" id="editNama" class="input" required>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="editTanggal">Tanggal</label>
                  <input type="date" id="editTanggal" class="input" required>
                </div>
                <div class="form-group">
                  <label for="editWaktu">Waktu</label>
                  <input type="time" id="editWaktu" class="input">
                </div>
              </div>
              <div class="form-group">
                <label for="editStatus">Status</label>
                <select id="editStatus" class="input" required>
                  <option value="hadir">Hadir</option>
                  <option value="izin">Izin</option>
                  <option value="sakit">Sakit</option>
                  <option value="alpha">Alpha</option>
                </select>
              </div>
              <div class="form-group">
                <label for="editKeterangan">Keterangan</label>
                <textarea id="editKeterangan" class="input" rows="2"></textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" id="btnCancelEdit">Batal</button>
            <button class="btn btn-primary" id="btnSaveEdit">Simpan Perubahan</button>
          </div>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div class="modal-overlay" id="deleteModal">
        <div class="modal modal-sm">
          <div class="modal-header">
            <h3>Konfirmasi Hapus</h3>
            <button class="modal-close" id="deleteModalClose" aria-label="Tutup">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <p>Apakah Anda yakin ingin menghapus data <strong id="deleteName"></strong>?</p>
            <p class="text-muted">Tindakan ini tidak dapat dibatalkan.</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" id="btnCancelDelete">Batal</button>
            <button class="btn btn-danger" id="btnConfirmDelete">Hapus</button>
          </div>
        </div>
      </div>

      <!-- Karyawan Modal -->
      <div class="modal-overlay" id="karyawanModal">
        <div class="modal">
          <div class="modal-header">
            <h3 id="karyawanModalTitle">Tambah Karyawan</h3>
            <button class="modal-close" id="karyawanModalClose" aria-label="Tutup">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <form id="karyawanForm">
              <input type="hidden" id="karyawanId">
              <div class="form-group">
                <label for="karyawanNama">Nama Lengkap</label>
                <input type="text" id="karyawanNama" class="input" placeholder="Masukkan nama lengkap" required>
              </div>
              <div class="form-group">
                <label for="karyawanUsername">Username</label>
                <input type="text" id="karyawanUsername" class="input" placeholder="Username untuk login" required>
              </div>
              <div class="form-group">
                <label for="karyawanPassword">Password <span id="karyawanPasswordLabel">(minimal 6 karakter)</span></label>
                <input type="password" id="karyawanPassword" class="input" placeholder="Password" minlength="6">
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" id="btnCancelKaryawan">Batal</button>
            <button class="btn btn-primary" id="btnSaveKaryawan">Simpan</button>
          </div>
        </div>
      </div>

      <div class="toast-container" id="toastContainer"></div>
    `;
  }

  function bindAdminEvents() {
    // Navigation
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(item.dataset.page);
        closeSidebar();
      });
    });

    // Hamburger
    document.getElementById('hamburger').addEventListener('click', openSidebar);
    document.getElementById('sidebarClose').addEventListener('click', closeSidebar);
    document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);

    // Theme
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // Logout
    document.getElementById('btnLogout').addEventListener('click', () => {
      Auth.logout();
      QR.stopTimer();
      showToast('success', 'Keluar', 'Anda telah keluar dari sistem');
      route();
    });

    // Edit modal
    document.getElementById('modalClose').addEventListener('click', closeEditModal);
    document.getElementById('btnCancelEdit').addEventListener('click', closeEditModal);
    document.getElementById('btnSaveEdit').addEventListener('click', saveEdit);

    // Delete modal
    document.getElementById('deleteModalClose').addEventListener('click', closeDeleteModal);
    document.getElementById('btnCancelDelete').addEventListener('click', closeDeleteModal);
    document.getElementById('btnConfirmDelete').addEventListener('click', confirmDelete);

    // Karyawan modal
    document.getElementById('karyawanModalClose').addEventListener('click', closeKaryawanModal);
    document.getElementById('btnCancelKaryawan').addEventListener('click', closeKaryawanModal);
    document.getElementById('btnSaveKaryawan').addEventListener('click', saveKaryawan);

    // Close modals on overlay click
    ['editModal', 'deleteModal', 'karyawanModal'].forEach(id => {
      document.getElementById(id).addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
          e.currentTarget.classList.remove('visible');
        }
      });
    });

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeEditModal();
        closeDeleteModal();
        closeKaryawanModal();
      }
    });
  }

  function navigateTo(page) {
    state.currentPage = page;
    QR.stopTimer();

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const activeNav = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (activeNav) activeNav.classList.add('active');

    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) pageEl.classList.add('active');

    const titles = {
      dashboard: 'Dashboard',
      karyawan: 'Kelola Karyawan',
      absensi: 'Data Absensi',
      qrcode: 'Kode QR',
      laporan: 'Laporan'
    };
    document.getElementById('pageTitle').textContent = titles[page] || 'Dashboard';

    if (page === 'dashboard') loadAdminDashboard();
    else if (page === 'karyawan') loadKaryawanPage();
    else if (page === 'absensi') loadAbsensiPage();
    else if (page === 'qrcode') loadQrPage();
    else if (page === 'laporan') loadLaporanPage();
  }

  function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('visible');
  }

  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('visible');
  }

  function initCurrentDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateEl = document.getElementById('currentDate');
    if (dateEl) dateEl.textContent = now.toLocaleDateString('id-ID', options);
  }

  // ==================== ADMIN DASHBOARD ====================
  function loadAdminDashboard() {
    const stats = Attendance.getStats();
    state.dailyStats = Attendance.getDailyStats(7);
    const todayRecords = Attendance.getToday();

    const pageEl = document.getElementById('page-dashboard');
    pageEl.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card stat-total">
          <div class="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="statTotal">0</span>
            <span class="stat-label">Total Karyawan</span>
          </div>
        </div>
        <div class="stat-card stat-hadir">
          <div class="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="statHadir">0</span>
            <span class="stat-label">Hadir</span>
          </div>
        </div>
        <div class="stat-card stat-izin">
          <div class="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><line x1="16" y1="2" x2="16" y2="8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="statIzin">0</span>
            <span class="stat-label">Izin</span>
          </div>
        </div>
        <div class="stat-card stat-sakit">
          <div class="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="statSakit">0</span>
            <span class="stat-label">Sakit</span>
          </div>
        </div>
        <div class="stat-card stat-alpha">
          <div class="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="statAlpha">0</span>
            <span class="stat-label">Alpha</span>
          </div>
        </div>
      </div>

      <div class="card chart-card">
        <div class="card-header">
          <h2>Statistik 7 Hari Terakhir</h2>
        </div>
        <div class="card-body">
          <div class="chart-container" id="chartContainer">
            <canvas id="attendanceChart"></canvas>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2>Absensi Hari Ini</h2>
        </div>
        <div class="card-body">
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Waktu</th>
                  <th>Status</th>
                  <th>Keterangan</th>
                  <th>Metode</th>
                </tr>
              </thead>
              <tbody id="recentTableBody">
                ${renderRecentRows(todayRecords)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Animate stat values
    animateValue('statTotal', stats.totalKaryawan);
    animateValue('statHadir', stats.hadir);
    animateValue('statIzin', stats.izin);
    animateValue('statSakit', stats.sakit);
    animateValue('statAlpha', stats.alpha);

    Charts.renderAttendanceChart('attendanceChart', 'chartContainer', state.dailyStats);
  }

  function animateValue(elementId, target) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const start = parseInt(el.textContent) || 0;
    const diff = target - start;
    if (diff === 0) { el.textContent = target; return; }
    const duration = 500;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(start + diff * eased);
      if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }

  function renderRecentRows(records) {
    if (!records.length) {
      return `<tr class="empty-row"><td colspan="5"><div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><p>Belum ada data absensi hari ini</p></div></td></tr>`;
    }
    return records.slice(0, 10).map(r => `
      <tr>
        <td><strong>${escapeHtml(r.nama)}</strong></td>
        <td>${r.waktu || '-'}</td>
        <td><span class="badge badge-${r.status}">${capitalize(r.status)}</span></td>
        <td>${r.keterangan || '-'}</td>
        <td><span style="font-size:var(--text-xs);color:var(--text-muted)">${r.method === 'qr' ? 'QR Code' : 'Manual'}</span></td>
      </tr>
    `).join('');
  }

  // ==================== KELOLA KARYAWAN ====================
  function loadKaryawanPage() {
    const karyawans = Auth.getKaryawanList();
    const pageEl = document.getElementById('page-karyawan');
    pageEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Daftar Karyawan</h2>
          <div class="header-actions">
            <button class="btn btn-primary" id="btnAddKaryawan">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>
              Tambah Karyawan
            </button>
          </div>
        </div>
        <div class="card-body">
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama</th>
                  <th>Username</th>
                  <th>Dibuat</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="karyawanTableBody">
                ${renderKaryawanRows(karyawans)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btnAddKaryawan').addEventListener('click', () => openKaryawanModal());
  }

  function renderKaryawanRows(karyawans) {
    if (!karyawans.length) {
      return `<tr class="empty-row"><td colspan="5"><div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><p>Belum ada data karyawan</p></div></td></tr>`;
    }
    return karyawans.map((k, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(k.nama)}</strong></td>
        <td>${escapeHtml(k.username)}</td>
        <td>${formatDate(k.createdAt.split('T')[0])}</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" title="Edit" onclick="App.editKaryawan('${k.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon btn-icon-danger" title="Hapus" onclick="App.deleteKaryawanConfirm('${k.id}', '${escapeHtml(k.nama)}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function openKaryawanModal(id) {
    const title = document.getElementById('karyawanModalTitle');
    const idField = document.getElementById('karyawanId');
    const namaField = document.getElementById('karyawanNama');
    const usernameField = document.getElementById('karyawanUsername');
    const passwordField = document.getElementById('karyawanPassword');
    const passwordLabel = document.getElementById('karyawanPasswordLabel');

    if (id) {
      const user = Auth.getUserById(id);
      if (!user) return;
      title.textContent = 'Edit Karyawan';
      idField.value = user.id;
      namaField.value = user.nama;
      usernameField.value = user.username;
      passwordField.value = '';
      passwordField.required = false;
      passwordLabel.textContent = '(kosongkan jika tidak diubah)';
    } else {
      title.textContent = 'Tambah Karyawan';
      idField.value = '';
      namaField.value = '';
      usernameField.value = '';
      passwordField.value = '';
      passwordField.required = true;
      passwordLabel.textContent = '(minimal 6 karakter)';
    }

    document.getElementById('karyawanModal').classList.add('visible');
  }

  function closeKaryawanModal() {
    document.getElementById('karyawanModal').classList.remove('visible');
  }

  async function saveKaryawan() {
    const id = document.getElementById('karyawanId').value;
    const nama = document.getElementById('karyawanNama').value.trim();
    const username = document.getElementById('karyawanUsername').value.trim();
    const password = document.getElementById('karyawanPassword').value;

    if (!nama || !username) {
      showToast('error', 'Validasi Gagal', 'Nama dan username wajib diisi');
      return;
    }

    if (id) {
      // Edit
      const data = { nama, username };
      if (password) {
        if (password.length < 6) {
          showToast('error', 'Validasi Gagal', 'Password minimal 6 karakter');
          return;
        }
        data.password = password;
      }
      const result = Auth.updateKaryawan(id, data);
      if (result.success) {
        showToast('success', 'Berhasil', 'Data karyawan berhasil diperbarui');
        closeKaryawanModal();
        loadKaryawanPage();
      } else {
        showToast('error', 'Gagal', result.error);
      }
    } else {
      // Create
      if (!password || password.length < 6) {
        showToast('error', 'Validasi Gagal', 'Password minimal 6 karakter');
        return;
      }
      const result = await Auth.createKaryawan(username, password, nama);
      if (result.success) {
        showToast('success', 'Berhasil', `Karyawan ${nama} berhasil ditambahkan`);
        closeKaryawanModal();
        loadKaryawanPage();
      } else {
        showToast('error', 'Gagal', result.error);
      }
    }
  }

  function editKaryawan(id) {
    openKaryawanModal(id);
  }

  let deletingKaryawanId = null;
  function deleteKaryawanConfirm(id, nama) {
    deletingKaryawanId = id;
    // Reuse delete modal
    document.getElementById('deleteName').textContent = `karyawan ${nama}`;
    document.getElementById('deleteModal').classList.add('visible');

    // Override the confirm handler temporarily
    const btn = document.getElementById('btnConfirmDelete');
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => {
      const result = Auth.deleteKaryawan(deletingKaryawanId);
      if (result.success) {
        showToast('success', 'Berhasil', 'Karyawan berhasil dihapus');
        closeDeleteModal();
        loadKaryawanPage();
      } else {
        showToast('error', 'Gagal', result.error);
      }
    });
  }

  // ==================== DATA ABSENSI (ADMIN) ====================
  function loadAbsensiPage() {
    state.attendancePage = 1;
    const pageEl = document.getElementById('page-absensi');

    pageEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Data Absensi</h2>
          <div class="header-actions">
            <button class="btn btn-primary" id="btnAddAbsensi">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>
              Tambah Manual
            </button>
            <button class="btn btn-outline" id="btnExportCsv">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export CSV
            </button>
          </div>
        </div>
        <div class="card-body">
          <div class="filters">
            <div class="filter-group">
              <label for="filterSearch">Cari Nama</label>
              <input type="text" id="filterSearch" class="input" placeholder="Cari nama karyawan...">
            </div>
            <div class="filter-group">
              <label for="filterDate">Tanggal</label>
              <input type="date" id="filterDate" class="input">
            </div>
            <div class="filter-group">
              <label for="filterStatus">Status</label>
              <select id="filterStatus" class="input">
                <option value="">Semua Status</option>
                <option value="hadir">Hadir</option>
                <option value="izin">Izin</option>
                <option value="sakit">Sakit</option>
                <option value="alpha">Alpha</option>
              </select>
            </div>
            <div class="filter-group filter-actions">
              <button class="btn btn-primary" id="btnFilter">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                Filter
              </button>
              <button class="btn btn-ghost" id="btnResetFilter">Reset</button>
            </div>
          </div>

          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama</th>
                  <th>Tanggal</th>
                  <th>Waktu</th>
                  <th>Status</th>
                  <th>Keterangan</th>
                  <th>Metode</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="attendanceTableBody"></tbody>
            </table>
          </div>

          <div class="pagination" id="pagination">
            <span class="pagination-info" id="paginationInfo">Menampilkan 0 dari 0 data</span>
            <div class="pagination-controls" id="paginationControls"></div>
          </div>
        </div>
      </div>

      <!-- Add Attendance Modal -->
      <div class="modal-overlay" id="addAbsensiModal">
        <div class="modal">
          <div class="modal-header">
            <h3>Tambah Absensi Manual</h3>
            <button class="modal-close" id="addAbsensiModalClose" aria-label="Tutup">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <form id="addAbsensiForm">
              <div class="form-group">
                <label for="addNama">Nama Karyawan <span class="required">*</span></label>
                <select id="addNama" class="input" required>
                  <option value="">Pilih Karyawan</option>
                  ${Auth.getKaryawanList().map(k => `<option value="${escapeHtml(k.nama)}" data-userid="${k.id}">${escapeHtml(k.nama)}</option>`).join('')}
                </select>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="addTanggal">Tanggal <span class="required">*</span></label>
                  <input type="date" id="addTanggal" class="input" required value="${getTodayStr()}">
                </div>
                <div class="form-group">
                  <label for="addWaktu">Waktu</label>
                  <input type="time" id="addWaktu" class="input" value="${new Date().toTimeString().slice(0, 5)}">
                </div>
              </div>
              <div class="form-group">
                <label for="addStatus">Status <span class="required">*</span></label>
                <select id="addStatus" class="input" required>
                  <option value="">Pilih Status</option>
                  <option value="hadir">Hadir</option>
                  <option value="izin">Izin</option>
                  <option value="sakit">Sakit</option>
                  <option value="alpha">Alpha</option>
                </select>
              </div>
              <div class="form-group">
                <label for="addKeterangan">Keterangan</label>
                <textarea id="addKeterangan" class="input" rows="2" placeholder="Keterangan tambahan (opsional)"></textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" id="btnCancelAddAbsensi">Batal</button>
            <button class="btn btn-primary" id="btnSaveAddAbsensi">Simpan</button>
          </div>
        </div>
      </div>
    `;

    renderAbsensiTable();

    // Event handlers
    document.getElementById('btnFilter').addEventListener('click', () => {
      state.attendancePage = 1;
      renderAbsensiTable();
    });
    document.getElementById('btnResetFilter').addEventListener('click', () => {
      document.getElementById('filterSearch').value = '';
      document.getElementById('filterDate').value = '';
      document.getElementById('filterStatus').value = '';
      state.attendancePage = 1;
      renderAbsensiTable();
    });
    document.getElementById('filterSearch').addEventListener('keyup', (e) => {
      if (e.key === 'Enter') {
        state.attendancePage = 1;
        renderAbsensiTable();
      }
    });
    document.getElementById('btnExportCsv').addEventListener('click', exportAbsensiCsv);

    // Add absensi modal
    document.getElementById('btnAddAbsensi').addEventListener('click', () => {
      document.getElementById('addAbsensiModal').classList.add('visible');
    });
    document.getElementById('addAbsensiModalClose').addEventListener('click', () => {
      document.getElementById('addAbsensiModal').classList.remove('visible');
    });
    document.getElementById('btnCancelAddAbsensi').addEventListener('click', () => {
      document.getElementById('addAbsensiModal').classList.remove('visible');
    });
    document.getElementById('addAbsensiModal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) e.currentTarget.classList.remove('visible');
    });
    document.getElementById('btnSaveAddAbsensi').addEventListener('click', addAbsensiManual);
  }

  function renderAbsensiTable() {
    const search = document.getElementById('filterSearch')?.value?.trim() || '';
    const date = document.getElementById('filterDate')?.value || '';
    const status = document.getElementById('filterStatus')?.value || '';

    const allData = Attendance.filter({ search, date, status });
    const total = allData.length;
    const totalPages = Math.ceil(total / ITEMS_PER_PAGE) || 1;
    const page = Math.min(state.attendancePage, totalPages);
    const start = (page - 1) * ITEMS_PER_PAGE;
    const pageData = allData.slice(start, start + ITEMS_PER_PAGE);

    const tbody = document.getElementById('attendanceTableBody');
    if (!tbody) return;

    if (!pageData.length) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="8"><div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg><p>Tidak ada data yang cocok dengan filter</p></div></td></tr>`;
    } else {
      tbody.innerHTML = pageData.map((r, i) => `
        <tr>
          <td>${start + i + 1}</td>
          <td><strong>${escapeHtml(r.nama)}</strong></td>
          <td>${formatDate(r.tanggal)}</td>
          <td>${r.waktu || '-'}</td>
          <td><span class="badge badge-${r.status}">${capitalize(r.status)}</span></td>
          <td>${r.keterangan || '-'}</td>
          <td><span style="font-size:var(--text-xs);color:var(--text-muted)">${r.method === 'qr' ? 'QR Code' : 'Manual'}</span></td>
          <td>
            <div class="action-btns">
              <button class="btn-icon" title="Edit" onclick="App.openEditModal('${r.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button class="btn-icon btn-icon-danger" title="Hapus" onclick="App.openDeleteModal('${r.id}', '${escapeHtml(r.nama)}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }

    // Pagination
    const startItem = total ? start + 1 : 0;
    const endItem = Math.min(start + ITEMS_PER_PAGE, total);
    document.getElementById('paginationInfo').textContent =
      total ? `Menampilkan ${startItem}-${endItem} dari ${total} data` : 'Tidak ada data';

    const controls = document.getElementById('paginationControls');
    let html = `<button class="page-btn" onclick="App.goToPage(${page - 1})" ${page <= 1 ? 'disabled' : ''}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
    </button>`;

    const maxVisible = 5;
    let startPage = Math.max(1, page - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    if (endPage - startPage < maxVisible - 1) startPage = Math.max(1, endPage - maxVisible + 1);

    for (let i = startPage; i <= endPage; i++) {
      html += `<button class="page-btn ${i === page ? 'active' : ''}" onclick="App.goToPage(${i})">${i}</button>`;
    }

    html += `<button class="page-btn" onclick="App.goToPage(${page + 1})" ${page >= totalPages ? 'disabled' : ''}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
    </button>`;

    controls.innerHTML = html;
  }

  function goToPage(page) {
    state.attendancePage = page;
    renderAbsensiTable();
  }

  function addAbsensiManual() {
    const selectEl = document.getElementById('addNama');
    const nama = selectEl.value;
    const userId = selectEl.options[selectEl.selectedIndex]?.dataset.userid || null;
    const tanggal = document.getElementById('addTanggal').value;
    const waktu = document.getElementById('addWaktu').value;
    const status = document.getElementById('addStatus').value;
    const keterangan = document.getElementById('addKeterangan').value.trim();

    if (!nama || !tanggal || !status) {
      showToast('error', 'Validasi Gagal', 'Nama, tanggal, dan status wajib diisi');
      return;
    }

    Attendance.create({ nama, userId, tanggal, waktu, status, keterangan, method: 'manual' });
    showToast('success', 'Berhasil', `Absensi ${nama} berhasil ditambahkan`);
    document.getElementById('addAbsensiModal').classList.remove('visible');
    renderAbsensiTable();
  }

  function exportAbsensiCsv() {
    const search = document.getElementById('filterSearch')?.value?.trim() || '';
    const date = document.getElementById('filterDate')?.value || '';
    const status = document.getElementById('filterStatus')?.value || '';

    const csv = Attendance.exportCsv({ search, date, status });
    if (!csv) {
      showToast('warning', 'Peringatan', 'Tidak ada data untuk di-export');
      return;
    }

    Attendance.downloadCsv(csv, `absensi_${getTodayStr()}.csv`);
    showToast('success', 'Export Berhasil', 'File CSV berhasil diunduh');
  }

  // ==================== QR CODE PAGE (ADMIN) ====================
  function loadQrPage() {
    const sessions = QR.getActiveSessions();
    const pageEl = document.getElementById('page-qrcode');

    pageEl.innerHTML = `
      <div class="qr-section">
        <div class="card">
          <div class="card-header">
            <h2>Buat Kode QR</h2>
          </div>
          <div class="card-body qr-generate-card">
            <div>
              <p style="margin-bottom: var(--space-3); font-size: var(--text-sm); color: var(--text-secondary);">Durasi sesi absensi:</p>
              <div class="qr-duration-select">
                <button class="duration-option ${state.qrDuration === 3 ? 'active' : ''}" data-duration="3">3 menit</button>
                <button class="duration-option ${state.qrDuration === 5 ? 'active' : ''}" data-duration="5">5 menit</button>
                <button class="duration-option ${state.qrDuration === 10 ? 'active' : ''}" data-duration="10">10 menit</button>
                <button class="duration-option ${state.qrDuration === 15 ? 'active' : ''}" data-duration="15">15 menit</button>
                <button class="duration-option ${state.qrDuration === 30 ? 'active' : ''}" data-duration="30">30 menit</button>
              </div>
            </div>

            <div class="qr-display-area" id="qrDisplayArea">
              <div class="empty-state">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/></svg>
                <p>Klik tombol untuk membuat kode QR</p>
              </div>
            </div>

            <div class="qr-timer" id="qrTimer" style="display:none;">
              <span id="qrTimerValue">00:00</span>
              <div class="qr-timer-label">waktu tersisa</div>
            </div>

            <button class="btn btn-cta btn-lg" id="btnGenerateQr">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/></svg>
              Generate Kode QR
            </button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>Riwayat Sesi QR</h2>
          </div>
          <div class="card-body">
            <div class="qr-sessions-list" id="qrSessionsList">
              ${renderQrSessions(sessions)}
            </div>
          </div>
        </div>
      </div>
    `;

    // Duration select
    document.querySelectorAll('.duration-option').forEach(btn => {
      btn.addEventListener('click', () => {
        state.qrDuration = parseInt(btn.dataset.duration);
        document.querySelectorAll('.duration-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    // Generate QR
    document.getElementById('btnGenerateQr').addEventListener('click', generateQrCode);
  }

  function renderQrSessions(sessions) {
    if (!sessions.length) {
      return '<div class="empty-state" style="padding: var(--space-8)"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg><p>Belum ada sesi QR</p></div>';
    }

    return sessions.slice(0, 20).map(s => `
      <div class="qr-session-item">
        <div class="session-info">
          <strong>${s.createdByName}</strong>
          <span class="session-time">${formatDateTime(s.createdAt)} - ${s.durationMinutes} menit</span>
          <span class="session-scans">${s.scannedBy.length} orang scan</span>
        </div>
        <div style="display:flex;align-items:center;gap:var(--space-2)">
          <span class="badge ${s.active ? 'badge-active' : 'badge-expired'}">${s.active ? 'Aktif' : 'Kedaluwarsa'}</span>
          <button class="btn-icon btn-icon-danger" title="Hapus" onclick="App.deleteQrSession('${s.id}')">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
          </button>
        </div>
      </div>
    `).join('');
  }

  function generateQrCode() {
    QR.stopTimer();

    const session = QR.createSession(state.qrDuration);
    state.activeQrSession = session;

    const displayArea = document.getElementById('qrDisplayArea');
    displayArea.classList.add('has-qr');
    displayArea.innerHTML = '<div id="qrCodeContainer"></div>';

    QR.renderQRCode(session.token, 'qrCodeContainer');

    // Show timer
    const timerEl = document.getElementById('qrTimer');
    timerEl.style.display = 'block';

    QR.startTimer(session, 'qrTimerValue', () => {
      // On expired
      displayArea.classList.remove('has-qr');
      displayArea.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          <p style="color:var(--danger)">Kode QR sudah kedaluwarsa</p>
        </div>
      `;
      showToast('warning', 'Kedaluwarsa', 'Sesi QR sudah berakhir');
      // Refresh sessions list
      const sessionsList = document.getElementById('qrSessionsList');
      if (sessionsList) sessionsList.innerHTML = renderQrSessions(QR.getActiveSessions());
    });

    showToast('success', 'QR Dibuat', `Kode QR valid selama ${state.qrDuration} menit`);

    // Refresh sessions list
    const sessionsList = document.getElementById('qrSessionsList');
    if (sessionsList) sessionsList.innerHTML = renderQrSessions(QR.getActiveSessions());
  }

  function deleteQrSession(id) {
    QR.deleteSession(id);
    const sessionsList = document.getElementById('qrSessionsList');
    if (sessionsList) sessionsList.innerHTML = renderQrSessions(QR.getActiveSessions());
    showToast('success', 'Berhasil', 'Sesi QR berhasil dihapus');
  }

  // ==================== LAPORAN PAGE ====================
  function loadLaporanPage() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);

    const pageEl = document.getElementById('page-laporan');
    pageEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Laporan Absensi</h2>
          <div class="header-actions">
            <button class="btn btn-outline" id="btnExportReport">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export CSV
            </button>
          </div>
        </div>
        <div class="card-body">
          <div class="filters">
            <div class="filter-group">
              <label for="reportStart">Dari Tanggal</label>
              <input type="date" id="reportStart" class="input" value="${start.toISOString().split('T')[0]}">
            </div>
            <div class="filter-group">
              <label for="reportEnd">Sampai Tanggal</label>
              <input type="date" id="reportEnd" class="input" value="${getTodayStr()}">
            </div>
            <div class="filter-group filter-actions">
              <button class="btn btn-primary" id="btnGenerateReport">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                Buat Laporan
              </button>
            </div>
          </div>

          <div class="report-summary" id="reportSummary" style="display:none;">
            <h3>Ringkasan Laporan</h3>
            <div class="report-stats" id="reportStats"></div>
          </div>

          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Hadir</th>
                  <th>Izin</th>
                  <th>Sakit</th>
                  <th>Alpha</th>
                  <th>Total</th>
                  <th>% Kehadiran</th>
                </tr>
              </thead>
              <tbody id="reportTableBody">
                <tr class="empty-row"><td colspan="7"><div class="empty-state"><p>Klik "Buat Laporan" untuk melihat data</p></div></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btnGenerateReport').addEventListener('click', generateReport);
    document.getElementById('btnExportReport').addEventListener('click', exportReport);
  }

  function generateReport() {
    const startDate = document.getElementById('reportStart').value;
    const endDate = document.getElementById('reportEnd').value;

    if (!startDate || !endDate) {
      showToast('warning', 'Peringatan', 'Pilih rentang tanggal terlebih dahulu');
      return;
    }

    const data = Attendance.filter({ startDate, endDate });
    const stats = Attendance.getStats({ startDate, endDate });

    // Render summary
    const summaryEl = document.getElementById('reportSummary');
    summaryEl.style.display = 'block';
    document.getElementById('reportStats').innerHTML = `
      <div class="report-stat-item">
        <div class="report-stat-value">${stats.totalKaryawan}</div>
        <div class="report-stat-label">Karyawan</div>
      </div>
      <div class="report-stat-item">
        <div class="report-stat-value" style="color: var(--success)">${stats.hadir}</div>
        <div class="report-stat-label">Hadir</div>
      </div>
      <div class="report-stat-item">
        <div class="report-stat-value" style="color: var(--warning)">${stats.izin}</div>
        <div class="report-stat-label">Izin</div>
      </div>
      <div class="report-stat-item">
        <div class="report-stat-value" style="color: var(--info)">${stats.sakit}</div>
        <div class="report-stat-label">Sakit</div>
      </div>
      <div class="report-stat-item">
        <div class="report-stat-value" style="color: var(--danger)">${stats.alpha}</div>
        <div class="report-stat-label">Alpha</div>
      </div>
    `;

    // Render report table
    const tbody = document.getElementById('reportTableBody');
    if (!data.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="7"><div class="empty-state"><p>Tidak ada data dalam rentang tanggal ini</p></div></td></tr>';
      return;
    }

    const employeeMap = {};
    data.forEach(r => {
      if (!employeeMap[r.nama]) employeeMap[r.nama] = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
      employeeMap[r.nama][r.status]++;
    });

    const entries = Object.entries(employeeMap).sort((a, b) => a[0].localeCompare(b[0]));

    tbody.innerHTML = entries.map(([nama, counts]) => {
      const total = counts.hadir + counts.izin + counts.sakit + counts.alpha;
      const pct = total ? Math.round((counts.hadir / total) * 100) : 0;
      const pctColor = pct >= 80 ? 'var(--success)' : pct >= 60 ? 'var(--warning)' : 'var(--danger)';
      return `
        <tr>
          <td><strong>${escapeHtml(nama)}</strong></td>
          <td><span style="color:var(--success);font-weight:600">${counts.hadir}</span></td>
          <td><span style="color:var(--warning);font-weight:600">${counts.izin}</span></td>
          <td><span style="color:var(--info);font-weight:600">${counts.sakit}</span></td>
          <td><span style="color:var(--danger);font-weight:600">${counts.alpha}</span></td>
          <td>${total}</td>
          <td>
            <div class="pct-bar-wrapper">
              <div class="pct-bar"><div class="pct-bar-fill" style="width:${pct}%;background:${pctColor}"></div></div>
              <span class="pct-value" style="color:${pctColor}">${pct}%</span>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function exportReport() {
    const startDate = document.getElementById('reportStart').value;
    const endDate = document.getElementById('reportEnd').value;

    if (!startDate || !endDate) {
      showToast('warning', 'Peringatan', 'Pilih rentang tanggal terlebih dahulu');
      return;
    }

    const csv = Attendance.exportReportCsv({ startDate, endDate });
    if (!csv) {
      showToast('warning', 'Peringatan', 'Tidak ada data untuk di-export');
      return;
    }

    Attendance.downloadCsv(csv, `laporan_${startDate}_${endDate}.csv`);
    showToast('success', 'Export Berhasil', 'File CSV laporan berhasil diunduh');
  }

  // ==================== EDIT/DELETE ATTENDANCE ====================
  function openEditModal(id) {
    state.editingId = id;
    const record = Attendance.getById(id);
    if (!record) return;

    document.getElementById('editId').value = record.id;
    document.getElementById('editNama').value = record.nama;
    document.getElementById('editTanggal').value = record.tanggal;
    document.getElementById('editWaktu').value = record.waktu || '';
    document.getElementById('editStatus').value = record.status;
    document.getElementById('editKeterangan').value = record.keterangan || '';

    document.getElementById('editModal').classList.add('visible');
  }

  function closeEditModal() {
    document.getElementById('editModal').classList.remove('visible');
    state.editingId = null;
  }

  function saveEdit() {
    const id = state.editingId;
    if (!id) return;

    const updates = {
      nama: document.getElementById('editNama').value.trim(),
      tanggal: document.getElementById('editTanggal').value,
      waktu: document.getElementById('editWaktu').value,
      status: document.getElementById('editStatus').value,
      keterangan: document.getElementById('editKeterangan').value.trim(),
    };

    const result = Attendance.update(id, updates);
    if (result) {
      showToast('success', 'Berhasil', 'Data absensi berhasil diperbarui');
      closeEditModal();
      if (state.currentPage === 'absensi') renderAbsensiTable();
      else if (state.currentPage === 'dashboard') loadAdminDashboard();
    }
  }

  function openDeleteModal(id, nama) {
    state.deletingId = id;
    document.getElementById('deleteName').textContent = `absensi ${nama}`;
    document.getElementById('deleteModal').classList.add('visible');

    // Reset the confirm button handler
    const btn = document.getElementById('btnConfirmDelete');
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => {
      Attendance.remove(state.deletingId);
      showToast('success', 'Berhasil', 'Data absensi berhasil dihapus');
      closeDeleteModal();
      if (state.currentPage === 'absensi') renderAbsensiTable();
      else if (state.currentPage === 'dashboard') loadAdminDashboard();
    });
  }

  function confirmDelete() {
    const id = state.deletingId;
    if (!id) return;
    Attendance.remove(id);
    showToast('success', 'Berhasil', 'Data absensi berhasil dihapus');
    closeDeleteModal();
    if (state.currentPage === 'absensi') renderAbsensiTable();
    else if (state.currentPage === 'dashboard') loadAdminDashboard();
  }

  function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('visible');
    state.deletingId = null;
  }

  // ==================== KARYAWAN APP ====================
  function showKaryawanApp() {
    const session = Auth.getCurrentSession();
    document.getElementById('appRoot').innerHTML = renderKaryawanLayout(session);
    bindKaryawanEvents();
    updateThemeLabels();
    navigateKaryawanTo('scan');
    initCurrentDate();
  }

  function renderKaryawanLayout(session) {
    return `
      <div class="app-layout">
        <aside class="sidebar" id="sidebar">
          <div class="sidebar-header">
            <div class="logo">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect width="32" height="32" rx="8" fill="var(--primary-light)"/>
                <path d="M10 16L14 20L22 12" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span class="logo-text">AbsensiKu</span>
            </div>
            <button class="sidebar-close" id="sidebarClose" aria-label="Tutup menu">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <nav class="sidebar-nav">
            <div class="nav-section-title">Menu</div>
            <a href="#" class="nav-item active" data-kpage="scan">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/></svg>
              <span>Scan QR</span>
            </a>
            <a href="#" class="nav-item" data-kpage="riwayat">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span>Riwayat Absensi</span>
            </a>
            <a href="#" class="nav-item" data-kpage="profil">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <span>Profil</span>
            </a>
          </nav>
          <div class="sidebar-footer">
            <div class="theme-toggle" id="themeToggle" role="button" tabindex="0" aria-label="Toggle dark mode">
              <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
              <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
              <span class="theme-label">Mode Gelap</span>
            </div>
            <div class="user-info">
              <div class="user-avatar">${session.nama.charAt(0).toUpperCase()}</div>
              <div>
                <div class="user-name">${escapeHtml(session.nama)}</div>
                <div class="user-role">Karyawan</div>
              </div>
            </div>
            <button class="btn-logout" id="btnLogout">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              Keluar
            </button>
          </div>
        </aside>

        <div class="sidebar-overlay" id="sidebarOverlay"></div>

        <main class="main-content">
          <header class="topbar">
            <button class="hamburger" id="hamburger" aria-label="Buka menu">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div class="topbar-title" id="kPageTitle">Scan QR</div>
            <div class="topbar-right">
              <span class="topbar-date" id="currentDate"></span>
            </div>
          </header>

          <section class="page active" id="kpage-scan"></section>
          <section class="page" id="kpage-riwayat"></section>
          <section class="page" id="kpage-profil"></section>
        </main>
      </div>

      <div class="toast-container" id="toastContainer"></div>
    `;
  }

  function bindKaryawanEvents() {
    // Navigation
    document.querySelectorAll('.nav-item[data-kpage]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        navigateKaryawanTo(item.dataset.kpage);
        closeSidebar();
      });
    });

    // Hamburger
    document.getElementById('hamburger').addEventListener('click', openSidebar);
    document.getElementById('sidebarClose').addEventListener('click', closeSidebar);
    document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);

    // Theme
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // Logout
    document.getElementById('btnLogout').addEventListener('click', () => {
      Auth.logout();
      QR.stopScanner();
      showToast('success', 'Keluar', 'Anda telah keluar dari sistem');
      route();
    });
  }

  function navigateKaryawanTo(page) {
    QR.stopScanner();

    document.querySelectorAll('.nav-item[data-kpage]').forEach(n => n.classList.remove('active'));
    const activeNav = document.querySelector(`.nav-item[data-kpage="${page}"]`);
    if (activeNav) activeNav.classList.add('active');

    document.querySelectorAll('[id^="kpage-"]').forEach(p => p.classList.remove('active'));
    const pageEl = document.getElementById(`kpage-${page}`);
    if (pageEl) pageEl.classList.add('active');

    const titles = { scan: 'Scan QR', riwayat: 'Riwayat Absensi', profil: 'Profil' };
    document.getElementById('kPageTitle').textContent = titles[page] || 'Scan QR';

    if (page === 'scan') loadScanPage();
    else if (page === 'riwayat') loadRiwayatPage();
    else if (page === 'profil') loadProfilPage();
  }

  // ==================== SCAN QR PAGE ====================
  function loadScanPage() {
    const session = Auth.getCurrentSession();
    const todayRecords = Attendance.getTodayByUser(session.userId);
    const todayStatus = todayRecords.length > 0 ? todayRecords[0].status : null;

    const pageEl = document.getElementById('kpage-scan');
    pageEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Absensi via QR Code</h2>
        </div>
        <div class="card-body scanner-section">
          ${todayStatus ? `
            <div class="scanner-result">
              <div class="scanner-success">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                <h3>Anda sudah absen hari ini</h3>
                <p>Status: <span class="badge badge-${todayStatus}">${capitalize(todayStatus)}</span> pada ${todayRecords[0].waktu || '-'} via ${todayRecords[0].method === 'qr' ? 'QR Code' : 'Manual'}</p>
              </div>
            </div>
          ` : `
            <p style="margin-bottom: var(--space-6); color: var(--text-secondary);">Arahkan kamera ke kode QR yang ditampilkan oleh admin</p>
            <div class="scanner-area" id="scannerArea">
              <div id="qr-reader"></div>
            </div>
            <div id="scanResult"></div>
            <button class="btn btn-primary btn-lg mt-6" id="btnStartScan" style="margin-top: var(--space-6)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/></svg>
              Mulai Scan
            </button>
          `}
        </div>
      </div>
    `;

    const startBtn = document.getElementById('btnStartScan');
    if (startBtn) {
      startBtn.addEventListener('click', startQrScan);
    }
  }

  function startQrScan() {
    const session = Auth.getCurrentSession();
    const resultArea = document.getElementById('scanResult');
    const scanBtn = document.getElementById('btnStartScan');
    const scannerArea = document.getElementById('scannerArea');

    if (scanBtn) {
      scanBtn.disabled = true;
      scanBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="animate-spin"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg> Memulai kamera...';
    }

    QR.startScanner(
      'qr-reader',
      (decodedText) => {
        // QR scanned successfully
        handleQrScan(decodedText, session);
      },
      (error) => {
        if (resultArea) {
          resultArea.innerHTML = `
            <div class="scanner-result">
              <div class="scanner-error">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <h3>Gagal Mengakses Kamera</h3>
                <p>Pastikan browser memiliki izin untuk mengakses kamera. Coba gunakan browser Chrome atau Firefox.</p>
                <p style="font-size: var(--text-xs); color: var(--text-muted); margin-top: var(--space-2);">Error: ${error.message || error}</p>
              </div>
            </div>
          `;
        }
        if (scanBtn) {
          scanBtn.disabled = false;
          scanBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/></svg> Coba Lagi';
        }
      }
    );

    if (scanBtn) {
      scanBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/></svg> Scanning...';
    }
  }

  function handleQrScan(token, session) {
    const resultArea = document.getElementById('scanResult');
    const scannerArea = document.getElementById('scannerArea');

    // Validate the token against stored sessions
    const scanResult = QR.recordScan(token, session.userId, session.nama);

    if (scanResult.success) {
      // Record attendance
      const now = new Date();
      const waktu = now.toTimeString().slice(0, 5);

      Attendance.create({
        nama: session.nama,
        userId: session.userId,
        tanggal: getTodayStr(),
        waktu: waktu,
        status: 'hadir',
        keterangan: 'Absensi via QR Code',
        method: 'qr'
      });

      if (resultArea) {
        resultArea.innerHTML = `
          <div class="scanner-result">
            <div class="scanner-success">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <h3>Absensi Berhasil!</h3>
              <p>Anda tercatat hadir pada ${waktu}</p>
              <p style="font-size: var(--text-xs); color: var(--text-muted);">Sesi QR oleh ${scanResult.session.createdByName}</p>
            </div>
          </div>
        `;
      }

      if (scannerArea) scannerArea.style.display = 'none';

      showToast('success', 'Absensi Berhasil', `Hadir pada ${waktu}`);
    } else if (scanResult.alreadyScanned) {
      if (resultArea) {
        resultArea.innerHTML = `
          <div class="scanner-result">
            <div class="scanner-error" style="color: var(--warning)">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <h3 style="color: var(--warning)">Sudah Tercatat</h3>
              <p>Anda sudah melakukan absensi untuk sesi ini</p>
            </div>
          </div>
        `;
      }
      showToast('warning', 'Sudah Absen', 'Anda sudah tercatat pada sesi ini');
    } else {
      if (resultArea) {
        resultArea.innerHTML = `
          <div class="scanner-result">
            <div class="scanner-error">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              <h3>Gagal</h3>
              <p>${scanResult.error}</p>
            </div>
          </div>
        `;
      }
      showToast('error', 'Gagal', scanResult.error);
    }

    // Update scan button
    const scanBtn = document.getElementById('btnStartScan');
    if (scanBtn) {
      scanBtn.disabled = false;
      scanBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/></svg> Scan Lagi';
    }
  }

  // ==================== RIWAYAT ABSENSI ====================
  function loadRiwayatPage() {
    const session = Auth.getCurrentSession();
    const records = Attendance.filter({ userId: session.userId });

    const pageEl = document.getElementById('kpage-riwayat');
    pageEl.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Riwayat Absensi Saya</h2>
        </div>
        <div class="card-body">
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Tanggal</th>
                  <th>Waktu</th>
                  <th>Status</th>
                  <th>Keterangan</th>
                  <th>Metode</th>
                </tr>
              </thead>
              <tbody>
                ${records.length ? records.slice(0, 50).map((r, i) => `
                  <tr>
                    <td>${i + 1}</td>
                    <td>${formatDate(r.tanggal)}</td>
                    <td>${r.waktu || '-'}</td>
                    <td><span class="badge badge-${r.status}">${capitalize(r.status)}</span></td>
                    <td>${r.keterangan || '-'}</td>
                    <td style="font-size: var(--text-xs); color: var(--text-muted)">${r.method === 'qr' ? 'QR Code' : 'Manual'}</td>
                  </tr>
                `).join('') : `
                  <tr class="empty-row"><td colspan="6"><div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg><p>Belum ada riwayat absensi</p></div></td></tr>
                `}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== PROFIL PAGE ====================
  function loadProfilPage() {
    const session = Auth.getCurrentSession();
    const user = Auth.getCurrentUser();
    const totalRecords = Attendance.filter({ userId: session.userId }).length;
    const hadirCount = Attendance.filter({ userId: session.userId, status: 'hadir' }).length;

    const pageEl = document.getElementById('kpage-profil');
    pageEl.innerHTML = `
      <div class="card profile-card">
        <div class="card-header">
          <h2>Profil Saya</h2>
        </div>
        <div class="card-body">
          <div class="profile-header">
            <div class="profile-avatar">${session.nama.charAt(0).toUpperCase()}</div>
            <div>
              <h2 class="profile-name">${escapeHtml(session.nama)}</h2>
              <span class="badge badge-hadir" style="font-size: var(--text-sm)">${capitalize(session.role)}</span>
            </div>
          </div>

          <dl class="profile-detail">
            <dt>Username</dt>
            <dd>${escapeHtml(session.username)}</dd>
            <dt>Bergabung</dt>
            <dd>${user ? formatDate(user.createdAt.split('T')[0]) : '-'}</dd>
            <dt>Total Absensi</dt>
            <dd>${totalRecords} kali</dd>
            <dt>Kehadiran</dt>
            <dd>${hadirCount} kali hadir</dd>
          </dl>

          <div style="margin-top: var(--space-8); padding-top: var(--space-6); border-top: 1px solid var(--border-light);">
            <h3 style="margin-bottom: var(--space-4);">Ubah Password</h3>
            <form id="changePasswordForm" class="form">
              <div class="form-group">
                <label for="oldPassword">Password Lama</label>
                <input type="password" id="oldPassword" class="input" placeholder="Masukkan password lama" required>
              </div>
              <div class="form-group">
                <label for="newPassword">Password Baru</label>
                <input type="password" id="newPassword" class="input" placeholder="Minimal 6 karakter" required minlength="6">
              </div>
              <div class="form-group">
                <label for="confirmNewPassword">Konfirmasi Password Baru</label>
                <input type="password" id="confirmNewPassword" class="input" placeholder="Ulangi password baru" required minlength="6">
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary">Ubah Password</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const oldPw = document.getElementById('oldPassword').value;
      const newPw = document.getElementById('newPassword').value;
      const confirmPw = document.getElementById('confirmNewPassword').value;

      if (newPw !== confirmPw) {
        showToast('error', 'Gagal', 'Password baru tidak cocok');
        return;
      }

      const result = await Auth.changePassword(session.userId, oldPw, newPw);
      if (result.success) {
        showToast('success', 'Berhasil', 'Password berhasil diubah');
        document.getElementById('changePasswordForm').reset();
      } else {
        showToast('error', 'Gagal', result.error);
      }
    });
  }

  // ==================== TOAST ====================
  function showToast(type, title, message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    const icons = {
      success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    };

    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.success}</span>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 200);
    }, 3500);
  }

  // ==================== PUBLIC API ====================
  return {
    init,
    route,
    openEditModal,
    openDeleteModal,
    editKaryawan,
    deleteKaryawanConfirm,
    goToPage,
    deleteQrSession,
    showToast
  };
})();

// Start the application
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// Resize chart handler
let resizeTimeout;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    if (typeof Charts !== 'undefined' && Auth.isAdmin() && typeof state !== 'undefined') {
      Charts.handleResize('attendanceChart', 'chartContainer', App._dailyStats || []);
    }
  }, 250);
});
