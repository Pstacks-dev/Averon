import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, X } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./NotificationCenter.css";

type Notification = {
  id: string;
  title: string;
  body: string;
  event_type: string;
  created_at: string;
  read_at: string | null;
};

export default function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const unread = items.filter((item) => !item.read_at).length;

  const load = useCallback(async () => {
    if (!supabase) { setError("Notifications are unavailable because Supabase is not configured."); return; }
    setLoading(true);
    setError("");
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) {
      setError("Sign in again to view notifications.");
      setLoading(false);
      return;
    }
    const { data, error: queryError } = await supabase
      .from("notifications")
      .select("id,title,body,event_type,created_at,read_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(30);
    if (queryError) setError("We couldn't load notifications. Please try again.");
    else setItems((data ?? []) as Notification[]);
    setLoading(false);
  }, []);

  useEffect(() => { if (open) void load(); }, [open, load]);

  async function markRead(item: Notification) {
    if (!supabase || item.read_at) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const readAt = new Date().toISOString();
    const { error: updateError } = await supabase.from("notifications")
      .update({ read_at: readAt }).eq("id", item.id).eq("user_id", auth.user.id);
    if (updateError) setError("Couldn't mark this notification as read.");
    else setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, read_at: readAt } : entry));
  }

  async function markAllRead() {
    if (!supabase) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const readAt = new Date().toISOString();
    const { error: updateError } = await supabase.from("notifications")
      .update({ read_at: readAt }).eq("user_id", auth.user.id).is("read_at", null);
    if (updateError) setError("Couldn't mark notifications as read.");
    else setItems((current) => current.map((entry) => ({ ...entry, read_at: entry.read_at ?? readAt })));
  }

  return <div className="notification-center">
    <button className="bell" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <Bell />
      {unread > 0 && <span className="notification-count">{unread > 9 ? "9+" : unread}</span>}
    </button>
    {open && <>
      <button className="notification-dismiss" aria-label="Close notifications" onClick={() => setOpen(false)} />
      <section className="notification-popover" aria-label="Notifications">
        <header className="notification-heading"><div><b>Notifications</b><small>{unread ? `${unread} unread` : "You're all caught up"}</small></div><div>{unread > 0 && <button type="button" onClick={() => void markAllRead()} title="Mark all as read"><CheckCheck size={16}/></button>}<button type="button" onClick={() => setOpen(false)} aria-label="Close"><X size={16}/></button></div></header>
        {error && <p className="notification-error" role="alert">{error}</p>}
        {loading ? <p className="notification-state">Loading notifications…</p> : items.length === 0 ? <p className="notification-state">No notifications yet. Workspace invitations and scheduled follow-ups will appear here.</p> : <div className="notification-list">{items.map((item) => <button type="button" key={item.id} className={item.read_at ? "notification-item read" : "notification-item"} onClick={() => void markRead(item)}><span className="notification-dot"/><span className="notification-copy"><b>{item.title}</b><span>{item.body}</span><small>{new Date(item.created_at).toLocaleString()}</small></span></button>)}</div>}
      </section>
    </>}
  </div>;
}
