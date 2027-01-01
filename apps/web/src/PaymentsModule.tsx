import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CreditCard, Plus, Search, Trash2, X } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./PaymentsModule.css";

type Customer = { id: string; name: string };
type Payment = { id: string; customer_id: string; amount: number; currency_code: string; method: string | null; status: string; reference: string | null; paid_at: string; customers: { name: string } | null };
const money = (value: number, code: string) => new Intl.NumberFormat("en-NG", { style: "currency", currency: code || "NGN", maximumFractionDigits: 2 }).format(value);

export default function PaymentsModule({ organizationId }: { organizationId: string }) {
  const [rows, setRows] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bank_transfer");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    const [payments, customerRows] = await Promise.all([
      supabase.from("payments").select("id,customer_id,amount,currency_code,method,status,reference,paid_at,customers(name)").eq("organization_id", organizationId).order("paid_at", { ascending: false }),
      supabase.from("customers").select("id,name").eq("organization_id", organizationId).order("name")
    ]);
    const failed = payments.error ?? customerRows.error;
    if (failed) setError(failed.message);
    else { setRows((payments.data ?? []) as unknown as Payment[]); setCustomers((customerRows.data ?? []) as Customer[]); }
    setLoading(false);
  }, [organizationId]);
  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => { const term = query.trim().toLowerCase(); return rows.filter(row => !term || [row.customers?.name, row.reference, row.method, row.status].some(value => value?.toLowerCase().includes(term))); }, [rows, query]);
  const total = rows.filter(row => row.status === "recorded").reduce((sum, row) => sum + Number(row.amount), 0);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    const value = Number(amount);
    if (!customerId || !Number.isFinite(value) || value <= 0) { setError("Choose a customer and enter an amount greater than zero."); return; }
    setSaving(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("payments").insert({ organization_id: organizationId, customer_id: customerId, amount: value, currency_code: "NGN", method, reference: reference.trim() || null, notes: notes.trim() || null, status: "recorded" });
    if (insertError) setError(insertError.message);
    else { setShowForm(false); setAmount(""); setReference(""); setNotes(""); setNotice("Payment recorded."); await load(); }
    setSaving(false);
  }

  async function updateStatus(row: Payment, status: string) {
    if (!supabase) return;
    const { error: updateError } = await supabase.from("payments").update({ status }).eq("id", row.id).eq("organization_id", organizationId);
    if (updateError) setError(updateError.message); else { setNotice("Payment status updated."); await load(); }
  }
  async function remove(row: Payment) {
    if (!supabase || !window.confirm(`Delete payment of ${money(Number(row.amount), row.currency_code)}?`)) return;
    const { error: deleteError } = await supabase.from("payments").delete().eq("id", row.id).eq("organization_id", organizationId);
    if (deleteError) setError(deleteError.message); else { setNotice("Payment deleted."); await load(); }
  }

  if (loading) return <div className="customer-skeleton" aria-busy="true"><i/><i/><i/></div>;
  return <section className="payments-module">
    <div className="payment-summary"><span>RECORDED PAYMENTS</span><strong>{money(total, "NGN")}</strong><small>Across {rows.filter(row => row.status === "recorded").length} recorded transactions</small></div>
    <div className="customers-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search payments…"/></label><button className="primary" onClick={() => { setShowForm(true); setError(""); setNotice(""); }} disabled={!customers.length}><Plus size={15}/> Record payment</button></div>
    {!customers.length && <div className="customer-alert">Add a customer before recording a payment.</div>}
    {error && <div className="customer-alert" role="alert">{error}</div>}{notice && <div className="customer-notice" role="status">{notice}</div>}
    {showForm && <form className="customer-form" onSubmit={create}>
      <div className="customer-form-head"><div><span>TRANSACTION RECORD</span><h2>Record a payment</h2></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
      <label>Customer<select value={customerId} onChange={event => setCustomerId(event.target.value)} required disabled={saving}><option value="">Choose a customer</option>{customers.map(customer => <option value={customer.id} key={customer.id}>{customer.name}</option>)}</select></label>
      <label>Amount (NGN)<input type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} required disabled={saving}/></label>
      <label>Payment method<select value={method} onChange={event => setMethod(event.target.value)} disabled={saving}><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option><option value="card">Card</option><option value="mobile_money">Mobile money</option><option value="other">Other</option></select></label>
      <label>Reference<input value={reference} onChange={event => setReference(event.target.value)} placeholder="Transaction reference (optional)" disabled={saving}/></label>
      <label>Notes<textarea rows={2} value={notes} onChange={event => setNotes(event.target.value)} disabled={saving}/></label>
      <div className="customer-form-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Record payment"}</button></div>
    </form>}
    <div className="customers-list-head"><div><h2>Payment history</h2><p>{rows.length} transactions</p></div></div>
    {filtered.length ? <div className="customers-table-wrap"><table className="customers-table"><thead><tr><th>Customer</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th><th aria-label="Actions"/></tr></thead><tbody>{filtered.map(row => <tr key={row.id}><td><b>{row.customers?.name ?? "Customer"}</b><small>{row.reference || "No reference"}</small></td><td><b>{money(Number(row.amount), row.currency_code)}</b></td><td>{(row.method ?? "other").replaceAll("_", " ")}</td><td>{new Date(row.paid_at).toLocaleDateString()}</td><td><select className="payment-status" aria-label="Payment status" value={row.status} onChange={event => void updateStatus(row, event.target.value)}><option value="pending">Pending</option><option value="recorded">Recorded</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select></td><td><button className="quote-delete" onClick={() => void remove(row)} aria-label="Delete payment"><Trash2 size={15}/></button></td></tr>)}</tbody></table></div> : <div className="customers-empty"><CreditCard size={25}/><h3>{query ? "No matching payments" : "No payments recorded"}</h3><p>Record payments against customers to keep a clear transaction history.</p></div>}
  </section>;
}
