/**
 * AbsensiKu - QR Code Module
 * Handles QR code generation, session management, and scanning
 */

const QR = (() => {
  const STORAGE_KEY = 'absensi_qr_sessions';
  let activeTimer = null;
  let scannerInstance = null;

  function getAllSessions() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveSessions(sessions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }

  function generateToken() {
    // Generate a unique token using crypto API or fallback
    if (window.crypto && window.crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 9) + '-' + Math.random().toString(36).substr(2, 6);
  }

  function createSession(durationMinutes = 5) {
    const sessions = getAllSessions();
    const session = {
      id: Auth.generateId(),
      token: generateToken(),
      createdBy: Auth.getCurrentSession().userId,
      createdByName: Auth.getCurrentSession().nama,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + durationMinutes * 60 * 1000).toISOString(),
      durationMinutes: durationMinutes,
      active: true,
      scannedBy: []
    };
    sessions.unshift(session);
    saveSessions(sessions);
    return session;
  }

  function getSessionByToken(token) {
    const sessions = getAllSessions();
    return sessions.find(s => s.token === token) || null;
  }

  function isSessionExpired(session) {
    return new Date(session.expiresAt) < new Date();
  }

  function getActiveSessions() {
    const sessions = getAllSessions();
    // Mark expired sessions
    sessions.forEach(s => {
      if (s.active && isSessionExpired(s)) {
        s.active = false;
      }
    });
    saveSessions(sessions);
    return sessions;
  }

  function deactivateSession(sessionId) {
    const sessions = getAllSessions();
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      session.active = false;
      saveSessions(sessions);
    }
    return session;
  }

  function recordScan(sessionToken, userId, nama) {
    const sessions = getAllSessions();
    const session = sessions.find(s => s.token === sessionToken);
    if (!session) return { success: false, error: 'Sesi QR tidak ditemukan' };

    // Check if expired
    if (isSessionExpired(session)) {
      session.active = false;
      saveSessions(sessions);
      return { success: false, error: 'Kode QR sudah kedaluwarsa' };
    }

    // Check if not active
    if (!session.active) {
      return { success: false, error: 'Sesi QR sudah tidak aktif' };
    }

    // Check if already scanned by this user
    const alreadyScanned = session.scannedBy.find(s => s.userId === userId);
    if (alreadyScanned) {
      return { success: false, error: 'Anda sudah melakukan absensi untuk sesi ini', alreadyScanned: true, scannedAt: alreadyScanned.scannedAt };
    }

    // Record the scan
    const scanRecord = {
      userId: userId,
      nama: nama,
      scannedAt: new Date().toISOString()
    };
    session.scannedBy.push(scanRecord);
    saveSessions(sessions);

    return { success: true, session: session, scannedAt: scanRecord.scannedAt };
  }

  function getTimeRemaining(session) {
    if (!session || !session.active) return 0;
    const now = new Date();
    const expires = new Date(session.expiresAt);
    const remaining = expires - now;
    return Math.max(0, Math.floor(remaining / 1000));
  }

  function formatTimer(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function renderQRCode(token, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '';
    // Use qrcode.js library
    if (typeof QRCode !== 'undefined') {
      new QRCode(container, {
        text: token,
        width: 240,
        height: 240,
        colorDark: '#0F766E',
        colorLight: '#FFFFFF',
        correctLevel: QRCode.CorrectLevel.H
      });
    } else {
      // Fallback: show token as text
      container.innerHTML = `
        <div style="padding: 20px; text-align: center; font-family: monospace; word-break: break-all; font-size: 14px; color: var(--text-primary);">
          ${escapeHtml(token)}
        </div>
        <p style="text-align: center; font-size: 12px; color: var(--text-muted); margin-top: 8px;">QR Code library tidak tersedia</p>
      `;
    }
  }

  function startTimer(session, timerElementId, onExpired) {
    stopTimer();

    function updateTimer() {
      const remaining = getTimeRemaining(session);
      const el = document.getElementById(timerElementId);

      if (remaining <= 0) {
        if (el) {
          el.textContent = '00:00';
          el.classList.add('expired');
        }
        // Mark session as expired
        deactivateSession(session.id);
        if (onExpired) onExpired();
        return;
      }

      if (el) {
        el.textContent = formatTimer(remaining);
        el.classList.remove('expired');
      }

      activeTimer = setTimeout(updateTimer, 1000);
    }

    updateTimer();
  }

  function stopTimer() {
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
  }

  // QR Scanner using html5-qrcode
  function startScanner(readerElementId, onSuccess, onError) {
    const html5QrCode = new Html5Qrcode(readerElementId);
    scannerInstance = html5QrCode;

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0
    };

    html5QrCode.start(
      { facingMode: 'environment' },
      config,
      (decodedText) => {
        // Stop scanning after successful scan
        html5QrCode.stop().then(() => {
          scannerInstance = null;
          if (onSuccess) onSuccess(decodedText);
        }).catch(() => {
          scannerInstance = null;
          if (onSuccess) onSuccess(decodedText);
        });
      },
      (errorMessage) => {
        // Scanning... ignore errors during scan
      }
    ).catch(err => {
      scannerInstance = null;
      if (onError) onError(err);
    });
  }

  function stopScanner() {
    if (scannerInstance) {
      scannerInstance.stop().catch(() => {});
      scannerInstance = null;
    }
  }

  function deleteSession(sessionId) {
    let sessions = getAllSessions();
    sessions = sessions.filter(s => s.id !== sessionId);
    saveSessions(sessions);
  }

  return {
    createSession,
    getSessionByToken,
    isSessionExpired,
    getActiveSessions,
    deactivateSession,
    recordScan,
    getTimeRemaining,
    formatTimer,
    renderQRCode,
    startTimer,
    stopTimer,
    startScanner,
    stopScanner,
    deleteSession,
    generateToken
  };
})();
