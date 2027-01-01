import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CalendarDays, Plus, Pencil, Trash2, X, Search } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./AppointmentsModule.css";

type CustomerOption = { id: string; name: string };
type Appointment = { id: string; customer_id: string; title: string; description: string | null; starts_at: string; ends_at: string; status: string; customers: { name: string } | null };
type Draft = { customer_id: string; title: string; description: string; starts_at: string; ends_at: string; status: string };
const localValue = (value: Date) => { const d = new Date(value.getTime() - value.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
const initialDraft = (): Draft => { const start = new Date(Date.now() + 60 * 60 * 1000); const end = new Date(start.getTime() + 60 * 60 * 1000); return { customer_id: "", title: "", description: "", starts_at: localValue(start), ends_at: localValue(end), status: "scheduled" }; };

export default function AppointmentsModule({ organizationId }: { organizationId: string }) {
  const [rows, setRows] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    const [appointments, customerRows] = await Promise.all([
      supabase.from("appointments").select("id,customer_id,title,description,starts_at,ends_at,status,customers(name)").eq("organization_id", organizationId).order("starts_at", { ascending: true }),
      supabase.from("customers").select("id,name").eq("organization_id", organizationId).order("name")
    ]);
    const failed = appointments.error ?? customerRows.error;
    if (failed) setError(failed.message);
    else { setRows((appointments.data ?? []) as unknown as Appointment[]); setCustomers((customerRows.data ?? []) as CustomerOption[]); }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => { const term = query.trim().toLowerCase(); return rows.filter(row => !term || [row.title, row.customers?.name, row.status].some(value => value?.toLowerCase().includes(term))); }, [rows, query]);
  function create() { setEditing(null); setDraft(initialDraft()); setShowForm(true); setError(""); setNotice(""); }
  function edit(row: Appointment) { setEditing(row.id); setDraft({ customer_id: row.customer_id, title: row.title, description: row.description ?? "", starts_at: localValue(new Date(row.starts_at)), ends_at: localValue(new Date(row.ends_at)), status: row.status }); setShowForm(true); setError(""); setNotice(""); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    const starts = new Date(draft.starts_at); const ends = new Date(draft.ends_at);
    if (!(ends > starts)) { setError("The end time must be after the start time."); return; }
    setSaving(true); setError(""); setNotice("");
    const values = { customer_id: draft.customer_id, title: draft.title.trim(), description: draft.description.trim() || null, starts_at: starts.toISOString(), ends_at: ends.toISOString(), status: draft.status };
    try {
      const result = editing
        ? await supabase.from("appointments").update(values).eq("id", editing).eq("organization_id", organizationId)
        : await supabase.from("appointments").insert({ ...values, organization_id: organizationId });
      if (result.error) throw result.error;
      setShowForm(false); setNotice(editing ? "Appointment updated." : "Appointment scheduled."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save this appointment."); }
    finally { setSaving(false); }
  }

  async function remove(row: Appointment) {
    if (!supabase || !window.confirm(`Delete the appointment “${row.title}”?`)) return;
    const { error: removeError } = await supabase.from("appointments").delete().eq("id", row.id).eq("organization_id", organizationId);
    if (removeError) setError(removeError.message); else { setNotice("Appointment deleted."); await load(); }
  }

  if (loading) return <div className="customer-skeleton" aria-busy="true"><i/><i/><i/></div>;
  return <section className="appointments-module">
    <div className="customers-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search appointments…"/></label><button className="primary" onClick={create} disabled={!customers.length}><Plus size={15}/> Schedule appointment</button></div>
    {!customers.length && <div className="customer-alert">Add a customer first before scheduling an appointment.</div>}
    {error && <div className="customer-alert" role="alert">{error}</div>}{notice && <div className="customer-notice" role="status">{notice}</div>}
    {showForm && <form className="customer-form" onSubmit={save}>
      <div className="customer-form-head"><div><span>CALENDAR ENTRY</span><h2>{editing ? "Edit appointment" : "Schedule an appointment"}</h2></div><button type="button" aria-label="Close form" onClick={() => setShowForm(false)}><X size={18}/></button></div>
      <label>Appointment title<input value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} required maxLength={180} disabled={saving}/></label>
      <label>Customer<select value={draft.customer_id} onChange={event => setDraft({ ...draft, customer_id: event.target.value })} required disabled={saving}><option value="">Choose a customer</option>{customers.map(customer => <option value={customer.id} key={customer.id}>{customer.name}</option>)}</select></label>
      <div className="customer-form-grid"><label>Starts<input type="datetime-local" value={draft.starts_at} onChange={event => setDraft({ ...draft, starts_at: event.target.value })} required disabled={saving}/></label><label>Ends<input type="datetime-local" value={draft.ends_at} onChange={event => setDraft({ ...draft, ends_at: event.target.value })} required disabled={saving}/></label></div>
      <label>Status<select value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value })} disabled={saving}><option value="scheduled">Scheduled</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="no_show">No show</option></select></label>
      <label>Notes<textarea rows={3} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} disabled={saving}/></label>
      <div className="customer-form-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Schedule appointment"}</button></div>
    </form>}
    <div className="customers-list-head"><div><h2>Appointment calendar</h2><p>{rows.length} appointments recorded</p></div></div>
    {filtered.length ? <div className="customers-table-wrap"><table className="customers-table"><thead><tr><th>Appointment</th><th>Customer</th><th>Date & time</th><th>Status</th><th aria-label="Actions"/></tr></thead><tbody>{filtered.map(row => <tr key={row.id}><td><b>{row.title}</b><small>{row.description || ""}</small></td><td>{row.customers?.name ?? "Customer"}</td><td>{new Date(row.starts_at).toLocaleString()}<small>Until {new Date(row.ends_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></td><td><span className="dashboard-status">{row.status.replaceAll("_", " ")}</span></td><td><div className="customer-row-actions"><button onClick={() => edit(row)} aria-label={`Edit ${row.title}`}><Pencil size={15}/></button><button onClick={() => void remove(row)} aria-label={`Delete ${row.title}`}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div> : <div className="customers-empty"><CalendarDays size={25}/><h3>{query ? "No matching appointments" : "Your calendar is clear"}</h3><p>{query ? "Try another title or customer name." : "Schedule an appointment to start organising upcoming work."}</p>{!query && customers.length > 0 && <button className="primary" onClick={create}><Plus size={15}/> Schedule first appointment</button>}</div>}
  </section>;
}
