import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { BriefcaseBusiness, Plus, Search, Pencil, Trash2, X } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./JobsModule.css";

type Customer = { id: string; name: string };
type Job = { id: string; customer_id: string; title: string; description: string | null; status: string; priority: string; due_at: string | null; customers: { name: string } | null };
type Draft = { customer_id: string; title: string; description: string; status: string; priority: string; due_at: string };
const localValue = (value: string | null) => { if (!value) return ""; const d = new Date(new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60000); return d.toISOString().slice(0,16); };

export default function JobsModule({ organizationId }: { organizationId: string }) {
  const [rows, setRows] = useState<Job[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [draft, setDraft] = useState<Draft>({ customer_id: "", title: "", description: "", status: "queued", priority: "normal", due_at: "" });
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    const [jobs, customerRows] = await Promise.all([
      supabase.from("jobs").select("id,customer_id,title,description,status,priority,due_at,customers(name)").eq("organization_id", organizationId).order("created_at", { ascending: false }),
      supabase.from("customers").select("id,name").eq("organization_id", organizationId).order("name")
    ]);
    const failed = jobs.error ?? customerRows.error;
    if (failed) setError(failed.message);
    else { setRows((jobs.data ?? []) as unknown as Job[]); setCustomers((customerRows.data ?? []) as Customer[]); }
    setLoading(false);
  }, [organizationId]);
  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => { const term = query.trim().toLowerCase(); return rows.filter(row => !term || [row.title, row.customers?.name, row.status, row.priority].some(value => value?.toLowerCase().includes(term))); }, [rows, query]);

  function create() { setEditing(null); setDraft({ customer_id: "", title: "", description: "", status: "queued", priority: "normal", due_at: "" }); setShowForm(true); setError(""); setNotice(""); }
  function edit(row: Job) { setEditing(row.id); setDraft({ customer_id: row.customer_id, title: row.title, description: row.description ?? "", status: row.status, priority: row.priority, due_at: localValue(row.due_at) }); setShowForm(true); setError(""); setNotice(""); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    setSaving(true); setError(""); setNotice("");
    const status = draft.status;
    const values = { customer_id: draft.customer_id, title: draft.title.trim(), description: draft.description.trim() || null, status, priority: draft.priority, due_at: draft.due_at ? new Date(draft.due_at).toISOString() : null, completed_at: status === "completed" ? new Date().toISOString() : null };
    try {
      const result = editing
        ? await supabase.from("jobs").update(values).eq("id", editing).eq("organization_id", organizationId)
        : await supabase.from("jobs").insert({ ...values, organization_id: organizationId });
      if (result.error) throw result.error;
      setShowForm(false); setNotice(editing ? "Job updated." : "Job created."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save this job."); }
    finally { setSaving(false); }
  }
  async function remove(row: Job) {
    if (!supabase || !window.confirm(`Delete job “${row.title}”? Deliverables linked to this job may also be removed.`)) return;
    const { error: removeError } = await supabase.from("jobs").delete().eq("id", row.id).eq("organization_id", organizationId);
    if (removeError) setError(removeError.message); else { setNotice("Job deleted."); await load(); }
  }

  if (loading) return <div className="customer-skeleton" aria-busy="true"><i/><i/><i/></div>;
  const active = rows.filter(row => !["completed","cancelled"].includes(row.status)).length;
  const overdue = rows.filter(row => row.due_at && new Date(row.due_at) < new Date() && !["completed","cancelled"].includes(row.status)).length;
  return <section className="jobs-module">
    <div className="inventory-summary"><div><span>ALL JOBS</span><b>{rows.length}</b></div><div><span>ACTIVE</span><b>{active}</b></div><div><span>OVERDUE</span><b>{overdue}</b></div></div>
    <div className="customers-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search jobs…"/></label><button className="primary" onClick={create} disabled={!customers.length}><Plus size={15}/> Create job</button></div>
    {!customers.length && <div className="customer-alert">Add a customer before creating a job.</div>}
    {error && <div className="customer-alert" role="alert">{error}</div>}{notice && <div className="customer-notice" role="status">{notice}</div>}
    {showForm && <form className="customer-form" onSubmit={save}><div className="customer-form-head"><div><span>WORK ORDER</span><h2>{editing ? "Update job" : "Create a job"}</h2></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
      <label>Job title<input value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} required disabled={saving}/></label>
      <label>Customer<select value={draft.customer_id} onChange={event => setDraft({ ...draft, customer_id: event.target.value })} required disabled={saving}><option value="">Choose a customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label>
      <div className="customer-form-grid"><label>Status<select value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value })} disabled={saving}><option value="queued">Queued</option><option value="scheduled">Scheduled</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label><label>Priority<select value={draft.priority} onChange={event => setDraft({ ...draft, priority: event.target.value })} disabled={saving}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label></div>
      <label>Due date<input type="datetime-local" value={draft.due_at} onChange={event => setDraft({ ...draft, due_at: event.target.value })} disabled={saving}/></label>
      <label>Description<textarea rows={3} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} disabled={saving}/></label>
      <div className="customer-form-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create job"}</button></div>
    </form>}
    <div className="customers-list-head"><div><h2>Job board</h2><p>{rows.length} jobs recorded</p></div></div>
    {filtered.length ? <div className="customers-table-wrap"><table className="customers-table"><thead><tr><th>Job</th><th>Customer</th><th>Priority</th><th>Due</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map(row => <tr key={row.id}><td><b>{row.title}</b><small>{row.description || ""}</small></td><td>{row.customers?.name ?? "Customer"}</td><td><span className={`job-priority ${row.priority}`}>{row.priority}</span></td><td>{row.due_at ? new Date(row.due_at).toLocaleString() : "—"}</td><td><span className="dashboard-status">{row.status.replaceAll("_"," ")}</span></td><td><div className="customer-row-actions"><button onClick={() => edit(row)} aria-label={`Edit ${row.title}`}><Pencil size={15}/></button><button onClick={() => void remove(row)} aria-label={`Delete ${row.title}`}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div> : <div className="customers-empty"><BriefcaseBusiness size={25}/><h3>{query ? "No matching jobs" : "No jobs yet"}</h3><p>Create a job to track work from scheduling through completion.</p>{!query && customers.length > 0 && <button className="primary" onClick={create}><Plus size={15}/> Create first job</button>}</div>}
  </section>;
}
