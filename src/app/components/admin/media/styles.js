/**
 * Class strings for the media components. A plain module on purpose: the
 * admin's ui.jsx is "use client", and a server component importing a string
 * from a client module receives a client reference, not the string — the
 * toolbar's inputs rendered unstyled that way. Matches ui.jsx's inputClass.
 */
export const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 shadow-sm transition-colors placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500";
