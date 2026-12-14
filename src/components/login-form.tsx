"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: formData.get("username"), password: formData.get("password") }),
      });
      const result: { error?: string } = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Unable to sign in.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return <form className="login-card" onSubmit={handleSubmit}>
    <span className="eyebrow">Society admin</span>
    <h1>Welcome back.</h1>
    <p>Sign in to manage CES and CSM events.</p>
    <div className="field"><label htmlFor="admin-username">Username</label><input id="admin-username" name="username" type="text" autoComplete="username" list="admin-accounts" required /><datalist id="admin-accounts"><option value="Hafsa Talib" /><option value="Sana" /><option value="Muhammad Ahsan" /><option value="Wahaj Dar" /><option value="Areeba Manzoor" /></datalist></div>
    <div className="field"><label htmlFor="admin-password">Admin password</label><input id="admin-password" name="password" type="password" autoComplete="current-password" required /></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-primary" type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in →"}</button>
  </form>;
}
