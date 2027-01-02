import { useCallback, useEffect, useState } from "react";
import BrandMark from "./BrandMark";
import "./Dashboard.css";
import CustomersModule from "./CustomersModule";
import AppointmentsModule from "./AppointmentsModule";
import QuotationsModule from "./QuotationsModule";
import PaymentsModule from "./PaymentsModule";
import InventoryModule from "./InventoryModule";
import JobsModule from "./JobsModule";
import ApprovalsModule from "./ApprovalsModule";
import FollowupsModule from "./FollowupsModule";
import WorkspaceSettings from "./WorkspaceSettings";
import NotificationCenter from "./NotificationCenter";
import AuditTrail from "./AuditTrail";
import { supabase } from "./lib/supabase";
import { Activity, ArrowUpRight, BriefcaseBusiness, CalendarDays, ChevronDown, CreditCard, FileText, LayoutDashboard, LogOut, Menu, Package, RefreshCw, Search, Settings, ShieldCheck, Users, X, History } from "lucide-react";

const nav = [["Overview", LayoutDashboard], ["Customers", Users], ["Appointments", CalendarDays], ["Quotations", FileText], ["Payments", CreditCard], ["Inventory", Package], ["Jobs", BriefcaseBusiness], ["Approvals", ShieldCheck], ["Follow-ups", Activity], ["Audit history", History]] as const;
type Metrics = { customers: number; appointments: number; jobs: number; revenue: number; outstanding: number };
type RecentJob = { id: string; title: string; status: string; created_at: string };
const currency = (value: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);

