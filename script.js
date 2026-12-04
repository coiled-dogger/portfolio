

/* REELREVIEWZ FULLSCREEN VIEWER */



// NAVIGATION
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');

if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('open');
        menuButton.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.nav a').forEach((link) => {
        link.addEventListener('click', () => {
            nav.classList.remove('open');
            menuButton.setAttribute('aria-expanded', 'false');
        });
    });
}

// FOOTER YEAR
const yearElement = document.getElementById('year');

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

// REELREVIEWZ IMAGE SLIDERS
// The next image is loaded in the background and only swapped in once it is
// ready, so the current screenshot never blanks out. Missing files are skipped.
document.querySelectorAll('.rr-slider').forEach((slider) => {
    const image = slider.querySelector('img');
    if (!image || !slider.dataset.images) return;

    const images = slider.dataset.images.split('|').map((src) => src.trim()).filter(Boolean);
    const previous = slider.querySelector('.rr-prev');
    const next = slider.querySelector('.rr-next');

    let index = 0;
    let busy = false;

    // Start downloading every screenshot now
    images.forEach((src) => { const preload = new Image(); preload.src = src; });

    function show(direction, tries = 0) {
        if (tries >= images.length) { busy = false; return; }   // nothing loadable

        const target = (index + direction + images.length) % images.length;
        const loader = new Image();

        loader.onload = () => {
            index = target;
            image.src = images[target];
            busy = false;
        };
        loader.onerror = () => {
            console.warn('Image not found, skipping:', images[target]);
            index = target;
            show(direction, tries + 1);
        };
        loader.src = images[target];
    }

    function changeImage(direction) {
        if (busy) return;
        busy = true;
        show(direction);
    }

    if (previous) {
        previous.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            changeImage(-1);
        });
    }

    if (next) {
        next.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            changeImage(1);
        });
    }
});

// REELREVIEWZ GALLERY (filter tabs + full-screen viewer with arrows)
(function () {
    const grid = document.querySelector('.rr-grid');
    if (!grid) return;

    const shots = Array.from(grid.querySelectorAll('.rr-shot'));
    const filters = document.querySelectorAll('.rr-filter');

    let viewer = null;
    let list = [];
    let current = 0;
    let lastFocus = null;

    // Filter tabs
    filters.forEach((button) => {
        button.addEventListener('click', () => {
            const group = button.dataset.filter;
            filters.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
            shots.forEach((shot) => {
                shot.hidden = group !== 'all' && shot.dataset.group !== group;
            });
        });
    });

    function render() {
        const shot = list[current];
        const thumb = shot.querySelector('img');
        viewer.image.src = thumb.currentSrc || thumb.src;
        viewer.image.alt = thumb.alt;
        viewer.caption.textContent = shot.dataset.caption + '  ·  ' + (current + 1) + ' / ' + list.length;
    }

    function step(direction) {
        current = (current + direction + list.length) % list.length;
        render();
    }

    function close() {
        if (!viewer) return;
        viewer.root.remove();
        viewer = null;
        document.body.style.overflow = '';
        if (lastFocus) lastFocus.focus();
    }

    function open(shot) {
        list = shots.filter((s) => !s.hidden);
        current = list.indexOf(shot);
        lastFocus = document.activeElement;

        const root = document.createElement('div');
        root.className = 'rr-viewer';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', 'Screenshot viewer');
        root.innerHTML =
            '<button class="rr-viewer-btn rr-viewer-close" type="button" aria-label="Close viewer">✕</button>' +
            '<button class="rr-viewer-btn rr-viewer-prev" type="button" aria-label="Previous screenshot">←</button>' +
            '<img alt="">' +
            '<button class="rr-viewer-btn rr-viewer-next" type="button" aria-label="Next screenshot">→</button>' +
            '<p class="rr-viewer-cap"></p>';

        viewer = {
            root,
            image: root.querySelector('img'),
            caption: root.querySelector('.rr-viewer-cap')
        };

        root.querySelector('.rr-viewer-close').addEventListener('click', close);
        root.querySelector('.rr-viewer-prev').addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
        root.querySelector('.rr-viewer-next').addEventListener('click', (e) => { e.stopPropagation(); step(1); });
        root.addEventListener('click', (e) => { if (e.target === root) close(); });

        // Swipe on touch screens
        let startX = 0;
        viewer.image.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
        viewer.image.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - startX;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        });

        document.body.appendChild(root);
        document.body.style.overflow = 'hidden';
        render();
        root.querySelector('.rr-viewer-close').focus();
    }

    shots.forEach((shot) => shot.addEventListener('click', () => open(shot)));

    document.addEventListener('keydown', (event) => {
        if (!viewer) return;
        if (event.key === 'Escape') close();
        if (event.key === 'ArrowLeft') step(-1);
        if (event.key === 'ArrowRight') step(1);
    });
})();

