import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../utils/api";
import { formatCurrency, formatDate } from "../utils/format";
import { EmptyState } from "../components/EmptyState";
import type { OrderSummary } from "../types";

export function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<OrderSummary[]>("/api/orders")
      .then(setOrders)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load orders"));
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">My Orders</h1>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {orders === null && !error && (
        <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-6">
          <div className="h-16 rounded-lg bg-slate-100" />
        </div>
      )}

      {orders?.length === 0 && (
        <EmptyState
          icon="📦"
          title="No orders yet"
          description="Your past orders will show up here once you check out."
          actionLabel="Browse Products"
          actionTo="/"
        />
      )}

      {orders && orders.length > 0 && (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/confirmation/${order.id}`}
              className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-slate-900">{order.id}</p>
                <p className="text-xs text-slate-500">
                  {formatDate(order.createdAt)} &middot; {order.itemCount}{" "}
                  {order.itemCount === 1 ? "item" : "items"}
                </p>
              </div>
              <span className="text-sm font-semibold text-slate-900">
                {formatCurrency(order.total)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
