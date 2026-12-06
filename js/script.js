document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Header Scroll State & Active Nav Link
    const header = document.getElementById('header');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('main section[id]');

    function updateHeaderOnScroll() {
        if (!header) return;
        header.classList.toggle('scrolled', window.scrollY > 30);
    }
    window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });
    updateHeaderOnScroll();

    const navObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const id = entry.target.getAttribute('id');
                    navLinks.forEach((link) => {
                        link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                    });
                }
            });
        },
        { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((sec) => navObserver.observe(sec));

    // 2. Mobile Menu Toggle
    const menuToggle = document.getElementById('menuToggle');
    const navOverlay = document.getElementById('navOverlay');
    const navItems = document.querySelectorAll('.nav-item');

    function closeMobileMenu() {
        if (!menuToggle || !navOverlay) return;
        menuToggle.classList.remove('active');
        navOverlay.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
        navOverlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    if (menuToggle && navOverlay) {
        menuToggle.addEventListener('click', () => {
            const isOpen = navOverlay.classList.toggle('active');
            menuToggle.classList.toggle('active', isOpen);
            menuToggle.setAttribute('aria-expanded', String(isOpen));
            navOverlay.setAttribute('aria-hidden', String(!isOpen));
            document.body.style.overflow = isOpen ? 'hidden' : '';
        });

        navItems.forEach((item) => item.addEventListener('click', closeMobileMenu));
    }

    // 3. Hero Ambient Spotlight (Pointer-Driven)
    const hero = document.getElementById('hero');
    const heroSpotlight = document.getElementById('heroSpotlight');
    if (hero && heroSpotlight && !prefersReducedMotion) {
        hero.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            const rect = hero.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            heroSpotlight.style.left = `${x}%`;
            heroSpotlight.style.top = `${y}%`;
        });
    }

    // 4. Interactive 3D Kinetic Photo Deck
    const photoDeck = document.getElementById('photoDeck');
    const deckCards = Array.from(document.querySelectorAll('.deck-card'));
    const deckDots = Array.from(document.querySelectorAll('.deck-dot'));
    const deckCounter = document.getElementById('deckCounter');
    const deckCaption = document.getElementById('deckCaption');
    const prevBtn = document.getElementById('deckPrev');
    const nextBtn = document.getElementById('deckNext');
    const expandBtn = document.getElementById('deckExpandBtn');

    // Lightbox elements
    const lightbox = document.getElementById('photoLightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCaption = document.getElementById('lightboxCaption');
    const lightboxClose = document.getElementById('lightboxClose');

    let currentIndex = 0;
    let autoPlayTimer = null;
    let isPaused = false;
    const totalSlides = deckCards.length;
    const AUTO_INTERVAL = 4600;

    function restartActiveDotAnimation() {
        deckDots.forEach((dot, idx) => {
            dot.classList.remove('is-active');
            if (idx === currentIndex) {
                void dot.offsetWidth; // Force reflow to restart progress bar cleanly
                dot.classList.add('is-active');
            }
        });
    }

    function renderDeck(nextIndex, animateLeave = true) {
        if (!totalSlides) return;
        const normalized = ((nextIndex % totalSlides) + totalSlides) % totalSlides;
        const previousIndex = currentIndex;
        currentIndex = normalized;

        deckCards.forEach((card, idx) => {
            card.classList.remove('is-active', 'is-next', 'is-back', 'is-leaving');

            if (animateLeave && idx === previousIndex && previousIndex !== currentIndex) {
                card.classList.add('is-leaving');
                window.setTimeout(() => {
                    card.classList.remove('is-leaving');
                    const offset = (idx - currentIndex + totalSlides) % totalSlides;
                    if (offset === 1) card.classList.add('is-next');
                    else if (offset === 2) card.classList.add('is-back');
                }, 480);
                return;
            }

            const offset = (idx - currentIndex + totalSlides) % totalSlides;
            if (offset === 0) card.classList.add('is-active');
            else if (offset === 1) card.classList.add('is-next');
            else card.classList.add('is-back');
        });

        const activeCard = deckCards[currentIndex];
        if (deckCounter) {
            deckCounter.textContent = `0${currentIndex + 1} / 0${totalSlides}`;
        }
        if (deckCaption && activeCard) {
            deckCaption.textContent = activeCard.dataset.caption || '';
        }

        restartActiveDotAnimation();
    }

    function stopAutoPlay() {
        if (autoPlayTimer) {
            window.clearInterval(autoPlayTimer);
            autoPlayTimer = null;
        }
    }

    function startAutoPlay() {
        stopAutoPlay();
        if (prefersReducedMotion || isPaused || totalSlides <= 1) return;
        autoPlayTimer = window.setInterval(() => {
            renderDeck(currentIndex + 1, true);
        }, AUTO_INTERVAL);
    }

    function goToSlide(targetIndex) {
        if (targetIndex === currentIndex) return;
        renderDeck(targetIndex, true);
        startAutoPlay();
    }

    if (photoDeck && totalSlides) {
        renderDeck(0, false);
        startAutoPlay();

        if (prevBtn) {
            prevBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                goToSlide(currentIndex - 1);
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                goToSlide(currentIndex + 1);
            });
        }

        deckDots.forEach((dot) => {
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = Number(dot.dataset.slide);
                if (!Number.isNaN(idx)) goToSlide(idx);
            });
        });

        deckCards.forEach((card) => {
            card.addEventListener('click', () => {
                goToSlide(currentIndex + 1);
            });
        });

        // Pause on hover/focus
        photoDeck.addEventListener('mouseenter', () => {
            isPaused = true;
            photoDeck.classList.add('is-paused');
            stopAutoPlay();
        });

        photoDeck.addEventListener('mouseleave', () => {
            isPaused = false;
            photoDeck.classList.remove('is-paused');
            photoDeck.style.setProperty('--tilt-x', '0deg');
            photoDeck.style.setProperty('--tilt-y', '0deg');
            startAutoPlay();
        });

        // 3D Tilt & Specular Sheen
        if (!prefersReducedMotion) {
            photoDeck.addEventListener('pointermove', (e) => {
                if (e.pointerType !== 'mouse') return;
                const rect = photoDeck.getBoundingClientRect();
                const relX = (e.clientX - rect.left) / rect.width;
                const relY = (e.clientY - rect.top) / rect.height;
                const tiltY = (relX - 0.5) * 11;
                const tiltX = (0.5 - relY) * 11;

                photoDeck.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
                photoDeck.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
                photoDeck.style.setProperty('--sheen-x', `${(relX * 100).toFixed(1)}%`);
                photoDeck.style.setProperty('--sheen-y', `${(relY * 100).toFixed(1)}%`);
            });
        }

        // Keyboard navigation
        photoDeck.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                goToSlide(currentIndex + 1);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goToSlide(currentIndex - 1);
            }
        });

        // Touch swipe support
        let touchStartX = 0;
        photoDeck.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].clientX;
        }, { passive: true });

        photoDeck.addEventListener('touchend', (e) => {
            const deltaX = e.changedTouches[0].clientX - touchStartX;
            if (Math.abs(deltaX) > 40) {
                goToSlide(deltaX < 0 ? currentIndex + 1 : currentIndex - 1);
            }
        }, { passive: true });

        // Pause when tab is hidden
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stopAutoPlay();
            else startAutoPlay();
        });
    }

    // 5. Photo Lightbox
    function openLightbox() {
        const activeCard = deckCards[currentIndex];
        if (!lightbox || !lightboxImg || !activeCard) return;
        const img = activeCard.querySelector('img');
        if (!img) return;
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;
        if (lightboxCaption) {
            lightboxCaption.textContent = activeCard.dataset.caption || '';
        }
        lightbox.classList.add('is-open');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        isPaused = true;
        stopAutoPlay();
    }

    function closeLightbox() {
        if (!lightbox) return;
        lightbox.classList.remove('is-open');
        lightbox.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        isPaused = false;
        startAutoPlay();
    }

    if (expandBtn) {
        expandBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openLightbox();
        });
    }

    if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
    }

    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) closeLightbox();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (lightbox && lightbox.classList.contains('is-open')) closeLightbox();
            if (navOverlay && navOverlay.classList.contains('active')) closeMobileMenu();
        }
    });

    // 6. Typing Effect
    const typingText = document.querySelector('.typing-text');
    if (typingText && !prefersReducedMotion) {
        const words = ['Creative Designer', 'Web Developer', 'Systems Thinker'];
        let wordIndex = 0;
        let charIndex = words[0].length;
        let isDeleting = true;

        function typeLoop() {
            const currentWord = words[wordIndex];
            let delay = isDeleting ? 48 : 95;

            if (isDeleting) {
                charIndex--;
                typingText.textContent = currentWord.substring(0, charIndex);
            } else {
                charIndex++;
                typingText.textContent = currentWord.substring(0, charIndex);
            }

            if (!isDeleting && charIndex === currentWord.length) {
                isDeleting = true;
                delay = 2100;
            } else if (isDeleting && charIndex === 0) {
                isDeleting = false;
                wordIndex = (wordIndex + 1) % words.length;
                delay = 420;
            }

            window.setTimeout(typeLoop, delay);
        }

        window.setTimeout(typeLoop, 2200);
    }

    // 7. Scroll Reveal for Sections (never hides sections already above/in view)
    const revealSections = document.querySelectorAll('.reveal-section');
    function revealVisibleSections() {
        const triggerBottom = window.innerHeight * 0.95;
        revealSections.forEach((sec) => {
            if (!sec.classList.contains('js-reveal') || sec.classList.contains('is-visible')) return;
            const rect = sec.getBoundingClientRect();
            if (rect.top <= triggerBottom) {
                sec.classList.add('is-visible');
            }
        });
    }

    function initScrollReveal() {
        if (prefersReducedMotion || !('IntersectionObserver' in window)) return;
        const sectionObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        sectionObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.04, rootMargin: '0px 0px -24px 0px' }
        );

        revealSections.forEach((sec) => {
            const rect = sec.getBoundingClientRect();
            // Only animate sections strictly below the initial viewport
            if (rect.top > window.innerHeight * 0.95) {
                sec.classList.add('js-reveal');
                sectionObserver.observe(sec);
            }
        });

        window.addEventListener('scroll', revealVisibleSections, { passive: true });
        window.addEventListener('hashchange', revealVisibleSections);
    }

    window.addEventListener('load', () => {
        updateHeaderOnScroll();
        initScrollReveal();
    });

    // 8. Contact Form (Static-Friendly Mailto Draft)
    const contactForm = document.getElementById('contactForm');
    const formFeedback = document.getElementById('formFeedback');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('contactName').value.trim();
            const email = document.getElementById('contactEmail').value.trim();
            const message = document.getElementById('contactMessage').value.trim();

            if (!name || !email || !message) {
                if (formFeedback) formFeedback.textContent = 'Please fill in all fields before sending.';
                return;
            }

            const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
            const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
            if (formFeedback) {
                formFeedback.textContent = 'Opening your email client with a pre-filled message...';
            }
            window.location.href = `mailto:ashutosh@example.com?subject=${subject}&body=${body}`;
        });
    }
});
