"use strict";

(() => {
    function setupGallery(gallery) {
        const track = gallery.querySelector(".gallery-track");
        const slides = Array.from(track.children);
        if (slides.length < 2) return;
        const images = slides.map(slide => slide.querySelector("img"));
        const caption = gallery.querySelector("figcaption");
        const position = caption.querySelector("[data-position]");
        const title = caption.querySelector("[data-title]");
        const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
        let current;
        let pending;

        function select(index) {
            if (index === current) return;
            current = index;
            pending = undefined;
            slides.forEach((slide, i) => {
                slide.setAttribute("aria-hidden", String(i !== index));
            });
            position.textContent = `${index + 1} / ${slides.length}`;
            title.textContent = slides[index].dataset.caption;
        }

        function syncPosition() {
            // The gap keeps adjacent images out of view when a slide spans fractional pixels.
            const stride = slides[1].offsetLeft;
            const index = stride ? Math.round(track.scrollLeft / stride) : 0;
            select(Math.max(0, Math.min(index, slides.length - 1)));
        }

        function alignSlide() {
            track.scrollTo({ left: slides[current].offsetLeft, behavior: "instant" });
        }

        function slideImage(index, from, to) {
            images[index].animate(
                { translate: [`${from}px`, `${to}px`] },
                { duration: 260, easing: "ease-out" },
            );
        }

        async function move(step) {
            const next = ((pending ?? current) + step + slides.length) % slides.length;
            const image = images[next];
            pending = next;
            if (!image.complete) {
                // Keep the current image visible while an offscreen lazy image loads.
                image.loading = "eager";
                try {
                    await image.decode();
                } catch {
                    // A broken image still has its localized alt text.
                }
                if (pending !== next) return;
            }
            pending = undefined;
            if (next === current) return;

            for (const animation of track.getAnimations({ subtree: true })) {
                animation.cancel();
            }
            const previous = current;
            select(next);
            alignSlide();
            if (reducedMotion.matches) return;

            // Move just the two images, keeping the scroll snap positions fixed even on wrap.
            const offset = slides[current].offsetLeft - slides[previous].offsetLeft;
            const distance = step * track.clientWidth;
            slideImage(previous, offset, offset - distance);
            slideImage(current, distance, 0);
        }

        caption.querySelector('[data-direction="previous"]').addEventListener("click", () => move(-1));
        caption.querySelector('[data-direction="next"]').addEventListener("click", () => move(1));
        gallery.addEventListener("keydown", (event) => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            void move(event.key === "ArrowLeft" ? -1 : 1);
        });

        // Swipe and trackpad navigation use native scroll snapping.
        track.addEventListener("scroll", syncPosition);
        syncPosition();
        new ResizeObserver(alignSlide).observe(track);
        caption.hidden = false;
    }

    document.querySelectorAll("[data-gallery]").forEach(setupGallery);
})();
