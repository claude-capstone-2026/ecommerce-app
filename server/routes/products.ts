import { Router } from "express";
import { pool } from "../db/pool.js";

export const productsRouter = Router();

const PRODUCT_SELECT = `
  SELECT
    p.id,
    p.name,
    p.description,
    p.price,
    p.image_url AS "imageUrl",
    p.stock,
    c.name AS category
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`;

productsRouter.get("/", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`${PRODUCT_SELECT} ORDER BY p.id ASC`);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

productsRouter.get("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid product id" });
  }

  try {
    const { rows } = await pool.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});
