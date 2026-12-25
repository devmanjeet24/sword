"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Loading, PageHead } from "@/components/admin/ui";
import { STATUSES, STATUS_LABEL, badgeClass, money, when, type Order } from "@/components/admin/orderStatus";

type Page = { items: Order[]; total: number; page: number; pages: number };

export default function OrdersAdmin() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      const qs = new URLSearchParams({ q, status, page: String(page), page_size: "20" });
      api<Page>(`/admin/orders?${qs}`).then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q, status, page]);

  return (
    <>
      <PageHead title="Orders" sub="Orders placed by customers. Newest first." />
      <div className="adm-row" style={{ marginBottom: 16, flexWrap: "wrap" }}>
        <input className="adm-input" type="search" placeholder="Search order no., name or phone…" aria-label="Search orders" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} style={{ maxWidth: 360, flex: "1 1 220px" }} />
        <select className="adm-input" aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} style={{ maxWidth: 200 }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>
      {!data ? <Loading error={error} /> : data.items.length === 0 ? (
        <div className="adm-empty">{q || status ? "No order matches your search." : "No orders yet. They appear here when a customer places one."}</div>
      ) : (
        <>
          <div className="adm-list">
            {data.items.map((o) => (
              <Link className="adm-item" key={o.id} href={`/admin/orders/${o.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                <div className="grow">
                  <strong>{o.order_number}</strong>
                  <span>{o.customer_name} · {o.phone} · {when(o.created_at)}</span>
                </div>
                <div className="adm-row">
                  <b>{money(o.total)}</b>
                  <span className={`adm-badge ${badgeClass(o.status)}`}>{STATUS_LABEL[o.status]}</span>
                </div>
              </Link>
            ))}
          </div>
          <div className="adm-row" style={{ marginTop: 16, justifyContent: "space-between" }}>
            <span className="adm-sub">{data.total} order{data.total === 1 ? "" : "s"} · page {data.page} of {data.pages}</span>
            <div className="adm-row">
              <button className="adm-btn sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Previous</button>
              <button className="adm-btn sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next →</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
