import "server-only";

/** Send bounded byte ranges so large private files can be retrieved on Vercel. */
export function privateFileResponse(request: Request, bytes: Buffer, headers: Record<string, string>) {
  const range = request.headers.get("range");
  const common = { ...headers, "Accept-Ranges": "bytes", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!range) return new Response(new Uint8Array(bytes), { headers: common });
  const match = /^bytes=(\d+)-(\d+)$/.exec(range);
  if (!match) return new Response(null, { status: 416, headers: { ...common, "Content-Range": `bytes */${bytes.length}` } });
  const start = Number(match[1]);
  const end = Math.min(Number(match[2]), bytes.length - 1);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || end - start + 1 > 2 * 1024 * 1024) {
    return new Response(null, { status: 416, headers: { ...common, "Content-Range": `bytes */${bytes.length}` } });
  }
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), { status: 206, headers: { ...common, "Content-Range": `bytes ${start}-${end}/${bytes.length}`, "Content-Length": String(end - start + 1) } });
}
