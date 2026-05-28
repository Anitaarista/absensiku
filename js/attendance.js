/**
 * AbsensiKu - Attendance Module
 * Handles all attendance CRUD operations using localStorage
 */

const Attendance = (() => {
  const STORAGE_KEY = 'absensi_attendance';

  function getAll() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  function create(record) {
    const data = getAll();
    const newRecord = {
      id: generateId(),
      nama: record.nama,
      userId: record.userId || null,
      tanggal: record.tanggal,
      waktu: record.waktu || '',
      status: record.status,
      keterangan: record.keterangan || '',
      method: record.method || 'manual',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    data.push(newRecord);
    save(data);
    return newRecord;
  }

  function update(id, updates) {
    const data = getAll();
    const index = data.findIndex(r => r.id === id);
    if (index === -1) return null;

    data[index] = {
      ...data[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    save(data);
    return data[index];
  }

  function remove(id) {
    let data = getAll();
    const index = data.findIndex(r => r.id === id);
    if (index === -1) return false;
    data.splice(index, 1);
    save(data);
    return true;
  }

  function getById(id) {
    return getAll().find(r => r.id === id) || null;
  }

  function filter(params = {}) {
    let data = getAll();

    if (params.search) {
      const q = params.search.toLowerCase();
      data = data.filter(r => r.nama.toLowerCase().includes(q));
    }
    if (params.date) {
      data = data.filter(r => r.tanggal === params.date);
    }
    if (params.status) {
      data = data.filter(r => r.status === params.status);
    }
    if (params.startDate) {
      data = data.filter(r => r.tanggal >= params.startDate);
    }
    if (params.endDate) {
      data = data.filter(r => r.tanggal <= params.endDate);
    }
    if (params.userId) {
      data = data.filter(r => r.userId === params.userId);
    }
    if (params.nama) {
      data = data.filter(r => r.nama === params.nama);
    }

    // Sort by date desc, then by waktu desc
    data.sort((a, b) => {
      if (a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal);
      return (b.waktu || '').localeCompare(a.waktu || '');
    });

    return data;
  }

  function getToday() {
    const today = getTodayStr();
    return filter({ date: today });
  }

  function getTodayByUser(userId) {
    const today = getTodayStr();
    return filter({ date: today, userId: userId });
  }

  function hasTodayRecord(userId) {
    const records = getTodayByUser(userId);
    return records.length > 0;
  }

  function getStats(params = {}) {
    let data = getAll();

    if (params.startDate) {
      data = data.filter(r => r.tanggal >= params.startDate);
    }
    if (params.endDate) {
      data = data.filter(r => r.tanggal <= params.endDate);
    }
    if (params.date) {
      data = data.filter(r => r.tanggal === params.date);
    }

    // If no date range specified, use today's records for dashboard stats
    // If date range specified, use all filtered records for report stats
    const statsData = (params.startDate || params.endDate || params.date) ? data : data.filter(r => r.tanggal === getTodayStr());

    const allKaryawan = Auth.getKaryawanList();
    const totalKaryawan = allKaryawan.length;

    const stats = {
      totalKaryawan: totalKaryawan,
      hadir: statsData.filter(r => r.status === 'hadir').length,
      izin: statsData.filter(r => r.status === 'izin').length,
      sakit: statsData.filter(r => r.status === 'sakit').length,
      alpha: statsData.filter(r => r.status === 'alpha').length,
    };

    return stats;
  }

  function getDailyStats(days = 7) {
    const data = getAll();
    const result = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayRecords = data.filter(r => r.tanggal === dateStr);

      result.push({
        tanggal: dateStr,
        hadir: dayRecords.filter(r => r.status === 'hadir').length,
        izin: dayRecords.filter(r => r.status === 'izin').length,
        sakit: dayRecords.filter(r => r.status === 'sakit').length,
        alpha: dayRecords.filter(r => r.status === 'alpha').length,
      });
    }

    return result;
  }

  function getEmployeeNames() {
    const data = getAll();
    const names = [...new Set(data.map(r => r.nama))];
    return names.sort();
  }

  function exportCsv(params = {}) {
    let data = filter(params);

    if (!data.length) return null;

    const headers = ['Nama', 'Tanggal', 'Waktu', 'Status', 'Keterangan', 'Metode'];
    const rows = data.map(r => [
      `"${r.nama}"`,
      r.tanggal,
      r.waktu || '',
      r.status,
      `"${(r.keterangan || '').replace(/"/g, '""')}"`,
      r.method
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    return csv;
  }

  function exportReportCsv(params = {}) {
    const data = filter(params);

    if (!data.length) return null;

    // Group by employee
    const employeeMap = {};
    data.forEach(r => {
      if (!employeeMap[r.nama]) {
        employeeMap[r.nama] = { hadir: 0, izin: 0, sakit: 0, alpha: 0, total: 0 };
      }
      employeeMap[r.nama][r.status]++;
      employeeMap[r.nama].total++;
    });

    const headers = ['Nama', 'Hadir', 'Izin', 'Sakit', 'Alpha', 'Total', '% Kehadiran'];
    const rows = Object.entries(employeeMap).sort((a, b) => a[0].localeCompare(b[0])).map(([nama, counts]) => {
      const pct = counts.total ? Math.round((counts.hadir / counts.total) * 100) : 0;
      return [
        `"${nama}"`,
        counts.hadir,
        counts.izin,
        counts.sakit,
        counts.alpha,
        counts.total,
        pct + '%'
      ];
    });

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    return csv;
  }

  function downloadCsv(csvContent, filename) {
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  return {
    getAll,
    create,
    update,
    remove,
    getById,
    filter,
    getToday,
    getTodayByUser,
    hasTodayRecord,
    getStats,
    getDailyStats,
    getEmployeeNames,
    exportCsv,
    exportReportCsv,
    downloadCsv
  };
})();

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(isoStr) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
