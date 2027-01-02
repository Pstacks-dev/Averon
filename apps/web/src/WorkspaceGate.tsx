import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Building2, ArrowRight, LoaderCircle } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./WorkspaceGate.css";

type Membership = { organization_id: string; role: string; organizations: { id: string; name: string; currency_code: string } | null };

export default function WorkspaceGate({ userId, onReady }: { userId: string; onReady: (organizationId: string) => void }) {
  const [name, setName] = useState(() => String(supabase?.auth.getUser ? "" : ""));
  const [businessType, setBusinessType] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setError("The workspace database is not configured."); setLoading(false); return; }
      const { data: userData } = await supabase.auth.getUser();
      const metadata = userData.user?.user_metadata ?? {};
      if (active) {
        setName(current => current || String(metadata.business_name ?? ""));
        setBusinessType(String(metadata.business_type ?? ""));
        setBusinessDescription(String(metadata.business_description ?? ""));
      }
      const { data, error: queryError } = await supabase
        .from("organization_memberships")
        .select("organization_id, role, organizations(id, name, currency_code)")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("created_at", { ascending: true });
      if (!active) return;
      if (queryError) setError(queryError.message);
      else if (data?.length) {
        const rows = data as unknown as Membership[];
        setMemberships(rows);
        if (rows[0]?.organization_id) onReady(rows[0].organization_id);
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [userId]);

  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    const cleanName = name.trim();
    if (cleanName.length < 2) { setError("Workspace name must contain at least two characters."); return; }
    const baseSlug = cleanName.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "workspace";
    const slug = baseSlug + "-" + crypto.randomUUID().slice(0, 8);
    setSaving(true); setError("");
    try {
      const { data: organization, error: orgError } = await supabase
        .from("organizations")
        .insert({ name: cleanName, slug, currency_code: "NGN", timezone: "Africa/Lagos", created_by: userId, business_type: businessType || null, business_description: businessDescription.trim() || null })
        .select("id")
        .single();
      if (orgError) throw orgError;
      const { error: membershipError } = await supabase
        .from("organization_memberships")
        .insert({ organization_id: organization.id, user_id: userId, role: "owner", status: "active" });
      if (membershipError) throw membershipError;
      onReady(organization.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn't create your workspace. Please try again.");
    } finally { setSaving(false); }
  }

  if (loading) return <main className="av-skeleton-screen" aria-busy="true" aria-label="Loading workspace"><section className="av-skeleton-hero"><div className="av-skeleton-copy"><i className="av-skeleton-line short"/><i className="av-skeleton-title"/><i className="av-skeleton-line long"/><i className="av-skeleton-button"/></div></section></main>;

  return <main className="workspace-gate">
    <section className="workspace-gate-card">
      <div className="workspace-gate-mark"><Building2 size={22}/></div>
      <span className="workspace-gate-kicker">YOUR AVERON WORKSPACE</span>
      <h1>Give your work<br/>a place to come together.</h1>
      <p>Create a workspace for your business. Your customers, appointments, quotations and jobs will live here.</p>
      {error && <div className="workspace-gate-error" role="alert">{error}</div>}
      <form onSubmit={createWorkspace}>
        <label htmlFor="workspace-name">Business or workspace name</label>
        <input id="workspace-name" value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Northstar Studio" minLength={2} maxLength={120} required disabled={saving}/>
        <label htmlFor="workspace-type">Business type</label>
        <input id="workspace-type" value={businessType} onChange={event => setBusinessType(event.target.value)} placeholder="e.g. Professional services" maxLength={100} disabled={saving}/>
        <label htmlFor="workspace-description">What does your business do?</label>
        <textarea id="workspace-description" value={businessDescription} onChange={event => setBusinessDescription(event.target.value)} placeholder="A short description of your products or services…" rows={3} maxLength={500} disabled={saving}/>
        <button type="submit" disabled={saving || name.trim().length < 2}>{saving ? <><LoaderCircle className="workspace-gate-spin" size={16}/> Creating workspace…</> : <>Create workspace <ArrowRight size={16}/></>}</button>
      </form>
      <small>You’ll be added as the workspace owner. You can invite teammates later.</small>
    </section>
  </main>;
}
