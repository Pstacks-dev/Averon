import { ArrowRight, ArrowUpRight, Check, Menu, X, CalendarDays, FileText, CreditCard, Package, BriefcaseBusiness, ShieldCheck, Users, Activity } from "lucide-react";
import { useState } from "react";
import BrandMark from "./BrandMark";

const modules = [
  { number: "01", title: "Appointments", text: "Every booking, request and schedule in its place.", icon: CalendarDays },
  { number: "02", title: "Quotations", text: "Turn conversations into clear scopes and estimates.", icon: FileText },
  { number: "03", title: "Payments", text: "See what has landed, what is due and what comes next.", icon: CreditCard },
  { number: "04", title: "Inventory", text: "Keep materials and availability in view before work begins.", icon: Package },
  { number: "05", title: "Job management", text: "Move each commitment from accepted quote to delivery.", icon: BriefcaseBusiness },
  { number: "06", title: "Client approvals", text: "Share deliverables and keep decisions attached to the work.", icon: ShieldCheck },
  { number: "07", title: "Customer intelligence", text: "Keep the history, context and next conversation together.", icon: Users },
];

export default function LandingPage({ onGetStarted, onSignIn }: { onGetStarted: () => void; onSignIn: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <main className="landing landing-v2" id="top">
    <header className="landing-nav">
      <a className="landing-brand" href="#top" aria-label="Averon home"><BrandMark/><b>averon<span>®</span></b></a>
      <nav className={menuOpen ? "landing-links open" : "landing-links"}>
        <a href="#platform" onClick={() => setMenuOpen(false)}>Platform</a><a href="#workflow" onClick={() => setMenuOpen(false)}>How it works</a><a href="#about" onClick={() => setMenuOpen(false)}>Our approach</a>
        <button className="mobile-nav-cta" onClick={onGetStarted}>Open your workspace <ArrowUpRight size={15}/></button>
      </nav>
      <div className="landing-actions"><button className="nav-signin" onClick={onSignIn}>Sign in</button><button className="nav-cta" onClick={onGetStarted}>Get started <ArrowUpRight size={15}/></button></div>
      <button className="menu-toggle" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
    </header>

    <section className="hero-v2">
      <div className="hero-grain"/>
      <div className="hero-v2-copy">
        <div className="hero-kicker"><span/> THE BUSINESS OPERATING SPACE</div>
        <h1>Good business<br/>is <em>connected.</em></h1>
        <p>Customers, money, schedules and delivery should never feel like separate businesses. Bring the moving parts together — and keep the whole picture in view.</p>
        <div className="hero-actions"><button className="hero-primary" onClick={onGetStarted}>Build your workspace <ArrowRight size={17}/></button><a className="hero-secondary" href="#platform">Explore Averon <ArrowUpRight size={16}/></a></div>
        <div className="hero-proof"><span className="proof-mark"><Check size={13}/></span><span>One connected flow, from first enquiry to finished work.</span></div>
      </div>
      <div className="hero-v2-art" aria-label="Illustration of connected business operations">
        <div className="hero-coordinate">AV / 001 — OPERATIONS, IN MOTION</div>
        <div className="hero-ring ring-a"/><div className="hero-ring ring-b"/>
        <div className="ops-board">
          <div className="ops-board-top"><span className="ops-live"><i/> WORKSPACE PREVIEW</span><span>OVERVIEW <ArrowUpRight size={12}/></span></div>
          <div className="ops-board-title"><div><small>MONDAY, 09:41</small><h3>The work, at a glance.</h3></div><BrandMark/></div>
          <div className="ops-summary">
            <div><span>Customers</span><b>01</b><small>One shared record</small></div>
            <div><span>Work in progress</span><b>02</b><small>Connected stages</small></div>
            <div><span>Next action</span><b>03</b><small>Always in context</small></div>
          </div>
          <div className="ops-flow-label"><span>THE CUSTOMER JOURNEY</span><span>01 — 04</span></div>
          <div className="ops-flow">
            <div className="ops-node active"><span>01</span><b>Request</b><small>Captured</small></div><div className="ops-connector"/>
            <div className="ops-node"><span>02</span><b>Quote</b><small>Prepared</small></div><div className="ops-connector"/>
            <div className="ops-node"><span>03</span><b>Deliver</b><small>In motion</small></div><div className="ops-connector"/>
            <div className="ops-node"><span>04</span><b>Retain</b><small>Connected</small></div>
          </div>
          <div className="ops-board-foot"><span><Activity size={14}/> CONTEXT CARRIES FORWARD</span><span>AVERON / SYSTEM</span></div>
        </div>
        <div className="hero-stamp"><span>ONE</span><b>connected<br/>business</b><i>↗</i></div>
        <div className="hero-side-note">LESS ADMINISTRATION<br/>MORE MOMENTUM</div>
      </div>
      <div className="hero-bottomline"><span>DESIGNED FOR THE WAY WORK ACTUALLY HAPPENS</span><span>01 / 07 — ONE PLATFORM, MANY MOVING PARTS</span></div>
    </section>

    <section className="manifesto-strip"><span className="manifesto-index">A / THE IDEA</span><p>One customer. One clear history. <em>Every next step connected.</em></p><span className="manifesto-arrow">↓</span></section>

    <section className="landing-section platform-v2" id="platform">
      <div className="section-heading-v2"><div><span className="section-kicker">THE PLATFORM / 01—07</span><h2>Everything has<br/>a place. <em>Nothing<br/>loses its thread.</em></h2></div><div className="section-intro-v2"><span className="section-index">BUILT TO WORK AS ONE</span><p>Averon connects the everyday systems behind a business. Start with what you need, then bring more of your operation into the same picture.</p><a href="#workflow">See how the pieces connect <ArrowUpRight size={15}/></a></div></div>
      <div className="module-grid-v2">{modules.map((item, index) => { const Icon = item.icon; return <article className={index === 0 ? "module-card-v2 module-featured" : "module-card-v2"} key={item.number}><div className="module-card-top"><span>{item.number} / MODULE</span><Icon size={19}/></div><h3>{item.title}</h3><p>{item.text}</p><div className="module-card-bottom"><span>PART OF THE WHOLE</span><ArrowUpRight size={16}/></div></article>; })}</div>
    </section>

    <section className="workflow-v2" id="workflow"><div className="workflow-v2-left"><span className="section-kicker">THE CONNECTIVE TISSUE / 02</span><h2>From first hello<br/>to <em>work well done.</em></h2><p>A request becomes a quote. A quote becomes a job. The customer context travels with it, so your team can move forward without starting from zero.</p><button className="hero-primary" onClick={onGetStarted}>Start with the essentials <ArrowRight size={16}/></button><div className="workflow-aside-note">A BETTER VIEW OF THE WHOLE.<br/>A CLEARER NEXT STEP.</div></div><div className="workflow-v2-list">{[["01","Capture","A request arrives. The customer story begins."],["02","Agree","Scope, quotation and payment stay connected."],["03","Deliver","Jobs, materials and approvals move together."],["04","Continue","Feedback and follow-up keep the relationship alive."]].map(([n,t,d])=><div className="workflow-v2-row" key={n}><span>{n}</span><div><b>{t}</b><small>{d}</small></div><ArrowUpRight size={17}/></div>)}</div></section>

    <section className="about-v2" id="about"><div className="about-v2-mark"><BrandMark/><span>AV / PRINCIPLE 001</span></div><div className="about-v2-copy"><span className="section-kicker">A MORE HUMAN WAY TO OPERATE</span><h2>Less chasing.<br/><em>More knowing.</em></h2><p>Averon is being built around a simple belief: running a business should feel like moving work forward, not keeping disconnected tools in sync.</p><button className="about-link" onClick={onGetStarted}>Make room for better work <ArrowRight size={16}/></button></div></section>

    <section className="closing-v2"><div className="closing-orbit"/><span className="section-kicker">YOUR BUSINESS, IN ONE PICTURE</span><h2>Bring it<br/><em>together.</em></h2><p>Start with a clearer workspace. Build from there.</p><button className="closing-button" onClick={onGetStarted}>Get started with Averon <ArrowUpRight size={17}/></button><span className="closing-code">AV / EVERY OPERATION. ONE PLATFORM.</span></section>
    <footer className="landing-footer landing-footer-v2"><a className="landing-brand" href="#top"><BrandMark/><b>averon<span>®</span></b></a><span>Every operation. One platform.</span><button onClick={onSignIn}>Sign in <ArrowUpRight size={14}/></button><small>© {new Date().getFullYear()} Averon. All rights reserved.</small></footer>
  </main>;
}
