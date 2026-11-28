import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "../lib/supabaseClient";

let cachedAllServices = null;
let lastFetchTime = 0;
const CACHE_DURATION = 5 * 60 * 1000;

const normalizeArabic = (text) => {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "") // remove tashkeel
    .replace(/[إأآا]/g, "ا") // normalize alef variants
    .replace(/ة/g, "ه") // normalize teh marbuta
    .replace(/ى/g, "ي"); // normalize alef maksura
};

const mapService = (row) => ({
  id: row.id,
  userId: row.user_id,
  username: row.username,
  title: row.title,
  description: row.description,
  price: row.price,
  priceNumber: row.price_number != null ? Number(row.price_number) : null,
  category: row.category,
  categories: row.categories || [],
  mainCategory: row.main_category,
  coverImageUrl: row.cover_image_url || "",
  status: row.status,
  createdAt: row.created_at,
});

/**
 * Fast client-side search over a cached published-services pool.
 */
export const useSearchServices = (searchQuery = "") => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const queryRef = useRef(searchQuery);
  useEffect(() => {
    queryRef.current = searchQuery;
  }, [searchQuery]);

  const performSearch = useCallback(async (queryStr) => {
    const trimmedQuery = queryStr.trim().toLowerCase();
    if (!trimmedQuery) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      let allServices = [];
      const now = Date.now();

      if (cachedAllServices && now - lastFetchTime < CACHE_DURATION) {
        allServices = cachedAllServices;
      } else {
        const { data, error: fetchErr } = await supabase
          .from("services")
          .select(
            "id, user_id, username, title, description, price, price_number, category, categories, main_category, cover_image_url, status, created_at",
          );

        if (fetchErr) throw fetchErr;

        allServices = (data || [])
          .map(mapService)
          .filter((s) => !s.status || s.status === "published");

        cachedAllServices = allServices;
        lastFetchTime = now;
      }

      const normalizedQuery = normalizeArabic(trimmedQuery);

      const filtered = allServices.filter((service) => {
        const titleNorm = normalizeArabic(service.title);
        const descNorm = normalizeArabic(service.description);
        const username = (service.username || "").toLowerCase();
        const categoryNorm = normalizeArabic(service.category);
        const mainCatNorm = normalizeArabic(service.mainCategory);
        const categoriesNorm = normalizeArabic((service.categories || []).join(" "));

        return (
          titleNorm.includes(normalizedQuery) ||
          descNorm.includes(normalizedQuery) ||
          username.includes(trimmedQuery) ||
          categoryNorm.includes(normalizedQuery) ||
          mainCatNorm.includes(normalizedQuery) ||
          categoriesNorm.includes(normalizedQuery)
        );
      });

      if (queryRef.current.trim().toLowerCase() === trimmedQuery) {
        setResults(filtered.slice(0, 50));
        setError(null);
      }
    } catch (err) {
      console.error("Search error:", err);
      if (queryRef.current.trim().toLowerCase() === trimmedQuery) {
        setError(err);
        setResults([]);
      }
    } finally {
      if (queryRef.current.trim().toLowerCase() === trimmedQuery) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, performSearch]);

  return { results, loading, error };
};

export default useSearchServices;
