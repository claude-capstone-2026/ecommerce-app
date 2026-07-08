interface QuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  incrementDisabled?: boolean;
}

export function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  incrementDisabled = false,
}: QuantityStepperProps) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-300">
      <button
        type="button"
        onClick={onDecrement}
        aria-label="Decrease quantity"
        className="flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 rounded-l-lg"
      >
        −
      </button>
      <span className="flex h-9 min-w-9 items-center justify-center px-2 text-sm font-medium tabular-nums">
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={incrementDisabled}
        aria-label="Increase quantity"
        className="flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 rounded-r-lg disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
      >
        +
      </button>
    </div>
  );
}