// REELREVIEWZ FULLSCREEN VIEWER
document.addEventListener('click', (event) => {
    const existingViewer = document.querySelector('.rr-lightbox');

    // Close fullscreen when its background or image is clicked
    if (existingViewer) {
        if (event.target === existingViewer ||
            event.target === existingViewer.querySelector('img')) {
            existingViewer.remove();
            document.body.style.overflow = '';
        }
        return;
    }

    // Open fullscreen when a gallery image is clicked
    const image = event.target.closest('.rr-slider img');

    if (!image) return;

    const viewer = document.createElement('div');
    viewer.className = 'rr-lightbox';

    const fullImage = document.createElement('img');
    fullImage.src = image.currentSrc || image.src;
    fullImage.alt = image.alt;

    viewer.appendChild(fullImage);
    document.body.appendChild(viewer);

    document.body.style.overflow = 'hidden';
});

// Close fullscreen with Escape
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        const viewer = document.querySelector('.rr-lightbox');

        if (viewer) {
            viewer.remove();
            document.body.style.overflow = '';
        }
    }
});

// SCROLL REVEAL ANIMATION
const revealElements = document.querySelectorAll(
    'section, .project-card, .skill-card'
);

revealElements.forEach(element => {
    element.classList.add('reveal');
});

const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, {
    threshold: 0,
    rootMargin: '0px 0px -8% 0px'
});

revealElements.forEach(element => {
    revealObserver.observe(element);
});



// VIDEO SWITCHER
(function () {
    const editingVideos = [
        "https://drive.google.com/file/d/1YpYD2EC5r-UqMohRMVJAP8pA2riwQA1X/preview",
        "https://drive.google.com/file/d/1OV1-Y1XnfHwVd_NHrtuOCCAlcrZnb1bU/preview",
        "https://drive.google.com/file/d/1LF7ZiPkZiKbVPgdtpz0-BHtAcCn0bI20/preview",
        "https://drive.google.com/file/d/1zy7xiBT4q9RdWusaKYAC1J1MOZ-ft0RI/preview"
    ];

    const videoTitles = [
        "Burgril creative video edit",
        "Aroha Brand Promotion",
        "Burgril cut",
        "MSDC"
    ];

    const mainVideo = document.getElementById("mainVideo");
    const videoTitle = document.getElementById("videoTitle");
    const videoButtons = document.querySelectorAll(".video-btn");

    if (!mainVideo || !videoTitle || videoButtons.length === 0) return;

    videoButtons.forEach(button => {
        button.addEventListener("click", function () {
            const index = Number(this.dataset.video);

            if (!editingVideos[index]) return;

            mainVideo.src = editingVideos[index];
            videoTitle.textContent = videoTitles[index];

            videoButtons.forEach(btn => btn.classList.remove("active"));
            this.classList.add("active");
        });
    });
})();



