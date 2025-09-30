// script.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('multiForm');
  const steps = Array.from(document.querySelectorAll('.step'));
  const nextBtns = Array.from(document.querySelectorAll('.btn-next'));
  const prevBtns = Array.from(document.querySelectorAll('.btn-prev'));
  const progress = Array.from(document.querySelectorAll('.progress-step'));
  const errorBox = document.getElementById('errorBox');
  const summaryBox = document.getElementById('summary');
  const successBox = document.getElementById('successBox');
  const startOverBtn = document.getElementById('startOver');

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRe = /^01[0-9]{9}$/; // صيغة للأرقام المصرية (مثال). عدلها حسب الحاجة.

  let current = 0;

  // عرض خطوة معينة
  function showStep(n) {
    steps.forEach((s, i) => s.classList.toggle('active', i === n));
    progress.forEach((p, i) => p.classList.toggle('active', i <= n));
    errorBox.textContent = '';
    current = n;
    // تركيز على أول مدخل في الخطوة
    const first = steps[n].querySelector('input, select');
    if (first) first.focus();
    if (n === steps.length - 1) buildSummary();
  }

  // حفظ البيانات مؤقتا في localStorage
  function saveFormData() {
    const data = Object.fromEntries(new FormData(form).entries());
    localStorage.setItem('signupFormData', JSON.stringify(data));
  }

  // تحميل البيانات لو موجودة
  function loadFormData() {
    const raw = localStorage.getItem('signupFormData');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      for (const key in data) {
        const el = form.elements[key];
        if (el) el.value = data[key];
      }
    } catch (e) { /* ignore */ }
  }

  // مسح البيانات
  function clearFormData() {
    localStorage.removeItem('signupFormData');
  }

  // بناء ملخص
  function buildSummary() {
    const data = Object.fromEntries(new FormData(form).entries());
    const countryNames = { eg: 'مصر', sa: 'السعودية', ae: 'الإمارات', kw: 'الكويت', other: 'أخرى' };
    summaryBox.innerHTML = `
      <p><strong>الاسم:</strong> ${escapeHtml(data.name || '—')}</p>
      <p><strong>البريد:</strong> ${escapeHtml(data.email || '—')}</p>
      <p><strong>العمر:</strong> ${escapeHtml(data.age || '—')}</p>
      <p><strong>الهاتف:</strong> ${escapeHtml(data.phone || '—')}</p>
      <p><strong>البلد:</strong> ${escapeHtml(countryNames[data.country] || '—')}</p>
      <p style="margin-top:8px;font-size:13px;color:#555;">(كلمة المرور محفوظة لكن لن تظهر هنا لأمانك)</p>
    `;
  }

  // هروب HTML للعرض
  function escapeHtml(s) {
    if (!s) return '';
    return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  // عرض رسالة خطأ
  function showError(msg) {
    errorBox.textContent = msg;
  }

  // تحقق من خطوة معينة
  function validateStep(n) {
    const step = steps[n];
    const inputs = Array.from(step.querySelectorAll('input, select')).filter(i => i.type !== 'button');
    for (const input of inputs) {
      if (input.required && !input.value.trim()) {
        showError('الرجاء تعبئة الحقل: ' + (input.previousElementSibling ? input.previousElementSibling.innerText : input.name));
        input.focus();
        return false;
      }
      if (input.type === 'email' && input.value && !emailRe.test(input.value)) {
        showError('أدخل بريد إلكتروني صالحًا');
        input.focus();
        return false;
      }
      if (input.type === 'number' && input.value) {
        const v = Number(input.value);
        if (input.min && v < Number(input.min)) {
          showError('القيمة أقل من الحد الأدنى');
          input.focus();
          return false;
        }
        if (input.max && v > Number(input.max)) {
          showError('القيمة أكبر من الحد الأقصى');
          input.focus();
          return false;
        }
      }
      if (input.id === 'phone' && input.value && !phoneRe.test(input.value)) {
        showError('أدخل رقم موبايل صحيح (مثال: 01012345678)');
        input.focus();
        return false;
      }
    }

    // تحقق خاص لخطوة 1: تطابق كلمات المرور وطولها
    if (n === 0) {
      const pw = document.getElementById('password').value;
      const pw2 = document.getElementById('confirmPassword').value;
      if (pw.length < 6) {
        showError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
        return false;
      }
      if (pw !== pw2) {
        showError('كلمة المرور وتأكيدها غير متطابقين');
        return false;
      }
    }

    // كل شيء تمام
    return true;
  }

  // زر التالي
  nextBtns.forEach(btn => btn.addEventListener('click', () => {
    if (validateStep(current)) {
      saveFormData();
      if (current + 1 < steps.length) showStep(current + 1);
    }
  }));

  // زر السابق
  prevBtns.forEach(btn => btn.addEventListener('click', () => {
    errorBox.textContent = '';
    if (current - 1 >= 0) showStep(current - 1);
  }));

  // تفعيل زر إظهار/إخفاء كلمة المرور
  document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      if (target.type === 'password') target.type = 'text';
      else target.type = 'password';
    });
  });

  // عند الإرسال النهائي
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    // تحقق كل الخطوات
    for (let i = 0; i < steps.length; i++) {
      if (!validateStep(i)) { showStep(i); return; }
    }

    // هنا ممكن تبعت البيانات للسيرفر عبر fetch
    const data = Object.fromEntries(new FormData(form).entries());
    console.log('بيانات التسجيل:', data);

    // عرض صفحة النجاح داخل نفس الملف
    form.hidden = true;
    successBox.hidden = false;
    clearFormData();
  });

  // إعادة البداية
  startOverBtn.addEventListener('click', () => {
    form.reset();
    successBox.hidden = true;
    form.hidden = false;
    showStep(0);
  });

  // تحميل أي بيانات محفوظة
  loadFormData();

  // عرض البداية
  showStep(0);
});
