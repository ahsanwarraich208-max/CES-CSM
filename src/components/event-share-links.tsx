"use client";

export function EventShareLinks() {
  function shareTo(network: "facebook" | "twitter" | "linkedin") {
    const url = encodeURIComponent(window.location.href);
    const links = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      twitter: `https://twitter.com/intent/tweet?url=${url}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    };
    window.open(links[network], "_blank", "noopener,noreferrer,width=640,height=520");
  }

  return (
    <div className="event-share-links" role="group" aria-label="Share this event">
      <button type="button" onClick={() => shareTo("facebook")} aria-label="Share on Facebook">
        <span aria-hidden="true">f</span>
      </button>
      <button type="button" onClick={() => shareTo("twitter")} aria-label="Share on X">
        <span aria-hidden="true">X</span>
      </button>
      <button type="button" onClick={() => shareTo("linkedin")} aria-label="Share on LinkedIn">
        <span aria-hidden="true">in</span>
      </button>
    </div>
  );
}
