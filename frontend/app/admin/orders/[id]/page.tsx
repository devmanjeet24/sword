"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { patch } from "@/lib/api";
import { Loading, PageHead, useAction, useLoad } from "@/components/admin/ui";
import { STATUSES, STATUS_LABEL, badgeClass, money, when, type Order, type OrderStatus } from "@/components/admin/orderStatus";

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, setData, error } = useLoad<Order>(`/admin/orders/${id}`);
  const { busy, run } = useAction();
  const [saved, setSaved] = useState(false);
  if (!data) return <Loading error={error} />;

  async function change(status: OrderStatus) {
    setSaved(false);
    const ok = await run(async () => setData(await patch<Order>(`/admin/orders/${id}/status`, { status })), "Saved");
    if (ok) setSaved(true);
  }

  return (
    <>
      <PageHead title={data.order_number} sub={`Placed ${when(data.created_at)}`}>
        <Link href="/admin/orders" className="adm-btn">← All orders</Link>
      </PageHead>

      <div className="adm-card">
        <h2>Status</h2>
        <div className="adm-row" style={{ flexWrap: "wrap" }}>
          <span className={`adm-badge ${badgeClass(data.status)}`}>{STATUS_LABEL[data.status]}</span>
          <select className="adm-input" aria-label="Order status" value={data.status} disabled={busy} onChange={(e) => change(e.target.value as OrderStatus)} style={{ maxWidth: 220 }}>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          {saved && <span role="status" style={{ color: "var(--a-ok)", fontWeight: 600 }}>✓ Saved</span>}
        </div>
      </div>

      <div className="adm-card">
        <h2>Customer</h2>
        <p><strong>{data.customer_name}</strong></p>
        <p>
          {data.phone}
          {data.phone_tel && <> · <a href={`tel:${data.phone_tel}`}>Call</a></>}
          {data.phone_whatsapp && <> · <a href={`https://wa.me/${data.phone_whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
        </p>
        <p style={{ whiteSpace: "pre-line" }}>{data.address}</p>
        {data.note && <p className="adm-note" style={{ whiteSpace: "pre-line" }}><strong>Note:</strong> {data.note}</p>}
      </div>

      <div className="adm-card">
        <h2>Items</h2>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th></tr></thead>
            <tbody>
              {data.items.map((i) => (
                <tr key={i.product_id}><td>{i.name}</td><td>{money(i.unit_price)}</td><td>{i.qty}</td><td>{money(i.line_total)}</td></tr>
              ))}
              <tr><td colSpan={3}><strong>Total</strong></td><td><strong>{money(data.total)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
