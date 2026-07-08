import { Link, useNavigate } from "react-router-dom";
import { useCartStore } from "../store/cartStore";
import { CartItemRow } from "../components/CartItemRow";
import { EmptyState } from "../components/EmptyState";
import { Button } from "../components/Button";
import { formatCurrency } from "../utils/format";
import { calculateTax, calculateTotal } from "../utils/pricing";

export function CartPage() {
  const items = useCartStore((state) => state.items);
  const loading = useCartStore((state) => state.loading);
  const error = useCartStore((state) => state.error);
  const subtotal = useCartStore((state) => state.subtotal());
  const navigate = useNavigate();

  if (loading && items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">Your Cart</h1>
        <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-6">
          <div className="h-20 rounded-lg bg-slate-100" />
        </div>
      </div>
    );
  }

  if (!loading && items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">Your Cart</h1>
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <EmptyState
          icon="🛒"
          title="Your cart is empty"
          description="Looks like you haven't added anything yet. Browse our products to get started."
          actionLabel="Browse Products"
          actionTo="/"
        />
      </div>
    );
  }

  const tax = calculateTax(subtotal);
  const total = calculateTotal(subtotal);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Your Cart</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            {items.map((item) => (
              <CartItemRow key={item.id} item={item} />
            ))}
          </div>
          <Link
            to="/"
            className="mt-4 inline-block text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            &larr; Continue shopping
          </Link>
        </div>

        <div className="h-fit rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Order Summary</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Subtotal</dt>
              <dd className="font-medium text-slate-900">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Estimated tax</dt>
              <dd className="font-medium text-slate-900">{formatCurrency(tax)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
              <dt className="font-semibold text-slate-900">Total</dt>
              <dd className="font-bold text-slate-900">{formatCurrency(total)}</dd>
            </div>
          </dl>
          <Button fullWidth className="mt-6" onClick={() => navigate("/checkout")}>
            Proceed to Checkout
          </Button>
        </div>
      </div>
    </div>
  );
}
