/**
 * OSCA INDIA STUDIO — Built-in Vector Demo Poster & Transparent PNG Frame Generator
 * Allows instant testing of layers, drag/zoom, cropping, locking & HD PNG export.
 */
(function (global) {
  'use strict';

  function canvasToBlob(canvas) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
    });
  }

  async function createDemoPosterBlob(month, day) {
    const width = 1080;
    const height = 1350;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');

    // Deep saffron & royal indigo radial gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#1e1b4b');
    bgGrad.addColorStop(0.45, '#312e81');
    bgGrad.addColorStop(0.85, '#7c2d12');
    bgGrad.addColorStop(1, '#431407');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle Mandala / Sunburst glow behind center
    const glow = ctx.createRadialGradient(width / 2, 470, 40, width / 2, 470, 460);
    glow.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
    glow.addColorStop(0.55, 'rgba(249, 115, 22, 0.14)');
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, 460);
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      ctx.rotate((Math.PI * 2) / 24);
      ctx.beginPath();
      ctx.ellipse(0, -180, 36, 120, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Decorative Gold Border
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    // Date Pill at top
    const monthName = global.OSCA.calendar.getMonthName(month, 'short').toUpperCase();
    ctx.fillStyle = 'rgba(249, 115, 22, 0.92)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 155, 88, 310, 56, 28);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${day} ${monthName} SPECIAL`, width / 2, 117);

    // Main Hindi Headline
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 72px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('हार्दिक शुभकामनाएं', width / 2, 390);

    ctx.fillStyle = '#fdba74';
    ctx.font = '700 44px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('समृद्धि, शांति एवं सफलता की मंगलकामना', width / 2, 480);

    // Divider Ornament
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 200, 545);
    ctx.lineTo(width / 2 + 200, 545);
    ctx.stroke();

    // Inspirational Body
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 34px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('नया सवेरा, नई ऊर्जा और सकारात्मक संकल्प', width / 2, 625);
    ctx.fillText('के साथ प्रगति के पथ पर सदैव अग्रसर रहें।', width / 2, 685);

    // Brand Watermark above Nameplate Area
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('OSCA INDIA STUDIO • 365-DAY EDITION', width / 2, 835);

    return canvasToBlob(c);
  }

  async function createDemoFrameBlob() {
    const width = 1080;
    const height = 1350;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');

    // Transparent canvas by default! Draw only Top Badge + Bottom Readymade Nameplate Bar
    // Top Corner Tricolor Accent Ribbon
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.roundRect(42, 42, 240, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OSCA INDIA', 162, 69);

    // Bottom Readymade Nameplate Banner
    const barY = 1040;
    const barH = 310;
    const barGrad = ctx.createLinearGradient(0, barY, width, height);
    barGrad.addColorStop(0, '#0f172a');
    barGrad.addColorStop(0.6, '#1e293b');
    barGrad.addColorStop(1, '#0b1220');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, barY, width, barH);

    // Top Saffron & Gold Accent Strip on Nameplate
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, barY, width, 16);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, barY + 16, width, 5);

    // Leader / Brand Avatar Emblem on Right Side
    const cx = 900;
    const cy = 1175;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#f97316';
    ctx.stroke();

    // Stylized silhouette icon inside emblem
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(cx, cy - 26, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + 72, 66, Math.PI, 0);
    ctx.fill();
    ctx.restore();

    // Left Side Text Nameplate
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 52px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('OSCA INDIA STUDIO', 56, 1138);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 30px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('आपका नाम / संस्था • Readymade Frame', 56, 1204);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('📞 +91 98XXX XXXXX  •  www.oscaindia.studio', 56, 1266);

    return canvasToBlob(c);
  }

  global.OSCA = global.OSCA || {};
  global.OSCA.demoAssets = {
    createDemoPosterBlob,
    createDemoFrameBlob
  };
})(window);
