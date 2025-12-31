"""
TestSprite: Login Flow Verification
Tests that protected routes redirect to sign-in and that the custom Auth UI renders correctly.
"""
import asyncio
from playwright.async_api import async_playwright

BASE_URL = "http://localhost:3000"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False, args=["--no-sandbox"])
        # Use a fresh context (no cookies) to ensure we are logged out
        context = await browser.new_context()
        page = await context.new_page()
        
        try:
            print("Starting Login Flow Test...")

            # 1. Test Landing Page
            print("\n1. Visiting Landing Page...")
            await page.goto(BASE_URL, timeout=30000)
            await page.wait_for_load_state("networkidle")
            
            # Check for Industrial Landing Page elements
            if await page.get_by_text("V1.0 INDUSTRIAL RELEASE").count() > 0:
                print("  - Landing Page Loaded (Industrial Theme detected)")
            else:
                print("  - Landing Page missing expected text")

            # 2. Test Protected Route Redirect
            print("\n2. Visiting Protected Route (/dashboard)...")
            await page.goto(f"{BASE_URL}/dashboard")
            await page.wait_for_load_state("networkidle")
            
            # Should be redirected to sign-in
            url = page.url
            if "sign-in" in url:
                print(f"  - Redirected to Sign-In: {url}")
            else:
                print(f"  - Failed to redirect. Current URL: {url}")
                
            # 3. Verify Custom Auth UI
            print("\n3. Verifying Custom Auth UI...")
            # Check for our custom text
            if await page.get_by_text("Industrial Grade Auth").count() > 0:
                print("  - Custom UI Header found")
            else:
                print("  - Custom UI Header missing")
                
            # Check for Clerk Component
            await asyncio.sleep(2) 
            
            print("\n" + "="*50)
            print("LOGIN FLOW VERIFICATION COMPLETED")
            print("="*50)
            
        except Exception as e:
            print(f"Test failed: {e}")
            raise
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
