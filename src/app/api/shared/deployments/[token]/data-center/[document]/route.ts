import { createHash } from "node:crypto";
import { get } from "@vercel/blob";
import { dataCenterDocuments } from "@/features/deployments/dataCenter";
import { getSharedDeployment } from "@/features/deployments/deployments";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(_request: Request, ctx: RouteContext<"/api/shared/deployments/[token]/data-center/[document]">) {
  const { token, document } = await ctx.params;
  const deployment = await getSharedDeployment(token);
  const pdf = dataCenterDocuments(deployment).find(({ key }) => key === document);
  if (!pdf) return new Response("Not found", { status: 404, headers });

  const unavailable = () => new Response("Document unavailable. Please try again later.", { status: 503, headers });
  try {
    const blob = await get(`data-center/${pdf.sha256}.pdf`, { access: "private" });
    if (blob?.statusCode !== 200) return unavailable();
    // Verify these small contracts before releasing any bytes, even if a blob was replaced.
    const bytes = await new Response(blob.stream).arrayBuffer();
    if (createHash("sha256").update(new Uint8Array(bytes)).digest("hex") !== pdf.sha256) return unavailable();
    return new Response(bytes, { headers: {
      ...headers,
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdf.key}.pdf"`,
    } });
  } catch {
    return unavailable();
  }
}
