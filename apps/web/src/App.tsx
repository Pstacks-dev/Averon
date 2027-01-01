import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Dashboard from "./Dashboard";
import AuthScreen from "./AuthScreen";
import LandingPage from "./LandingPage";
import BrandMark from "./BrandMark";
import WorkspaceGate from "./WorkspaceGate";
import { supabase } from "./lib/supabase";

type AuthMode = "signin" | "signup";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetMode, setResetMode] = useState(false);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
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

  if (loading) return <main className="av-skeleton-screen" aria-label="Loading Averon" aria-busy="true"><header className="av-skeleton-nav"><span className="av-skeleton-logo"><i/><b/></span><span className="av-skeleton-navlinks"><i/><i/><i/></span><i className="av-skeleton-pill"/></header><section className="av-skeleton-hero"><div className="av-skeleton-copy"><i className="av-skeleton-line short"/><i className="av-skeleton-title"/><i className="av-skeleton-title medium"/><i className="av-skeleton-line long"/><i className="av-skeleton-line"/><i className="av-skeleton-button"/></div><div className="av-skeleton-product"><div className="av-skeleton-sidebar"><i/><i/><i/><i/><i/><i/></div><div className="av-skeleton-content"><i className="av-skeleton-line short"/><i className="av-skeleton-title small"/><div className="av-skeleton-stats"><i/><i/><i/></div><div className="av-skeleton-table"><i/><i/><i/><i/></div></div></div></section><section className="av-skeleton-lower"><i/><i/><i/><i/></section></main>;
  if (session && resetMode) return <AuthScreen initialMode="reset" onBackToLanding={goHome} />;
  if (session && !organizationId) return <WorkspaceGate userId={session.user.id} onReady={(id) => { setOrganizationId(id); window.history.replaceState({}, document.title, `/workspace/${id}`); }} />;
  if (session) return <Dashboard email={session.user.email ?? "Averon user"} organizationId={organizationId} onSignOut={async () => { setOrganizationId(null); await supabase?.auth.signOut(); goHome(); }} />;
  if (!authMode) return <LandingPage onGetStarted={() => openAuth("signup")} onSignIn={() => openAuth("signin")} />;
  return <AuthScreen initialMode={authMode} onBackToLanding={goHome} />;
}
