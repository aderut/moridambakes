"use client";

import { useEffect, useState } from "react";

type Subscriber = {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  created_at: string;
};

export default function AdminNewsletterPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/newsletter", { cache: "no-store" });
      const data = await res.json();
      setSubscribers(data?.subscribers ?? []);
    } catch {
      // leave list empty
    } finally {
      setLoading(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    const confirmed = window.confirm(
      `Send this to all ${subscribers.length} subscriber${subscribers.length === 1 ? "" : "s"}? This can't be undone.`
    );
    if (!confirmed) return;

    setSending(true);
    try {
      const res = await fetch("/api/admin/newsletter/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to send");

      setResult(
        `Sent to ${data.sentCount} subscriber${data.sentCount === 1 ? "" : "s"}` +
          (data.failedCount > 0 ? ` (${data.failedCount} failed).` : ".")
      );
      setSubject("");
      setMessage("");
    } catch (e: any) {
      setError(e?.message || "Could not send.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper text-cocoa px-6 sm:px-10 py-10 font-body">
      <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">Admin</p>
      <h1 className="text-3xl sm:text-4xl font-display font-semibold text-cocoa">Newsletter</h1>
      <p className="mt-2 text-cocoa/60">
        {loading ? "Loading subscribers…" : `${subscribers.length} subscriber${subscribers.length === 1 ? "" : "s"}`}
      </p>

      <div className="mt-8 grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        {/* Compose form */}
        <form onSubmit={handleSend} className="ticket-edge border border-cocoa/15 p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-semibold text-xl text-cocoa">Send a message</h2>

          <div>
            <label className="text-sm font-medium text-cocoa">Subject</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              placeholder="New flavors just dropped 🎂"
              className="mt-1 w-full h-11 px-4 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-cocoa">Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              rows={8}
              placeholder="Write your update here — it'll go out to everyone on your list."
              className="mt-1 w-full px-4 py-3 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika resize-y"
            />
          </div>

          {error && <p className="text-sm text-paprika-dark">{error}</p>}
          {result && <p className="text-sm text-stamp">{result}</p>}

          <button
            type="submit"
            disabled={sending || subscribers.length === 0}
            className="h-12 px-7 rounded-full bg-paprika text-paper font-semibold hover:bg-paprika-dark transition-colors disabled:opacity-50"
          >
            {sending ? "Sending…" : `Send to ${subscribers.length} subscriber${subscribers.length === 1 ? "" : "s"}`}
          </button>
        </form>

        {/* Subscriber list */}
        <div className="ticket-edge border border-cocoa/15 p-6">
          <h2 className="font-display font-semibold text-lg text-cocoa mb-4">Subscribers</h2>
          {loading ? (
            <p className="text-sm text-cocoa/40">Loading…</p>
          ) : subscribers.length === 0 ? (
            <p className="text-sm text-cocoa/40">No one has joined yet.</p>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto">
              {subscribers.map((s) => (
                <div key={s.id} className="text-sm border-b border-cocoa/10 pb-2">
                  <div className="font-medium text-cocoa">{s.name || "—"}</div>
                  <div className="text-cocoa/60">{s.email}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
