import { useState } from "react";
import type { CartItem } from "../types";
import { formatCurrency } from "../utils/format";
import { useCartStore } from "../store/cartStore";
import { QuantityStepper } from "./QuantityStepper";
import { Button } from "./Button";

interface CartItemRowProps {
  item: CartItem;
}

export function CartItemRow({ item }: CartItemRowProps) {
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runMutation(action: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(true);
    setError(null);
    const result = await action();
    if (!result.ok) setError(result.error ?? "Something went wrong");
    setBusy(false);
  }

  function handleIncrement() {
    runMutation(() => updateQuantity(item.id, item.quantity + 1));
  }

  function handleDecrement() {
    if (item.quantity <= 1) {
      runMutation(() => removeItem(item.id));
    } else {
      runMutation(() => updateQuantity(item.id, item.quantity - 1));
    }
  }

  function handleRemove() {
    runMutation(() => removeItem(item.id));
  }

  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 py-4 sm:flex-row sm:items-center">
      <img
        src={item.image}
        alt={item.name}
        className="h-20 w-20 shrink-0 self-start rounded-lg object-cover"
      />

      <div className="flex flex-1 flex-col gap-1">
        <h3 className="text-sm font-semibold text-slate-900">{item.name}</h3>
        <span className="text-sm text-slate-500">{formatCurrency(item.price)} each</span>
        {item.availableStock === 0 && (
          <span className="text-xs font-medium text-amber-600">No more stock available</span>
        )}
        {error && <span className="text-xs font-medium text-red-600">{error}</span>}
      </div>

      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <QuantityStepper
          quantity={item.quantity}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          incrementDisabled={busy || item.availableStock <= 0}
        />
        <span className="w-20 text-right text-sm font-semibold text-slate-900">
          {formatCurrency(item.price * item.quantity)}
        </span>
        <Button variant="danger" size="sm" onClick={handleRemove} disabled={busy}>
          Remove
        </Button>
      </div>
    </div>
  );
}
