import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { User, Mail, Settings, Bell, HelpCircle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";

const Profile = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email || "");

      const { data } = await supabase.from("profiles").select("display_name").eq("user_id", user.id).single();
      if (data?.display_name) setDisplayName(data.display_name);
      setLoading(false);
    };
    loadProfile();
  }, []);

  const updateProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ display_name: displayName }).eq("user_id", user.id);
    if (error) toast.error("Failed to update profile");
    else toast.success("Profile updated!");
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const menuItems = [
    { icon: Settings, label: "Settings", action: () => navigate("/settings") },
    { icon: Bell, label: "Notifications", action: () => navigate("/dashboard") },
    { icon: HelpCircle, label: "Help & Support", action: () => navigate("/help") },
  ];

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <Avatar className="h-20 w-20 mx-auto mb-4 border-4 border-primary/20">
            <AvatarFallback className="bg-secondary text-secondary-foreground text-2xl font-heading">
              {displayName ? displayName[0].toUpperCase() : "U"}
            </AvatarFallback>
          </Avatar>
          <h2 className="text-2xl font-heading font-semibold text-foreground">{displayName || "Your Profile"}</h2>
          <p className="text-sm text-muted-foreground">{email}</p>
        </motion.div>

        {!loading && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            {/* Edit Profile */}
            <div className="bg-card rounded-2xl p-6 shadow-card border border-border mb-6">
              <h3 className="font-heading font-semibold text-foreground mb-4">Edit Profile</h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <User className="w-4 h-4 text-muted-foreground" /> Display Name
                  </label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your name"
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Mail className="w-4 h-4 text-muted-foreground" /> Email
                  </label>
                  <Input value={email} disabled className="h-11 rounded-xl bg-muted" />
                </div>
                <Button onClick={updateProfile} className="w-full h-11 rounded-xl gradient-rose text-primary-foreground shadow-soft">
                  Save Changes
                </Button>
              </div>
            </div>

            {/* Menu */}
            <div className="bg-card rounded-2xl shadow-card border border-border mb-6 overflow-hidden">
              {menuItems.map((item, i) => (
                <button
                  key={i}
                  onClick={item.action}
                  className="w-full flex items-center gap-3 px-6 py-4 text-left hover:bg-muted/50 transition-colors border-b border-border last:border-b-0"
                >
                  <item.icon className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">{item.label}</span>
                </button>
              ))}
            </div>

            {/* Sign Out */}
            <Button
              variant="outline"
              onClick={handleSignOut}
              className="w-full h-11 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
            >
              <LogOut className="w-4 h-4 mr-2" /> Sign Out
            </Button>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
};

export default Profile;
