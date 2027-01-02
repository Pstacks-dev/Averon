import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Dashboard from "./Dashboard";
import AuthScreen from "./AuthScreen";
import LandingPage from "./LandingPage";
import WorkspaceGate from "./WorkspaceGate";
import { supabase } from "./lib/supabase";

type AuthMode = "signin" | "signup";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetMode, setResetMode] = useState(false);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [inviteToken, setInviteToken] = useState(() => new URL(window.location.href).searchParams.get("invite"));
  const [inviteStatus, setInviteStatus] = useState<"idle" | "accepting" | "error">("idle");
  const [inviteError, setInviteError] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode | null>(() => {
    const path = window.location.pathname;
    return path === "/signup" ? "signup" : path === "/login" ? "signin" : null;
  });

  useEffect(() => {
    const client = supabase;
    if (!client) { setLoading(false); return; }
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
      setInviteToken(new URL(window.location.href).searchParams.get("invite"));
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  useEffect(() => {
    if (!session || !inviteToken || !supabase || inviteStatus === "accepting") return;
    let active = true;
    setInviteStatus("accepting");
    setInviteError("");
    void supabase.rpc("accept_org_invitation", { invite_token: inviteToken }).then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setInviteError(error.message);
        setInviteStatus("error");
      } else {
        setOrganizationId(data as string);
        setInviteToken(null);
        setInviteStatus("idle");
        const url = new URL(window.location.href);
        url.searchParams.delete("invite");
        window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
      }
    });
    return () => { active = false; };
  }, [session, inviteToken, inviteStatus]);

  const inviteQuery = inviteToken ? `?invite=${encodeURIComponent(inviteToken)}` : "";
  const openAuth = (mode: AuthMode) => {
    window.history.pushState({}, "", (mode === "signup" ? "/signup" : "/login") + inviteQuery);
    setAuthMode(mode);
  };
  const goHome = () => {
    window.history.pushState({}, "", "/" + inviteQuery);
    setAuthMode(null);
  };

  if (loading || inviteStatus === "accepting") return <main className="av-skeleton-screen" aria-label="Loading Averon" aria-busy="true"><header className="av-skeleton-nav"><span className="av-skeleton-logo"><i/><b/></span><i className="av-skeleton-pill"/></header><section className="av-skeleton-hero"><div className="av-skeleton-copy"><i className="av-skeleton-line short"/><i className="av-skeleton-title"/><i className="av-skeleton-line long"/><i className="av-skeleton-button"/></div><div className="av-skeleton-product"><div className="av-skeleton-sidebar"><i/><i/><i/><i/></div><div className="av-skeleton-content"><i className="av-skeleton-line short"/><i className="av-skeleton-title small"/><div className="av-skeleton-stats"><i/><i/><i/></div><div className="av-skeleton-table"><i/><i/><i/></div></div></div></section></main>;
  if (inviteStatus === "error") return <main className="workspace-gate"><section className="workspace-gate-card"><span className="workspace-gate-kicker">WORKSPACE INVITATION</span><h1>We couldn't accept this invite.</h1><div className="workspace-gate-error" role="alert">{inviteError}</div><p>Check that you're signed in with the email address the invitation was created for, and that the link has not expired or been revoked.</p><button type="button" onClick={async () => { await supabase?.auth.signOut(); setSession(null); setInviteStatus("idle"); }}>Sign out and switch account</button></section></main>;
  if (session && resetMode) return <AuthScreen initialMode="reset" onBackToLanding={goHome} />;
  if (session && organizationId) return <Dashboard email={session.user.email ?? "Averon user"} organizationId={organizationId} onSignOut={async () => { setOrganizationId(null); await supabase?.auth.signOut(); goHome(); }} />;
  if (session) return <WorkspaceGate userId={session.user.id} onReady={(id) => { setOrganizationId(id); window.history.replaceState({}, document.title, `/workspace/${id}`); }} />;
  if (!authMode) return <LandingPage onGetStarted={() => openAuth("signup")} onSignIn={() => openAuth("signin")} />;
  return <AuthScreen initialMode={authMode} onBackToLanding={goHome} />;
}
