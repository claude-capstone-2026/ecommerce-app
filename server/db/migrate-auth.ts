import "dotenv/config";
import { getMigrations } from "better-auth/db/migration";
import { auth } from "../auth.js";
import { pool } from "./pool.js";

async function main() {
  const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth.options);

  if (toBeCreated.length === 0 && toBeAdded.length === 0) {
    console.log("Better Auth schema is already up to date.");
  } else {
    console.log(
      `Applying Better Auth schema: ${toBeCreated.length} table(s) to create, ${toBeAdded.length} column set(s) to add...`,
    );
    await runMigrations();
    console.log("Better Auth schema migration complete.");
  }

  await pool.end();
}

main().catch((err) => {
  console.error("Better Auth migration failed:", err);
  process.exit(1);
});