(function () {
    const grid = document.querySelector('.rx-grid');
    if (!grid) return;

    const shots = Array.from(grid.querySelectorAll('.rx-shot'));
    const tabs = document.querySelectorAll('.rx-tab');

    let viewer = null;
    let list = [];
    let current = 0;
    let lastFocus = null;

    // FILTER TABS
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const group = tab.dataset.filter;

            grid.dataset.filter = group;

            tabs.forEach(t =>
                t.setAttribute('aria-pressed', String(t === tab))
            );

            shots.forEach(shot => {
                shot.hidden =
                    group !== 'all' && shot.dataset.group !== group;
            });
        });
    });

    function updateImage() {
        viewer.image.style.transform =
            `translate(${viewer.x}px, ${viewer.y}px) scale(${viewer.scale})`;
    }

    function resetZoom() {
        viewer.scale = 1;
        viewer.x = 0;
        viewer.y = 0;
        updateImage();
    }

    function zoom(amount) {
        viewer.scale = Math.max(
            1,
            Math.min(6, viewer.scale + amount)
        );

        if (viewer.scale === 1) {
            viewer.x = 0;
            viewer.y = 0;
        }

        updateImage();
    }

    function render() {
        const shot = list[current];
        const thumb = shot.querySelector('img');

        viewer.image.src = thumb.currentSrc || thumb.src;
        viewer.image.alt = thumb.alt;

        viewer.caption.textContent =
            shot.dataset.caption + ' · ' +
            (current + 1) + ' / ' + list.length;

        resetZoom();
    }

    function step(direction) {
        current = (current + direction + list.length) % list.length;
        render();
    }

    function close() {
        if (!viewer) return;

        viewer.root.remove();
        viewer = null;
        document.body.style.overflow = '';

        if (lastFocus) lastFocus.focus();
    }

    function open(shot) {
        list = shots.filter(s => !s.hidden);
        current = list.indexOf(shot);
        lastFocus = document.activeElement;

        const root = document.createElement('div');
        root.className = 'rx-viewer';

        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', 'Screenshot viewer');

        root.innerHTML = `
            <button class="rx-viewer-btn rx-viewer-close"
                type="button" aria-label="Close">×</button>

            <div class="rx-viewer-zoom">
                <button type="button" class="zoom-in">+</button>
                <button type="button" class="zoom-out">−</button>
                <button type="button" class="zoom-reset">Reset</button>
            </div>

            <button class="rx-viewer-btn rx-viewer-prev"
                type="button" aria-label="Previous">←</button>

            <img alt="" draggable="false">

            <button class="rx-viewer-btn rx-viewer-next"
                type="button" aria-label="Next">→</button>

            <p class="rx-viewer-cap"></p>
        `;

        viewer = {
            root,
            image: root.querySelector('img'),
            caption: root.querySelector('.rx-viewer-cap'),
            scale: 1,
            x: 0,
            y: 0
        };

        root.querySelector('.rx-viewer-close')
            .addEventListener('click', close);

        root.querySelector('.rx-viewer-prev')
            .addEventListener('click', () => step(-1));

        root.querySelector('.rx-viewer-next')
            .addEventListener('click', () => step(1));

        root.querySelector('.zoom-in')
            .addEventListener('click', () => zoom(0.5));

        root.querySelector('.zoom-out')
            .addEventListener('click', () => zoom(-0.5));

        root.querySelector('.zoom-reset')
            .addEventListener('click', resetZoom);

        // CLOSE WHEN BACKGROUND IS CLICKED
        root.addEventListener('click', e => {
            if (e.target === root) close();
        });

        // MOUSE WHEEL ZOOM
        root.addEventListener('wheel', e => {
            e.preventDefault();
            zoom(e.deltaY < 0 ? 0.25 : -0.25);
        }, { passive: false });

        // DRAG TO MOVE ENLARGED IMAGE
        let dragging = false;
        let startX = 0;
        let startY = 0;

        viewer.image.addEventListener('pointerdown', e => {
            if (viewer.scale <= 1) return;

            dragging = true;

            startX = e.clientX - viewer.x;
            startY = e.clientY - viewer.y;

            viewer.image.classList.add('dragging');
            viewer.image.setPointerCapture(e.pointerId);
        });

        viewer.image.addEventListener('pointermove', e => {
            if (!dragging) return;

            viewer.x = e.clientX - startX;
            viewer.y = e.clientY - startY;

            updateImage();
        });

        function stopDrag() {
            dragging = false;
            viewer.image.classList.remove('dragging');
        }

        viewer.image.addEventListener('pointerup', stopDrag);
        viewer.image.addEventListener('pointercancel', stopDrag);

        // DOUBLE CLICK TO ZOOM
        viewer.image.addEventListener('dblclick', () => {
            if (viewer.scale === 1) zoom(2);
            else resetZoom();
        });

        document.body.appendChild(root);
        document.body.style.overflow = 'hidden';

        render();

        root.querySelector('.rx-viewer-close').focus();
    }

    // OPEN IMAGE
    shots.forEach(shot => {
        shot.addEventListener('click', () => open(shot));
    });

    // KEYBOARD CONTROLS
    document.addEventListener('keydown', event => {
        if (!viewer) return;

        if (event.key === 'Escape') close();
        if (event.key === 'ArrowLeft') step(-1);
        if (event.key === 'ArrowRight') step(1);

        if (event.key === '+' || event.key === '=') zoom(0.5);
        if (event.key === '-') zoom(-0.5);
        if (event.key === '0') resetZoom();
    });

})();

