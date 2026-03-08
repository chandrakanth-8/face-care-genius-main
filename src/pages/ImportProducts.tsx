import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, CheckCircle, Upload } from "lucide-react";
import AppLayout from "@/components/AppLayout";

const ImportProducts = () => {
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(false);

  const handleImport = async () => {
    setImporting(true);
    setProgress(0);
    setDone(false);

    try {
      const res = await fetch("/data/products.csv");
      const text = await res.text();
      const lines = text.trim().split("\n");
      const header = lines[0].split(",");
      
      // Parse CSV (handle quoted fields)
      const parseCSVLine = (line: string) => {
        const result: string[] = [];
        let current = "";
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '"') {
            inQuotes = !inQuotes;
          } else if (line[i] === "," && !inQuotes) {
            result.push(current.trim());
            current = "";
          } else {
            current += line[i];
          }
        }
        result.push(current.trim());
        return result;
      };

      const products: any[] = [];
      for (let i = 1; i < lines.length; i++) {
        const vals = parseCSVLine(lines[i]);
        if (vals.length >= 9) {
          products.push({
            product_name: vals[1],
            brand: vals[2],
            category: vals[3],
            skin_type: vals[4],
            skin_concerns: vals[5],
            key_ingredients: vals[6],
            price: vals[7],
            rating: vals[8],
          });
        }
      }

      setTotal(products.length);

      // Send in batches of 1000
      const batchSize = 1000;
      for (let i = 0; i < products.length; i += batchSize) {
        const batch = products.slice(i, i + batchSize);
        const { data, error } = await supabase.functions.invoke("import-products", {
          body: { products: batch },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        setProgress(Math.min(i + batchSize, products.length));
      }

      setDone(true);
      toast.success(`Successfully imported ${products.length} products!`);
    } catch (e: any) {
      console.error("Import error:", e);
      toast.error(e.message || "Import failed");
    } finally {
      setImporting(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-6 py-16 text-center">
        <Upload className="w-12 h-12 text-primary mx-auto mb-4" />
        <h2 className="text-2xl font-heading font-semibold text-foreground mb-2">Import Product Catalog</h2>
        <p className="text-muted-foreground mb-8">
          This will import 25,000 skincare products into the database. Products will be renamed based on their brand and hero ingredient.
        </p>

        {done ? (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle className="w-10 h-10 text-green-500" />
            <p className="text-foreground font-medium">All {total} products imported!</p>
            <Button onClick={() => window.history.back()} className="rounded-xl">Back to Dashboard</Button>
          </div>
        ) : (
          <>
            {importing && (
              <div className="mb-6">
                <div className="w-full bg-muted rounded-full h-3 mb-2">
                  <div
                    className="bg-primary h-3 rounded-full transition-all"
                    style={{ width: `${total ? (progress / total) * 100 : 0}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground">{progress} / {total} products imported</p>
              </div>
            )}
            <Button onClick={handleImport} disabled={importing} size="lg" className="rounded-xl">
              {importing ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Importing...</>
              ) : (
                "Start Import"
              )}
            </Button>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default ImportProducts;
