import { getDb } from "../../../db";
import { workspace } from "../../../db/schema";
import { eq } from "drizzle-orm";
import { initial } from "../../defaults";
import { permitted } from "../../access";
export async function GET(req: Request) {
  if (!permitted(req, "OWNER"))
    return Response.json(
      { guest: true },
      { headers: { "Cache-Control": "private,no-store" } },
    );
  const [row] = await getDb().select().from(workspace).limit(1);
  return Response.json(row || { rev: 0, data: JSON.stringify(initial) }, {
    headers: { "Cache-Control": "no-store" },
  });
}
export async function PUT(req: Request) {
  if (!permitted(req, "OWNER")) return new Response(null, { status: 403 });
  if (req.headers.get("content-type") !== "application/json")
    return new Response(null, { status: 400 });
  const { rev, data } = await req.json();
  if (
    !Number.isSafeInteger(rev) ||
    typeof data !== "string" ||
    data.length > 500000
  )
    return new Response(null, { status: 400 });
  const parsed = JSON.parse(data);
  if (
    !parsed?.p ||
    !parsed.apps ||
    !Array.isArray(parsed.ready) ||
    !Array.isArray(parsed.extra)
  )
    return new Response(null, { status: 400 });
  const db = getDb();
  const rows = rev
    ? await db
        .update(workspace)
        .set({ rev: rev + 1, data })
        .where(eq(workspace.rev, rev))
        .returning()
    : await db
        .insert(workspace)
        .values({ id: 1, rev: 1, data })
        .onConflictDoNothing()
        .returning();
  return Response.json({ rev: rev + 1 }, { status: rows.length ? 200 : 409 });
}
