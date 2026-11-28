import { supabase } from "../lib/supabaseClient";

/**
 * Generates a sequential order number: YYMMDDNN
 */
export const generateOrderNumber = async () => {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const prefix = `${year}${month}${day}`;

  const { data, error } = await supabase
    .from("orders")
    .select("order_number")
    .gte("order_number", prefix)
    .lte("order_number", `${prefix}\uf8ff`)
    .order("order_number", { ascending: false })
    .limit(1);

  if (error) {
    console.warn("orderNumberGenerator query failed:", error.message);
  }

  let nextSequence = 1;
  const last = data?.[0]?.order_number;
  if (last && String(last).startsWith(prefix)) {
    const lastSequence = parseInt(String(last).slice(6), 10);
    if (!Number.isNaN(lastSequence)) nextSequence = lastSequence + 1;
  }

  return `${prefix}${String(nextSequence).padStart(2, "0")}`;
};