export default function Dashboard({ email, organizationId, onSignOut }: { email: string; organizationId: string; onSignOut: () => void }) {
  const [active, setActive] = useState("Overview");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [metrics, setMetrics] = useState<Metrics>({ customers: 0, appointments: 0, jobs: 0, revenue: 0, outstanding: 0 });
  const [recentJobs, setRecentJobs] = useState<RecentJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const initials = (email.split("@")[0].slice(0, 2) || "AV").toUpperCase();
  const load = useCallback(async () => {
    if (!supabase) { setError("The database connection is unavailable."); setLoading(false); return; }
    setError("");
    const [customers, appointments, jobs, payments, quotations, recent] = await Promise.all([
      supabase.from("customers").select("id", { count: "exact", head: true }).eq("organization_id", organizationId),
      supabase.from("appointments").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).in("status", ["scheduled", "confirmed"]),
      supabase.from("jobs").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).not("status", "in", "(completed,cancelled)"),
      supabase.from("payments").select("amount").eq("organization_id", organizationId).eq("status", "recorded"),
      supabase.from("quotations").select("total").eq("organization_id", organizationId).in("status", ["draft", "sent"]),
      supabase.from("jobs").select("id,title,status,created_at").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(5)
    ]);
    const failed = [customers.error, appointments.error, jobs.error, payments.error, quotations.error, recent.error].find(Boolean);
    if (failed) setError(failed.message);
    else {
      const revenue = (payments.data ?? []).reduce((sum, row) => sum + Number(row.amount ?? 0), 0);
      const outstanding = (quotations.data ?? []).reduce((sum, row) => sum + Number(row.total ?? 0), 0);
      setMetrics({ customers: customers.count ?? 0, appointments: appointments.count ?? 0, jobs: jobs.count ?? 0, revenue, outstanding });
      setRecentJobs((recent.data ?? []) as RecentJob[]);
    }
    setLoading(false); setRefreshing(false);
  }, [organizationId]);
  useEffect(() => { void load(); }, [load]);
  const refresh = () => { setRefreshing(true); void load(); };
  if (loading) return <main className="av-skeleton-screen" aria-label="Loading your business dashboard" aria-busy="true"><header className="av-skeleton-nav"><span className="av-skeleton-logo"><i/><b/></span><i className="av-skeleton-pill"/></header><section className="av-skeleton-hero"><div className="av-skeleton-copy"><i className="av-skeleton-line short"/><i className="av-skeleton-title"/><i className="av-skeleton-line long"/><i className="av-skeleton-button"/></div><div className="av-skeleton-product"><div className="av-skeleton-sidebar"><i/><i/><i/><i/></div><div className="av-skeleton-content"><i className="av-skeleton-line short"/><i className="av-skeleton-title small"/><div className="av-skeleton-stats"><i/><i/><i/></div><div className="av-skeleton-table"><i/><i/><i/></div></div></div></section></main>;
  const cards = [["Customers", String(metrics.customers), "People and businesses in your workspace"], ["Upcoming appointments", String(metrics.appointments), "Scheduled or confirmed"], ["Active jobs", String(metrics.jobs), "Not completed or cancelled"], ["Recorded payments", currency(metrics.revenue), "Total recorded payments"]];
  return <div className="shell">
    <aside className={open ? "sidebar open" : "sidebar"}>
      <div className="brand"><BrandMark/><div><b>averon</b><small>BUSINESS WORKSPACE</small></div><button className="close" onClick={() => setOpen(false)}><X/></button></div>
      <div className="workspace"><span className="workspace-symbol"><BrandMark/></span><div><b>My workspace</b><small>Business operations</small></div><ChevronDown size={15}/></div>
      <label className="navcaption">WORKSPACE</label>
      <nav>{nav.map(([label, Icon]) => <button key={label} className={active === label ? "nav active" : "nav"} onClick={() => { setActive(label); setOpen(false); }}><Icon size={18}/>{label}</button>)}</nav>
      <div className="sidebottom"><button className={active === "Settings" ? "nav active" : "nav"} onClick={() => { setActive("Settings"); setOpen(false); }}><Settings size={18}/>Settings</button><div className="user"><span>{initials}</span><div><b>{email}</b><small>Workspace account</small></div><button className="logout" onClick={onSignOut} title="Sign out" aria-label="Sign out"><LogOut size={17}/></button></div></div>
    </aside>
    {open && <button className="scrim" onClick={() => setOpen(false)}/>}
    <main><header><button className="hamb" onClick={() => setOpen(true)}><Menu/></button><div className="crumb">Workspace <i>/</i> <b>{active}</b></div><div className="tools"><label className="search"><Search size={16}/><input placeholder="Search this workspace…" value={search} onChange={event => setSearch(event.target.value)}/></label><NotificationCenter/><span className="avatar">{initials}</span></div></header>
      <section className="page"><div className="intro"><div><label>{active === "Settings" ? "WORKSPACE ADMINISTRATION" : "LIVE WORKSPACE DATA"}</label><h1>{active === "Overview" ? "Your business, in view." : active}</h1><p>{active === "Overview" ? "A current snapshot of activity across your workspace." : active === "Settings" ? "Workspace profile, people and access controls." : "This workspace module is being connected to live records."}</p></div><button className="primary" onClick={refresh} disabled={refreshing}><RefreshCw size={14}/> {refreshing ? "Refreshing…" : "Refresh data"}</button></div>
        {error && <div className="auth-error" role="alert">{error}</div>}
        {active === "Settings" ? <WorkspaceSettings organizationId={organizationId}/> : active === "Customers" ? <CustomersModule organizationId={organizationId}/> : active === "Appointments" ? <AppointmentsModule organizationId={organizationId}/> : active === "Quotations" ? <QuotationsModule organizationId={organizationId}/> : active === "Payments" ? <PaymentsModule organizationId={organizationId}/> : active === "Inventory" ? <InventoryModule organizationId={organizationId}/> : active === "Jobs" ? <JobsModule organizationId={organizationId}/> : active === "Approvals" ? <ApprovalsModule organizationId={organizationId}/> : active === "Follow-ups" ? <FollowupsModule organizationId={organizationId}/> : active === "Audit history" ? <AuditTrail organizationId={organizationId}/> : active === "Overview" ? <>
          <div className="metrics">{cards.map(([label, value, detail]) => <article className="metric" key={label}><small>{label}</small><strong>{value}</strong><p><span>{detail}</span></p></article>)}</div>
          <div className="columns"><article className="panel"><div className="panelhead"><div><h2>Quotation pipeline</h2><p>Value of draft and sent quotations</p></div></div><strong className="dashboard-total">{currency(metrics.outstanding)}</strong><p className="dashboard-note">This figure excludes accepted, rejected and expired quotations.</p></article>
            <article className="panel"><div className="panelhead"><div><h2>Next steps</h2><p>Keep your workspace up to date</p></div></div>{[["Customers","Add customer"],["Appointments","Schedule appointment"],["Quotations","Prepare a quotation"],["Jobs","Create a job"]].map(([key,label]) => <button className="action" key={key} onClick={() => setActive(key)}><b>{label}</b><i>↗</i></button>)}</article></div>
          <article className="panel activity"><div className="panelhead"><div><h2>Recent jobs</h2><p>Latest work recorded in this workspace</p></div></div>{recentJobs.length ? recentJobs.filter(job => !search || job.title.toLowerCase().includes(search.toLowerCase())).map(job => <div className="activityrow" key={job.id}><b>{job.title}</b><span className="dashboard-status">{job.status.replaceAll("_"," ")}</span><small>{new Date(job.created_at).toLocaleDateString()}</small></div>) : <div className="dashboard-empty">No jobs yet. New jobs will appear here when you create them.</div>}</article>
        </> : <article className="panel dashboard-module"><div className="panelhead"><div><h2>{active} workspace</h2><p>Live records are protected by your workspace membership.</p></div><ArrowUpRight size={18}/></div><p>This module is in the next implementation phase. The overview above already reads your live workspace data.</p><button className="primary" onClick={() => setActive("Overview")}>Return to overview</button></article>}
        <footer>Averon · Every operation. One platform.</footer>
      </section></main>
  </div>;
}