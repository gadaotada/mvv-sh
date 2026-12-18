export const projectImageSizes = {
    width: 1200,
    height: 800,
    smallWidth: 600,
} as const;

export function projectImageUrl(name: string, pixels: number, format: "avif" | "webp") {
    return `/images/projects/${name}-${pixels}.${format}`;
}

export function projectImage(name: string) {
    const { width, height, smallWidth } = projectImageSizes;
    return {
        width,
        height,
        src: projectImageUrl(name, width, "webp"),
        variants: { [smallWidth]: projectImageUrl(name, smallWidth, "webp") },
        avif: {
            [smallWidth]: projectImageUrl(name, smallWidth, "avif"),
            [width]: projectImageUrl(name, width, "avif"),
        },
    };
}
