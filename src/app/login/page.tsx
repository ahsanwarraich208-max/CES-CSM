import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { isLocalDemoMode } from "@/lib/database-mode";
import { getAdminSession } from "@/lib/session";

export const metadata = { title: "Admin login" };

export default async function LoginPage() {
  if (isLocalDemoMode()) {
    return <section className="login-wrap"><div className="login-card">
      <span className="eyebrow">Local preview</span>
      <h1>Admin sign-in is unavailable.</h1>
      <p>Connect MongoDB and run the regular development command to use the admin area.</p>
    </div></section>;
  }
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    const session = await getAdminSession();
    if (session.isAdmin) redirect("/admin");
  }
  return <section className="login-wrap"><LoginForm /></section>;
}
