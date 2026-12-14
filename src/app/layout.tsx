import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PageEffects } from "@/components/page-effects";
import { AdminContactFooter } from "@/components/admin-contact-footer";
import { PrivateFileDownloads } from "@/components/private-file-downloads";
import { StagedUploadForms } from "@/components/staged-upload-forms";
import { isLocalDemoMode } from "@/lib/database-mode";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CES | Community Engagement Society",
    template: "%s | CES",
  },
  description:
    "A student-led community at GIFT University building connection through mentorship, meaningful events, and community action.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        {isLocalDemoMode() && <aside className="local-preview-banner">Local preview: sample content is shown; admin and database changes are disabled.</aside>}
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader />
        <main id="main-content">{children}</main>
        <AdminContactFooter />
        <SiteFooter />
        <PageEffects />
        <PrivateFileDownloads />
        <StagedUploadForms />
      </body>
    </html>
  );
}
