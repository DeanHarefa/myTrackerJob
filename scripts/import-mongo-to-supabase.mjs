import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const dir = path.resolve("migration/mongo-export");

function readJson(name) {
  const p = path.join(dir, name);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function upsert(table, rows, conflict = "id") {
  for (const part of chunk(rows, 200)) {
    const { error } = await supabase.from(table).upsert(part, { onConflict: conflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  return rows.length;
}

function compact(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null) out[k] = v;
  }
  return out;
}

async function main() {
  const usersPrivate = readJson("users.private.json");
  const usersPublic = readJson("users.json");
  const usersSrc = usersPrivate || usersPublic || [];
  const applications = readJson("applications.json") || [];
  const assets = readJson("assets.json") || [];
  const transactions = readJson("transactions.json") || [];

  const users = usersSrc.map((u) => compact({
    id: u._id,
    email: u.email,
    password_hash: u.password ?? u.password_hash ?? null,
    created_at: u.createdAt ?? undefined,
    updated_at: u.updatedAt ?? undefined,
  }));

  if (users.some((u) => !u.password_hash)) {
    console.warn("WARNING: some users missing password_hash. They will fail to login until reset.");
  }

  const apps = applications.map((a) => compact({
    id: a._id,
    company: a.company,
    position: a.position,
    link: a.link ?? "",
    application_source: a.applicationSource ?? "Other",
    status: a.status ?? "Sedang diproses",
    bookmarked: Boolean(a.bookmarked),
    notes: a.notes ?? "",
    start_date: a.startDate ?? null,
    status_updated_at: a.statusUpdatedAt ?? null,
    user_id: a.userId,
    created_at: a.createdAt ?? undefined,
    updated_at: a.updatedAt ?? undefined,
  }));

  const assetRows = assets.map((a) => compact({
    id: a._id,
    name: a.name,
    balance: a.balance ?? 0,
    user_id: a.userId,
    created_at: a.createdAt ?? undefined,
    updated_at: a.updatedAt ?? undefined,
  }));

  const txRows = transactions.map((t) => compact({
    id: t._id,
    type: t.type,
    description: t.description ?? "",
    amount: t.amount,
    asset_id: t.assetId,
    user_id: t.userId,
    date: t.date ?? t.createdAt ?? undefined,
    created_at: t.createdAt ?? undefined,
    updated_at: t.updatedAt ?? undefined,
  }));

  console.log("Importing to Supabase...");
  console.log("users:", await upsert("users", users.filter((u) => u.password_hash)));
  console.log("assets:", await upsert("assets", assetRows));
  console.log("applications:", await upsert("applications", apps));
  console.log("transactions:", await upsert("transactions", txRows));
  console.log("Done.");
}

main().catch((e) => {
  console.error("Import failed:", e.message);
  process.exit(1);
});
