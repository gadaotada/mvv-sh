"use strict";

(() => {
    function savedTheme() {
        try {
            const theme = localStorage.getItem("theme");
            if (theme === "light" || theme === "dark") return theme;
        } catch {
            // Storage can be disabled. The CSS controls still work on this page.
        }
        return "system";
    }

    // Apply the preference before the stylesheet and header arrive.
    const root = document.documentElement;
    root.dataset.theme = savedTheme();

    // The header can paint while the rest of the HTML is still arriving.
    // Sync the picker as soon as the parser adds the saved option.
    const themeObserver = new MutationObserver(() => {
        const theme = document.querySelector('select[name="mode"]');
        if (!theme?.querySelector(`option[value="${root.dataset.theme}"]`)) return;

        themeObserver.disconnect();
        theme.value = root.dataset.theme;
        delete root.dataset.theme;

        theme.addEventListener("change", () => {
            try {
                localStorage.setItem("theme", theme.value);
            } catch {
                // Keep the current selection even if it can't be saved.
            }
        });

        window.addEventListener("pageshow", (event) => {
            if (!event.persisted) return;
            theme.value = savedTheme();

            // Back/Forward can resume a frozen fade or start one for a newer preference.
            // Finish CSS transitions before reveal, leaving the scene's animations running.
            for (const animation of document.getAnimations()) {
                if (animation instanceof CSSTransition) animation.finish();
            }
        });
    });
    themeObserver.observe(root, { childList: true, subtree: true });

    const scrollKey = "languageScroll";

    // Both translations render the same sections, but their heights can differ.
    function scrollStops(header) {
        const bottom = root.scrollHeight - root.clientHeight;
        const offset = scrollY - header.offsetHeight;
        const sections = document.querySelectorAll("main :is(aside,form,section,h3)");
        const tops = Array.from(sections, section =>
            Math.min(bottom, section.getBoundingClientRect().top + offset)
        );
        return [0, ...tops, bottom];
    }

    function rememberPosition(destination, header) {
        if (scrollY <= 0) return;
        const stops = scrollStops(header);
        const index = stops.findLastIndex(top => top <= scrollY);
        const start = stops[index];
        const end = stops[index + 1];
        const progress = end === undefined ? 0 : (scrollY - start) / (end - start);
        try {
            sessionStorage.setItem(scrollKey, JSON.stringify([destination, index, progress]));
        } catch {
            // Language navigation still works when storage is disabled.
        }
    }

    function restorePosition(destination, header) {
        let path, index, progress;
        try {
            const value = sessionStorage.getItem(scrollKey);
            if (!value) return;
            sessionStorage.removeItem(scrollKey);
            [path, index, progress] = JSON.parse(value);
        } catch {
            // Ignore blocked storage or an unreadable position.
            return;
        }
        if (path !== destination || progress < 0 || progress > 1) return;
        const stops = scrollStops(header);
        const start = stops[index];
        const end = stops[index + 1] ?? start;
        const top = start + progress * (end - start);
        if (Number.isFinite(top)) scrollTo(0, top);
    }

    document.addEventListener("DOMContentLoaded", () => {
        // Stop watching even if the header arrived without the saved option.
        themeObserver.disconnect();
        const header = document.querySelector(".site-header");
        const menu = document.getElementById("site-menu");
        header.querySelector('a[aria-current="page"]')?.addEventListener("click", (event) => {
            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            menu.hidePopover?.();
        });

        const desktop = matchMedia("(min-width: 40rem)");
        desktop.addEventListener("change", () => {
            if (desktop.matches) menu.hidePopover?.();
        });

        header.addEventListener("focusout", (event) => {
            if (event.relatedTarget && !header.contains(event.relatedTarget)) {
                menu.hidePopover?.();
            }
        });

        const language = document.querySelector('select[name="language"]');
        const currentLanguage = language.value;
        language.addEventListener("change", () => {
            rememberPosition(language.value, header);
            location.assign(language.value);
        });

        restorePosition(currentLanguage, header);

        window.addEventListener("pageshow", (event) => {
            if (event.persisted) language.value = currentLanguage;
        });
    });
})();
