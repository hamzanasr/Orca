/**
 * Application logic for Jeddah Yacht & Boat Rental (Orca Marine Trips)
 * Handles UI interactions, gallery filtering, dynamic pricing calculator, and WhatsApp booking.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --------------------------------------------------------------------------
    // 1. Mobile Navigation Menu Toggle
    // --------------------------------------------------------------------------
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mainNav = document.getElementById('mainNav');
    const navOverlay = document.getElementById('navOverlay');

    function closeNav() {
        mainNav.classList.remove('active');
        navOverlay.classList.remove('active');
        mobileMenuBtn.querySelector('i').className = 'fa-solid fa-bars';
        document.body.style.overflow = '';
    }

    if (mobileMenuBtn && mainNav) {
        mobileMenuBtn.addEventListener('click', () => {
            const isOpen = mainNav.classList.toggle('active');
            navOverlay.classList.toggle('active', isOpen);
            const icon = mobileMenuBtn.querySelector('i');
            icon.className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
            document.body.style.overflow = isOpen ? 'hidden' : '';
        });

        navOverlay.addEventListener('click', closeNav);

        const navLinks = mainNav.querySelectorAll('a');
        navLinks.forEach(link => link.addEventListener('click', closeNav));
    }

    // ── High-Performance Scroll-Spy (Nav & Categories) without Forced Reflow ──
    const sections = document.querySelectorAll('section');
    const scrollLinks = document.querySelectorAll('.nav-link');
    let isScrollTicking = false;
    let activeNavId = '';
    let activeCatId = '';

    let sectionOffsets = [];
    let categoryOffsets = [];

    function cacheLayoutOffsets() {
        if (sections.length === 0) return;
        sectionOffsets = Array.from(sections).map(function(sec) {
            return {
                id: sec.getAttribute('id'),
                top: sec.getBoundingClientRect().top + window.pageYOffset
            };
        });
        const categorySections = document.querySelectorAll('.category-section');
        categoryOffsets = Array.from(categorySections).map(function(sec) {
            return {
                id: sec.getAttribute('id'),
                top: sec.getBoundingClientRect().top + window.pageYOffset
            };
        });
    }

    if (sections.length > 0) {
        // Cache layout offsets on load/resize - NEVER read offsetTop inside scroll listener
        cacheLayoutOffsets();
        window.addEventListener('resize', cacheLayoutOffsets, { passive: true });
        window.addEventListener('orientationchange', cacheLayoutOffsets, { passive: true });

        const updateActiveScrollState = () => {
            const scrollY = window.pageYOffset || document.documentElement.scrollTop;

            // Update main navigation active state
            let currentNav = '';
            for (let i = 0; i < sectionOffsets.length; i++) {
                if (scrollY >= sectionOffsets[i].top - 100) {
                    currentNav = sectionOffsets[i].id;
                }
            }
            if (currentNav && currentNav !== activeNavId) {
                activeNavId = currentNav;
                scrollLinks.forEach(link => {
                    const href = link.getAttribute('href');
                    link.classList.toggle('active', href === `#${currentNav}` || href.substring(1) === currentNav);
                });
            }

            // Update category tabs active state if present
            const tabBtns = document.querySelectorAll('.packages-tabs .tab-btn');
            if (categoryOffsets.length > 0 && tabBtns.length > 0) {
                let currentCat = '';
                for (let j = 0; j < categoryOffsets.length; j++) {
                    if (scrollY >= categoryOffsets[j].top - 120) {
                        currentCat = categoryOffsets[j].id;
                    }
                }
                if (currentCat && currentCat !== activeCatId) {
                    activeCatId = currentCat;
                    tabBtns.forEach(btn => {
                        btn.classList.toggle('active', btn.getAttribute('href') === `#${currentCat}`);
                    });
                }
            }

            isScrollTicking = false;
        };

        window.addEventListener('scroll', () => {
            if (!isScrollTicking) {
                window.requestAnimationFrame(updateActiveScrollState);
                isScrollTicking = true;
            }
        }, { passive: true });
    }

    // --------------------------------------------------------------------------
    // 1.5. Card Image Slider Controls
    // --------------------------------------------------------------------------
    const sliders = document.querySelectorAll('.package-slider');
    sliders.forEach(slider => {
        const slides = slider.querySelectorAll('.slide');
        
        if (slides.length <= 1) {
            // If only 1 image, display counter as "1 / 1"
            const counter = document.createElement('div');
            counter.className = 'slider-counter';
            counter.textContent = '1 / 1';
            slider.appendChild(counter);
            return;
        }

        // Dynamically inject prev/next buttons with accessible names & 48px touch targets
        const isAr = document.documentElement.lang !== 'en';
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'slider-btn prev-btn';
        prevBtn.setAttribute('aria-label', isAr ? 'الصورة السابقة' : 'Previous slide');
        prevBtn.title = isAr ? 'الصورة السابقة' : 'Previous slide';
        prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i><span class="sr-only">' + (isAr ? 'السابق' : 'Previous') + '</span>';
        slider.appendChild(prevBtn);

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'slider-btn next-btn';
        nextBtn.setAttribute('aria-label', isAr ? 'الصورة التالية' : 'Next slide');
        nextBtn.title = isAr ? 'الصورة التالية' : 'Next slide';
        nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i><span class="sr-only">' + (isAr ? 'التالي' : 'Next') + '</span>';
        slider.appendChild(nextBtn);

        // Dynamically inject image counter
        const counter = document.createElement('div');
        counter.className = 'slider-counter';
        slider.appendChild(counter);
        
        let currentSlide = 0;
        
        function updateSlides() {
            slides.forEach((slide, idx) => {
                if (idx === currentSlide) {
                    slide.classList.add('active');
                } else {
                    slide.classList.remove('active');
                }
            });
            counter.textContent = `${currentSlide + 1} / ${slides.length}`;
        }
        
        function nextSlide() {
            currentSlide = (currentSlide + 1) % slides.length;
            updateSlides();
        }
        
        function prevSlide() {
            currentSlide = (currentSlide - 1 + slides.length) % slides.length;
            updateSlides();
        }
        
        nextBtn.addEventListener('click', nextSlide);
        prevBtn.addEventListener('click', prevSlide);
        
        // Touch Swipe Support for iOS, Android and iPads
        let touchStartX = 0;
        let touchStartY = 0;
        slider.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches.length > 0) {
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
            }
        }, { passive: true });

        slider.addEventListener('touchend', (e) => {
            if (e.changedTouches && e.changedTouches.length > 0) {
                const diffX = e.changedTouches[0].clientX - touchStartX;
                const diffY = e.changedTouches[0].clientY - touchStartY;
                if (Math.abs(diffX) > 35 && Math.abs(diffX) > Math.abs(diffY)) {
                    if (diffX < 0) nextSlide();
                    else prevSlide();
                }
            }
        }, { passive: true });

        // Initial setup
        updateSlides();
    });

    // --------------------------------------------------------------------------
    // 2. Interactive Photo Gallery Filtering & Lightbox
    // --------------------------------------------------------------------------
    const filterButtons = document.querySelectorAll('.filter-btn');
    const galleryItems = document.querySelectorAll('.gallery-item');

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filterValue = btn.getAttribute('data-filter');

            galleryItems.forEach(item => {
                if (filterValue === 'all' || item.getAttribute('data-category') === filterValue) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    });

    // Lightbox Modal
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImg');
    const captionText = document.getElementById('caption');
    const closeModal = document.querySelector('.close-modal');

    galleryItems.forEach(item => {
        item.addEventListener('click', () => {
            const img = item.querySelector('img');
            const overlayTitle = item.querySelector('.gallery-overlay h3');
            const overlayText = item.querySelector('.gallery-overlay p');
            
            if (modal && modalImg && captionText) {
                modal.style.display = 'block';
                modalImg.src = img.src;
                captionText.innerHTML = `<strong>${overlayTitle.textContent}</strong><br>${overlayText.textContent}`;
            }
        });
    });

    if (closeModal && modal) {
        closeModal.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }

    // --------------------------------------------------------------------------
    // 2.5. Tab Control for Packages Section
    // --------------------------------------------------------------------------
    // ── Packages Tab Scroll Navigation and Scroll-Spy ──
    const tabBtns = document.querySelectorAll('.packages-tabs .tab-btn');
    const categorySections = document.querySelectorAll('.category-section');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = btn.getAttribute('href');
            const targetSec = document.querySelector(targetId);
            if (targetSec) {
                const headerOffset = 100;
                const elementPosition = targetSec.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });


    // --------------------------------------------------------------------------
    // 3. Dynamic Pricing Calculator & WhatsApp Booking Link Generator
    // --------------------------------------------------------------------------
    
    // Trip options mapping to vessel types
    const tripOptions = {
        'nardo': [
            { id: 'bayadah-6', name: 'رحلة جزيرة بياضة (6 ساعات - تبدأ من 3,680 ريال)', duration: 6 },
            { id: 'abu-tair-6', name: 'رحلة جزيرة أبو طير (6 ساعات - تبدأ من 3,980 ريال)', duration: 6 },
            { id: 'bayadah-9', name: 'رحلة جزيرة بياضة ممددة (9 ساعات - تبدأ من 4,380 ريال)', duration: 9 },
            { id: 'fishing-add', name: 'رحلة صيد ومغامرات (ساعة صيد إضافية +300 ريال على بياضة)', duration: 7 },
            { id: 'creek', name: 'جولة الخور / شرم أبحر (الساعة الأولى 680 / الإضافية 580 ريال)', duration: 1 }
        ],
        'tam': [
            { id: 'bayadah-6', name: 'رحلة جزيرة بياضة (6 ساعات - تبدأ من 1,880 ريال)', duration: 6 },
            { id: 'abu-tair-6', name: 'رحلة جزيرة أبو طير (6 ساعات - تبدأ من 2,080 ريال)', duration: 6 },
            { id: 'bayadah-9', name: 'رحلة جزيرة بياضة ممددة (9 ساعات - تبدأ من 2,380 ريال)', duration: 9 },
            { id: 'creek', name: 'جولة الخور / شرم أبحر (580 ريال/ساعة)', duration: 1 }
        ],
        'barbaros': [
            { id: 'bayadah-pkg1', name: 'رحلة بياضة — باقة عادية (6 ساعات - تبدأ من 1,980 ريال)', duration: 6 },
            { id: 'abu-tair-pkg1', name: 'رحلة جزيرة أبو طير — باقة عادية (+300 ريال خصوصية - تبدأ من 2,280 ريال)', duration: 6 },
            { id: 'bayadah-pkg2', name: 'رحلة بياضة — باقة VIP فقط حتى 10 أشخاص (6 ساعات - تبدأ من 2,980 ريال)', duration: 6 },
            { id: 'abu-tair-pkg2', name: 'رحلة جزيرة أبو طير — باقة VIP فقط حتى 10 أشخاص (+300 ريال - تبدأ من 3,280 ريال)', duration: 6 },
            { id: 'creek', name: 'جولة النزهة في الخور / شرم أبحر (580 ريال/ساعة)', duration: 1 }
        ],
        'qimat-al-fawz-pentos': [
            { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 1,980 ريال)', basePriceWeekday: 1980, basePriceWeekend: 2180, duration: 6 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 2,280 ريال)', basePriceWeekday: 2280, basePriceWeekend: 2480, duration: 6 },
            { id: 'fishing-6', name: 'رحلة صيد (6 ساعات - 1,980 ريال)', basePriceWeekday: 1980, basePriceWeekend: 2180, duration: 6 },
            { id: 'fishing-8', name: 'رحلة صيد (8 ساعات - 2,280 ريال)', basePriceWeekday: 2280, basePriceWeekend: 2480, duration: 8 },
            { id: 'fishing-10', name: 'رحلة صيد (10 ساعات - 2,480 ريال)', basePriceWeekday: 2480, basePriceWeekend: 2680, duration: 10 },
            { id: 'fishing-12', name: 'رحلة صيد (12 ساعة - 2,680 ريال)', basePriceWeekday: 2680, basePriceWeekend: 2880, duration: 12 },
            { id: 'creek', name: 'جولة الخور / شرم أبحر (0.5 – 6 ساعات)', duration: 1 }
        ],
        'aqua': [
            { id: 'bayadah-6', name: 'رحلة جزيرة بياضة (6 ساعات - 29,980 ريال حتى 25 شخصاً)', duration: 6 },
            { id: 'creek-hourly', name: 'رحلة الخور (6,500 ريال/ساعة - بحد أدنى 3 ساعات حتى 70 شخصاً)' }
        ],
        'large-yacht': [
            { id: 'bayadah-hourly', name: 'رحلة بياضة (ساعة - بحد أدنى ساعتين)', hourlyPriceWeekday: 1980, hourlyPriceWeekend: 2180 },
            { id: 'abu-tair-hourly', name: 'رحلة جزيرة أبو طير (ساعة - بحد أدنى ساعتين (+300 ريال/رحلة))', hourlyPriceWeekday: 2280, hourlyPriceWeekend: 2480 },
            { id: 'creek-hourly', name: 'رحلة خور (ساعة - بحد أدنى ساعتين)', hourlyPriceWeekday: 2000, hourlyPriceWeekend: 2200 }
        ],
        'baby-yacht-ambassador': [
            { id: 'bayadah', name: 'رحلة بياضة (6 ساعات)', basePriceWeekday: 2980, basePriceWeekend: 3280, duration: 6 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 3,280 ريال)', basePriceWeekday: 3280, basePriceWeekend: 3580, duration: 6 },
            { id: 'trolling', name: 'صيد ترولنق (6 ساعات)', basePriceWeekday: 3180, basePriceWeekend: 3480, duration: 6 },
            { id: 'creek', name: 'جولة الخور (0.5 – 6 ساعات)', duration: 1 }
        ],
        'baby-yacht-orax-40': [
            { id: 'bayadah', name: 'رحلة بياضة (6 ساعات - 4,080 ريال)', basePriceWeekday: 4080, basePriceWeekend: 4080, duration: 6 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 4,380 ريال)', basePriceWeekday: 4380, basePriceWeekend: 4380, duration: 6 },
            { id: 'creek', name: 'جولة الخور (0.5 – 6 ساعات)', duration: 1 }
        ],
        'mori': [
            { id: 'bayadah-6', name: 'رحلة جزيرة بياضة (6 ساعات - 6,980 ريال حتى 10 أشخاص)', duration: 6 },
            { id: 'abu-tair-6', name: 'رحلة جزيرة أبو طير (6 ساعات - 7,480 ريال حتى 10 أشخاص)', duration: 6 },
            { id: 'creek', name: 'نزهة الخور / شرم أبحر (980 ريال/ساعة)', duration: 1 }
        ],
        'atlas': [
            { id: 'bayadah-6', name: 'رحلة جزيرة بياضة (6 ساعات - تبدأ من 1,880 ريال)', duration: 6 },
            { id: 'abu-tair-6', name: 'رحلة جزيرة أبو طير (6 ساعات - تبدأ من 2,180 ريال)', duration: 6 },
            { id: 'creek', name: 'جولة الخور / شرم أبحر (480 ريال/ساعة)', duration: 1 }
        ],
        'speed-al-jawhari': [
            { id: 'creek', name: 'جولة الخور / شرم أبحر (480 ريال/ساعة)', duration: 1 }
        ],
        'orca-7': [
            { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1980, duration: 6 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 2,080 ريال)', basePriceWeekday: 2080, basePriceWeekend: 2280, duration: 6 },
            { id: 'khor-saud', name: 'رحلة خور سعود (6 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1980, duration: 6 },
            { id: 'fishing-6', name: 'رحلة صيد (6 ساعات - 1,880 ريال حتى 10 أشخاص)', basePriceWeekday: 1880, basePriceWeekend: 1880, duration: 6 },
            { id: 'sport-fishing', name: 'صيد رياضي (6 ساعات - 1,980 ريال حتى 6 أشخاص)', basePriceWeekday: 1980, basePriceWeekend: 1980, duration: 6 },
            { id: 'creek', name: 'جولة الخور / شرم أبحر (246 ريال نصف ساعة / 396 ريال الساعة)', duration: 1 }
        ],
        'lazurdi': [
            { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1980, duration: 6 },
            { id: 'khor-saud', name: 'رحلة خور سعود (6 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1980, duration: 6 },
            { id: 'creek', name: 'داخل خور أبحر (580 ريال/ساعة)', duration: 1 }
        ],
        'yamaha-jet': [
            { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 2,480 ريال)', basePriceWeekday: 2480, basePriceWeekend: 2680, duration: 6 },
            { id: 'khor-saud', name: 'رحلة خور سعود (6 ساعات - 1,980 ريال)', basePriceWeekday: 1980, basePriceWeekend: 2180, duration: 6 },
            { id: 'creek', name: 'داخل خور أبحر (780 ريال/ساعة - 880 بالويكند)', duration: 1 }
        ],
        'al-ameed': [
            { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 1,480 ريال)', basePriceWeekday: 1480, basePriceWeekend: 1780, duration: 6 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 2080, duration: 6 },
            { id: 'mix', name: 'مكس صيد + بياضة (6 ساعات - 1,950 ريال)', basePriceWeekday: 1950, basePriceWeekend: 2250, duration: 6 },
            { id: 'fishing', name: 'رحلة صيد فقط (وسط الأسبوع 12 ساعة / الويكند 10 ساعات)', basePriceWeekday: 1780, basePriceWeekend: 2080, duration: 12 },
            { id: 'creek', name: 'رحلة خور (0.5 – 6 ساعات)', duration: 1 }
        ],
                'seven-boat': [
            { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 1,280 ريال)', basePriceWeekday: 1280, basePriceWeekend: 1280, duration: 6 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 1,580 ريال)', basePriceWeekday: 1580, basePriceWeekend: 1580, duration: 6 },
            { id: 'fishing-6', name: 'رحلة صيد (6 ساعات - 1,380 ريال)', basePriceWeekday: 1380, basePriceWeekend: 1380, duration: 6 },
            { id: 'fishing-8', name: 'رحلة صيد (8 ساعات - 1,580 ريال)', basePriceWeekday: 1580, basePriceWeekend: 1580, duration: 8 },
            { id: 'fishing-10', name: 'رحلة صيد (10 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1780, duration: 10 },
            { id: 'fishing-12', name: 'رحلة صيد (12 ساعة - 1,980 ريال)', basePriceWeekday: 1980, basePriceWeekend: 1980, duration: 12 },
            { id: 'creek', name: 'جولة الخور / شرم أبحر (0.5 – 6 ساعات)', duration: 1 }
        ],
        'norseen-large': [
            { id: 'bayadah', name: 'رحلة بياضة (6 ساعات)', basePriceWeekday: 1780, basePriceWeekend: 1980, duration: 6 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات)', basePriceWeekday: 2080, basePriceWeekend: 2280, duration: 6 },
            { id: 'fishing-8', name: 'رحلة صيد (8 ساعات)', basePriceWeekday: 2080, basePriceWeekend: 2280, duration: 8 },
            { id: 'fishing-10', name: 'رحلة صيد (10 ساعات)', basePriceWeekday: 2280, basePriceWeekend: 2480, duration: 10 },
            { id: 'fishing-12', name: 'رحلة صيد (12 ساعة)', basePriceWeekday: 2480, basePriceWeekend: 2680, duration: 12 },
            { id: 'creek', name: 'رحلة خور (0.5 – 6 ساعات)', duration: 1 }
        ],
                'qimat-al-fawz': [
            { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 1,480 ريال)', basePriceWeekday: 1480, basePriceWeekend: 1480, duration: 6 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1780, duration: 6 },
            { id: 'fishing-6', name: 'رحلة صيد (6 ساعات - 1,580 ريال)', basePriceWeekday: 1580, basePriceWeekend: 1580, duration: 6 },
            { id: 'fishing-8', name: 'رحلة صيد (8 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1780, duration: 8 },
            { id: 'fishing-10', name: 'رحلة صيد (10 ساعات - 1,980 ريال)', basePriceWeekday: 1980, basePriceWeekend: 1980, duration: 10 },
            { id: 'fishing-12', name: 'رحلة صيد (12 ساعة - 2,180 ريال)', basePriceWeekday: 2180, basePriceWeekend: 2180, duration: 12 },
            { id: 'creek', name: 'جولة الخور / شرم أبحر (0.5 – 6 ساعات)', duration: 1 }
        ],
        'boat-51': [
            { id: 'fishing-8', name: 'رحلة صيد (8 ساعات)', basePriceWeekday: 1180, basePriceWeekend: 1280, duration: 8 },
            { id: 'fishing-10', name: 'رحلة صيد (10 ساعات)', basePriceWeekday: 1280, basePriceWeekend: 1380, duration: 10 },
            { id: 'fishing-12', name: 'رحلة صيد (12 ساعة)', basePriceWeekday: 1480, basePriceWeekend: 1580, duration: 12 },
            { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (8 ساعات - 1,580 ريال)', basePriceWeekday: 1580, basePriceWeekend: 1580, duration: 8 }
        ]
    };

    // Al-Amana fleet sharing the Atlas price list: Bayadah tiers by guest count,
    // Abu Tair +300, weekend +200, tow game add-on; water scooter only where available
    const amanaTierBoats = {
        'atlas':      { scooter: true },
        'jood-007':   { scooter: false },
        'al-jawhari': { scooter: false }
    };
    const amanaBayadahTiers = [[6, 1880], [8, 2080], [11, 2080]]; // [max guests, price]
    const amanaAddonPrices = { tow: 200, scooter: 380 };
    // Hourly creek rate (minimum 1 hour) and party decoration price for Al-Amana boats
    const amanaCreekRates = { 'mori': 980, 'atlas': 480, 'jood-007': 480, 'al-jawhari': 580, 'speed-al-jawhari': 480 };
    const decorPrices     = { 'mori': 300, 'atlas': 250, 'jood-007': 250, 'al-jawhari': 250, 'speed-al-jawhari': 250 };
    tripOptions['jood-007'] = JSON.parse(JSON.stringify(tripOptions['atlas']));
    // Al-Jawhari: flat prices for any group up to 11 guests, same price on weekends
    const amanaFlatPrices = { 'al-jawhari': { bayadah: 2480, abuTair: 2780 } };
    tripOptions['al-jawhari'] = [
        { id: 'bayadah-6', name: 'رحلة جزيرة بياضة (6 ساعات - 2,480 ريال)', duration: 6 },
        { id: 'abu-tair-6', name: 'رحلة جزيرة أبو طير (6 ساعات - 2,780 ريال)', duration: 6 },
        { id: 'creek', name: 'جولة الخور / شرم أبحر (580 ريال/ساعة)', duration: 1 }
    ];

    // Orca 7 sport boat: base covers 6 guests (+100 each, max 10; sport fishing max 6),
    // extra hours 180 SAR each (minimum 2), weekend +200 on island trips only,
    // swimming add-on 280 SAR on fishing trips
    const orca7 = { baseGuests: 6, extraGuest: 100, extraHour: 180, swim: 280, weekendTrips: ['bayadah', 'abu-tair', 'khor-saud'], fishingTrips: ['fishing-6', 'sport-fishing'] };
    const orca7PartyPrices = { decor: 200, full: 400 };
    // Jet boats (max 6 guests, flat price, weekend +200 on island trips): hourly creek rate
    // by day (minimum 1 hour)
    const jetBoatCreekRates = {
        'lazurdi':    { weekday: 580, weekend: 580 },
        'yamaha-jet': { weekday: 780, weekend: 880 }
    };

    // Creek price lookup based on vessel type and duration
    function getCreekPrice(vessel, hours, day) {
        if (amanaCreekRates[vessel]) {
            return amanaCreekRates[vessel] * Math.max(1, hours);
        }
        if (jetBoatCreekRates[vessel]) {
            return jetBoatCreekRates[vessel][day === 'weekend' ? 'weekend' : 'weekday'] * Math.max(1, hours);
        }
        if (vessel === 'nardo') {
            if (hours <= 0.5) return 340;
            return 680 + Math.max(0, hours - 1) * 580;
        }
        if (vessel === 'tam' || vessel === 'barbaros') {
            return 580 * Math.max(1, hours); // 580 per hour, minimum 1 full hour
        }
        // [hourly rate, half-hour rate]: each full hour at the hourly rate,
        // plus the half-hour rate for a remaining half hour
        const creekHalfHourRates = {
            'orca-7':                [396, 246],
            'qimat-al-fawz-pentos':  [450, 250],
            'baby-yacht-orax-40':    [1050, 700],
            'baby-yacht-ambassador': [980, 696],
            'large-yacht':           [480, 250],
            'al-ameed':              [380, 250],
            'norseen-large':         [480, 250],
            'fares-777':             [680, 350],
            'my-lady':               [580, 300]
        };
        const [hourly, half] = creekHalfHourRates[vessel]
            || (vessel.startsWith('baby-yacht') ? [480, 250] : [350, 180]); // regular boats: seven series, shaheen, bahr, al-noor...
        const fullHours = Math.floor(hours);
        return fullHours * hourly + (hours - fullHours >= 0.5 ? half : 0);
    }

    // Aliased vessels that share "seven-boat" pricing configuration
    const sevenAliases = ['seven-boat-2', 'seven-boat-3', 'various-boats', 'shaheen', 'bahr', 'al-noor-al-azraq', 'blue-light', 'bahr-boat'];
    sevenAliases.forEach(alias => {
        tripOptions[alias] = JSON.parse(JSON.stringify(tripOptions['seven-boat']));
    });

    // Large Boats aliases that share "al-ameed" pricing configuration
    const largeBoatAliases = [];
    largeBoatAliases.forEach(alias => {
        tripOptions[alias] = JSON.parse(JSON.stringify(tripOptions['al-ameed']));
    });

    // Southern Boats aliases that share "boat-51" pricing configuration
    const southernBoatAliases = ['jaguar', 'ghazal-obhur', 'bin-shuraiq', 'shawq-al-layl'];
    southernBoatAliases.forEach(alias => {
        tripOptions[alias] = JSON.parse(JSON.stringify(tripOptions['boat-51']));
    });

    // Shaheen has its own prices (Bayadah 1,480, Abu Tair +300, fishing from 1,580)
    tripOptions['shaheen'] = [
        { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 1,480 ريال)', basePriceWeekday: 1480, basePriceWeekend: 1480, duration: 6 },
        { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1780, duration: 6 },
        { id: 'fishing-6', name: 'رحلة صيد (6 ساعات - 1,580 ريال)', basePriceWeekday: 1580, basePriceWeekend: 1580, duration: 6 },
        { id: 'fishing-8', name: 'رحلة صيد (8 ساعات - 1,780 ريال)', basePriceWeekday: 1780, basePriceWeekend: 1780, duration: 8 },
        { id: 'fishing-10', name: 'رحلة صيد (10 ساعات - 1,980 ريال)', basePriceWeekday: 1980, basePriceWeekend: 1980, duration: 10 },
        { id: 'fishing-12', name: 'رحلة صيد (12 ساعة - 2,180 ريال)', basePriceWeekday: 2180, basePriceWeekend: 2180, duration: 12 },
        { id: 'creek', name: 'جولة الخور / شرم أبحر (0.5 – 6 ساعات)', duration: 1 }
    ];

    // New yachts. Hourly yachts: island trips 6 hours minimum (more hours allowed),
    // Abu Tair = Bayadah + a flat surcharge; creek trips hourly with their own minimum
    const newYachts = {
        'fares-777':    { max: 11, baseGuests: 6, extraGuest: 100, jetSki: 500 },
        'my-lady':      { max: 11, decor: 600, decorLabel: 'باقة التزيين: كيك ومشروبات وباقة ورد', decorLabelEn: 'Decoration package: cake, drinks & flower bouquet' },
        'asr-al-bihar': { max: 14, hourly: 1880, creekMin: 1, islandMin: 6, abuTairAdd: 1000, decor: 1400 },
        'dolphin':      { max: 28, maxCreek: 70, hourly: 3700, creekMin: 2, islandMin: 6, abuTairAdd: 2000 },
        'hyper-elite':  { max: 170, hourly: 6900, creekMin: 1 },
        'sea-ray':      { max: 17, hourly: 2800, creekMin: 1, islandMin: 6, abuTairAdd: 1500, decor: 2000 },
        'casa':         { max: 18, maxCreek: 30, hourly: 2000, creekMin: 1, islandMin: 6, abuTairAdd: 2000 }
    };
    const fmt = n => n.toLocaleString('en-US');
    tripOptions['fares-777'] = [
        { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 2,580 ريال)', basePriceWeekday: 2580, basePriceWeekend: 2780, duration: 6 },
        { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 2,880 ريال)', basePriceWeekday: 2880, basePriceWeekend: 3080, duration: 6 },
        { id: 'creek', name: 'جولة الخور / شرم أبحر (0.5 – 6 ساعات)', duration: 1 }
    ];
    tripOptions['my-lady'] = [
        { id: 'bayadah', name: 'رحلة جزيرة بياضة (6 ساعات - 2,480 ريال)', basePriceWeekday: 2480, basePriceWeekend: 2480, duration: 6 },
        { id: 'abu-tair', name: 'رحلة جزيرة أبو طير (6 ساعات - 2,780 ريال)', basePriceWeekday: 2780, basePriceWeekend: 2780, duration: 6 },
        { id: 'creek', name: 'جولة الخور / شرم أبحر (0.5 – 6 ساعات)', duration: 1 }
    ];
    ['asr-al-bihar', 'dolphin', 'hyper-elite', 'sea-ray', 'casa'].forEach(v => {
        const y = newYachts[v];
        const list = [];
        if (y.islandMin) {
            list.push({ id: 'bayadah-hourly', name: `رحلة جزيرة بياضة (${fmt(y.hourly)} ريال/ساعة - 6 ساعات كحد أدنى)` });
            list.push({ id: 'abu-tair-hourly', name: `رحلة جزيرة أبو طير (${fmt(y.hourly)} ريال/ساعة - 6 ساعات كحد أدنى + ${fmt(y.abuTairAdd)} ريال لبعد المسافة)` });
        }
        const creekMinText = y.creekMin === 2 ? 'ساعتين كحد أدنى' : 'ساعة كحد أدنى';
        list.push({ id: 'creek-hourly', name: `رحلة الخور (${fmt(y.hourly)} ريال/ساعة - ${creekMinText})` });
        tripOptions[v] = list;
    });

    // Khor Saud: every boat with a Bayadah trip also offers Khor Saud at the same
    // price and duration (boats that list Khor Saud with their own price keep it)
    Object.keys(tripOptions).forEach(vessel => {
        const list = tripOptions[vessel];
        if (list.some(t => t.id.startsWith('khor-saud'))) return;
        for (let i = list.length - 1; i >= 0; i--) {
            const t = list[i];
            if (!t.id.startsWith('bayadah') || t.id === 'bayadah-9') continue;
            list.splice(i + 1, 0, Object.assign({}, t, {
                id: t.id.replace('bayadah', 'khor-saud'),
                name: t.name.replace('رحلة جزيرة بياضة', 'رحلة خور سعود').replace('رحلة بياضة', 'رحلة خور سعود')
            }));
        }
    });

    // Capacities constraints (max guests)
    const capacities = {
        'nardo':                  { max: 14, label: '14 ضيفاً' },
        'tam':                    { max: 11, label: '11 ضيفاً' },
        'barbaros':               { max: 11, label: '11 ضيفاً' },
        'al-jawhari':             { max: 11, label: '11 ضيفاً' },
        'mori':                   { max: 18, label: '18 ضيفاً' },
        'atlas':                  { max: 11, label: '11 ضيفاً' },
        'jood-007':               { max: 11, label: '11 ضيفاً' },
        'speed-al-jawhari':       { max: 8,  label: '8 ضيوف' },
        'orca-7':                 { max: 10, label: '10 أشخاص' },
        'lazurdi':                { max: 6,  label: '6 أشخاص' },
        'yamaha-jet':             { max: 6,  label: '6 أشخاص' },
        'qimat-al-fawz-pentos':   { max: 12, label: '12 ضيفاً' },
        'large-yacht':            { max: 30, label: '30 شخصاً' },
        'baby-yacht-ambassador':  { max: 11, label: '11 ضيفاً' },
        'al-ameed':               { max: 11, label: '11 ضيفاً' },
        'seven-boat':             { max: 9,  label: '9 ضيوف' },
        'norseen-large':          { max: 14, label: '14 ضيفاً' },
        'boat-51':                { max: 8,  label: '8 ضيوف (يشمل 6 أشخاص)' }
    };
    Object.keys(newYachts).forEach(v => {
        capacities[v] = { max: newYachts[v].max, label: `${newYachts[v].max} شخصاً` };
    });
    sevenAliases.forEach(alias => {
        capacities[alias] = { max: 9, label: '9 ضيوف' };
    });
    largeBoatAliases.forEach(alias => {
        capacities[alias] = { max: 11, label: '11 ضيفاً' };
    });
    southernBoatAliases.forEach(alias => {
        capacities[alias] = { max: 8, label: '8 ضيوف (يشمل 6 أشخاص)' };
    });

    // Default deposits
    function calculateDepositAmount(vessel, totalCost, day, tripId) {
        if (tripId === 'creek' || tripId === 'creek-hourly') {
            return totalCost; // 100% deposit for short Creek trips
        }
        if (vessel === 'barbaros' || vessel === 'qimat-al-fawz-pentos' || vessel === 'large-yacht' || vessel === 'aqua' || vessel === 'nardo' || vessel === 'tam' || amanaCreekRates[vessel] || newYachts[vessel]) {
            return totalCost * 0.50; // 50% deposit
        }
        if (vessel.startsWith('baby-yacht')) {
            return (day === 'weekend') ? 1000 : 700;
        }
        if (vessel === 'boat-51' || southernBoatAliases.includes(vessel)) {
            if (tripId.includes('8') || tripId.includes('10')) return 300;
            if (tripId.includes('12')) return 400;
            return 300;
        }
        if (vessel === 'al-ameed' || largeBoatAliases.includes(vessel)) {
            return (day === 'weekend') ? 300 : 200;
        }
        // Seven and Norseen boats
        return 300; // Flat deposit for standard boats
    }

    // Calculator DOM Elements
    const bookingModeSelect = document.getElementById('bookingMode');
    const groupBookingForm = document.getElementById('groupBookingForm');
    const individualBookingForm = document.getElementById('individualBookingForm');

    // Group Form elements
    const vesselTypeSelect = document.getElementById('vesselType');
    const tripTypeSelect = document.getElementById('tripType');
    const dayTypeSelect = document.getElementById('dayType');
    const numPeopleInput = document.getElementById('numPeople');
    const maxGuestsText = document.getElementById('maxGuestsText');
    const maxLabel = document.getElementById('maxLabel');
    const peopleValDisplay = document.getElementById('peopleValDisplay');
    const packageTypeSelect = document.getElementById('packageType');
    const packageGroup = document.getElementById('packageGroup');
    const specialRequestsGroup = document.getElementById('specialRequestsGroup');
    const specialRequestsInput = document.getElementById('specialRequests');
    
    // Baby Yacht specific options
    const babyYachtOptions = document.getElementById('babyYachtOptions');
    const addBBQSelect = document.getElementById('addBBQ');
    const creekHoursInput = document.getElementById('creekHours');
    const creekHoursVal = document.getElementById('creekHoursVal');
    const creekHoursGroup = document.getElementById('creekHoursGroup');

    // Yacht hourly duration element
    const yachtHoursGroup = document.getElementById('yachtHoursGroup');
    const yachtHoursInput = document.getElementById('yachtHours');
    const yachtHoursVal = document.getElementById('yachtHoursVal');

    // Southern Marina selector group
    const southernMarinaGroup = document.getElementById('southernMarinaGroup');
    const southernMarinaSelect = document.getElementById('southernMarinaSelect');

    // Individual Form elements
    const indTripType = document.getElementById('indTripType');
    const indDayType = document.getElementById('indDayType');
    const indPackageType = document.getElementById('indPackageType');
    const indPeopleInput = document.getElementById('indPeople');
    const indPeopleVal = document.getElementById('indPeopleVal');

    // Outputs
    const basePriceDisplay = document.getElementById('basePriceDisplay');
    const weekendExtraRow = document.getElementById('weekendExtraRow');
    const weekendPriceDisplay = document.getElementById('weekendPriceDisplay');
    const guestExtraRow = document.getElementById('guestExtraRow');
    const guestPriceDisplay = document.getElementById('guestPriceDisplay');
    const totalPriceDisplay = document.getElementById('totalPriceDisplay');
    const depositDisplay = document.getElementById('depositDisplay');
    const depositRow = document.getElementById('depositRow');
    const durationCalc = document.getElementById('durationCalc');
    const whatsappSubmitBtn = document.getElementById('whatsappSubmitBtn');

    // Toggle booking mode (Group vs Individual)
    if (bookingModeSelect) {
        bookingModeSelect.addEventListener('change', () => {
            if (bookingModeSelect.value === 'individual') {
                groupBookingForm.classList.add('hidden');
                individualBookingForm.classList.remove('hidden');
            } else {
                groupBookingForm.classList.remove('hidden');
                individualBookingForm.classList.add('hidden');
            }
            calculatePrice();
        });
    }

    // Toggle Creek duration input
    function toggleCreekHoursSlider() {
        const trip = tripTypeSelect.value;
        if (trip === 'creek') {
            creekHoursGroup.classList.remove('hidden');
        } else {
            creekHoursGroup.classList.add('hidden');
        }
    }

    // Toggle Baby Yacht BBQ option
    function toggleBabyYachtBBQ() {
        const vessel = vesselTypeSelect.value;
        const trip = tripTypeSelect.value;
        if (babyYachtOptions) {
            if (vessel.startsWith('baby-yacht') && trip !== 'creek') {
                babyYachtOptions.classList.remove('hidden');
            } else {
                babyYachtOptions.classList.add('hidden');
            }
        }
    }

    // Al-Amana add-ons: decoration for every trip; tow game and water scooter on island trips only
    const addDecorSelect = document.getElementById('addDecor');
    const addTowSelect = document.getElementById('addTow');
    const addScooterSelect = document.getElementById('addScooter');
    function updateAmanaAddons() {
        const vessel = vesselTypeSelect.value;
        if (!amanaCreekRates[vessel]) return;
        const isEn = document.documentElement.lang === 'en';
        const islandTrip = tripTypeSelect.value !== 'creek' && !!amanaTierBoats[vessel];
        const towRow = document.getElementById('towAddonRow');
        const scooterRow = document.getElementById('scooterAddonRow');
        if (towRow) towRow.classList.toggle('hidden', !islandTrip);
        if (scooterRow) scooterRow.classList.toggle('hidden', !(islandTrip && amanaTierBoats[vessel].scooter));
        if (addDecorSelect && addDecorSelect.options[1]) {
            addDecorSelect.options[1].textContent = isEn
                ? `Add party decoration (+${decorPrices[vessel]} SAR)`
                : `إضافة تزيين للحفلة (+${decorPrices[vessel]} ريال)`;
        }
    }

    // Orca 7 add-ons: extra hours on island/fishing trips (not creek or sport fishing), party package on every trip
    const orca7AddonsGroup = document.getElementById('orca7AddonsGroup');
    const orcaExtraHoursSelect = document.getElementById('orcaExtraHours');
    const orcaPartySelect = document.getElementById('orcaParty');
    const orcaSwimSelect = document.getElementById('orcaSwim');
    // New yachts add-ons: jet ski on Fares 777 Khor Saud trips, party decoration (cake + drinks) on Asr Al-Bihar and Sea Ray
    const newYachtAddonsGroup = document.getElementById('newYachtAddonsGroup');
    const yachtJetSkiSelect = document.getElementById('yachtJetSki');
    const yachtDecorSelect = document.getElementById('yachtDecor');
    function newYachtJetSki(vessel, tripId) {
        return !!(newYachts[vessel] && newYachts[vessel].jetSki && tripId.startsWith('khor-saud'));
    }
    function updateNewYachtAddons() {
        const vessel = vesselTypeSelect.value;
        const y = newYachts[vessel];
        const jet = !!y && newYachtJetSki(vessel, tripTypeSelect.value);
        const decor = !!(y && y.decor);
        if (newYachtAddonsGroup) newYachtAddonsGroup.classList.toggle('hidden', !(jet || decor));
        const jetRow = document.getElementById('yachtJetSkiRow');
        const decorRow = document.getElementById('yachtDecorRow');
        if (jetRow) jetRow.classList.toggle('hidden', !jet);
        if (decorRow) decorRow.classList.toggle('hidden', !decor);
        if (!jet && yachtJetSkiSelect) yachtJetSkiSelect.value = 'no';
        if (!decor && yachtDecorSelect) yachtDecorSelect.value = 'no';
        const isEn = document.documentElement.lang === 'en';
        if (jet && yachtJetSkiSelect && yachtJetSkiSelect.options[1]) {
            yachtJetSkiSelect.options[1].textContent = isEn ? `Add a jet ski (+${y.jetSki} SAR)` : `إضافة جت سكي (+${y.jetSki} ريال)`;
        }
        if (decor && yachtDecorSelect && yachtDecorSelect.options[1]) {
            yachtDecorSelect.options[1].textContent = isEn
                ? `${y.decorLabelEn || 'Party decoration with cake & drinks'} (+${fmt(y.decor)} SAR)`
                : `${y.decorLabel || 'تزيين للحفلة شامل كيك ومشروبات'} (+${fmt(y.decor)} ريال)`;
        }
    }

    function orca7AllowsExtraHours(tripId) {
        return tripId !== 'creek' && tripId !== 'sport-fishing';
    }
    function updateOrca7Addons() {
        if (vesselTypeSelect.value !== 'orca-7') return;
        const allow = orca7AllowsExtraHours(tripTypeSelect.value);
        const row = document.getElementById('orcaExtraHoursRow');
        if (row) row.classList.toggle('hidden', !allow);
        if (!allow && orcaExtraHoursSelect) orcaExtraHoursSelect.value = '0';
        const fishing = orca7.fishingTrips.includes(tripTypeSelect.value);
        const swimRow = document.getElementById('orcaSwimRow');
        if (swimRow) swimRow.classList.toggle('hidden', !fishing);
        if (!fishing && orcaSwimSelect) orcaSwimSelect.value = 'no';
    }

    // Populate Group Form Options
    function populateTripTypes() {
        const vessel = vesselTypeSelect.value;
        const trips = tripOptions[vessel];
        
        tripTypeSelect.innerHTML = '';
        trips.forEach(trip => {
            const option = document.createElement('option');
            option.value = trip.id;
            option.textContent = trip.name;
            tripTypeSelect.appendChild(option);
        });
        // Parties cost the same as the creek cruise; their questions live on the boat's own page
        if (trips.some(t => t.id.startsWith('creek'))) {
            tripTypeSelect.appendChild(new Option(document.documentElement.lang === 'en' ? 'Party or private occasion (opens the boat page)' : 'حفلة أو مناسبة خاصة (تفتح صفحة القارب)', 'party'));
        }

        // Ensure Barbaros creek minimum is 1 hour
        if (creekHoursInput) {
            if (vessel === 'barbaros' || vessel === 'tam' || jetBoatCreekRates[vessel] || amanaCreekRates[vessel]) {
                creekHoursInput.min = '1';
                if (parseFloat(creekHoursInput.value) < 1) {
                    creekHoursInput.value = '1';
                    if (creekHoursVal) creekHoursVal.textContent = '1';
                }
            } else {
                creekHoursInput.min = '0.5';
            }
        }

        // Toggle UI panels based on yacht / baby-yacht / southern marina properties
        const amanaAddonsGroup = document.getElementById('amanaAddonsGroup');
        if (orca7AddonsGroup) orca7AddonsGroup.classList.toggle('hidden', vessel !== 'orca-7');
        if (vessel === 'orca-7' || jetBoatCreekRates[vessel]) {
            yachtHoursGroup.classList.add('hidden');
            if (babyYachtOptions) babyYachtOptions.classList.add('hidden');
            if (amanaAddonsGroup) amanaAddonsGroup.classList.add('hidden');
            southernMarinaGroup.classList.add('hidden');
            if (packageGroup) packageGroup.classList.add('hidden');
            if (specialRequestsGroup) specialRequestsGroup.classList.remove('hidden');
        } else if (vessel === 'nardo' || vessel === 'tam' || vessel === 'barbaros') {
            yachtHoursGroup.classList.add('hidden');
            if (babyYachtOptions) babyYachtOptions.classList.add('hidden');
            if (amanaAddonsGroup) amanaAddonsGroup.classList.add('hidden');
            southernMarinaGroup.classList.add('hidden');
            if (packageGroup) packageGroup.classList.add('hidden');
            if (specialRequestsGroup) specialRequestsGroup.classList.remove('hidden');
        } else if (amanaCreekRates[vessel]) {
            yachtHoursGroup.classList.add('hidden');
            if (babyYachtOptions) babyYachtOptions.classList.add('hidden');
            if (amanaAddonsGroup) amanaAddonsGroup.classList.remove('hidden');
            southernMarinaGroup.classList.add('hidden');
            if (packageGroup) packageGroup.classList.add('hidden');
            if (specialRequestsGroup) specialRequestsGroup.classList.remove('hidden');
        } else if (newYachts[vessel]) {
            yachtHoursGroup.classList.toggle('hidden', !newYachts[vessel].hourly);
            if (babyYachtOptions) babyYachtOptions.classList.add('hidden');
            if (amanaAddonsGroup) amanaAddonsGroup.classList.add('hidden');
            southernMarinaGroup.classList.add('hidden');
            if (packageGroup) packageGroup.classList.add('hidden');
            if (specialRequestsGroup) specialRequestsGroup.classList.remove('hidden');
        } else if (vessel === 'large-yacht' || vessel === 'aqua') {
            yachtHoursGroup.classList.remove('hidden');
            if (babyYachtOptions) babyYachtOptions.classList.add('hidden');
            if (amanaAddonsGroup) amanaAddonsGroup.classList.add('hidden');
            southernMarinaGroup.classList.add('hidden');
            if (packageGroup) packageGroup.classList.add('hidden');
            if (specialRequestsGroup) specialRequestsGroup.classList.remove('hidden');
        } else if (vessel.startsWith('baby-yacht')) {
            yachtHoursGroup.classList.add('hidden');
            toggleBabyYachtBBQ();
            if (amanaAddonsGroup) amanaAddonsGroup.classList.add('hidden');
            southernMarinaGroup.classList.add('hidden');
            if (packageGroup) packageGroup.classList.remove('hidden');
            if (specialRequestsGroup) specialRequestsGroup.classList.add('hidden');
        } else if (vessel === 'boat-51' || southernBoatAliases.includes(vessel)) {
            yachtHoursGroup.classList.add('hidden');
            if (babyYachtOptions) babyYachtOptions.classList.add('hidden');
            if (amanaAddonsGroup) amanaAddonsGroup.classList.add('hidden');
            southernMarinaGroup.classList.remove('hidden');
            if (packageGroup) packageGroup.classList.add('hidden');
            if (specialRequestsGroup) specialRequestsGroup.classList.add('hidden');
        } else {
            yachtHoursGroup.classList.add('hidden');
            if (babyYachtOptions) babyYachtOptions.classList.add('hidden');
            if (amanaAddonsGroup) amanaAddonsGroup.classList.add('hidden');
            southernMarinaGroup.classList.add('hidden');
            if (packageGroup) packageGroup.classList.remove('hidden');
            if (specialRequestsGroup) specialRequestsGroup.classList.add('hidden');
        }

        // Toggle Creek Slider
        toggleCreekHoursSlider();

        // Update capacity limit dynamically
        updateCapacity();

        calculatePrice();
    }

    // Hours slider: large yacht min 2h on every trip; Aqua only on the creek trip with min 3h
    const yachtHoursLabel = document.querySelector('label[for="yachtHours"]');
    const yachtHoursLabelDefault = yachtHoursLabel ? yachtHoursLabel.innerHTML : '';
    function updateYachtHours() {
        const vessel = vesselTypeSelect.value;
        const ny = (newYachts[vessel] && newYachts[vessel].hourly) ? newYachts[vessel] : null;
        if (!yachtHoursInput || (vessel !== 'large-yacht' && vessel !== 'aqua' && !ny)) return;
        let minHrs = vessel === 'aqua' ? 3 : 2;
        let maxHrs = (vessel === 'large-yacht' && tripTypeSelect.value === 'creek-hourly') ? 6 : 12;
        if (ny) {
            const creek = tripTypeSelect.value === 'creek-hourly';
            minHrs = creek ? ny.creekMin : ny.islandMin;
            maxHrs = creek ? 6 : 12;
        }
        yachtHoursInput.min = String(minHrs);
        yachtHoursInput.max = String(maxHrs);
        const curHrs = parseFloat(yachtHoursInput.value);
        if (curHrs < minHrs || curHrs > maxHrs) {
            const v = String(curHrs < minHrs ? minHrs : maxHrs);
            yachtHoursInput.value = v;
            if (yachtHoursVal) yachtHoursVal.textContent = v;
        }
        if (yachtHoursLabel) {
            const isEn = document.documentElement.lang === 'en';
            const minAr = minHrs === 1 ? 'ساعة' : minHrs === 2 ? 'ساعتين' : `${minHrs} ساعات`;
            yachtHoursLabel.innerHTML = ny
                ? (isEn ? `<i class="fa-solid fa-clock"></i> Trip Hours (Min. ${minHrs} ${minHrs === 1 ? 'Hour' : 'Hours'})` : `<i class="fa-solid fa-clock"></i> عدد ساعات الرحلة (${minAr} كحد أدنى)`)
                : vessel === 'aqua'
                ? (isEn ? '<i class="fa-solid fa-clock"></i> Creek Cruise Hours (Min. 3 Hours)' : '<i class="fa-solid fa-clock"></i> عدد ساعات رحلة الخور (3 ساعات كحد أدنى)')
                : yachtHoursLabelDefault;
        }
        yachtHoursGroup.classList.toggle('hidden', vessel === 'aqua' && tripTypeSelect.value !== 'creek-hourly');
    }

    // Helper to dynamically update vessel guest limits
    function updateCapacity() {
        const vessel = vesselTypeSelect.value;
        const tripId = tripTypeSelect.value;
        let maxGuests = 9;
        let maxGuestsLabel = '9 ضيوف';

        if (vessel === 'aqua') {
            if (tripId === 'creek-hourly') {
                maxGuests = 70;
                maxGuestsLabel = '70 شخصاً (رحلات الخور)';
            } else {
                maxGuests = 25;
                maxGuestsLabel = '25 شخصاً (رحلة بياضة)';
            }
        } else if (vessel === 'large-yacht') {
            if (tripId === 'creek-hourly') {
                maxGuests = 45;
                maxGuestsLabel = '45 شخصاً (في جولات الخور مسموح بعدد أكبر)';
            } else {
                maxGuests = 35;
                maxGuestsLabel = '35 شخصاً (الحد الأقصى للرحلة)';
            }
        } else if (newYachts[vessel] && newYachts[vessel].maxCreek && tripId === 'creek-hourly') {
            maxGuests = newYachts[vessel].maxCreek;
            maxGuestsLabel = `${maxGuests} شخصاً (رحلات الخور)`;
        } else if (vessel === 'orca-7' && tripId === 'sport-fishing') {
            maxGuests = 6;
            maxGuestsLabel = '6 أشخاص (صيد رياضي)';
        } else {
            const capacityLimit = capacities[vessel];
            if (capacityLimit) {
                maxGuests = capacityLimit.max;
                maxGuestsLabel = capacityLimit.label;
            }
        }

        if (maxGuestsText) maxGuestsText.textContent = maxGuests;
        if (maxLabel) maxLabel.textContent = maxGuestsLabel;
        if (numPeopleInput) {
            numPeopleInput.max = maxGuests;
            if (parseInt(numPeopleInput.value) > maxGuests) {
                numPeopleInput.value = maxGuests;
            }
            if (peopleValDisplay) {
                peopleValDisplay.textContent = `${numPeopleInput.value} أشخاص`;
            }
        }
    }

    // Main calculation logic
    function calculatePrice() {
        const isIndividual = (bookingModeSelect && bookingModeSelect.value === 'individual');

        if (isIndividual) {
            calculateIndividualPrice();
            return;
        }

        updateCapacity();
        toggleCreekHoursSlider();
        toggleBabyYachtBBQ();
        updateAmanaAddons();
        updateOrca7Addons();
        updateYachtHours();
        updateNewYachtAddons();

        const vessel = vesselTypeSelect.value;
        const tripId = tripTypeSelect.value;
        const day = dayTypeSelect.value;
        const guests = parseInt(numPeopleInput.value);
        const pkg = packageTypeSelect.value;

        let basePrice = 0;
        let weekendExtra = 0;
        let guestExtra = 0;
        let packageExtra = 0;
        let durationText = "";
        let total = 0;

        const currentTripList = tripOptions[vessel];
        const selectedTrip = currentTripList ? currentTripList.find(t => t.id === tripId) : null;
        if (!selectedTrip) return;

        // 1. Base cost & weekend extra calculations
        if (newYachts[vessel] && newYachts[vessel].hourly) {
            const y = newYachts[vessel];
            const minHrs = tripId === 'creek-hourly' ? y.creekMin : y.islandMin;
            const hrs = Math.max(minHrs, parseFloat(yachtHoursInput.value));
            basePrice = y.hourly * hrs + (tripId.startsWith('abu-tair') ? y.abuTairAdd : 0);
            durationText = hrs === 1 ? 'ساعة' : `${hrs} ساعات`;
        }
        else if ((vessel === 'fares-777' || vessel === 'my-lady') && tripId !== 'creek') {
            const y = newYachts[vessel];
            basePrice = (day === 'weekend') ? selectedTrip.basePriceWeekend : selectedTrip.basePriceWeekday;
            durationText = '6 ساعات';
            if (guests > y.baseGuests) {
                guestExtra += (guests - y.baseGuests) * y.extraGuest;
            }
        }
        else if (vessel === 'aqua') {
            if (tripId === 'creek-hourly') {
                const hrs = Math.max(3, parseFloat(yachtHoursInput.value));
                basePrice = 6500 * hrs;
                durationText = `${hrs} ساعات`;
            } else {
                basePrice = 29980;
                durationText = '6 ساعات';
            }
        }
        else if (vessel === 'large-yacht') {
            const hrs = parseFloat(yachtHoursInput.value);
            const hourlyPrice = (day === 'weekend') ? selectedTrip.hourlyPriceWeekend : selectedTrip.hourlyPriceWeekday;
            
            basePrice = hourlyPrice * hrs;
            durationText = `${hrs} ساعة`;
        } 
        else if (tripId === 'creek') {
            const creekHrs = parseFloat(creekHoursInput.value);
            durationText = creekHrs === 0.5 ? 'نصف ساعة' : `${creekHrs} ساعة`;

            // Calculate base price dynamically using getCreekPrice helper
            basePrice = getCreekPrice(vessel, creekHrs, day);

            // Creek tours are a flat boat price: no extra-guest fees on any boat
            guestExtra = 0;
        }
        else if (vessel === 'orca-7') {
            basePrice = selectedTrip.basePriceWeekday;
            if (day === 'weekend' && orca7.weekendTrips.includes(tripId)) {
                weekendExtra = 200;
            }
            if (guests > orca7.baseGuests) {
                guestExtra += (guests - orca7.baseGuests) * orca7.extraGuest;
            }
            const extraHrs = (orcaExtraHoursSelect && orca7AllowsExtraHours(tripId)) ? parseInt(orcaExtraHoursSelect.value) || 0 : 0;
            guestExtra += extraHrs * orca7.extraHour;
            if (orca7.fishingTrips.includes(tripId) && orcaSwimSelect && orcaSwimSelect.value === 'yes') {
                guestExtra += orca7.swim;
            }
            durationText = `${selectedTrip.duration + extraHrs} ساعات`;
        }
        else if (jetBoatCreekRates[vessel]) {
            basePrice = selectedTrip.basePriceWeekday;
            if (day === 'weekend') {
                weekendExtra = 200;
            }
            durationText = '6 ساعات';
        }
        else if (vessel === 'barbaros') {
            const pkgTrip = tripId.replace('khor-saud', 'bayadah'); // Khor Saud = Bayadah price
            if (pkgTrip === 'bayadah-pkg1') {
                if (guests <= 6) basePrice = 1980;
                else if (guests <= 9) basePrice = 2480;
                else basePrice = 2980;
                durationText = '6 ساعات (صباحية 6-12 أو مسائية 1-7)';
            } else if (tripId === 'abu-tair-pkg1') {
                if (guests <= 6) basePrice = 2280;
                else if (guests <= 9) basePrice = 2780;
                else basePrice = 3280;
                durationText = '6 ساعات (صباحية 6-12 أو مسائية 1-7)';
            } else if (pkgTrip === 'bayadah-pkg2') {
                if (guests <= 6) basePrice = 2980;
                else if (guests <= 8) basePrice = 3480;
                else basePrice = 3980;
                durationText = '6 ساعات VIP (ألعاب ومشويات)';
            } else if (tripId === 'abu-tair-pkg2') {
                if (guests <= 6) basePrice = 3280;
                else if (guests <= 8) basePrice = 3780;
                else basePrice = 4280;
                durationText = '6 ساعات VIP (ألعاب ومشويات)';
            } else {
                basePrice = 1980;
                durationText = '6 ساعات';
            }
            guestExtra = 0;
        }
        else if (vessel === 'nardo') {
            let tierPrice = 3680;
            if (guests > 7) tierPrice = 3980;

            if (tripId === 'bayadah-6') {
                basePrice = tierPrice;
                durationText = '6 ساعات';
            } else if (tripId === 'abu-tair-6') {
                basePrice = tierPrice + 300;
                durationText = '6 ساعات';
            } else if (tripId === 'bayadah-9') {
                basePrice = tierPrice + 700;
                durationText = '9 ساعات';
            } else if (tripId === 'fishing-add') {
                basePrice = tierPrice + 300;
                durationText = '7 ساعات';
            } else {
                basePrice = tierPrice;
                durationText = `${selectedTrip.duration} ساعات`;
            }

            if (day === 'weekend' && tripId !== 'creek') {
                weekendExtra = 300;
            }
        }
        else if (vessel === 'tam') {
            let tierPrice = 1880;
            if (guests > 6) tierPrice = 2280;

            if (tripId === 'bayadah-6') {
                basePrice = tierPrice;
                durationText = '6 ساعات';
            } else if (tripId === 'abu-tair-6') {
                basePrice = tierPrice + 200;
                durationText = '6 ساعات';
            } else if (tripId === 'bayadah-9') {
                basePrice = tierPrice + 500;
                durationText = '9 ساعات';
            } else {
                basePrice = tierPrice;
                durationText = `${selectedTrip.duration} ساعات`;
            }

            if (day === 'weekend' && tripId !== 'creek') {
                weekendExtra = 200;
            }
        }
        else if (vessel === 'mori') {
            // Price covers up to 10 guests, +150 SAR per extra guest (max 18)
            basePrice = (tripId === 'abu-tair-6') ? 7480 : 6980;
            durationText = '6 ساعات';
            if (guests > 10) {
                guestExtra += (guests - 10) * 150;
            }
        }
        else if (amanaTierBoats[vessel]) {
            const flat = amanaFlatPrices[vessel];
            if (flat) {
                basePrice = (tripId === 'abu-tair-6') ? flat.abuTair : flat.bayadah;
            } else {
                const tier = amanaBayadahTiers.find(t => guests <= t[0]) || amanaBayadahTiers[amanaBayadahTiers.length - 1];
                basePrice = tier[1] + (tripId === 'abu-tair-6' ? 300 : 0);
            }
            durationText = '6 ساعات';
            if (day === 'weekend' && !flat) {
                weekendExtra = 200;
            }
            if (addTowSelect && addTowSelect.value === 'yes') {
                guestExtra += amanaAddonPrices.tow;
            }
            if (amanaTierBoats[vessel].scooter && addScooterSelect && addScooterSelect.value === 'yes') {
                guestExtra += amanaAddonPrices.scooter;
            }
        }
        else if (vessel.startsWith('baby-yacht')) {
            basePrice = (day === 'weekend') ? selectedTrip.basePriceWeekend : selectedTrip.basePriceWeekday;
            durationText = `${selectedTrip.duration} ساعات`;

            // Extra guests above 6 -> 100 SAR per person
            if (guests > 6) {
                guestExtra += (guests - 6) * 100;
            }

            // BBQ option add-on
            if (addBBQSelect && addBBQSelect.value === 'yes') {
                guestExtra += 600;
            }
        } 
        else if (vessel === 'al-ameed' || largeBoatAliases.includes(vessel)) {
            basePrice = (day === 'weekend') ? selectedTrip.basePriceWeekend : selectedTrip.basePriceWeekday;
            if (tripId === 'fishing') {
                const durationHrs = (day === 'weekend') ? 10 : 12;
                durationText = `${durationHrs} ساعة`;
            } else {
                durationText = '6 ساعات';
                // Extra guests above 6 -> 100 SAR per person (not applied to fishing trip)
                if (guests > 6) {
                    guestExtra += (guests - 6) * 100;
                }
            }
        }
        else if (vessel === 'boat-51' || southernBoatAliases.includes(vessel)) {
            basePrice = (day === 'weekend') ? selectedTrip.basePriceWeekend : selectedTrip.basePriceWeekday;
            durationText = `${selectedTrip.duration} ساعات`;

            // Extra guests above 6 -> 100 SAR per person
            if (guests > 6) {
                guestExtra += (guests - 6) * 100;
            }
        } 
        else {
            // Seven boat series & Regular Boats (Base covers 6 guests, +100 SAR per extra guest)
            // Norseen Large: base covers 7 guests
            basePrice = (day === 'weekend') ? selectedTrip.basePriceWeekend : selectedTrip.basePriceWeekday;
            durationText = `${selectedTrip.duration} ساعات`;

            // Extra guests above the base -> 100 SAR per person
            const baseGuests = (vessel === 'norseen-large') ? 7 : 6;
            if (guests > baseGuests) {
                guestExtra += (guests - baseGuests) * 100;
            }
        }

        // Party decoration (Al-Amana boats)
        if (amanaCreekRates[vessel] && addDecorSelect && addDecorSelect.value === 'yes') {
            guestExtra += decorPrices[vessel];
        }

        // New yachts add-ons
        if (newYachtJetSki(vessel, tripId) && yachtJetSkiSelect && yachtJetSkiSelect.value === 'yes') {
            guestExtra += newYachts[vessel].jetSki;
        }
        if (newYachts[vessel] && newYachts[vessel].decor && yachtDecorSelect && yachtDecorSelect.value === 'yes') {
            guestExtra += newYachts[vessel].decor;
        }

        // Orca 7 party package (decoration only, or decoration + cake + drinks)
        if (vessel === 'orca-7' && orcaPartySelect && orca7PartyPrices[orcaPartySelect.value]) {
            guestExtra += orca7PartyPrices[orcaPartySelect.value];
        }

        // 2. VIP & VVIP Package additions (if not large-yacht, not southern boats, not Al-Amana boats, not nardo, not tam, not barbaros, not orca-7/jet boats)
        if (vessel !== 'large-yacht' && vessel !== 'aqua' && vessel !== 'boat-51' && !amanaCreekRates[vessel] && vessel !== 'nardo' && vessel !== 'tam' && vessel !== 'barbaros' && vessel !== 'orca-7' && !jetBoatCreekRates[vessel] && !southernBoatAliases.includes(vessel) && !newYachts[vessel]) {
            if (pkg === 'vip') {
                packageExtra = 300;
            } else if (pkg === 'vvip') {
                packageExtra = 350;
            }
        }

        total = basePrice + weekendExtra + guestExtra + packageExtra;

        // 3. Render output to screen
        basePriceDisplay.textContent = `${basePrice} ريال`;
        
        if (weekendExtra > 0) {
            weekendExtraRow.classList.remove('hidden');
            weekendPriceDisplay.textContent = `+ ${weekendExtra} ريال`;
        } else {
            weekendExtraRow.classList.add('hidden');
        }

        if (guestExtra > 0 || packageExtra > 0) {
            guestExtraRow.classList.remove('hidden');
            let descStr = [];
            if (guestExtra > 0) descStr.push(`رسوم إضافات: ${guestExtra} ريال`);
            if (packageExtra > 0) descStr.push(`ترقية باقة ${pkg.toUpperCase()}: ${packageExtra} ريال`);
            
            guestExtraRow.querySelector('span:first-child').textContent = 'إضافات وباقات';
            guestPriceDisplay.textContent = `+ ${guestExtra + packageExtra} ريال (${descStr.join(' + ')})`;
        } else {
            guestExtraRow.classList.add('hidden');
        }

        totalPriceDisplay.textContent = `${total} ريال`;
        durationCalc.querySelector('span').textContent = durationText;

        // Update deposit display
        const deposit = calculateDepositAmount(vessel, total, day, tripId);
        if (depositDisplay && depositRow) {
            if (deposit) {
                depositDisplay.textContent = `${Math.round(deposit)} ريال`;
                depositRow.classList.remove('hidden');
            } else {
                depositRow.classList.add('hidden');
            }
        }
    }

    // Individual trip calculator logic
    function calculateIndividualPrice() {
        const tripType = indTripType.value;
        const day = indDayType.value;
        const pkg = indPackageType.value;
        const guests = parseInt(indPeopleInput.value);

        // Price per person
        let pricePerPerson = 250; // Economic
        if (pkg === 'vip') pricePerPerson = 280;
        else if (pkg === 'vvip') pricePerPerson = 320;

        const total = pricePerPerson * guests;

        basePriceDisplay.textContent = `${pricePerPerson} ريال / للشخص`;
        weekendExtraRow.classList.add('hidden');
        guestExtraRow.classList.add('hidden');
        totalPriceDisplay.textContent = `${total} ريال`;
        durationCalc.querySelector('span').textContent = 'رحلة جماعية مشتركة';

        // 100% deposit for individual trip booking
        if (depositDisplay && depositRow) {
            depositDisplay.textContent = `${total} ريال`;
            depositRow.classList.remove('hidden');
        }
    }

    // Vessel display names dictionary
    
const vesselDisplayNamesEn = {
    'barbaros': 'Barbaros VIP Boat',
    'qimat-al-fawz-pentos': 'Pentos VIP Yacht',
    'large-yacht': 'Royal Luxury Yacht',
    'aqua': 'Aqua Luxury Yacht',
    'baby-yacht-ambassador': 'Baby Yacht Ambassador',
    'baby-yacht-orax-40': 'Baby Yacht Oryx 40',
    'al-jawhari': 'Al-Jawhari VIP Yacht',
    'mori': 'Moorie VIP Yacht',
    'atlas': 'Atlas Wa Bas Yacht',
    'jood-007': 'Baby Yacht Jood 007',
    'speed-al-jawhari': 'Al-Jawhari Speedboat',
    'orca-7': 'Orca 7 Sport Boat',
    'lazurdi': 'Lazurdi Jet Boat',
    'yamaha-jet': 'Yamaha Jet Boat',
    'nardo': 'Nardo VIP Yacht',
    'tam': 'Tam VIP Yacht',
    'al-ameed': 'Al-Ameed Boat',
    'norseen-large': 'Norseen Large Boat',
    'seven-boat': 'Seven 1 Boat',
    'seven-boat-2': 'Seven 2 Boat',
    'seven-boat-3': 'Seven 3 Boat',
    'shaheen': 'Shaheen Boat',
    'bahr': 'Bahr Boat',
    'al-noor-al-azraq': 'Al-Noor Al-Azraq Boat',
    'qimat-al-fawz': 'Qimat Al-Fawz Boat',
    'jaguar': 'Jaguar Boat (Southern Marinas)',
    'ghazal-obhur': 'Ghazal Obhur Boat (Southern Marinas)',
    'bin-shuraiq': 'Bin Shuraiq Boat (Southern Marinas)',
    'shawq-al-layl': 'Shawq Al-Layl Boat (Southern Marinas)',
    'fares-777': 'Baby Yacht Fares 777',
    'my-lady': 'Mini Yacht My Lady',
    'asr-al-bihar': 'Asr Al-Bihar Yacht',
    'dolphin': 'Dolphin Yacht',
    'hyper-elite': 'Hyper Elite Yacht',
    'sea-ray': 'Sea Ray Yacht',
    'casa': 'Casa Yacht',
    'individual': 'Shared Individual Seat Trips'
};

const tripNamesEn = {
    'bayadah-pkg1': 'Bayadah Island — Regular Package (6 Hours - From 1,980 SAR)',
    'abu-tair-pkg1': 'Abu Tair Island — Regular Package (6 Hours - From 2,280 SAR)',
    'bayadah-pkg2': 'Bayadah Island — VIP Package Max 10 Guests (6 Hours - From 2,980 SAR)',
    'abu-tair-pkg2': 'Abu Tair Island — VIP Package Max 10 Guests (6 Hours - From 3,280 SAR)',
    'barbaros-6h': 'Open Sea Standard Cruise (6 Hours - 1,980 SAR)',
    'barbaros-9h': 'Open Sea Standard Cruise (9 Hours - 2,480 SAR)',
    'barbaros-vip-6h-small': 'VIP Toys & BBQ (6 Hours / Up to 6 Guests - 2,980 SAR)',
    'barbaros-vip-6h-large': 'VIP Toys & BBQ (6 Hours / Up to 9 Guests - 3,480 SAR)',
    'barbaros-picnic': 'Obhur Creek Tour (580 SAR / hr)',
    'bayadah': 'Bayadah Island Cruise (6 Hours)',
    'abu-tair': 'Abu Tair Island Cruise (6 Hours)',
    'fishing-6': 'Deep-Sea Fishing (6 Hours)',
    'fishing-8': 'Deep-Sea Fishing (8 Hours)',
    'fishing-10': 'Deep-Sea Fishing (10 Hours)',
    'fishing-12': 'Deep-Sea Fishing (12 Hours)',
    'creek': 'Obhur Creek Sightseeing Tour (0.5 – 6 Hours)',
    'mix': 'Fishing & Bayadah Island Mix (10-12 Hours)',
    'fishing': 'Deep-Sea Fishing Trip (10-12 Hours)',
    'trolling': 'Trolling Fishing Cruise (6 Hours)',
    'sport-fishing': 'Sport Fishing (6 Hours)',
    'khor-saud': 'Khor Saud Cruise (6 Hours)',
    'bayadah-6': 'Bayadah Island Cruise (6 Hours)',
    'abu-tair-6': 'Abu Tair Island Cruise (6 Hours)',
    'bayadah-9': 'Bayadah Island Extended Cruise (9 Hours)',
    'fishing-add': 'Bayadah Island + Extra Fishing Hour (7 Hours)',
    'bayadah-hourly': 'Bayadah Island Cruise (Hourly - Min. 2h)',
    'abu-tair-hourly': 'Abu Tair Island Cruise (Hourly - Min. 2h)',
    'creek-hourly': 'Obhur Creek Sightseeing (Hourly - Min. 2h)'
};

// Calculator vessel id → boat page slug, where the two differ
const calcVesselSlugs = {
    'qimat-al-fawz-pentos': 'Beneteau',
    'baby-yacht-ambassador': 'baby-ambassador',
    'baby-yacht-orax-40': 'baby-orax-40',
    'seven-boat': 'seven-1',
    'seven-boat-2': 'seven-2',
    'seven-boat-3': 'seven-3',
    'individual': 'individual-trips'
};

// Team link added to every booking message: opens the page that saves the booking in this boat's
// calendar (worker/confirm.js). Date and time are filled in there when the customer has not set them.
function teamConfirmLine(slug, boatName, isEn, extra) {
    const qs = new URLSearchParams({ b: slug });
    Object.entries(extra || {}).forEach(([k, v]) => { if (v) qs.set(k, v); });
    const label = isEn ? `📅 Confirm ${boatName} booking (ORCA team):` : `📅 تأكيد حجز ${boatName} (لفريق أوركا):`;
    return `\n\n${label}\nhttps://bookorca.com/api/cal?${qs}`;
}

const vesselDisplayNames = {
        'nardo': 'يخت ناردو VIP الفاخر (14 شخص)',
        'tam': 'يخت تام الفاخر (11 شخص)',
        'barbaros': 'قارب بارباروسا VIP (نادي الأمانة)',
        'al-jawhari': 'يخت الجوهري (11 شخص)',
        'mori': 'يخت موري VIP (18 شخص)',
        'atlas': 'يخت أطلس وبس (11 شخص)',
        'jood-007': 'بيبي يخت جود 007 (11 شخص)',
        'speed-al-jawhari': 'سبيد بوت الجوهري',
        'orca-7': 'طراد رياضي أوركا 7',
        'lazurdi': 'جت بوت لازوردي',
        'yamaha-jet': 'جت بوت ياماها',
        'qimat-al-fawz-pentos': 'يخت بينتوس VIP (مرسى الأحلام)',
        'qimat-al-fawz': 'قارب قمة الفوز (موديل 2025)',
        'baby-yacht-ambassador': 'بيبي يخت امباسادور 36 قدم',
        'baby-yacht-orax-40': 'بيبي يخت اوريكس 40 قدم',
        'large-yacht': 'اليخت الكبير الفاخر (30 شخص)',
        'aqua': 'يخت أكوا الفاخر (حتى 70 شخصاً)',
        'al-ameed': 'قارب العميد (11 شخص)',
        'norseen-large': 'قارب نورسين الكبير (14 شخص)',
        'seven-boat': 'قارب سيفين 1 (10 متر)',
        'seven-boat-2': 'قارب سيفين 2',
        'seven-boat-3': 'قارب سيفين 3',
        'shaheen': 'قارب شاهين',
        'bahr': 'قارب بحر',
        'al-noor-al-azraq': 'قارب النور الأزرق',
        'jaguar': 'قارب جاكور (جنوب جدة)',
        'ghazal-obhur': 'قارب غزال أبحر (جنوب جدة)',
        'bin-shuraiq': 'قارب بن شريق (جنوب جدة)',
        'shawq-al-layl': 'قارب شوق الليل (جنوب جدة)',
        'fares-777': 'بيبي يخت فارس 777 (11 شخص)',
        'my-lady': 'ميني يخت ماي ليدي (11 شخص)',
        'asr-al-bihar': 'يخت أسر البحار (14 شخص)',
        'dolphin': 'يخت دولفين',
        'hyper-elite': 'يخت هايبر إليت (حتى 170 شخصاً)',
        'sea-ray': 'يخت سيراي (17 شخص)',
        'casa': 'يخت كازا (18 شخص، 30 في الخور)',
        'individual': 'رحلات المقاعد الفردية المشتركة'
    };

    // Generate WhatsApp Message & Submit
    function sendWhatsAppMessage() {
        const isIndividual = (bookingModeSelect && bookingModeSelect.value === 'individual');
        const phoneNumber = '966568390147';
        const isEn = (document.documentElement.lang === 'en' || document.documentElement.dir === 'ltr');
        let messageText = '';

        // Name and mobile are needed for every booking
        const nameInput = document.getElementById('customerName');
        const phoneInput = document.getElementById('customerPhone');
        const contactError = document.getElementById('customerError');
        const customerName = nameInput.value.trim();
        const customerPhone = phoneInput.value.replace(/[٠-٩۰-۹]/g, c => c.charCodeAt(0) & 15).replace(/[^0-9+]/g, '').replace(/(?!^)\+/g, '');
        const badInput = !customerName ? nameInput : !/^\+?\d{9,15}$/.test(customerPhone) ? phoneInput : null;
        contactError.classList.toggle('hidden', !badInput);
        if (badInput) {
            contactError.textContent = badInput === nameInput
                ? (isEn ? 'Write the name on the booking.' : 'اكتب اسم اللي بيحجز.')
                : (isEn ? 'Write a valid mobile number.' : 'اكتب رقم جوال صحيح.');
            badInput.focus();
            return;
        }

        if (isIndividual) {
            const tripTypeName = indTripType.options[indTripType.selectedIndex].text;
            const dayName = indDayType.options[indDayType.selectedIndex].text;
            const packageName = indPackageType.options[indPackageType.selectedIndex].text;
            const guests = indPeopleInput.value;
            const total = totalPriceDisplay.textContent;

            if (isEn) {
                messageText = 
                    `Hello ORCA Marine Trips,\n` +
                    `I would like to book *Shared Individual Seats* with the following details:\n\n` +
                    `👥 Number of Seats: *${guests}*\n` +
                    `⚓ Trip Type: *${tripTypeName}*\n` +
                    `📅 Preferred Day: *${dayName}*\n` +
                    `🎁 Selected Package: *${packageName}*\n` +
                    `💵 Total Estimated Cost: *${total}*\n\n` +
                    `Please confirm seat availability and payment instructions. Thank you! 🙏`;
            } else {
                messageText = 
                    `السلام عليكم،\n` +
                    `أود حجز *رحلة فردية* مع *أوركا للرحلات البحرية* بالتفاصيل التالية:\n\n` +
                    `👥 عدد المقاعد: *${guests}*\n` +
                    `⚓ نوع الرحلة: *${tripTypeName}*\n` +
                    `📅 اليوم المفضل: *${dayName}*\n` +
                    `🎁 الباقة المحددة: *${packageName}*\n` +
                    `💵 التكلفة الكلية: *${total}*\n\n` +
                    `يرجى تأكيد المقاعد وطريقة تأكيد العربون. شكراً 🙏`;
            }
        } 
        else {
            const vessel = vesselTypeSelect.value;
            const tripId = tripTypeSelect.value;
            const day = dayTypeSelect.value;
            const guests = numPeopleInput.value;
            const pkg = packageTypeSelect.value;

            let vesselName = vesselDisplayNames[vessel] || (isEn ? 'ORCA Boat' : 'قارب أوركا');
            let tripName = (tripTypeSelect.options && tripTypeSelect.options[tripTypeSelect.selectedIndex]) ? tripTypeSelect.options[tripTypeSelect.selectedIndex].text : '';
            let dayName = dayTypeSelect.options[dayTypeSelect.selectedIndex].text;
            let packageName = packageTypeSelect.options[packageTypeSelect.selectedIndex].text;
            let totalPrice = totalPriceDisplay.textContent;
            let duration = durationCalc.querySelector('span').textContent;
            let depositText = depositDisplay.textContent;

            let customDetails = '';

            // Add marina details
            if (vessel === 'barbaros' || vessel === 'nardo' || vessel === 'tam' || vessel === 'lazurdi' || amanaCreekRates[vessel]) {
                customDetails += isEn ? `\n📍 Departure Marina: *Al-Amanah Yacht Club (South Obhur)*` : `\n📍 مرسى الانطلاق: *نادي الأمانة لليخوت (أبحر الجنوبية)*`;
            } else if (vessel === 'qimat-al-fawz-pentos' || vessel === 'al-ameed' || vessel === 'norseen-large') {
                customDetails += isEn ? `\n📍 Departure Marina: *Marsa Al Ahlam*` : `\n📍 مرسى الانطلاق: *مرسى الأحلام*`;
            } else if (vessel === 'aqua') {
                customDetails += isEn ? `\n📍 Departure Marina: *Al-Lulua (Pearl) Marina*` : `\n📍 مرسى الانطلاق: *مرسى اللؤلؤة*`;
            } else if (vessel === 'yamaha-jet' || newYachts[vessel]) {
                // Marina is confirmed with the customer on WhatsApp
            } else if (vessel === 'boat-51' || southernBoatAliases.includes(vessel)) {
                customDetails += isEn ? `\n📍 Departure Marina: *${southernMarinaSelect.options[southernMarinaSelect.selectedIndex].text}*` : `\n📍 مرسى الانطلاق: *${southernMarinaSelect.options[southernMarinaSelect.selectedIndex].text}*`;
            } else {
                customDetails += isEn ? `\n📍 Departure Marina: *Red Sea Marina*` : `\n📍 مرسى الانطلاق: *مرسى البحر الاحمر*`;
            }

            let packageLine = isEn ? `🎁 Package: *${packageName}*\n` : `🎁 الباقة: *${packageName}*\n`;

            // Yacht hours detail
            if (vessel === 'aqua') {
                if (tripId === 'creek-hourly') {
                    customDetails += isEn ? `\n⏱ Requested Hours: *${Math.max(3, yachtHoursInput.value)} Hours*` : `\n⏱ الساعات المطلوبة: *${Math.max(3, yachtHoursInput.value)} ساعات*`;
                }
                packageLine = '';
                if (specialRequestsInput && specialRequestsInput.value.trim() !== '') {
                    customDetails += isEn ? `\n✨ Special Requests: *${specialRequestsInput.value.trim()}*` : `\n✨ طلبات خاصة: *${specialRequestsInput.value.trim()}*`;
                }
            }
            if (vessel === 'large-yacht') {
                customDetails += isEn ? `\n⏱ Requested Hours: *${yachtHoursInput.value} Hours*` : `\n⏱ الساعات المطلوبة: *${yachtHoursInput.value} ساعات*`;
                packageLine = '';
                if (specialRequestsInput && specialRequestsInput.value.trim() !== '') {
                    customDetails += isEn ? `\n✨ Special Requests: *${specialRequestsInput.value.trim()}*` : `\n✨ طلبات خاصة: *${specialRequestsInput.value.trim()}*`;
                }
            }

            // Creek hours detail (if selected as trip type)
            if (tripId === 'creek') {
                customDetails += isEn ? `\n⏱ Creek Tour Hours: *${creekHoursInput.value} Hour(s)*` : `\n⏱ ساعات جولة الخور: *${creekHoursInput.value} ساعة*`;
            }

            // Baby Yacht options (only if not creek trip)
            if (vessel.startsWith('baby-yacht') && tripId !== 'creek' && addBBQSelect.value === 'yes') {
                customDetails += isEn ? `\n🥩 Add BBQ Meal: *Yes (+600 SAR)*` : `\n🥩 إضافة وجبة مشويات: *نعم (+600 ريال)*`;
            }

            // Al-Amana boats add-ons
            if (amanaCreekRates[vessel]) {
                const islandTrip = tripId !== 'creek' && !!amanaTierBoats[vessel];
                if (islandTrip && addTowSelect && addTowSelect.value === 'yes') {
                    customDetails += isEn ? `\n🛟 Tow Game: *Yes (+${amanaAddonPrices.tow} SAR)*` : `\n🛟 لعبة السحب: *نعم (+${amanaAddonPrices.tow} ريال)*`;
                }
                if (islandTrip && amanaTierBoats[vessel].scooter && addScooterSelect && addScooterSelect.value === 'yes') {
                    customDetails += isEn ? `\n🤿 Water Scooter: *Yes (+${amanaAddonPrices.scooter} SAR)*` : `\n🤿 سكوتر مائي: *نعم (+${amanaAddonPrices.scooter} ريال)*`;
                }
                if (addDecorSelect && addDecorSelect.value === 'yes') {
                    customDetails += isEn ? `\n🎈 Party Decoration: *Yes (+${decorPrices[vessel]} SAR)*` : `\n🎈 تزيين الحفلة: *نعم (+${decorPrices[vessel]} ريال)*`;
                }
                if (specialRequestsInput && specialRequestsInput.value.trim() !== '') {
                    customDetails += isEn ? `\n✨ Special Requests: *${specialRequestsInput.value.trim()}*` : `\n✨ طلبات خاصة: *${specialRequestsInput.value.trim()}*`;
                }
                packageLine = '';
            }

            // Orca 7 and Lazurdi custom details
            if (vessel === 'orca-7' || jetBoatCreekRates[vessel]) {
                packageLine = '';
                if (vessel === 'orca-7') {
                    const extraHrs = orca7AllowsExtraHours(tripId) && orcaExtraHoursSelect ? parseInt(orcaExtraHoursSelect.value) || 0 : 0;
                    if (extraHrs > 0) {
                        customDetails += isEn ? `
⏱ Extra Hours: *${extraHrs} (+${extraHrs * orca7.extraHour} SAR)*` : `
⏱ ساعات إضافية: *${extraHrs} (+${extraHrs * orca7.extraHour} ريال)*`;
                    }
                    if (orca7.fishingTrips.includes(tripId) && orcaSwimSelect && orcaSwimSelect.value === 'yes') {
                        customDetails += isEn ? `
🏊 Swimming: *Yes (+${orca7.swim} SAR)*` : `
🏊 السباحة: *نعم (+${orca7.swim} ريال)*`;
                    }
                    if (orcaPartySelect && orca7PartyPrices[orcaPartySelect.value]) {
                        const partyName = orcaPartySelect.options[orcaPartySelect.selectedIndex].text;
                        customDetails += isEn ? `
🎈 Party: *${partyName}*` : `
🎈 الحفلة: *${partyName}*`;
                    }
                }
                if (specialRequestsInput && specialRequestsInput.value.trim() !== '') {
                    customDetails += isEn ? `
✨ Special Requests: *${specialRequestsInput.value.trim()}*` : `
✨ طلبات خاصة: *${specialRequestsInput.value.trim()}*`;
                }
            }

            // New yachts custom details
            if (newYachts[vessel]) {
                packageLine = '';
                if (newYachts[vessel].hourly) {
                    customDetails += isEn ? `\n⏱ Requested Hours: *${yachtHoursInput.value}*` : `\n⏱ الساعات المطلوبة: *${yachtHoursInput.value}*`;
                }
                if (newYachtJetSki(vessel, tripId) && yachtJetSkiSelect && yachtJetSkiSelect.value === 'yes') {
                    customDetails += isEn ? `\n🚤 Jet Ski: *Yes (+${newYachts[vessel].jetSki} SAR)*` : `\n🚤 جت سكي: *نعم (+${newYachts[vessel].jetSki} ريال)*`;
                }
                if (newYachts[vessel].decor && yachtDecorSelect && yachtDecorSelect.value === 'yes') {
                    const dy = newYachts[vessel];
                    customDetails += isEn ? `\n🎈 ${dy.decorLabelEn || 'Party Decoration (cake & drinks)'}: *Yes (+${fmt(dy.decor)} SAR)*` : `\n🎈 ${dy.decorLabel || 'تزيين الحفلة (شامل كيك ومشروبات)'}: *نعم (+${fmt(dy.decor)} ريال)*`;
                }
                if (specialRequestsInput && specialRequestsInput.value.trim() !== '') {
                    customDetails += isEn ? `\n✨ Special Requests: *${specialRequestsInput.value.trim()}*` : `\n✨ طلبات خاصة: *${specialRequestsInput.value.trim()}*`;
                }
            }

            // Nardo, Tam, and Barbaros custom details
            if (vessel === 'nardo' || vessel === 'tam' || vessel === 'barbaros') {
                packageLine = '';
                if (vessel === 'tam') {
                    customDetails += isEn ? `\n❄️ A/C: *Guaranteed with dedicated generator*` : `\n❄️ التكييف: *مضمون مع تشغيل المولد الخاص*`;
                }
                if (specialRequestsInput && specialRequestsInput.value.trim() !== '') {
                    customDetails += isEn ? `\n✨ Special Requests: *${specialRequestsInput.value.trim()}*` : `\n✨ طلبات خاصة: *${specialRequestsInput.value.trim()}*`;
                }
            }

            if (isEn) {
                messageText =
                    `Hello ORCA Marine Trips,\n` +
                    `I would like to inquire about booking a marine trip with the following details:\n\n` +
                    `⛵ Vessel: *${vesselName}*\n` +
                    `⚓ Trip: *${tripName}*\n` +
                    packageLine +
                    `📅 Day: *${dayName}*\n` +
                    `👥 Number of Guests: *${guests} Guests*` +
                    `${customDetails}\n` +
                    `⏱ Duration: *${duration}*\n` +
                    `💵 Total Price: *${totalPrice}*\n` +
                    `💰 Required Deposit: *${depositText}*\n\n` +
                    `Please confirm date availability and booking procedure. Thank you! 🌊`;
            } else {
                messageText =
                    `السلام عليكم،\n` +
                    `أود الاستفسار عن حجز رحلة بحرية مع *أوركا للرحلات البحرية* بالتفاصيل التالية:\n\n` +
                    `⛵ القارب/اليخت: *${vesselName}*\n` +
                    `⚓ الرحلة: *${tripName}*\n` +
                    packageLine +
                    `📅 اليوم: *${dayName}*\n` +
                    `👥 العدد: *${guests} ضيوف*` +
                    `${customDetails}\n` +
                    `⏱ مدة الإبحار: *${duration}*\n` +
                    `💵 السعر الإجمالي: *${totalPrice}*\n` +
                    `💰 العربون المطلوب: *${depositText}*\n\n` +
                    `يرجى تأكيد توافر الموعد. شكراً لك 🌊`;
            }
        }

        messageText += isEn
            ? `\n\n👤 Name: *${customerName}*\n📱 Mobile: *${customerPhone}*`
            : `\n\n👤 الاسم: *${customerName}*\n📱 رقم الجوال: *${customerPhone}*`;

        const priceDigits = (totalPriceDisplay.textContent.match(/\d[\d,]*/) || [''])[0].replace(/,/g, '');
        if (isIndividual) {
            messageText += teamConfirmLine('individual-trips', isEn ? 'Shared Seats' : 'رحلات المقاعد الفردية', isEn, {
                tr: indTripType.value === 'fishing' ? 'shared-fishing' : 'shared-bayada',
                pk: indPackageType.value === 'economic' ? 'eco' : indPackageType.value,
                dy: indDayType.value === 'weekend' ? 'we' : 'wd',
                g: indPeopleInput.value,
                n: customerName,
                ph: customerPhone,
                p: priceDigits
            });
        } else {
            const vessel = vesselTypeSelect.value;
            const tripId = tripTypeSelect.value;
            const durText = durationCalc.querySelector('span').textContent;
            const hours = (durText.match(/\d+(\.\d+)?/) || [/نصف|half/i.test(durText) ? '0.5' : /ساعة|hour/i.test(durText) ? '1' : ''])[0];
            messageText += teamConfirmLine(calcVesselSlugs[vessel] || vessel, vesselDisplayNames[vessel] || vessel, isEn, {
                h: hours,
                tr: tripId.replace('bayadah', 'bayada').replace(/^(bayada|abu-tair|khor-saud|creek)-.+$/, '$1'),
                pk: /-pkg2$/.test(tripId) ? 'vip' : '',
                dy: dayTypeSelect.value === 'weekend' ? 'we' : 'wd',
                g: numPeopleInput.value,
                n: customerName,
                ph: customerPhone,
                p: priceDigits
            });
        }

        const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(messageText)}`;
        window.open(whatsappUrl, '_blank');
    }

    // Event listeners and setup
    if (tripTypeSelect) {
        tripTypeSelect.addEventListener('change', () => {
            if (tripTypeSelect.value === 'party') {
                const vessel = vesselTypeSelect.value;
                // Leave a priced trip selected in case the visitor comes back to this page
                tripTypeSelect.selectedIndex = 0;
                calculatePrice();
                window.location.href = `boats/${calcVesselSlugs[vessel] || vessel}?trip=party#bp-book`;
                return;
            }
            calculatePrice();
        });
    }
    if (dayTypeSelect) {
        dayTypeSelect.addEventListener('change', calculatePrice);
    }
    if (packageTypeSelect) {
        packageTypeSelect.addEventListener('change', calculatePrice);
    }
    if (numPeopleInput) {
        numPeopleInput.addEventListener('input', () => {
            peopleValDisplay.textContent = `${numPeopleInput.value} أشخاص`;
            calculatePrice();
        });
    }

    // Yacht hours
    if (yachtHoursInput) {
        yachtHoursInput.addEventListener('input', () => {
            if (yachtHoursVal) yachtHoursVal.textContent = yachtHoursInput.value;
            calculatePrice();
        });
    }

    // Creek hours
    if (creekHoursInput) {
        creekHoursInput.addEventListener('input', () => {
            if (creekHoursVal) creekHoursVal.textContent = creekHoursInput.value;
            calculatePrice();
        });
    }

    // Add BBQ
    if (addBBQSelect) {
        addBBQSelect.addEventListener('change', calculatePrice);
    }

    // Al-Amana and Orca 7 add-ons
    [addDecorSelect, addTowSelect, addScooterSelect, orcaExtraHoursSelect, orcaPartySelect, orcaSwimSelect, yachtJetSkiSelect, yachtDecorSelect].forEach(sel => {
        if (sel) sel.addEventListener('change', calculatePrice);
    });

    // Individual listeners
    if (indTripType) indTripType.addEventListener('change', calculatePrice);
    if (indDayType) indDayType.addEventListener('change', calculatePrice);
    if (indPackageType) indPackageType.addEventListener('change', calculatePrice);
    if (indPeopleInput) {
        indPeopleInput.addEventListener('input', () => {
            if (indPeopleVal) indPeopleVal.textContent = indPeopleInput.value;
            calculatePrice();
        });
    }

    if (whatsappSubmitBtn) {
        whatsappSubmitBtn.addEventListener('click', sendWhatsAppMessage);
    }

    // Modal click outside to close
    const calcModal = document.getElementById('calculatorModal');
    if (calcModal) {
        calcModal.addEventListener('click', (e) => {
            if (e.target === calcModal) {
                closeCalculatorModal();
            }
        });
    }

    // Escape key to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeCalculatorModal();
        }
    });

    // Intercept all links targeting #calculator to open modal
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        if (link) {
            const href = link.getAttribute('href');
            if (href && (href === '#calculator' || href.endsWith('#calculator'))) {
                // If it doesn't already have an onclick handler
                if (!link.getAttribute('onclick')) {
                    e.preventDefault();
                    openCalculatorModal();
                }
            }
        }
    });

    // --------------------------------------------------------------------------
    // Calculator Modal Functions
    // --------------------------------------------------------------------------
    function openCalculatorModal(vesselId, tripId, mode) {
        const modal = document.getElementById('calculatorModal');
        if (!modal) {
            // If on a subpage (e.g. boats/*), navigate to the home page with query params
            let targetUrl = '../#calculator';
            if (vesselId) {
                targetUrl = `../?vessel=${encodeURIComponent(vesselId)}#calculator`;
            } else if (mode === 'individual') {
                targetUrl = '../?vessel=individual#calculator';
            }
            window.location.href = targetUrl;
            return;
        }

        const bookingModeInput = document.getElementById('bookingMode');
        const vesselTypeInput = document.getElementById('vesselType');
        const groupBookingForm = document.getElementById('groupBookingForm');
        const individualBookingForm = document.getElementById('individualBookingForm');
        const selectedVesselTitle = document.getElementById('selectedVesselTitle');
        const vesselBannerIcon = document.getElementById('vesselBannerIcon');

        if (mode === 'individual' || vesselId === 'individual') {
            if (bookingModeInput) bookingModeInput.value = 'individual';
            if (groupBookingForm) groupBookingForm.classList.add('hidden');
            if (individualBookingForm) individualBookingForm.classList.remove('hidden');
            if (selectedVesselTitle) selectedVesselTitle.textContent = 'رحلات المقاعد الفردية المشتركة';
            if (vesselBannerIcon) vesselBannerIcon.className = 'fa-solid fa-users';
        } else {
            const activeVessel = vesselId || 'orca-7';
            if (bookingModeInput) bookingModeInput.value = 'group';
            if (vesselTypeInput) vesselTypeInput.value = activeVessel;
            if (groupBookingForm) groupBookingForm.classList.remove('hidden');
            if (individualBookingForm) individualBookingForm.classList.add('hidden');
            const isEn = document.documentElement.lang === 'en' || window.location.pathname.includes('/en/');
            if (selectedVesselTitle) {
                selectedVesselTitle.textContent = isEn
                    ? (vesselDisplayNamesEn[activeVessel] || 'Orca Vessel')
                    : (vesselDisplayNames[activeVessel] || 'قارب أوركا');
            }
            if (vesselBannerIcon) {
                if (activeVessel.includes('yacht')) {
                    vesselBannerIcon.className = 'fa-solid fa-ship';
                } else {
                    vesselBannerIcon.className = 'fa-solid fa-anchor';
                }
            }

            // Populate trip types for active vessel
            populateTripTypes();
        }

        if (tripId) {
            const tripTypeSelect = document.getElementById('tripType');
            if (tripTypeSelect) {
                tripTypeSelect.value = tripId;
            }
        }

        calculatePrice();

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeCalculatorModal() {
        const modal = document.getElementById('calculatorModal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    window.openCalculatorModal = openCalculatorModal;
    window.closeCalculatorModal = closeCalculatorModal;

    // Run population & URL param pre-selection on load
    if (vesselTypeSelect) {
        populateTripTypes();
        const urlParams = new URLSearchParams(window.location.search);
        const vesselParam = urlParams.get('vessel');
        const hasCalcHash = window.location.hash === '#calculator';

        if (vesselParam) {
            openCalculatorModal(vesselParam);
        } else if (hasCalcHash) {
            openCalculatorModal();
        }
    }
});

// --------------------------------------------------------------------------
// Share Boat Functions
// --------------------------------------------------------------------------
function shareBoatFromCard(btnElement, relativeUrl) {
    const card = btnElement.closest('.package-card');
    let boatName = 'قارب في أوركا';
    if (card) {
        const titleEl = card.querySelector('.package-name');
        if (titleEl) boatName = titleEl.textContent.trim();
    }
    const fullUrl = new URL(relativeUrl, window.location.href).href;
    doShare(boatName, fullUrl);
}

function shareBoatDetails() {
    let boatName = document.title.split('|')[0].trim() || 'تفاصيل القارب';
    const titleEl = document.querySelector('.detail-title');
    if (titleEl) boatName = titleEl.textContent.trim();
    const fullUrl = window.location.href;
    doShare(boatName, fullUrl);
}

function doShare(title, url) {
    const isEn = document.documentElement.lang === 'en' || window.location.pathname.includes('/en/');
    const shareTitle = isEn ? `${title} | Orca Marine Trips Jeddah` : `${title} | أوركا للرحلات البحرية بجدة`;
    const shareText = isEn
        ? `Explore details of ${title} and book your trip at the best rates with Orca Marine Trips in Jeddah!`
        : `استكشف تفاصيل ${title} واحجز رحلتك بأفضل الأسعار مع أوركا للرحلات البحرية بجدة!`;
    const shareData = {
        title: shareTitle,
        text: shareText,
        url: url
    };

    if (navigator.share) {
        navigator.share(shareData).catch(err => {
            if (err.name !== 'AbortError') {
                copyUrlToClipboard(url, title);
            }
        });
    } else {
        copyUrlToClipboard(url, title);
    }
}

function copyUrlToClipboard(url, title) {
    const isEn = document.documentElement.lang === 'en' || window.location.pathname.includes('/en/');
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
            const msg = isEn ? `Link for "${title}" copied successfully!` : `تم نسخ رابط "${title}" بنجاح!`;
            showToast(msg);
        }).catch(() => {
            promptCopy(url);
        });
    } else {
        promptCopy(url);
    }
}

