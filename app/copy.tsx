import React from "react";
import { initial } from "./defaults";
export default function Copy({
  target,
  confirm,
}: {
  target: string;
  confirm: (data: typeof initial) => void;
}) {
  const [preview, show] = React.useState<typeof initial | null>(null);
  const [error, message] = React.useState("");
  const [busy, wait] = React.useState(false);
  async function read(key?: string) {
    wait(true);
    message("");
    show(null);
    try {
      let raw;
      if (key) {
        const response = await fetch("/api/state", {
          headers: { Authorization: "Bearer " + key },
          cache: "no-store",
          signal: AbortSignal.timeout(12000),
        });
        if (!response.ok) throw Error();
        const result = await response.json();
        if (result.guest || !result.rev) throw Error();
        raw = result.data;
      } else raw = localStorage.getItem("atlasVisitor");
      const data = JSON.parse(raw || "null");
      if (
        !data?.p ||
        !data.apps ||
        !Array.isArray(data.ready) ||
        !Array.isArray(data.extra)
      )
        throw Error();
      show({ ...initial, ...data });
    } catch {
      message(
        key
          ? "Couldn’t read the owner workspace. Check your key and connection."
          : "No readable guest workspace in this browser.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p>
        Copy into <strong>{target}</strong> before your first save. The original
        stays separate and unchanged.
      </p>
      <button disabled={busy} onClick={() => read()}>
        Preview guest data
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const key = String(new FormData(e.currentTarget).get("key")).trim();
          e.currentTarget.reset();
          if (key) read(key);
        }}
      >
        <label>
          Or enter the original owner key
          <input name="key" type="password" autoComplete="off" required />
        </label>
        <button disabled={busy}>Preview owner data</button>
      </form>
      <p role="status">{busy ? "Reading…" : error}</p>
      {preview && (
        <>
          <p>
            {preview.p.name || "Unnamed profile"} ·{" "}
            {Object.keys(preview.apps).length} tracker entries ·{" "}
            {preview.ready.length} documents marked ready
          </p>
          <button className="primary" onClick={() => confirm(preview)}>
            Copy to my account
          </button>
        </>
      )}
    </>
  );
}
