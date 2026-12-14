export type MediaLayout = { shape: "square" | "circle" | "landscape" | "portrait"; size: number };
export const defaultMediaLayout: MediaLayout = { shape: "landscape", size: 7 };
export function parseMediaLayout(value: string | null | undefined): MediaLayout { try { const parsed = JSON.parse(value ?? "{}"); if (["square", "circle", "landscape", "portrait"].includes(parsed.shape) && Number.isInteger(parsed.size) && parsed.size >= 1 && parsed.size <= 20) return parsed; } catch {} return defaultMediaLayout; }
