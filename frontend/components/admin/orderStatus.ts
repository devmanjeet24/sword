export const STATUSES = ["new", "paid", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<OrderStatus, string> = { new: "New", paid: "Paid", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
export const badgeClass = (s: string) => (s === "delivered" || s === "paid" || s === "shipped" ? "ok" : s === "cancelled" ? "off" : "warn");

export type OrderItem = { product_id: number; name: string; unit_price: number; qty: number; line_total: number };
export type Order = {
  id: number; order_number: string; customer_name: string; phone: string; phone_tel: string; phone_whatsapp: string;
  address: string; note: string; items: OrderItem[]; subtotal: number; total: number; status: OrderStatus; created_at: string; updated_at: string;
};
export const money = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
