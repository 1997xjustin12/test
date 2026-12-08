"use client";
import { useState } from "react";
import { useCart } from "@/app/context/cart";
import { formatProduct } from "@/app/lib/helpers";

/**
 * Lists cart items that can no longer be ordered, with a way to remove them.
 *
 * They are items whose brand was excluded after they went into the cart (see
 * docs/reference/catalog-exclusions.md). Checkout refuses them anyway; this
 * says so where the shopper can act on it. Renders nothing when the cart is
 * fine, so it can sit in every cart view and every design without a check.
 *
 * Neutral Tailwind colours on purpose: the same component appears in all three
 * designs, and a warning should read as a warning in each.
 */
export default function UnavailableCartItems({ compact = false, className = "" }) {
  const { unavailableItems = [], removeCartItem, removeUnavailableItems } = useCart() || {};
  const [busy, setBusy] = useState(false);

  if (!unavailableItems.length) return null;

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const many = unavailableItems.length > 1;

  return (
    <div
      role="alert"
      className={`rounded-md border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 ${compact ? "p-3 text-xs" : "p-4 text-sm"} ${className}`}
    >
      <p className="font-semibold">
        {many ? `${unavailableItems.length} items in your cart are` : "An item in your cart is"} no longer available
      </p>
      <p className="mt-1 opacity-80">
        {many ? "They can't be ordered." : "It can't be ordered."} Remove {many ? "them" : "it"} to continue to checkout.
      </p>

      <ul className="mt-3 flex flex-col gap-2">
        {unavailableItems.map((item) => {
          const title = formatProduct(item, "cart_item")?.title || item?.title || `Product ${item?.product_id}`;
          return (
            <li key={item.product_id} className="flex items-start justify-between gap-3">
              <span className="min-w-0 break-words">{title}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => removeCartItem(item))}
                className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline disabled:opacity-50"
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>

      {many && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(removeUnavailableItems)}
          className="mt-3 w-full rounded-md bg-amber-600 px-3 py-2 font-semibold text-white hover:bg-amber-700 disabled:opacity-50 dark:bg-amber-500 dark:text-amber-950 dark:hover:bg-amber-400"
        >
          Remove all unavailable items
        </button>
      )}
    </div>
  );
}
