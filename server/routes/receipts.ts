import { Router } from "express";
import { pool } from "../db/pool.js";
import { requireAuth } from "../auth.js";

export const receiptsRouter = Router();

receiptsRouter.get("/:orderId", requireAuth, async (req, res, next) => {
  const orderNumber = req.params.orderId;

  try {
    const { rows } = await pool.query(
      `SELECT r.receipt_number AS "receiptNumber", r.card_holder AS "cardHolder",
              r.card_last4 AS "cardNumberLast4", r.issued_at AS "issuedAt",
              o.order_number AS "orderId", o.total, o.user_id AS "userId"
       FROM receipts r
       JOIN orders o ON o.id = r.order_id
       WHERE o.order_number = $1`,
      [orderNumber],
    );

    const receipt = rows[0];
    if (!receipt || receipt.userId !== req.user!.id) {
      return res.status(404).json({ error: "Receipt not found" });
    }

    res.json({
      receiptNumber: receipt.receiptNumber,
      cardHolder: receipt.cardHolder,
      cardNumberLast4: receipt.cardNumberLast4,
      issuedAt: receipt.issuedAt,
      orderId: receipt.orderId,
      total: receipt.total,
    });
  } catch (err) {
    next(err);
  }
});
