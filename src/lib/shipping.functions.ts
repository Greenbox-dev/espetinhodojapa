import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { ShippingQuote } from "@/lib/shipping";

const shippingInput = z.object({
  productIds: z.array(z.string().uuid()).min(1).max(200),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
});

export async function getShippingQuote(input: unknown): Promise<ShippingQuote> {
  const data = shippingInput.parse(input);
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Entre na sua conta para calcular o frete.");

  const { data: quote, error } = await supabase.rpc("calculate_delivery_shipping", {
    _product_ids: [...new Set(data.productIds)],
    _latitude: data.latitude,
    _longitude: data.longitude,
  });
  if (error) throw new Error("Não foi possível calcular o frete.");
  return quote as ShippingQuote;
}
