import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Moon, Sun, Bell, Globe, Shield } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";

const Settings = () => {
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains("dark"));
  const [notifications, setNotifications] = useState(true);
  const [language, setLanguage] = useState("en");

  const toggleDark = (val: boolean) => {
    setDarkMode(val);
    document.documentElement.classList.toggle("dark", val);
    localStorage.setItem("theme", val ? "dark" : "light");
    toast.success(`${val ? "Dark" : "Light"} mode enabled`);
  };

  const sections = [
    {
      title: "Appearance",
      items: [
        {
          icon: darkMode ? Moon : Sun,
          label: "Dark Mode",
          description: "Toggle between light and dark themes",
          action: <Switch checked={darkMode} onCheckedChange={toggleDark} />,
        },
      ],
    },
    {
      title: "Notifications",
      items: [
        {
          icon: Bell,
          label: "Push Notifications",
          description: "Receive alerts for new recommendations",
          action: (
            <Switch
              checked={notifications}
              onCheckedChange={(v) => {
                setNotifications(v);
                toast.success(v ? "Notifications enabled" : "Notifications disabled");
              }}
            />
          ),
        },
      ],
    },
    {
      title: "General",
      items: [
        {
          icon: Globe,
          label: "Language",
          description: "Select your preferred language",
          action: (
            <Select value={language} onValueChange={(v) => { setLanguage(v); toast.success("Language updated"); }}>
              <SelectTrigger className="w-[120px] rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="hi">हिन्दी</SelectItem>
              </SelectContent>
            </Select>
          ),
        },
      ],
    },
    {
      title: "Privacy",
      items: [
        {
          icon: Shield,
          label: "Data Privacy",
          description: "Your data is encrypted and never shared with third parties",
          action: null,
        },
      ],
    },
  ];

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h2 className="text-2xl font-heading font-semibold text-foreground">Settings</h2>
          <p className="text-sm text-muted-foreground mt-1">Manage your app preferences</p>
        </motion.div>

        <div className="space-y-6">
          {sections.map((section, si) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: si * 0.08 }}
              className="bg-card rounded-2xl border border-border shadow-card overflow-hidden"
            >
              <h3 className="px-6 pt-5 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {section.title}
              </h3>
              {section.items.map((item, ii) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-6 py-4 border-t border-border first:border-t-0"
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                  {item.action}
                </div>
              ))}
            </motion.div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
};

export default Settings;
