import { account } from "./app/account";
import * as state from "./app/api/state/route";
import * as watch from "./app/api/watch/route";
import * as discover from "./app/api/discover/route";
import * as job from "./app/api/job/route";
export default {
  async fetch(request: Request, env: { ASSETS: Fetcher }) {
    const path = new URL(request.url).pathname;
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);
    const method = request.method;
    try {
      if (
        (path === "/api/auth/config" && method === "GET") ||
        (path === "/api/account" && ["GET", "PUT"].includes(method))
      )
        return await account(request);
      if (path === "/api/state" && method === "GET") return state.GET(request);
      if (path === "/api/state" && method === "PUT")
        return await state.PUT(request);
      if (path === "/api/watch" && method === "GET") return watch.GET();
      if (path === "/api/discover" && method === "GET")
        return discover.GET(request);
      if (path === "/api/job" && method === "GET") return job.GET();
      if (path === "/api/job" && method === "POST")
        return await job.POST(request);
      return new Response(null, { status: 404 });
    } catch (error) {
      return Response.json(
        {
          error:
            error instanceof SyntaxError ? "Invalid JSON" : "Request failed",
        },
        { status: error instanceof SyntaxError ? 400 : 500 },
      );
    }
  },
};
