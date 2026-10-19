#!/usr/bin/env python3
"""
VayuWatch - CPCB pusher.

data.gov.in does not accept connections from Render's servers, so THIS script runs on a machine in India
(your PC, a Raspberry Pi, an Indian VPS...). It downloads the CPCB records and sends them to your
backend (/api/cpcb/push), which stores them with the normal de-duplication - running it twice in a row
never creates duplicates.

Needs only:   pip install requests

Settings (environment variables):
  GOV_API_KEY     your data.gov.in API key                        (required)
  REFRESH_TOKEN   the same REFRESH_TOKEN you set on Render        (required)
  VAYUWATCH_URL   your backend, default https://vayuwatch.onrender.com

Run it every 30 minutes:
  Windows  - Task Scheduler: Create Task -> Triggers: repeat every 30 minutes -> Action: run
             python C:\\vayuwatch\\cpcb_push.py      (set the two variables with "setx", or in a .bat file)
  Linux    - crontab -e:
             */30 * * * * GOV_API_KEY=xxx REFRESH_TOKEN=yyy /usr/bin/python3 /home/pi/cpcb_push.py >> /home/pi/cpcb.log 2>&1
"""
import os
import sys
import time
from datetime import datetime

import requests

GOV_API_KEY = os.environ.get("GOV_API_KEY", "").strip()
REFRESH_TOKEN = os.environ.get("REFRESH_TOKEN", "").strip()
BACKEND = os.environ.get("VAYUWATCH_URL", "https://vayuwatch.onrender.com").rstrip("/")
RESOURCE_ID = os.environ.get("CPCB_RESOURCE_ID", "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69")
API_BASE = os.environ.get("CPCB_API_BASE", "https://api.data.gov.in/resource")
PAGE_SIZE = int(os.environ.get("CPCB_PAGE_SIZE", "1000"))

HEADERS = {
    "Accept": "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
}


def log(msg):
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] {msg}", flush=True)


def with_retries(what, func, tries=3, wait=int(os.environ.get("RETRY_WAIT", "20"))):
    for attempt in range(1, tries + 1):
        try:
            return func()
        except Exception as e:  # noqa: BLE001 - we report and retry everything
            msg = str(e).replace(GOV_API_KEY, "***") if GOV_API_KEY else str(e)
            log(f"{what} failed (attempt {attempt}/{tries}): {msg[:250]}")
            if attempt == tries:
                raise
            time.sleep(wait)


def download_records():
    records, offset, total = [], 0, None
    for _ in range(60):  # safety cap
        def one_page():
            r = requests.get(
                f"{API_BASE}/{RESOURCE_ID}",
                params={"api-key": GOV_API_KEY, "format": "json", "limit": PAGE_SIZE, "offset": offset},
                headers=HEADERS, timeout=60,
            )
            if r.status_code != 200:
                raise RuntimeError(f"data.gov.in returned HTTP {r.status_code}: {r.text[:150]}")
            payload = r.json()
            if isinstance(payload, dict) and payload.get("error"):
                raise RuntimeError(f"data.gov.in error: {payload['error']}")
            return payload

        payload = with_retries("download", one_page)
        batch = payload.get("records") or []
        try:
            total = int(payload.get("total"))
        except (TypeError, ValueError):
            pass
        records.extend(batch)
        if not batch:
            break
        offset += len(batch)  # advance by what we GOT, in case the server caps the page size
        if total is not None and offset >= total:
            break
    return records, total


def push(records, total):
    def post():
        # a sleeping Render service can need ~60s to wake up, hence the long timeout
        r = requests.post(f"{BACKEND}/api/cpcb/push", json={"records": records, "total": total},
                          headers={"X-Token": REFRESH_TOKEN}, timeout=240)
        if r.status_code != 200:
            raise RuntimeError(f"backend answered HTTP {r.status_code}: {r.text[:200]}")
        return r.json()

    return with_retries("push", post, tries=3, wait=int(os.environ.get("RETRY_WAIT", "30")))


def main():
    if not GOV_API_KEY or not REFRESH_TOKEN:
        log("Set the GOV_API_KEY and REFRESH_TOKEN environment variables first (see the top of this file).")
        return 2
    try:
        records, total = download_records()
        log(f"Downloaded {len(records)} records from data.gov.in (server says total={total}).")
        if not records:
            log("No records returned - nothing to push.")
            return 1
        result = push(records, total)
    except Exception as e:  # noqa: BLE001
        log(f"FAILED: {e}")
        return 1
    log(f"Backend stored {result.get('new_readings')} new readings "
        f"({result.get('already_stored')} already stored) for {result.get('stations_seen')} stations; "
        f"newest CPCB update: {result.get('newest_cpcb_update_seen')}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())