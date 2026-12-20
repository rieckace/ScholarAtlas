"""Refresh public sources. Never print the owner digest to public CI logs."""
import concurrent.futures
import json
import os
import time
import urllib.request
from urllib.parse import urlsplit

site = os.environ["ATLAS_URL"].rstrip("/")
parts = urlsplit(site)
local = parts.hostname in ("localhost", "127.0.0.1")
if (parts.scheme != "https" and not (local and parts.scheme == "http")) or not parts.hostname or parts.path or parts.username or parts.query or parts.fragment:
    raise ValueError("ATLAS_URL must be a trusted HTTPS origin or local development URL")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


opener = urllib.request.build_opener(NoRedirect)


def call(path, payload=None):
    headers = {"User-Agent": "ScholarAtlas/1.1 (+https://github.com/rieckace/ScholarAtlas)", "Content-Type": "application/json", "Cache-Control": "no-store"}
    if payload is not None:
        headers["Authorization"] = "Bearer " + os.environ["ATLAS_JOB_KEY"]
    body = json.dumps(payload).encode() if payload is not None else None
    request = urllib.request.Request(site + "/api/" + path, data=body, headers=headers)
    with opener.open(request, timeout=40) as response:
        return json.load(response)


def read(job):
    for _ in range(2):
        try:
            path = "discover?key={key}&page={page}".format(**job)
            return {**job, **call(path)}
        except (OSError, ValueError):
            time.sleep(1)
    return {**job, "problem": "Connection failed", "items": []}


def main():
    with open("scripts/reviewed.json", encoding="utf-8") as source:
        awards = json.load(source)
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        reports = list(pool.map(read, call("job")))
    if not any(r.get("items") for r in reports) and not awards:
        raise RuntimeError("No usable source results. Existing feed retained.")
    result = call("job", {"action": "publish", "reports": reports, "awards": awards})
    feed = call("watch")
    if result["batch"] != feed["batch"] or result["unique"] != len(feed["items"]):
        raise RuntimeError("Published batch could not be verified")
    print("Verified", len(feed["items"]), "records.", len(result["failed"]), "unavailable pages.")


if __name__ == "__main__":
    main()
