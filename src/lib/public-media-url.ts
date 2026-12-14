export type PublicMediaKind = "media" | "gallery" | "member" | "event";

type PublicMediaUrlOptions = {
  field?: "url" | "poster" | "mediaUrl" | "photoUrl" | "cover" | "gallery" | "media";
  index?: number;
  version?: Date | string | number | null;
};

const DATA_MEDIA_PATTERN = /^data:(image\/(?:jpeg|png|webp|gif)|video\/(?:mp4|webm));base64,/i;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

/**
 * Rewrites inline data: image/video URLs to the public streaming endpoint so
 * SSR pages stay well below Vercel's 4.5 MB payload limit and videos support Range requests.
 */
export function publicMediaUrl(
  url: string,
  kind: PublicMediaKind,
  id: string,
  options: PublicMediaUrlOptions = {},
): string {
  if (!url) return url;
  const match = DATA_MEDIA_PATTERN.exec(url);
  if (!match || !/^[a-f\d]{24}$/i.test(id)) return url;
  const mime = match[1].toLowerCase();
  const ext = MIME_EXTENSIONS[mime] ?? "bin";
  const field = options.field ?? (kind === "gallery" ? "mediaUrl" : kind === "member" ? "photoUrl" : kind === "event" ? "cover" : "url");
  const assetName = typeof options.index === "number" ? `${field}-${options.index}.${ext}` : `${field}.${ext}`;
  const params = new URLSearchParams();
  params.set("field", field);
  if (typeof options.index === "number") params.set("index", String(options.index));
  if (options.version instanceof Date) params.set("v", String(options.version.getTime()));
  else if (options.version !== undefined && options.version !== null) params.set("v", String(options.version));
  return `/api/public-media/${kind}/${id}/${assetName}?${params.toString()}`;
}

export function isVideoMediaUrl(url: string): boolean {
  return url.startsWith("data:video/") || /\.(mp4|webm)(?:$|\?)/i.test(url);
}
