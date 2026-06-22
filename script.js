/* ============================================================
   SegarDesa – script.js
   Fitur: smooth scroll navbar, hamburger menu, active link,
          farmer registration form via API, scroll animations
   ============================================================ */

(function () {
  'use strict';

  /* ---------- Navbar: sticky shadow & hamburger ---------- */
  const navbar   = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
    updateActiveLink();
  });

  hamburger.addEventListener('click', () => {
    const open = hamburger.classList.toggle('open');
    navLinks.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
  });

  // Tutup menu mobile saat klik link
  navLinks.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      navLinks.classList.remove('open');
    });
  });

  /* ---------- Active nav link berdasarkan section ---------- */
  const sections  = document.querySelectorAll('section[id], footer[id]');
  const allLinks  = document.querySelectorAll('.nav-link');

  function updateActiveLink() {
    let current = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 100) current = sec.id;
    });
    allLinks.forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }

  /* ---------- Scroll animation (fade-in on enter) ---------- */
  const animateEls = document.querySelectorAll(
    '.feature-card, .product-card, .step-card, .testimonial-card'
  );

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            e.target.style.opacity = '1';
            e.target.style.transform = 'translateY(0)';
            observer.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    animateEls.forEach(el => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(28px)';
      el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      observer.observe(el);
    });
  }

  /* ---------- Form Pendaftaran Petani ---------- */
  const form       = document.getElementById('registerForm');
  const alert      = document.getElementById('formAlert');
  const submitBtn  = document.getElementById('submitBtn');
  const submitText = document.getElementById('submitText');
  const submitLoader = document.getElementById('submitLoader');

  if (!form) return;

  // Validasi real-time
  const requiredFields = {
    name:     { el: document.getElementById('name'),     errEl: document.getElementById('nameError'),     msg: 'Nama lengkap wajib diisi.' },
    phone:    { el: document.getElementById('phone'),    errEl: document.getElementById('phoneError'),    msg: 'Nomor HP wajib diisi.' },
    village:  { el: document.getElementById('village'),  errEl: document.getElementById('villageError'),  msg: 'Nama desa wajib diisi.' },
    products: { el: document.getElementById('products'), errEl: document.getElementById('productsError'), msg: 'Produk wajib diisi.' },
  };

  Object.values(requiredFields).forEach(({ el, errEl, msg }) => {
    el.addEventListener('blur', () => validateField(el, errEl, msg));
    el.addEventListener('input', () => {
      if (el.classList.contains('error')) validateField(el, errEl, msg);
    });
  });

  function validateField(el, errEl, msg) {
    const valid = el.value.trim().length > 0;
    el.classList.toggle('error', !valid);
    errEl.textContent = valid ? '' : msg;
    return valid;
  }

  function validateAll() {
    let ok = true;
    Object.values(requiredFields).forEach(({ el, errEl, msg }) => {
      if (!validateField(el, errEl, msg)) ok = false;
    });
    return ok;
  }

  function showAlert(type, message) {
    alert.className = 'form-alert ' + type;
    alert.textContent = message;
    alert.hidden = false;
    alert.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitText.hidden = loading;
    submitLoader.hidden = !loading;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alert.hidden = true;

    if (!validateAll()) {
      showAlert('error', '⚠️ Harap lengkapi semua kolom yang wajib diisi.');
      return;
    }

    setLoading(true);

    const data = {
      name:       document.getElementById('name').value.trim(),
      phone:      document.getElementById('phone').value.trim(),
      email:      document.getElementById('email').value.trim(),
      sellerType: document.getElementById('sellerType').value,
      village:    document.getElementById('village').value.trim(),
      district:   document.getElementById('district').value.trim(),
      products:   document.getElementById('products').value.trim(),
      area:       document.getElementById('area').value.trim(),
      experience: document.getElementById('experience').value,
    };

    try {
      const res = await fetch('/api/farmers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        showAlert(
          'success',
          '✅ Pendaftaran berhasil! Tim SegarDesa akan menghubungi Anda melalui WhatsApp dalam 1×24 jam.'
        );
        form.reset();
      } else {
        const err = await res.json().catch(() => ({}));
        showAlert('error', '❌ ' + (err.error || 'Terjadi kesalahan. Silakan coba lagi.'));
      }
    } catch {
      showAlert('error', '❌ Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      setLoading(false);
    }
  });
})();