let showingBack = false;

const flipButton = root.querySelector('.ar-viewer-flip');

flipButton.hidden = !shot.dataset.back;

flipButton.addEventListener('click', () => {
    const activeShot = shots[current];

    if (!activeShot.dataset.back) return;

    showingBack = !showingBack;

    viewer.image.classList.add('flipping');

    setTimeout(() => {
        viewer.image.src = showingBack
            ? activeShot.dataset.back
            : activeShot.querySelector('img').src;

        viewer.image.classList.remove('flipping');

        viewer.caption.textContent =
            activeShot.dataset.caption +
            (showingBack ? ' — Back' : ' — Front');
    }, 220);
})


/* REELREVIEWZ FULLSCREEN VIEWER */



// NAVIGATION
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');

if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('open');
        menuButton.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.nav a').forEach((link) => {
        link.addEventListener('click', () => {
            nav.classList.remove('open');
            menuButton.setAttribute('aria-expanded', 'false');
        });
    });
}

// FOOTER YEAR
const yearElement = document.getElementById('year');

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

// REELREVIEWZ IMAGE SLIDERS
// The next image is loaded in the background and only swapped in once it is
// ready, so the current screenshot never blanks out. Missing files are skipped.
document.querySelectorAll('.rr-slider').forEach((slider) => {
    const image = slider.querySelector('img');
    if (!image || !slider.dataset.images) return;

    const images = slider.dataset.images.split('|').map((src) => src.trim()).filter(Boolean);
    const previous = slider.querySelector('.rr-prev');
    const next = slider.querySelector('.rr-next');

    let index = 0;
    let busy = false;

    // Start downloading every screenshot now
    images.forEach((src) => { const preload = new Image(); preload.src = src; });

    function show(direction, tries = 0) {
        if (tries >= images.length) { busy = false; return; }   // nothing loadable

        const target = (index + direction + images.length) % images.length;
        const loader = new Image();

        loader.onload = () => {
            index = target;
            image.src = images[target];
            busy = false;
        };
        loader.onerror = () => {
            console.warn('Image not found, skipping:', images[target]);
            index = target;
            show(direction, tries + 1);
        };
        loader.src = images[target];
    }

    function changeImage(direction) {
        if (busy) return;
        busy = true;
        show(direction);
    }

    if (previous) {
        previous.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            changeImage(-1);
        });
    }

    if (next) {
        next.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            changeImage(1);
        });
    }
});

