import asyncio
from playwright import async_api
from playwright.async_api import expect

async def run_test():
    pw = None
    browser = None
    context = None
    
    try:
        pw = await async_api.async_playwright().start()
        browser = await pw.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()
        
        await page.goto("http://127.0.0.1:3000/login?test=true", wait_until="networkidle", timeout=10000)
        
        await page.fill('input[type="email"]', "wrong@example.com")
        await page.fill('input[type="password"]', "wrong")
        await page.click('button[type="submit"]')
        
        await expect(page.get_by_test_id("login-status")).to_have_text("Login Failed: Invalid Credentials", timeout=10000)
        
    finally:
        if context: await context.close()
        if browser: await browser.close()
        if pw: await pw.stop()
            
asyncio.run(run_test())
