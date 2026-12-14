import { saveEvent } from "@/app/admin/actions";
import { RichTextEditor } from "@/components/rich-text-editor";
import type { SocietyEvent } from "@/lib/data";

export function AdminEventForm({ event }: { event?: SocietyEvent }) {
  const hasUploadedCover = Boolean(event?.coverImageUrl.startsWith("/api/public-media/"));
  const uploadedGallery = (event?.galleryImageUrls ?? []).map((url, index) => ({ url, index })).filter((item) => item.url.startsWith("/api/public-media/"));
  const externalGallery = (event?.galleryImageUrls ?? []).filter((url) => !url.startsWith("/api/public-media/"));
  const uploadedMedia = (event?.mediaUrls ?? []).map((url, index) => ({ url, index })).filter((item) => item.url.startsWith("/api/public-media/"));
  const externalMedia = (event?.mediaUrls ?? []).filter((url) => !url.startsWith("/api/public-media/"));
  return <form action={saveEvent} className="form-card" encType="multipart/form-data">
    <h2>{event ? "Edit event" : "Create an event"}</h2><p>Published events appear on the public events page as soon as they are saved.</p>
    {event && <input type="hidden" name="id" value={event.id} />}
    <div className="form-grid">
      <div className="field field-full"><label htmlFor="event-title">Event title *</label><input id="event-title" name="title" defaultValue={event?.title} required /></div>
      <div className="field"><label htmlFor="event-date">Date *</label><input id="event-date" name="date" type="date" defaultValue={event?.date} required /></div>
      <div className="field"><label htmlFor="event-day">Day</label><input id="event-day" name="day" defaultValue={event?.day} /></div>
      <div className="field"><label htmlFor="event-venue">Venue</label><input id="event-venue" name="venue" defaultValue={event?.venue} /></div>
      <div className="field"><label htmlFor="event-time">Time</label><input id="event-time" name="time" defaultValue={event?.time} /></div>
      <div className="field"><label htmlFor="event-count">Participant count</label><input id="event-count" name="participantCount" type="number" min="0" defaultValue={event?.participantCount} /></div>
      <div className="field"><label htmlFor="event-budget">Total budget</label><input id="event-budget" name="totalBudget" type="number" step="0.01" defaultValue={event?.totalBudget ?? ""} /></div>
      <div className="field"><label htmlFor="event-expenses">Total expenses</label><input id="event-expenses" name="totalExpenses" type="number" step="0.01" defaultValue={event?.totalExpenses ?? ""} /></div>
      <div className="field field-full"><label htmlFor="event-male">Male participants</label><textarea id="event-male" name="maleParticipants" defaultValue={event?.maleParticipants.join("\n")} /></div>
      <div className="field field-full"><label htmlFor="event-female">Female participants</label><textarea id="event-female" name="femaleParticipants" defaultValue={event?.femaleParticipants.join("\n")} /></div>
      <div className="field field-full"><label htmlFor="event-remarks">Remarks</label><textarea id="event-remarks" name="remarks" defaultValue={event?.remarks} /></div>
      <div className="field"><label htmlFor="event-category">Event stream *</label><select id="event-category" name="category" defaultValue={event?.category ?? "CES"}><option value="CES">CES student-led event</option><option value="CSM">CSM event</option></select></div>
      <div className="field"><label htmlFor="event-speakers">Speakers / guests</label><input id="event-speakers" name="speakers" defaultValue={event?.speakers.join(", ")} placeholder="Separate names with commas" /></div>
      <div className="field field-full"><label className="cms-checkbox-field"><input type="checkbox" name="comingSoon" defaultChecked={event?.comingSoon} /> Mark as “Coming Soon”</label></div>
      <div className="field field-full"><label htmlFor="event-short">Short description *</label><textarea id="event-short" name="shortDescription" defaultValue={event?.shortDescription} required /></div>
      <div className="field field-full"><label htmlFor="event-description">Full description *</label><RichTextEditor id="event-description" name="fullDescription" initialValue={event?.fullDescription} /></div>
      <div className="field field-full"><label htmlFor="event-cover">Cover image URL {hasUploadedCover ? "" : "*"}</label><input id="event-cover" name="coverImageUrl" type="url" defaultValue={hasUploadedCover ? "" : event?.coverImageUrl} placeholder={hasUploadedCover ? "Uploaded cover is active; leave blank to keep" : "https://?"} /><span className="form-note">{hasUploadedCover ? "Leave blank to keep the current uploaded cover, or upload/enter a replacement (max 2 MB)." : "Or upload a JPEG, PNG, GIF, or WebP cover image (max 2 MB)."}</span><input id="event-cover-upload" name="coverUpload" type="file" accept="image/jpeg,image/png,image/gif,image/webp" /></div>
      <div className="field field-full"><label htmlFor="event-gallery">Gallery image URLs</label><textarea id="event-gallery" name="galleryImageUrls" defaultValue={externalGallery.join("\n")} placeholder="Add one URL per line" />{uploadedGallery.length > 0 && <div className="form-note">Keep existing uploaded gallery photos: {uploadedGallery.map((item) => <label key={item.index} style={{ marginRight: 10 }}><input type="checkbox" name="keepGalleryIndex" value={item.index} defaultChecked /> Photo {item.index + 1}</label>)}</div>}</div>
      <div className="field field-full"><label htmlFor="event-media-urls">Additional photo / video URLs</label><textarea id="event-media-urls" name="mediaUrls" defaultValue={externalMedia.join("\n")} placeholder="Add one URL per line" />{uploadedMedia.length > 0 && <div className="form-note">Keep existing uploaded media: {uploadedMedia.map((item) => <label key={item.index} style={{ marginRight: 10 }}><input type="checkbox" name="keepMediaIndex" value={item.index} defaultChecked /> Item {item.index + 1}</label>)}</div>}</div>
      <div className="field field-full"><label htmlFor="event-media-upload">Upload photos or videos</label><input id="event-media-upload" name="mediaUploads" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" multiple /><span className="form-note">Images up to 4 MB each; videos (MP4/WebM) up to 6 MB combined per event save.</span></div>
      <div className="field field-full"><label htmlFor="event-registration">Registration link</label><input id="event-registration" name="registrationLink" type="url" defaultValue={event?.registrationLink === "#" ? "" : event?.registrationLink} placeholder="Optional" /></div>
    </div>
    <button className="button button-primary" type="submit">{event ? "Save changes →" : "Publish event →"}</button>
  </form>;
}
