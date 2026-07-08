import "dotenv/config";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { pool } from "./pool.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface ProductSeed {
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
}

const CATEGORIES = ["Electronics", "Apparel", "Home & Kitchen", "Books", "Sports"];

const PRODUCTS: ProductSeed[] = [
  {
    name: "Wireless Headphones",
    description: "Over-ear headphones with active noise cancellation and 30-hour battery life.",
    price: 89.99,
    category: "Electronics",
    stock: 15,
  },
  {
    name: "Smart Watch",
    description: "Fitness tracking smartwatch with heart-rate monitor and GPS.",
    price: 149.99,
    category: "Electronics",
    stock: 8,
  },
  {
    name: "Mechanical Keyboard",
    description: "Compact 75% mechanical keyboard with hot-swappable switches.",
    price: 79.5,
    category: "Electronics",
    stock: 12,
  },
  {
    name: "Running Shoes",
    description: "Lightweight breathable running shoes with cushioned sole.",
    price: 64.99,
    category: "Apparel",
    stock: 20,
  },
  {
    name: "Denim Jacket",
    description: "Classic fit denim jacket made from organic cotton.",
    price: 54.0,
    category: "Apparel",
    stock: 10,
  },
  {
    name: "Wool Beanie",
    description: "Soft merino wool beanie, one size fits all.",
    price: 19.99,
    category: "Apparel",
    stock: 0,
  },
  {
    name: "Ceramic Coffee Mug Set",
    description: "Set of 4 handcrafted ceramic mugs, dishwasher safe.",
    price: 29.99,
    category: "Home & Kitchen",
    stock: 18,
  },
  {
    name: "Stainless Steel Cookware Set",
    description: "10-piece cookware set with non-stick coating.",
    price: 129.0,
    category: "Home & Kitchen",
    stock: 6,
  },
  {
    name: "Aromatherapy Diffuser",
    description: "Ultrasonic essential oil diffuser with LED mood lighting.",
    price: 34.99,
    category: "Home & Kitchen",
    stock: 14,
  },
  {
    name: "The Art of Focus",
    description: "A bestselling book on productivity and deep work habits.",
    price: 14.99,
    category: "Books",
    stock: 25,
  },
  {
    name: "Yoga Mat",
    description: "Extra-thick non-slip yoga mat with carrying strap.",
    price: 24.99,
    category: "Sports",
    stock: 16,
  },
  {
    name: "Adjustable Dumbbell Set",
    description: "Space-saving adjustable dumbbells, 5-25 lbs per hand.",
    price: 189.99,
    category: "Sports",
    stock: 5,
  },
];

async function main() {
  const schemaSql = readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
  console.log("Applying schema...");
  await pool.query(schemaSql);

  console.log("Seeding categories...");
  for (const name of CATEGORIES) {
    await pool.query(
      `INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [name],
    );
  }

  const { rows: categoryRows } = await pool.query<{ id: number; name: string }>(
    "SELECT id, name FROM categories",
  );
  const categoryIdByName = new Map(categoryRows.map((c) => [c.name, c.id]));

  const { rows: countRows } = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM products",
  );
  if (Number(countRows[0].count) > 0) {
    console.log("Products table is not empty — skipping product seed (already seeded).");
  } else {
    console.log("Seeding products...");
    for (const product of PRODUCTS) {
      const categoryId = categoryIdByName.get(product.category);
      await pool.query(
        `INSERT INTO products (name, description, price, category_id, stock)
         VALUES ($1, $2, $3, $4, $5)`,
        [product.name, product.description, product.price, categoryId, product.stock],
      );
    }
  }

  console.log("Seed complete.");
  await pool.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
