import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Camera, Upload, Sparkles, Search, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import AppLayout from "@/components/AppLayout";

const Dashboard = () => {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [lastAnalysis, setLastAnalysis] = useState<any>(null);

  useEffect(() => {
    const loadData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load profile name
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user.id)
        .single();
      if (profile?.display_name) setDisplayName(profile.display_name);

      // Load last analysis
      const { data: analysis } = await supabase
        .from("skin_analyses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (analysis) setLastAnalysis(analysis);
    };
    loadData();
  }, []);

  const detectedConcerns = lastAnalysis
    ? (lastAnalysis.concerns as any[])?.filter((c: any) => c.detected) || []
    : [];

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-10"
        >
          <h2 className="text-3xl font-heading font-semibold text-foreground mb-2">
            Welcome back{displayName ? `, ${displayName}` : ""} 👋
          </h2>
          <p className="text-muted-foreground max-w-xl">
            Analyze your skin and get personalized skincare recommendations powered by AI.
          </p>
        </motion.div>

        {/* Action Cards */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
          className="grid sm:grid-cols-2 gap-5 mb-12"
        >
          <button
            onClick={() => navigate("/analyze?mode=upload")}
            className="group p-7 rounded-2xl bg-card shadow-card border border-border hover:shadow-soft hover:border-primary/30 transition-all duration-300 text-left"
          >
            <div className="w-14 h-14 rounded-2xl gradient-rose flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Upload className="w-6 h-6 text-primary-foreground" />
            </div>
            <h3 className="text-lg font-heading font-semibold text-foreground mb-1">Upload Photo</h3>
            <p className="text-sm text-muted-foreground">Choose a clear, well-lit photo from your gallery</p>
          </button>

          <button
            onClick={() => navigate("/analyze?mode=camera")}
            className="group p-7 rounded-2xl bg-card shadow-card border border-border hover:shadow-soft hover:border-primary/30 transition-all duration-300 text-left"
          >
            <div className="w-14 h-14 rounded-2xl gradient-rose flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Camera className="w-6 h-6 text-primary-foreground" />
            </div>
            <h3 className="text-lg font-heading font-semibold text-foreground mb-1">Take Photo</h3>
            <p className="text-sm text-muted-foreground">Use your camera for a real-time skin scan</p>
          </button>
        </motion.div>

        {/* Feature Cards - now linked to real data */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="grid sm:grid-cols-3 gap-5"
        >
          {/* Skin Type Detection */}
          <motion.button
            onClick={() => lastAnalysis ? navigate("/results") : navigate("/analyze")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="p-6 rounded-2xl bg-card shadow-card border border-border hover:shadow-soft transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <h4 className="font-heading font-semibold text-foreground text-sm mb-1">Skin Type Detection</h4>
            {lastAnalysis ? (
              <p className="text-xs text-primary font-medium capitalize">{lastAnalysis.skin_type}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Upload a photo to detect</p>
            )}
          </motion.button>

          {/* Concern Analysis */}
          <motion.button
            onClick={() => lastAnalysis ? navigate("/results") : navigate("/analyze")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="p-6 rounded-2xl bg-card shadow-card border border-border hover:shadow-soft transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center mb-4">
              <Search className="w-5 h-5 text-primary" />
            </div>
            <h4 className="font-heading font-semibold text-foreground text-sm mb-1">Concern Analysis</h4>
            {detectedConcerns.length > 0 ? (
              <p className="text-xs text-primary font-medium">
                {detectedConcerns.slice(0, 2).map((c: any) => c.name).join(", ")}
                {detectedConcerns.length > 2 ? ` +${detectedConcerns.length - 2} more` : ""}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Acne, dark spots, wrinkles & more</p>
            )}
          </motion.button>

          {/* Product Recommendation */}
          <motion.button
            onClick={() => navigate("/recommendations")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="p-6 rounded-2xl bg-card shadow-card border border-border hover:shadow-soft transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <h4 className="font-heading font-semibold text-foreground text-sm mb-1">Product Recommendation</h4>
            <p className="text-xs text-muted-foreground">Personalized routine just for you</p>
          </motion.button>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
