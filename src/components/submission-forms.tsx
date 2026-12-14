"use client";

import { useActionState } from "react";
import { submitApplication } from "@/app/actions";
import { initialFormState } from "@/lib/form-state";

export function MembershipForm() {
  const [state, action, pending] = useActionState(submitApplication, initialFormState);
  return <form className="form-card" action={action}>
    <h2>Start your application</h2><p>Tell us a little about yourself. All fields are required.</p>
    <div className="form-grid">
      <div className="field"><label htmlFor="application-name">Full name *</label><input id="application-name" name="name" autoComplete="name" maxLength={120} required /></div>
      <div className="field"><label htmlFor="application-roll">Roll number *</label><input id="application-roll" name="studentId" maxLength={80} required /></div>
      <div className="field"><label htmlFor="application-email">Email *</label><input id="application-email" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
      <div className="field"><label htmlFor="application-department">Department *</label><input id="application-department" name="department" maxLength={120} required /></div>
      <div className="field"><label htmlFor="application-degree">Degree *</label><input id="application-degree" name="education" maxLength={120} required /></div>
      <div className="field"><label htmlFor="application-semester">Semester *</label><input id="application-semester" name="semester" maxLength={40} required /></div>
      <div className="field field-full"><label htmlFor="application-motivation">Why do you want to join CES? *</label><textarea id="application-motivation" name="motivation" maxLength={5000} required /></div>
    </div>
    <button className="button button-primary" type="submit" disabled={pending}>{pending ? "Sending..." : "Send application"}</button>
    {state.message && <p className={state.status === "error" ? "form-error" : "form-note"} role="status">{state.message}</p>}
    <p className="form-note">Your details are used only to respond to this membership application.</p>
  </form>;
}

export function ContactForm() {
  function sendToWhatsApp(formData: FormData) {
    const message = `Hello CES! My name is ${String(formData.get("name") ?? "").trim()}. Email: ${String(formData.get("email") ?? "").trim()}. Phone: ${String(formData.get("phoneNumber") ?? "").trim()}. Message: ${String(formData.get("message") ?? "").trim()}`;
    window.location.assign(`https://wa.me/923436030463?text=${encodeURIComponent(message)}`);
  }

  return <form className="form-card" onSubmit={(event) => {
    event.preventDefault();
    sendToWhatsApp(new FormData(event.currentTarget));
  }}>
    <h2>Send us a note</h2><p>Questions, ideas, or just want to say hello? We would love to hear from you.</p>
    <div className="form-grid">
      <div className="field"><label htmlFor="contact-name">Your name *</label><input id="contact-name" name="name" autoComplete="name" required /></div>
      <div className="field"><label htmlFor="contact-email">Email address *</label><input id="contact-email" name="email" type="email" autoComplete="email" required /></div>
      <div className="field"><label htmlFor="contact-phone">Phone number *</label><input id="contact-phone" name="phoneNumber" type="tel" autoComplete="tel" required /></div>
      <div className="field field-full"><label htmlFor="contact-message">Your message *</label><textarea id="contact-message" name="message" required /></div>
    </div>
    <button className="button button-primary" type="submit">Continue in WhatsApp →</button>
    <p className="form-note">Your message will open in WhatsApp so you can review it before sending.</p>
  </form>;
}
