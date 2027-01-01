import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { FileText, Plus, Trash2, X, Search, PlusCircle } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./QuotationsModule.css";

type Customer = { id: string; name: string };
type Quote = { id: string; customer_id: string; quote_number: string; status: string; total: number; currency_code: string; valid_until: string | null; created_at: string; customers: { name: string } | null };
type Item = { description: string; quantity: string; unit_price: string };
const blankItem = (): Item => ({ description: "", quantity: "1", unit_price: "" });
const money = (value: number, code: string) => new Intl.NumberFormat("en-NG", { style: "currency", currency: code || "NGN", maximumFractionDigits: 2 }).format(value);

export default function QuotationsModule({ organizationId }: { organizationId: string }) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Item[]>([blankItem()]);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    const [q, c] = await Promise.all([
      supabase.from("quotations").select("id,customer_id,quote_number,status,total,currency_code,valid_until,created_at,customers(name)").eq("organization_id", organizationId).order("created_at", { ascending: false }),
      supabase.from("customers").select("id,name").eq("organization_id", organizationId).order("name")
    ]);
    const failed = q.error ?? c.error;
    if (failed) setError(failed.message);
    else { setQuotes((q.data ?? []) as unknown as Quote[]); setCustomers((c.data ?? []) as Customer[]); }
    setLoading(false);
  }, [organizationId]);
  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => { const term = query.trim().toLowerCase(); return quotes.filter(q => !term || [q.quote_number, q.customers?.name, q.status].some(v => v?.toLowerCase().includes(term))); }, [quotes, query]);
  const subtotal = items.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.unit_price) || 0), 0);

  function openForm() { setCustomerId(""); setValidUntil(""); setNotes(""); setItems([blankItem()]); setError(""); setNotice(""); setShowForm(true); }
  function changeItem(index: number, field: keyof Item, value: string) { setItems(current => current.map((item, i) => i === index ? { ...item, [field]: value } : item)); }

  async function createQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    const validItems = items.map(item => ({ description: item.description.trim(), quantity: Number(item.quantity), unit_price: Number(item.unit_price) })).filter(item => item.description && item.quantity > 0 && item.unit_price >= 0);
    if (!customerId || !validItems.length) { setError("Choose a customer and add at least one valid line item."); return; }
    const total = validItems.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
    setSaving(true); setError(""); setNotice("");
    const quoteNumber = `QT-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${crypto.randomUUID().slice(0,5).toUpperCase()}`;
    try {
      const { data: quote, error: quoteError } = await supabase.from("quotations").insert({ organization_id: organizationId, customer_id: customerId, quote_number: quoteNumber, currency_code: "NGN", subtotal: total, total, valid_until: validUntil || null, notes: notes.trim() || null }).select("id").single();
      if (quoteError) throw quoteError;
      const { error: itemError } = await supabase.from("quotation_items").insert(validItems.map(item => ({ organization_id: organizationId, quotation_id: quote.id, description: item.description, quantity: item.quantity, unit_price: item.unit_price, line_total: item.quantity * item.unit_price })));
      if (itemError) throw itemError;
      setShowForm(false); setNotice(`Quotation ${quoteNumber} created.`); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to create this quotation."); }
    finally { setSaving(false); }
  }

  async function changeStatus(quote: Quote, status: string) {
    if (!supabase) return;
    const { error: updateError } = await supabase.from("quotations").update({ status, ...(status === "accepted" ? { accepted_at: new Date().toISOString() } : {}) }).eq("id", quote.id).eq("organization_id", organizationId);
    if (updateError) setError(updateError.message); else { setNotice(`${quote.quote_number} marked ${status}.`); await load(); }
  }
  async function remove(quote: Quote) {
    if (!supabase || !window.confirm(`Delete quotation ${quote.quote_number}?`)) return;
    const { error: removeError } = await supabase.from("quotations").delete().eq("id", quote.id).eq("organization_id", organizationId);
    if (removeError) setError(removeError.message); else { setNotice("Quotation deleted."); await load(); }
  }

  if (loading) return <div className="customer-skeleton" aria-busy="true"><i/><i/><i/></div>;
  return <section className="quotations-module">
    <div className="customers-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search quotations…"/></label><button className="primary" onClick={openForm} disabled={!customers.length}><Plus size={15}/> Create quotation</button></div>
    {!customers.length && <div className="customer-alert">Add a customer before preparing a quotation.</div>}
    {error && <div className="customer-alert" role="alert">{error}</div>}{notice && <div className="customer-notice" role="status">{notice}</div>}
    {showForm && <form className="customer-form" onSubmit={createQuote}>
      <div className="customer-form-head"><div><span>ESTIMATE BUILDER</span><h2>Prepare a quotation</h2></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
      <label>Customer<select value={customerId} onChange={event => setCustomerId(event.target.value)} required disabled={saving}><option value="">Choose a customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label>
      <div className="quote-items">{items.map((item, index) => <div className="quote-item" key={index}><label>Description<input value={item.description} onChange={event => changeItem(index, "description", event.target.value)} required disabled={saving}/></label><label>Qty<input type="number" min="0.001" step="0.001" value={item.quantity} onChange={event => changeItem(index, "quantity", event.target.value)} required disabled={saving}/></label><label>Unit price<input type="number" min="0" step="0.01" value={item.unit_price} onChange={event => changeItem(index, "unit_price", event.target.value)} required disabled={saving}/></label><button type="button" aria-label="Remove line item" disabled={items.length === 1} onClick={() => setItems(current => current.filter((_, i) => i !== index))}><Trash2 size={15}/></button></div>)}</div>
      <button className="quote-add-line" type="button" onClick={() => setItems(current => [...current, blankItem()])}><PlusCircle size={15}/> Add line item</button>
      <div className="quote-total"><span>Subtotal</span><b>{money(subtotal, "NGN")}</b></div>
      <label>Valid until<input type="date" value={validUntil} onChange={event => setValidUntil(event.target.value)} disabled={saving}/></label>
      <label>Notes<textarea rows={2} value={notes} onChange={event => setNotes(event.target.value)} disabled={saving}/></label>
      <div className="customer-form-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Creating…" : "Create quotation"}</button></div>
    </form>}
    <div className="customers-list-head"><div><h2>Quotations</h2><p>{quotes.length} quotations in this workspace</p></div></div>
    {filtered.length ? <div className="customers-table-wrap"><table className="customers-table"><thead><tr><th>Reference</th><th>Customer</th><th>Total</th><th>Status</th><th>Valid until</th><th>Actions</th></tr></thead><tbody>{filtered.map(quote => <tr key={quote.id}><td><b>{quote.quote_number}</b></td><td>{quote.customers?.name ?? "Customer"}</td><td><b>{money(Number(quote.total), quote.currency_code)}</b></td><td><select className="quote-status" aria-label={`Status for ${quote.quote_number}`} value={quote.status} onChange={event => void changeStatus(quote, event.target.value)}><option value="draft">Draft</option><option value="sent">Sent</option><option value="accepted">Accepted</option><option value="rejected">Rejected</option><option value="expired">Expired</option><option value="cancelled">Cancelled</option></select></td><td>{quote.valid_until ? new Date(quote.valid_until).toLocaleDateString() : "—"}</td><td><button className="quote-delete" onClick={() => void remove(quote)} aria-label={`Delete ${quote.quote_number}`}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div> : <div className="customers-empty"><FileText size={25}/><h3>{query ? "No matching quotations" : "No quotations yet"}</h3><p>Prepare a quotation from a customer's requested work and keep the amount and status tracked here.</p>{!query && customers.length > 0 && <button className="primary" onClick={openForm}><Plus size={15}/> Create first quotation</button>}</div>}
  </section>;
}
