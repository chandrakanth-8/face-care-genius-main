import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Star, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";

interface Product {
  name: string;
  brand: string;
  category: string;
  reason: string;
  rating: number;
  price: string;
  emoji: string;
}

interface RoutineStep {
  time: string;
  steps: string[];
}

const Recommendations = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [routine, setRoutine] = useState<RoutineStep[]>([]);
  const [tips, setTips] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const generateRecs = async () => {
      // Get analysis data and quiz answers from session
      const analysisStr = sessionStorage.getItem("analysisResults");
      const quizStr = sessionStorage.getItem("quizAnswers");

      let skinType = "normal";
      let concerns: any[] = [];
      let quizAnswers: Record<string, string> | null = null;

      if (analysisStr) {
        try {
          const data = JSON.parse(analysisStr);
          skinType = data.skinType;
          concerns = data.concerns || [];
        } catch {}
      }

      if (quizStr) {
        try {
          quizAnswers = JSON.parse(quizStr);
        } catch {}
      }

      try {
        const { data, error } = await supabase.functions.invoke("generate-recommendations", {
          body: { skinType, concerns, quizAnswers },
        });

        if (error) throw error;
        if (data?.error) throw new Error(data.error);

        setProducts(data.products || []);
        setRoutine(data.routine || []);
        setTips(data.tips || []);

        // Save to database
        if (!saved) {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const analysisId = sessionStorage.getItem("analysisId");
            const quizResultId = sessionStorage.getItem("quizResultId");
            await supabase.from("recommendations").insert({
              user_id: user.id,
              analysis_id: analysisId || null,
              quiz_result_id: quizResultId || null,
              products: data.products as any,
              routine: data.routine as any,
            });

            // Create notification
            await supabase.from("notifications").insert({
              user_id: user.id,
              title: "New recommendations ready! 🎯",
              message: `${data.products?.length || 0} products recommended based on your skin analysis and quiz.`,
              type: "recommendation",
            } as any);

            setSaved(true);
          }
        }
      } catch (e: any) {
        console.error("Failed to generate recommendations:", e);
        toast.error(e.message || "Failed to generate recommendations. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    generateRecs();
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
          >
            <Loader2 className="w-10 h-10 text-primary" />
          </motion.div>
          <p className="text-muted-foreground font-medium">Generating your personalized recommendations...</p>
          <p className="text-sm text-muted-foreground">Analyzing your skin type, concerns, and lifestyle</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <span className="text-5xl mb-4 block">🌟</span>
          <h2 className="text-3xl font-heading font-semibold text-foreground mb-2">Your Personalized Routine</h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Based on your AI skin analysis and lifestyle quiz — here's your perfect skincare routine.
          </p>
        </motion.div>

        {/* Routine Steps */}
        {routine.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid sm:grid-cols-3 gap-4 mb-12">
            {routine.map((r, i) => (
              <div key={i} className="bg-card rounded-2xl p-5 shadow-card border border-border">
                <h3 className="font-heading font-semibold text-foreground mb-3">{r.time}</h3>
                <ol className="space-y-2">
                  {r.steps.map((step, j) => (
                    <li key={j} className="flex items-center gap-2 text-sm">
                      <span className="w-5 h-5 rounded-full gradient-rose text-primary-foreground text-xs flex items-center justify-center font-medium">{j + 1}</span>
                      <span className="text-foreground">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </motion.div>
        )}

        {/* Products */}
        {products.length > 0 && (
          <>
            <h3 className="text-2xl font-heading font-semibold text-foreground mb-6">Recommended Products</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
              {products.map((product, i) => (
                <motion.div
                  key={product.name + i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.06 }}
                  className="bg-card rounded-2xl p-5 shadow-card border border-border hover:shadow-soft hover:border-primary/20 transition-all group"
                >
                  <div className="text-4xl mb-3">{product.emoji}</div>
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">{product.category}</span>
                  <h4 className="font-heading font-semibold text-foreground mt-1">{product.name}</h4>
                  <p className="text-sm text-muted-foreground mb-1">{product.brand}</p>
                  <p className="text-sm text-foreground/80 leading-relaxed mb-3">{product.reason}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                      <span className="text-xs font-medium text-foreground">{product.rating}</span>
                    </div>
                    <span className="font-heading font-semibold text-primary">{product.price}</span>
                  </div>
                  <Button variant="outline" size="sm" className="w-full mt-3 rounded-xl text-xs group-hover:border-primary/30">
                    <ExternalLink className="w-3 h-3 mr-1" /> View Details
                  </Button>
                </motion.div>
              ))}
            </div>
          </>
        )}

        {/* Tips */}
        {tips.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl p-8 border border-primary/10"
          >
            <h3 className="text-xl font-heading font-semibold text-foreground mb-4">💡 Personalized Tips</h3>
            <ul className="space-y-3 text-sm text-foreground/80">
              {tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>{tip}
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        <div className="text-center mt-8">
          <Button variant="outline" onClick={() => navigate("/dashboard")} className="rounded-xl">
            Back to Dashboard
          </Button>
        </div>
      </div>
    </AppLayout>
  );
};

export default Recommendations;
