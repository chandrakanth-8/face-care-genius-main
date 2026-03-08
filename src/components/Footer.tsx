const Footer = () => (
  <footer className="border-t border-border bg-card px-6 py-6">
    <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
      <p>&copy; SkinInsight 2026. All rights reserved.</p>
      <div className="flex items-center gap-6">
        <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
        <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
      </div>
    </div>
  </footer>
);

export default Footer;
