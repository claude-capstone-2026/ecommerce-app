import { Router } from "express";
import { pool } from "../db/pool.js";
import { requireAuth } from "../auth.js";

export const ordersRouter = Router();

ordersRouter.get("/", requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT order_number AS "id", total, status, created_at AS "createdAt",
              (SELECT COUNT(*) FROM order_items WHERE order_id = orders.id)::int AS "itemCount"
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user!.id],
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

ordersRouter.get("/:id", requireAuth, async (req, res, next) => {
  const orderNumber = req.params.id;

  try {
    const { rows: orderRows } = await pool.query(
      `SELECT id AS "dbId", order_number AS "orderNumber", subtotal, tax, total, status,
              created_at AS "createdAt", user_id AS "userId",
              shipping_full_name AS "fullName", shipping_address AS "address",
              shipping_city AS "city", shipping_postal_code AS "postalCode",
              shipping_country AS "country"
       FROM orders WHERE order_number = $1`,
      [orderNumber],
    );

    const order = orderRows[0];
    if (!order || order.userId !== req.user!.id) {
      // 404 rather than 403 for orders you don't own, so existence of someone
      // else's order number can't be confirmed by probing this endpoint.
      return res.status(404).json({ error: "Order not found" });
    }

    const { rows: itemRows } = await pool.query(
      `SELECT product_id AS "productId", name, price, quantity
       FROM order_items WHERE order_id = $1 ORDER BY id ASC`,
      [order.dbId],
    );

    res.json({
      id: order.orderNumber,
      status: order.status,
      subtotal: order.subtotal,
      tax: order.tax,
      total: order.total,
      createdAt: order.createdAt,
      shipping: {
        fullName: order.fullName,
        address: order.address,
        city: order.city,
        postalCode: order.postalCode,
        country: order.country,
      },
      items: itemRows,
    });
  } catch (err) {
    next(err);
  }
});
