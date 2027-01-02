import { useEffect, useRef, useState } from "react";
import type { FormEvent, ClipboardEvent, KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, ShieldCheck, Sparkles, Eye, EyeOff, Building2, UserRound } from "lucide-react";
import { supabase } from "./lib/supabase";
import BrandMark from "./BrandMark";
import "./AuthScreen.css";

type Mode = "signin" | "signup" | "verify";
type PendingFlow = "signup" | "signin";

function LoadingCircle() { return <span className="auth-loading-circle" role="status" aria-label="Loading" />; }
function GoogleMark() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.65 5.94c4.47-4.13 7.12-10.2 7.12-17.59Z"/><path fill="#FBBC05" d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.28-3.12.78-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.98-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.44-4.85 2.3-8.25 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}

export default function AuthScreen({ initialMode = "signin", onBackToLanding }: { initialMode?: "signin" | "signup" | "reset"; onBackToLanding?: () => void }) {
  const [mode, setMode] = useState<Mode>(initialMode === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [pendingFlow, setPendingFlow] = useState<PendingFlow>("signin");
  const [busy, setBusy] = useState(false);
  const [busyAction, setBusyAction] = useState<"google" | "send" | "verify" | "resend" | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  const passwordChecks = [
    { label: "At least 10 characters", ok: password.length >= 10 },
    { label: "Uppercase and lowercase letters", ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: "At least one number", ok: /\d/.test(password) },
    { label: "At least one special character", ok: /[^A-Za-z0-9]/.test(password) }
  ];
  const strongPassword = passwordChecks.every(item => item.ok);
  const title = mode === "verify" ? "Verify your email" : mode === "signup" ? "Create your account" : "Welcome back";
  const subtitle = mode === "verify" ? email : mode === "signup" ? "Set up your Averon account and business profile." : "Sign in to your Averon workspace.";
  const switchMode = (next: Mode) => { if (busy) return; setMode(next); setError(""); setMessage(""); setCode(["", "", "", "", "", ""]); };
  const clearNotices = () => { setError(""); setMessage(""); };

  async function requestSignInCode() {
    if (!supabase) { setError("Authentication is not configured."); return; }
    setBusy(true); setBusyAction("send"); clearNotices();
    try {
      const { error: requestError } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } });
      if (requestError) throw requestError;
      setPendingFlow("signin"); setMode("verify"); setResendIn(30); setMessage("A sign-in code is on its way.");
      window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't send your code."); }
    finally { setBusy(false); setBusyAction(null); }
  }

  async function submitSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    if (!strongPassword) { setError("Choose a password that meets every requirement."); return; }
    if (password !== confirmPassword) { setError("Your passwords don't match."); return; }
    setBusy(true); setBusyAction("send"); clearNotices();
    try {
      const { data, error: signupError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            business_name: businessName.trim(),
            business_type: businessType,
            business_description: businessDescription.trim()
          },
          emailRedirectTo: window.location.origin
        }
      });
      if (signupError) throw signupError;
      if (data.session) {
        setMessage("Your account is ready.");
      } else {
        setPendingFlow("signup"); setMode("verify"); setResendIn(30);
        setMessage("Check your inbox for your six-digit verification code.");
        window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't create your account."); }
    finally { setBusy(false); setBusyAction(null); }
  }

  async function resendCode() {
    if (busy || resendIn > 0 || !supabase) return;
    setBusy(true); setBusyAction("resend"); clearNotices();
    try {
      if (pendingFlow === "signup") {
        const { error: resendError } = await supabase.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: window.location.origin } });
        if (resendError) throw resendError;
      } else {
        const { error: resendError } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } });
        if (resendError) throw resendError;
      }
      setResendIn(30); setMessage("A fresh code has been sent.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't resend the code."); }
    finally { setBusy(false); setBusyAction(null); }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    const token = code.join("");
    if (token.length !== 6) return;
    setBusy(true); setBusyAction("verify"); clearNotices();
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token,
        type: pendingFlow === "signup" ? "signup" : "email"
      });
      if (verifyError) throw verifyError;
      setMessage("Email verified. Opening your workspace…");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "That code couldn't be verified. Try again."); }
    finally { setBusy(false); setBusyAction(null); }
  }

  function updateDigit(index: number, value: string) {
    const digits = value.replace(/\D/g, "");
    if (!digits) {
      setCode(previous => previous.map((digit, i) => i === index ? "" : digit));
      return;
    }
    const incoming = digits.slice(-6).split("");
    setCode(previous => {
      const next = [...previous];
      incoming.forEach((digit, offset) => { if (index + offset < 6) next[index + offset] = digit; });
      return next;
    });
    inputRefs.current[Math.min(index + incoming.length, 5)]?.focus();
  }
  function handleCodePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    setCode([...pasted.split(""), ...Array(6 - pasted.length).fill("")]);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  }
  function handleCodeKey(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !code[index] && index > 0) inputRefs.current[index - 1]?.focus();
    if (event.key === "ArrowLeft" && index > 0) inputRefs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) inputRefs.current[index + 1]?.focus();
  }

  async function signInWithGoogle() {
    if (!supabase) { setError("Authentication is not configured."); return; }
    setBusy(true); setBusyAction("google"); clearNotices();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
    if (oauthError) { setError(oauthError.message); setBusy(false); setBusyAction(null); }
  }

  return <main className="auth-page">
    <section className="auth-aside">
      <div className="auth-brand"><BrandMark/><b>averon</b></div>
      <div className="auth-message"><span className="eyebrow"><Sparkles size={14}/> BUSINESS, IN SYNC</span><h1>Make room for<br/><em>better work.</em></h1><p>One calm, connected place to manage customers, jobs, money and the work in between.</p><div className="auth-points"><span><CheckCircle2/> One connected workspace</span><span><CheckCircle2/> Clear view of every operation</span><span><CheckCircle2/> Built to grow with your business</span></div></div>
      <small className="auth-foot">AVERON · EVERY OPERATION. ONE PLATFORM.</small>
    </section>
    <section className="auth-main">
      <div className="auth-card auth-card-wide">
        <button className="auth-back-home" type="button" onClick={onBackToLanding} disabled={busy}><ArrowLeft size={15}/> Back to Averon</button>
        <div className="auth-mobile-brand"><BrandMark/><b>averon</b></div>
        <div className="auth-icon"><ShieldCheck size={22}/></div>
        <h2>{title}</h2>
        <p className="auth-subtitle">{mode === "verify" ? <>Enter the six-digit code sent to <strong>{email}</strong>.</> : subtitle}</p>
        {!supabase && <div className="auth-warning">Authentication is not configured. Please contact the workspace administrator.</div>}

        {mode === "signup" && <>
          <button className="auth-google auth-signup-google" type="button" onClick={signInWithGoogle} disabled={busy || !supabase}>{busyAction === "google" ? <LoadingCircle/> : <GoogleMark/>}<span>Continue with Google</span></button>
          <div className="auth-divider"><span>or create account with email</span></div>
          <form onSubmit={submitSignup} className="auth-form-grid">
          <label className="field"><span>Full name</span><div><UserRound size={16}/><input value={fullName} onChange={event => setFullName(event.target.value)} autoComplete="name" placeholder="Your full name" required maxLength={100} disabled={busy}/></div></label>
          <label className="field"><span>Email address</span><div><Mail size={16}/><input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" placeholder="you@company.com" required disabled={busy}/></div></label>
          <label className="field"><span>Business name</span><div><Building2 size={16}/><input value={businessName} onChange={event => setBusinessName(event.target.value)} placeholder="Your business name" required minLength={2} maxLength={120} disabled={busy}/></div></label>
          <label className="field"><span>Business type</span><div><select value={businessType} onChange={event => setBusinessType(event.target.value)} required disabled={busy}><option value="">Choose your industry</option><option>Professional services</option><option>Retail & commerce</option><option>Creative & media</option><option>Construction & trades</option><option>Hospitality & food</option><option>Health & wellness</option><option>Education</option><option>Technology</option><option>Logistics</option><option>Other</option></select></div></label>
          <label className="field auth-field-full"><span>What does your business do? <small>Optional</small></span><textarea value={businessDescription} onChange={event => setBusinessDescription(event.target.value)} placeholder="A short description of your products or services…" rows={3} maxLength={500} disabled={busy}/></label>
          <label className="field"><span>Password</span><div><input type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" placeholder="Create a strong password" required disabled={busy}/><button type="button" className="auth-eye" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>
          <label className="field"><span>Confirm password</span><div><input type={showConfirm ? "text" : "password"} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Enter password again" required disabled={busy}/><button type="button" className="auth-eye" onClick={() => setShowConfirm(value => !value)} aria-label={showConfirm ? "Hide password" : "Show password"}>{showConfirm ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>
          <div className="password-rules auth-field-full">
            <div className="password-rules-title">Password strength <b className={strongPassword ? "is-strong" : ""}>{strongPassword ? "Strong" : "Requirements"}</b></div>
            <div className="password-rules-grid">{passwordChecks.map(check => <span key={check.label} className={check.ok ? "rule-ok" : ""}><i>{check.ok ? "✓" : "·"}</i>{check.label}</span>)}</div>
            {confirmPassword && <small className={password === confirmPassword ? "match-ok" : "match-error"}>{password === confirmPassword ? "Passwords match" : "Passwords don't match"}</small>}
          </div>
          {error && <div className="auth-error auth-field-full" role="alert">{error}</div>}
          <button className="auth-submit auth-field-full" type="submit" disabled={busy || !supabase || !fullName.trim() || !email.trim() || businessName.trim().length < 2 || !businessType || !strongPassword || password !== confirmPassword}>{busyAction === "send" ? <><LoadingCircle/> Creating account…</> : <>Create account <ArrowRight size={17}/></>}</button>
          <div className="auth-switch auth-field-full">Already have an account? <button type="button" disabled={busy} onClick={() => switchMode("signin")}>Sign in</button></div>
          </form>
        </>}

        {mode === "signin" && <>
          <button className="auth-google" type="button" onClick={signInWithGoogle} disabled={busy || !supabase}>{busyAction === "google" ? <LoadingCircle/> : <GoogleMark/>}<span>Continue with Google</span></button>
          <div className="auth-divider"><span>or sign in with email</span></div>
          <form onSubmit={event => { event.preventDefault(); void requestSignInCode(); }}>
            <label className="field"><span>Email address</span><div><Mail size={17}/><input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@company.com" required disabled={busy}/></div></label>
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" disabled={busy || !supabase || !email.trim()}>{busyAction === "send" ? <><LoadingCircle/> Sending code…</> : <>Send sign-in code <ArrowRight size={17}/></>}</button>
          </form>
          <div className="auth-switch">New to Averon? <button type="button" disabled={busy} onClick={() => switchMode("signup")}>Create an account</button></div>
        </>}

        {mode === "verify" && <form onSubmit={verifyCode} className="otp-form">
          <div className="otp-inputs" role="group" aria-label="Six digit verification code">
            {code.map((digit, index) => <input key={index} ref={element => { inputRefs.current[index] = element; }} aria-label={`Digit ${index + 1}`} inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} pattern="[0-9]*" maxLength={1} value={digit} onChange={event => updateDigit(index, event.target.value)} onKeyDown={event => handleCodeKey(index, event)} onPaste={handleCodePaste} disabled={busy}/>)}
          </div>
          {error && <div className="auth-error" role="alert">{error}</div>}
          {message && <div className="auth-success" role="status">{message}</div>}
          <button className="auth-submit" disabled={busy || code.join("").length !== 6}>{busyAction === "verify" ? <><LoadingCircle/> Verifying…</> : <>Verify email <ArrowRight size={17}/></>}</button>
          <div className="otp-actions"><button type="button" disabled={busy} onClick={() => { setCode(["","","","","",""]); setMode(pendingFlow === "signup" ? "signup" : "signin"); clearNotices(); }}>Change details</button><button type="button" disabled={busy || resendIn > 0} onClick={() => void resendCode()}>{busyAction === "resend" ? "Sending…" : resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}</button></div>
        </form>}
      </div>
      <div className="auth-bottom">A clearer way to run your business.</div>
    </section>
  </main>;
}