// REELREVIEWZ GALLERY (filter tabs + full-screen viewer with arrows)
(function () {
    const grid = document.querySelector('.rr-grid');
    if (!grid) return;

    const shots = Array.from(grid.querySelectorAll('.rr-shot'));
    const filters = document.querySelectorAll('.rr-filter');

    let viewer = null;
    let list = [];
    let current = 0;
    let lastFocus = null;

    // Filter tabs
    filters.forEach((button) => {
        button.addEventListener('click', () => {
            const group = button.dataset.filter;
            filters.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
            shots.forEach((shot) => {
                shot.hidden = group !== 'all' && shot.dataset.group !== group;
            });
        });
    });

    function render() {
        const shot = list[current];
        const thumb = shot.querySelector('img');
        viewer.image.src = thumb.currentSrc || thumb.src;
        viewer.image.alt = thumb.alt;
        viewer.caption.textContent = shot.dataset.caption + '  ·  ' + (current + 1) + ' / ' + list.length;
    }

    function step(direction) {
        current = (current + direction + list.length) % list.length;
        render();
    }

    function close() {
        if (!viewer) return;
        viewer.root.remove();
        viewer = null;
        document.body.style.overflow = '';
        if (lastFocus) lastFocus.focus();
    }

    function open(shot) {
        list = shots.filter((s) => !s.hidden);
        current = list.indexOf(shot);
        lastFocus = document.activeElement;

        const root = document.createElement('div');
        root.className = 'rr-viewer';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', 'Screenshot viewer');
        root.innerHTML =
            '<button class="rr-viewer-btn rr-viewer-close" type="button" aria-label="Close viewer">✕</button>' +
            '<button class="rr-viewer-btn rr-viewer-prev" type="button" aria-label="Previous screenshot">←</button>' +
            '<img alt="">' +
            '<button class="rr-viewer-btn rr-viewer-next" type="button" aria-label="Next screenshot">→</button>' +
            '<p class="rr-viewer-cap"></p>';

        viewer = {
            root,
            image: root.querySelector('img'),
            caption: root.querySelector('.rr-viewer-cap')
        };

        root.querySelector('.rr-viewer-close').addEventListener('click', close);
        root.querySelector('.rr-viewer-prev').addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
        root.querySelector('.rr-viewer-next').addEventListener('click', (e) => { e.stopPropagation(); step(1); });
        root.addEventListener('click', (e) => { if (e.target === root) close(); });

        // Swipe on touch screens
        let startX = 0;
        viewer.image.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
        viewer.image.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - startX;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        });

        document.body.appendChild(root);
        document.body.style.overflow = 'hidden';
        render();
        root.querySelector('.rr-viewer-close').focus();
    }

    shots.forEach((shot) => shot.addEventListener('click', () => open(shot)));

    document.addEventListener('keydown', (event) => {
        if (!viewer) return;
        if (event.key === 'Escape') close();
        if (event.key === 'ArrowLeft') step(-1);
        if (event.key === 'ArrowRight') step(1);
    });
})();

// REELREVIEWZ FULLSCREEN VIEWER
document.addEventListener('click', (event) => {
    const existingViewer = document.querySelector('.rr-lightbox');

    // Close fullscreen when its background or image is clicked
    if (existingViewer) {
        if (event.target === existingViewer ||
            event.target === existingViewer.querySelector('img')) {
            existingViewer.remove();
            document.body.style.overflow = '';
        }
        return;
    }

    // Open fullscreen when a gallery image is clicked
    const image = event.target.closest('.rr-slider img');

    if (!image) return;

    const viewer = document.createElement('div');
    viewer.className = 'rr-lightbox';

    const fullImage = document.createElement('img');
    fullImage.src = image.currentSrc || image.src;
    fullImage.alt = image.alt;

    viewer.appendChild(fullImage);
    document.body.appendChild(viewer);

    document.body.style.overflow = 'hidden';
});

// Close fullscreen with Escape
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        const viewer = document.querySelector('.rr-lightbox');

        if (viewer) {
            viewer.remove();
            document.body.style.overflow = '';
        }
    }
});

// SCROLL REVEAL ANIMATION
const revealElements = document.querySelectorAll(
    'section, .project-card, .skill-card'
);

