import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageBase64 } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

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
            content: `You are a professional dermatology AI assistant. Analyze the provided face photo and return a JSON analysis. You MUST respond with ONLY valid JSON, no markdown, no code blocks.

Return this exact structure:
{
  "skinType": "oily" | "dry" | "normal" | "combination",
  "healthScore": number (0-100),
  "concerns": [
    { "name": string, "detected": boolean, "severity": "mild" | "moderate" | "severe" }
  ],
  "summary": string (2-3 sentence description of skin condition)
}

The concerns array MUST include these items (detected true/false based on analysis):
- Acne
- Dark Spots
- Wrinkles
- Redness
- Pigmentation
- Large Pores
- Dehydration
- Uneven Texture

Be accurate and realistic based on what you observe in the image.`
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Please analyze this face photo for skin type and concerns." },
              { type: "image_url", image_url: { url: imageBase64 } },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "skin_analysis_result",
              description: "Return the structured skin analysis result",
              parameters: {
                type: "object",
                properties: {
                  skinType: { type: "string", enum: ["oily", "dry", "normal", "combination"] },
                  healthScore: { type: "number" },
                  concerns: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        detected: { type: "boolean" },
                        severity: { type: "string", enum: ["mild", "moderate", "severe"] }
                      },
                      required: ["name", "detected", "severity"],
                      additionalProperties: false
                    }
                  },
                  summary: { type: "string" }
                },
                required: ["skinType", "healthScore", "concerns", "summary"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "skin_analysis_result" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please try again later." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI analysis failed");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    let analysis;

    if (toolCall) {
      analysis = JSON.parse(toolCall.function.arguments);
    } else {
      // Fallback: try parsing content directly
      const content = data.choices?.[0]?.message?.content || "";
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      analysis = JSON.parse(cleaned);
    }

    return new Response(JSON.stringify(analysis), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-skin error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Analysis failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
