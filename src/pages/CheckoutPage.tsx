import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useCartStore } from "../store/cartStore";
import { Button } from "../components/Button";
import { formatCurrency } from "../utils/format";
import { calculateTax, calculateTotal } from "../utils/pricing";
import { apiFetch, ApiError } from "../utils/api";
import type { Order } from "../types";

interface FormState {
  fullName: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  cardHolder: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
}

const INITIAL_FORM: FormState = {
  fullName: "",
  address: "",
  city: "",
  postalCode: "",
  country: "",
  cardHolder: "",
  cardNumber: "",
  expiry: "",
  cvv: "",
};

type FormErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!form.fullName.trim()) errors.fullName = "Full name is required";
  if (!form.address.trim()) errors.address = "Address is required";
  if (!form.city.trim()) errors.city = "City is required";
  if (!form.postalCode.trim()) errors.postalCode = "Postal code is required";
  if (!form.country.trim()) errors.country = "Country is required";
  if (!form.cardHolder.trim()) errors.cardHolder = "Cardholder name is required";

  const digitsOnly = form.cardNumber.replace(/\s/g, "");
  if (!/^\d{16}$/.test(digitsOnly)) errors.cardNumber = "Enter a 16-digit card number";

  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.expiry)) errors.expiry = "Use MM/YY format";

  if (!/^\d{3,4}$/.test(form.cvv)) errors.cvv = "Enter a valid CVV";

  return errors;
}

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

export function CheckoutPage() {
  const items = useCartStore((state) => state.items);
  const cartLoading = useCartStore((state) => state.loading);
  const subtotal = useCartStore((state) => state.subtotal());
  const clearLocal = useCartStore((state) => state.clearLocal);
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const orderPlacedRef = useRef(false);

  useEffect(() => {
    if (!cartLoading && items.length === 0 && !orderPlacedRef.current) {
      navigate("/cart", { replace: true });
    }
  }, [cartLoading, items.length, navigate]);

  if (cartLoading && items.length === 0) {
    return null;
  }

  if (items.length === 0) {
    return null;
  }

  const tax = calculateTax(subtotal);
  const total = calculateTotal(subtotal);

  function updateField(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsProcessing(true);
    setSubmitError(null);

    try {
      const order = await apiFetch<Order>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({
          shipping: {
            fullName: form.fullName,
            address: form.address,
            city: form.city,
            postalCode: form.postalCode,
            country: form.country,
          },
          payment: {
            cardHolder: form.cardHolder,
            cardNumber: form.cardNumber,
            expiry: form.expiry,
            cvv: form.cvv,
          },
        }),
      });

      orderPlacedRef.current = true;
      clearLocal();
      navigate(`/confirmation/${order.id}`);
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : "Payment failed. Please try again.");
      setIsProcessing(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <fieldset className="rounded-xl border border-slate-200 bg-white p-6">
            <legend className="px-1 text-base font-semibold text-slate-900">
              Shipping Details
            </legend>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Full Name"
                value={form.fullName}
                onChange={(v) => updateField("fullName", v)}
                error={errors.fullName}
                className="sm:col-span-2"
              />
              <Field
                label="Address"
                value={form.address}
                onChange={(v) => updateField("address", v)}
                error={errors.address}
                className="sm:col-span-2"
              />
              <Field
                label="City"
                value={form.city}
                onChange={(v) => updateField("city", v)}
                error={errors.city}
              />
              <Field
                label="Postal Code"
                value={form.postalCode}
                onChange={(v) => updateField("postalCode", v)}
                error={errors.postalCode}
              />
              <Field
                label="Country"
                value={form.country}
                onChange={(v) => updateField("country", v)}
                error={errors.country}
                className="sm:col-span-2"
              />
            </div>
          </fieldset>

          <fieldset className="rounded-xl border border-slate-200 bg-white p-6">
            <legend className="px-1 text-base font-semibold text-slate-900">
              Payment Details
              <span className="ml-2 text-xs font-normal text-slate-400">(dummy — no real charge)</span>
            </legend>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Cardholder Name"
                value={form.cardHolder}
                onChange={(v) => updateField("cardHolder", v)}
                error={errors.cardHolder}
                className="sm:col-span-2"
              />
              <Field
                label="Card Number"
                value={form.cardNumber}
                onChange={(v) => updateField("cardNumber", formatCardNumber(v))}
                error={errors.cardNumber}
                placeholder="1234 5678 9012 3456"
                className="sm:col-span-2"
              />
              <Field
                label="Expiry (MM/YY)"
                value={form.expiry}
                onChange={(v) => updateField("expiry", v)}
                error={errors.expiry}
                placeholder="MM/YY"
              />
              <Field
                label="CVV"
                value={form.cvv}
                onChange={(v) => updateField("cvv", v.replace(/\D/g, "").slice(0, 4))}
                error={errors.cvv}
                placeholder="123"
              />
            </div>
          </fieldset>
        </div>

        <div className="h-fit rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Order Summary</h2>
          <ul className="mb-4 space-y-2 text-sm text-slate-600">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between">
                <span>
                  {item.name} &times; {item.quantity}
                </span>
                <span>{formatCurrency(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-slate-200 pt-4 text-sm">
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
          {submitError && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {submitError}
            </p>
          )}
          <Button type="submit" fullWidth className="mt-6" disabled={isProcessing}>
            {isProcessing ? "Processing Payment…" : `Pay ${formatCurrency(total)}`}
          </Button>
        </div>
      </form>
    </div>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  className?: string;
}

function Field({ label, value, onChange, error, placeholder, className = "" }: FieldProps) {
  return (
    <label className={`flex flex-col gap-1 text-sm ${className}`}>
      <span className="font-medium text-slate-700">{label}</span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`rounded-lg border px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 ${
          error ? "border-red-400" : "border-slate-300"
        }`}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}
