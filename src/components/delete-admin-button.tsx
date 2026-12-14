"use client";

import { deleteAdminAccount } from "@/app/admin/actions";

export function DeleteAdminButton({ id, username }: { id: string; username: string }) {
  return <form action={deleteAdminAccount} onSubmit={(event) => { if (!window.confirm(`Delete the admin account for ${username}? This cannot be undone.`)) event.preventDefault(); }}><input type="hidden" name="id" value={id} /><button className="admin-account-delete" type="submit">Delete</button></form>;
}
