import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Droplets, AlertCircle, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import AppLayout from "@/components/AppLayout";

type SkinType = "oily" | "dry" | "normal" | "combination";

interface SkinConcern {
  name: string;
  detected: boolean;
  severity: "mild" | "moderate" | "severe";
}

const CircularScore = ({ score }: { score: number }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-36 h-36 mx-auto">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
        <motion.circle
          cx="60" cy="60" r={radius} fill="none"
          stroke="url(#scoreGradient)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, delay: 0.3 }}
        />
        <defs>
          <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(342, 100%, 60%)" />
            <stop offset="100%" stopColor="hsl(20, 90%, 72%)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-heading font-bold text-foreground">{score}</span>
        <span className="text-xs text-muted-foreground">Health Score</span>
      </div>
    </div>
  );
};

const Results = () => {
  const navigate = useNavigate();
  const [skinType, setSkinType] = useState<SkinType>("normal");
  const [healthScore, setHealthScore] = useState(72);
  const [concerns, setConcerns] = useState<SkinConcern[]>([]);
  const [summary, setSummary] = useState("");

  useEffect(() => {
    const resultsStr = sessionStorage.getItem("analysisResults");
    if (resultsStr) {
      try {
        const data = JSON.parse(resultsStr);
        setSkinType(data.skinType || "normal");
        setHealthScore(data.healthScore || 72);
        setConcerns(data.concerns || []);
        setSummary(data.summary || "");
      } catch {
        // fallback to defaults
      }
    }
  }, []);

  const skinTypeLabels: Record<SkinType, { label: string; color: string }> = {
    oily: { label: "Oily", color: "bg-amber-100 text-amber-700" },
    dry: { label: "Dry", color: "bg-sky-100 text-sky-700" },
    normal: { label: "Normal", color: "bg-emerald-100 text-emerald-700" },
    combination: { label: "Combination", color: "bg-violet-100 text-violet-700" },
  };

  const severityColors = {
    mild: "bg-secondary text-secondary-foreground",
    moderate: "bg-primary/15 text-primary",
    severe: "bg-destructive/15 text-destructive",
  };

  const scoreLabel = healthScore >= 80 ? "excellent" : healthScore >= 60 ? "good" : healthScore >= 40 ? "fair" : "needs attention";

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h2 className="text-3xl font-heading font-semibold text-foreground mb-2">Your Skin Analysis</h2>
          <p className="text-muted-foreground">Here's what our AI found about your skin</p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-card rounded-2xl p-8 shadow-card border border-border text-center"
          >
            <CircularScore score={healthScore} />
            <p className="text-sm text-muted-foreground mt-4">
              Your overall skin health is <span className="font-medium text-foreground">{scoreLabel}</span>
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-card rounded-2xl p-8 shadow-card border border-border"
          >
            <p className="text-sm text-muted-foreground uppercase tracking-wider mb-3">Detected Skin Type</p>
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${skinTypeLabels[skinType]?.color || skinTypeLabels.normal.color} font-medium text-lg mb-4`}>
              <Droplets className="w-5 h-5" />
              {skinTypeLabels[skinType]?.label || "Normal"}
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {summary || "Analysis complete. Continue to the quiz for personalized recommendations."}
            </p>
          </motion.div>
        </div>

        {concerns.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="bg-card rounded-2xl p-6 shadow-card border border-border mb-8"
          >
            <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Detected Concerns</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {concerns.map((concern, i) => (
                <motion.div
                  key={concern.name}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.35 + i * 0.06 }}
                  className={`p-4 rounded-xl border transition-all hover:shadow-card ${
                    concern.detected ? "border-primary/20 bg-primary/5" : "border-border bg-muted/30"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {concern.detected ? (
                      <AlertCircle className="w-4 h-4 text-primary" />
                    ) : (
                      <Sun className="w-4 h-4 text-muted-foreground" />
                    )}
                    <span className="text-sm font-medium text-foreground">{concern.name}</span>
                  </div>
                  {concern.detected ? (
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${severityColors[concern.severity]}`}>
                      {concern.severity}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Not detected</span>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        <div className="text-center">
          <Button
            onClick={() => navigate("/quiz")}
            className="h-14 px-10 rounded-2xl gradient-rose text-primary-foreground font-medium text-base shadow-soft"
          >
            Continue to Lifestyle Quiz <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
          <p className="text-xs text-muted-foreground mt-3">
            Answer a few questions to get personalized product recommendations
          </p>
        </div>
      </div>
    </AppLayout>
  );
};

export default Results;
