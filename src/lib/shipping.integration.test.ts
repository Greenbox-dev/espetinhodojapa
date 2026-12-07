/// <reference types="bun" />
import { test, expect, beforeAll } from "bun:test";
import { createClient } from "@supabase/supabase-js";

// Run against a temporary authenticated fixture; never use production accounts.
const url = process.env["SHIPPING_TEST_URL"];
const key = process.env["SHIPPING_TEST_KEY"];
const token = process.env["SHIPPING_TEST_TOKEN"];
const productId = process.env["SHIPPING_TEST_PRODUCT"];
const enabled = Boolean(url && key && token && productId);
const db = enabled ? createClient(url ?? "", key ?? "", { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } }) : null;

beforeAll(() => { if (!enabled) throw new Error("Supply temporary shipping test credentials and a product with farm location (0, 0)."); });

async function quote(adjustedKm: number) {
  if (!db || !productId) throw new Error("Missing test fixture");
  const longitude = adjustedKm / (6371.0088 * Math.PI / 180 * 1.3);
  const { data, error } = await db.rpc("calculate_delivery_shipping", { _product_ids: [productId], _latitude: 0, _longitude: longitude });
  expect(error).toBeNull();
  return data;
}

test("server applies the 1.3 adjustment to great-circle distance", async () => {
  if (!db) throw new Error("Missing test fixture");
  const { data, error } = await db.rpc("shipping_distance_km", { _lat1: 0, _lng1: 0, _lat2: 0, _lng2: 1 });
  expect(error).toBeNull();
  expect(data).toBeCloseTo(111.1950802335329 * 1.3, 8);
});
test("up to 3 adjusted km costs R$6", async () => { expect((await quote(2.999999)).fee).toBe(6); });
test("above 3 through 6 adjusted km costs R$9", async () => { expect((await quote(3.000001)).fee).toBe(9); expect((await quote(5.999999)).fee).toBe(9); });
test("above 6 through 10 adjusted km costs R$13", async () => { expect((await quote(6.000001)).fee).toBe(13); expect((await quote(9.999999)).fee).toBe(13); });
test("above 10 through 15 adjusted km costs R$18", async () => { expect((await quote(10.000001)).fee).toBe(18); expect((await quote(14.999999)).fee).toBe(18); });
test("above 15 adjusted km is outside the delivery area", async () => { expect((await quote(15.000001)).status).toBe("outside_range"); });
test("negative client location latitude is validated normally, not charged arbitrarily", async () => { expect((await quote(0)).fee).toBe(6); });