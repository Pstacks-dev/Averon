import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Search, Pencil, Trash2, X, Users } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./CustomersModule.css";

type Customer = { id: string; name: string; email: string | null; phone: string | null; company: string | null; created_at: string };
type Draft = { name: string; email: string; phone: string; company: string };
const empty: Draft = { name: "", email: "", phone: "", company: "" };

export default function CustomersModule({ organizationId }: { organizationId: string }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    const { data, error: loadError } = await supabase.from("customers").select("id,name,email,phone,company,created_at").eq("organization_id", organizationId).order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else setCustomers((data ?? []) as Customer[]);
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return customers.filter(customer => !term || [customer.name, customer.email, customer.phone, customer.company].some(value => value?.toLowerCase().includes(term)));
  }, [customers, query]);

  function startCreate() { setEditing(null); setDraft(empty); setError(""); setNotice(""); setShowForm(true); }
  function startEdit(customer: Customer) { setEditing(customer.id); setDraft({ name: customer.name, email: customer.email ?? "", phone: customer.phone ?? "", company: customer.company ?? "" }); setError(""); setNotice(""); setShowForm(true); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    setSaving(true); setError(""); setNotice("");
    const values = { name: draft.name.trim(), email: draft.email.trim() || null, phone: draft.phone.trim() || null, company: draft.company.trim() || null };
    try {
      const result = editing
        ? await supabase.from("customers").update(values).eq("id", editing).eq("organization_id", organizationId)
        : await supabase.from("customers").insert({ ...values, organization_id: organizationId });
      if (result.error) throw result.error;
      setShowForm(false); setEditing(null); setDraft(empty);
      setNotice(editing ? "Customer updated." : "Customer added.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save this customer.");
    } finally { setSaving(false); }
  }

  async function remove(customer: Customer) {
    if (!supabase || !window.confirm(`Delete ${customer.name} from this workspace?`)) return;
    setError(""); setNotice("");
    const { error: deleteError } = await supabase.from("customers").delete().eq("id", customer.id).eq("organization_id", organizationId);
    if (deleteError) setError(deleteError.message);
    else { setNotice("Customer deleted."); await load(); }
  }

  if (loading) return <div className="customer-skeleton" aria-busy="true"><i/><i/><i/><i/></div>;
  return <section className="customers-module">
    <div className="customers-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a customer…"/></label><button className="primary" onClick={startCreate}><Plus size={15}/> Add customer</button></div>
    {error && <div className="customer-alert" role="alert">{error}</div>}
    {notice && <div className="customer-notice" role="status">{notice}</div>}
    {showForm && <form className="customer-form" onSubmit={save}>
      <div className="customer-form-head"><div><span>{editing ? "CUSTOMER RECORD" : "NEW RECORD"}</span><h2>{editing ? "Edit customer" : "Add a customer"}</h2></div><button type="button" aria-label="Close form" onClick={() => setShowForm(false)}><X size={18}/></button></div>
      <label>Customer name<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} minLength={1} maxLength={180} required disabled={saving}/></label>
      <div className="customer-form-grid"><label>Email address<input type="email" value={draft.email} onChange={event => setDraft({ ...draft, email: event.target.value })} disabled={saving}/></label><label>Phone number<input value={draft.phone} onChange={event => setDraft({ ...draft, phone: event.target.value })} disabled={saving}/></label></div>
      <label>Company or organisation<input value={draft.company} onChange={event => setDraft({ ...draft, company: event.target.value })} disabled={saving}/></label>
      <div className="customer-form-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add customer"}</button></div>
    </form>}
    <div className="customers-list-head"><div><h2>Customer directory</h2><p>{customers.length} {customers.length === 1 ? "customer" : "customers"} in this workspace</p></div></div>
    {filtered.length ? <div className="customers-table-wrap"><table className="customers-table"><thead><tr><th>Customer</th><th>Contact</th><th>Company</th><th>Added</th><th aria-label="Actions"/></tr></thead><tbody>{filtered.map(customer => <tr key={customer.id}><td><b>{customer.name}</b></td><td><span>{customer.email || "—"}</span><small>{customer.phone || ""}</small></td><td>{customer.company || "—"}</td><td>{new Date(customer.created_at).toLocaleDateString()}</td><td><div className="customer-row-actions"><button onClick={() => startEdit(customer)} aria-label={`Edit ${customer.name}`}><Pencil size={15}/></button><button onClick={() => void remove(customer)} aria-label={`Delete ${customer.name}`}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div> : <div className="customers-empty"><Users size={25}/><h3>{query ? "No matching customers" : "Your customer list starts here"}</h3><p>{query ? "Try another name, email, phone or company." : "Add your first customer to begin keeping business relationships organised."}</p>{!query && <button className="primary" onClick={startCreate}><Plus size={15}/> Add first customer</button>}</div>}
  </section>;
}
