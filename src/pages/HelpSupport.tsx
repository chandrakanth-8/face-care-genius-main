import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";

const faqs = [
  {
    q: "How does the skin analysis work?",
    a: "Our AI analyzes your uploaded face photo to detect skin type (oily, dry, combination, normal, sensitive) and concerns like acne, dark spots, wrinkles, and more. It uses advanced computer vision to provide accurate results.",
  },
  {
    q: "Are the product recommendations personalized?",
    a: "Yes! Recommendations are generated based on your unique skin type, detected concerns, and lifestyle quiz answers. Each routine is tailored specifically for you from our catalog of 25,000+ products.",
  },
  {
    q: "Why are my routines different each time?",
    a: "Your routines are dynamically generated based on your latest analysis and quiz data. Different skin conditions, concerns, and lifestyle factors will produce different product recommendations and routine structures.",
  },
  {
    q: "Is my data safe?",
    a: "Absolutely. All your photos and personal data are encrypted and stored securely. We never share your information with third parties. You can delete your scan history at any time.",
  },
  {
    q: "How do I get the best analysis results?",
    a: "For best results: use natural lighting, remove makeup before scanning, look straight into the camera, and ensure your full face is visible in the frame.",
  },
];

const HelpSupport = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  const handleSubmit = () => {
    if (!message.trim()) return;
    toast.success("Message sent! We'll get back to you soon.");
    setMessage("");
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h2 className="text-2xl font-heading font-semibold text-foreground">Help & Support</h2>
          <p className="text-sm text-muted-foreground mt-1">Find answers or reach out to us</p>
        </motion.div>

        {/* FAQ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl border border-border shadow-card mb-8 overflow-hidden"
        >
          <h3 className="px-6 pt-5 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Frequently Asked Questions
          </h3>
          {faqs.map((faq, i) => (
            <div key={i} className="border-t border-border">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-muted/30 transition-colors"
              >
                <span className="text-sm font-medium text-foreground pr-4">{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${openFaq === i ? "rotate-180" : ""}`}
                />
              </button>
              {openFaq === i && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="px-6 pb-4"
                >
                  <p className="text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                </motion.div>
              )}
            </div>
          ))}
        </motion.div>

        {/* Contact */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl border border-border shadow-card p-6"
        >
          <h3 className="font-heading font-semibold text-foreground mb-4 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" /> Contact Us
          </h3>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your issue or question..."
            className="rounded-xl mb-4 min-h-[100px]"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Mail className="w-3.5 h-3.5" />
              support@skininsight.app
            </div>
            <Button onClick={handleSubmit} className="rounded-xl gradient-rose text-primary-foreground">
              Send Message
            </Button>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default HelpSupport;
