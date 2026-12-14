const prefix = "CES-STAGED-v1:";
const chunkSize = 1024 * 1024;

/** Upload in small requests, returning an owner-bound placeholder for a server action. */
export async function stageLargeFile(file: File, force = false): Promise<File> {
  if (!file.size || (!force && file.size <= 2 * 1024 * 1024)) return file;
  if (file.size > 8 * 1024 * 1024) throw new Error(`${file.name} is larger than 8 MB.`);
  let token = "";
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const body = new FormData();
    body.set("name", file.name); body.set("mime", file.type); body.set("size", String(file.size)); body.set("offset", String(offset)); body.set("token", token);
    body.set("chunk", file.slice(offset, offset + chunkSize), "chunk");
    const response = await fetch("/api/admin/staged-upload", { method: "POST", body });
    const result = await response.json() as { token?: string; error?: string };
    if (!response.ok || !result.token) throw new Error(result.error || `Could not upload ${file.name}.`);
    token = result.token;
  }
  return new File([prefix + token], file.name, { type: file.type });
}
