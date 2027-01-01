import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { supabase } from "./lib/supabase";
import BrandMark from "./BrandMark";

type Mode = "signin" | "signup" | "verify";
export default function AuthScreen({ initialMode = "signin", onBackToLanding }: { initialMode?: "signin" | "signup"; onBackToLanding?: () => void }) {
  const [mode, setMode] = useState<Mode>(initialMode === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const title = mode === "verify" ? "Enter your verification code" : mode === "signup" ? "Create your account" : "Welcome to Averon";
  const subtitle = mode === "verify" ? `Enter the 6-digit code sent to ${email}.` : mode === "signup" ? "Create your workspace account with a one-time email code." : "Sign in securely with an email code or your Google account.";
  const switchMode = (next: Mode) => { setMode(next); setError(""); setMessage(""); setCode(""); };
  async function sendCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) { setError("Authentication is not configured. Add your Supabase project URL and publishable key."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
      if (error) throw error;
      setMode("verify");
      setMessage("A one-time code has been sent. Check your inbox and enter it below.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't send the code. Please try again.");
    } finally { setBusy(false); }
  }
  async function verifyCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
      if (error) throw error;
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code couldn't be verified. Request a new one and try again.");
    } finally { setBusy(false); }
  }
  async function signInWithGoogle() {
    if (!supabase) { setError("Authentication is not configured. Add your Supabase project URL and publishable key."); return; }
    setBusy(true); setError(""); setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
    if (error) { setError(error.message); setBusy(false); }
  }
  return <main className="auth-page">
    <section className="auth-aside"><div className="auth-brand"><BrandMark /><b>averon</b></div><div className="auth-message"><span className="eyebrow"><Sparkles size={14}/> BUSINESS, IN SYNC</span><h1>Make room for<br/><em>better work.</em></h1><p>One calm, connected place to manage customers, jobs, money and the work in between.</p><div className="auth-points"><span><CheckCircle2/> One connected workspace</span><span><CheckCircle2/> Clear view of every operation</span><span><CheckCircle2/> Built to grow with your business</span></div></div><small className="auth-foot">AVERON · EVERY OPERATION. ONE PLATFORM.</small></section>
    <section className="auth-main"><div className="auth-card"><button className="auth-back-home" type="button" onClick={onBackToLanding}><ArrowLeft size={15}/> Back to Averon</button><div className="auth-mobile-brand"><BrandMark /><b>averon</b></div><div className="auth-icon"><ShieldCheck size={22}/></div><h2>{title}</h2><p className="auth-subtitle">{subtitle}</p>
      {!supabase && <div className="auth-warning">Supabase connection details are missing. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.</div>}
      {mode !== "verify" ? <>
        <button className="auth-submit" type="button" onClick={signInWithGoogle} disabled={busy || !supabase}>Continue with Google <ArrowRight size={17}/></button>
        <div className="auth-divider"><span>or continue with email</span></div>
        <form onSubmit={sendCode}>
          <label className="field"><span>Email address</span><div><Mail size={17}/><input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" required/></div></label>
          {error && <div className="auth-error" role="alert">{error}</div>}{message && <div className="auth-success" role="status">{message}</div>}
          <button className="auth-submit" disabled={busy || !supabase}>{busy?<span className="auth-button-loading" aria-label="Processing"><i/><i/><i/></span>:"Send one-time code"}{!busy&&<ArrowRight size={17}/>}</button>
        </form>
        <div className="auth-switch">{mode === "signin" ? "New to Averon?" : "Already have an account?"} <button onClick={()=>switchMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Create an account" : "Sign in"}</button></div>
      </> : <form onSubmit={verifyCode}>
        <label className="field"><span>6-digit code</span><div><input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\\D/g, "").slice(0,6))} placeholder="000000" required minLength={6} maxLength={6}/></div></label>
        {error && <div className="auth-error" role="alert">{error}</div>}{message && <div className="auth-success" role="status">{message}</div>}
        <button className="auth-submit" disabled={busy || code.length !== 6}>{busy?<span className="auth-button-loading" aria-label="Verifying"><i/><i/><i/></span>:"Verify and continue"}{!busy&&<ArrowRight size={17}/>}</button>
        <button type="button" className="passwordless-link" onClick={()=>switchMode("signin")}>Use a different email</button>
        <button type="button" className="passwordless-link" disabled={busy} onClick={()=>void sendCode(new Event("submit") as unknown as FormEvent<HTMLFormElement>)}>Resend code</button>
      </form>}
      <div className="auth-security"><ShieldCheck size={13}/> Secure authentication powered by Supabase</div>
    </div><div className="auth-bottom">By continuing, you agree to use Averon responsibly and keep your sign-in details private.</div></section>
  </main>;
}
