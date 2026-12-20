import React from "react";
import { createRoot } from "react-dom/client";
import Page from "./page";
import "./globals.css";

const Login = React.lazy(() => import("./login"));
class Boundary extends React.Component<React.PropsWithChildren> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Page unavailable /> : this.props.children;
  }
}
function Start() {
  const [key, setKey] = React.useState<string | null | false | undefined>();
  React.useEffect(() => {
    fetch("/api/auth/config", {
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        setKey((await r.json()).publishableKey || null);
      })
      .catch(() => setKey(false));
  }, []);
  const loading = (
    <p className="wrap" role="status">
      Opening ScholarAtlas…
    </p>
  );
  if (key === undefined) return loading;
  if (!key) return <Page unavailable={key === false} />;
  return (
    <Boundary>
      <React.Suspense fallback={loading}>
        <Login pk={key} />
      </React.Suspense>
    </Boundary>
  );
}
createRoot(document.getElementById("root")!).render(<Start />);
