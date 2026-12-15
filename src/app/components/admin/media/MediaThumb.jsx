import Image from "next/image";
import { FileText } from "lucide-react";
import { isUnoptimizable } from "@/app/lib/media-shared";

// Grey at low opacity reads on both the light and the dark base colour.
const CHECKER = {
  backgroundImage:
    "conic-gradient(rgba(128,128,128,.14) 25%, transparent 0 50%, rgba(128,128,128,.14) 0 75%, transparent 0)",
  backgroundSize: "16px 16px",
};

/**
 * A file's square preview. No "use client": the Media page renders it on the
 * server and the media picker renders it in the browser, from the same code.
 *
 * Images sit on a checkerboard so transparent logos stay visible in both
 * colour schemes; anything else shows a file icon with its extension.
 *
 * @param sizes  the <Image> sizes hint for the grid it sits in
 */
export default function MediaThumb({ file, sizes = "(min-width: 1280px) 12vw, (min-width: 640px) 22vw, 45vw", priority = false }) {
  if (file.kind !== "image") {
    const ext = (file.name.split(".").pop() || "file").slice(0, 5).toUpperCase();
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
        <FileText className="h-8 w-8" aria-hidden="true" />
        <span className="font-mono text-xs font-semibold">{ext}</span>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-zinc-50 dark:bg-zinc-800" style={CHECKER}>
      <Image
        src={file.url}
        alt={file.name}
        fill
        sizes={sizes}
        quality={60}
        priority={priority}
        unoptimized={isUnoptimizable(file)}
        className="object-contain p-1.5"
      />
    </div>
  );
}