function promptCopy(url) {
    const isEn = document.documentElement.lang === 'en' || window.location.pathname.includes('/en/');
    const promptMsg = isEn ? 'Copy boat link to share:' : 'انسخ رابط القارب للمشاركة:';
    window.prompt(promptMsg, url);
}

function showToast(message) {
    let toast = document.getElementById('orca-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'orca-toast';
        toast.className = 'orca-toast';
        document.body.appendChild(toast);
    }
    toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> <span>${message}</span>`;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3500);
}

// --------------------------------------------------------------------------
// Expandable Details / Read More Handler
// --------------------------------------------------------------------------
function toggleExpand(btn) {
    const block = btn.closest('.expandable-block');
    if (!block) return;
    
    const isExpanded = block.classList.toggle('expanded');
    const isAr = document.documentElement.lang !== 'en';
    
    const textSpan = btn.querySelector('.toggle-text');
    if (textSpan) {
        if (isExpanded) {
            textSpan.textContent = isAr ? 'عرض أقل' : 'Show Less';
        } else {
            textSpan.textContent = isAr ? 'عرض المزيد' : 'Show More';
        }
    }
}
window.toggleExpand = toggleExpand;




// ══════════════════════════════════════════════════════════════════════════
// 4. FLEET DETAILS DATA & INTERACTIVE MODAL / BOTTOM SHEET
// ══════════════════════════════════════════════════════════════════════════

const fleetDetailsData = {
    "aqua": { "key": "aqua", "name": "يخت أكوا الفاخر", "detailLink": "boats/aqua", "calcVessel": "aqua" },
    "mori": { "key": "mori", "name": "يخت موري VIP", "detailLink": "boats/mori", "calcVessel": "mori" },
    "fares-777": { "key": "fares-777", "name": "بيبي يخت فارس 777", "detailLink": "boats/fares-777", "calcVessel": "fares-777" },
    "my-lady": { "key": "my-lady", "name": "ميني يخت ماي ليدي", "detailLink": "boats/my-lady", "calcVessel": "my-lady" },
    "asr-al-bihar": { "key": "asr-al-bihar", "name": "يخت أسر البحار", "detailLink": "boats/asr-al-bihar", "calcVessel": "asr-al-bihar" },
    "dolphin": { "key": "dolphin", "name": "يخت دولفين", "detailLink": "boats/dolphin", "calcVessel": "dolphin" },
    "hyper-elite": { "key": "hyper-elite", "name": "يخت هايبر إليت", "detailLink": "boats/hyper-elite", "calcVessel": "hyper-elite" },
    "sea-ray": { "key": "sea-ray", "name": "يخت سيراي", "detailLink": "boats/sea-ray", "calcVessel": "sea-ray" },
    "casa": { "key": "casa", "name": "يخت كازا", "detailLink": "boats/casa", "calcVessel": "casa" },
    "atlas": { "key": "atlas", "name": "يخت أطلس وبس", "detailLink": "boats/atlas", "calcVessel": "atlas" },
    "jood-007": { "key": "jood-007", "name": "بيبي يخت جود 007", "detailLink": "boats/jood-007", "calcVessel": "jood-007" },
    "speed-al-jawhari": { "key": "speed-al-jawhari", "name": "سبيد بوت الجوهري", "detailLink": "boats/speed-al-jawhari", "calcVessel": "speed-al-jawhari" },
    "orca-7": { "key": "orca-7", "name": "طراد رياضي أوركا 7", "detailLink": "boats/orca-7", "calcVessel": "orca-7" },
    "lazurdi": { "key": "lazurdi", "name": "جت بوت لازوردي", "detailLink": "boats/lazurdi", "calcVessel": "lazurdi" },
    "yamaha-jet": { "key": "yamaha-jet", "name": "جت بوت ياماها", "detailLink": "boats/yamaha-jet", "calcVessel": "yamaha-jet" },
    "barbaros": {
        "key": "barbaros",
        "name": "قارب بارباروسا VIP (Barbarossa)",
        "badge": "قارب بارباروسا VIP — خصوصية عائلية وسينما ومكينة سلاش",
        "catTag": "نادي الأمانة لليخوت",
        "capacity": "حتى 11 شخصاً (باقة VIP لـ 10 فقط)",
        "marina": "نادي الأمانة لليخوت",
        "keyFeature": "ألعاب مائية وسلاش وسينما للحفلات",
        "featureIcon": "fa-solid fa-film",
        "startingPrice": "460",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو تبدأ من 1,980 ر.س للبحر المفتوح (6س)",
        "descriptions": [
            "🌟 طاقم احترافي (كابتن فلبيني، وعاملة فلبينية للباقة VIP) + سينما لحفلات المناسبات + مكينة سلاش مثلجة + ألعاب مائية متكاملة!",
            "أرقى قارب عائلي فاخر يوفر خصوصية تامة للعوائل في جزيرتي بياضة وأبو طير، هدايا تذكارية للضيوف، شواء برجر طازج في القارب، وجولات نزهة الخور بـ 460 ريال/ساعة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-user-shield",
                "text": "طاقم الرحلة: كابتن فلبيني محترف للرحلات، مع تواجد كابتن فلبيني وعاملة فلبينية للباقة VIP لضمان أعلى مستويات الخدمة والخصوصية العائلية"
            },
            {
                "icon": "fa-solid fa-water-ladder",
                "text": "ألعاب مائية وسينما وسلاش: زحليقة مائية ودرج، سرير تشميس، كاياك، كرسي معلق، لعبة كبيرة مجاناً مع VIP (خيمة/طائرة/جلسة دائرية)، سينما مجانية لحفلات المناسبات فوق ساعتين، ألعاب سحب (بحسب الأمواج والجو)، ومكينة سلاش"
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "مرافق القارب: دورة مياه ومروش مجهز بماء عذب، جلسات مظللة مريحة (لا يتوفر غرف نوم أو صالون مغلق مكيف)"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\" style=\"color: var(--navy); border-bottom: 2px solid var(--gold); padding-bottom: 6px; margin-bottom: 10px;\">\r\n                                    <i class=\"fa-solid fa-compass\" style=\"color: var(--gold);\"></i> 1. رحلات البحر المفتوح (بياضة أو جزيرة أبو طير +300 ريال)\r\n                                </h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\" style=\"font-weight: 700;\">الباقة الأولى (باقة عادية) — حتى 11 شخصاً (6 ساعات)</span>\r\n                                        <small class=\"weekend-note\">كابتن فلبيني | صباحية (6-12) أو مسائية (1-7) | ماء وعصيرات ومكينة سلاش + منشفة ونظارات غوص للاستعمال + زحليقة وكرسي وتشميس | إضافة ساعات إضافية (بحد أدنى ساعتين - 300 ريال/ساعة)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>5-6 ضيوف: 1,980 | 7-9 ضيوف: 2,480 | 9-11 ضيفاً: 2,980 ريال</strong><br><small style=\"color: var(--gold-dark); font-weight: 700;\">(أبو طير: +300 ريال)</small></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\" style=\"font-weight: 700; color: var(--ocean-dark);\">الباقة الثانية (باقة VIP — فقط حتى 10 أشخاص) — 6 ساعات</span>\r\n                                        <small class=\"weekend-note\">كابتن فلبيني وعاملة فلبينية للباقة VIP + هدايا تذكارية للضيوف + برجر مشوي بالقارب (2 للشخص) + سرير وكاياك وزحليقة وكرسي معلق + لعبة كبيرة واحدة مجاناً (خيمة/طائرة/جلسة دائرية) | لعبة ثانية 500 ريال | ألعاب سحب بالتيوب 200 ريال (تخضع لحالة الأمواج والجو) | إضافة ساعات إضافية (بحد أدنى ساعتين - 300 ريال/ساعة)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>5-6 ضيوف: 2,980 | 7-8 ضيوف: 3,480 | 9-10 ضيوف: 3,980 ريال</strong><br><small style=\"color: var(--navy); font-weight: 800;\">(باقة VIP فقط حتى 10 أشخاص)</small><br><small style=\"color: var(--gold-dark); font-weight: 700;\">(أبو طير: +300 ريال)</small></div>\r\n                                </div>\r\n\r\n                                <h4 class=\"box-title\" style=\"color: var(--navy); border-bottom: 2px solid var(--ocean); padding-bottom: 6px; margin: 16px 0 10px 0;\">\r\n                                    <i class=\"fa-solid fa-ship\" style=\"color: var(--ocean);\"></i> 2. رحلات النزهة وجولات الخور (شرم أبحر الجنوبية)\r\n                                </h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\" style=\"font-weight: 700;\">إيجار النزهة الأساسي</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 460 ريال (تشمل قهوة أمريكية وشاي أحمر أو أخضر مجاناً) | السينما مجانية للحفلات التي تزيد مدتها عن ساعتين مع فشار ومشروبات</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>460 ريال/ساعة</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\" style=\"font-weight: 700;\">وجبات العشاء والمناسبات (اختياري عبر الواتس اب)</span>\r\n                                        <small class=\"weekend-note\">ساندوتشات أرتشي 60 ريال | برجر مشوي 60 ريال | سوشي ماكي 120 ريال | تزيين اليخت 280 ريال | ورود طبيعية 150 ريال | باقة ورد 150 ريال | مشروبات وقهوة 25 ريال/للفرد | شوكولاته 120-200 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>حسب الوجبة</strong></div>\r\n                                </div>",
        "pdfLinks": [
            {
                "url": "files/barbaros/البحر المفتوح.pdf",
                "filename": "البحر المفتوح.pdf",
                "label": "البحر المفتوح"
            },
            {
                "url": "files/barbaros/رحلات النزهة.pdf",
                "filename": "رحلات النزهة.pdf",
                "label": "رحلات النزهة"
            }
        ],
        "images": [
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-1.webp",
                "alt": "قارب بارباروسا VIP"
            },
            {
                "src": "images/barbaros/activities/barbaros-boat-cinema-jeddah.webp",
                "alt": "سهرة السينما والبروجكتر وشاشة العرض"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-3.webp",
                "alt": "جلسة الاسترخاء بالطابق الثاني"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-4.webp",
                "alt": "مكينة سلاش لعمل العصائر المثلجة الفاخرة"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-5.webp",
                "alt": "سرير تشميس عائم على مياه البحر"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-6.webp",
                "alt": "خيمة مائية عائمة للاسترخاء"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-7.webp",
                "alt": "ملعب طائرة مائي عائم"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-8.webp",
                "alt": "جلسة مائية دائرية عائمة"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-9.webp",
                "alt": "دورة مياه ومروش مياه عذبة"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-10.webp",
                "alt": "زحليقة مائية عملاقة ممتعة"
            }
        ],
        "detailLink": "boats/barbaros",
        "calcVessel": "barbaros",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 50% من إجمالي قيمة الرحلة، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "pentos": {
        "key": "pentos",
        "name": "يخت بينتوس VIP",
        "badge": "الأفضل قيمة مقابل سعر",
        "catTag": "اليخت الفاخر VIP",
        "capacity": "حتى 12 ضيفاً",
        "marina": "مرسى الأحلام",
        "keyFeature": "فخامة وتوثيق احترافي",
        "featureIcon": "fa-solid fa-camera-retro",
        "startingPrice": "450",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,980 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "🌟 لمن يبحث عن الفخامة وتوثيق اللحظات باحترافية بأفضل الأسعار في مرسى الأحلام فقط!",
            "الخيار الأول المصمم ليمنحكم تجربة بحرية استثنائية تجمع بين الرفاهية والراحة الكاملة والتصوير الإبداعي."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-camera-retro",
                "text": "توثيق اللحظات باحترافية: تصميم فاخر وزوايا تصوير رائعة لإلتقاط أجمل الذكريات"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى الأحلام فقط"
            },
            {
                "icon": "fa-solid fa-bed",
                "text": "غرفة نوم متكاملة وجلسات واسعة أمامية وخلفية"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-crown\" style=\"color: var(--gold);\"></i> أسعار وباقات يخت بينتوس VIP (شاملة 6 أشخاص)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,980 ريال أسبوع | 2,180 ريال ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>2,280 ريال أسبوع | 2,480 ريال ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الصيد (6 / 8 / 10 / 12 ساعة)</span>\r\n                                        <small class=\"weekend-note\">6س: 1980 | 8س: 2280 | 10س: 2480 | 12س: 2680 ريال (+200 ريال بالويكند)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>تبدأ من 1,980 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور / شرم أبحر</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 450 ريال | نصف ساعة 250 ريال (بدون زيادة ويكند)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>250 – 450 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/Beneteau\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('qimat-al-fawz-pentos')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/Beneteau')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-1.webp",
                "alt": "يخت بينتوس VIP"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-2.webp",
                "alt": "يخت بينتوس VIP"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-3.webp",
                "alt": "يخت بينتوس VIP"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-4.webp",
                "alt": "يخت بينتوس VIP"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-5.webp",
                "alt": "يخت بينتوس VIP"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-6.webp",
                "alt": "يخت بينتوس VIP"
            }
        ],
        "detailLink": "boats/Beneteau",
        "calcVessel": "qimat-al-fawz-pentos",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 50% من إجمالي قيمة الرحلة، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "qimat-al-fawz": {
        "key": "qimat-al-fawz",
        "name": "قارب قمة الفوز (موديل 2025)",
        "badge": "قمة الفوز 2025",
        "catTag": "موديل 2025 حديث",
        "capacity": "حتى 9 ضيوف",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "مقاعد جلد ومروش ماء عذب",
        "featureIcon": "fa-solid fa-couch",
        "startingPrice": "350",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,480 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "رحلاتنا تنقلك إلى عالم من الرفاهية والخصوصية في قلب البحر مع قارب قمة الفوز المتميز بخصائصه المحدثة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-shower",
                "text": "مروش بماء عذب + ستائر جانبية للخصوصية التامة"
            },
            {
                "icon": "fa-solid fa-music",
                "text": "نظام صوت عالي الجودة وملون للحفلات والمناسبات"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر (جدة)"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار (شاملة 6 أشخاص)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,480 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,780 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الصيد (6 / 8 / 10 / 12 ساعة)</span>\r\n                                        <small class=\"weekend-note\">6س: 1580 | 8س: 1780 | 10س: 1980 | 12س: 2180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>تبدأ من 1,580 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور / شرم أبحر</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 350 ريال | نصف ساعة 180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>180 – 350 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/qimat-al-fawz\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('qimat-al-fawz')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/qimat-al-fawz')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>\r\n                    </div>\r\n                </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-1.webp",
                "alt": "قارب قمة الفوز موديل 2025 1"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-2.webp",
                "alt": "قارب قمة الفوز موديل 2025 2"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-3.webp",
                "alt": "قارب قمة الفوز موديل 2025 3"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-4.webp",
                "alt": "قارب قمة الفوز موديل 2025 4"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-5.webp",
                "alt": "قارب قمة الفوز موديل 2025 5"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-6.webp",
                "alt": "قارب قمة الفوز موديل 2025 6"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-7.webp",
                "alt": "قارب قمة الفوز موديل 2025 7"
            }
        ],
        "detailLink": "boats/qimat-al-fawz",
        "calcVessel": "qimat-al-fawz",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "nardo": {
        "key": "nardo",
        "name": "يخت ناردو الفاخر (Nardo Yacht)",
        "badge": "يخت VIP فاخر | رمادي",
        "catTag": "يخت فاخر VIP",
        "capacity": "حتى 14 ضيفاً",
        "marina": "نادي الأمانة لليخوت",
        "keyFeature": "تكييف كامل وصالون فندقي",
        "featureIcon": "fa-solid fa-snowflake",
        "startingPrice": "680",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 3,680 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "يخت سوبر فاخر بلونه الرمادي الانسيابي المميز بنادي الأمانة لليخوت. رحلات بياضة وأبو طير والخور وتجارب صيد لا تُنسى بأعلى درجات الرفاهية والخصوصية لسعة حتى 14 شخصاً."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية: حتى 14 شخصاً مع جلسات فسيحة"
            },
            {
                "icon": "fa-solid fa-snowflake",
                "text": "صالون داخلي مكيف + جلسة تشميس أمامية ومنصة سباحة"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: نادي الأمانة لليخوت — أبحر الجنوبية"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> باقات وأسعار رحلات ناردو</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">باقة جزيرة بياضة أو خور سعود (6 ساعات)</span>\r\n                                        <small class=\"weekend-note\">5-7 ضيوف: 3,680 ريال | 7-14 ضيفاً: 3,980 ريال (+300 ريال بالويكند)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>3,680 – 3,980 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">باقة جزيرة أبو طير (6 ساعات)</span>\r\n                                        <small class=\"weekend-note\">نفس باقات بياضة بإضافة 300 ريال (5-7: 3,980 | 7-14: 4,280 ريال) (+300 بالويكند)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>3,980 – 4,280 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">إضافة ساعات إضافية</span>\r\n                                        <small class=\"weekend-note\">لكل ساعة إضافية 300 ريال، وأقل شيء للإضافة ساعتين</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>300 ريال / ساعة</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الخور (شرم أبحر)</span>\r\n                                        <small class=\"weekend-note\">الساعة الأولى: 680 ريال | كل ساعة إضافية: 580 ريال (لا تعديل عليها)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>680 ريال / أول ساعة</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/nardo\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('nardo')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/nardo')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/nardo/nardo-yacht-rental-jeddah-1.webp",
                "alt": "يخت ناردو الفاخر بجدة"
            }
        ],
        "detailLink": "boats/nardo",
        "calcVessel": "nardo",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 50% من إجمالي قيمة الرحلة، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "tam": {
        "key": "tam",
        "name": "يخت تام الفاخر (Tam Yacht)",
        "badge": "بيبي يخت أنيق | أبيض",
        "catTag": "يخت فاخر VIP",
        "capacity": "حتى 11 ضيفاً",
        "marina": "نادي الأمانة لليخوت",
        "keyFeature": "تكييف بمولد خاص وغرفة نوم",
        "featureIcon": "fa-solid fa-bed",
        "startingPrice": "460",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,880 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "يخت كبائن خاص أنيق باللون الأبيض الناصع بنادي الأمانة لليخوت. خيار مميز يجمع بين القيمة التنافسية والراحة لرحلات بياضة وأبو طير والخور لسعة حتى 11 شخصاً."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية: حتى 11 شخصاً (مثالي للعوائل)"
            },
            {
                "icon": "fa-solid fa-snowflake",
                "text": "تكييف مضمون مع التزام المالك بتشغيل المولد الخاص"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: نادي الأمانة لليخوت — أبحر الجنوبية"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> باقات وأسعار رحلات تام</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">باقة جزيرة بياضة أو خور سعود (6 ساعات)</span>\r\n                                        <small class=\"weekend-note\">5-6 ضيوف: 1,880 ريال | 7-10 ضيوف: 2,280 ريال (+200 ريال بالويكند)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>1,880 – 2,280 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">باقة جزيرة أبو طير (6 ساعات)</span>\r\n                                        <small class=\"weekend-note\">نفس باقات بياضة بإضافة 200 ريال (5-6: 2,080 | 7-10: 2,480 ريال) (+200 بالويكند)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>2,080 – 2,480 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">إضافة ساعات إضافية</span>\r\n                                        <small class=\"weekend-note\">لكل ساعة إضافية 300 ريال، وأقل شيء للإضافة ساعتين</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>300 ريال / ساعة</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الخور (شرم أبحر)</span>\r\n                                        <small class=\"weekend-note\">الساعة الأولى: 460 ريال | كل ساعة إضافية: 430 ريال (لا تعديل عليها)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>460 ريال / أول ساعة</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/tam\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('tam')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/tam')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/tam/tam-yacht-rental-jeddah-1.webp",
                "alt": "يخت تام الأبيض بجدة"
            }
        ],
        "detailLink": "boats/tam",
        "calcVessel": "tam",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 50% من إجمالي قيمة الرحلة، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "baby-ambassador": {
        "key": "baby-ambassador",
        "name": "بيبي يخت امباسادور 36 قدم اريا",
        "badge": "الأكثر طلباً",
        "catTag": "بيبي يخت فاخر",
        "capacity": "حتى 11 ضيفاً",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "صالون مكيف وغرفة نوم ومطبخ",
        "featureIcon": "fa-solid fa-couch",
        "startingPrice": "980",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 2,980 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "يخت فاخر مجهز بأعلى سبل الراحة والرفاهية، مثالي للمناسبات والرحلات العائلية والشبابية."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية 12 شخصاً — الحد الأقصى للضيوف 11 ضيفاً (الكابتن مشمول)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> أسعار الرحلات الحصرية</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>2,980 أسبوع | 3,280 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">صيد ترولنق (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>3,180 أسبوع | 3,480 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الخور (شرم أبحر)</span>\r\n                                        <small class=\"weekend-note\">جولة استمتاع داخل الخور</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>980 ريال/ساعة | 696 لنصف ساعة</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/baby-ambassador\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('baby-yacht-ambassador')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/baby-ambassador')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-1.webp",
                "alt": "بيبي يخت امباسادور 36 اريا 1"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-2.webp",
                "alt": "بيبي يخت امباسادور 36 اريا 2"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-3.webp",
                "alt": "بيبي يخت امباسادور 36 اريا 3"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-4.webp",
                "alt": "بيبي يخت امباسادور 36 اريا 4"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-5.webp",
                "alt": "بيبي يخت امباسادور 36 اريا 5"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-6.webp",
                "alt": "بيبي يخت امباسادور 36 اريا 6"
            }
        ],
        "detailLink": "boats/baby-ambassador",
        "calcVessel": "baby-yacht-ambassador",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "baby-orax-40": {
        "key": "baby-orax-40",
        "name": "بيبي يخت اوريكس 40 قدم",
        "badge": "جديد | 40 قدم",
        "catTag": "بيبي يخت فاخر",
        "capacity": "حتى 10 ضيوف",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "يخت 40 قدم بتشطيبات راقية",
        "featureIcon": "fa-solid fa-gem",
        "startingPrice": "1,050",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 4,080 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "يخت فاخر واسع بمساحة 40 قدم مجهز بأعلى وسائل الرفاهية والراحة لرحلات بياضة والخور المميزة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-shower",
                "text": "مروش بماء عذب + جلسات فسيحة"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>4,080 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور (شرم أبحر)</span>\r\n                                        <small class=\"weekend-note\">استمتاع في الخور</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>1,050 ريال/ساعة | 700 لنصف ساعة</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/baby-orax-40\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('baby-yacht-orax-40')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/baby-orax-40')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-1.webp",
                "alt": "اوريكس 40 قدم 1"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-2.webp",
                "alt": "اوريكس 40 قدم 2"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-3.webp",
                "alt": "اوريكس 40 قدم 3"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-4.webp",
                "alt": "اوريكس 40 قدم 4"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-5.webp",
                "alt": "اوريكس 40 قدم 5"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-6.webp",
                "alt": "اوريكس 40 قدم 6"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-7.webp",
                "alt": "اوريكس 40 قدم 7"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-8.webp",
                "alt": "اوريكس 40 قدم 8"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-9.webp",
                "alt": "اوريكس 40 قدم 9"
            }
        ],
        "detailLink": "boats/baby-orax-40",
        "calcVessel": "baby-yacht-orax-40",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "baby-al-jawhari": {
        "key": "baby-al-jawhari",
        "name": "يخت الجوهري (Al-Jawhari)",
        "badge": "VIP فخامة وراحة",
        "catTag": "بيبي يخت VIP",
        "capacity": "حتى 11 ضيفاً",
        "marina": "نادي الأمانة لليخوت",
        "keyFeature": "فخامة وجلسات استرخاء",
        "featureIcon": "fa-solid fa-sun",
        "startingPrice": "580",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 2,480 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "🌟 فخامة وراحة خاصة مع جلسة تشميس أمامية وألعاب مائية بنادي الأمانة لليخوت!",
            "تصميم راقٍ يجمع بين الخصوصية التامة للعائلات والمجموعات، مع ألعاب مائية متنوعة وجلسات تيك مظللة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-bed",
                "text": "غرفة نوم + دورة مياه متكاملة ومطبخ تحضيري"
            },
            {
                "icon": "fa-solid fa-sun",
                "text": "جلسة تشميس أمامية فاخرة (Sunlounger) + أرضيات تيك وسلم سباحة"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: نادي الأمانة لليخوت — أبحر الجنوبية"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-tags\" style=\"color: var(--gold);\"></i> باقات وأسعار يخت الجوهري</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span>\r\n                                        <small class=\"weekend-note\">سعر واحد حتى 11 ضيفاً، بدون زيادة في الويكند</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>2,480 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span>\r\n                                        <small class=\"weekend-note\">سعر واحد حتى 11 ضيفاً، بدون زيادة في الويكند</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>2,780 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">إضافة ساعات إضافية</span>\r\n                                        <small class=\"weekend-note\">لكل ساعة إضافية 300 ريال، وأقل شيء للإضافة ساعتين</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>300 ريال / ساعة</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور (شرم أبحر)</span>\r\n                                        <small class=\"weekend-note\">580 ريال للساعة</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>580 ريال / ساعة</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\" style=\"background: rgba(201,162,39,0.06); margin: 6px -12px -12px -12px; padding: 10px 12px; border-radius: 0 0 var(--radius-md) var(--radius-md);\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\" style=\"color: var(--navy); font-weight: 700;\"><i class=\"fa-solid fa-bolt\" style=\"color: var(--gold);\"></i> إضافة لعبة سحب الموزة (Banana Boat)</span>\r\n                                        <small class=\"weekend-note\">لعبة سحب مائية ممتعة للمجموعة في البحر المفتوح</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>+ 250 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/al-jawhari\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('al-jawhari')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/al-jawhari')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>\r\n                    </div>\r\n                </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-1.webp",
                "alt": "يخت الجوهري VIP بجدة"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-2.webp",
                "alt": "جلسة التشميس الأمامية في يخت الجوهري"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-3.webp",
                "alt": "المكائن المزدوجة وسلم السباحة"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-4.webp",
                "alt": "مقدمة اليخت وجلسات الاسترخاء"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-5.webp",
                "alt": "الكابينة الداخلية المكيفة مع غرفة النوم والمطبخ"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-6.webp",
                "alt": "مقصورة القيادة وأجهزة الملاحة"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-7.webp",
                "alt": "الجلسات المظللة بأرضيات التيك"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-8.webp",
                "alt": "الأنشطة البحرية وبورد التجديف في بياضة"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-9.webp",
                "alt": "لعبة سحب الموزة المائية الحماسية"
            }
        ],
        "detailLink": "boats/al-jawhari",
        "calcVessel": "al-jawhari",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 50% من إجمالي قيمة الرحلة، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "al-ameed": {
        "key": "al-ameed",
        "name": "قارب العميد",
        "badge": "الأفضل قيمة ومساحة",
        "catTag": "قارب كبير للمجموعات",
        "capacity": "حتى 11 ضيفاً",
        "marina": "مرسى الأحلام",
        "keyFeature": "رحلات 6 ساعات وصيد 12 ساعة ومكس بياضة",
        "featureIcon": "fa-solid fa-fish-fins",
        "startingPrice": "1,480",
        "priceUnit": "ر.س (6 ساعات)",
        "priceSubtext": "أو 380 ر.س / ساعة جولات الخور",
        "descriptions": [
            "قارب واسع ومريح بمرسى الأحلام ومثالي للعوائل والرحلات المميزة لجزيرة بياضة وجزيرة أبو طير ورحلات الصيد."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية: حتى 11 ضيفاً كحد أقصى"
            },
            {
                "icon": "fa-solid fa-clock",
                "text": "المدد: 6 ساعات لبياضة وأبو طير والمكس (الصيد فقط 12/10 ساعات)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى الأحلام"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات الأساسية (الاقتصادية)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,480 أسبوع | 1,780 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,780 أسبوع | 2,080 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة مكس (بياضة + صيد - 6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,950 أسبوع | 2,250 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد فقط (12 أسبوع / 10 ويكند)</span><small class=\"weekend-note\">لا تغيير في مدة أو سعر رحلة الصيد</small></div>\r\n                                    <div class=\"trip-price\"><strong>1,780 أسبوع | 2,080 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">الإضافات</span>\r\n                                        <small class=\"weekend-note\">كل إضافة ساعة جديدة: 150 ريال | كل إضافة شخص بعد 6 أشخاص: 100 ريال (باستثناء رحلة الصيد)</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>150 ر.س/ساعة | 80 ر.س/شخص</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلة الخور المنفصلة (للساعة)</span>\r\n                                        <small class=\"weekend-note\">رحلة مستقلة تبدأ من 0.5 إلى 2 ساعة</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>380 ريال/ساعة | 250 لنصف ساعة</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/al-ameed\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('al-ameed')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/al-ameed')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-1.webp",
                "alt": "قارب العميد 1"
            },
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-2.webp",
                "alt": "قارب العميد 2"
            },
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-3.webp",
                "alt": "قارب العميد 3"
            }
        ],
        "detailLink": "boats/al-ameed",
        "calcVessel": "al-ameed",
        "depositPolicy": "العربون المطلوب لتأكيد الحجز: 200 ريال لوسط الأسبوع و 300 ريال للويكند، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "norseen-large": {
        "key": "norseen-large",
        "name": "قارب نورسين الكبير",
        "badge": "سعة ضخمة وقوة",
        "catTag": "قارب كبير",
        "capacity": "حتى 14 ضيفاً",
        "marina": "مرسى الأحلام",
        "keyFeature": "سعة واسعة جداً للعوائل والمجموعات",
        "featureIcon": "fa-solid fa-users",
        "startingPrice": "1,780",
        "priceUnit": "ر.س (6 ساعات)",
        "priceSubtext": "أو 480 ر.س / ساعة جولات الخور",
        "descriptions": [
            "قارب واسع بمرسى الأحلام ومثالي للمجموعات والعوائل التي تعشق الصيد أو السباحة في بياضة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية: حتى 14 ضيفاً كحد أقصى"
            },
            {
                "icon": "fa-solid fa-circle-check",
                "text": "السعر الأساسي يشمل 7 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى الأحلام"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات الأساسية (الاقتصادية)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,780 أسبوع | 1,980 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (8 / 10 / 12 ساعة)</span></div>\r\n                                    <div class=\"trip-price\">\r\n                                        <small class=\"weekend-note\">8ساعات: 2080 أسبوع / 2280 ويكند</small><br>\r\n                                        <small class=\"weekend-note\">10ساعات: 2280 أسبوع / 2480 ويكند</small><br>\r\n                                        <small class=\"weekend-note\">12ساعة: 2480 أسبوع / 2680 ويكند</small>\r\n                                    </div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">باقة المميز VIP (+300 ريال)</span>\r\n                                        <small class=\"weekend-note\">تشمل ألعاب سحب بياضة وطعم صيد طبيعي</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>+300 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">باقة مميز بلس VVIP (+350 ريال)</span>\r\n                                        <small class=\"weekend-note\">VIP + مشروبات باردة ومأكولات خفيفة وعدة صيد وتصوير GoPro</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>+350 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلة الخور المنفصلة (للساعة)</span>\r\n                                        <small class=\"weekend-note\">رحلة مستقلة تبدأ من 0.5 إلى 2 ساعة</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>480 ريال/ساعة | 250 لنصف ساعة</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/norseen-large\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('norseen-large')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/norseen-large')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>\r\n                    </div>\r\n                </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-1.webp",
                "alt": "قارب نورسين الكبير"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-2.webp",
                "alt": "قارب نورسين الكبير"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-3.webp",
                "alt": "قارب نورسين الكبير"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-4.webp",
                "alt": "قارب نورسين الكبير"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-5.webp",
                "alt": "قارب نورسين الكبير"
            }
        ],
        "detailLink": "boats/norseen-large",
        "calcVessel": "norseen-large",
        "depositPolicy": "العربون المطلوب لتأكيد الحجز: 300 ريال لتثبيت الموعد مع الكابتن، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "large-yacht": {
        "key": "large-yacht",
        "name": "اليخت الكبير الفاخر",
        "badge": "فخامة ملكية",
        "catTag": "اليخوت الكبيرة VIP",
        "capacity": "حتى 30 ضيفاً",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "فخامة استثنائية للحفلات والمناسبات",
        "featureIcon": "fa-solid fa-champagne-glasses",
        "startingPrice": "1,980",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أقل مدة حجز ساعتان",
        "descriptions": [
            "يخت ملكي مجهز بالكامل للمناسبات الكبيرة والاحتفالات العائلية والخاصة الفخمة حتى 30 ضيفاً."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية: حتى 30 ضيفاً كحد أقصى"
            },
            {
                "icon": "fa-solid fa-compass",
                "text": "مناسب لرحلات بياضة أو الخور (لا توجد رحلات صيد)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الحجز والطلبات الخاصة</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">جولة الخور (شرم أبحر) (ساعة)</span></div>\r\n                                    <div class=\"trip-price\"><strong>2,000 أسبوع | 2,200 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">بياضة / خور سعود (ساعة)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,980 أسبوع | 2,180 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">الطلبات الخاصة (تزيين، كيك، بوفيه...)</span></div>\r\n                                    <div class=\"trip-price\"><small class=\"weekend-note\">متاحة عند الطلب (يرجى تحديد طلبك في حاسبة الأسعار بالأسفل)</small></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/large-yacht\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('large-yacht')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/large-yacht')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>\r\n                    </div>\r\n                </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-10.webp",
                "alt": "اليخت الكبير الفاخر"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-1.webp",
                "alt": "اليخت الكبير"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-2.webp",
                "alt": "اليخت الكبير"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-3.webp",
                "alt": "اليخت الكبير"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-9.webp",
                "alt": "اليخت الكبير"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-4.webp",
                "alt": "اليخت الكبير"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-5.webp",
                "alt": "اليخت الكبير"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-6.webp",
                "alt": "اليخت الكبير"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-7.webp",
                "alt": "اليخت الكبير"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-8.webp",
                "alt": "اليخت الكبير"
            }
        ],
        "detailLink": "boats/large-yacht",
        "calcVessel": "large-yacht",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 50% من إجمالي قيمة الرحلة، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "seven-1": {
        "key": "seven-1",
        "name": "قارب سيفين 1 (10 متر)",
        "badge": "سيفين 1",
        "catTag": "قارب نزهة وصيد",
        "capacity": "حتى 9 ضيوف",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "مظلة كاملة ومروش وساوند سيستم",
        "featureIcon": "fa-solid fa-music",
        "startingPrice": "350",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,280 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "قارب صيد ونزهة مجهز بالكامل للسباحة، كاياك وفرش ألعاب بياضة وصيد ممتع."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية 10 أشخاص (الحد الأقصى للضيوف 9 ضيوف)"
            },
            {
                "icon": "fa-solid fa-circle-check",
                "text": "السعر يشمل 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار (شاملة 6 أشخاص)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,580 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الصيد (6 / 8 / 10 / 12 ساعة)</span>\r\n                                        <small class=\"weekend-note\">6س: 1380 | 8س: 1580 | 10س: 1780 | 12س: 1980 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>تبدأ من 1,380 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور / شرم أبحر</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 350 ريال | نصف ساعة 180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>180 – 350 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/seven-1\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('seven-boat')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/seven-1')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/seven-1/seven-1-boat-rental-jeddah-1.webp",
                "alt": "قارب سيفين 1"
            }
        ],
        "detailLink": "boats/seven-1",
        "calcVessel": "seven-boat",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "seven-2": {
        "key": "seven-2",
        "name": "قارب سيفين 2",
        "badge": "سيفين 2",
        "catTag": "قارب نزهة وصيد",
        "capacity": "حتى 9 ضيوف",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "جلسة مريحة ومعدات سباحة",
        "featureIcon": "fa-solid fa-life-ring",
        "startingPrice": "350",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,280 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "قارب صيد ونزهة رائع يتميز بالقوة والسرعة ومثالي للسباحة والصيد العائلي."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية 10 أشخاص (الحد الأقصى للضيوف 9 ضيوف)"
            },
            {
                "icon": "fa-solid fa-circle-check",
                "text": "السعر يشمل 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار (شاملة 6 أشخاص)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,580 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الصيد (6 / 8 / 10 / 12 ساعة)</span>\r\n                                        <small class=\"weekend-note\">6س: 1380 | 8س: 1580 | 10س: 1780 | 12س: 1980 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>تبدأ من 1,380 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور / شرم أبحر</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 350 ريال | نصف ساعة 180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>180 – 350 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/seven-2\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('seven-boat-2')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/seven-2')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/seven-2/seven-2-boat-rental-jeddah-1.webp",
                "alt": "قارب سيفين 2"
            },
            {
                "src": "images/seven-2/seven-2-boat-rental-jeddah-2.webp",
                "alt": "قارب سيفين 2"
            },
            {
                "src": "images/seven-2/seven-2-boat-rental-jeddah-3.webp",
                "alt": "قارب سيفين 2"
            }
        ],
        "detailLink": "boats/seven-2",
        "calcVessel": "seven-boat-2",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "seven-3": {
        "key": "seven-3",
        "name": "قارب سيفين 3",
        "badge": "سيفين 3",
        "catTag": "قارب نزهة وصيد",
        "capacity": "حتى 9 ضيوف",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "رحلات سباحة وبياضة وصيد",
        "featureIcon": "fa-solid fa-water",
        "startingPrice": "350",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,280 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "قارب صيد ونزهة سريع ومريح مع كابتن خبير بأماكن الصيد الوفير وبياضة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية 10 أشخاص (الحد الأقصى للضيوف 9 ضيوف)"
            },
            {
                "icon": "fa-solid fa-circle-check",
                "text": "السعر يشمل 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار (شاملة 6 أشخاص)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,580 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الصيد (6 / 8 / 10 / 12 ساعة)</span>\r\n                                        <small class=\"weekend-note\">6س: 1380 | 8س: 1580 | 10س: 1780 | 12س: 1980 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>تبدأ من 1,380 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور / شرم أبحر</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 350 ريال | نصف ساعة 180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>180 – 350 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/seven-3\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('seven-boat-3')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/seven-3')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/seven-3/seven-3-boat-rental-jeddah-1.webp",
                "alt": "قارب سيفين 3 1"
            },
            {
                "src": "images/seven-3/seven-3-boat-rental-jeddah-2.webp",
                "alt": "قارب سيفين 3 2"
            }
        ],
        "detailLink": "boats/seven-3",
        "calcVessel": "seven-boat-3",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "shaheen": {
        "key": "shaheen",
        "name": "قارب شاهين",
        "badge": "قارب شاهين",
        "catTag": "قارب نزهة وصيد",
        "capacity": "حتى 9 ضيوف",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "سرعة وثبات ومعدات سباحة",
        "featureIcon": "fa-solid fa-gauge-high",
        "startingPrice": "350",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,480 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "قارب صيد ونزهة مجهز ومميز للسباحة في بياضة والصيد وقضاء أجمل الأوقات."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية 10 أشخاص (الحد الأقصى للضيوف 9 ضيوف)"
            },
            {
                "icon": "fa-solid fa-circle-check",
                "text": "السعر يشمل 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار (شاملة 6 أشخاص)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,480 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,780 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الصيد (6 / 8 / 10 / 12 ساعة)</span>\r\n                                        <small class=\"weekend-note\">6س: 1580 | 8س: 1780 | 10س: 1980 | 12س: 2180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>تبدأ من 1,580 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور / شرم أبحر</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 350 ريال | نصف ساعة 180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>180 – 350 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/shaheen\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('shaheen')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/shaheen')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-1.webp",
                "alt": "قارب شاهين 1"
            },
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-2.webp",
                "alt": "قارب شاهين 2"
            },
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-3.webp",
                "alt": "قارب شاهين 3"
            },
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-4.webp",
                "alt": "قارب شاهين 4"
            }
        ],
        "detailLink": "boats/shaheen",
        "calcVessel": "shaheen",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "bahr": {
        "key": "bahr",
        "name": "قارب بحر",
        "badge": "قارب بحر",
        "catTag": "قارب نزهة وصيد",
        "capacity": "حتى 9 ضيوف",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "خصوصية عائلية ومروش ماء عذب",
        "featureIcon": "fa-solid fa-shower",
        "startingPrice": "350",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,280 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "قارب صيد ونزهة واسع ومريح للسباحة في جزيرة بياضة والصيد العائلي الممتع."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية 10 أشخاص (الحد الأقصى للضيوف 9 ضيوف)"
            },
            {
                "icon": "fa-solid fa-circle-check",
                "text": "السعر يشمل 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار (شاملة 6 أشخاص)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,580 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الصيد (6 / 8 / 10 / 12 ساعة)</span>\r\n                                        <small class=\"weekend-note\">6س: 1380 | 8س: 1580 | 10س: 1780 | 12س: 1980 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>تبدأ من 1,380 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور / شرم أبحر</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 350 ريال | نصف ساعة 180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>180 – 350 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/bahr\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('bahr')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/bahr')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-1.webp",
                "alt": "قارب بحر 1"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-2.webp",
                "alt": "قارب بحر 2"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-3.webp",
                "alt": "قارب بحر 3"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-4.webp",
                "alt": "قارب بحر 4"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-5.webp",
                "alt": "قارب بحر 5"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-6.webp",
                "alt": "قارب بحر 6"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-7.webp",
                "alt": "قارب بحر 7"
            }
        ],
        "detailLink": "boats/bahr",
        "calcVessel": "bahr",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "al-noor-al-azraq": {
        "key": "al-noor-al-azraq",
        "name": "قارب النور الأزرق",
        "badge": "قارب النور الأزرق",
        "catTag": "قارب نزهة وصيد",
        "capacity": "حتى 9 ضيوف",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "إضاءة ليلية وجولات بحرية ساحرة",
        "featureIcon": "fa-solid fa-moon",
        "startingPrice": "350",
        "priceUnit": "ر.س / ساعة",
        "priceSubtext": "أو 1,280 ر.س لجزيرة بياضة (6س)",
        "descriptions": [
            "قارب صيد ونزهة أنيق ومريح مجهز بالكامل لرحلات بياضة والسباحة والصيد في جدة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعة الكلية 10 أشخاص (الحد الأقصى للضيوف 9 ضيوف)"
            },
            {
                "icon": "fa-solid fa-circle-check",
                "text": "السعر يشمل 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار (شاملة 6 أشخاص)</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة بياضة أو خور سعود (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة جزيرة أبو طير (6 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,580 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">رحلات الصيد (6 / 8 / 10 / 12 ساعة)</span>\r\n                                        <small class=\"weekend-note\">6س: 1380 | 8س: 1580 | 10س: 1780 | 12س: 1980 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>تبدأ من 1,380 ريال</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item border-top-dash\">\r\n                                    <div class=\"trip-info\">\r\n                                        <span class=\"trip-name\">جولات الخور / شرم أبحر</span>\r\n                                        <small class=\"weekend-note\">ساعة كاملة 350 ريال | نصف ساعة 180 ريال</small>\r\n                                    </div>\r\n                                    <div class=\"trip-price\"><strong>180 – 350 ريال</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/al-noor-al-azraq\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('al-noor-al-azraq')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/al-noor-al-azraq')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>\r\n                    </div>\r\n                </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/al-noor-al-azraq/al-noor-al-azraq-boat-rental-jeddah-1.webp",
                "alt": "قارب النور الازرق 1"
            },
            {
                "src": "images/al-noor-al-azraq/al-noor-al-azraq-boat-rental-jeddah-2.webp",
                "alt": "قارب النور الازرق 2"
            }
        ],
        "detailLink": "boats/al-noor-al-azraq",
        "calcVessel": "al-noor-al-azraq",
        "depositPolicy": "العربون المطلوب لتأكيد وتثبيت الحجز: 300 ريال، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "jaguar": {
        "key": "jaguar",
        "name": "قارب جاكور",
        "badge": "جنوب جدة | قارب جاكور",
        "catTag": "قوارب الجنوب",
        "capacity": "حتى 8 ضيوف",
        "marina": "مراسي جنوب جدة",
        "keyFeature": "رحلات صيد متخصصة وجزر الجنوب",
        "featureIcon": "fa-solid fa-fish",
        "startingPrice": "1,180",
        "priceUnit": "ر.س (8 ساعات صيد)",
        "priceSubtext": "تشمل المحيا وأدوات الصيد",
        "descriptions": [
            "قارب مميز ومجهز لرحلات الصيد الممتعة في جنوب جدة — كابتن خبير وأحدث تجهيزات الصيد والسلامة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعر يشمل من شخصين إلى 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "مجهز بدورة مياه كاملة ونظيفة"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "قوارب الجنوب من مراسي جنوب جدة — صيد وفير"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار الاقتصادية</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (8 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,180 أسبوع | 1,280 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (10 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 أسبوع | 1,380 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (12 ساعة)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,480 أسبوع | 1,580 ويكند</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/jaguar\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('jaguar')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/jaguar')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/jaguar/jaguar-boat-rental-jeddah-1.webp",
                "alt": "قارب جاكور 1"
            },
            {
                "src": "images/jaguar/jaguar-boat-rental-jeddah-2.webp",
                "alt": "قارب جاكور 2"
            }
        ],
        "detailLink": "boats/jaguar",
        "calcVessel": "jaguar",
        "depositPolicy": "العربون المطلوب لتأكيد الحجز: 300 ريال (لرحلات 8 و 10 ساعات) أو 400 ريال (لرحلات 12 ساعة)، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "ghazal-obhur": {
        "key": "ghazal-obhur",
        "name": "قارب غزال أبحر",
        "badge": "جنوب جدة | قارب غزال أبحر",
        "catTag": "قوارب الجنوب",
        "capacity": "حتى 8 ضيوف",
        "marina": "مراسي الجنوب",
        "keyFeature": "رحلات صيد أعماق ومغامرات بحرية",
        "featureIcon": "fa-solid fa-anchor",
        "startingPrice": "1,180",
        "priceUnit": "ر.س (8 ساعات صيد)",
        "priceSubtext": "تشمل المحيا وأدوات الصيد",
        "descriptions": [
            "قارب صيد مميز وسريع لانطلاق رائع في أفضل مناطق ومطارح الصيد بجنوب جدة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعر يشمل من شخصين إلى 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "مجهز بدورة مياه كاملة ونظيفة"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "قوارب الجنوب (مراسي: البضيع، السروم، الشعيبة، الطفية) — صيد وفير"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار الاقتصادية</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (8 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,180 أسبوع | 1,280 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (10 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 أسبوع | 1,380 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (12 ساعة)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,480 أسبوع | 1,580 ويكند</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/ghazal-obhur\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('ghazal-obhur')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/ghazal-obhur')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/ghazal-obhur/ghazal-obhur-boat-rental-jeddah-1.webp",
                "alt": "قارب غزال ابحر 1"
            },
            {
                "src": "images/ghazal-obhur/ghazal-obhur-boat-rental-jeddah-2.webp",
                "alt": "قارب غزال ابحر 2"
            }
        ],
        "detailLink": "boats/ghazal-obhur",
        "calcVessel": "ghazal-obhur",
        "depositPolicy": "العربون المطلوب لتأكيد الحجز: 300 ريال (لرحلات 8 و 10 ساعات) أو 400 ريال (لرحلات 12 ساعة)، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "bin-shuraiq": {
        "key": "bin-shuraiq",
        "name": "قارب بن شريق",
        "badge": "جنوب جدة | قارب بن شريق",
        "catTag": "قوارب الجنوب",
        "capacity": "حتى 8 ضيوف",
        "marina": "مراسي الجنوب",
        "keyFeature": "كابتن متمرس بأفضل مواقع الصيد",
        "featureIcon": "fa-solid fa-compass",
        "startingPrice": "1,180",
        "priceUnit": "ر.س (8 ساعات صيد)",
        "priceSubtext": "تشمل المحيا وأدوات الصيد",
        "descriptions": [
            "قارب صيد ونزهة مجهز بأعلى التجهيزات للرحلات البحرية وصيد الأسماك الوفير من جنوب جدة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعر يشمل من شخصين إلى 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "مجهز بدورة مياه كاملة ونظيفة"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "قوارب الجنوب (مراسي: البضيع، السروم، الشعيبة، الطفية) — صيد وفير"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار الاقتصادية</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (8 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,180 أسبوع | 1,280 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (10 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 أسبوع | 1,380 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (12 ساعة)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,480 أسبوع | 1,580 ويكند</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/bin-shuraiq\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('bin-shuraiq')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/bin-shuraiq')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/bin-shuraiq/bin-shuraiq-boat-rental-jeddah-1.webp",
                "alt": "قارب بن شريق 1"
            },
            {
                "src": "images/bin-shuraiq/bin-shuraiq-boat-rental-jeddah-2.webp",
                "alt": "قارب بن شريق 2"
            }
        ],
        "detailLink": "boats/bin-shuraiq",
        "calcVessel": "bin-shuraiq",
        "depositPolicy": "العربون المطلوب لتأكيد الحجز: 300 ريال (لرحلات 8 و 10 ساعات) أو 400 ريال (لرحلات 12 ساعة)، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "shawq-al-layl": {
        "key": "shawq-al-layl",
        "name": "قارب شوق الليل",
        "badge": "جنوب جدة | قارب شوق الليل",
        "catTag": "قوارب الجنوب",
        "capacity": "حتى 8 ضيوف",
        "marina": "مراسي الجنوب",
        "keyFeature": "رحلات صيد ليلية وجزر ساحرة",
        "featureIcon": "fa-solid fa-cloud-moon",
        "startingPrice": "1,180",
        "priceUnit": "ر.س (8 ساعات صيد)",
        "priceSubtext": "تشمل المحيا وأدوات الصيد",
        "descriptions": [
            "قارب صيد ونزهة عائلي مميز بأجواء راقية وسرعة وأمان لرحلات الصيد الممتعة في جنوب جدة."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "السعر يشمل من شخصين إلى 6 أشخاص (كل شخص إضافي 100 ريال)"
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "مجهز بدورة مياه كاملة ونظيفة"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "قوارب الجنوب (مراسي: البضيع، السروم، الشعيبة، الطفية) — صيد وفير"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gift\"></i> خيارات الرحلات والأسعار الاقتصادية</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (8 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,180 أسبوع | 1,280 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (10 ساعات)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,280 أسبوع | 1,380 ويكند</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">رحلة صيد (12 ساعة)</span></div>\r\n                                    <div class=\"trip-price\"><strong>1,480 أسبوع | 1,580 ويكند</strong></div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/shawq-al-layl\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal('shawq-al-layl')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/shawq-al-layl')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>\r\n                    </div>\r\n                </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/shawq-al-layl/shawq-al-layl-boat-rental-jeddah-1.webp",
                "alt": "قارب شوق الليل 1"
            },
            {
                "src": "images/shawq-al-layl/shawq-al-layl-boat-rental-jeddah-2.webp",
                "alt": "قارب شوق الليل 2"
            }
        ],
        "detailLink": "boats/shawq-al-layl",
        "calcVessel": "shawq-al-layl",
        "depositPolicy": "العربون المطلوب لتأكيد الحجز: 300 ريال (لرحلات 8 و 10 ساعات) أو 400 ريال (لرحلات 12 ساعة)، والمتبقي يُسدد عند الصعود يوم الرحلة."
    },
    "individual": {
        "key": "individual",
        "name": "رحلات المقاعد الفردية المشتركة",
        "badge": "حجز مقاعد فردية",
        "catTag": "رحلات جماعية مشتركة",
        "capacity": "مقاعد فردية (عائلات وشباب)",
        "marina": "مرسى البحر الأحمر",
        "keyFeature": "مسبح بحري ودي جي وسناكات وضيافة",
        "featureIcon": "fa-solid fa-person-swimming",
        "startingPrice": "250",
        "priceUnit": "ر.س / للشخص",
        "priceSubtext": "باقات اقتصادية و VIP و VVIP",
        "descriptions": [
            "رحلات صيد أو بياضة جماعية مميزة، احجز مقعدك الفردي وتعرف على أصدقاء جدد في البحر الأحمر."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "مناسبة للأفراد والقروبات الصغيرة الراغبة في توفير التكاليف"
            },
            {
                "icon": "fa-solid fa-circle-check",
                "text": "تشمل الباقة الاقتصادية أدوات الصيد الأساسية والثلج والوقود"
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "مرسى الانطلاق: مرسى البحر الأحمر"
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-tag\"></i> أسعار الباقات للشخص</h4>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">الباقة الاقتصادية</span></div>\r\n                                    <div class=\"trip-price\"><strong>250 ريال / للشخص</strong></div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">الباقة المميزة VIP</span></div>\r\n                                    <div class=\"trip-price\">\r\n                                        <strong>280 ريال / للشخص</strong>\r\n                                        <small class=\"weekend-note\">(تشمل ألعاب بياضة + الطعم الطبيعي للصيد)</small>\r\n                                    </div>\r\n                                </div>\r\n                                <div class=\"trip-price-item\">\r\n                                    <div class=\"trip-info\"><span class=\"trip-name\">الباقة الفاخرة VVIP</span></div>\r\n                                    <div class=\"trip-price\">\r\n                                        <strong>320 ريال / للشخص</strong>\r\n                                        <small class=\"weekend-note\">(VIP + مشروبات باردة ومأكولات خفيفة وعدة صيد احترافية وتصوير GoPro)</small>\r\n                                    </div>\r\n                                </div>\r\n                            </div>\r\n                            <div class=\"package-actions\">\r\n                                <a href=\"boats/individual-trips\" class=\"btn btn-outline\"><i class=\"fa-solid fa-circle-info\"></i> التفاصيل</a>\r\n                                <button type=\"button\" class=\"btn btn-dark\" onclick=\"openCalculatorModal(null, null, 'individual')\"><i class=\"fa-solid fa-calculator\"></i> احسب واحجز</button>\r\n                                <button type=\"button\" class=\"btn btn-share\" onclick=\"shareBoatFromCard(this, 'boats/individual-trips')\" title=\"مشاركة رابط القارب\"><i class=\"fa-solid fa-share-nodes\"></i> مشاركة</button>\r\n                            </div>\r\n                        </div>\r\n                    </div>\r\n                </div>\r\n            </div>\r\n            </div>\r\n        </div>\r\n    </section>\r\n\r\n    <!-- Features Section -->\r\n    <section id=\"features\" class=\"features-section\">\r\n        <div class=\"container\">\r\n            <div class=\"section-title\">\r\n                <span class=\"sub-title\">تجهيزاتنا ومميزاتنا</span>\r\n                <h2>تجربة بحرية استثنائية</h2>\r\n                <div class=\"title-underline\"></div>\r\n            </div>\r\n            <div class=\"features-grid\">\r\n                <div class=\"feature-card\">\r\n                    <div class=\"feature-icon\"><i class=\"fa-solid fa-shield-heart\"></i></div>\r\n                    <h3>صيد ونزهة آمنة</h3>\r\n                    <p>كباتن ذوي خبرة ومعدات سلامة وأمان كاملة لضمان رحلة ممتعة خالية من المتاعب للعوائل والأفراد.</p>\r\n                </div>\r\n                <div class=\"feature-card\">\r\n                    <div class=\"feature-icon\"><i class=\"fa-solid fa-water\"></i></div>\r\n                    <h3>بياضة الساحرة</h3>\r\n                    <p>رحلات إلى أجمل جزر جدة المرجانية حيث المياه الفيروزية الضحلة والرمال البيضاء — تجربة لا تُنسى كالمالديف السعودية.</p>\r\n                </div>\r\n                <div class=\"feature-card\">\r\n                    <div class=\"feature-icon\"><i class=\"fa-solid fa-route\"></i></div>\r\n                    <h3>خيار المرسى بيدك</h3>\r\n                    <p>انطلق من مرسى البحر الأحمر بالشمال لتجربة راقية، أو اختر مراسي الجنوب للصيد الوفير وأجواء المغامرة البحرية.</p>\r\n                </div>\r\n                <div class=\"feature-card\">\r\n                    <div class=\"feature-icon\"><i class=\"fa-solid fa-restroom\"></i></div>\r\n                    <h3>راحة تامة على المتن</h3>\r\n                    <p>اليخوت والقوارب مجهزة بأعلى سبل الراحة ومراحيض مجهزة لضمان متعة لا تنقطع طوال فترة إبحارك.</p>\r\n                </div>\r\n            </div>\r\n        </div>\r\n    </section>\r\n\r\n    <!-- Calculator Popup Modal -->\r\n    <div class=\"calc-modal-backdrop\" id=\"calculatorModal\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"calcModalTitle\">\r\n        <div class=\"calc-modal-dialog\">\r\n            <div class=\"calc-modal-header\">\r\n                <div class=\"calc-modal-header-info\">\r\n                    <div class=\"calc-modal-header-icon\">\r\n                        <i class=\"fa-solid fa-calculator\"></i>\r\n                    </div>\r\n                    <div class=\"calc-modal-header-text\">\r\n                        <h3 id=\"calcModalTitle\">حاسبة تكلفة الرحلات البحرية</h3>\r\n                        <p>احسب تكلفة رحلتك بدقة واحجز فوراً بأفضل الأسعار</p>\r\n                    </div>\r\n                </div>\r\n                <button type=\"button\" class=\"calc-modal-close-btn\" onclick=\"closeCalculatorModal()\" aria-label=\"إغلاق النافذة\">\r\n                    <i class=\"fa-solid fa-xmark\"></i>\r\n                </button>\r\n            </div>\r\n            <div class=\"calc-modal-body\">\r\n                <!-- Selected Boat Info Banner (Dedicated per boat) -->\r\n                <div class=\"selected-vessel-banner\" id=\"selectedVesselBanner\">\r\n                    <div class=\"vessel-banner-icon\">\r\n                        <i class=\"fa-solid fa-ship\" id=\"vesselBannerIcon\"></i>\r\n                    </div>\r\n                    <div class=\"vessel-banner-info\">\r\n                        <span class=\"vessel-banner-label\">القارب المختار للحجز:</span>\r\n                        <h4 class=\"vessel-banner-title\" id=\"selectedVesselTitle\">يخت بينتوس VIP</h4>\r\n                    </div>\r\n                </div>\r\n\r\n                <form id=\"calcForm\" onsubmit=\"event.preventDefault();\">\r\n                    <input type=\"hidden\" id=\"bookingMode\" value=\"group\">\r\n                    <input type=\"hidden\" id=\"vesselType\" value=\"qimat-al-fawz-pentos\">\r\n\r\n                    <!-- ══ Group Booking Fields ══ -->\r\n                    <div id=\"groupBookingForm\">\r\n                        <div class=\"form-group\" id=\"tripTypeGroup\">\r\n                            <label for=\"tripType\"><i class=\"fa-solid fa-anchor\"></i> نوع الرحلة</label>\r\n                            <select id=\"tripType\" required aria-label=\"نوع الرحلة البحرية\"></select>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/shared-boat-trip-jeddah-1.webp",
                "alt": "رحلات المقاعد الفردية المشتركة"
            },
            {
                "src": "images/shared-boat-trip-jeddah-2.webp",
                "alt": "رحلات المقاعد الفردية المشتركة"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-1.webp",
                "alt": "قارب بارباروسا VIP"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-5.webp",
                "alt": "قارب بارباروسا VIP - زحليقة مائية"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-8.webp",
                "alt": "قارب بارباروسا VIP - سينما بروجكتر"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-1.webp",
                "alt": "يخت بينتوس VIP"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-2.webp",
                "alt": "يخت بينتوس VIP"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-10.webp",
                "alt": "اليخت الكبير الفاخر"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-2.webp",
                "alt": "اليخت الكبير الفاخر"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-1.webp",
                "alt": "بيبي يخت امباسادور"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-1.webp",
                "alt": "بيبي يخت اوريكس 40"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-1.webp",
                "alt": "يخت الجوهري VIP"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-8.webp",
                "alt": "يخت الجوهري - أنشطة بحرية وألعاب مائية"
            },
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-1.webp",
                "alt": "قارب العميد"
            },
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-2.webp",
                "alt": "قارب العميد"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-1.webp",
                "alt": "قارب نورسين الكبير"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-2.webp",
                "alt": "قارب نورسين الكبير"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-1.webp",
                "alt": "قارب قمة الفوز 2025"
            },
            {
                "src": "images/seven-1/seven-1-boat-rental-jeddah-1.webp",
                "alt": "قارب سيفين 1"
            },
            {
                "src": "images/seven-2/seven-2-boat-rental-jeddah-1.webp",
                "alt": "قارب سيفين 2"
            },
            {
                "src": "images/seven-3/seven-3-boat-rental-jeddah-1.webp",
                "alt": "قارب سيفين 3"
            },
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-1.webp",
                "alt": "قارب شاهين"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-1.webp",
                "alt": "قارب بحر"
            },
            {
                "src": "images/al-noor-al-azraq/al-noor-al-azraq-boat-rental-jeddah-1.webp",
                "alt": "قارب النور الأزرق"
            },
            {
                "src": "images/jaguar/jaguar-boat-rental-jeddah-1.webp",
                "alt": "قارب جاكور"
            },
            {
                "src": "images/ghazal-obhur/ghazal-obhur-boat-rental-jeddah-1.webp",
                "alt": "قارب غزال أبحر"
            },
            {
                "src": "images/bin-shuraiq/bin-shuraiq-boat-rental-jeddah-1.webp",
                "alt": "قارب بن شريق"
            },
            {
                "src": "images/shawq-al-layl/shawq-al-layl-boat-rental-jeddah-1.webp",
                "alt": "قارب شوق الليل"
            },
            {
                "src": "images/shared-boat-trip-jeddah-1.webp",
                "alt": "رحلات المقاعد الفردية"
            },
            {
                "src": "images/shared-boat-trip-jeddah-2.webp",
                "alt": "رحلات المقاعد الفردية"
            },
            {
                "src": "images/logo.webp",
                "alt": "شعار أوركا للرحلات البحرية"
            }
        ],
        "detailLink": "boats/individual-trips",
        "calcVessel": "individual",
        "depositPolicy": "يتم سداد كامل قيمة التذكرة لتأكيد حجز المقعد الفردي المختار مسبقاً."
    }
};


const fleetDetailsDataEn = {
    "aqua": { "key": "aqua", "name": "Aqua Luxury Yacht", "detailLink": "boats/aqua", "calcVessel": "aqua" },
    "mori": { "key": "mori", "name": "Moorie VIP Yacht", "detailLink": "boats/mori", "calcVessel": "mori" },
    "fares-777": { "key": "fares-777", "name": "Baby Yacht Fares 777", "detailLink": "boats/fares-777", "calcVessel": "fares-777" },
    "my-lady": { "key": "my-lady", "name": "Mini Yacht My Lady", "detailLink": "boats/my-lady", "calcVessel": "my-lady" },
    "asr-al-bihar": { "key": "asr-al-bihar", "name": "Asr Al-Bihar Yacht", "detailLink": "boats/asr-al-bihar", "calcVessel": "asr-al-bihar" },
    "dolphin": { "key": "dolphin", "name": "Dolphin Yacht", "detailLink": "boats/dolphin", "calcVessel": "dolphin" },
    "hyper-elite": { "key": "hyper-elite", "name": "Hyper Elite Yacht", "detailLink": "boats/hyper-elite", "calcVessel": "hyper-elite" },
    "sea-ray": { "key": "sea-ray", "name": "Sea Ray Yacht", "detailLink": "boats/sea-ray", "calcVessel": "sea-ray" },
    "casa": { "key": "casa", "name": "Casa Yacht", "detailLink": "boats/casa", "calcVessel": "casa" },
    "atlas": { "key": "atlas", "name": "Atlas Wa Bas Yacht", "detailLink": "boats/atlas", "calcVessel": "atlas" },
    "jood-007": { "key": "jood-007", "name": "Baby Yacht Jood 007", "detailLink": "boats/jood-007", "calcVessel": "jood-007" },
    "speed-al-jawhari": { "key": "speed-al-jawhari", "name": "Al-Jawhari Speedboat", "detailLink": "boats/speed-al-jawhari", "calcVessel": "speed-al-jawhari" },
    "orca-7": { "key": "orca-7", "name": "Orca 7 Sport Boat", "detailLink": "boats/orca-7", "calcVessel": "orca-7" },
    "lazurdi": { "key": "lazurdi", "name": "Lazurdi Jet Boat", "detailLink": "boats/lazurdi", "calcVessel": "lazurdi" },
    "yamaha-jet": { "key": "yamaha-jet", "name": "Yamaha Jet Boat", "detailLink": "boats/yamaha-jet", "calcVessel": "yamaha-jet" },
    "barbaros": {
        "key": "barbaros",
        "name": "Barbaros VIP Boat (Barbarossa)",
        "catTag": "Al-Amanah Yacht Club",
        "badge": "Most Popular — VIP Choice",
        "capacity": "Up to 11 Guests (VIP: Max 10 Guests)",
        "marina": "Al-Amanah Yacht Club (South Obhur)",
        "keyFeature": "Cinema for Parties, Slush & Water Park",
        "featureIcon": "fa-solid fa-film",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "460 SAR / hr",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (Regular)",
                "val": "From 1,980 SAR",
                "icon": "fa-solid fa-compass"
            },
            {
                "label": "Bayada / Khor Saud (VIP Pkg)",
                "val": "From 2,980 SAR",
                "icon": "fa-solid fa-crown"
            },
            {
                "label": "Abu Tair Island",
                "val": "+300 SAR to Packages",
                "icon": "fa-solid fa-water"
            }
        ],
        "descriptions": [
            "🌟 Professional Filipino Crew (Filipino Attendant for VIP Package) + Party Cinema + Slush Machine + Full Water Park!",
            "Top-rated luxury double-decker pontoon boat offering total family privacy in Bayadah and Abu Tair islands, souvenir gifts, fresh on-board burger BBQ, and creek sightseeing tours at 460 SAR/hr."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-user-shield",
                "text": "Professional Crew: Professional Filipino captain for regular package, with Filipino captain and female assistant for VIP Package for maximum service and family privacy."
            },
            {
                "icon": "fa-solid fa-water-ladder",
                "text": "Water Toys, Cinema & Slush: Built-in water slide & stairs, floating sunbed platform, sea kayak, hanging chair, 1 Big Toy free in VIP (tent, volleyball, circular lounge), extra toy (500 SAR), towable tube (200 SAR - subject to waves & weather), cinema projector free for party bookings over 2 hours & slush machine."
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "Boat Facilities: Marine restroom & freshwater shower, shaded open lounges across two decks (no enclosed AC salon or bedroom)."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\" style=\"color: var(--navy); border-bottom: 2px solid var(--gold); padding-bottom: 6px; margin-bottom: 10px;\">\n            <i class=\"fa-solid fa-compass\" style=\"color: var(--gold);\"></i> 1. Open Sea Cruises (Bayadah or Abu Tair +300 SAR)\n        </h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\" style=\"font-weight: 700;\">Package 1 (Regular Package) — Up to 11 Guests (6 Hours)</span>\n                <small class=\"weekend-note\">Filipino Captain | Morning (6-12) or Evening (1-7) | Slush smoothies & drinks + towels & snorkeling gear for use + water slide & stairs, sunbed & hanging chair | Extra hours (minimum 2 hours - 300 SAR/hr)</small>\n            </div>\n            <div class=\"trip-price\"><strong>5-6 Guests: 1,980 | 7-9 Guests: 2,480 | 9-11 Guests: 2,980 SAR</strong><br><small style=\"color: var(--gold-dark); font-weight: 700;\">(Abu Tair: +300 SAR)</small></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\" style=\"font-weight: 700; color: var(--ocean-dark);\">Package 2 (VIP Package — Max 10 Guests Only) — 6 Hours</span>\n                <small class=\"weekend-note\">Filipino captain & female assistant for VIP Package + Slush + souvenir gifts to keep + grilled burgers (2/guest) + sunbed, kayak, slide & hanging chair + 1 Big Toy included for free (tent/volleyball/circular lounge) | 2nd Big Toy 500 SAR | Towables 200 SAR (subject to waves & weather) | Extra hours (minimum 2 hours - 300 SAR/hr)</small>\n            </div>\n            <div class=\"trip-price\"><strong>5-6 Guests: 2,980 | 7-8 Guests: 3,480 | 9-10 Guests: 3,980 SAR</strong><br><small style=\"color: var(--navy); font-weight: 800;\">(VIP Package strictly up to 10 guests only)</small><br><small style=\"color: var(--gold-dark); font-weight: 700;\">(Abu Tair: +300 SAR)</small></div>\n        </div>\n        <h4 class=\"box-title\" style=\"color: var(--navy); border-bottom: 2px solid var(--ocean); padding-bottom: 6px; margin: 16px 0 10px 0;\">\n            <i class=\"fa-solid fa-ship\" style=\"color: var(--ocean);\"></i> 2. Picnic & Creek Sightseeing Tours (South Obhur)\n        </h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\" style=\"font-weight: 700;\">Standard Sightseeing Cruise</span>\n                <small class=\"weekend-note\">1 Full Hour 460 SAR (includes complimentary American coffee & tea) | Cinema is FREE for party & celebration packages exceeding 2 hours with popcorn & drinks</small>\n            </div>\n            <div class=\"trip-price\"><strong>460 SAR / hr</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\" style=\"font-weight: 700;\">Dinner & Special Occasion Packages (Optional via WhatsApp)</span>\n                <small class=\"weekend-note\">Artche Sandwiches 60 SAR | Grilled Burgers 60 SAR | Maki Sushi 120 SAR | Yacht decoration 280 SAR | Natural flowers 150 SAR | Flower bouquet 150 SAR | Drinks & coffee 25 SAR/guest | Chocolates 120-200 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>Per Package</strong></div>\n        </div>",
        "pdfLinks": [
            {
                "url": "files/barbaros/en/Open-Sea-Trips-EN.pdf",
                "filename": "Barbaros_Open_Sea_Trips.pdf",
                "label": "Open Sea Trips (PDF)"
            },
            {
                "url": "files/barbaros/en/Leisure-Cruises-EN.pdf",
                "filename": "Barbaros_Leisure_Cruises.pdf",
                "label": "Picnic Cruises (PDF)"
            }
        ],
        "images": [
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-1.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 1"
            },
            {
                "src": "images/barbaros/activities/barbaros-boat-cinema-jeddah.webp",
                "alt": "Barbaros VIP Boat - Cinema & Projector Screen"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-3.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 3"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-4.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 4"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-5.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 5"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-6.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 6"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-7.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 7"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-8.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 8"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-9.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 9"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-10.webp",
                "alt": "Barbaros VIP Boat (Barbarossa) - Photo 10"
            }
        ],
        "detailLink": "boats/barbaros",
        "calcVessel": "barbaros",
        "depositPolicy": "Deposit required to confirm booking: 50% of total cruise cost, with the remaining balance paid upon boarding on the day of the trip."
    },
    "pentos": {
        "key": "pentos",
        "name": "Pentos VIP Yacht",
        "catTag": "VIP Luxury Yacht",
        "badge": "Best Value & Luxury",
        "capacity": "Up to 12 Guests",
        "marina": "Marsa Al Ahlam",
        "keyFeature": "Luxury Yacht & Pro Photos",
        "featureIcon": "fa-solid fa-camera-retro",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "450 SAR / hr (250 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,980 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "2,280 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "🌟 Designed for luxury seekers and professional memory capturing at unbeatable value from Marsa Al Ahlam only!",
            "Premier luxury yacht combining modern sophistication, full comfort, bedroom, spacious viewing decks, and exceptional photo opportunities."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-camera-retro",
                "text": "Professional Photography: Luxury interior design with panoramic angles for unforgettable memories."
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "Departure Marina: Marsa Al Ahlam Only."
            },
            {
                "icon": "fa-solid fa-bed",
                "text": "Cabin Amenities: Master bedroom, private restroom, and wide bow and aft seating areas."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-crown\" style=\"color: var(--gold);\"></i> Pentos VIP Yacht Packages & Rates (Covers up to 6 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,980 SAR Wkday | 2,180 SAR Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>2,280 SAR Wkday | 2,480 SAR Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Deep-Sea Fishing Trips (6 / 8 / 10 / 12 Hours)</span>\n                <small class=\"weekend-note\">6h: 1,980 | 8h: 2,280 | 10h: 2,480 | 12h: 2,680 SAR (+200 SAR on weekend)</small>\n            </div>\n            <div class=\"trip-price\"><strong>Starts from 1,980 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour (0.5 – 2 Hours)</span>\n                <small class=\"weekend-note\">Half hour 250 SAR | Full hour 450 SAR (no weekend surcharge)</small>\n            </div>\n            <div class=\"trip-price\"><strong>450 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-1.webp",
                "alt": "Pentos VIP Yacht - Photo 1"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-2.webp",
                "alt": "Pentos VIP Yacht - Photo 2"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-3.webp",
                "alt": "Pentos VIP Yacht - Photo 3"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-4.webp",
                "alt": "Pentos VIP Yacht - Photo 4"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-5.webp",
                "alt": "Pentos VIP Yacht - Photo 5"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-6.webp",
                "alt": "Pentos VIP Yacht - Photo 6"
            }
        ],
        "detailLink": "boats/Beneteau",
        "calcVessel": "qimat-al-fawz-pentos",
        "depositPolicy": "Deposit required to confirm booking: 50% of total cruise cost, with the remaining balance paid upon boarding."
    },
    "qimat-al-fawz": {
        "key": "qimat-al-fawz",
        "name": "Qimat Al-Fawz Boat (2025 Model)",
        "catTag": "Modern 2025 Model",
        "badge": "Brand New 2025",
        "capacity": "Up to 9 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Leather Seats & Fresh Water",
        "featureIcon": "fa-solid fa-couch",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "350 SAR / hr (180 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,480 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "1,780 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "🌟 Modern 2025 boat combining speed, luxury seating, and high stability for Bayadah and Creek tours.",
            "Equipped with plush leather seating, marine restroom, fresh water shower, Bluetooth sound system, and snorkeling gear."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-couch",
                "text": "Plush Seating: Modern 2025 design with comfortable seating for up to 9 guests."
            },
            {
                "icon": "fa-solid fa-shower",
                "text": "Restroom & Shower: On-board marine toilet and fresh water shower."
            },
            {
                "icon": "fa-solid fa-music",
                "text": "Sound System: Premium Bluetooth audio system and full sun canopy."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-anchor\" style=\"color: var(--gold);\"></i> Qimat Al-Fawz Cruise Packages (Covers up to 6 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,480 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,780 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Deep-Sea Fishing Trips (6 / 8 / 10 / 12 Hours)</span>\n                <small class=\"weekend-note\">6h: 1,580 | 8h: 1,780 | 10h: 1,980 | 12h: 2,180 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>Starts from 1,580 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">Half hour 180 SAR | Full hour 350 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>350 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-1.webp",
                "alt": "Qimat Al-Fawz Boat (2025 Model) - Photo 1"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-2.webp",
                "alt": "Qimat Al-Fawz Boat (2025 Model) - Photo 2"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-3.webp",
                "alt": "Qimat Al-Fawz Boat (2025 Model) - Photo 3"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-4.webp",
                "alt": "Qimat Al-Fawz Boat (2025 Model) - Photo 4"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-5.webp",
                "alt": "Qimat Al-Fawz Boat (2025 Model) - Photo 5"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-6.webp",
                "alt": "Qimat Al-Fawz Boat (2025 Model) - Photo 6"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-7.webp",
                "alt": "Qimat Al-Fawz Boat (2025 Model) - Photo 7"
            }
        ],
        "detailLink": "boats/qimat-al-fawz",
        "calcVessel": "qimat-al-fawz",
        "depositPolicy": "Fixed booking deposit: 300 SAR to secure the captain schedule, remaining balance paid upon boarding."
    },
    "nardo": {
        "key": "nardo",
        "name": "Nardo Luxury Yacht (Nardo Yacht)",
        "catTag": "VIP Luxury Yacht",
        "badge": "VIP Luxury Yacht",
        "capacity": "Up to 14 Guests",
        "marina": "Al-Amanah Yacht Club",
        "keyFeature": "Full A/C & Hotel Salon",
        "featureIcon": "fa-solid fa-snowflake",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "680 SAR / hr",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "From 3,680 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "From 3,980 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "🌟 The ultimate in private luxury cruising at Al-Amanah Yacht Club in Jeddah with a hotel-grade salon and full air conditioning.",
            "Spacious yacht featuring master bedroom, equipped kitchen, bathroom, plush indoor living room, and wide sunbeds on the deck."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-snowflake",
                "text": "Central Air Conditioning: Continuous chilled air throughout the salon and bedroom."
            },
            {
                "icon": "fa-solid fa-bed",
                "text": "Private Stateroom: Master bedroom with luxury fittings and guest restroom."
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "Departure Marina: Al-Amanah Yacht Club (South Obhur)."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-crown\" style=\"color: var(--gold);\"></i> Nardo VIP Yacht Packages & Rates</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span>\n                <small class=\"weekend-note\">5-7 guests: 3,680 SAR | 7-14 guests: 3,980 SAR (+300 SAR weekend)</small>\n            </div>\n            <div class=\"trip-price\"><strong>3,680 – 3,980 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span>\n                <small class=\"weekend-note\">Same packages + 300 SAR (5-7: 3,980 | 7-14: 4,280 SAR) (+300 SAR weekend)</small>\n            </div>\n            <div class=\"trip-price\"><strong>3,980 – 4,280 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Extra Hours Add-on</span>\n                <small class=\"weekend-note\">300 SAR per extra hour (minimum 2 hours)</small>\n            </div>\n            <div class=\"trip-price\"><strong>300 SAR / hr</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">First hour 680 SAR | Additional hours 580 SAR (unchanged)</small>\n            </div>\n            <div class=\"trip-price\"><strong>680 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/nardo/nardo-yacht-rental-jeddah-1.webp",
                "alt": "Nardo Luxury Yacht (Nardo Yacht) - Photo 1"
            }
        ],
        "detailLink": "boats/nardo",
        "calcVessel": "nardo",
        "depositPolicy": "Deposit required to confirm booking: 50% of total cruise cost, remaining balance paid upon boarding."
    },
    "tam": {
        "key": "tam",
        "name": "Tam Luxury Yacht (Tam Yacht)",
        "catTag": "VIP Luxury Yacht",
        "badge": "VIP Luxury Yacht",
        "capacity": "Up to 11 Guests",
        "marina": "Al-Amanah Yacht Club",
        "keyFeature": "Dedicated Generator A/C & Bedroom",
        "featureIcon": "fa-solid fa-bed",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "460 SAR / hr",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "From 1,880 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "From 2,080 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "🌟 Guaranteed continuous air conditioning with an independent generator, bedroom, and panoramic viewing deck at Al-Amanah Yacht Club.",
            "Perfect private yacht for families seeking privacy and upscale comfort on Bayadah or Abu Tair island excursions."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-snowflake",
                "text": "Heavy-Duty A/C: Powered by a dedicated on-board generator."
            },
            {
                "icon": "fa-solid fa-bed",
                "text": "Comfortable Bedroom: Quiet private room for relaxation."
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "Departure Marina: Al-Amanah Yacht Club (South Obhur)."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-crown\" style=\"color: var(--gold);\"></i> Tam VIP Yacht Packages & Rates</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span>\n                <small class=\"weekend-note\">5-6 guests: 1,880 SAR | 7-10 guests: 2,280 SAR (+200 SAR weekend)</small>\n            </div>\n            <div class=\"trip-price\"><strong>1,880 – 2,280 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span>\n                <small class=\"weekend-note\">Same packages + 200 SAR (5-6: 2,080 | 7-10: 2,480 SAR) (+200 SAR weekend)</small>\n            </div>\n            <div class=\"trip-price\"><strong>2,080 – 2,480 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Extra Hours Add-on</span>\n                <small class=\"weekend-note\">300 SAR per extra hour (minimum 2 hours)</small>\n            </div>\n            <div class=\"trip-price\"><strong>300 SAR / hr</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">First hour 460 SAR | Additional hours 430 SAR (unchanged)</small>\n            </div>\n            <div class=\"trip-price\"><strong>460 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/tam/tam-yacht-rental-jeddah-1.webp",
                "alt": "Tam Luxury Yacht (Tam Yacht) - Photo 1"
            }
        ],
        "detailLink": "boats/tam",
        "calcVessel": "tam",
        "depositPolicy": "Deposit required to confirm booking: 50% of total cruise cost, remaining balance paid upon boarding."
    },
    "baby-ambassador": {
        "key": "baby-ambassador",
        "name": "Baby Yacht Ambassador (36 FT Aria)",
        "catTag": "Luxury Baby Yacht",
        "badge": "Luxury Baby Yacht",
        "capacity": "Up to 11 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "A/C Salon, Bedroom & Kitchen",
        "featureIcon": "fa-solid fa-couch",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "980 SAR / hr (696 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "2,980 Wkday | 3,280 Wkend",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Trolling Fishing (6h)",
                "val": "3,180 Wkday | 3,480 Wkend",
                "icon": "fa-solid fa-fish"
            }
        ],
        "descriptions": [
            "Sleek 36-foot luxury yacht with air-conditioned indoor salon, comfortable bedroom, kitchen, and optional live BBQ meal."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-snowflake",
                "text": "Air-Conditioned Salon & Bedroom."
            },
            {
                "icon": "fa-solid fa-drumstick-bite",
                "text": "Optional Fresh On-Board BBQ Meal (+600 SAR)."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-ship\" style=\"color: var(--gold);\"></i> Ambassador 36 FT Packages & Rates</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>2,980 Wkday | 3,280 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>3,280 Wkday | 3,580 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Trolling Fishing Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>3,180 Wkday | 3,480 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Obhur Creek Sightseeing Tour</span></div>\n            <div class=\"trip-price\"><strong>980 SAR / hr (696 half hr)</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Optional Fresh BBQ Meal Add-on</span></div>\n            <div class=\"trip-price\"><strong>+600 SAR</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-1.webp",
                "alt": "Baby Yacht Ambassador (36 FT Aria) - Photo 1"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-2.webp",
                "alt": "Baby Yacht Ambassador (36 FT Aria) - Photo 2"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-3.webp",
                "alt": "Baby Yacht Ambassador (36 FT Aria) - Photo 3"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-4.webp",
                "alt": "Baby Yacht Ambassador (36 FT Aria) - Photo 4"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-5.webp",
                "alt": "Baby Yacht Ambassador (36 FT Aria) - Photo 5"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-6.webp",
                "alt": "Baby Yacht Ambassador (36 FT Aria) - Photo 6"
            }
        ],
        "detailLink": "boats/baby-ambassador",
        "calcVessel": "baby-yacht-ambassador",
        "depositPolicy": "Deposit: 700 SAR weekday / 1,000 SAR weekend, remaining balance paid upon boarding."
    },
    "baby-orax-40": {
        "key": "baby-orax-40",
        "name": "Baby Yacht Oryx (40 FT)",
        "catTag": "Luxury Baby Yacht",
        "badge": "Brand New 40 FT",
        "capacity": "Up to 10 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Ultra-Luxury 40 FT Yacht",
        "featureIcon": "fa-solid fa-gem",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "1,050 SAR / hr (700 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "4,080 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "4,380 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Spacious and ultra-modern 40-foot luxury yacht equipped with premium amenities, air conditioning, and top-tier luxury."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-gem",
                "text": "Luxury 40-Foot Layout with Full A/C."
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "Private Restroom and Fresh Water Shower."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-gem\" style=\"color: var(--gold);\"></i> Oryx 40 FT Packages & Rates</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>4,080 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>4,380 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Obhur Creek Sightseeing Tour</span></div>\n            <div class=\"trip-price\"><strong>1,050 SAR / hr (700 half hr)</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-1.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 1"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-2.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 2"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-3.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 3"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-4.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 4"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-5.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 5"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-6.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 6"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-7.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 7"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-8.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 8"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-9.webp",
                "alt": "Baby Yacht Oryx (40 FT) - Photo 9"
            }
        ],
        "detailLink": "boats/baby-orax-40",
        "calcVessel": "baby-yacht-orax-40",
        "depositPolicy": "Deposit: 700 SAR weekday / 1,000 SAR weekend, remaining balance paid upon boarding."
    },
    "baby-al-jawhari": {
        "key": "baby-al-jawhari",
        "name": "Al-Jawhari VIP Yacht",
        "catTag": "VIP Baby Yacht",
        "badge": "VIP Luxury & Comfort",
        "capacity": "Up to 11 Guests",
        "marina": "Al-Amanah Yacht Club",
        "keyFeature": "Bow Sunbed & Water Toys",
        "featureIcon": "fa-solid fa-sun",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "580 SAR / hr",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "2,480 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "2,780 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "🌟 Private luxury cruising with bow sunbed, comfortable cabin, and exciting water sports at Al-Amanah Yacht Club."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-bed",
                "text": "Master Bedroom & Private Galley."
            },
            {
                "icon": "fa-solid fa-water",
                "text": "Towable Banana Boat Water Toy (+250 SAR)."
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "Departure Marina: Al-Amanah Yacht Club (South Obhur)."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-crown\" style=\"color: var(--gold);\"></i> Al-Jawhari VIP Yacht Packages & Rates</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span><small class=\"weekend-note\">One price up to 11 guests, no weekend surcharge</small></div>\n            <div class=\"trip-price\"><strong>2,480 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span><small class=\"weekend-note\">One price up to 11 guests, no weekend surcharge</small></div>\n            <div class=\"trip-price\"><strong>2,780 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Extra Hours Add-on</span><small class=\"weekend-note\">300 SAR per extra hour (minimum 2 hours)</small></div>\n            <div class=\"trip-price\"><strong>300 SAR / hr</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Obhur Creek Sightseeing Tour</span></div>\n            <div class=\"trip-price\"><strong>580 SAR / hr</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Towable Banana Boat Water Toy</span><small class=\"weekend-note\">Available as an add-on in open sea cruises</small></div>\n            <div class=\"trip-price\"><strong>+250 SAR</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-1.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 1"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-2.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 2"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-3.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 3"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-4.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 4"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-5.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 5"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-6.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 6"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-7.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 7"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-8.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 8"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-9.webp",
                "alt": "Al-Jawhari VIP Yacht - Photo 9"
            }
        ],
        "detailLink": "boats/al-jawhari",
        "calcVessel": "al-jawhari",
        "depositPolicy": "Deposit required: 50% of total cruise cost, remaining balance paid upon boarding."
    },
    "al-ameed": {
        "key": "al-ameed",
        "name": "Al-Ameed Large Boat",
        "catTag": "Large Group Boat",
        "badge": "Best Space & Group Value",
        "capacity": "Up to 11 Guests",
        "marina": "Marsa Al Ahlam",
        "keyFeature": "6-Hour Cruises & 12-Hour Fishing",
        "featureIcon": "fa-solid fa-fish-fins",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "380 SAR / hr",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,480 Wkday | 1,780 Wkend",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair (6h)",
                "val": "1,780 Wkday | 2,080 Wkend",
                "icon": "fa-solid fa-fish"
            }
        ],
        "descriptions": [
            "Spacious heavy-duty boat at Marsa Al Ahlam ideal for families and groups for 6-hour Bayadah cruises and 12-hour deep-sea fishing trips."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "Maximum Capacity: Up to 11 guests."
            },
            {
                "icon": "fa-solid fa-clock",
                "text": "6-Hour Duration for Bayadah & Abu Tair (12h/10h for Fishing)."
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "Departure Marina: Marsa Al Ahlam."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-users\" style=\"color: var(--navy);\"></i> Al-Ameed Group Boat Packages (6 Hours / Fishing 12h-10h)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,480 Wkday | 1,780 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,780 Wkday | 2,080 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Fishing & Bayadah Combo (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,950 Wkday | 2,250 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Only (12h Wkday / 10h Wkend)</span><small class=\"weekend-note\">Duration & pricing unchanged</small></div>\n            <div class=\"trip-price\"><strong>1,780 Wkday | 2,080 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Add-ons</span><small class=\"weekend-note\">Extra Hour: 150 SAR/hr | Extra Guest (after 6): 100 SAR/person (excluding fishing)</small></div>\n            <div class=\"trip-price\"><strong>150 SAR/hr | 80 SAR/guest</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Obhur Creek Sightseeing Tour</span></div>\n            <div class=\"trip-price\"><strong>380 SAR / hr (250 half hr)</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-1.webp",
                "alt": "Al-Ameed Large Boat - Photo 1"
            },
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-2.webp",
                "alt": "Al-Ameed Large Boat - Photo 2"
            },
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-3.webp",
                "alt": "Al-Ameed Large Boat - Photo 3"
            }
        ],
        "detailLink": "boats/al-ameed",
        "calcVessel": "al-ameed",
        "depositPolicy": "Deposit: 200 SAR weekday / 300 SAR weekend, remaining balance paid upon boarding."
    },
    "norseen-large": {
        "key": "norseen-large",
        "name": "Norseen Large Boat",
        "catTag": "Large Cruiser",
        "badge": "Huge Capacity & Power",
        "capacity": "Up to 14 Guests",
        "marina": "Marsa Al Ahlam",
        "keyFeature": "Extra-Large Capacity for Families",
        "featureIcon": "fa-solid fa-users",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "480 SAR / hr",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,780 Wkday | 1,980 Wkend",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair or Fishing",
                "val": "2,080 Wkday | 2,280 Wkend",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Extra-large vessel at Marsa Al Ahlam designed for corporate events, big family gatherings, and large group swimming trips."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "Capacity: Accommodates up to 14 guests comfortably."
            },
            {
                "icon": "fa-solid fa-shield-halved",
                "text": "Comprehensive safety gear and life jackets for all."
            },
            {
                "icon": "fa-solid fa-map-location-dot",
                "text": "Departure Marina: Marsa Al Ahlam."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-users\" style=\"color: var(--navy);\"></i> Norseen Large Boat Packages & Rates (Up to 14 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,780 Wkday | 1,980 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>2,080 Wkday | 2,280 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>2,080 Wkday | 2,280 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing (10 / 12 Hours)</span></div>\n            <div class=\"trip-price\"><strong>10h: 2,280/2,480 | 12h: 2,480/2,680 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Obhur Creek Sightseeing Tour</span></div>\n            <div class=\"trip-price\"><strong>480 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-1.webp",
                "alt": "Norseen Large Boat - Photo 1"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-2.webp",
                "alt": "Norseen Large Boat - Photo 2"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-3.webp",
                "alt": "Norseen Large Boat - Photo 3"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-4.webp",
                "alt": "Norseen Large Boat - Photo 4"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-5.webp",
                "alt": "Norseen Large Boat - Photo 5"
            }
        ],
        "detailLink": "boats/norseen-large",
        "calcVessel": "norseen-large",
        "depositPolicy": "Fixed deposit: 300 SAR to confirm booking, remaining balance paid upon boarding."
    },
    "large-yacht": {
        "key": "large-yacht",
        "name": "Royal Large Yacht",
        "catTag": "Grand VIP Yacht",
        "badge": "Royal Luxury",
        "capacity": "Up to 30 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Royal Luxury for Events & Parties",
        "featureIcon": "fa-solid fa-champagne-glasses",
        "pricingRows": [
            {
                "label": "Creek Cruise (Hourly)",
                "val": "2,000 Wkday | 2,200 Wkend",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (Hourly)",
                "val": "1,980 Wkday | 2,180 Wkend",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (Hourly)",
                "val": "2,280 Wkday | 2,480 Wkend",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Grand royal yacht fully outfitted for weddings, birthdays, corporate celebrations, and luxury VIP island cruises up to 30 guests."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-users",
                "text": "Capacity: Accommodates up to 30 guests maximum."
            },
            {
                "icon": "fa-solid fa-crown",
                "text": "Royal Elegance: Multi-deck luxury layout with grand salon."
            },
            {
                "icon": "fa-solid fa-music",
                "text": "Event audio-visual system and party lighting."
            },
            {
                "icon": "fa-solid fa-clock",
                "text": "Minimum booking duration: 2 hours."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-champagne-glasses\" style=\"color: var(--gold);\"></i> Royal Large Yacht Hourly Rates (Min 2 Hours Booking)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Grand Cruise</span>\n                <small class=\"weekend-note\">Up to 30 guests permitted</small>\n            </div>\n            <div class=\"trip-price\"><strong>2,000 Wkday | 2,200 Wkend (Hourly)</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Bayadah Island or Khor Saud Grand Cruise</span>\n                <small class=\"weekend-note\">Up to 30 guests permitted for island cruise</small>\n            </div>\n            <div class=\"trip-price\"><strong>1,980 Wkday | 2,180 Wkend (Hourly)</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Abu Tair Island Grand Cruise</span>\n                <small class=\"weekend-note\">+300 SAR flat fuel surcharge per trip</small>\n            </div>\n            <div class=\"trip-price\"><strong>2,280 Wkday | 2,480 Wkend (Hourly)</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-10.webp",
                "alt": "Royal Large Yacht - Photo 1"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-1.webp",
                "alt": "Royal Large Yacht - Photo 2"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-2.webp",
                "alt": "Royal Large Yacht - Photo 3"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-3.webp",
                "alt": "Royal Large Yacht - Photo 4"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-9.webp",
                "alt": "Royal Large Yacht - Photo 5"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-4.webp",
                "alt": "Royal Large Yacht - Photo 6"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-5.webp",
                "alt": "Royal Large Yacht - Photo 7"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-6.webp",
                "alt": "Royal Large Yacht - Photo 8"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-7.webp",
                "alt": "Royal Large Yacht - Photo 9"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-8.webp",
                "alt": "Royal Large Yacht - Photo 10"
            }
        ],
        "detailLink": "boats/large-yacht",
        "calcVessel": "large-yacht",
        "depositPolicy": "Deposit required: 50% of total cruise cost, remaining balance paid upon boarding."
    },
    "seven-1": {
        "key": "seven-1",
        "name": "Seven 1 Boat (10 Meters)",
        "catTag": "Cruising & Fishing",
        "badge": "Seven 1",
        "capacity": "Up to 9 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Full Canopy, Shower & Sound System",
        "featureIcon": "fa-solid fa-music",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "350 SAR / hr (180 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,280 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "1,580 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Comfortable cruising and fishing boat equipped with marine restroom, fresh water shower, sound system, and swim gear."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-restroom",
                "text": "Marine restroom and fresh water shower."
            },
            {
                "icon": "fa-solid fa-umbrella",
                "text": "Full sun shade canopy and comfortable seating."
            },
            {
                "icon": "fa-solid fa-life-ring",
                "text": "Full snorkeling goggles and life jackets."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-anchor\" style=\"color: var(--ocean);\"></i> Cruise Packages & Rates (Covers up to 6 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Deep-Sea Fishing Trips (6 / 8 / 10 / 12 Hours)</span>\n                <small class=\"weekend-note\">6h: 1,380 | 8h: 1,580 | 10h: 1,780 | 12h: 1,980 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>Starts from 1,380 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">Half hour 180 SAR | Full hour 350 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>350 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/seven-1/seven-1-boat-rental-jeddah-1.webp",
                "alt": "Seven 1 Boat (10 Meters) - Photo 1"
            }
        ],
        "detailLink": "boats/seven-1",
        "calcVessel": "seven-boat",
        "depositPolicy": "Fixed deposit: 300 SAR to confirm booking, remaining balance paid upon boarding."
    },
    "seven-2": {
        "key": "seven-2",
        "name": "Seven 2 Boat",
        "catTag": "Cruising & Fishing",
        "badge": "Seven 2",
        "capacity": "Up to 9 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Comfortable Seating & Swim Gear",
        "featureIcon": "fa-solid fa-life-ring",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "350 SAR / hr (180 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,280 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "1,580 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Reliable, fast, and comfortable boat perfect for family swimming trips in Bayadah or relaxing tours in Obhur Creek."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-couch",
                "text": "Comfortable family seating with full shade."
            },
            {
                "icon": "fa-solid fa-shower",
                "text": "Restroom and fresh water shower."
            },
            {
                "icon": "fa-solid fa-music",
                "text": "Bluetooth sound system."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-anchor\" style=\"color: var(--ocean);\"></i> Cruise Packages & Rates (Covers up to 6 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Deep-Sea Fishing Trips (6 / 8 / 10 / 12 Hours)</span>\n                <small class=\"weekend-note\">6h: 1,380 | 8h: 1,580 | 10h: 1,780 | 12h: 1,980 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>Starts from 1,380 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">Half hour 180 SAR | Full hour 350 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>350 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/seven-2/seven-2-boat-rental-jeddah-1.webp",
                "alt": "Seven 2 Boat - Photo 1"
            },
            {
                "src": "images/seven-2/seven-2-boat-rental-jeddah-2.webp",
                "alt": "Seven 2 Boat - Photo 2"
            },
            {
                "src": "images/seven-2/seven-2-boat-rental-jeddah-3.webp",
                "alt": "Seven 2 Boat - Photo 3"
            }
        ],
        "detailLink": "boats/seven-2",
        "calcVessel": "seven-boat-2",
        "depositPolicy": "Fixed deposit: 300 SAR to confirm booking, remaining balance paid upon boarding."
    },
    "seven-3": {
        "key": "seven-3",
        "name": "Seven 3 Boat",
        "catTag": "Cruising & Fishing",
        "badge": "Seven 3",
        "capacity": "Up to 9 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Swimming, Bayadah & Fishing Trips",
        "featureIcon": "fa-solid fa-water",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "350 SAR / hr (180 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,280 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "1,580 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "High-performance boat piloted by an experienced captain, providing enjoyable swimming, fishing, and sightseeing trips."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-fish",
                "text": "Equipped for fishing and Bayadah swimming."
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "Marine restroom & freshwater shower."
            },
            {
                "icon": "fa-solid fa-music",
                "text": "Bluetooth stereo."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-anchor\" style=\"color: var(--ocean);\"></i> Cruise Packages & Rates (Covers up to 6 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Deep-Sea Fishing Trips (6 / 8 / 10 / 12 Hours)</span>\n                <small class=\"weekend-note\">6h: 1,380 | 8h: 1,580 | 10h: 1,780 | 12h: 1,980 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>Starts from 1,380 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">Half hour 180 SAR | Full hour 350 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>350 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/seven-3/seven-3-boat-rental-jeddah-1.webp",
                "alt": "Seven 3 Boat - Photo 1"
            },
            {
                "src": "images/seven-3/seven-3-boat-rental-jeddah-2.webp",
                "alt": "Seven 3 Boat - Photo 2"
            }
        ],
        "detailLink": "boats/seven-3",
        "calcVessel": "seven-boat-3",
        "depositPolicy": "Fixed deposit: 300 SAR to confirm booking, remaining balance paid upon boarding."
    },
    "shaheen": {
        "key": "shaheen",
        "name": "Shaheen Boat",
        "catTag": "Cruising & Fishing",
        "badge": "Shaheen",
        "capacity": "Up to 9 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Fast, Stable & Full Safety Equipment",
        "featureIcon": "fa-solid fa-gauge-high",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "350 SAR / hr (180 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,480 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "1,780 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Fast and stable boat with full sun canopy, high safety standards, and excellent maneuverability in open waters."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-gauge-high",
                "text": "High speed and stability."
            },
            {
                "icon": "fa-solid fa-shower",
                "text": "Restroom and fresh water shower."
            },
            {
                "icon": "fa-solid fa-life-ring",
                "text": "Full safety equipment."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-anchor\" style=\"color: var(--ocean);\"></i> Cruise Packages & Rates (Covers up to 6 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,480 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,780 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Deep-Sea Fishing Trips (6 / 8 / 10 / 12 Hours)</span>\n                <small class=\"weekend-note\">6h: 1,580 | 8h: 1,780 | 10h: 1,980 | 12h: 2,180 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>Starts from 1,580 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">Half hour 180 SAR | Full hour 350 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>350 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-1.webp",
                "alt": "Shaheen Boat - Photo 1"
            },
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-2.webp",
                "alt": "Shaheen Boat - Photo 2"
            },
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-3.webp",
                "alt": "Shaheen Boat - Photo 3"
            },
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-4.webp",
                "alt": "Shaheen Boat - Photo 4"
            }
        ],
        "detailLink": "boats/shaheen",
        "calcVessel": "shaheen",
        "depositPolicy": "Fixed deposit: 300 SAR to confirm booking, remaining balance paid upon boarding."
    },
    "bahr": {
        "key": "bahr",
        "name": "Bahr Boat",
        "catTag": "Cruising & Fishing",
        "badge": "Bahr",
        "capacity": "Up to 9 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Family Privacy & Fresh Water Shower",
        "featureIcon": "fa-solid fa-shower",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "350 SAR / hr (180 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,280 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "1,580 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Spacious and cozy family boat offering shaded lounges, onboard restroom, freshwater shower, and snorkeling equipment."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-shower",
                "text": "Fresh water shower & restroom."
            },
            {
                "icon": "fa-solid fa-umbrella",
                "text": "Full shade canopy."
            },
            {
                "icon": "fa-solid fa-music",
                "text": "Bluetooth music system."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-anchor\" style=\"color: var(--ocean);\"></i> Cruise Packages & Rates (Covers up to 6 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Deep-Sea Fishing Trips (6 / 8 / 10 / 12 Hours)</span>\n                <small class=\"weekend-note\">6h: 1,380 | 8h: 1,580 | 10h: 1,780 | 12h: 1,980 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>Starts from 1,380 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">Half hour 180 SAR | Full hour 350 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>350 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-1.webp",
                "alt": "Bahr Boat - Photo 1"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-2.webp",
                "alt": "Bahr Boat - Photo 2"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-3.webp",
                "alt": "Bahr Boat - Photo 3"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-4.webp",
                "alt": "Bahr Boat - Photo 4"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-5.webp",
                "alt": "Bahr Boat - Photo 5"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-6.webp",
                "alt": "Bahr Boat - Photo 6"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-7.webp",
                "alt": "Bahr Boat - Photo 7"
            }
        ],
        "detailLink": "boats/bahr",
        "calcVessel": "bahr",
        "depositPolicy": "Fixed deposit: 300 SAR to confirm booking, remaining balance paid upon boarding."
    },
    "al-noor-al-azraq": {
        "key": "al-noor-al-azraq",
        "name": "Al-Noor Al-Azraq Boat",
        "catTag": "Cruising & Fishing",
        "badge": "Blue Light",
        "capacity": "Up to 9 Guests",
        "marina": "Red Sea Marina",
        "keyFeature": "Night Illumination & Creek Tours",
        "featureIcon": "fa-solid fa-moon",
        "pricingRows": [
            {
                "label": "Creek Cruise",
                "val": "350 SAR / hr (180 half hr)",
                "icon": "fa-solid fa-ship"
            },
            {
                "label": "Bayada / Khor Saud (6h)",
                "val": "1,280 SAR",
                "icon": "fa-solid fa-umbrella-beach"
            },
            {
                "label": "Abu Tair Island (6h)",
                "val": "1,580 SAR",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Charming boat with atmospheric nighttime lighting, sound system, and comfortable seating for scenic Obhur evening cruises."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-moon",
                "text": "Special night illumination."
            },
            {
                "icon": "fa-solid fa-music",
                "text": "Bluetooth sound system."
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "Restroom and shower."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-anchor\" style=\"color: var(--ocean);\"></i> Cruise Packages & Rates (Covers up to 6 Guests)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Bayadah Island or Khor Saud Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (6 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Deep-Sea Fishing Trips (6 / 8 / 10 / 12 Hours)</span>\n                <small class=\"weekend-note\">6h: 1,380 | 8h: 1,580 | 10h: 1,780 | 12h: 1,980 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>Starts from 1,380 SAR</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Obhur Creek Sightseeing Tour</span>\n                <small class=\"weekend-note\">Half hour 180 SAR | Full hour 350 SAR</small>\n            </div>\n            <div class=\"trip-price\"><strong>350 SAR / hr</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/al-noor-al-azraq/al-noor-al-azraq-boat-rental-jeddah-1.webp",
                "alt": "Al-Noor Al-Azraq Boat - Photo 1"
            },
            {
                "src": "images/al-noor-al-azraq/al-noor-al-azraq-boat-rental-jeddah-2.webp",
                "alt": "Al-Noor Al-Azraq Boat - Photo 2"
            }
        ],
        "detailLink": "boats/al-noor-al-azraq",
        "calcVessel": "al-noor-al-azraq",
        "depositPolicy": "Fixed deposit: 300 SAR to confirm booking, remaining balance paid upon boarding."
    },
    "jaguar": {
        "key": "jaguar",
        "name": "Jaguar Boat (South Jeddah)",
        "catTag": "Southern Marinas",
        "badge": "South Jeddah | Jaguar",
        "capacity": "Up to 8 Guests",
        "marina": "South Jeddah marinas",
        "keyFeature": "Specialized Deep-Sea Fishing",
        "featureIcon": "fa-solid fa-fish",
        "pricingRows": [
            {
                "label": "Fishing Trip (8h)",
                "val": "1,180 Wkday | 1,280 Wkend",
                "icon": "fa-solid fa-fish"
            },
            {
                "label": "Fishing Trip (10h)",
                "val": "1,280 Wkday | 1,380 Wkend",
                "icon": "fa-solid fa-fish-fins"
            },
            {
                "label": "Fishing Trip (12h)",
                "val": "1,480 Wkday | 1,580 Wkend",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Equipped deep-sea fishing vessel in South Jeddah with live bait tank, advanced fishfinder GPS, and tackle."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-fish",
                "text": "Live bait tank and fishing tackle included."
            },
            {
                "icon": "fa-solid fa-compass",
                "text": "GPS fishfinder and veteran captain."
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "Restroom and shaded deck."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-fish\" style=\"color: var(--gold);\"></i> Southern Deep-Sea Fishing Rates (Includes Bait & Tackle)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,180 Wkday | 1,280 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (10 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 Wkday | 1,380 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (12 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,480 Wkday | 1,580 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/jaguar/jaguar-boat-rental-jeddah-1.webp",
                "alt": "Jaguar Boat (South Jeddah) - Photo 1"
            },
            {
                "src": "images/jaguar/jaguar-boat-rental-jeddah-2.webp",
                "alt": "Jaguar Boat (South Jeddah) - Photo 2"
            }
        ],
        "detailLink": "boats/jaguar",
        "calcVessel": "jaguar",
        "depositPolicy": "Deposit: 300 SAR (8h/10h) or 400 SAR (12h), remaining balance paid upon boarding."
    },
    "ghazal-obhur": {
        "key": "ghazal-obhur",
        "name": "Ghazal Obhur Boat (South Jeddah)",
        "catTag": "Southern Marinas",
        "badge": "South Jeddah | Ghazal",
        "capacity": "Up to 8 Guests",
        "marina": "Southern Marinas",
        "keyFeature": "Proven Deep Coral Fishing Spots",
        "featureIcon": "fa-solid fa-anchor",
        "pricingRows": [
            {
                "label": "Fishing Trip (8h)",
                "val": "1,180 Wkday | 1,280 Wkend",
                "icon": "fa-solid fa-fish"
            },
            {
                "label": "Fishing Trip (10h)",
                "val": "1,280 Wkday | 1,380 Wkend",
                "icon": "fa-solid fa-fish-fins"
            },
            {
                "label": "Fishing Trip (12h)",
                "val": "1,480 Wkday | 1,580 Wkend",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Fast fishing boat departing from southern marinas to premier fishing grounds and coral reefs in the Red Sea."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-fish",
                "text": "Tackle and live bait provided."
            },
            {
                "icon": "fa-solid fa-anchor",
                "text": "Visits to prime deep coral reef spots."
            },
            {
                "icon": "fa-solid fa-life-ring",
                "text": "Full safety gear."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-fish\" style=\"color: var(--gold);\"></i> Southern Deep-Sea Fishing Rates (Includes Bait & Tackle)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,180 Wkday | 1,280 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (10 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 Wkday | 1,380 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (12 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,480 Wkday | 1,580 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/ghazal-obhur/ghazal-obhur-boat-rental-jeddah-1.webp",
                "alt": "Ghazal Obhur Boat (South Jeddah) - Photo 1"
            },
            {
                "src": "images/ghazal-obhur/ghazal-obhur-boat-rental-jeddah-2.webp",
                "alt": "Ghazal Obhur Boat (South Jeddah) - Photo 2"
            }
        ],
        "detailLink": "boats/ghazal-obhur",
        "calcVessel": "ghazal-obhur",
        "depositPolicy": "Deposit: 300 SAR (8h/10h) or 400 SAR (12h), remaining balance paid upon boarding."
    },
    "bin-shuraiq": {
        "key": "bin-shuraiq",
        "name": "Bin Shuraiq Boat (South Jeddah)",
        "catTag": "Southern Marinas",
        "badge": "South Jeddah | Bin Shuraiq",
        "capacity": "Up to 8 Guests",
        "marina": "Southern Marinas",
        "keyFeature": "Veteran Captain in Deep Waters",
        "featureIcon": "fa-solid fa-compass",
        "pricingRows": [
            {
                "label": "Fishing Trip (8h)",
                "val": "1,180 Wkday | 1,280 Wkend",
                "icon": "fa-solid fa-fish"
            },
            {
                "label": "Fishing Trip (10h)",
                "val": "1,280 Wkday | 1,380 Wkend",
                "icon": "fa-solid fa-fish-fins"
            },
            {
                "label": "Fishing Trip (12h)",
                "val": "1,480 Wkday | 1,580 Wkend",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Top-equipped vessel for plentiful catches and island visits with an experienced local captain who knows the sea intimately."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-fish",
                "text": "Fishing gear and live bait tank."
            },
            {
                "icon": "fa-solid fa-compass",
                "text": "Expert local captain."
            },
            {
                "icon": "fa-solid fa-restroom",
                "text": "Marine toilet on board."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-fish\" style=\"color: var(--gold);\"></i> Southern Deep-Sea Fishing Rates (Includes Bait & Tackle)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,180 Wkday | 1,280 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (10 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 Wkday | 1,380 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (12 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,480 Wkday | 1,580 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/bin-shuraiq/bin-shuraiq-boat-rental-jeddah-1.webp",
                "alt": "Bin Shuraiq Boat (South Jeddah) - Photo 1"
            },
            {
                "src": "images/bin-shuraiq/bin-shuraiq-boat-rental-jeddah-2.webp",
                "alt": "Bin Shuraiq Boat (South Jeddah) - Photo 2"
            }
        ],
        "detailLink": "boats/bin-shuraiq",
        "calcVessel": "bin-shuraiq",
        "depositPolicy": "Deposit: 300 SAR (8h/10h) or 400 SAR (12h), remaining balance paid upon boarding."
    },
    "shawq-al-layl": {
        "key": "shawq-al-layl",
        "name": "Shawq Al-Layl Boat (South Jeddah)",
        "catTag": "Southern Marinas",
        "badge": "South Jeddah | Shawq Al-Layl",
        "capacity": "Up to 8 Guests",
        "marina": "Southern Marinas",
        "keyFeature": "Night Fishing & Island Adventures",
        "featureIcon": "fa-solid fa-cloud-moon",
        "pricingRows": [
            {
                "label": "Fishing Trip (8h)",
                "val": "1,180 Wkday | 1,280 Wkend",
                "icon": "fa-solid fa-fish"
            },
            {
                "label": "Fishing Trip (10h)",
                "val": "1,280 Wkday | 1,380 Wkend",
                "icon": "fa-solid fa-fish-fins"
            },
            {
                "label": "Fishing Trip (12h)",
                "val": "1,480 Wkday | 1,580 Wkend",
                "icon": "fa-solid fa-compass"
            }
        ],
        "descriptions": [
            "Specialized in night fishing adventures and southern island excursions with modern safety equipment and full gear."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-moon",
                "text": "Night fishing lighting and tackle."
            },
            {
                "icon": "fa-solid fa-fish",
                "text": "Live bait tank."
            },
            {
                "icon": "fa-solid fa-shield-halved",
                "text": "Complete safety gear."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-fish\" style=\"color: var(--gold);\"></i> Southern Deep-Sea Fishing Rates (Includes Bait & Tackle)</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,180 Wkday | 1,280 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (10 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,280 Wkday | 1,380 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Deep-Sea Fishing Trip (12 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,480 Wkday | 1,580 Wkend</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\"><span class=\"trip-name\">Abu Tair Island Cruise (8 Hours)</span></div>\n            <div class=\"trip-price\"><strong>1,580 SAR</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/shawq-al-layl/shawq-al-layl-boat-rental-jeddah-1.webp",
                "alt": "Shawq Al-Layl Boat (South Jeddah) - Photo 1"
            },
            {
                "src": "images/shawq-al-layl/shawq-al-layl-boat-rental-jeddah-2.webp",
                "alt": "Shawq Al-Layl Boat (South Jeddah) - Photo 2"
            }
        ],
        "detailLink": "boats/shawq-al-layl",
        "calcVessel": "shawq-al-layl",
        "depositPolicy": "Deposit: 300 SAR (8h/10h) or 400 SAR (12h), remaining balance paid upon boarding."
    },
    "individual": {
        "key": "individual",
        "name": "Shared Individual Seat Trips",
        "catTag": "Group Sharing",
        "badge": "Single Seat Bookings",
        "capacity": "Single Seats (Families & Singles)",
        "marina": "Red Sea Marina",
        "keyFeature": "Sea Pool, DJ, Snacks & Hospitality",
        "featureIcon": "fa-solid fa-person-swimming",
        "pricingRows": [
            {
                "label": "Economy Seat",
                "val": "250 SAR / person",
                "icon": "fa-solid fa-ticket"
            },
            {
                "label": "VIP Seat",
                "val": "280 SAR / person",
                "icon": "fa-solid fa-crown"
            },
            {
                "label": "VVIP Luxury Seat",
                "val": "320 SAR / person",
                "icon": "fa-solid fa-gem"
            }
        ],
        "descriptions": [
            "Join exciting group trips to Bayadah or deep-sea fishing. Book your individual seat and meet new sea lovers with full hospitality and DJ music."
        ],
        "specs": [
            {
                "icon": "fa-solid fa-person-swimming",
                "text": "Floating ocean swimming pool."
            },
            {
                "icon": "fa-solid fa-music",
                "text": "DJ music and entertainment."
            },
            {
                "icon": "fa-solid fa-cookie-bite",
                "text": "Complimentary snacks and drinks."
            }
        ],
        "packagesHtml": "<h4 class=\"box-title\"><i class=\"fa-solid fa-ticket\" style=\"color: var(--ocean);\"></i> Shared Individual Seat Packages</h4>\n        <div class=\"trip-price-item\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\">Economy Package (Single Seat)</span>\n                <small class=\"weekend-note\">Shared swimming or fishing trip, life jacket, and soft drinks</small>\n            </div>\n            <div class=\"trip-price\"><strong>250 SAR / person</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\" style=\"color: var(--gold-dark, #b8860b);\">VIP Package (Single Seat)</span>\n                <small class=\"weekend-note\">Bayadah swimming, snacks, water games, and DJ entertainment</small>\n            </div>\n            <div class=\"trip-price\"><strong>280 SAR / person</strong></div>\n        </div>\n        <div class=\"trip-price-item border-top-dash\">\n            <div class=\"trip-info\">\n                <span class=\"trip-name\" style=\"color: var(--ocean-dark);\">VVIP Luxury Package (Single Seat)</span>\n                <small class=\"weekend-note\">Premium seating, floating ocean pool, photography, and luxury hospitality</small>\n            </div>\n            <div class=\"trip-price\"><strong>320 SAR / person</strong></div>\n        </div>",
        "pdfLinks": [],
        "images": [
            {
                "src": "images/shared-boat-trip-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 1"
            },
            {
                "src": "images/shared-boat-trip-jeddah-2.webp",
                "alt": "Shared Individual Seat Trips - Photo 2"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 3"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-5.webp",
                "alt": "Shared Individual Seat Trips - Photo 4"
            },
            {
                "src": "images/barbaros/barbaros-boat-rental-jeddah-8.webp",
                "alt": "Shared Individual Seat Trips - Photo 5"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 6"
            },
            {
                "src": "images/beneteau/beneteau-yacht-rental-jeddah-2.webp",
                "alt": "Shared Individual Seat Trips - Photo 7"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-10.webp",
                "alt": "Shared Individual Seat Trips - Photo 8"
            },
            {
                "src": "images/large-yacht/large-yacht-rental-jeddah-2.webp",
                "alt": "Shared Individual Seat Trips - Photo 9"
            },
            {
                "src": "images/baby-ambassador/baby-ambassador-baby-yacht-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 10"
            },
            {
                "src": "images/baby-orax-40/baby-orax-40-baby-yacht-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 11"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 12"
            },
            {
                "src": "images/al-jawhari/al-jawhari-yacht-rental-jeddah-8.webp",
                "alt": "Shared Individual Seat Trips - Photo 13"
            },
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 14"
            },
            {
                "src": "images/al-ameed/al-ameed-boat-rental-jeddah-2.webp",
                "alt": "Shared Individual Seat Trips - Photo 15"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 16"
            },
            {
                "src": "images/norseen-large/norseen-large-boat-rental-jeddah-2.webp",
                "alt": "Shared Individual Seat Trips - Photo 17"
            },
            {
                "src": "images/qimat-al-fawz/qimat-al-fawz-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 18"
            },
            {
                "src": "images/seven-1/seven-1-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 19"
            },
            {
                "src": "images/seven-2/seven-2-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 20"
            },
            {
                "src": "images/seven-3/seven-3-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 21"
            },
            {
                "src": "images/shaheen/shaheen-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 22"
            },
            {
                "src": "images/bahr/bahr-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 23"
            },
            {
                "src": "images/al-noor-al-azraq/al-noor-al-azraq-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 24"
            },
            {
                "src": "images/jaguar/jaguar-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 25"
            },
            {
                "src": "images/ghazal-obhur/ghazal-obhur-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 26"
            },
            {
                "src": "images/bin-shuraiq/bin-shuraiq-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 27"
            },
            {
                "src": "images/shawq-al-layl/shawq-al-layl-boat-rental-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 28"
            },
            {
                "src": "images/shared-boat-trip-jeddah-1.webp",
                "alt": "Shared Individual Seat Trips - Photo 29"
            },
            {
                "src": "images/shared-boat-trip-jeddah-2.webp",
                "alt": "Shared Individual Seat Trips - Photo 30"
            },
            {
                "src": "images/logo.webp",
                "alt": "Shared Individual Seat Trips - Photo 31"
            }
        ],
        "detailLink": "boats/individual-trips",
        "calcVessel": "individual",
        "depositPolicy": "Full ticket price paid upon booking to secure your reserved individual seat."
    }
};

let currentModalBoatKey = null;
let currentModalSlideIdx = 0;
let modalSlideCount = 0;

function openBoatDetailsModal(boatKey) {
    const isEn = document.documentElement.lang === 'en' || window.location.pathname.includes('/en/');
    const dataSet = isEn ? fleetDetailsDataEn : fleetDetailsData;
    const boat = dataSet[boatKey] || fleetDetailsData[boatKey];
    if (!boat) {
        console.warn('Boat data not found for:', boatKey);
        return;
    }

    currentModalBoatKey = boatKey;
    const modal = document.getElementById('boatDetailsModal');
    if (!modal) return;

    // 1. Header elements
    const titleEl = document.getElementById('modalBoatTitle');
    const catEl = document.getElementById('modalBoatCat');
    const capEl = document.getElementById('modalBoatCapacity');
    const marinaEl = document.getElementById('modalBoatMarina');

    if (titleEl) titleEl.textContent = boat.name;
    if (catEl) catEl.textContent = boat.catTag;
    if (capEl) capEl.innerHTML = '<i class="fa-solid fa-users"></i> <span>' + boat.capacity + '</span>';
    if (marinaEl) marinaEl.innerHTML = '<i class="fa-solid fa-location-dot"></i> <span>' + boat.marina + '</span>';

    // 2. Images Gallery Slider & Thumbnails
    const slidesContainer = document.getElementById('modalSlidesContainer');
    const thumbStrip = document.getElementById('modalThumbnailsStrip');
    if (slidesContainer) {
        slidesContainer.innerHTML = '';
        currentModalSlideIdx = 0;
        modalSlideCount = boat.images.length;

        boat.images.forEach((img, idx) => {
            const imgEl = document.createElement('img');
            imgEl.className = 'slide' + (idx === 0 ? ' active' : '');
            let imgSrc = img.src;
            if (isEn && !imgSrc.startsWith('../') && !imgSrc.startsWith('http')) {
                imgSrc = '../' + imgSrc;
            }
            imgEl.src = imgSrc;
            imgEl.alt = img.alt || boat.name;
            imgEl.decoding = 'async';
            imgEl.width = 600;
            imgEl.height = 375;
            if (idx === 0) {
                imgEl.setAttribute('fetchpriority', 'high');
            } else {
                imgEl.loading = 'lazy';
            }
            slidesContainer.appendChild(imgEl);
        });

        // Setup Prev/Next buttons and Counter in modalSlider
        const modalSlider = document.getElementById('modalSlider');
        if (modalSlider) {
            modalSlider.querySelectorAll('.slider-btn, .slider-counter').forEach(el => el.remove());

            if (modalSlideCount > 1) {
                const prevBtn = document.createElement('button');
                prevBtn.type = 'button';
                prevBtn.className = 'slider-btn prev-btn';
                prevBtn.setAttribute('aria-label', isEn ? 'Previous Image' : 'الصورة السابقة');
                prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>';
                prevBtn.onclick = (e) => { e.stopPropagation(); switchModalSlide((currentModalSlideIdx - 1 + modalSlideCount) % modalSlideCount); };
                modalSlider.appendChild(prevBtn);

                const nextBtn = document.createElement('button');
                nextBtn.type = 'button';
                nextBtn.className = 'slider-btn next-btn';
                nextBtn.setAttribute('aria-label', isEn ? 'Next Image' : 'الصورة التالية');
                nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';
                nextBtn.onclick = (e) => { e.stopPropagation(); switchModalSlide((currentModalSlideIdx + 1) % modalSlideCount); };
                modalSlider.appendChild(nextBtn);

                const counter = document.createElement('div');
                counter.className = 'slider-counter';
                counter.id = 'modalSliderCounter';
                counter.textContent = '1 / ' + modalSlideCount;
                modalSlider.appendChild(counter);

                // Touch Swipe Support on Modal Slider
                let modalTouchStartX = 0;
                let modalTouchStartY = 0;
                modalSlider.ontouchstart = (e) => {
                    if (e.touches && e.touches.length > 0) {
                        modalTouchStartX = e.touches[0].clientX;
                        modalTouchStartY = e.touches[0].clientY;
                    }
                };
                modalSlider.ontouchend = (e) => {
                    if (e.changedTouches && e.changedTouches.length > 0) {
                        const diffX = e.changedTouches[0].clientX - modalTouchStartX;
                        const diffY = e.changedTouches[0].clientY - modalTouchStartY;
                        if (Math.abs(diffX) > 35 && Math.abs(diffX) > Math.abs(diffY)) {
                            if (diffX < 0) {
                                switchModalSlide((currentModalSlideIdx + 1) % modalSlideCount);
                            } else {
                                switchModalSlide((currentModalSlideIdx - 1 + modalSlideCount) % modalSlideCount);
                            }
                        }
                    }
                };
            }
        }
    }

    if (thumbStrip) {
        thumbStrip.innerHTML = '';
        if (boat.images.length > 1) {
            thumbStrip.style.display = 'flex';
            boat.images.forEach((img, idx) => {
                const thumb = document.createElement('div');
                thumb.className = 'modal-thumb' + (idx === 0 ? ' active' : '');
                let thumbSrc = img.src;
                if (isEn && !thumbSrc.startsWith('../') && !thumbSrc.startsWith('http')) {
                    thumbSrc = '../' + thumbSrc;
                }
                thumb.innerHTML = '<img src="' + thumbSrc + '" alt="" loading="lazy">';
                thumb.onclick = () => switchModalSlide(idx);
                thumbStrip.appendChild(thumb);
            });
        } else {
            thumbStrip.style.display = 'none';
        }
    }

    // 3. Descriptions
    const descEl = document.getElementById('modalDescriptions');
    if (descEl) {
        if (boat.descriptions && boat.descriptions.length > 0) {
            descEl.innerHTML = boat.descriptions.map(d => '<p>' + d + '</p>').join('');
        } else {
            descEl.innerHTML = isEn
                ? '<p>' + boat.name + ' — Top-rated marine cruise experience in Jeddah with professional crew and 5-star service.</p>'
                : '<p>' + boat.name + ' — أفضل تجربة إبحار متكاملة بجدة مع طاقم محترف وخدمة 5 نجوم.</p>';
        }
    }

    // 4. Packages & Pricing
    const pkgEl = document.getElementById('modalPackagesWrapper');
    if (pkgEl) {
        pkgEl.innerHTML = boat.packagesHtml || (isEn ? '<p class="no-packages">Please contact us for customized cruise packages.</p>' : '<p class="no-packages">يرجى التواصل لتحديد الباقة المناسبة.</p>');
    }

    // 5. Specs & Amenities
    const specsEl = document.getElementById('modalSpecsGrid');
    if (specsEl) {
        if (boat.specs && boat.specs.length > 0) {
            specsEl.innerHTML = boat.specs.map(s => '<li><i class="' + s.icon + '"></i><span>' + s.text + '</span></li>').join('');
        } else {
            specsEl.innerHTML = isEn
                ? '<li><i class="fa-solid fa-circle-check"></i><span>Full safety gear and life jackets available onboard</span></li>'
                : '<li><i class="fa-solid fa-circle-check"></i><span>معدات السلامة وسترات النجاة متوفرة بالكامل</span></li>';
        }
    }

    // 6. PDF Downloads
    const pdfCard = document.getElementById('modalPdfCard');
    const pdfActions = document.getElementById('modalPdfActions');
    if (pdfCard && pdfActions) {
        if (boat.pdfLinks && boat.pdfLinks.length > 0) {
            pdfCard.style.display = 'block';
            pdfActions.innerHTML = boat.pdfLinks.map(pdf => {
                let pdfUrl = pdf.url;
                if (isEn && !pdfUrl.startsWith('../') && !pdfUrl.startsWith('http')) {
                    pdfUrl = '../' + pdfUrl;
                }
                return '<a href="' + pdfUrl + '" target="_blank" download="' + (pdf.filename || '') + '" class="modal-pdf-btn"><i class="fa-solid fa-file-pdf"></i> <span>' + pdf.label + '</span></a>';
            }).join('');
        } else {
            pdfCard.style.display = 'none';
            pdfActions.innerHTML = '';
        }
    }

    // 7. Deposit Policy
    const depositEl = document.getElementById('modalDepositPolicy');
    if (depositEl) {
        depositEl.textContent = boat.depositPolicy;
    }

    // 8. Sticky Action Buttons
    const calcBtn = document.getElementById('modalCalcActionBtn');
    if (calcBtn) {
        calcBtn.innerHTML = isEn
            ? '<i class="fa-solid fa-calculator"></i> <span>Calculate & Book</span>'
            : '<i class="fa-solid fa-calculator"></i> <span>احسب واحجز بالحاسبة</span>';
    }

    const waBtn = document.getElementById('modalWhatsAppActionBtn');
    if (waBtn) {
        waBtn.innerHTML = isEn
            ? '<i class="fa-brands fa-whatsapp"></i> <span>Instant WhatsApp Booking</span>'
            : '<i class="fa-brands fa-whatsapp"></i> <span>حجز فوري عبر واتساب</span>';
        const phone = '966568390147';
        const msg = isEn
            ? 'Hello, I would like to inquire and book ' + boat.name + ' with Orca Marine Trips.'
            : 'السلام عليكم، أود الاستفسار وحجز ' + boat.name + ' مع أوركا للرحلات البحرية.';
        const slug = (boat.detailLink || '').split('/').pop();
        waBtn.href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(msg + (slug ? teamConfirmLine(slug, boat.name, isEn) : ''));
    }

    const shareBtn = document.getElementById('modalShareActionBtn');
    if (shareBtn) {
        shareBtn.title = isEn ? 'Share Boat Link' : 'مشاركة رابط القارب';
        shareBtn.setAttribute('aria-label', isEn ? 'Share Boat Link' : 'مشاركة رابط القارب');
    }

    // Update Direct Boat Page Link
    const boatPageMap = {
        'barbaros': 'barbaros',
        'pentos': 'Beneteau',
        'qimat-al-fawz': 'qimat-al-fawz',
        'nardo': 'nardo',
        'tam': 'tam',
        'baby-ambassador': 'baby-ambassador',
        'baby-orax-40': 'baby-orax-40',
        'baby-al-jawhari': 'al-jawhari',
        'al-ameed': 'al-ameed',
        'norseen-large': 'norseen-large',
        'large-yacht': 'large-yacht',
        'seven-1': 'seven-1',
        'seven-2': 'seven-2',
        'seven-3': 'seven-3',
        'shaheen': 'shaheen',
        'bahr': 'bahr',
        'al-noor-al-azraq': 'al-noor-al-azraq',
        'jaguar': 'jaguar',
        'ghazal-obhur': 'ghazal-obhur',
        'bin-shuraiq': 'bin-shuraiq',
        'shawq-al-layl': 'shawq-al-layl',
        'individual': 'individual-trips'
    };
    const targetFile = boatPageMap[boatKey] || (boatKey);
    const targetUrl = 'boats/' + targetFile;
    const directPageBtn = document.getElementById('modalDirectBoatPageBtn');
    if (directPageBtn) {
        directPageBtn.href = targetUrl;
        directPageBtn.title = isEn ? 'Open dedicated boat page' : 'الانتقال إلى صفحة القارب المستقلة';
    }
    const stickyPageBtn = document.getElementById('modalStickyBoatPageBtn');
    if (stickyPageBtn) {
        stickyPageBtn.href = targetUrl;
        stickyPageBtn.title = isEn ? 'Open dedicated boat page' : 'الانتقال إلى صفحة القارب المستقلة';
    }

    // Show modal & disable background scroll
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Reset scroll of modal body
    const bodyEl = document.getElementById('modalSheetBody');
    if (bodyEl) bodyEl.scrollTop = 0;
}

function switchModalSlide(idx) {
    currentModalSlideIdx = idx;
    const slides = document.querySelectorAll('#modalSlidesContainer .slide');
    const thumbs = document.querySelectorAll('#modalThumbnailsStrip .modal-thumb');
    const counter = document.getElementById('modalSliderCounter');

    slides.forEach((s, i) => {
        if (i === idx) s.classList.add('active');
        else s.classList.remove('active');
    });

    thumbs.forEach((t, i) => {
        if (i === idx) {
            t.classList.add('active');
            t.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } else {
            t.classList.remove('active');
        }
    });

    if (counter) {
        counter.textContent = (idx + 1) + ' / ' + modalSlideCount;
    }
}

function closeBoatDetailsModal() {
    const modal = document.getElementById('boatDetailsModal');
    if (modal) {
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
    }
    // Only reset overflow if calculator modal is not active
    const calcModal = document.getElementById('calculatorModal');
    if (!calcModal || !calcModal.classList.contains('active')) {
        document.body.style.overflow = '';
    }
    currentModalBoatKey = null;
}

function onModalBookCalc() {
    if (!currentModalBoatKey) return;
    const boat = fleetDetailsData[currentModalBoatKey];
    closeBoatDetailsModal();
    if (window.openCalculatorModal) {
        if (boat && boat.calcVessel) {
            window.openCalculatorModal(boat.calcVessel);
        } else if (currentModalBoatKey === 'individual') {
            window.openCalculatorModal(null, null, 'individual');
        } else {
            window.openCalculatorModal();
        }
    }
}

function onModalShare() {
    if (!currentModalBoatKey) return;
    const boat = fleetDetailsData[currentModalBoatKey];
    if (boat) {
        shareBoatDirect(boat.key, boat.detailLink);
    }
}

function shareBoatDirect(boatKey, detailLink) {
    const isEn = document.documentElement.lang === 'en' || window.location.pathname.includes('/en/');
    const dataSet = isEn ? fleetDetailsDataEn : fleetDetailsData;
    const boat = dataSet[boatKey] || fleetDetailsData[boatKey];
    const defaultName = isEn ? 'Orca Marine Boat' : 'قارب أوركا للرحلات البحرية';
    const name = boat ? boat.name : defaultName;
    const relativeUrl = detailLink || ('./#package-' + boatKey);
    const fullUrl = new URL(relativeUrl, window.location.href).href;
    doShare(name, fullUrl);
}

// Global modal bindings
window.openBoatDetailsModal = openBoatDetailsModal;
window.closeBoatDetailsModal = closeBoatDetailsModal;
window.switchModalSlide = switchModalSlide;
window.onModalBookCalc = onModalBookCalc;
window.onModalShare = onModalShare;
window.shareBoatDirect = shareBoatDirect;

// Close on backdrop click & Escape key
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('boatDetailsModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeBoatDetailsModal();
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('boatDetailsModal');
            if (modal && modal.classList.contains('active')) {
                closeBoatDetailsModal();
            }
        }
    });
});
