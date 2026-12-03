import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import { supabase } from "../lib/supabaseClient";
import { profileFromDb } from "../services/profileMapper";

const AuthContext = createContext(undefined);

const CACHE_KEYS = {
  AUTH_USER: "enala_auth_user",
  USER_DATA: "enala_user_data",
};

/** Adapt Supabase user so existing UI code using `user.uid` keeps working. */
function adaptAuthUser(sessionUser) {
  if (!sessionUser) return null;
  return {
    ...sessionUser,
    uid: sessionUser.id,
    emailVerified:
      !!sessionUser.email_confirmed_at || !!sessionUser.confirmed_at,
  };
}

const getCachedAuthUser = () => {
  try {
    const data = localStorage.getItem(CACHE_KEYS.AUTH_USER);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

const getCachedUserData = () => {
  try {
    const data = localStorage.getItem(CACHE_KEYS.USER_DATA);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

const hasStoredSupabaseSession = () => {
  try {
    if (typeof localStorage === "undefined") return false;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.refresh_token || parsed?.access_token) return true;
        }
      }
    }
  } catch {
    /* ignore */
  }
  return false;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getCachedAuthUser);
  const [userData, setUserData] = useState(getCachedUserData);
  const [isLoading, setIsLoading] = useState(
    () => !(getCachedAuthUser() && getCachedUserData()),
  );

  useEffect(() => {
    let isMounted = true;
    let cleanupPresence = null;
    let profileChannel = null;
    let presenceTimerId = null;
    let authResolved = false;
    let activeUserId = null;

    // Failsafe timeout only unlocks UI if no valid stored session exists;
    // never wipe an existing Supabase session on slow mobile/token refresh.
    const timeoutId = setTimeout(() => {
      if (!isMounted || authResolved) return;
      if (hasStoredSupabaseSession()) {
        console.warn(
          "Auth check is taking longer than expected; preserving stored session while Supabase resolves.",
        );
        if (getCachedAuthUser() && getCachedUserData()) {
          setIsLoading(false);
        }
        return;
      }
      console.warn(
        "Auth timeout: No stored session found. Treating as unauthenticated.",
      );
      setUser(null);
      setUserData(null);
      setIsLoading(false);
      try {
        localStorage.removeItem(CACHE_KEYS.AUTH_USER);
        localStorage.removeItem(CACHE_KEYS.USER_DATA);
      } catch {
        /* ignore */
      }
    }, 10000);

    const cacheAuth = (adapted) => {
      try {
        if (adapted) {
          localStorage.setItem(
            CACHE_KEYS.AUTH_USER,
            JSON.stringify({
              uid: adapted.uid,
              id: adapted.id,
              email: adapted.email,
              displayName: adapted.user_metadata?.full_name || null,
              photoURL: adapted.user_metadata?.avatar_url || null,
              emailVerified: adapted.emailVerified,
            }),
          );
        } else {
          localStorage.removeItem(CACHE_KEYS.AUTH_USER);
          localStorage.removeItem(CACHE_KEYS.USER_DATA);
        }
      } catch {
        /* ignore */
      }
    };

    const subscribeProfile = (userId) => {
      if (!isMounted) return;
      if (profileChannel) {
        supabase.removeChannel(profileChannel);
        profileChannel = null;
      }

      const channelName = `profile:${userId}:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      profileChannel = supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "profiles",
            filter: `id=eq.${userId}`,
          },
          (payload) => {
            if (!isMounted) return;
            if (payload.new) {
              const mapped = profileFromDb(payload.new);
              setUserData(mapped);
              try {
                localStorage.setItem(
                  CACHE_KEYS.USER_DATA,
                  JSON.stringify(mapped),
                );
              } catch {
                /* ignore */
              }
            }
          },
        )
        .subscribe();

      supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle()
        .then(async ({ data, error }) => {
          if (!isMounted) return;
          if (error) {
            console.error("Error loading profile:", error);
            // Preserve existing/cached profile on transient network errors
            setUserData((prev) => prev || getCachedUserData());
            setIsLoading(false);
            return;
          }
          const mapped = profileFromDb(data);
          setUserData(mapped);
          try {
            if (mapped) {
              localStorage.setItem(
                CACHE_KEYS.USER_DATA,
                JSON.stringify(mapped),
              );
            }
          } catch {
            /* ignore */
          }

          try {
            const {
              data: { user: fresh },
            } = await supabase.auth.getUser();
            if (!isMounted) return;
            const isOAuth =
              fresh?.app_metadata?.provider === "google" ||
              fresh?.app_metadata?.provider === "apple" ||
              fresh?.app_metadata?.provider === "github";
            if (isOAuth && mapped && !mapped.emailVerified) {
              await supabase
                .from("profiles")
                .update({ email_verified: true })
                .eq("id", userId);
            }
          } catch (userCheckErr) {
            console.warn("Background OAuth verification sync skipped:", userCheckErr);
          } finally {
            if (isMounted) setIsLoading(false);
          }
        })
        .catch((err) => {
          console.error("Unexpected profile fetch error:", err);
          if (!isMounted) return;
          setUserData((prev) => prev || getCachedUserData());
          setIsLoading(false);
        });
    };

    const handleSession = (session, event = "INITIAL_SESSION") => {
      if (!isMounted) return;
      authResolved = true;
      clearTimeout(timeoutId);

      const adapted = adaptAuthUser(session?.user ?? null);

      if (!adapted) {
        activeUserId = null;
        if (cleanupPresence) {
          cleanupPresence();
          cleanupPresence = null;
        }
        if (presenceTimerId) {
          clearTimeout(presenceTimerId);
          presenceTimerId = null;
        }
        setUser(null);
        cacheAuth(null);
        setUserData(null);
        setIsLoading(false);
        if (profileChannel) {
          supabase.removeChannel(profileChannel);
          profileChannel = null;
        }
        return;
      }

      // Skip tearing down subscriptions/state on token refresh or duplicate init for the same user
      if (activeUserId === adapted.uid && event !== "USER_UPDATED") {
        cacheAuth(adapted);
        setUser((prev) => {
          if (
            prev &&
            prev.id === adapted.id &&
            prev.email === adapted.email &&
            prev.emailVerified === adapted.emailVerified
          ) {
            return prev;
          }
          return adapted;
        });
        return;
      }

      activeUserId = adapted.uid;
      setUser(adapted);
      cacheAuth(adapted);

      if (cleanupPresence) {
        cleanupPresence();
        cleanupPresence = null;
      }

      subscribeProfile(adapted.uid);

      if (presenceTimerId) clearTimeout(presenceTimerId);
      presenceTimerId = setTimeout(() => {
        if (!isMounted) return;
        import("../services/presenceService").then(({ initializePresence }) => {
          if (!isMounted) return;
          cleanupPresence = initializePresence(adapted.uid);
        });
      }, 5000);
    };

    supabase.auth
      .getSession()
      .then(({ data: { session }, error }) => {
        if (!isMounted) return;
        if (error) {
          console.warn("getSession returned error:", error);
          if (hasStoredSupabaseSession()) {
            authResolved = true;
            clearTimeout(timeoutId);
            setIsLoading(false);
            return;
          }
        }
        handleSession(session, "INITIAL_SESSION");
      })
      .catch((err) => {
        console.warn("getSession failed:", err);
        if (!isMounted) return;
        if (hasStoredSupabaseSession()) {
          authResolved = true;
          clearTimeout(timeoutId);
        }
        setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (event === "SIGNED_OUT") {
        handleSession(null, event);
        return;
      }
      handleSession(session, event);
    });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      if (presenceTimerId) clearTimeout(presenceTimerId);
      subscription.unsubscribe();
      if (cleanupPresence) cleanupPresence();
      if (profileChannel) supabase.removeChannel(profileChannel);
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      localStorage.removeItem(CACHE_KEYS.AUTH_USER);
      localStorage.removeItem(CACHE_KEYS.USER_DATA);
    } catch {
      /* ignore */
    }
    setUser(null);
    setUserData(null);

    if (user?.uid) {
      try {
        const { setUserOffline } = await import("../services/presenceService");
        await setUserOffline(user.uid);
      } catch {
        /* non-critical */
      }
    }
    await supabase.auth.signOut();
  }, [user]);

  const deleteAccount = useCallback(async () => {
    if (!user) {
      throw new Error("لا يوجد مستخدم مسجل دخول");
    }

    const userId = user.uid;

    try {
      await supabase.from("services").delete().eq("user_id", userId);
      await supabase
        .from("reviews")
        .delete()
        .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
      await supabase
        .from("orders")
        .delete()
        .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
      await supabase.from("favorites").delete().eq("user_id", userId);
      await supabase.from("user_presence").delete().eq("user_id", userId);

      const { data: chats } = await supabase
        .from("chats")
        .select("id")
        .contains("participants", [userId]);
      if (chats?.length) {
        const ids = chats.map((c) => c.id);
        await supabase.from("messages").delete().in("chat_id", ids);
        await supabase.from("chats").delete().in("id", ids);
      }

      await supabase.from("profiles").delete().eq("id", userId);

      const backendUrl =
        import.meta.env.VITE_BACKEND_URL ||
        import.meta.env.VITE_API_BASE_URL ||
        "https://backend-marketplaces.vercel.app";
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.access_token) {
        try {
          const res = await fetch(`${backendUrl}/api/admin-delete-user`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ userId }),
          });
          if (!res.ok) {
            console.warn("Backend user deletion returned non-ok status:", res.status);
          }
        } catch (fetchErr) {
          console.warn("Backend user deletion network error:", fetchErr);
        }
      }

      await supabase.auth.signOut();
      setUser(null);
      setUserData(null);
    } catch (error) {
      console.error("خطأ في حذف الحساب:", error);
      throw error;
    }
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      userData,
      isLoading,
      logout,
      deleteAccount,
    }),
    [user, userData, isLoading, logout, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
