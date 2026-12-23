"use client";

import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  image?: string | null;
  role: "admin" | "seller" | "buyer";
  status: string;
  phone?: string;
  bio?: string;
  storeName?: string;
  sellerVerified?: boolean;
  createdAt?: string;
}
import { formatDate } from "@/lib/format";
import { inputCls, TableWrap, thCls, tdCls, StatusBadge, EmptyState } from "@/components/dashboard/shared";

interface Paged { data: AdminUserRow[]; pagination: { total: number; page: number; limit: number; totalPages: number } }

export default function AdminUsersPage() {
  const [result, setResult] = useState<Paged | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [roleDraft, setRoleDraft] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const qs = new URLSearchParams({ page: String(page), limit: "20" });
    if (query) qs.set("search", query);
    if (role) qs.set("role", role);
    apiFetch<Paged>(`/api/admin/users?${qs}`)
      .then(setResult)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load users"));
  }, [page, query, role]);

  async function patch(id: string, body: Record<string, string>) {
    try {
      await apiFetch(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      setRoleDraft((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      toast.success("User updated");
      const qs = new URLSearchParams({ page: String(page), limit: "20" });
      if (query) qs.set("search", query);
      if (role) qs.set("role", role);
      setResult(await apiFetch<Paged>(`/api/admin/users?${qs}`));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    }
  }

  return (
    <div>
      <h1 className="section-title">User Management</h1>
      <p className="section-sub mt-2">Change roles, block or unblock accounts. Blocking removes access immediately, including purchases and dashboards.</p>

      <form
        className="mt-6 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery(search);
        }}
      >
        <input className={`${inputCls} w-64`} placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputCls} w-40`} value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">All roles</option>
          <option value="buyer">Buyer</option>
          <option value="seller">Seller</option>
          <option value="admin">Admin</option>
        </select>
        <button className="btn-primary text-sm" type="submit">Search</button>
      </form>

      <div className="mt-4">
        {!result ? (
          <p className="text-ink-muted">Loading users…</p>
        ) : result.data.length === 0 ? (
          <EmptyState>No users match.</EmptyState>
        ) : (
          <TableWrap>
            <thead className="border-b border-line bg-paper-2">
              <tr>
                <th className={thCls}>Name</th>
                <th className={thCls}>Email</th>
                <th className={thCls}>Role</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Registered</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((u) => (
                <Fragment key={u._id}>
                  <tr key={u._id} className="border-b border-line last:border-0">
                    <td className={tdCls}>{u.name}</td>
                    <td className={tdCls}>{u.email}</td>
                    <td className={tdCls}>
                      <div className="flex items-center gap-1.5">
                        <select
                          className="rounded-lg border border-line bg-card px-2 py-1 text-xs"
                          value={roleDraft[u._id] ?? u.role}
                          onChange={(e) => setRoleDraft((p) => ({ ...p, [u._id]: e.target.value }))}
                        >
                          {(["buyer", "seller", "admin"] as const).map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                        <button onClick={() => patch(u._id, { role: roleDraft[u._id] ?? u.role })} className="btn-outline px-2 py-1 text-xs">Set</button>
                      </div>
                    </td>
                    <td className={tdCls}><StatusBadge status={u.status} /></td>
                    <td className={tdCls}>{u.createdAt ? formatDate(u.createdAt) : "—"}</td>
                    <td className={tdCls}>
                      <div className="flex flex-wrap gap-1.5">
                        <button onClick={() => setOpenId(openId === u._id ? null : u._id)} className="btn-outline px-2.5 py-1 text-xs">View</button>
                        <button
                          onClick={() => patch(u._id, { status: u.status === "blocked" ? "active" : "blocked" })}
                          className="btn-outline px-2.5 py-1 text-xs"
                        >
                          {u.status === "blocked" ? "Unblock" : "Block"}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {openId === u._id && (
                    <tr key={`${u._id}-detail`} className="border-b border-line bg-paper-2/60">
                      <td colSpan={6} className="px-4 py-3 text-sm text-ink-muted">
                        Phone: {u.phone || "—"} · Bio: {u.bio || "—"} · Store: {u.storeName || "—"} · Verified seller: {u.sellerVerified ? "yes" : "no"}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>

      {result && result.pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button className="btn-outline px-3 py-1.5 text-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {result.pagination.page} of {result.pagination.totalPages} ({result.pagination.total} users)</span>
          <button className="btn-outline px-3 py-1.5 text-xs" disabled={page >= result.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
