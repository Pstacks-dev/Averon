import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Dashboard from "./Dashboard";
import AuthScreen from "./AuthScreen";
import LandingPage from "./LandingPage";
import BrandMark from "./BrandMark";
import { supabase } from "./lib/supabase";

type AuthMode = "signin" | "signup";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetMode, setResetMode] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode | null>(() => {
    const path = window.location.pathname;
    return path === "/signup" ? "signup" : path === "/login" ? "signin" : null;
  });

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }
    let active = true;
    const boot = async () => {
      try {
        const url = new URL(window.location.href);
        if (url.hash.includes("type=recovery") && active) setResetMode(true);
        const code = url.searchParams.get("code");
        if (code) {
          const { error } = await client.auth.exchangeCodeForSession(code);
          if (error) throw error;
          url.searchParams.delete("code");
          window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
        }
        const tokenHash = url.searchParams.get("token_hash");
        const type = url.searchParams.get("type");
        if (tokenHash && type === "email") {
          const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
          if (error) throw error;
          window.history.replaceState({}, document.title, "/");
        }
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        if (active) setSession(data.session);
      } catch (error) {
        console.error("Averon auth callback failed", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    void boot();
    const { data: { subscription } } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setResetMode(true);
      if (event === "USER_UPDATED" || event === "SIGNED_OUT") setResetMode(false);
    });
    const onPopState = () => {
      const path = window.location.pathname;
      setAuthMode(path === "/signup" ? "signup" : path === "/login" ? "signin" : null);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  const openAuth = (mode: AuthMode) => {
    window.history.pushState({}, "", mode === "signup" ? "/signup" : "/login");
    setAuthMode(mode);
  };
  const goHome = () => {
    window.history.pushState({}, "", "/");
    setAuthMode(null);
  };

  if (loading) return <div className="auth-loading"><BrandMark /><p>Loading your secure workspace…</p></div>;
  if (session && resetMode) return <AuthScreen initialMode="reset" onBackToLanding={goHome} />;
  if (session) return <Dashboard email={session.user.email ?? "Averon user"} onSignOut={async () => { await supabase?.auth.signOut(); goHome(); }} />;
  if (!authMode) return <LandingPage onGetStarted={() => openAuth("signup")} onSignIn={() => openAuth("signin")} />;
  return <AuthScreen initialMode={authMode} onBackToLanding={goHome} />;
}
