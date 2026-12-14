import { MediaLayoutFields } from "@/components/media-layout-fields";
import type { MediaLayout } from "@/lib/media-layout";
import { ReorderList } from "@/components/admin-order";
import Image from "next/image";
import Link from "next/link";
import type { Media as MediaRecord, MediaCategory, MediaPlacement } from "@prisma/client";
import { deletePageMedia, savePageMedia } from "@/app/admin/actions";
import { publicMediaUrl } from "@/lib/public-media-url";

const categoryLabels: Record<MediaCategory, string> = {
  GALLERY: "Gallery",
  HOME: "Home Page",
  ABOUT: "About Page",
  ACHIEVEMENTS: "Achievements",
  EVENT: "Events",
};

const placementOptions: Partial<Record<MediaCategory, Array<{ value: MediaPlacement; label: string }>>> = {
  HOME: [
    { value: "GALLERY", label: "Home media gallery" },
    { value: "HOME_HERO", label: "Hero background" },
    { value: "HOME_STORIES", label: "Story video" },
    { value: "HOME_INVOLVEMENT", label: "Get involved image" },
  ],
  ABOUT: [{ value: "GALLERY", label: "About photo grid" }],
  ACHIEVEMENTS: [
    { value: "GALLERY", label: "Achievements gallery" },
    { value: "ACHIEVEMENTS_HERO", label: "Achievements hero" },
    { value: "ACHIEVEMENTS_FEATURED", label: "Featured milestone image" },
  ],
};

