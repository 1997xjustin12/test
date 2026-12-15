"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { similarSearchHref } from "@/app/lib/product-not-found";

/**
 * "Find similar products" on the product not-found page. A client component
 * only because not-found.jsx receives no params: useParams is how it learns
 * which product was asked for. Without one it opens the plain search page.
 */
export default function SimilarProductsLink({ className, children }) {
  const params = useParams();
  return (
    <Link href={similarSearchHref(params?.product_path)} prefetch={false} className={className}>
      {children}
    </Link>
  );
}
