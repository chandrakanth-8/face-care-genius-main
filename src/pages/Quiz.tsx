import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";

interface QuizQuestion {
  id: string;
  question: string;
  emoji: string;
  options: { label: string; value: string }[];
}

const questions: QuizQuestion[] = [
  { id: "water", question: "How much water do you drink daily?", emoji: "💧", options: [
    { label: "Less than 4 glasses", value: "low" }, { label: "4-6 glasses", value: "moderate" },
    { label: "6-8 glasses", value: "good" }, { label: "8+ glasses", value: "excellent" },
  ]},
  { id: "sleep", question: "How many hours do you sleep?", emoji: "😴", options: [
    { label: "Less than 5 hours", value: "very_low" }, { label: "5-6 hours", value: "low" },
    { label: "7-8 hours", value: "good" }, { label: "8+ hours", value: "excellent" },
  ]},
  { id: "sunscreen", question: "Do you use sunscreen daily?", emoji: "☀️", options: [
    { label: "Never", value: "never" }, { label: "Sometimes", value: "sometimes" },
    { label: "Most days", value: "mostly" }, { label: "Every day, rain or shine", value: "always" },
  ]},
  { id: "diet", question: "How would you describe your diet?", emoji: "🥗", options: [
    { label: "Mostly fast food & processed", value: "poor" }, { label: "Mixed, some healthy", value: "moderate" },
    { label: "Balanced with fruits & veggies", value: "good" }, { label: "Very clean & nutrient-rich", value: "excellent" },
  ]},
  { id: "stress", question: "How stressed are you on a daily basis?", emoji: "🧠", options: [
    { label: "Very stressed", value: "high" }, { label: "Moderately stressed", value: "moderate" },
    { label: "Slightly stressed", value: "low" }, { label: "Rarely stressed", value: "minimal" },
  ]},
  { id: "routine", question: "What's your current skincare routine?", emoji: "🧴", options: [
    { label: "I don't have one", value: "none" }, { label: "Just cleanser", value: "basic" },
    { label: "Cleanser + moisturizer", value: "simple" }, { label: "Full multi-step routine", value: "advanced" },
  ]},
];

const Quiz = () => {
  const navigate = useNavigate();
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const question = questions[currentQ];
  const progress = ((currentQ + 1) / questions.length) * 100;

  const selectAnswer = (value: string) => setAnswers({ ...answers, [question.id]: value });

  const next = async () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Please sign in"); setSaving(false); return; }
      const analysisId = sessionStorage.getItem("analysisId");
      const { data, error } = await supabase.from("quiz_results").insert({
        user_id: user.id, analysis_id: analysisId || null, answers: answers as any,
      }).select().single();
      if (error) { toast.error("Failed to save quiz results"); }
      else { sessionStorage.setItem("quizResultId", data.id); sessionStorage.setItem("quizAnswers", JSON.stringify(answers)); }
      setSaving(false);
      navigate("/recommendations");
    }
  };

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-6 py-10">
        <div className="mb-8">
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Question {currentQ + 1} of {questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <motion.div className="h-full gradient-rose rounded-full" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.4 }} />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={currentQ} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
            <div className="text-center mb-8">
              <span className="text-5xl mb-4 block">{question.emoji}</span>
              <h2 className="text-2xl font-heading font-semibold text-foreground">{question.question}</h2>
            </div>
            <div className="space-y-3">
              {question.options.map((option) => (
                <button
                  key={option.value}
                  onClick={() => selectAnswer(option.value)}
                  className={`w-full p-4 rounded-xl border text-left transition-all duration-200 ${
                    answers[question.id] === option.value
                      ? "border-primary bg-primary/10 shadow-soft"
                      : "border-border bg-card hover:border-primary/30 hover:shadow-card"
                  }`}
                >
                  <span className={`font-medium ${answers[question.id] === option.value ? "text-primary" : "text-foreground"}`}>
                    {option.label}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex justify-between mt-10">
          <Button variant="outline" onClick={() => currentQ > 0 && setCurrentQ(currentQ - 1)} disabled={currentQ === 0} className="h-12 px-6 rounded-xl">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          <Button onClick={next} disabled={!answers[question.id] || saving} className="h-12 px-8 rounded-xl gradient-rose text-primary-foreground font-medium shadow-soft">
            {saving ? "Saving..." : currentQ === questions.length - 1 ? "See Recommendations" : "Next"}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </AppLayout>
  );
};

export default Quiz;