export function AdminMediaManager({
  layouts,
  category,
  items,
  editingId,
  canWrite,
  canDelete,
}: {
  layouts: Record<string, MediaLayout>;
  category: MediaCategory;
  items: MediaRecord[];
  editingId?: string;
  canWrite: boolean;
  canDelete: boolean;
}) {
  const editing = items.find((item) => item.id === editingId);
  const placements = placementOptions[category] ?? [];

  return <>
    {canWrite && <form action={savePageMedia} className="form-card admin-inline-form media-editor-form" encType="multipart/form-data">
      <h3>{editing ? `Replace or edit: ${editing.title}` : `Add ${categoryLabels[category].toLowerCase()} media`}</h3>
      {editing && <input type="hidden" name="id" value={editing.id} />}
      <input type="hidden" name="category" value={category} />
      <div className="form-grid">
        <div className="field"><label htmlFor={`media-title-${category}`}>Title *</label><input id={`media-title-${category}`} name="title" defaultValue={editing?.title} maxLength={120} required /></div>
        <div className="field"><label htmlFor={`media-type-${category}`}>Media type</label><select id={`media-type-${category}`} name="mediaType" defaultValue={editing?.type ?? "IMAGE"}><option value="IMAGE">Photo</option><option value="VIDEO">Video</option></select></div>
        <div className="field"><label htmlFor={`media-placement-${category}`}>Placement</label><select id={`media-placement-${category}`} name="placement" defaultValue={editing?.placement ?? placements[0]?.value ?? "GALLERY"}>{placements.map((placement) => <option value={placement.value} key={placement.value}>{placement.label}</option>)}</select></div>
        <MediaLayoutFields prefix={`media-${category}`} initial={editing ? layouts[`GRID_MEDIA_${editing.id}`] : undefined} />
        <div className="field"><label htmlFor={`media-order-${category}`}>Display order</label><input id={`media-order-${category}`} name="order" type="number" min="0" step="1" defaultValue={editing?.order ?? items.length} /></div>
        <div className="field"><label htmlFor={`media-url-${category}`}>Media URL</label><input id={`media-url-${category}`} name="mediaUrl" type="url" defaultValue={editing && !editing.url.startsWith("data:") ? editing.url : ""} placeholder="https://…" /><span className="form-note">Leave blank on edit to keep the current file, or upload a replacement.</span></div>
        <div className="field field-full"><label htmlFor={`media-description-${category}`}>Description</label><textarea id={`media-description-${category}`} name="description" defaultValue={editing?.description} maxLength={500} /></div>
        <div className="field field-full"><label htmlFor={`media-upload-${category}`}>Upload or replace media</label><input id={`media-upload-${category}`} name="mediaUpload" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" /><span className="form-note">JPEG, PNG, GIF, or WebP up to 4 MB; MP4 or WebM up to 6 MB.</span></div>
        <div className="field"><label htmlFor={`media-poster-url-${category}`}>Video poster image URL</label><input id={`media-poster-url-${category}`} name="posterUrl" type="url" defaultValue={editing?.posterUrl && !editing.posterUrl.startsWith("data:") ? editing.posterUrl : ""} placeholder="https://…" /><span className="form-note">Optional thumbnail for videos.</span></div>
        <div className="field"><label htmlFor={`media-poster-upload-${category}`}>Upload video poster</label><input id={`media-poster-upload-${category}`} name="posterUpload" type="file" accept="image/jpeg,image/png,image/gif,image/webp" /><span className="form-note">JPEG, PNG, GIF, or WebP; maximum 2 MB.</span></div>
        {editing?.posterUrl && <div className="field field-full"><label><input type="checkbox" name="removePoster" /> Remove current video poster</label></div>}
      </div>
      <div className="cms-editor-actions"><button className="button button-primary" type="submit">{editing ? "Save media" : "Upload media"}</button>{editing && <Link className="button button-outline-dark" href={`/admin?tab=${category.toLowerCase() === "home" ? "home-media" : category.toLowerCase() === "about" ? "about-media" : "achievements-media"}`}>Cancel edit</Link>}</div>
    </form>}
    {canWrite && <ReorderList kind="media" category={category} items={items.map((item) => ({ id: item.id, label: item.title, detail: item.placement }))} />}
    <div className="admin-section-heading media-list-heading"><div><h3>{categoryLabels[category]} media</h3><p>Media is grouped by placement and ordered within each page section.</p></div><span className="cms-count">{items.length} items</span></div>
    <div className="admin-table-wrap cms-table-scroll" tabIndex={0} role="region" aria-label="Scrollable table"><table className="admin-table media-table"><thead><tr><th>Preview</th><th>Title</th><th>Type</th><th>Placement</th><th>Description</th><th>Order</th>{(canWrite || canDelete) && <th>Actions</th>}</tr></thead><tbody>
      {items.map((item) => {
        const previewUrl = publicMediaUrl(item.url, "media", item.id, { field: "url", version: item.updatedAt });
        const previewPoster = item.posterUrl ? publicMediaUrl(item.posterUrl, "media", item.id, { field: "poster", version: item.updatedAt }) : undefined;
        return <tr key={item.id}>
        <td>{item.type === "VIDEO"
          ? <video className="admin-media-preview" src={previewUrl} poster={previewPoster} controls preload="metadata" />
          : <Image className="admin-media-preview" src={previewUrl} alt={item.title} width={120} height={80} unoptimized />}</td>
        <td>{item.title}</td><td>{item.type === "VIDEO" ? "Video" : "Photo"}</td><td>{placements.find((placement) => placement.value === item.placement)?.label ?? item.placement}</td><td>{item.description || "—"}</td><td>{item.order}</td>
        {(canWrite || canDelete) && <td><div className="admin-event-actions">
          {canWrite && <Link href={`/admin?tab=${category.toLowerCase() === "home" ? "home-media" : category.toLowerCase() === "about" ? "about-media" : "achievements-media"}&editMedia=${item.id}`}>Edit</Link>}
          {canDelete && <form action={deletePageMedia}><input type="hidden" name="id" value={item.id} /><button type="submit">Delete</button></form>}
        </div></td>}
      </tr>; })} 
      {!items.length && <tr><td className="text-center text-gray-500" colSpan={canWrite || canDelete ? 7 : 6}>No media uploaded yet.</td></tr>}
    </tbody></table></div>
  </>;
}
