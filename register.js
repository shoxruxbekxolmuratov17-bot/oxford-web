// Oxford Learning Center — Registration Logic
// Step 1: Ma'lumotlar | Step 2: To'lov | Step 3: Muvaffaqiyat + Karta

document.addEventListener('DOMContentLoaded', () => {

  // ── State ──
  const state = {
    step: 1,
    data: {},
    paymentId: '',
    studentId: '',
    paymentOpened: false,
  };

  // ── Step navigation ──
  const panels = document.querySelectorAll('.step-panel');
  const progSteps = document.querySelectorAll('.prog-step');
  const progConnectors = document.querySelectorAll('.prog-connector');

  function goToStep(n) {
    state.step = n;
    panels.forEach((p, i) => p.classList.toggle('active', i + 1 === n));
    progSteps.forEach((s, i) => {
      s.classList.remove('active', 'completed');
      if (i + 1 < n) s.classList.add('completed');
      if (i + 1 === n) s.classList.add('active');
    });
    progConnectors.forEach((c, i) => c.classList.toggle('filled', i + 1 < n));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // global reference for orqaga button
  window._goToStep = goToStep;

  // ══════════════════════════════════════
  // STEP 1 — Ma'lumotlarni kiriting
  // ══════════════════════════════════════
  const step1Form = document.getElementById('step1-form');

  step1Form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateStep1()) return;

    const fd = new FormData(step1Form);
    state.data = {
      firstName: fd.get('firstName')?.trim(),
      lastName:  fd.get('lastName')?.trim(),
      phone:     fd.get('phone')?.trim(),
      email:     fd.get('email')?.trim() || '',
      grade:     fd.get('grade'),
      testType:  fd.get('testType'),
    };

    initPaymentStep();
    goToStep(2);
  });

  function validateStep1() {
    let valid = true;
    const fields = [
      { name: 'firstName', rule: v => v && v.trim().length >= 2, msg: "Ism kamida 2 ta harf bo'lishi kerak" },
      { name: 'lastName',  rule: v => v && v.trim().length >= 2, msg: "Familiya kamida 2 ta harf bo'lishi kerak" },
      { name: 'phone',     rule: v => v && /^\d{9}$/.test(v.trim()), msg: "9 ta raqam kiriting (masalan: 901234567)" },
      { name: 'grade',     rule: v => v && v !== '', msg: "Sinf / Kursni tanlang" },
      { name: 'testType',  rule: v => v && v !== '', msg: "Test turini tanlang" },
    ];
    fields.forEach(({ name, rule, msg }) => {
      const el = step1Form.querySelector(`[name="${name}"]`);
      const group = el?.closest('.form-group');
      const errEl = group?.querySelector('.input-error');
      if (!rule(el?.value)) {
        group?.classList.add('has-error');
        if (errEl) errEl.textContent = msg;
        valid = false;
      } else {
        group?.classList.remove('has-error');
      }
    });
    return valid;
  }

  // ══════════════════════════════════════
  // STEP 2 — To'lov (Click / Payme / Paynet)
  // ══════════════════════════════════════

  function initPaymentStep() {
    const cfg = (typeof CONFIG !== 'undefined') ? CONFIG : {};
    const rawNum   = cfg.PAYMENT_CARD_NUMBER || '0000000000000000';
    const holder   = cfg.PAYMENT_CARD_HOLDER || 'KARTA EGASI';
    const amount   = cfg.PAYMENT_AMOUNT || 412000;
    const comment  = cfg.PAYMENT_COMMENT  || "Oxford Mock Test uchun to'lov";

    // Format card number: groups of 4
    const fmt = rawNum.replace(/\D/g,'').replace(/(\d{4})(?=\d)/g,'$1 ');

    const numEl = document.getElementById('mc-display-number');
    const holEl = document.getElementById('mc-display-holder');
    const amtEl = document.getElementById('mc-amount-text');
    const comEl = document.getElementById('pay-comment-text');

    if (numEl) numEl.textContent = fmt;
    if (holEl) holEl.textContent = holder;
    if (amtEl) amtEl.textContent = amount.toLocaleString('uz-UZ') + " so'm";
    if (comEl) comEl.textContent = comment;
  }

  // Karta raqamini nusxa olish
  document.getElementById('copy-card-btn')?.addEventListener('click', () => {
    const cfg = (typeof CONFIG !== 'undefined') ? CONFIG : {};
    const num = (cfg.PAYMENT_CARD_NUMBER || '').replace(/\D/g,'');
    navigator.clipboard?.writeText(num).catch(() => {});

    const btn = document.getElementById('copy-card-btn');
    const txt = document.getElementById('copy-text');
    btn?.classList.add('copied');
    if (txt) txt.textContent = '✓ Nusxa olindi!';
    setTimeout(() => {
      btn?.classList.remove('copied');
      if (txt) txt.textContent = 'Nusxa olish';
    }, 2500);
  });

  // To'lov ilovasini ochish
  window.openPayment = function(method) {
    const cfg = (typeof CONFIG !== 'undefined') ? CONFIG : {};
    const num    = (cfg.PAYMENT_CARD_NUMBER || '').replace(/\D/g,'');
    const amount = cfg.PAYMENT_AMOUNT || 412000;

    // Karta raqamini clipboard ga nusxa ol
    navigator.clipboard?.writeText(num).catch(() => {});

    // URL lar
    const urls = {
      click:  cfg.CLICK_URL  || 'https://my.click.uz/pay/',
      payme:  cfg.PAYME_URL  || 'https://payme.uz/',
      paynet: cfg.PAYNET_URL || 'https://paynet.uz/',
    };

    const target = urls[method] || urls.payme;
    window.open(target, '_blank');

    // Ko'rsatmani ko'rsatish
    state.paymentOpened = true;
    const hint = document.getElementById('pay-opened-hint');
    if (hint) hint.classList.add('show');

    // Tugmalar highlight
    document.querySelectorAll('.pay-method-btn').forEach(b => b.style.opacity = '0.5');
    const activeBtn = document.getElementById('btn-' + method);
    if (activeBtn) activeBtn.style.opacity = '1';
  };

  // "To'lovni tasdiqlayman" tugmasi
  document.getElementById('pay-confirm-btn')?.addEventListener('click', () => {
    confirmPayment();
  });

  // Test uchun skip tugmasi
  document.getElementById('pay-skip-btn')?.addEventListener('click', () => {
    confirmPayment(true);
  });

  function confirmPayment(isTest = false) {
    const btn = document.getElementById('pay-confirm-btn');
    if (btn) {
      btn.disabled = true;
      btn.querySelector('.btn-text').style.display = 'none';
      btn.querySelector('.btn-spinner').style.display = 'block';
    }

    const panel = document.getElementById('pay-main-panel');
    if (panel) panel.style.opacity = '0.4';

    setTimeout(() => {
      if (panel) panel.style.display = 'none';
      const anim = document.getElementById('payment-success-anim');
      if (anim) anim.classList.add('show');

      state.paymentId  = (isTest ? 'TEST-' : 'PAY-') + Date.now();
      state.studentId  = generateStudentId();
      state.isTestMode = isTest;

      setTimeout(() => {
        goToStep(3);
        initSuccessStep();
      }, 1800);
    }, isTest ? 800 : 1600);
  }

  // ══════════════════════════════════════
  // STEP 3 — Muvaffaqiyat va Karta
  // ══════════════════════════════════════

  function initSuccessStep() {
    renderStudentCard();
    launchConfetti();
    sendToTelegram();
  }

  // Student ID generator
  function generateStudentId() {
    const year  = new Date().getFullYear();
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let id = '';
    for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
    return `OLC-${year}-${id}`;
  }

  // ── Canvas Student Card ──
  function renderStudentCard() {
    const canvas = document.getElementById('student-card-canvas');
    if (!canvas) return;

    const W = 520, H = 300;
    canvas.width  = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0,    '#0d0d2b');
    bgGrad.addColorStop(0.5,  '#1a1a50');
    bgGrad.addColorStop(1,    '#0a0a30');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    roundRect(ctx, 0, 0, W, H, 20);
    ctx.fill();

    // Decorative circles
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#6c63ff';
    ctx.beginPath(); ctx.arc(W - 60, 60, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5c842';
    ctx.beginPath(); ctx.arc(60, H - 40, 60, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // Top bar
    const topGrad = ctx.createLinearGradient(0, 0, W, 0);
    topGrad.addColorStop(0, '#6c63ff');
    topGrad.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    roundRect(ctx, 0, 0, W, 8, [20, 20, 0, 0]);
    ctx.fill();

    // Logo area
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Space Grotesk", Arial';
    ctx.fillText('🎓 OXFORD', 30, 55);

    ctx.fillStyle = '#f5c842';
    ctx.font = '10px "Space Grotesk", Arial';
    ctx.letterSpacing = '3px';
    ctx.fillText('LEARNING CENTER', 30, 72);
    ctx.letterSpacing = '0px';

    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(30, 82, 180, 1);

    // Status badge
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(W - 36, 36, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('✓', W - 36, 43);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(34,197,94,0.15)';
    ctx.font = '9px "Space Grotesk", Arial';
    ctx.textAlign = 'center';
    ctx.fillText('TASDIQLANGAN', W - 36, 62);
    ctx.textAlign = 'left';

    // Student ID
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '10px monospace';
    ctx.fillText('ID: ' + state.studentId, 30, 108);

    // Name
    const fullName = `${state.data.lastName} ${state.data.firstName}`.toUpperCase();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Space Grotesk", Arial';
    ctx.fillText(fullName, 30, 145);

    // Details rows
    const details = [
      ['📞 Telefon',   '+998 ' + state.data.phone],
      ['📚 Test turi', state.data.testType || '—'],
      ['🏫 Sinf/Kurs', state.data.grade || '—'],
      ['📅 Sana',      new Date().toLocaleDateString('uz-UZ')],
    ];

    let rowY = 172;
    details.forEach(([label, value]) => {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '10px Inter, Arial';
      ctx.fillText(label, 30, rowY);

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '500 12px Inter, Arial';
      ctx.fillText(value, 30, rowY + 16);

      rowY += 36;
    });

    // Payment info
    const payGrad = ctx.createLinearGradient(W - 175, H - 70, W - 20, H - 20);
    payGrad.addColorStop(0, 'rgba(245,200,66,0.15)');
    payGrad.addColorStop(1, 'rgba(245,200,66,0.05)');
    ctx.fillStyle = payGrad;
    ctx.strokeStyle = 'rgba(245,200,66,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    roundRect(ctx, W - 175, H - 75, 155, 55, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f5c842';
    ctx.font = 'bold 13px "Space Grotesk", Arial';
    ctx.textAlign = 'right';
    ctx.fillText('412 000 so\'m', W - 25, H - 50);

    ctx.fillStyle = 'rgba(245,200,66,0.6)';
    ctx.font = '10px Inter, Arial';
    ctx.fillText('TO\'LOV QILINGAN ✓', W - 25, H - 34);
    ctx.fillText('Payme', W - 25, H - 20);
    ctx.textAlign = 'left';

    // Bottom border
    const botGrad = ctx.createLinearGradient(0, H - 4, W, H);
    botGrad.addColorStop(0, '#f5c842');
    botGrad.addColorStop(1, '#6c63ff');
    ctx.fillStyle = botGrad;
    ctx.beginPath();
    roundRect(ctx, 0, H - 5, W, 5, [0, 0, 20, 20]);
    ctx.fill();

    // Watermark
    ctx.save();
    ctx.globalAlpha = 0.04;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px "Space Grotesk", Arial';
    ctx.textAlign = 'center';
    ctx.translate(W / 2, H / 2 + 20);
    ctx.rotate(-15 * Math.PI / 180);
    ctx.fillText('OXFORD', 0, 0);
    ctx.restore();
  }

  // Helper: rounded rect
  function roundRect(ctx, x, y, w, h, r) {
    if (typeof r === 'number') r = [r, r, r, r];
    const [tl, tr, br, bl] = r;
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
    ctx.lineTo(x + w, y + h - br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    ctx.lineTo(x + bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
    ctx.lineTo(x, y + tl);
    ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  }

  // ── Download card ──
  document.getElementById('download-card')?.addEventListener('click', () => {
    const canvas = document.getElementById('student-card-canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `Oxford-${state.studentId}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  });

  // ── Share card ──
  document.getElementById('share-card')?.addEventListener('click', async () => {
    const canvas = document.getElementById('student-card-canvas');
    if (!canvas) return;

    canvas.toBlob(async (blob) => {
      const file = new File([blob], `Oxford-${state.studentId}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'Oxford Learning Center — Mock Test',
            text: `${state.data.firstName} ${state.data.lastName} — ${state.data.testType}`,
            files: [file],
          });
        } catch {}
      } else {
        showAlert('Ulashish ushbu qurilmada qo\'llab-quvvatlanmaydi');
      }
    });
  });

  // ── Backend API orqali Telegram ga yuborish ──
  async function sendToTelegram() {
    const apiUrl = (typeof getApiUrl === 'function')
      ? getApiUrl()
      : ((typeof CONFIG !== 'undefined' && CONFIG.API_URL) ? CONFIG.API_URL : '/api/register');
    const statusEl = document.getElementById('telegram-status');
    const cfg = (typeof CONFIG !== 'undefined') ? CONFIG : {};

    if (statusEl) {
      statusEl.className = 'telegram-status pending';
      statusEl.innerHTML = '⏳ Telegram botga yuborilmoqda...';
    }

    try {
      const canvas = document.getElementById('student-card-canvas');
      const blob = canvas
        ? await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 1.0))
        : null;

      const payload = {
        firstName: state.data.firstName,
        lastName: state.data.lastName,
        phone: state.data.phone,
        email: state.data.email || '',
        grade: state.data.grade || '',
        testType: state.data.testType,
        studentId: state.studentId,
        paymentId: state.paymentId,
        amount: cfg.PAYMENT_AMOUNT || 412000,
        isTestMode: Boolean(state.isTestMode),
        date: new Date().toLocaleString('uz-UZ'),
      };

      const fd = new FormData();
      fd.append('data', JSON.stringify(payload));
      if (blob) {
        fd.append('card', blob, `${state.studentId}.png`);
      }

      const res = await fetch(apiUrl, { method: 'POST', body: fd });
      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(result.error || `Server xatosi (${res.status})`);
      }

      if (statusEl) {
        statusEl.className = 'telegram-status';
        statusEl.innerHTML = '✅ Telegram botga muvaffaqiyatli yuborildi';
      }
    } catch (err) {
      if (statusEl) {
        statusEl.className = 'telegram-status error';
        const hint = err.message.includes('Failed to fetch')
          ? 'Server ishlamayapti. bot/ papkada "npm start" qiling, keyin http://localhost:3000/register.html oching.'
          : err.message;
        statusEl.innerHTML = '❌ Telegram ga yuborib bo\'lmadi: ' + hint;
      }
    }
  }

  function buildTelegramMessage() {
    const d    = state.data;
    const date = new Date().toLocaleString('uz-UZ');
    const cfg  = (typeof CONFIG !== 'undefined') ? CONFIG : {};
    const amount = (cfg.PAYMENT_AMOUNT || 412000).toLocaleString('uz-UZ');
    const testFlag = state.isTestMode ? '\n⚠️ <b>TEST REJIM — haqiqiy to\'lov emas</b>' : '';

    return `
🎓 <b>YANGI MOCK TEST RO'YXATI</b>
━━━━━━━━━━━━━━━━━━━━
👤 <b>Ism:</b> ${d.firstName} ${d.lastName}
📞 <b>Telefon:</b> +998${d.phone}
📚 <b>Test turi:</b> ${d.testType}
🏫 <b>Sinf/Kurs:</b> ${d.grade}
📧 <b>Email:</b> ${d.email || '—'}
━━━━━━━━━━━━━━━━━━━━
🆔 <b>Talaba ID:</b> <code>${state.studentId}</code>
💳 <b>To'lov ID:</b> <code>${state.paymentId}</code>
💰 <b>Miqdor:</b> ${amount} so'm
✅ <b>Holat:</b> TO'LANDI${testFlag}
📅 <b>Sana:</b> ${date}
━━━━━━━━━━━━━━━━━━━━
<i>Oxford Learning Center — Mock Test Portal</i>
`.trim();
  }

  // ── Confetti ──
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;

    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    const ctx = canvas.getContext('2d');
    const pieces = [];
    const colors = ['#6c63ff','#f5c842','#8b5cf6','#22c55e','#ff6b6b','#ffd700'];

    for (let i = 0; i < 120; i++) {
      pieces.push({
        x:  Math.random() * canvas.width,
        y:  -20 - Math.random() * 200,
        w:  Math.random() * 12 + 4,
        h:  Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 3,
        vy: Math.random() * 3 + 1.5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.15,
        alpha: 1,
      });
    }

    let frame;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x   += p.vx;
        p.y   += p.vy;
        p.rot += p.vr;
        p.vy  += 0.05;
        if (p.y > canvas.height * 0.7) p.alpha -= 0.02;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      const alive = pieces.filter(p => p.alpha > 0);
      if (alive.length > 0) {
        frame = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        cancelAnimationFrame(frame);
      }
    };
    animate();
  }

  // ── Alert utility ──
  function showAlert(msg) {
    const el = document.getElementById('form-alert');
    if (el) {
      el.textContent = msg;
      el.style.display = 'block';
      setTimeout(() => { el.style.display = 'none'; }, 3500);
    } else {
      alert(msg);
    }
  }

  // ── Init ──
  goToStep(1);
});
