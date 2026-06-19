function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildRegistrationMessage(data) {
  const amount = Number(data.amount || 412000).toLocaleString('uz-UZ');
  const testFlag = data.isTestMode
    ? '\n⚠️ <b>TEST REJIM — haqiqiy to\'lov emas</b>'
    : '';

  return `
🎓 <b>YANGI MOCK TEST RO'YXATI</b>
━━━━━━━━━━━━━━━━━━━━
👤 <b>Ism:</b> ${escapeHtml(data.firstName)} ${escapeHtml(data.lastName)}
📞 <b>Telefon:</b> +998${escapeHtml(data.phone)}
📚 <b>Test turi:</b> ${escapeHtml(data.testType)}
🏫 <b>Sinf/Kurs:</b> ${escapeHtml(data.grade)}
📧 <b>Email:</b> ${escapeHtml(data.email || '—')}
━━━━━━━━━━━━━━━━━━━━
🆔 <b>Talaba ID:</b> <code>${escapeHtml(data.studentId)}</code>
💳 <b>To'lov ID:</b> <code>${escapeHtml(data.paymentId)}</code>
💰 <b>Miqdor:</b> ${amount} so'm
✅ <b>Holat:</b> TO'LANDI${testFlag}
📅 <b>Sana:</b> ${escapeHtml(data.date || new Date().toLocaleString('uz-UZ'))}
━━━━━━━━━━━━━━━━━━━━
<i>Oxford Learning Center — Mock Test Portal</i>
`.trim();
}

module.exports = { buildRegistrationMessage, escapeHtml };
