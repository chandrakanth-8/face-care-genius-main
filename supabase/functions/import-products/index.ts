import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { products } = await req.json();
    if (!products || !Array.isArray(products) || products.length === 0) {
      throw new Error("No products provided");
    }

    // Generate better product names based on brand, category, and ingredients
    const namedProducts = products.map((p: any) => {
      const ingredients = (p.key_ingredients || "").split(";").map((i: string) => i.trim()).filter(Boolean);
      const heroIngredient = ingredients[0] || "";
      const productName = `${p.brand} ${heroIngredient} ${p.category}`.trim();

      return {
        product_name: productName,
        brand: p.brand,
        category: p.category,
        skin_type: p.skin_type,
        skin_concerns: p.skin_concerns,
        key_ingredients: p.key_ingredients,
        price: parseFloat(p.price),
        rating: parseFloat(p.rating),
      };
    });

    // Batch insert in chunks of 500
    const chunkSize = 500;
    let inserted = 0;
    for (let i = 0; i < namedProducts.length; i += chunkSize) {
      const chunk = namedProducts.slice(i, i + chunkSize);
      const { error } = await supabase.from("products").insert(chunk);
      if (error) {
        console.error("Insert error at chunk", i, error);
        throw error;
      }
      inserted += chunk.length;
    }

    return new Response(JSON.stringify({ success: true, inserted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("import-products error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
