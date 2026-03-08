import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, Star, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import AppLayout from "@/components/AppLayout";

interface Product {
  id: number;
  product_name: string;
  brand: string;
  category: string;
  skin_type: string;
  skin_concerns: string;
  key_ingredients: string;
  price: number;
  rating: number;
}

const PAGE_SIZE = 24;

const SKIN_TYPES = ["All", "Oily", "Dry", "Combination", "Sensitive", "Normal"];
const SORT_OPTIONS = [
  { value: "rating_desc", label: "Highest Rated" },
  { value: "price_asc", label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "name_asc", label: "Name A–Z" },
];

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [skinType, setSkinType] = useState("All");
  const [category, setCategory] = useState("All");
  const [brand, setBrand] = useState("All");
  const [concern, setConcern] = useState("All");
  const [sort, setSort] = useState("rating_desc");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  // Fetch distinct filter values
  const [categories, setCategories] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [concerns, setConcerns] = useState<string[]>([]);

  useEffect(() => {
    const loadFilters = async () => {
      const [catRes, brandRes, concernRes] = await Promise.all([
        supabase.from("products").select("category").limit(1000),
        supabase.from("products").select("brand").limit(1000),
        supabase.from("products").select("skin_concerns").limit(1000),
      ]);
      const uniqueCats = [...new Set((catRes.data || []).map((r) => r.category))].sort();
      const uniqueBrands = [...new Set((brandRes.data || []).map((r) => r.brand))].sort();
      const uniqueConcerns = [...new Set(
        (concernRes.data || []).flatMap((r) => r.skin_concerns.split(",").map((c: string) => c.trim()))
      )].filter(Boolean).sort();
      setCategories(uniqueCats);
      setBrands(uniqueBrands);
      setConcerns(uniqueConcerns);
    };
    loadFilters();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      let query = supabase.from("products").select("*", { count: "exact" });

      if (search) query = query.ilike("product_name", `%${search}%`);
      if (skinType !== "All") query = query.ilike("skin_type", `%${skinType}%`);
      if (category !== "All") query = query.eq("category", category);
      if (brand !== "All") query = query.eq("brand", brand);
      if (concern !== "All") query = query.ilike("skin_concerns", `%${concern}%`);

      const [col, dir] = sort.split("_");
      const orderCol = col === "rating" ? "rating" : col === "price" ? "price" : "product_name";
      query = query.order(orderCol, { ascending: dir === "asc" });

      query = query.range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      const { data, count, error } = await query;
      if (!error) {
        setProducts(data || []);
        setTotal(count || 0);
      }
      setLoading(false);
    };
    fetchProducts();
  }, [search, skinType, category, brand, concern, sort, page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const activeFilterCount = [skinType, category, brand, concern].filter((f) => f !== "All").length;

  const clearFilters = () => {
    setSkinType("All");
    setCategory("All");
    setBrand("All");
    setConcern("All");
    setSearch("");
    setPage(0);
  };

  const emojiForCategory = (cat: string) => {
    const map: Record<string, string> = {
      Moisturizer: "🧴", Serum: "💧", Cleanser: "🫧", Sunscreen: "☀️",
      Toner: "💦", Mask: "🎭", "Eye Cream": "👁️", Exfoliator: "✨",
    };
    return map[cat] || "🧴";
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-heading font-bold text-foreground">Product Catalog</h1>
          <p className="text-muted-foreground mt-1">
            Explore {total.toLocaleString()} products matched to every skin type & concern
          </p>
        </motion.div>

        {/* Search + Filter Toggle */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="pl-10 rounded-xl"
            />
          </div>
          <Button
            variant={showFilters ? "default" : "outline"}
            onClick={() => setShowFilters(!showFilters)}
            className="rounded-xl gap-2"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <Badge className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]">
                {activeFilterCount}
              </Badge>
            )}
          </Button>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-[180px] rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 p-4 bg-card border border-border rounded-2xl"
          >
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Skin Type</label>
              <Select value={skinType} onValueChange={(v) => { setSkinType(v); setPage(0); }}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SKIN_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Category</label>
              <Select value={category} onValueChange={(v) => { setCategory(v); setPage(0); }}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All</SelectItem>
                  {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Brand</label>
              <Select value={brand} onValueChange={(v) => { setBrand(v); setPage(0); }}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All</SelectItem>
                  {brands.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Concern</label>
              <Select value={concern} onValueChange={(v) => { setConcern(v); setPage(0); }}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All</SelectItem>
                  {concerns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {activeFilterCount > 0 && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="col-span-2 lg:col-span-4 text-muted-foreground">
                <X className="h-3 w-3 mr-1" /> Clear all filters
              </Button>
            )}
          </motion.div>
        )}

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-card rounded-2xl p-5 border border-border space-y-3">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <span className="text-5xl block mb-4">🔍</span>
            <p className="text-muted-foreground font-medium">No products found</p>
            <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters</p>
            <Button variant="outline" size="sm" onClick={clearFilters} className="mt-4 rounded-xl">Clear filters</Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                className="bg-card rounded-2xl p-5 border border-border hover:shadow-soft hover:border-primary/20 transition-all group"
              >
                <div className="text-3xl mb-2">{emojiForCategory(product.category)}</div>
                <Badge variant="secondary" className="text-[10px] mb-2">{product.category}</Badge>
                <h4 className="font-heading font-semibold text-sm text-foreground leading-tight line-clamp-2">
                  {product.product_name}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">{product.brand}</p>
                <p className="text-[11px] text-muted-foreground mt-2 line-clamp-2">
                  {product.key_ingredients}
                </p>
                <div className="flex flex-wrap gap-1 mt-2">
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0">{product.skin_type}</Badge>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-accent fill-accent" />
                    <span className="text-xs font-medium text-foreground">{product.rating}</span>
                  </div>
                  <span className="font-heading font-semibold text-primary text-sm">₹{product.price}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl"
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground px-3">
              Page {page + 1} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl"
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Products;
