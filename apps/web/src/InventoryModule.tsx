import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Package, Plus, Search, Pencil, Trash2, X, ArrowDownUp } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./InventoryModule.css";

type Item = { id: string; name: string; sku: string | null; description: string | null; unit: string; quantity_on_hand: number; reorder_level: number; unit_cost: number; active: boolean };
type Draft = { name: string; sku: string; description: string; unit: string; reorder_level: string; unit_cost: string; opening_stock: string };
const empty: Draft = { name: "", sku: "", description: "", unit: "unit", reorder_level: "0", unit_cost: "0", opening_stock: "0" };
const money = (value: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(value);

export default function InventoryModule({ organizationId }: { organizationId: string }) {
  const [rows, setRows] = useState<Item[]>([]);
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState<Item | null>(null);
  const [delta, setDelta] = useState("");
  const [movementKind, setMovementKind] = useState("purchase");
  const [movementNote, setMovementNote] = useState("");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    const { data, error: loadError } = await supabase.from("inventory_items").select("id,name,sku,description,unit,quantity_on_hand,reorder_level,unit_cost,active").eq("organization_id", organizationId).eq("active", true).order("name");
    if (loadError) setError(loadError.message); else setRows((data ?? []) as Item[]);
    setLoading(false);
  }, [organizationId]);
  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => { const term = query.trim().toLowerCase(); return rows.filter(row => !term || [row.name, row.sku, row.description].some(value => value?.toLowerCase().includes(term))); }, [rows, query]);
  const lowStock = rows.filter(row => Number(row.quantity_on_hand) <= Number(row.reorder_level)).length;
  function create() { setEditing(null); setDraft(empty); setShowForm(true); setError(""); setNotice(""); }
  function edit(row: Item) { setEditing(row.id); setDraft({ name: row.name, sku: row.sku ?? "", description: row.description ?? "", unit: row.unit, reorder_level: String(row.reorder_level), unit_cost: String(row.unit_cost), opening_stock: "0" }); setShowForm(true); setError(""); setNotice(""); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    setSaving(true); setError(""); setNotice("");
    const values = { name: draft.name.trim(), sku: draft.sku.trim() || null, description: draft.description.trim() || null, unit: draft.unit.trim() || "unit", reorder_level: Number(draft.reorder_level), unit_cost: Number(draft.unit_cost) };
    try {
      if (editing) {
        const { error: updateError } = await supabase.from("inventory_items").update(values).eq("id", editing).eq("organization_id", organizationId);
        if (updateError) throw updateError;
      } else {
        const { data, error: insertError } = await supabase.from("inventory_items").insert({ ...values, organization_id: organizationId, quantity_on_hand: 0 }).select("id").single();
        if (insertError) throw insertError;
        const opening = Number(draft.opening_stock);
        if (opening > 0) {
          const { error: movementError } = await supabase.rpc("adjust_inventory_stock", { target_item: data.id, quantity_delta: opening, movement_kind: "opening", movement_note: "Opening stock" });
          if (movementError) throw movementError;
        }
      }
      setShowForm(false); setNotice(editing ? "Inventory item updated." : "Inventory item created."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save this inventory item."); }
    finally { setSaving(false); }
  }

  async function adjust(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !adjusting) return;
    const amount = Number(delta);
    if (!Number.isFinite(amount) || amount === 0) { setError("Enter a non-zero stock change."); return; }
    setSaving(true); setError(""); setNotice("");
    const { error: rpcError } = await supabase.rpc("adjust_inventory_stock", { target_item: adjusting.id, quantity_delta: amount, movement_kind: movementKind, movement_note: movementNote.trim() || null });
    if (rpcError) setError(rpcError.message);
    else { setAdjusting(null); setDelta(""); setMovementNote(""); setNotice("Stock level and movement history updated together."); await load(); }
    setSaving(false);
  }

  async function remove(row: Item) {
    if (!supabase || !window.confirm(`Archive ${row.name}? Its stock movement history will be preserved.`)) return;
    const { error: removeError } = await supabase.from("inventory_items").update({ active: false }).eq("id", row.id).eq("organization_id", organizationId);
    if (removeError) setError(removeError.message); else { setNotice("Inventory item archived."); await load(); }
  }

  if (loading) return <div className="customer-skeleton" aria-busy="true"><i/><i/><i/></div>;
  return <section className="inventory-module">
    <div className="inventory-summary"><div><span>ACTIVE ITEMS</span><b>{rows.length}</b></div><div><span>AT OR BELOW REORDER LEVEL</span><b>{lowStock}</b></div><div><span>STOCK VALUE</span><b>{money(rows.reduce((sum, row) => sum + Number(row.quantity_on_hand) * Number(row.unit_cost), 0))}</b></div></div>
    <div className="customers-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search inventory…"/></label><button className="primary" onClick={create}><Plus size={15}/> Add item</button></div>
    {error && <div className="customer-alert" role="alert">{error}</div>}{notice && <div className="customer-notice" role="status">{notice}</div>}
    {showForm && <form className="customer-form" onSubmit={save}><div className="customer-form-head"><div><span>STOCK REGISTER</span><h2>{editing ? "Edit inventory item" : "Add inventory item"}</h2></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
      <label>Item name<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} required disabled={saving}/></label>
      <div className="customer-form-grid"><label>SKU<input value={draft.sku} onChange={event => setDraft({ ...draft, sku: event.target.value })} disabled={saving}/></label><label>Unit<input value={draft.unit} onChange={event => setDraft({ ...draft, unit: event.target.value })} required disabled={saving}/></label></div>
      <label>Description<input value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} disabled={saving}/></label>
      <div className="customer-form-grid"><label>Reorder level<input type="number" min="0" step="0.001" value={draft.reorder_level} onChange={event => setDraft({ ...draft, reorder_level: event.target.value })} required disabled={saving}/></label><label>Unit cost (NGN)<input type="number" min="0" step="0.01" value={draft.unit_cost} onChange={event => setDraft({ ...draft, unit_cost: event.target.value })} required disabled={saving}/></label></div>
      {!editing && <label>Opening stock<input type="number" min="0" step="0.001" value={draft.opening_stock} onChange={event => setDraft({ ...draft, opening_stock: event.target.value })} disabled={saving}/></label>}
      <div className="customer-form-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add item"}</button></div>
    </form>}
    {adjusting && <form className="customer-form" onSubmit={adjust}><div className="customer-form-head"><div><span>STOCK MOVEMENT</span><h2>Adjust {adjusting.name}</h2></div><button type="button" onClick={() => setAdjusting(null)} aria-label="Close form"><X size={18}/></button></div>
      <p className="inventory-current">Current stock: <b>{adjusting.quantity_on_hand} {adjusting.unit}</b></p>
      <label>Quantity change (use a minus sign to remove stock)<input type="number" step="0.001" value={delta} onChange={event => setDelta(event.target.value)} required disabled={saving}/></label>
      <label>Movement type<select value={movementKind} onChange={event => setMovementKind(event.target.value)} disabled={saving}><option value="purchase">Purchase</option><option value="sale">Sale</option><option value="adjustment">Adjustment</option><option value="return">Return</option><option value="job_usage">Job usage</option></select></label>
      <label>Note<input value={movementNote} onChange={event => setMovementNote(event.target.value)} disabled={saving}/></label>
      <div className="customer-form-actions"><button type="button" onClick={() => setAdjusting(null)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Updating…" : "Apply stock movement"}</button></div>
    </form>}
    <div className="customers-list-head"><div><h2>Inventory register</h2><p>{rows.length} active stock items</p></div></div>
    {filtered.length ? <div className="customers-table-wrap"><table className="customers-table"><thead><tr><th>Item</th><th>SKU</th><th>On hand</th><th>Reorder at</th><th>Unit cost</th><th>Actions</th></tr></thead><tbody>{filtered.map(row => <tr key={row.id}><td><b>{row.name}</b><small>{row.description || ""}</small></td><td>{row.sku || "—"}</td><td><b>{row.quantity_on_hand} {row.unit}</b>{Number(row.quantity_on_hand) <= Number(row.reorder_level) && <small className="inventory-low">Low stock</small>}</td><td>{row.reorder_level} {row.unit}</td><td>{money(Number(row.unit_cost))}</td><td><div className="customer-row-actions"><button onClick={() => setAdjusting(row)} aria-label={`Adjust stock for ${row.name}`}><ArrowDownUp size={15}/></button><button onClick={() => edit(row)} aria-label={`Edit ${row.name}`}><Pencil size={15}/></button><button onClick={() => void remove(row)} aria-label={`Archive ${row.name}`}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div> : <div className="customers-empty"><Package size={25}/><h3>{query ? "No matching items" : "No inventory items yet"}</h3><p>Add stock items and record purchases, usage, returns and adjustments as they happen.</p>{!query && <button className="primary" onClick={create}><Plus size={15}/> Add first item</button>}</div>}
  </section>;
}
