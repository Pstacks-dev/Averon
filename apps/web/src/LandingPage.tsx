import { ArrowRight, ArrowUpRight, Menu, X, CalendarDays, FileText, CreditCard, Package, BriefcaseBusiness, ShieldCheck, Users } from "lucide-react";
import { useState } from "react";
import BrandMark from "./BrandMark";

const modules = [
  { number: "01", title: "Appointments", text: "Keep enquiries, bookings and schedules in one place.", icon: CalendarDays },
  { number: "02", title: "Quotations", text: "Set out the work, agree the scope and record the price.", icon: FileText },
  { number: "03", title: "Payments", text: "Keep payment records alongside the work they belong to.", icon: CreditCard },
  { number: "04", title: "Inventory", text: "Know what materials and items are available.", icon: Package },
  { number: "05", title: "Job management", text: "Track accepted work through to completion.", icon: BriefcaseBusiness },
  { number: "06", title: "Client approvals", text: "Keep deliverables and client decisions together.", icon: ShieldCheck },
  { number: "07", title: "Customer records", text: "Keep useful customer details and history close at hand.", icon: Users },
];

const stages = [
  ["01", "A request comes in", "Capture what the customer needs."],
  ["02", "The work is agreed", "Prepare a quotation and record the decision."],
  ["03", "The job moves forward", "Keep payment, materials and delivery in view."],
  ["04", "The relationship continues", "Save the outcome and the next conversation."],
];

export default function LandingPage({ onGetStarted, onSignIn }: { onGetStarted: () => void; onSignIn: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <main className="landing av-home" id="top">
    <header className="av-nav">
      <a className="av-brand" href="#top" aria-label="Averon home"><BrandMark/><span>averon<sup>®</sup></span></a>
      <nav className={menuOpen ? "av-nav-links is-open" : "av-nav-links"}>
        <a href="#platform" onClick={() => setMenuOpen(false)}>Platform</a>
        <a href="#how" onClick={() => setMenuOpen(false)}>How it works</a>
        <a href="#principles" onClick={() => setMenuOpen(false)}>Why Averon</a>
        <button className="av-mobile-start" onClick={onGetStarted}>Open your workspace <ArrowUpRight size={15}/></button>
      </nav>
      <div className="av-nav-actions"><button className="av-signin" onClick={onSignIn}>Sign in</button><button className="av-start" onClick={onGetStarted}>Get started <ArrowUpRight size={15}/></button></div>
      <button className="av-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
    </header>

    <section className="av-hero">
      <div className="av-hero-copy">
        <span className="av-eyebrow"><i/> BUSINESS OPERATIONS, WITHOUT THE FRAGMENTATION</span>
        <h1>Keep the work<br/>moving. <em>Keep it<br/>all connected.</em></h1>
        <p>Customer requests, quotations, payments, stock and jobs belong to the same story. Averon brings those everyday parts of running a service business into one workspace.</p>
        <div className="av-hero-actions"><button onClick={onGetStarted}>Open your workspace <ArrowRight size={17}/></button><a href="#platform">See what’s inside <ArrowUpRight size={16}/></a></div>
        <div className="av-hero-note"><span>01</span><p>One customer record. A clearer view of every next step.</p></div>
      </div>
      <div className="av-hero-visual" aria-label="Illustration of a connected customer workflow">
        <div className="av-visual-head"><span>THE WORK, CONNECTED</span><span>AV / 01</span></div>
        <div className="av-paper">
          <div className="av-paper-top"><span>FROM ENQUIRY TO DELIVERY</span><BrandMark/></div>
          <div className="av-paper-title">A job has a story.</div>
          <p className="av-paper-desc">Keep the details with the work as it moves forward.</p>
          <div className="av-timeline">{stages.map(([n, title, desc], i) => <div className="av-timeline-row" key={n}><span className={i === 0 ? "av-step-no current" : "av-step-no"}>{n}</span><div><b>{title}</b><small>{desc}</small></div><span className="av-step-line"/></div>)}</div>
          <div className="av-paper-foot"><span>ONE CONTINUOUS CUSTOMER JOURNEY</span><span>AVERON</span></div>
        </div>
        <div className="av-visual-caption">A BETTER HANDLE ON THE DETAILS.</div>
      </div>
      <div className="av-hero-bottom"><span>MADE FOR THE DAY-TO-DAY OF RUNNING A BUSINESS</span><span>APPOINTMENTS / QUOTES / PAYMENTS / JOBS</span></div>
    </section>

    <section className="av-statement"><span>THE IDEA</span><p>Less time joining the dots.<br/><em>More time doing the work.</em></p><span className="av-statement-mark">A.</span></section>

    <section className="av-platform" id="platform">
      <div className="av-section-top"><div><span className="av-eyebrow">THE PLATFORM / 07 AREAS</span><h2>All the moving parts.<br/><em>One place to manage them.</em></h2></div><p>Averon is organised around the work a service business handles every day. Use the areas that matter to your operation and keep related information together.</p></div>
      <div className="av-module-list">{modules.map((item) => { const Icon = item.icon; return <article className="av-module" key={item.number}><span className="av-module-number">{item.number}</span><Icon size={20} strokeWidth={1.5}/><div><h3>{item.title}</h3><p>{item.text}</p></div><ArrowUpRight className="av-module-arrow" size={17}/></article>; })}</div>
    </section>

    <section className="av-how" id="how">
      <div className="av-how-copy"><span className="av-eyebrow">A SIMPLE WAY TO FOLLOW THE WORK</span><h2>From the first<br/>message to the<br/><em>finished job.</em></h2><p>When the details live in different places, it is easy to lose track of what was agreed or what needs to happen next. Averon is designed to keep the customer and the work in context as each stage progresses.</p><button onClick={onGetStarted}>Get started with Averon <ArrowRight size={16}/></button></div>
      <div className="av-how-steps">{stages.map(([n, title, desc]) => <div className="av-how-step" key={n}><span>{n}</span><div><b>{title}</b><p>{desc}</p></div><ArrowUpRight size={17}/></div>)}</div>
    </section>

    <section className="av-principle" id="principles"><div className="av-principle-mark"><BrandMark/><span>BUILT AROUND THE WORK</span></div><div><span className="av-eyebrow">WHY AVERON</span><h2>Your business is<br/><em>more than a list of tools.</em></h2><p>Running a business means keeping promises: to customers, to your team and to the people waiting for the work to be done. Averon is being built to make those commitments easier to see and manage.</p><button onClick={onGetStarted}>Take a look inside <ArrowRight size={16}/></button></div></section>

    <section className="av-close"><span className="av-eyebrow">A CLEARER PLACE TO RUN THE WORK</span><h2>Bring your<br/><em>work together.</em></h2><p>Start with a workspace built around the way business actually happens.</p><button onClick={onGetStarted}>Get started <ArrowUpRight size={17}/></button></section>
    <footer className="av-footer"><a className="av-brand" href="#top"><BrandMark/><span>averon<sup>®</sup></span></a><p>Every operation. One platform.</p><button onClick={onSignIn}>Sign in <ArrowUpRight size={14}/></button><small>© {new Date().getFullYear()} Averon. All rights reserved.</small></footer>
  </main>;
}
