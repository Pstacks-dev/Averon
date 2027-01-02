import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ShieldCheck, Plus, Search, Check, RotateCcw, X, FileCheck2 } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./ApprovalsModule.css";

type Job = { id: string; title: string; customer_id: string };
type Deliverable = { id: string; job_id: string; title: string; description: string | null; file_url: string | null; status: string; created_at: string; jobs: { title: string } | null };
type Approval = { id: string; deliverable_id: string; status: string; feedback: string | null; requested_at: string; deliverables: { title: string; job_id: string; jobs: { title: string } | null } | null };

export default function ApprovalsModule({ organizationId }: { organizationId: string }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [jobId, setJobId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!supabase) { setError("Database connection is unavailable."); setLoading(false); return; }
    const [j, d, a] = await Promise.all([
      supabase.from("jobs").select("id,title,customer_id").eq("organization_id", organizationId).not("status", "in", "(cancelled)").order("created_at", { ascending: false }),
      supabase.from("deliverables").select("id,job_id,title,description,file_url,status,created_at,jobs(title)").eq("organization_id", organizationId).order("created_at", { ascending: false }),
      supabase.from("approvals").select("id,deliverable_id,status,feedback,requested_at,deliverables(title,job_id,jobs(title))").eq("organization_id", organizationId).order("requested_at", { ascending: false })
    ]);
    const failed = j.error ?? d.error ?? a.error;
    if (failed) setError(failed.message);
    else { setJobs((j.data ?? []) as Job[]); setDeliverables((d.data ?? []) as unknown as Deliverable[]); setApprovals((a.data ?? []) as unknown as Approval[]); }
    setLoading(false);
  }, [organizationId]);
  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => { const term = query.trim().toLowerCase(); return approvals.filter(row => !term || [row.deliverables?.title, row.deliverables?.jobs?.title, row.status].some(value => value?.toLowerCase().includes(term))); }, [approvals, query]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    setSaving(true); setError(""); setNotice("");
    let uploadedPath: string | null = null;
    try {
      if (selectedFile) {
        if (selectedFile.size > 20 * 1024 * 1024) throw new Error("Files must be 20 MB or smaller.");
        const safeName = selectedFile.name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100);
        uploadedPath = `${organizationId}/deliverables/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from("organization-files").upload(uploadedPath, selectedFile, { contentType: selectedFile.type || "application/octet-stream", upsert: false });
        if (uploadError) throw uploadError;
      }
      const { error: insertError } = await supabase.from("deliverables").insert({ organization_id: organizationId, job_id: jobId, title: title.trim(), description: description.trim() || null, file_url: uploadedPath, status: "draft" });
      if (insertError) throw insertError;
      setShowForm(false); setTitle(""); setDescription(""); setSelectedFile(null); setNotice("Deliverable added."); await load();
    } catch (cause) {
      if (uploadedPath) await supabase.storage.from("organization-files").remove([uploadedPath]);
      setError(cause instanceof Error ? cause.message : "Unable to save this deliverable.");
    } finally { setSaving(false); }
  }

  async function openFile(item: Deliverable) {
    if (!supabase || !item.file_url) return;
    const { data, error: fileError } = await supabase.storage.from("organization-files").createSignedUrl(item.file_url, 300);
    if (fileError || !data?.signedUrl) { setError("This file could not be opened. Check your workspace access and try again."); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function requestApproval(item: Deliverable) {
    if (!supabase) return;
    setError(""); setNotice("");
    const { error: updateError } = await supabase.from("deliverables").update({ status: "submitted", submitted_at: new Date().toISOString() }).eq("id", item.id).eq("organization_id", organizationId);
    if (updateError) { setError(updateError.message); return; }
    const { error: approvalError } = await supabase.from("approvals").insert({ organization_id: organizationId, deliverable_id: item.id, status: "pending" });
    if (approvalError) setError(approvalError.message);
    else { setNotice("Approval requested."); await load(); }
  }

  async function decide(row: Approval, status: "approved" | "revision_requested") {
    if (!supabase) return;
    const feedback = status === "revision_requested" ? window.prompt("What should be revised?") : null;
    if (status === "revision_requested" && feedback === null) return;
    const { error: updateError } = await supabase.from("approvals").update({ status, feedback, reviewed_at: new Date().toISOString() }).eq("id", row.id).eq("organization_id", organizationId);
    if (updateError) { setError(updateError.message); return; }
    const { error: deliverableError } = await supabase.from("deliverables").update({ status }).eq("id", row.deliverable_id).eq("organization_id", organizationId);
    if (deliverableError) setError(deliverableError.message); else { setNotice(status === "approved" ? "Deliverable approved." : "Revision requested."); await load(); }
  }

  if (loading) return <div className="customer-skeleton" aria-busy="true"><i/><i/><i/></div>;
  return <section className="approvals-module">
    <div className="customers-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search approvals…"/></label><button className="primary" onClick={() => { setShowForm(true); setError(""); setNotice(""); }} disabled={!jobs.length}><Plus size={15}/> Add deliverable</button></div>
    {!jobs.length && <div className="customer-alert">Create a job before adding deliverables.</div>}
    {error && <div className="customer-alert" role="alert">{error}</div>}{notice && <div className="customer-notice" role="status">{notice}</div>}
    {showForm && <form className="customer-form" onSubmit={create}><div className="customer-form-head"><div><span>CLIENT DELIVERABLE</span><h2>Add deliverable</h2></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
      <label>Related job<select value={jobId} onChange={event => setJobId(event.target.value)} required disabled={saving}><option value="">Choose a job</option>{jobs.map(job => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
      <label>Deliverable title<input value={title} onChange={event => setTitle(event.target.value)} required disabled={saving}/></label>
      <label>Description<textarea rows={3} value={description} onChange={event => setDescription(event.target.value)} disabled={saving}/></label>
      <label>Attach a file (optional)<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.docx,.xlsx" onChange={event => setSelectedFile(event.target.files?.[0] ?? null)} disabled={saving}/><small className="approval-file-hint">{selectedFile ? `${selectedFile.name} · ${(selectedFile.size / 1024 / 1024).toFixed(1)} MB` : "PDF, images, text, Word or Excel · 20 MB maximum"}</small></label>
      <div className="customer-form-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Add deliverable"}</button></div>
    </form>}
    <div className="customers-list-head"><div><h2>Deliverables</h2><p>{deliverables.length} items · {approvals.filter(item => item.status === "pending").length} awaiting review</p></div></div>
    {deliverables.length ? <div className="deliverable-list">{deliverables.map(item => <article className="deliverable-card" key={item.id}><div className="deliverable-icon"><FileCheck2 size={18}/></div><div className="deliverable-info"><b>{item.title}</b><span>{item.jobs?.title ?? "Job"} · {item.status.replaceAll("_"," ")}</span>{item.description && <p>{item.description}</p>}{item.file_url && <button type="button" className="deliverable-file" onClick={() => void openFile(item)}>Open private file</button>}</div>{item.status === "draft" || item.status === "revision_requested" ? <button className="primary" onClick={() => void requestApproval(item)}>Request approval</button> : <span className="dashboard-status">{item.status.replaceAll("_"," ")}</span>}</article>)}</div> : <div className="customers-empty"><FileCheck2 size={25}/><h3>No deliverables yet</h3><p>Add work products to a job, then request review and record the approval outcome.</p></div>}
    <div className="customers-list-head"><div><h2>Approval requests</h2><p>Review and respond to submitted deliverables</p></div></div>
    {filtered.length ? <div className="approval-list">{filtered.map(row => <article className="approval-row" key={row.id}><div><b>{row.deliverables?.title ?? "Deliverable"}</b><small>{row.deliverables?.jobs?.title ?? "Job"} · requested {new Date(row.requested_at).toLocaleDateString()}</small>{row.feedback && <p>{row.feedback}</p>}</div><span className="dashboard-status">{row.status.replaceAll("_"," ")}</span>{row.status === "pending" && <div className="approval-actions"><button onClick={() => void decide(row,"approved")}><Check size={14}/> Approve</button><button onClick={() => void decide(row,"revision_requested")}><RotateCcw size={14}/> Request revision</button></div>}</article>)}</div> : <div className="dashboard-empty">No approval requests have been submitted.</div>}
  </section>;
}
