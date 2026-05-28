/**
 * AbsensiKu - Authentication Module
 * Handles user management, login, session, password hashing
 */

const Auth = (() => {
  const STORAGE_USERS = 'absensi_users';
  const STORAGE_SESSION = 'absensi_session';

  // SHA-256 hash using Web Crypto API (async) or fallback
  async function hashPassword(password) {
    if (window.crypto && window.crypto.subtle) {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(password + '_absensiku_salt_2024');
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) {
        return fallbackHash(password);
      }
    }
    return fallbackHash(password);
  }

  // Fallback simple hash if Web Crypto not available (e.g., file:// protocol)
  function fallbackHash(str) {
    const salted = str + '_absensiku_salt_2024';
    let hash = 0;
    for (let i = 0; i < salted.length; i++) {
      const char = salted.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    // Convert to hex and add more entropy
    const hex = Math.abs(hash).toString(16).padStart(8, '0');
    const hex2 = Math.abs(hash * 31 + salted.length * 17).toString(16).padStart(8, '0');
    return hex + hex2 + hex.split('').reverse().join('') + hex2.split('').reverse().join('');
  }

  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_USERS)) || [];
    } catch {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
  }

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_SESSION));
    } catch {
      return null;
    }
  }

  function saveSession(session) {
    localStorage.setItem(STORAGE_SESSION, JSON.stringify(session));
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_SESSION);
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  function userExists() {
    return getUsers().length > 0;
  }

  async function createAdmin(username, password, nama) {
    const users = getUsers();
    const existing = users.find(u => u.username === username.toLowerCase());
    if (existing) {
      return { success: false, error: 'Username sudah digunakan' };
    }

    const hashedPw = await hashPassword(password);
    const admin = {
      id: generateId(),
      username: username.toLowerCase(),
      passwordHash: hashedPw,
      nama: nama,
      role: 'admin',
      createdAt: new Date().toISOString()
    };
    users.push(admin);
    saveUsers(users);
    return { success: true, user: admin };
  }

  async function createKaryawan(username, password, nama) {
    const users = getUsers();
    const existing = users.find(u => u.username === username.toLowerCase());
    if (existing) {
      return { success: false, error: 'Username sudah digunakan' };
    }

    const hashedPw = await hashPassword(password);
    const karyawan = {
      id: generateId(),
      username: username.toLowerCase(),
      passwordHash: hashedPw,
      nama: nama,
      role: 'karyawan',
      createdAt: new Date().toISOString()
    };
    users.push(karyawan);
    saveUsers(users);
    return { success: true, user: karyawan };
  }

  async function login(username, password) {
    const users = getUsers();
    const user = users.find(u => u.username === username.toLowerCase());
    if (!user) {
      return { success: false, error: 'Username tidak ditemukan' };
    }

    const hashedPw = await hashPassword(password);
    const fbHash = fallbackHash(password);
    if (user.passwordHash !== hashedPw && user.passwordHash !== fbHash) {
      return { success: false, error: 'Password salah' };
    }

    const session = {
      userId: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role,
      loginAt: new Date().toISOString()
    };
    saveSession(session);
    return { success: true, session };
  }

  function logout() {
    clearSession();
  }

  function getCurrentUser() {
    const session = getSession();
    if (!session) return null;
    const users = getUsers();
    return users.find(u => u.id === session.userId) || null;
  }

  function getCurrentSession() {
    return getSession();
  }

  function isLoggedIn() {
    return getSession() !== null;
  }

  function isAdmin() {
    const session = getSession();
    return session && session.role === 'admin';
  }

  function isKaryawan() {
    const session = getSession();
    return session && session.role === 'karyawan';
  }

  function updateKaryawan(id, data) {
    const users = getUsers();
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return { success: false, error: 'User tidak ditemukan' };

    if (data.username !== undefined) users[index].username = data.username.toLowerCase();
    if (data.nama !== undefined) users[index].nama = data.nama;
    if (data.password) {
      const hashedPw = fallbackHash(data.password);
      users[index].passwordHash = hashedPw;
    }
    saveUsers(users);
    return { success: true };
  }

  function deleteKaryawan(id) {
    let users = getUsers();
    const user = users.find(u => u.id === id);
    if (!user) return { success: false, error: 'User tidak ditemukan' };
    if (user.role === 'admin') return { success: false, error: 'Tidak dapat menghapus admin' };
    users = users.filter(u => u.id !== id);
    saveUsers(users);
    return { success: true };
  }

  function getKaryawanList() {
    return getUsers().filter(u => u.role === 'karyawan');
  }

  function getAllUsers() {
    return getUsers();
  }

  function getUserById(id) {
    return getUsers().find(u => u.id === id) || null;
  }

  async function changePassword(userId, oldPassword, newPassword) {
    const users = getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return { success: false, error: 'User tidak ditemukan' };

    const oldHash = await hashPassword(oldPassword);
    if (user.passwordHash !== oldHash && user.passwordHash !== fallbackHash(oldPassword)) {
      return { success: false, error: 'Password lama salah' };
    }

    const newHash = await hashPassword(newPassword);
    user.passwordHash = newHash;
    saveUsers(users);
    return { success: true };
  }

  return {
    userExists,
    createAdmin,
    createKaryawan,
    login,
    logout,
    getCurrentUser,
    getCurrentSession,
    isLoggedIn,
    isAdmin,
    isKaryawan,
    updateKaryawan,
    deleteKaryawan,
    getKaryawanList,
    getAllUsers,
    getUserById,
    changePassword,
    generateId
  };
})();
