import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Calendar, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import AppLayout from "@/components/AppLayout";

interface AnalysisEntry {
  id: string;
  skin_type: string;
  concerns: any;
  created_at: string;
}

const History = () => {
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<AnalysisEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchHistory(); }, []);

  const fetchHistory = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from("skin_analyses").select("*").eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) toast.error("Failed to load history");
    else setAnalyses(data || []);
    setLoading(false);
  };

  const deleteAnalysis = async (id: string) => {
    const { error } = await supabase.from("skin_analyses").delete().eq("id", id);
    if (error) toast.error("Failed to delete");
    else { setAnalyses(analyses.filter((a) => a.id !== id)); toast.success("Analysis deleted"); }
  };

  const skinTypeEmoji: Record<string, string> = { oily: "💦", dry: "🏜️", normal: "✅", combination: "🔄" };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h2 className="text-3xl font-heading font-semibold text-foreground mb-2">Scan History</h2>
          <p className="text-muted-foreground">Track how your skin has changed over time</p>
        </motion.div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : analyses.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <span className="text-6xl block mb-4">🪞</span>
            <h3 className="text-xl font-heading font-semibold text-foreground mb-2">No scans yet</h3>
            <p className="text-muted-foreground mb-6">Start your first skin analysis to begin tracking</p>
            <Button onClick={() => navigate("/analyze")} className="rounded-2xl gradient-rose text-primary-foreground shadow-soft">
              Start Analysis
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {analyses.map((analysis, i) => {
              const detectedConcerns = Array.isArray(analysis.concerns) ? analysis.concerns.filter((c: any) => c.detected) : [];
              return (
                <motion.div
                  key={analysis.id}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="bg-card rounded-2xl p-6 shadow-card border border-border hover:shadow-soft transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="text-2xl">{skinTypeEmoji[analysis.skin_type] || "🧴"}</span>
                        <div>
                          <h3 className="font-heading font-semibold text-foreground capitalize">{analysis.skin_type} Skin</h3>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(analysis.created_at), "MMM d, yyyy · h:mm a")}
                          </div>
                        </div>
                      </div>
                      {detectedConcerns.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {detectedConcerns.map((c: any) => (
                            <span key={c.name} className="px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                              {c.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <button onClick={() => deleteAnalysis(analysis.id)} className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default History;
