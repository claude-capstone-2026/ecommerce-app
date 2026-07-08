import { Router } from "express";
import { withTransaction, HttpError } from "../db/pool.js";
import { requireAuth } from "../auth.js";

export const checkoutRouter = Router();

// Keep in sync with src/utils/pricing.ts on the frontend.
const TAX_RATE = 0.08;

interface ShippingInput {
  fullName: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

interface PaymentInput {
  cardHolder: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
}

function validateShipping(shipping: unknown): ShippingInput {
  const s = shipping as Partial<ShippingInput> | undefined;
  const fields: (keyof ShippingInput)[] = ["fullName", "address", "city", "postalCode", "country"];
  for (const field of fields) {
    if (!s?.[field] || typeof s[field] !== "string" || !s[field]!.trim()) {
      throw new HttpError(400, `shipping.${field} is required`);
    }
  }
  return s as ShippingInput;
}

function validatePayment(payment: unknown): PaymentInput {
  const p = payment as Partial<PaymentInput> | undefined;
  if (!p?.cardHolder?.trim()) {
    throw new HttpError(400, "payment.cardHolder is required");
  }
  const digitsOnly = (p.cardNumber ?? "").replace(/\s/g, "");
  if (!/^\d{16}$/.test(digitsOnly)) {
    throw new HttpError(400, "payment.cardNumber must be 16 digits");
  }
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(p.expiry ?? "")) {
    throw new HttpError(400, "payment.expiry must be in MM/YY format");
  }
  if (!/^\d{3,4}$/.test(p.cvv ?? "")) {
    throw new HttpError(400, "payment.cvv must be 3-4 digits");
  }
  return { ...p, cardNumber: digitsOnly } as PaymentInput;
}

checkoutRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    const shipping = validateShipping(req.body?.shipping);
    const payment = validatePayment(req.body?.payment);

    const order = await withTransaction(async (client) => {
      const { rows: cartRows } = await client.query<{
        product_id: number;
        quantity: number;
        name: string;
        price: number;
      }>(
        `SELECT ci.product_id, ci.quantity, p.name, p.price
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.session_id = $1
         FOR UPDATE OF ci`,
        [req.sessionId],
      );

      if (cartRows.length === 0) {
        throw new HttpError(400, "Cart is empty");
      }

      const subtotal = cartRows.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
      const total = Math.round((subtotal + tax) * 100) / 100;

      const { rows: orderRows } = await client.query(
        `INSERT INTO orders
           (session_id, user_id, subtotal, tax, total, shipping_full_name, shipping_address,
            shipping_city, shipping_postal_code, shipping_country, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'confirmed')
         RETURNING id, created_at`,
        [
          req.sessionId,
          req.user!.id,
          subtotal,
          tax,
          total,
          shipping.fullName,
          shipping.address,
          shipping.city,
          shipping.postalCode,
          shipping.country,
        ],
      );
      const orderId = orderRows[0].id as number;

      const { rows: numberedOrderRows } = await client.query(
        `UPDATE orders SET order_number = 'ORD-' || LPAD(id::text, 6, '0') WHERE id = $1 RETURNING order_number`,
        [orderId],
      );
      const orderNumber = numberedOrderRows[0].order_number as string;

      for (const item of cartRows) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, name, price, quantity)
           VALUES ($1, $2, $3, $4, $5)`,
          [orderId, item.product_id, item.name, item.price, item.quantity],
        );
      }

      const cardLast4 = payment.cardNumber.slice(-4);
      const { rows: receiptRows } = await client.query(
        `INSERT INTO receipts (order_id, card_holder, card_last4) VALUES ($1, $2, $3) RETURNING id`,
        [orderId, payment.cardHolder, cardLast4],
      );
      await client.query(
        `UPDATE receipts SET receipt_number = 'RCPT-' || LPAD(id::text, 6, '0') WHERE id = $1`,
        [receiptRows[0].id],
      );

      await client.query("DELETE FROM cart_items WHERE session_id = $1", [req.sessionId]);

      return {
        id: orderNumber,
        items: cartRows.map((item) => ({
          productId: item.product_id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
        subtotal,
        tax,
        total,
        shipping,
        payment: { cardHolder: payment.cardHolder, cardNumberLast4: cardLast4 },
        createdAt: orderRows[0].created_at,
        status: "confirmed" as const,
      };
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});
