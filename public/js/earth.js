"use strict";

(() => {
    const scene = document.querySelector(".globe");
    const canvas = scene.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        scene.hidden = true;
        return;
    }

    const radius = 108;
    const degrees = Math.PI / 180;
    const turn = 2 * Math.PI;
    const tilt = 22 * degrees;
    const sinTilt = Math.sin(tilt);
    const cosTilt = Math.cos(tilt);
    const sweepMs = 72000;
    const frameMs = 1000 / 30;
    const transitMs = 2600;
    const maxSignals = 3;
    const minGapMs = 650;
    const maxGapMs = 2150;
    const rippleMs = 550;
    const fadeMs = 360;
    const trailLength = 0.32;

    function point(latitude, longitude) {
        const lat = latitude * degrees;
        const lon = longitude * degrees;
        return {
            x: Math.cos(lat) * Math.sin(lon),
            y: Math.sin(lat),
            z: Math.cos(lat) * Math.cos(lon),
        };
    }

    // Sample simplified coastlines once, spacing the dots evenly on the sphere.
    function landPoints() {
        const land = new Path2D(
            // Africa and Madagascar
            "M-17 15L-12 26 -6 30 -5 36 10 37 10 33 20 30 22 33 32 31 43 12 51 12 49 6 42 -2 39 -8 40 -15 " +
            "34 -20 35 -25 28 -33 19 -35 12 -18 13 -10 8 1 9 5 -7 4 -14 8Z" +
            "M49 -12L50 -17 45 -26 43 -23 44 -17Z" +
            // Europe and Asia
            "M-9 37L-9 44 -2 43 -5 49 2 49 9 55 13 54 21 55 25 61 19 65 17 58 11 56 5 61 14 67 27 71 42 " +
            "68 35 64 44 66 66 69 70 73 81 72 102 77 113 73 137 72 151 70 161 66 179 68 179 63 169 60 158 " +
            "51 156 56 161 61 142 58 137 52 141 49 132 42 128 35 124 40 119 39 122 30 115 23 107 21 109 " +
            "11 104 9 100 15 101 5 98 9 94 18 88 22 81 16 77 7 72 18 68 23 58 25 49 30 51 25 56 26 59 22 " +
            "53 16 44 13 35 28 36 36 30 36 26 40 36 42 41 41 37 46 29 46 28 42 23 40 23 36 16 43 13 45 18 " +
            "40 16 38 9 44 3 43 -1 38Z" +
            "M-6 50L1 52 -4 59 -6 57 -4 54ZM-10 51L-10 54 -6 55 -6 52ZM-24 64L-18 67 -13 65 -20 63Z" +
            "M132 32L140 38 143 44 145 43 141 35ZM106 6L116 7 119 1 115 -5 109 -3ZM96 5L106 -6 101 " +
            "-4ZM107 -6L116 -8 108 -9Z" +
            // Australia and Pacific islands
            "M113 -22L122 -17 131 -12 138 -16 142 -10 147 -20 154 -27 150 -37 142 -39 134 -32 126 -33 116 -35Z" +
            "M140 -3L150 -6 151 -10 142 -8 132 -2ZM167 -46L178 -37 176 -42 169 -47Z" +
            // Americas and Greenland
            "M-169 65L-155 71 -140 69 -125 70 -112 68 -100 73 -83 71 -78 65 -91 62 -94 56 -83 53 -78 58 " +
            "-66 60 -55 51 -65 48 -60 46 -72 41 -76 35 -81 30 -80 25 -83 25 -85 30 -96 28 -97 21 -91 18 " +
            "-86 22 -88 16 -83 15 -82 9 -77 8 -84 8 -94 16 -105 20 -114 31 -109 24 -118 33 -124 42 -124 " +
            "49 -132 54 -140 60 -151 60 -164 55 -158 60Z" +
            "M-73 77L-56 83 -22 82 -13 75 -22 69 -43 60 -52 63 -55 73ZM-92 75L-78 82 -65 79 -72 73ZM-84 " +
            "23L-75 21 -78 20 -84 22Z" +
            "M-80 8L-73 12 -64 10 -54 5 -49 0 -35 -6 -39 -16 -42 -23 -49 -25 -53 -33 -63 -41 -66 -50 -69 " +
            "-55 -75 -47 -72 -34 -71 -19 -79 -8 -81 -3Z" +
            "M-180 -72L-105 -74 -62 -64 -65 -75 -23 -78 11 -70 60 -66 98 -66 140 -69 166 -77 180 -72 180 " +
            "-90 -180 -90Z"
        );
        const points = [];
        const spacing = 1.65;
        ctx.save();
        ctx.resetTransform();
        for (let lat = -89; lat < 90; lat += spacing) {
            const step = spacing / Math.cos(lat * degrees);
            for (let lon = -180; lon < 180; lon += step) {
                if (ctx.isPointInPath(land, lon, lat)) points.push(point(lat, lon));
            }
        }
        ctx.restore();
        return points;
    }

    const burgas = point(42.5, 27.5);

    // Interpolate the great circle from each city to Burgas, lifting the route above the surface.
    function route(latitude, longitude, height) {
        const start = point(latitude, longitude);
        const angle = Math.acos(start.x * burgas.x + start.y * burgas.y + start.z * burgas.z);
        const steps = 80;
        return Array.from({ length: steps + 1 }, (_, index) => {
            const t = index / steps;
            const scale = (1 + height * Math.sin(t * Math.PI)) / Math.sin(angle);
            const from = scale * Math.sin((1 - t) * angle);
            const to = scale * Math.sin(t * angle);
            return {
                x: from * start.x + to * burgas.x,
                y: from * start.y + to * burgas.y,
                z: from * start.z + to * burgas.z,
            };
        });
    }

    const routes = [
        route(40.7, -74, 0.34), // New York
        route(-45.9, 170.5, 0.51), // Dunedin
        route(-33.9, 18.4, 0.38), // Cape Town
        route(35.7, 139.7, 0.31), // Tokyo
        route(-34.6, -58.4, 0.35), // Buenos Aires
        route(49.3, -123.1, 0.28), // Vancouver
        route(22.3, 114.2, 0.41), // Hong Kong
        route(-12, -77, 0.46), // Lima
    ];
    const message = route(25.8, -80.2, 0.58); // Miami

    // A slow sweep keeps the destination visible, even as the far side turns away.
    function camera(time) {
        const angle = (27.5 + 41 * Math.sin(turn * time / sweepMs - 0.45)) * degrees;
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        return ({ x, y, z }) => {
            const depth = z * cos + x * sin;
            return {
                x: radius * (x * cos - z * sin),
                y: radius * (depth * sinTilt - y * cosTilt),
                z: depth * cosTilt + y * sinTilt,
            };
        };
    }

    ctx.setTransform(2, 0, 0, 2, canvas.width / 2, canvas.height / 2);
    ctx.lineCap = "round";
    function gradient(inner, outer, stops) {
        const fill = ctx.createRadialGradient(0, 0, inner, 0, 0, outer);
        for (const [offset, color] of stops) fill.addColorStop(offset, color);
        return fill;
    }

    function globeColors() {
        const style = getComputedStyle(canvas);
        const night = style.getPropertyValue("--night").trim() === "1";
        const glowColor = night ? "#62efae" : "#61d897";
        return {
            ink: style.color,
            halo: gradient(radius, 150, [
                [0, glowColor + "70"], [0.35, glowColor + "26"], [1, glowColor + "00"],
            ]),
            ocean: gradient(0, radius, night ? [
                [0, "#061d20"], [0.8, "#0b302d"], [0.97, "#15523f"], [1, "#76edaf"],
            ] : [
                [0, "#f6fff1"], [0.8, "#dff9e1"], [0.97, "#b4efc6"], [1, "#64bc87"],
            ]),
            land: gradient(0, radius, night ? [
                [0, "#389e78"], [0.91, "#57ce98"], [1, "#dbffdd"],
            ] : [
                [0, "#49b47b"], [0.91, "#319b66"], [1, "#247f54"],
            ]),
            beam: night ? "#a4ffd0" : "#30b975",
            head: night ? "#f5fff3" : "#138554",
            glow: glowColor,
            beacon: night ? "#ccff84" : "#17965f",
        };
    }

    let colors;
    let dots;

    function disc(x, y, size, fill) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, turn);
        ctx.fill();
    }

    function drawEarth(project) {
        disc(0, 0, 150, colors.halo);
        disc(0, 0, radius, colors.ocean);
        dots ??= landPoints();
        ctx.fillStyle = colors.land;
        for (const dot of dots) {
            const { x, y, z } = project(dot);
            if (z > 0) ctx.fillRect(x - 0.78, y - 0.78, 1.56, 1.56);
        }
    }

    function glow(x, y, size, color) {
        const fill = ctx.createRadialGradient(x, y, 0, x, y, size);
        fill.addColorStop(0, color);
        fill.addColorStop(1, color + "00");
        disc(x, y, size, fill);
    }

    function obscured({ x, y, z }) {
        return z < 0 && x * x + y * y < radius * radius;
    }

    function trace(points) {
        ctx.beginPath();
        let hidden = true;
        for (const point of points) {
            if (obscured(point)) {
                hidden = true;
                continue;
            }
            if (hidden) ctx.moveTo(point.x, point.y);
            else ctx.lineTo(point.x, point.y);
            hidden = false;
        }
        ctx.stroke();
    }

    function interpolate(start, end, t) {
        return {
            x: start.x + (end.x - start.x) * t,
            y: start.y + (end.y - start.y) * t,
            z: start.z + (end.z - start.z) * t,
        };
    }

    function drawSignal(points, time, featured = false) {
        const fade = Math.min(1, time / fadeMs, (transitMs + fadeMs - time) / fadeMs);
        ctx.save();
        ctx.strokeStyle = colors.ink;
        ctx.globalAlpha = fade * (featured ? 0.6 : 0.34);
        ctx.lineWidth = 0.9;
        trace(points);
        ctx.restore();

        const progress = Math.min(1, time / transitMs);
        const position = progress * (points.length - 1);
        const index = Math.floor(position);
        const start = Math.max(0, Math.floor((progress - trailLength) * (points.length - 1)));
        const head = interpolate(points[index], points[index + 1] ?? points[index], position - index);
        const tail = points[start];
        const light = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        light.addColorStop(0, colors.beam + "00");
        light.addColorStop(0.65, colors.beam);
        light.addColorStop(1, colors.head);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = light;
        ctx.shadowColor = colors.glow;
        ctx.shadowBlur = 12;
        ctx.lineWidth = featured ? 3 : 1.9;
        trace([...points.slice(start, index + 1), head]);
        ctx.restore();
        if (time < transitMs && !obscured(head)) {
            glow(head.x, head.y, featured ? 18 : 12, colors.glow);
            disc(head.x, head.y, featured ? 3 : 2, colors.head);
        }
    }

    function beacon({ x, y }, sinceArrival) {
        glow(x, y, 19, colors.beacon);
        disc(x, y, 4.5, colors.beacon);
        disc(x, y, 2.8, "white");
        if (sinceArrival >= rippleMs) return;
        const phase = sinceArrival / rippleMs;
        ctx.beginPath();
        ctx.arc(x, y, 5 + phase * 15, 0, turn);
        ctx.strokeStyle = colors.beacon;
        ctx.lineWidth = 1.3;
        ctx.globalAlpha = 1 - phase;
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const toggle = scene.querySelector("button");
    const form = document.getElementById("contact-form");
    let elapsed = 0;
    let previousTime;
    const signals = [];
    let nextLaunch = 0;
    let lastArrival = -Infinity;
    let messagePending = false;
    let frameId;
    let lastDraw = 0;
    let visible = true;

    function addSignal(start, featured = false) {
        const available = routes.filter(path => !signals.some(signal => signal.path === path));
        const path = featured ? message : available[Math.floor(Math.random() * available.length)];
        signals.push({ path, start });
        nextLaunch = start + minGapMs + Math.random() * (maxGapMs - minGapMs);
    }

    // Start partway through two flights so reduced motion also shows the incoming signals.
    addSignal(-transitMs * 0.8);
    addSignal(-transitMs * 0.2);

    function updateSignals() {
        while (signals.length && elapsed - signals[0].start >= transitMs + fadeMs) {
            signals.shift();
        }
        if (signals.length >= maxSignals) return;
        if (messagePending || elapsed >= nextLaunch) {
            addSignal(elapsed, messagePending);
            messagePending = false;
        }
    }

    function draw() {
        const project = camera(elapsed);
        ctx.clearRect(-220, -150, 440, 300);
        drawEarth(project);
        updateSignals();
        for (const { path, start } of signals) {
            const time = elapsed - start;
            drawSignal(path.map(project), time, path === message);
            if (time >= transitMs) lastArrival = start + transitMs;
        }
        beacon(project(burgas), elapsed - lastArrival);
        lastDraw = elapsed;
    }

    function tick(now) {
        elapsed += now - (previousTime ?? now);
        previousTime = now;
        if (elapsed - lastDraw >= frameMs) draw();
        frameId = requestAnimationFrame(tick);
    }

    function updateMotion() {
        cancelAnimationFrame(frameId);
        previousTime = undefined;
        toggle.hidden = motion.matches;
        if (!visible || document.hidden) return;
        colors = globeColors();
        draw();
        if (motion.matches || toggle.ariaPressed !== "true") return;
        frameId = requestAnimationFrame(tick);
    }

    function launch() {
        if (!signals.some(signal => signal.path === message)) messagePending = true;
    }

    toggle.addEventListener("click", () => {
        toggle.ariaPressed = String(toggle.ariaPressed !== "true");
        updateMotion();
    });
    form.querySelector("textarea").addEventListener("input", launch, { once: true });
    form.addEventListener("submit", launch);
    document.querySelector('address a[href^="mailto:"]').addEventListener("click", launch);
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateMotion);
    // Paint the initial globe immediately. Only subsequent visibility changes need the observer.
    updateMotion();
    new IntersectionObserver(([entry]) => {
        if (visible === entry.isIntersecting) return;
        visible = entry.isIntersecting;
        updateMotion();
    }).observe(scene);
    document.querySelector('[name="mode"]').addEventListener("change", updateMotion);
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", updateMotion);
})();
