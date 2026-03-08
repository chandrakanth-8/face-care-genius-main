import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Camera, Upload, X, ArrowRight, RotateCcw, Sun, Droplets, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import AppLayout from "@/components/AppLayout";

const guidelines = [
  { icon: Sun, text: "Face must be well lit" },
  { icon: Droplets, text: "Remove makeup before scanning" },
  { icon: Eye, text: "Look straight into camera" },
];

const Analyze = () => {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get("mode") || "upload";
  const navigate = useNavigate();

  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
      });
      setCameraStream(stream);
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      toast.error("Could not access camera. Please allow camera permissions.");
    }
  }, []);

  useEffect(() => {
    if (mode === "camera" && !image) startCamera();
    return () => { cameraStream?.getTracks().forEach((t) => t.stop()); };
  }, [mode]);

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0);
    setImage(canvas.toDataURL("image/jpeg", 0.9));
    cameraStream?.getTracks().forEach((t) => t.stop());
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please upload an image file"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => setImage(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!image) return;
    setAnalyzing(true);

    try {
      const { data, error } = await supabase.functions.invoke("analyze-skin", {
        body: { imageBase64: image },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // Save analysis to database
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: analysisRow, error: dbError } = await supabase.from("skin_analyses").insert({
          user_id: user.id,
          skin_type: data.skinType,
          concerns: data.concerns as any,
        }).select().single();

        if (!dbError && analysisRow) {
          sessionStorage.setItem("analysisId", analysisRow.id);
        }

        // Create notification
        await supabase.from("notifications").insert({
          user_id: user.id,
          title: "Skin analysis complete! ✨",
          message: `Your skin type is ${data.skinType}. ${data.concerns.filter((c: any) => c.detected).length} concerns detected.`,
          type: "analysis",
        } as any);
      }

      // Store analysis results for the results page
      sessionStorage.setItem("analysisResults", JSON.stringify(data));
      sessionStorage.setItem("skinImage", image);
      navigate("/results");
    } catch (e: any) {
      console.error("Analysis failed:", e);
      toast.error(e.message || "Skin analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const resetImage = () => {
    setImage(null);
    if (mode === "camera") startCamera();
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <h2 className="text-3xl font-heading font-semibold text-foreground mb-2">
            {image ? "Looking great!" : mode === "camera" ? "Position your face" : "Upload your photo"}
          </h2>
          <p className="text-muted-foreground">
            {image ? "Ready to analyze your skin with AI" : "Make sure your face is well-lit and clearly visible"}
          </p>
        </motion.div>

        {!image && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex justify-center gap-6 mb-8">
            {guidelines.map((g, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                <g.icon className="w-4 h-4 text-primary" />
                <span>{g.text}</span>
              </div>
            ))}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="relative rounded-3xl overflow-hidden bg-card shadow-card border border-border aspect-[4/3] flex items-center justify-center"
        >
          {image ? (
            <>
              <img src={image} alt="Your photo" className="w-full h-full object-cover" />
              <button
                onClick={resetImage}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-card/80 backdrop-blur flex items-center justify-center hover:bg-card transition-colors"
              >
                <X className="w-5 h-5 text-foreground" />
              </button>
            </>
          ) : mode === "camera" ? (
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          ) : (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center gap-4 text-muted-foreground hover:text-primary transition-colors"
            >
              <div className="w-20 h-20 rounded-2xl gradient-glow flex items-center justify-center">
                <Upload className="w-8 h-8 text-primary" />
              </div>
              <span className="text-sm font-medium">Click to upload or drag & drop</span>
            </button>
          )}
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </motion.div>

        <div className="flex justify-center gap-4 mt-8">
          {!image && mode === "camera" && (
            <Button onClick={capturePhoto} className="h-14 px-8 rounded-2xl gradient-rose text-primary-foreground font-medium text-base shadow-soft">
              <Camera className="w-5 h-5 mr-2" /> Capture
            </Button>
          )}
          {image && (
            <>
              <Button variant="outline" onClick={resetImage} className="h-14 px-6 rounded-2xl">
                <RotateCcw className="w-4 h-4 mr-2" /> Retake
              </Button>
              <Button
                onClick={handleAnalyze}
                disabled={analyzing}
                className="h-14 px-8 rounded-2xl gradient-rose text-primary-foreground font-medium text-base shadow-soft"
              >
                {analyzing ? (
                  <span className="flex items-center gap-2">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                    />
                    Analyzing with AI...
                  </span>
                ) : (
                  <>Analyze Skin <ArrowRight className="w-5 h-5 ml-2" /></>
                )}
              </Button>
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default Analyze;
