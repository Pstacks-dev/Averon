import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { supabase } from "./lib/supabase";
import BrandMark from "./BrandMark";

type Mode = "signin" | "signup" | "forgot" | "reset" | "otp";
export default function AuthScreen({ initialMode = "signin", onBackToLanding }: { initialMode?: Mode; onBackToLanding?: () => void }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const title = mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : mode === "reset" ? "Choose a new password" : mode === "otp" ? "Sign in with email" : "Welcome back";
  const subtitle = mode === "signup" ? "Start bringing your business operations together." : mode === "forgot" ? "We'll email you a secure link to reset your password." : mode === "reset" ? "Use a new password for your Averon account." : mode === "otp" ? "We'll send a secure sign-in link to your email address." : "Sign in to continue to your workspace.";
  const switchMode = (next: Mode) => { setMode(next); setError(""); setMessage(""); setPassword(""); };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) { setError("Authentication is not configured. Add your Supabase project URL and publishable key."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "signup") {
        if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim() }, emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setMessage("Account created. Check your inbox for the confirmation email, then return here to sign in.");
        else setMessage("Your account is ready.");
      } else if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
        if (error) throw error;
        setMessage("If an account exists for that address, a password reset link is on its way.");
      } else if (mode === "reset") {
        if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMessage("Password updated. You can continue to your workspace.");
        setMode("signin"); setPassword("");
      } else if (mode === "otp") {
        const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false, emailRedirectTo: window.location.origin } });
        if (error) throw error;
        setMessage("Your secure sign-in link has been sent. Open the email on this device to continue to Averon.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }
  return <main className="auth-page">
    <section className="auth-aside"><div className="auth-brand"><BrandMark /><b>averon</b></div><div className="auth-message"><span className="eyebrow"><Sparkles size={14}/> BUSINESS, IN SYNC</span><h1>Make room for<br/><em>better work.</em></h1><p>One calm, connected place to manage customers, jobs, money and the work in between.</p><div className="auth-points"><span><CheckCircle2/> One connected workspace</span><span><CheckCircle2/> Clear view of every operation</span><span><CheckCircle2/> Built to grow with your business</span></div></div><small className="auth-foot">AVERON · EVERY OPERATION. ONE PLATFORM.</small></section>
    <section className="auth-main"><div className="auth-card"><button className="auth-back-home" type="button" onClick={onBackToLanding}><ArrowLeft size={15}/> Back to Averon</button><div className="auth-mobile-brand"><BrandMark /><b>averon</b></div><div className="auth-icon"><ShieldCheck size={22}/></div><h2>{title}</h2><p className="auth-subtitle">{subtitle}</p>
      {!supabase && <div className="auth-warning">Supabase connection details are missing. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.</div>}
      {mode !== "otp" && mode !== "forgot" && mode !== "reset" && <div className="auth-divider"><span>or use a passwordless link</span></div>}
      <form onSubmit={submit}>
        {mode === "signup" && <label className="field"><span>Full name</span><div><input autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name" required minLength={2}/></div></label>}
        {mode !== "reset" && <label className="field"><span>Email address</span><div><Mail size={17}/><input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" required/></div></label>}
        {(mode === "signin" || mode === "signup" || mode === "reset") && <label className="field"><span>Password</span><div><LockKeyhole size={17}/><input type="password" autoComplete={mode==="signin"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==="signin"?"Enter your password":"At least 8 characters"} required minLength={8}/></div></label>}
        {mode === "signin" && <button type="button" className="text-action forgot" onClick={()=>switchMode("forgot")}>Forgot password?</button>}
        {error && <div className="auth-error" role="alert">{error}</div>}{message && <div className="auth-success" role="status">{message}</div>}
        <button className="auth-submit" disabled={busy || !supabase}>{busy?<span className="auth-button-loading" aria-label="Processing"><i/><i/><i/></span>:mode==="signin"?"Sign in":mode==="signup"?"Create account":mode==="forgot"?"Send reset link":mode==="reset"?"Update password":mode==="otp"?"Email me a sign-in link":"Continue"}{!busy&&<ArrowRight size={17}/>}</button>
      </form>
      {mode === "signin" && <button className="passwordless-link" type="button" onClick={()=>switchMode("otp")}>Sign in with an email link instead</button>}
      <div className="auth-switch">{mode==="signin"?"New to Averon?":mode==="signup"?"Already have an account?":mode==="forgot"||mode==="reset"||mode==="otp"?"Want to use your password?":""} {mode==="signin"?<button onClick={()=>switchMode("signup")}>Create an account</button>:mode==="signup"||mode==="forgot"||mode==="reset"||mode==="otp"?<button onClick={()=>switchMode("signin")}>Sign in</button>:null}</div>
      {(mode==="forgot"||mode==="reset") && <button className="back-link" onClick={()=>switchMode("signin")}><ArrowLeft size={14}/> Back to sign in</button>}
      <div className="auth-security"><LockKeyhole size={13}/> Secure authentication powered by Supabase</div>
    </div><div className="auth-bottom">By continuing, you agree to use Averon responsibly and keep your sign-in details private.</div></section>
  </main>;
}
