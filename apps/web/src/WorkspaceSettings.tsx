import { useCallback, useEffect, useState } from "react";
import { Check, Copy, LoaderCircle, MailPlus, RefreshCw, Shield, Trash2, Users } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./WorkspaceSettings.css";

type Organization = { id: string; name: string; currency_code: string; timezone: string };
type Member = { id: string; user_id: string; email: string | null; role: "owner" | "admin" | "member"; status: string; created_at: string };
type Invitation = { id: string; email: string; role: "admin" | "member"; expires_at: string; accepted_at: string | null; revoked_at: string | null };
type InviteResult = { id: string; token: string; expires_at: string };

export default function WorkspaceSettings({ organizationId }: { organizationId: string }) {
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [myRole, setMyRole] = useState<Member["role"]>("member");
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "member">("member");
  const [inviteLink, setInviteLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [copied, setCopied] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const canManage = myRole === "owner" || myRole === "admin";
  const load = useCallback(async () => {
    if (!supabase) { setError("The workspace database is not configured."); setLoading(false); return; }
    setError("");
    const [orgResult, memberResult, inviteResult, userResult] = await Promise.all([
      supabase.from("organizations").select("id,name,currency_code,timezone").eq("id", organizationId).single(),
      supabase.rpc("list_org_members", { target_organization_id: organizationId }),
      supabase.from("organization_invitations").select("id,email,role,expires_at,accepted_at,revoked_at").eq("organization_id", organizationId).is("accepted_at", null).is("revoked_at", null).order("created_at", { ascending: false }),
      supabase.auth.getUser()
    ]);
    if (orgResult.error) setError(orgResult.error.message);
    else setOrganization(orgResult.data as Organization);
    if (memberResult.error) setError(memberResult.error.message);
    else setMembers(((memberResult.data ?? []) as Omit<Member, "id">[]).map(row => ({ ...row, id: row.user_id })));
    if (inviteResult.error) setError(inviteResult.error.message);
    else setInvitations((inviteResult.data ?? []) as Invitation[]);
    if (!userResult.error && userResult.data.user) {
      const mine = ((memberResult.data ?? []) as Member[]).find(row => row.user_id === userResult.data.user.id);
      setMyRole(mine?.role ?? "member");
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { void load(); }, [load]);

  async function saveWorkspace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !organization || !canManage || saving) return;
    setSaving(true); setError(""); setNotice("");
    const { error: updateError } = await supabase.from("organizations").update({
      name: organization.name.trim(), currency_code: organization.currency_code, timezone: organization.timezone
    }).eq("id", organizationId);
    if (updateError) setError(updateError.message);
    else setNotice("Workspace settings saved.");
    setSaving(false);
  }

  async function createInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !canManage || saving) return;
    setSaving(true); setError(""); setNotice(""); setInviteLink("");
    const { data, error: inviteError } = await supabase.rpc("create_org_invitation", {
      target_organization_id: organizationId, invite_email: email.trim().toLowerCase(), invite_role: inviteRole
    });
    if (inviteError) setError(inviteError.message);
    else {
      const result = data as InviteResult | null;
      if (!result?.token || result.token.length !== 64) { setError("The invitation was created but no valid link was returned. Refresh pending invitations before trying again."); setSaving(false); return; }
      const link = new URL("/", window.location.origin);
      link.searchParams.set("invite", result.token);
      setInviteLink(link.toString());
      setEmail("");
      setNotice("Invitation link created. Copy it and send it to the invited email address.");
      await load();
    }
    setSaving(false);
  }

  async function changeRole(member: Member, role: "admin" | "member") {
    if (!supabase) return;
    setBusyId(member.id); setError(""); setNotice("");
    const { error: actionError } = await supabase.rpc("set_org_member_role", {
      target_organization_id: organizationId, target_user_id: member.user_id, new_role: role
    });
    if (actionError) setError(actionError.message);
    else { setNotice("Member role updated."); await load(); }
    setBusyId("");
  }

  async function removeMember(member: Member) {
    if (!supabase || !window.confirm("Remove this person from the workspace? They will lose access to its records.")) return;
    setBusyId(member.id); setError(""); setNotice("");
    const { error: actionError } = await supabase.rpc("remove_org_member", {
      target_organization_id: organizationId, target_user_id: member.user_id
    });
    if (actionError) setError(actionError.message);
    else { setNotice("Member removed."); await load(); }
    setBusyId("");
  }

  async function transferOwnership(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || myRole !== "owner" || !newOwnerId || saving) return;
    const nextOwner = members.find(member => member.user_id === newOwnerId);
    if (!nextOwner || !window.confirm(`Transfer workspace ownership to ${nextOwner.email ?? "this member"}? Your role will become admin.`)) return;
    setSaving(true); setError(""); setNotice("");
    const { error: transferError } = await supabase.rpc("transfer_org_ownership", { target_organization_id: organizationId, new_owner_user_id: newOwnerId });
    if (transferError) setError(transferError.message);
    else { setNewOwnerId(""); setNotice("Workspace ownership transferred."); await load(); }
    setSaving(false);
  }

  async function revokeInvitation(invitation: Invitation) {
    if (!supabase) return;
    setBusyId(invitation.id); setError(""); setNotice("");
    const { error: actionError } = await supabase.rpc("revoke_org_invitation", { target_invitation_id: invitation.id });
    if (actionError) setError(actionError.message);
    else { setNotice("Invitation revoked."); await load(); }
    setBusyId("");
  }

  async function copyLink() {
    if (!inviteLink) return;
    try { await navigator.clipboard.writeText(inviteLink); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    catch { setError("Clipboard access is unavailable. Select and copy the invitation link manually."); }
  }

  if (loading) return <div className="ws-loading" aria-busy="true"><LoaderCircle className="ws-spin" size={20}/> Loading workspace settings…</div>;

  return <div className="ws-settings">
    {error && <div className="ws-message error" role="alert">{error}</div>}
    {notice && <div className="ws-message success" role="status">{notice}</div>}
    <section className="ws-card">
      <div className="ws-heading"><span className="ws-icon"><Shield size={18}/></span><div><h2>Workspace profile</h2><p>Manage the business details shown across Averon.</p></div></div>
      {organization ? <form className="ws-form" onSubmit={saveWorkspace}>
        <label>Workspace name<input required minLength={2} maxLength={120} value={organization.name} disabled={!canManage || saving} onChange={e => setOrganization({ ...organization, name: e.target.value })}/></label>
        <div className="ws-form-grid">
          <label>Currency<select value={organization.currency_code} disabled={!canManage || saving} onChange={e => setOrganization({ ...organization, currency_code: e.target.value })}><option value="NGN">NGN · Nigerian naira</option><option value="USD">USD · US dollar</option><option value="GBP">GBP · Pound sterling</option><option value="EUR">EUR · Euro</option></select></label>
          <label>Timezone<select value={organization.timezone} disabled={!canManage || saving} onChange={e => setOrganization({ ...organization, timezone: e.target.value })}><option value="Africa/Lagos">Africa/Lagos</option><option value="UTC">UTC</option><option value="Europe/London">Europe/London</option><option value="America/New_York">America/New_York</option></select></label>
        </div>
        {canManage ? <button className="ws-primary" disabled={saving || organization.name.trim().length < 2}>{saving ? <LoaderCircle className="ws-spin" size={15}/> : <Check size={15}/>} Save workspace</button> : <p className="ws-muted">Only workspace owners and admins can change these settings.</p>}
      </form> : <p className="ws-muted">Workspace details could not be loaded.</p>}
    </section>

    <section className="ws-card">
      <div className="ws-heading"><span className="ws-icon"><Users size={18}/></span><div><h2>People & access</h2><p>{members.length} active {members.length === 1 ? "member" : "members"} · Your role: <b>{myRole}</b></p></div><button className="ws-refresh" onClick={() => { setLoading(true); void load(); }} aria-label="Refresh members"><RefreshCw size={15}/></button></div>
      <div className="ws-member-list">
        {members.length ? members.map(member => <div className="ws-member" key={member.id}><span className="ws-avatar">{member.role.slice(0,1).toUpperCase()}</span><div className="ws-member-meta"><b>{member.email ?? `Member ${member.user_id.slice(0,8)}`}</b><small>{member.role === "owner" ? "Workspace owner" : "Member ID"} · Joined {new Date(member.created_at).toLocaleDateString()}</small></div><span className="ws-role">{member.role}</span>
          {canManage && member.role !== "owner" && (myRole === "owner" || member.role === "member") && <div className="ws-actions">{myRole === "owner" && <select aria-label="Member role" value={member.role} disabled={busyId === member.id} onChange={e => void changeRole(member, e.target.value as "admin" | "member")}><option value="member">Member</option><option value="admin">Admin</option></select>}<button onClick={() => void removeMember(member)} disabled={busyId === member.id} aria-label="Remove member"><Trash2 size={15}/></button></div>}
        </div>) : <div className="ws-empty">No active members were found for this workspace.</div>}
      </div>
      {myRole === "owner" && members.some(member => member.role !== "owner") && <form className="ws-transfer" onSubmit={transferOwnership}><div><b>Transfer ownership</b><p>Make another active member the owner. Your access will change to admin.</p></div><select aria-label="New workspace owner" value={newOwnerId} onChange={e => setNewOwnerId(e.target.value)} disabled={saving}><option value="">Choose a member</option>{members.filter(member => member.role !== "owner").map(member => <option key={member.user_id} value={member.user_id}>{member.email ?? `Member ${member.user_id.slice(0,8)}`} · {member.role}</option>)}</select><button className="ws-secondary" disabled={saving || !newOwnerId}>{saving ? "Transferring…" : "Transfer ownership"}</button></form>}
      {canManage && <div className="ws-invite">
        <h3><MailPlus size={16}/> Invite someone</h3>
        <form className="ws-invite-form" onSubmit={createInvitation}>
          <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="teammate@example.com" disabled={saving}/></label>
          <label>Access level<select value={inviteRole} onChange={e => setInviteRole(e.target.value as "admin" | "member")} disabled={saving || myRole === "admin"}><option value="member">Member</option>{myRole === "owner" && <option value="admin">Admin</option>}</select></label>
          <button className="ws-primary" disabled={saving || !email.trim()}>{saving ? <LoaderCircle className="ws-spin" size={15}/> : <MailPlus size={15}/>} Create invite</button>
        </form>
        {inviteLink && <div className="ws-linkbox"><input readOnly value={inviteLink} aria-label="Invitation link"/><button onClick={() => void copyLink()}>{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? "Copied" : "Copy link"}</button></div>}
        <p className="ws-muted">Invite links expire after 7 days and can only be accepted by a signed-in account with the matching email address. Averon creates the link here; send it to the invitee yourself.</p>
        <div className="ws-pending">
          <h3>Pending invitations</h3>
          {invitations.length ? invitations.map(invite => <div className="ws-invite-row" key={invite.id}><div><b>{invite.email}</b><small>{invite.role} · Expires {new Date(invite.expires_at).toLocaleDateString()}</small></div><button onClick={() => void revokeInvitation(invite)} disabled={busyId === invite.id}>Revoke</button></div>) : <div className="ws-empty">No pending invitations.</div>}
        </div>
      </div>}
    </section>
  </div>;
}
