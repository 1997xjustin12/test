import { backendHeaders, forwardRetryAfter } from "@/app/lib/backend-headers";
import { excludedItemsRefusal } from "@/app/lib/checkout/excluded-items";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ success: false, message: "Method Not Allowed" });
  }

  // Same backstop as /api/checkout/place-order: this older route forwards
  // straight to the backend's checkout, so without it an excluded product could
  // still be ordered here. See lib/checkout/excluded-items.js.
  const refusal = await excludedItemsRefusal(req.body?.items);
  if (refusal) return res.status(refusal.status).json({ ...refusal.body, message: refusal.body.error });

  try {
    const url = `${process.env.NEXT_SOLANA_BACKEND_URL}/api/orders/checkout`;

    const response = await fetch(url, {
      method: "POST",
      headers: backendHeaders(req),
      body: JSON.stringify(req.body),
    });
    forwardRetryAfter(response, res);

    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      const text = await response.text();
      // The upstream body is a diagnostic, not something to hand back: the
      // backend answers with Django debug pages, which carry its traceback,
      // local variables, request headers and settings.
      console.error("orders/checkout: upstream returned a non-JSON response:", text.slice(0, 500));
      return res
        .status(500)
        .json({ success: false, message: "Invalid JSON response" });
    }

    const data = await response.json();

    return res.status(response.status).json({
      success: response?.ok,
      data,
    });
  } catch (error) {
    console.error("Proxy Error:", error);
    return res
      .status(500)
      .json({
        success: false,
        message: "Proxy request failed",
        error: error.message,
      });
  }
}
