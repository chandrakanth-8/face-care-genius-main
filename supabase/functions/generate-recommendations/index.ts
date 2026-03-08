import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function buildSkinContext(skinType: string, concerns: any[], quizAnswers: any) {
  const detectedConcernsStr = (concerns || [])
    .filter((c: any) => c.detected)
    .map((c: any) => `${c.name} (${c.severity})`)
    .join(", ");

  const quizContext = quizAnswers
    ? `Lifestyle: Water intake: ${quizAnswers.water}, Sleep: ${quizAnswers.sleep}, Sunscreen use: ${quizAnswers.sunscreen}, Diet: ${quizAnswers.diet}, Stress level: ${quizAnswers.stress}, Current routine: ${quizAnswers.routine}`
    : "No lifestyle data available.";

  return { detectedConcernsStr, quizContext };
}

function getDbFilters(skinType: string, concerns: any[]) {
  const skinTypeMap: Record<string, string[]> = {
    oily: ["Oily"], dry: ["Dry"], combination: ["Combination"],
    normal: ["Normal"], sensitive: ["Sensitive"], aging: ["Aging"],
    "acne-prone": ["Acne-Prone"],
  };
  const dbSkinTypes = skinTypeMap[(skinType || "normal").toLowerCase()] || ["Normal"];

  const concernMap: Record<string, string> = {
    acne: "Acne", redness: "Sensitive Care", "dark spots": "Pigmentation",
    wrinkles: "Anti-Aging", "dark circles": "Brightening", dryness: "Dryness",
    "oily zones": "Oil Control", "large pores": "Pore Control",
  };
  const detectedConcernNames = (concerns || [])
    .filter((c: any) => c.detected)
    .map((c: any) => c.name?.toLowerCase() || "");
  const dbConcerns = detectedConcernNames.map((n: string) => concernMap[n] || n).filter(Boolean);

  return { dbSkinTypes, dbConcerns };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { skinType, concerns, quizAnswers } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { dbSkinTypes, dbConcerns } = getDbFilters(skinType, concerns);
    const { detectedConcernsStr, quizContext } = buildSkinContext(skinType, concerns, quizAnswers);

    // Query products matching skin type
    let query = supabase.from("products").select("*");
    const skinFilters = dbSkinTypes.map((st: string) => `skin_type.ilike.%${st}%`);
    if (skinFilters.length > 0) query = query.or(skinFilters.join(","));

    const { data: matchedProducts, error: dbError } = await query
      .order("rating", { ascending: false })
      .limit(200);

    if (dbError) console.error("DB query error:", dbError);

    // Filter by concerns
    let filteredProducts = matchedProducts || [];
    if (dbConcerns.length > 0 && filteredProducts.length > 0) {
      const concernFiltered = filteredProducts.filter((p: any) =>
        dbConcerns.some((c: string) => p.skin_concerns?.toLowerCase().includes(c.toLowerCase()))
      );
      if (concernFiltered.length >= 6) filteredProducts = concernFiltered;
    }

    const topProducts = filteredProducts.slice(0, 30);

    const productList = topProducts.map((p: any) =>
      `- "${p.product_name}" by ${p.brand} | ${p.category} | For: ${p.skin_type} | Concerns: ${p.skin_concerns} | Ingredients: ${p.key_ingredients} | ₹${p.price} | Rating: ${p.rating}/5`
    ).join("\n");

    // Build lifestyle-aware prompt additions
    const lifestyleInstructions = quizAnswers ? buildLifestyleInstructions(quizAnswers) : "";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert dermatologist AI creating HIGHLY PERSONALIZED skincare routines. 

CRITICAL RULES:
1. Select products ONLY from the provided catalog. Never invent products.
2. ALL prices MUST be in Indian Rupees (₹). Use the prices from the catalog.
3. Create routines that are UNIQUE to this person's skin type, concerns, and lifestyle.
4. The routine MUST vary based on the user's specific data — never use a generic template.
5. Structure the routine into Morning, Afternoon, and Evening sections.
6. Morning routine should focus on protection and hydration.
7. Afternoon routine should focus on touch-ups, hydration maintenance, and sun protection reapplication.
8. Evening routine should focus on repair, treatment, and deep nourishment.
9. Adjust routine intensity based on lifestyle factors (sleep, stress, diet, water intake).
10. Pick 6-8 products total and distribute them across the three routines.
11. Tips MUST be highly personalized — reference the user's specific skin type, detected concerns, AND lifestyle quiz answers (water intake, sleep, stress, diet, sunscreen habits, current routine level). Never give generic skincare tips. Each tip should directly address something from their data.`
          },
          {
            role: "user",
            content: `Skin Type: ${skinType || "unknown"}
Detected Concerns: ${detectedConcernsStr || "none"}
${quizContext}

${lifestyleInstructions}

PRODUCT CATALOG (pick ONLY from these, prices are in ₹):
${productList}

Create a PERSONALIZED Morning + Afternoon + Evening routine using 6-8 products from above. The routine must specifically address this person's skin type "${skinType}" and their concerns "${detectedConcernsStr}". Make the steps and product choices reflect their lifestyle data. Use exact product names and brands from the catalog. All prices in ₹.

For the TIPS section: Generate 4-6 tips that are SPECIFIC to this person. Reference their actual skin type, concerns, and quiz answers. Example: if they drink little water, mention hydration. If they sleep poorly, mention overnight recovery. If they have acne + oily skin, give targeted advice. Do NOT give generic tips like "drink water" without connecting it to their data.`
          }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "skincare_recommendations",
              description: "Return personalized skincare product recommendations and routine",
              parameters: {
                type: "object",
                properties: {
                  products: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string", description: "Exact product name from catalog" },
                        brand: { type: "string", description: "Exact brand from catalog" },
                        category: { type: "string" },
                        reason: { type: "string", description: "Why this product suits THIS person's specific skin type and concerns" },
                        rating: { type: "number" },
                        price: { type: "string", description: "Price in ₹ format, e.g. ₹499" },
                        emoji: { type: "string" }
                      },
                      required: ["name", "brand", "category", "reason", "rating", "price", "emoji"],
                      additionalProperties: false
                    }
                  },
                  routine: {
                    type: "array",
                    description: "Must have exactly 3 entries: Morning, Afternoon, Evening",
                    items: {
                      type: "object",
                      properties: {
                        time: { type: "string", description: "One of: Morning, Afternoon, Evening" },
                        steps: { type: "array", items: { type: "string" } }
                      },
                      required: ["time", "steps"],
                      additionalProperties: false
                    }
                  },
                  tips: {
                    type: "array",
                    description: "Personalized tips based on their lifestyle quiz answers",
                    items: { type: "string" }
                  }
                },
                required: ["products", "routine", "tips"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "skincare_recommendations" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("Recommendation generation failed");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    let recommendations;

    if (toolCall) {
      recommendations = JSON.parse(toolCall.function.arguments);
    } else {
      const content = data.choices?.[0]?.message?.content || "";
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      recommendations = JSON.parse(cleaned);
    }

    // Ensure prices are in ₹ format
    if (recommendations.products) {
      recommendations.products = recommendations.products.map((p: any) => ({
        ...p,
        price: formatPriceINR(p.price),
      }));
    }

    return new Response(JSON.stringify(recommendations), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-recommendations error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Failed to generate recommendations" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function formatPriceINR(price: string | number): string {
  const num = typeof price === "number" ? price : parseFloat(String(price).replace(/[^0-9.]/g, ""));
  if (isNaN(num)) return "₹0";
  return `₹${Math.round(num)}`;
}

function buildLifestyleInstructions(quiz: any): string {
  const instructions: string[] = [];

  if (quiz.water === "less-than-4" || quiz.water === "4-6") {
    instructions.push("User is dehydrated — prioritize hydrating products with hyaluronic acid, glycerin.");
  }
  if (quiz.sleep === "less-than-5" || quiz.sleep === "5-6") {
    instructions.push("User sleeps poorly — include overnight repair products and eye care for dark circles.");
  }
  if (quiz.sunscreen === "never" || quiz.sunscreen === "sometimes") {
    instructions.push("User rarely uses sunscreen — strongly emphasize SPF in morning routine.");
  }
  if (quiz.stress === "high" || quiz.stress === "very-high") {
    instructions.push("User is highly stressed — include calming/soothing products with niacinamide or centella.");
  }
  if (quiz.diet === "poor" || quiz.diet === "average") {
    instructions.push("User's diet is suboptimal — recommend antioxidant-rich products (vitamin C, E).");
  }
  if (quiz.routine === "none" || quiz.routine === "basic") {
    instructions.push("User is a skincare beginner — keep routine simple and easy to follow.");
  }

  return instructions.length > 0
    ? "LIFESTYLE-BASED ADJUSTMENTS (use these to personalize):\n" + instructions.join("\n")
    : "";
}
