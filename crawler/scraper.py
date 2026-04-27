import asyncio
import re
from playwright.async_api import async_playwright, Browser

# Global browser - launch once, reuse always
_browser: Browser | None = None
_playwright_instance = None
_semaphore = asyncio.Semaphore(5)  # Max 5 concurrent pages

async def get_browser() -> Browser:
    global _browser, _playwright_instance
    if _browser is None or not _browser.is_connected():
        _playwright_instance = await async_playwright().start()
        _browser = await _playwright_instance.chromium.launch(headless=True)
    return _browser

async def scrape_career_page(url: str) -> str | None:
    async with _semaphore:
        try:
            browser = await get_browser()
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"
            )

            # Block unnecessary resources
            await context.route(
                "**/*.{png,jpg,jpeg,gif,svg,css,woff,woff2,mp4,webp,ico}",
                lambda route: route.abort()
            )

            page = await context.new_page()

            try:
                # domcontentloaded is 3-5x faster than networkidle
                await page.goto(url, timeout=20000, wait_until="domcontentloaded")

                # Wait for job content to appear
                try:
                    await page.wait_for_selector(
                        "a[href*='job'], a[href*='career'], .job, [class*='job'], [class*='position'], [class*='opening']",
                        timeout=5000
                    )
                except:
                    # No job elements, still return HTML
                    await asyncio.sleep(2)

                html = await page.content()
                return html

            finally:
                await context.close()

        except Exception as e:
            print(f"  Scrape failed for {url}: {e}")
            return None

async def close_browser():
    global _browser, _playwright_instance
    if _browser:
        await _browser.close()
        _browser = None
    if _playwright_instance:
        await _playwright_instance.stop()
        _playwright_instance = None
