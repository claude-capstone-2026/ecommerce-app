import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { Button } from "../components/Button";
import { formatCurrency, formatDate } from "../utils/format";
import { apiFetch, ApiError } from "../utils/api";
import type { Order, Receipt } from "../types";

export function ConfirmationPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;

    setLoading(true);
    setNotFound(false);

    Promise.all([
      apiFetch<Order>(`/api/orders/${orderId}`),
      apiFetch<Receipt>(`/api/receipts/${orderId}`),
    ])
      .then(([orderData, receiptData]) => {
        if (cancelled) return;
        setOrder(orderData);
        setReceipt(receiptData);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-8">
          <div className="mx-auto h-14 w-14 rounded-full bg-slate-100" />
          <div className="mx-auto mt-4 h-4 w-40 rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  if (notFound || !order || !receipt) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <EmptyState
          icon="🔍"
          title="Order not found"
          description="We couldn't find a receipt for this order."
          actionLabel="Back to Products"
          actionTo="/"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-600">
          ✓
        </span>
        <h1 className="text-2xl font-bold text-slate-900">Payment Successful</h1>
        <p className="text-slate-500">Thank you! Your order has been confirmed.</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col justify-between gap-2 border-b border-slate-200 pb-6 sm:flex-row">
          <div>
            <span className="text-xs uppercase tracking-wide text-slate-400">Order ID</span>
            <p className="font-mono text-sm font-semibold text-slate-900">{order.id}</p>
          </div>
          <div className="sm:text-right">
            <span className="text-xs uppercase tracking-wide text-slate-400">Date</span>
            <p className="text-sm font-medium text-slate-900">{formatDate(order.createdAt)}</p>
          </div>
        </div>

        <h2 className="mb-3 text-sm font-semibold text-slate-900">Items</h2>
        <ul className="mb-6 space-y-2">
          {order.items.map((item) => (
            <li key={item.productId} className="flex justify-between text-sm text-slate-600">
              <span>
                {item.name} &times; {item.quantity}
              </span>
              <span className="font-medium text-slate-900">
                {formatCurrency(item.price * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mb-6 space-y-2 border-t border-slate-200 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Subtotal</dt>
            <dd className="font-medium text-slate-900">{formatCurrency(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Tax</dt>
            <dd className="font-medium text-slate-900">{formatCurrency(order.tax)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
            <dt className="font-semibold text-slate-900">Total Paid</dt>
            <dd className="font-bold text-slate-900">{formatCurrency(order.total)}</dd>
          </div>
        </dl>

        <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 sm:grid-cols-2">
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Shipping To
            </h3>
            <p className="text-sm text-slate-700">
              {order.shipping.fullName}
              <br />
              {order.shipping.address}
              <br />
              {order.shipping.city}, {order.shipping.postalCode}
              <br />
              {order.shipping.country}
            </p>
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Payment
            </h3>
            <p className="text-sm text-slate-700">
              {receipt.cardHolder}
              <br />
              Card ending in {receipt.cardNumberLast4}
            </p>
            <p className="mt-2 text-xs text-slate-400">Receipt {receipt.receiptNumber}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button variant="secondary" onClick={() => window.print()}>
          Print Receipt
        </Button>
        <Link to="/">
          <Button fullWidth>Continue Shopping</Button>
        </Link>
      </div>
    </div>
  );
}
