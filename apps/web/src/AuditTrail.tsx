import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, History, RefreshCw } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./AuditTrail.css";

type AuditEvent = { id: string; entity_table: string; entity_id: string; action: "INSERT" | "UPDATE" | "DELETE"; actor_id: string | null; created_at: string };

export default function AuditTrail({ organizationId }: { organizationId: string }) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    setLoading(true); setError("");
    const { data, error: resultError } = await supabase.from("audit_events")
      .select("id,entity_table,entity_id,action,actor_id,created_at")
      .eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(100);
    if (resultError) setError(resultError.code === "42501" ? "Audit history is available to workspace owners and admins." : resultError.message);
    else setEvents((data ?? []) as AuditEvent[]);
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return events.filter(event => !term || [event.entity_table, event.action, event.entity_id, event.actor_id ?? ""].some(value => value.toLowerCase().includes(term)));
  }, [events, query]);

  return <section className="audit-module">
    <div className="audit-toolbar"><label><Search size={15}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search activity…"/></label><button onClick={() => void load()} disabled={loading}><RefreshCw size={14}/> Refresh</button></div>
    {error && <div className="customer-alert" role="alert">{error}</div>}
    {loading ? <div className="customer-skeleton" aria-busy="true"><i/><i/><i/></div> : filtered.length ? <div className="audit-list">{filtered.map(event => <article className="audit-row" key={event.id}><span className={`audit-action ${event.action.toLowerCase()}`}>{event.action}</span><div><b>{event.entity_table.replaceAll("_", " ")}</b><small>Record {event.entity_id.slice(0, 8)} · {event.actor_id ? `User ${event.actor_id.slice(0, 8)}` : "System"}</small></div><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString()}</time></article>)}</div> : <div className="customers-empty"><History size={24}/><h3>{query ? "No matching activity" : "No activity recorded yet"}</h3><p>Changes to customers, appointments, quotations, payments, inventory, jobs and deliverables will appear here.</p></div>}
  </section>;
}