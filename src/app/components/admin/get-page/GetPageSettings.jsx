"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cardClass } from "@/app/components/admin/ui";
import { GET_TEMPLATES, templateSections } from "@/app/lib/get-page/sections";

/**
 * The Get page's page-wide settings: search and sharing tags, the phone number
 * {phone} stands for, and the template. Saved on their own; the sections are
 * edited below and keep whatever they are.
 */

const muted = "text-zinc-500 dark:text-zinc-400";
const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-zinc-900 dark:text-white";

function Field({ label, hint, htmlFor, children, count }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</label>
        {count && <span className={`text-xs ${muted}`}>{count}</span>}
      </div>
      {children}
      {hint && <p className={`text-xs ${muted}`}>{hint}</p>}
    </div>
  );
}

export default function GetPageSettings({ initial, limits, storeContact }) {
  const router = useRouter();
  const [seo, setSeo] = useState(initial.seo);
  const [phone, setPhone] = useState(initial.settings?.phone ?? "");
  const [template, setTemplate] = useState(initial.template);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const put = async (body) => {
    const res = await fetch("/api/get-page", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "Save failed");
    return data.getPage;
  };

  const run = async (body, message) => {
    setSaving(true);
    setStatus(null);
    try {
      const saved = await put(body);
      setSeo(saved.seo);
      setPhone(saved.settings?.phone ?? "");
      setTemplate(saved.template);
      setDirty(false);
      setStatus({ ok: true, message });
      router.refresh();
    } catch (error) {
      setStatus({ ok: false, message: error.message });
    } finally {
      setSaving(false);
    }
  };

  const setSeoField = (key, value) => {
    setSeo({ ...seo, [key]: value });
    setDirty(true);
    setStatus(null);
  };

  const rebuild = () => {
    if (!window.confirm("Replace every section with this template's defaults? Your section text, images and colours will be lost.")) return;
    run({ template, sections: templateSections(template) }, "Sections rebuilt from the template.");
  };

  return (
    <div className={`${cardClass} flex flex-col gap-5 p-4`}>
      <div>
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Page settings</h2>
        <p className={`max-w-2xl text-xs ${muted}`}>
          Text anywhere on the page can use <code>{"{store}"}</code> and <code>{"{phone}"}</code>. The page is never indexed:
          search engines are told to skip it whatever these say, so these tags are for links shared in messages and ads.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Page title" htmlFor="gp-title" count={`${seo.title.length}/${limits.title}`} hint="The browser tab and the title of a shared link.">
          <input id="gp-title" className={inputClass} maxLength={limits.title} value={seo.title} onChange={(e) => setSeoField("title", e.target.value)} />
        </Field>
        <Field label="Phone number" htmlFor="gp-phone" hint={`What {phone} shows and dials. Empty uses the store's number${storeContact ? ` (${storeContact})` : ""}.`}>
          <input id="gp-phone" className={inputClass} maxLength={40} value={phone} placeholder={storeContact || ""} onChange={(e) => { setPhone(e.target.value); setDirty(true); setStatus(null); }} />
        </Field>
        <div className="md:col-span-2">
          <Field label="Description" htmlFor="gp-desc" count={`${seo.description.length}/${limits.description}`} hint="Shown under the title of a shared link.">
            <textarea id="gp-desc" rows={2} className={inputClass} maxLength={limits.description} value={seo.description} onChange={(e) => setSeoField("description", e.target.value)} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="Share image" htmlFor="gp-og" hint="Optional. 1200×630 works best. A path such as /images/banner/x.webp or a full https:// address.">
            <input id="gp-og" className={inputClass} maxLength={limits.ogImage} value={seo.ogImage} spellCheck={false} onChange={(e) => setSeoField("ogImage", e.target.value)} />
          </Field>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 border-t border-zinc-200 pt-4 dark:border-white/10">
        <Field label="Template" htmlFor="gp-template" hint={GET_TEMPLATES[template]?.description}>
          <select id="gp-template" className={inputClass} value={template} onChange={(e) => { setTemplate(e.target.value); setDirty(true); setStatus(null); }}>
            {Object.entries(GET_TEMPLATES).map(([key, t]) => (
              <option key={key} value={key}>{t.label}</option>
            ))}
          </select>
        </Field>
        <button
          type="button"
          onClick={rebuild}
          disabled={saving}
          className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
        >
          Rebuild sections from template
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => run({ seo, settings: { phone }, template }, "Settings saved.")}
          disabled={saving || !dirty}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
        >
          {saving ? "Saving…" : dirty ? "Save settings" : "Settings saved"}
        </button>
        {dirty && !status && <span className={`text-sm ${muted}`}>Unsaved changes</span>}
        {status && (
          <span className={`text-sm ${status.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{status.message}</span>
        )}
      </div>
    </div>
  );
}
