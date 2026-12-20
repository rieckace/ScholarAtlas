// A single launch may fire several events. Coalesce them without reloading the workspace.
export function watchLaunch(
  win: Window,
  doc: Document,
  today: () => string,
  update: (rescan: boolean) => void,
) {
  let date = today(),
    active = true,
    reconnect = false,
    timer: number | undefined;
  function wake() {
    if (!active || doc.hidden) return;
    win.clearTimeout(timer);
    timer = win.setTimeout(() => {
      if (doc.hidden) return;
      const now = today();
      const rescan = date !== now || reconnect;
      reconnect = false;
      date = now;
      update(rescan);
    }, 120);
  }
  function online() {
    reconnect = true;
    wake();
  }
  function show(event: PageTransitionEvent) {
    if (event.persisted) wake();
  }
  win.addEventListener("online", online);
  win.addEventListener("focus", wake);
  win.addEventListener("pageshow", show);
  doc.addEventListener("visibilitychange", wake);
  const queue = (
    win as Window & { launchQueue?: { setConsumer(cb: () => void): void } }
  ).launchQueue;
  queue?.setConsumer(wake);
  const tick = win.setInterval(() => {
    if (date !== today()) wake();
  }, 60000);
  wake();
  return () => {
    active = false;
    win.clearTimeout(timer);
    win.clearInterval(tick);
    win.removeEventListener("online", online);
    win.removeEventListener("focus", wake);
    win.removeEventListener("pageshow", show);
    doc.removeEventListener("visibilitychange", wake);
  };
}
