/**
 * AbsensiKu - Charts Module
 * Canvas-based chart rendering (no external chart library)
 */

const Charts = (() => {
  let animationId = null;

  function renderAttendanceChart(canvasId, containerId, dailyStats) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (animationId) {
      cancelAnimationFrame(animationId);
    }

    const container = document.getElementById(containerId);
    if (!container) return;

    // Responsive canvas with 2x resolution
    canvas.width = container.clientWidth * 2;
    canvas.height = container.clientHeight * 2;
    canvas.style.width = container.clientWidth + 'px';
    canvas.style.height = container.clientHeight + 'px';
    ctx.scale(2, 2);

    const W = container.clientWidth;
    const H = container.clientHeight;
    const padding = { top: 20, right: 20, bottom: 50, left: 50 };

    const chartW = W - padding.left - padding.right;
    const chartH = H - padding.top - padding.bottom;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const colors = {
      hadir: '#22C55E',
      izin: '#F59E0B',
      sakit: '#3B82F6',
      alpha: '#EF4444',
      grid: isDark ? '#334155' : '#E2E8F0',
      text: isDark ? '#94A3B8' : '#64748B',
      bg: isDark ? '#1E293B' : '#FFFFFF',
    };

    // Find max value
    const maxVal = Math.max(1, ...dailyStats.map(d => d.hadir + d.izin + d.sakit + d.alpha));
    const yMax = Math.ceil(maxVal / 5) * 5 || 5;

    ctx.clearRect(0, 0, W, H);

    // Grid lines & Y labels
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 0.5;
    ctx.fillStyle = colors.text;
    ctx.font = '11px Open Sans, sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const val = Math.round(yMax * i / 5);
      const y = padding.top + chartH - (chartH * i / 5);
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + chartW, y);
      ctx.stroke();
      ctx.fillText(val, padding.left - 8, y + 4);
    }

    if (!dailyStats.length) return;

    const barGroupWidth = chartW / dailyStats.length;
    const barWidth = Math.min(barGroupWidth * 0.15, 16);
    const gap = 3;

    const categories = ['hadir', 'izin', 'sakit', 'alpha'];

    dailyStats.forEach((day, i) => {
      const groupX = padding.left + barGroupWidth * i + barGroupWidth / 2;

      // X labels
      ctx.fillStyle = colors.text;
      ctx.textAlign = 'center';
      const d = new Date(day.tanggal + 'T00:00:00');
      const label = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      ctx.fillText(label, groupX, H - padding.bottom + 20);

      // Grouped bars
      categories.forEach((cat, ci) => {
        const val = day[cat] || 0;
        const barH = (val / yMax) * chartH;
        const x = groupX - (categories.length * (barWidth + gap)) / 2 + ci * (barWidth + gap);
        const y = padding.top + chartH - barH;

        if (barH > 0) {
          ctx.fillStyle = colors[cat];
          ctx.beginPath();
          const r = Math.min(3, barWidth / 2);
          roundRect(ctx, x, y, barWidth, barH, r);
          ctx.fill();
        }
      });
    });

    // Legend
    const legendY = H - 10;
    const legendItems = [
      { label: 'Hadir', color: colors.hadir },
      { label: 'Izin', color: colors.izin },
      { label: 'Sakit', color: colors.sakit },
      { label: 'Alpha', color: colors.alpha },
    ];
    let legendX = padding.left;
    ctx.font = '11px Open Sans, sans-serif';
    legendItems.forEach(item => {
      ctx.fillStyle = item.color;
      ctx.fillRect(legendX, legendY - 8, 12, 12);
      legendX += 16;
      ctx.fillStyle = colors.text;
      ctx.textAlign = 'left';
      ctx.fillText(item.label, legendX, legendY + 2);
      legendX += ctx.measureText(item.label).width + 16;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    if (h < 1) return;
    r = Math.min(r, h / 2, w / 2);
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function handleResize(canvasId, containerId, dailyStats) {
    if (dailyStats && dailyStats.length) {
      renderAttendanceChart(canvasId, containerId, dailyStats);
    }
  }

  return {
    renderAttendanceChart,
    handleResize
  };
})();
