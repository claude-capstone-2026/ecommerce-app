import { Router } from "express";
import type { PoolClient } from "pg";
import { pool, withTransaction, HttpError } from "../db/pool.js";

export const cartRouter = Router();

const CART_SELECT = `
  SELECT
    ci.id,
    ci.product_id AS "productId",
    ci.quantity,
    p.name,
    p.price,
    p.image_url AS "imageUrl",
    p.stock AS "availableStock"
  FROM cart_items ci
  JOIN products p ON p.id = ci.product_id
  WHERE ci.session_id = $1
  ORDER BY ci.created_at ASC
`;

cartRouter.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query(CART_SELECT, [req.sessionId]);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

async function lockProduct(client: PoolClient, productId: number) {
  const { rows } = await client.query<{ id: number; stock: number }>(
    "SELECT id, stock FROM products WHERE id = $1 FOR UPDATE",
    [productId],
  );
  if (rows.length === 0) {
    throw new HttpError(404, "Product not found");
  }
  return rows[0];
}

cartRouter.post("/", async (req, res, next) => {
  const productId = Number(req.body?.productId);
  const requestedQuantity = Number(req.body?.quantity ?? 1);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: "productId is required" });
  }
  if (!Number.isInteger(requestedQuantity) || requestedQuantity <= 0) {
    return res.status(400).json({ error: "quantity must be a positive integer" });
  }

  try {
    const cartItem = await withTransaction(async (client) => {
      const product = await lockProduct(client, productId);

      const { rows: existingRows } = await client.query(
        "SELECT id, quantity FROM cart_items WHERE session_id = $1 AND product_id = $2 FOR UPDATE",
        [req.sessionId, productId],
      );
      const existing = existingRows[0] as { id: number; quantity: number } | undefined;

      if (product.stock < requestedQuantity) {
        throw new HttpError(409, "Not enough stock available");
      }

      await client.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [
        requestedQuantity,
        productId,
      ]);

      if (existing) {
        const { rows } = await client.query(
          "UPDATE cart_items SET quantity = quantity + $1, updated_at = now() WHERE id = $2 RETURNING id",
          [requestedQuantity, existing.id],
        );
        return rows[0];
      }

      const { rows } = await client.query(
        "INSERT INTO cart_items (session_id, product_id, quantity) VALUES ($1, $2, $3) RETURNING id",
        [req.sessionId, productId, requestedQuantity],
      );
      return rows[0];
    });

    const { rows } = await pool.query(
      `${CART_SELECT.replace("WHERE ci.session_id = $1", "WHERE ci.id = $1")}`,
      [cartItem.id],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

cartRouter.put("/:id", async (req, res, next) => {
  const cartItemId = Number(req.params.id);
  const quantity = Number(req.body?.quantity);

  if (!Number.isInteger(cartItemId)) {
    return res.status(400).json({ error: "Invalid cart item id" });
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return res
      .status(400)
      .json({ error: "quantity must be a positive integer (use DELETE to remove an item)" });
  }

  try {
    await withTransaction(async (client) => {
      const { rows: itemRows } = await client.query(
        "SELECT id, product_id, quantity FROM cart_items WHERE id = $1 AND session_id = $2 FOR UPDATE",
        [cartItemId, req.sessionId],
      );
      const item = itemRows[0] as { id: number; product_id: number; quantity: number } | undefined;
      if (!item) {
        throw new HttpError(404, "Cart item not found");
      }

      const product = await lockProduct(client, item.product_id);
      const delta = quantity - item.quantity;

      if (delta > 0 && product.stock < delta) {
        throw new HttpError(409, "Not enough stock available");
      }

      if (delta !== 0) {
        await client.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [
          delta,
          item.product_id,
        ]);
      }

      await client.query("UPDATE cart_items SET quantity = $1, updated_at = now() WHERE id = $2", [
        quantity,
        cartItemId,
      ]);
    });

    const { rows } = await pool.query(
      `${CART_SELECT.replace("WHERE ci.session_id = $1", "WHERE ci.id = $1")}`,
      [cartItemId],
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

cartRouter.delete("/:id", async (req, res, next) => {
  const cartItemId = Number(req.params.id);
  if (!Number.isInteger(cartItemId)) {
    return res.status(400).json({ error: "Invalid cart item id" });
  }

  try {
    await withTransaction(async (client) => {
      const { rows: itemRows } = await client.query(
        "SELECT id, product_id, quantity FROM cart_items WHERE id = $1 AND session_id = $2 FOR UPDATE",
        [cartItemId, req.sessionId],
      );
      const item = itemRows[0] as { id: number; product_id: number; quantity: number } | undefined;
      if (!item) {
        throw new HttpError(404, "Cart item not found");
      }

      await client.query("UPDATE products SET stock = stock + $1 WHERE id = $2", [
        item.quantity,
        item.product_id,
      ]);
      await client.query("DELETE FROM cart_items WHERE id = $1", [cartItemId]);
    });

    res.status(204).end();
  } catch (err) {
    next(err);
  }
});