revealElements.forEach(element => {
    element.classList.add('reveal');
});

const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, {
    threshold: 0,
    rootMargin: '0px 0px -8% 0px'
});

revealElements.forEach(element => {
    revealObserver.observe(element);
});



// VIDEO SWITCHER
(function () {
    const editingVideos = [
        "https://drive.google.com/file/d/1YpYD2EC5r-UqMohRMVJAP8pA2riwQA1X/preview",
        "https://drive.google.com/file/d/1OV1-Y1XnfHwVd_NHrtuOCCAlcrZnb1bU/preview",
        "https://drive.google.com/file/d/1LF7ZiPkZiKbVPgdtpz0-BHtAcCn0bI20/preview",
        "https://drive.google.com/file/d/1zy7xiBT4q9RdWusaKYAC1J1MOZ-ft0RI/preview"
    ];

    const videoTitles = [
        "Burgril creative video edit",
        "Aroha Brand Promotion",
        "Burgril cut",
        "MSDC"
    ];

    const mainVideo = document.getElementById("mainVideo");
    const videoTitle = document.getElementById("videoTitle");
    const videoButtons = document.querySelectorAll(".video-btn");

    if (!mainVideo || !videoTitle || videoButtons.length === 0) return;

    videoButtons.forEach(button => {
        button.addEventListener("click", function () {
            const index = Number(this.dataset.video);

            if (!editingVideos[index]) return;

            mainVideo.src = editingVideos[index];
            videoTitle.textContent = videoTitles[index];

            videoButtons.forEach(btn => btn.classList.remove("active"));
            this.classList.add("active");
        });
    });
})();


// HERO ART: the chips switch the chart card, its colours and the hero sheet
(function () {
    const card = document.querySelector('.art-card');
    const chipStrategy = document.querySelector('.chip-top');
    const chipGrowth = document.querySelector('.chip-bottom');
    const cross = document.querySelector('.art-cross');
    const art = document.querySelector('.hero-art');
    const hero = document.querySelector('.hero');

    if (!card || !chipStrategy || !chipGrowth) return;

    const kicker = card.querySelector('.card-kicker');
    const title = card.querySelector('.chart-footer b');
    const count = card.querySelector('.chart-footer span');

    const views = {
        main:     { kicker: 'THE BIG PICTURE', title: 'Insight → Impact',    count: '01 / 03' },
        strategy: { kicker: 'STRATEGY',        title: 'Audience → Message',  count: '02 / 03' },
        growth:   { kicker: 'GROWTH MINDSET',  title: 'Test → Learn → Grow', count: '03 / 03' }
    };

    chipStrategy.dataset.view = 'strategy';
    chipGrowth.dataset.view = 'growth';

    const chips = [chipStrategy, chipGrowth];
    const themed = [card, art, hero].filter(Boolean);   // elements that carry data-view for the CSS

    themed.forEach((el) => { el.dataset.view = 'main'; });
    chips.forEach((chip) => {
        chip.setAttribute('aria-pressed', 'false');
        if (chip.tagName !== 'BUTTON') {
            chip.setAttribute('role', 'button');
            chip.setAttribute('tabindex', '0');
        }
    });

    let turns = 0;

    function show(name) {
        card.classList.add('is-swapping');
        themed.forEach((el) => { el.dataset.view = name; });
        chips.forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.view === name)));
        turns += 1;
        if (cross) cross.style.transform = 'rotate(' + turns * 90 + 'deg)';

        setTimeout(() => {
            kicker.textContent = views[name].kicker;
            title.textContent = views[name].title;
            count.textContent = views[name].count;
            card.classList.remove('is-swapping');
        }, 160);
    }

    function toggle(chip) {
        show(card.dataset.view === chip.dataset.view ? 'main' : chip.dataset.view);
    }

    chips.forEach((chip) => {
        chip.addEventListener('click', () => toggle(chip));
        chip.addEventListener('keydown', (event) => {
            if (chip.tagName === 'BUTTON') return;
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(chip); }
        });
    });
})();
