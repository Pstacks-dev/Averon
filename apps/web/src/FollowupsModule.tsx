import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Activity, Plus, Search, CheckCircle2, Trash2, X, Clock3 } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./FollowupsModule.css";

type Customer = { id: string; name: string };
type Followup = { id: string; customer_id: string; title: string; channel: string; due_at: string; status: string; notes: string | null; customers: { name: string } | null };
const defaultDue = () => { const d = new Date(Date.now() + 24 * 60 * 60 * 1000); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,16); };

export default function FollowupsModule({ organizationId }: { organizationId: string }) {
  const [rows, setRows] = useState<Followup[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState("email");
  const [dueAt, setDueAt] = useState(defaultDue);
  const [notes, setNotes] = useState("");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    const [f, c] = await Promise.all([
      supabase.from("customer_followups").select("id,customer_id,title,channel,due_at,status,notes,customers(name)").eq("organization_id", organizationId).order("due_at", { ascending: true }),
      supabase.from("customers").select("id,name").eq("organization_id", organizationId).order("name")
    ]);
    const failed = f.error ?? c.error;
    if (failed) setError(failed.message); else { setRows((f.data ?? []) as unknown as Followup[]); setCustomers((c.data ?? []) as Customer[]); }
    setLoading(false);
  }, [organizationId]);
  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => { const term = query.trim().toLowerCase(); return rows.filter(row => !term || [row.title,row.customers?.name,row.channel,row.status].some(value => value?.toLowerCase().includes(term))); }, [rows,query]);
  const pending = rows.filter(row => row.status === "pending");
  const overdue = pending.filter(row => new Date(row.due_at) < new Date()).length;

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    setSaving(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("customer_followups").insert({ organization_id: organizationId, customer_id: customerId, title: title.trim(), channel, due_at: new Date(dueAt).toISOString(), notes: notes.trim() || null });
    if (insertError) setError(insertError.message);
    else { setShowForm(false); setTitle(""); setNotes(""); setDueAt(defaultDue()); setNotice("Follow-up scheduled."); await load(); }
    setSaving(false);
  }
  async function setStatus(row: Followup, status: string) {
    if (!supabase) return;
    const { error: updateError } = await supabase.from("customer_followups").update({ status, completed_at: status === "completed" ? new Date().toISOString() : null }).eq("id", row.id).eq("organization_id", organizationId);
    if (updateError) setError(updateError.message); else { setNotice(status === "completed" ? "Follow-up completed." : "Follow-up updated."); await load(); }
  }
  async function remove(row: Followup) {
    if (!supabase || !window.confirm(`Delete follow-up “${row.title}”?`)) return;
    const { error: deleteError } = await supabase.from("customer_followups").delete().eq("id", row.id).eq("organization_id", organizationId);
    if (deleteError) setError(deleteError.message); else { setNotice("Follow-up deleted."); await load(); }
  }

  if (loading) return <div className="customer-skeleton" aria-busy="true"><i/><i/><i/></div>;
  return <section className="followups-module">
    <div className="inventory-summary"><div><span>PENDING FOLLOW-UPS</span><b>{pending.length}</b></div><div><span>OVERDUE</span><b>{overdue}</b></div><div><span>COMPLETED</span><b>{rows.filter(row => row.status === "completed").length}</b></div></div>
    <div className="customers-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search follow-ups…"/></label><button className="primary" onClick={() => { setShowForm(true); setError(""); setNotice(""); }} disabled={!customers.length}><Plus size={15}/> Schedule follow-up</button></div>
    {!customers.length && <div className="customer-alert">Add customers before scheduling follow-ups.</div>}
    {error && <div className="customer-alert" role="alert">{error}</div>}{notice && <div className="customer-notice" role="status">{notice}</div>}
    {showForm && <form className="customer-form" onSubmit={create}><div className="customer-form-head"><div><span>CUSTOMER RETENTION</span><h2>Schedule a follow-up</h2></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
      <label>Customer<select value={customerId} onChange={event => setCustomerId(event.target.value)} required disabled={saving}><option value="">Choose a customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label>
      <label>Follow-up task<input value={title} onChange={event => setTitle(event.target.value)} required disabled={saving} placeholder="e.g. Check in after project delivery"/></label>
      <div className="customer-form-grid"><label>Channel<select value={channel} onChange={event => setChannel(event.target.value)} disabled={saving}><option value="email">Email</option><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option><option value="meeting">Meeting</option><option value="other">Other</option></select></label><label>Due date<input type="datetime-local" value={dueAt} onChange={event => setDueAt(event.target.value)} required disabled={saving}/></label></div>
      <label>Notes<textarea rows={3} value={notes} onChange={event => setNotes(event.target.value)} disabled={saving}/></label>
      <div className="customer-form-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Schedule follow-up"}</button></div>
    </form>}
    <div className="customers-list-head"><div><h2>Customer follow-up queue</h2><p>{rows.length} follow-ups tracked</p></div></div>
    {filtered.length ? <div className="followup-list">{filtered.map(row => <article className="followup-row" key={row.id}><div className="followup-mark"><Clock3 size={17}/></div><div className="followup-content"><b>{row.title}</b><span>{row.customers?.name ?? "Customer"} · {row.channel}</span>{row.notes && <p>{row.notes}</p>}<small>{new Date(row.due_at).toLocaleString()}</small></div><span className="dashboard-status">{row.status}</span><div className="followup-actions">{row.status === "pending" && <button onClick={() => void setStatus(row,"completed")}><CheckCircle2 size={14}/> Complete</button>}<button aria-label="Delete follow-up" onClick={() => void remove(row)}><Trash2 size={14}/></button></div></article>)}</div> : <div className="customers-empty"><Activity size={25}/><h3>No follow-ups yet</h3><p>Schedule a reminder to check in with customers and keep relationships moving.</p></div>}
  </section>;
}
