import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const configuredClient = url && key ? createClient<Database>(url, key) : undefined;

export const supabaseConfigured = Boolean(configuredClient);
export const supabase = configuredClient!;
