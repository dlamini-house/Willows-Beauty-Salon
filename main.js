(() => {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileView = window.matchMedia('(max-width: 768px)');
  // Scroll-pinned cinematic scenes are reserved for larger screens with a mouse/trackpad.
  const cinematicView = window.matchMedia('(min-width: 1025px) and (hover: hover) and (pointer: fine)');

  // A short brand reveal on entry; never delay the page for visitors who prefer reduced motion.
  const intro = document.querySelector('.page-intro');
  if (intro) {
    if (reducedMotion.matches) intro.classList.add('is-done');
    else window.setTimeout(() => intro.classList.add('is-done'), 1550);
  }

  // The header is styled solid from the start; only the back-to-top button reacts to scrolling.
  const backTop = document.querySelector('.back-top');
  const updateScrollUI = () => {
    backTop?.classList.toggle('is-visible', window.scrollY > 650);
  };
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();
  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' }));

  // Full-screen mobile navigation remains keyboard accessible and closes after anchor selection.
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  const setMenu = (open) => {
    menuToggle?.setAttribute('aria-expanded', String(open));
    menuToggle?.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    nav?.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  };
  menuToggle?.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', () => { if (!mobileView.matches) setMenu(false); });

  // Keep video off on small screens and constrained connections; the poster/still image is the fallback.
  const video = document.querySelector('.hero-video');
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (video && (mobileView.matches || reducedMotion.matches || connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType))) {
    video.pause();
    video.removeAttribute('autoplay');
    video.hidden = true;
  }

  // Set the date input minimum using local calendar dates, avoiding UTC timezone shifts.
  const dateInput = document.querySelector('#date');
  const dateError = document.querySelector('#date-error');
  const twoDaysAhead = () => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + 2);
    return date;
  };
  const asInputDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  if (dateInput) dateInput.min = asInputDate(twoDaysAhead());
  const showDateError = (message = '') => {
    if (dateError) dateError.textContent = message;
    dateInput?.setAttribute('aria-invalid', String(Boolean(message)));
  };
  dateInput?.addEventListener('input', () => {
    showDateError(dateInput.value && dateInput.value < asInputDate(twoDaysAhead())
      ? 'Please choose a date at least 2 days from today.' : '');
  });

  const form = document.querySelector('#booking-form');
  const formStatus = document.querySelector('#form-status');
  const formatDateZA = (inputValue) => {
    const [year, month, day] = inputValue.split('-');
    return `${day}/${month}/${year}`;
  };
  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    formStatus.textContent = '';
    const dateValue = dateInput?.value || '';
    if (dateValue < asInputDate(twoDaysAhead())) {
      showDateError('Please choose a date at least 2 days from today.');
      dateInput?.focus();
      return;
    }
    showDateError('');
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const phone = String(data.get('phone')).trim();
    const service = String(data.get('service'));
    const date = formatDateZA(dateValue);
    const time = String(data.get('time'));
    const notes = String(data.get('notes') || '').trim();
    const message = `Hi Willows! I'd like to book a ${service} on ${date} at ${time}. Name: ${name}. Phone: ${phone}.${notes ? ` Notes: ${notes}` : ''}`;
    window.open(`https://wa.me/27710392095?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    formStatus.textContent = 'Your booking request is ready in WhatsApp. Please send it to confirm.';
  });

  // Service cards preselect the matching option in the appointment form.
  document.querySelectorAll('[data-service]').forEach((link) => {
    link.addEventListener('click', () => {
      const select = document.querySelector('#service');
      if (select) select.value = link.dataset.service;
    });
  });

  // Filterable, keyboard-operable image lightbox. Native dialog handles Escape and focus return.
  const galleryTiles = [...document.querySelectorAll('.gallery-tile')];
  const filterButtons = [...document.querySelectorAll('.filter-button')];
  filterButtons.forEach((button) => button.addEventListener('click', () => {
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    galleryTiles.forEach((tile) => tile.classList.toggle('is-hidden', button.dataset.filter !== 'all' && tile.dataset.category !== button.dataset.filter));
  }));
  const lightbox = document.querySelector('.lightbox');
  const lightboxImage = lightbox?.querySelector('img');
  const lightboxCaption = lightbox?.querySelector('.lightbox-caption');
  let visibleTiles = galleryTiles;
  let currentImage = 0;
  const refreshVisibleTiles = () => { visibleTiles = galleryTiles.filter((tile) => !tile.classList.contains('is-hidden')); };
  const showLightboxImage = (index) => {
    refreshVisibleTiles();
    if (!visibleTiles.length || !lightboxImage) return;
    currentImage = (index + visibleTiles.length) % visibleTiles.length;
    const tile = visibleTiles[currentImage];
    const source = tile.dataset.full || tile.querySelector('img')?.src;
    lightboxImage.src = source;
    lightboxImage.alt = tile.querySelector('img')?.alt || 'Willows Beauty Salon gallery image';
    if (lightboxCaption) lightboxCaption.textContent = lightboxImage.alt;
  };
  galleryTiles.forEach((tile) => tile.addEventListener('click', () => {
    refreshVisibleTiles();
    showLightboxImage(visibleTiles.indexOf(tile));
    lightbox?.showModal();
  }));
  lightbox?.querySelector('.lightbox-close')?.addEventListener('click', () => lightbox.close());
  lightbox?.querySelector('.lightbox-prev')?.addEventListener('click', () => showLightboxImage(currentImage - 1));
  lightbox?.querySelector('.lightbox-next')?.addEventListener('click', () => showLightboxImage(currentImage + 1));
  lightbox?.addEventListener('click', (event) => { if (event.target === lightbox) lightbox.close(); });
  lightbox?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') showLightboxImage(currentImage - 1);
    if (event.key === 'ArrowRight') showLightboxImage(currentImage + 1);
  });

  // Desktop review controls and touch-friendly single-card layout on narrow viewports.
  const reviewTrack = document.querySelector('.review-track');
  const reviewCards = [...document.querySelectorAll('.review-card')];
  const reviewCount = document.querySelector('.slider-count');
  let reviewIndex = 0;
  const renderReviews = () => {
    if (!reviewTrack || !reviewCards.length) return;
    if (mobileView.matches) reviewTrack.style.transform = `translateX(-${reviewIndex * 100}%)`;
    else reviewTrack.style.transform = '';
    if (reviewCount) reviewCount.textContent = `${String(reviewIndex + 1).padStart(2, '0')} / ${String(reviewCards.length).padStart(2, '0')}`;
  };
  document.querySelector('.slider-prev')?.addEventListener('click', () => { reviewIndex = (reviewIndex - 1 + reviewCards.length) % reviewCards.length; renderReviews(); });
  document.querySelector('.slider-next')?.addEventListener('click', () => { reviewIndex = (reviewIndex + 1) % reviewCards.length; renderReviews(); });
  window.addEventListener('resize', renderReviews);
  renderReviews();

  // Swipe left/right between reviews on touch screens.
  const reviewSlider = document.querySelector('.review-slider');
  let touchStartX = null;
  reviewSlider?.addEventListener('touchstart', (event) => { touchStartX = event.touches[0].clientX; }, { passive: true });
  reviewSlider?.addEventListener('touchend', (event) => {
    if (touchStartX === null || !mobileView.matches || !reviewCards.length) return;
    const distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 45) {
      reviewIndex = (reviewIndex + (distance < 0 ? 1 : -1) + reviewCards.length) % reviewCards.length;
      renderReviews();
    }
    touchStartX = null;
  }, { passive: true });

  // Phones and tablets: each service scene crossfades through its images (with a slow zoom) while on screen.
  if (!reducedMotion.matches && !cinematicView.matches && 'IntersectionObserver' in window) {
    document.querySelectorAll('.cinema-scene').forEach((scene) => {
      const images = [...scene.querySelectorAll('.scene-image')];
      if (images.length < 2) return;
      let current = Math.max(0, images.findIndex((image) => image.classList.contains('is-active')));
      let timer = null;
      const next = () => {
        images[current].classList.remove('is-active');
        current = (current + 1) % images.length;
        images[current].classList.add('is-active');
      };
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !timer) timer = window.setInterval(next, 4200);
        if (!entry.isIntersecting && timer) { window.clearInterval(timer); timer = null; }
      }, { threshold: 0.25 }).observe(scene);
    });
  }

  // Cinematic pinned scenes on desktop only; touch devices and reduced-motion visitors get readable panels.
  if (window.gsap && window.ScrollTrigger && !reducedMotion.matches && cinematicView.matches) {
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('.cinema-scene').forEach((scene) => {
      const images = [...scene.querySelectorAll('.scene-image')];
      const cards = [...scene.querySelectorAll('.service-card')];
      const bars = scene.querySelectorAll('.letterbox');
      const copy = scene.querySelector('.scene-copy');
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: scene, start: 'top top', end: '+=150%', scrub: 1, pin: true, anticipatePin: 1 }
      });
      timeline.fromTo(bars, { height: 0 }, { height: '4.5vh', duration: .12, ease: 'power2.out' }, 0);
      timeline.fromTo(copy, { y: 45, opacity: 0 }, { y: 0, opacity: 1, duration: .22 }, .1);
      timeline.fromTo(cards, { y: 70, opacity: 0 }, { y: 0, opacity: 1, stagger: .1, duration: .45, ease: 'power2.out' }, .24);
      images.slice(1).forEach((image, index) => {
        const previous = images[index];
        timeline.to(previous, { opacity: 0, duration: .16 }, .55 + index * .2);
        timeline.to(image, { opacity: 1, scale: 1.12, duration: .18 }, .55 + index * .2);
      });
      timeline.to(bars, { height: 0, duration: .12 }, .92);
    });
    gsap.utils.toArray('.section-heading').forEach((heading) => gsap.from(heading, {
      y: 24, opacity: 0, duration: .8, ease: 'power2.out',
      scrollTrigger: { trigger: heading, start: 'top 88%', once: true }
    }));
  }
})();
