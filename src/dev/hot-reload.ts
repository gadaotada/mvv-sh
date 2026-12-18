import type { Request, Response } from "express";

const bootId = crypto.randomUUID();

export function hotReloadEvents(req: Request, res: Response) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    res.write(`retry: 700\ndata: ${bootId}\n\n`);
    req.on("close", () => res.end());
}

export const hotReloadScript = `<script type="module">
    let bootId = null;
    const source = new EventSource("/__hot-reload");
    source.onmessage = event => {
        if (bootId && bootId !== event.data) location.reload();
        bootId = event.data;
    };
    window.addEventListener("beforeunload", () => source.close());
</script>`;
