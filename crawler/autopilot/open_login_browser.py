"""Launch the persistent Playwright browser profile so the user can sign into portals once."""

from __future__ import annotations

import asyncio
import os
import sys

CRAWLER_DIR = os.path.dirname(os.path.dirname(__file__))
if CRAWLER_DIR not in sys.path:
    sys.path.insert(0, CRAWLER_DIR)

from autopilot.store import BROWSER_PROFILE_DIR, ensure_dirs
from playwright.async_api import async_playwright


async def open_login_browser():
    ensure_dirs()
    pw = await async_playwright().start()
    context = await pw.chromium.launch_persistent_context(
        user_data_dir=str(BROWSER_PROFILE_DIR),
        headless=False,
        viewport={"width": 1280, "height": 820},
    )
    page = context.pages[0] if context.pages else await context.new_page()
    await page.goto("https://internshala.com/login/student", wait_until="domcontentloaded")
    p2 = await context.new_page()
    await p2.goto("https://www.linkedin.com/login", wait_until="domcontentloaded")
    print("Browser opened for one-time portal login. Close the browser window when done.", flush=True)
    try:
        while len(context.pages) > 0:
            await asyncio.sleep(1.0)
    except Exception:
        pass
    await context.close()
    await pw.stop()


if __name__ == "__main__":
    asyncio.run(open_login_browser())
