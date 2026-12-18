"use strict";

(() => {
    const tide = document.querySelector(".tide");
    const controls = document.querySelector(".tide-controls");
    const motion = controls.querySelector("[data-motion]");
    const buttons = Array.from(tide.querySelectorAll("button"));
    const technologies = [];
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const swapIntervalMs = 7500;
    let interval;
    let diving;
    let previous;

    // Resolve each swap locally, even when the browser cache is disabled.
    async function loadIcons() {
        const response = await fetch("/images/tide.svg", { mode: "same-origin" });
        if (!response.ok) throw new Error(`Loading tide icons failed (${response.status})`);
        const sprite = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
        if (sprite.documentElement.localName !== "svg") throw new Error("Invalid tide sprite");
        for (const symbol of sprite.querySelectorAll("symbol")) {
            technologies.push([symbol.id, symbol.getAttribute("aria-label")]);
        }
        const svg = sprite.documentElement;
        svg.setAttribute("width", "0");
        svg.setAttribute("height", "0");
        svg.setAttribute("aria-hidden", "true");
        svg.style.position = "absolute";
        document.body.append(svg);
    }

    function choose(items) {
        return items[Math.floor(Math.random() * items.length)];
    }

    function setTechnology(button, [id, name]) {
        button.dataset.id = id;
        button.setAttribute("aria-label", name);
        button.querySelector(".tide-name").textContent = name;
        for (const use of button.querySelectorAll("use")) {
            use.setAttribute("href", "#" + id);
        }
    }

    function replaceTechnologies(targets) {
        const pool = technologies.filter(([id]) => !buttons.some(button => button.dataset.id === id));
        for (const button of targets) {
            if (!pool.length) break;
            const index = Math.floor(Math.random() * pool.length);
            const [next] = pool.splice(index, 1);
            setTechnology(button, next);
        }
    }

    function stopDive() {
        if (!diving) return;
        delete diving.dataset.diving;
        diving = undefined;
    }

    function startDive() {
        const available = buttons.filter(button =>
            button.offsetWidth && !button.matches(':focus, :hover, [aria-expanded="true"]')
        );
        if (!available.length) return;

        const alternatives = available.filter(button => button !== previous);
        diving = alternatives.length ? choose(alternatives) : available[0];
        previous = diving;
        diving.dataset.diving = "";
    }

    function updateMotion() {
        clearInterval(interval);
        stopDive();
        if (document.hidden || reducedMotion.matches || tide.dataset.paused !== undefined) return;
        interval = setInterval(startDive, swapIntervalMs);
    }

    function reveal(button, visible) {
        if (button === diving) stopDive();
        button.setAttribute("aria-expanded", String(visible));
    }

    function setupButton(button) {
        // Both SVG layers dive together. Swap once, at the turn between descent and ascent.
        const surface = button.querySelector(".tide-air svg");
        surface.addEventListener("animationiteration", () => {
            if (button !== diving) return;
            // A hidden slot should not reserve the same technology for the entire mobile visit.
            replaceTechnologies(buttons.filter(item => item === button || !item.offsetWidth));
        });
        function finishDive() {
            if (button === diving) stopDive();
        }
        surface.addEventListener("animationend", finishDive);
        surface.addEventListener("animationcancel", finishDive);

        button.addEventListener("pointerenter", event => {
            if (event.pointerType === "mouse") reveal(button, true);
        });
        button.addEventListener("pointerleave", event => {
            if (event.pointerType === "mouse" && !button.matches(":focus-visible")) reveal(button, false);
        });
        button.addEventListener("focus", () => {
            if (button.matches(":focus-visible")) reveal(button, true);
        });
        button.addEventListener("blur", () => reveal(button, false));
        button.addEventListener("click", event => {
            if (event.pointerType === "mouse") return;
            reveal(button, button.getAttribute("aria-expanded") !== "true");
        });
    }

    function shuffle() {
        stopDive();
        replaceTechnologies(buttons);
    }

    function setup() {
        document.addEventListener("pointerdown", event => {
            for (const button of buttons) {
                if (!button.contains(event.target) && button.getAttribute("aria-expanded") === "true") {
                    reveal(button, false);
                }
            }
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") buttons.forEach(button => reveal(button, false));
        });

        controls.querySelector("[data-shuffle]").addEventListener("click", shuffle);
        motion.addEventListener("click", () => {
            const paused = tide.toggleAttribute("data-paused");
            motion.setAttribute("aria-pressed", String(!paused));
            updateMotion();
        });
        reducedMotion.addEventListener("change", updateMotion);
        document.addEventListener("visibilitychange", updateMotion);

        buttons.forEach(setupButton);
        shuffle();
        tide.hidden = false;
        controls.hidden = false;
        updateMotion();
    }

    loadIcons().then(setup).catch(error => console.error(error));
})();
