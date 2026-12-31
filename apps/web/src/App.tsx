import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Dashboard from "./Dashboard";
import AuthScreen from "./AuthScreen";
import { supabase } from "./lib/supabase";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetMode, setResetMode] = useState(false);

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
        if (url.hash.includes("type=recovery") && active) {
          setResetMode(true);
        }

        const code = url.searchParams.get("code");
        if (code) {
          const { error } = await client.auth.exchangeCodeForSession(code);
          if (error) throw error;

          url.searchParams.delete("code");
          window.history.replaceState(
            {},
            document.title,
            url.pathname + url.search + url.hash
          );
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

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setResetMode(true);
      if (event === "USER_UPDATED" || event === "SIGNED_OUT") {
        setResetMode(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="auth-loading">
        <span className="brandmark">A</span>
        <p>Loading your secure workspace…</p>
      </div>
    );
  }

  if (!session) return <AuthScreen initialMode="signin" />;
  if (resetMode) return <AuthScreen initialMode="reset" />;

  return (
    <Dashboard
      email={session.user.email ?? "Averon user"}
      onSignOut={async () => {
        await supabase?.auth.signOut();
      }}
    />
  );
}
