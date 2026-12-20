import { getDb } from "../../../db";
import { watch } from "../../../db/schema";
import { eq } from "drizzle-orm";
export async function GET() {
  const [r] = await getDb().select().from(watch).where(eq(watch.id, "latest"));
  return new Response(r?.body || '{"items":[],"reports":[]}', {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}
