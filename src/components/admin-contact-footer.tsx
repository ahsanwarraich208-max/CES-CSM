"use client";
import { usePathname } from "next/navigation";

export function AdminContactFooter() {
  const pathname = usePathname();
  if (!pathname.startsWith("/admin")) return null;
  return <aside className="admin-contact-footer">For any queries, contact <a href="tel:+923436030463">0343-6030463</a> or <a href="mailto:ahsansofficial8@gmail.com">ahsansofficial8@gmail.com</a>.</aside>;
}
