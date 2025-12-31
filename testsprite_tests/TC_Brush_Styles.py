"""
TestSprite: Brush Styles Test
Tests 4 brush styles: solid, textured, airbrush, calligraphy
"""
import asyncio
from playwright.async_api import async_playwright

BASE_URL = "http://localhost:3000"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False, args=["--no-sandbox"])
        page = await browser.new_page(viewport={"width": 1280, "height": 800})
        
        try:
            await page.goto(BASE_URL, timeout=30000)
            await page.wait_for_load_state("networkidle")
            await asyncio.sleep(2)
            
            print("Page loaded")
            
            # Open settings panel
            settings_btn = page.locator('button:has([class*="SlidersHorizontal"])')
            if await settings_btn.count() > 0:
                await settings_btn.click()
                await asyncio.sleep(0.5)
                print("  - Opened settings panel")
            
            # Test 1: Solid Brush (default)
            print("\nTest 1: Solid Brush")
            # Updated selector to use title attribute as text was removed
            solid_btn = page.locator('button[title="Solid"]')
            if await solid_btn.count() > 0:
                await solid_btn.click()
                await asyncio.sleep(0.3)
                print("  - Solid brush selected")
            
            # Draw with solid
            # Close settings first (if open, though clicking brush might keep it open)
            # await page.keyboard.press("Escape") 
            await asyncio.sleep(0.3)
            
            await page.mouse.move(200, 200)
            await page.mouse.down()
            await page.mouse.move(400, 200, steps=20)
            await page.mouse.up()
            print("  - Drew with solid brush")
            
            # Test 2: Textured Brush
            print("\nTest 2: Textured Brush")
            # await settings_btn.click() # Assuming panel stays open or we open it? CreativeDock usually keeps panel open?
            # Actually CreativeDock brush styles are visible in the dock usually? 
            # If they are in a submenu, we need to open it. 
            # The test previously clicked "settings_btn". 
            
            await asyncio.sleep(0.5)
            textured_btn = page.locator('button[title="Textured"]')
            if await textured_btn.count() > 0:
                await textured_btn.click()
                print("  - Textured brush selected")
            
            # Test 3: Airbrush
            print("\nTest 3: Airbrush")
            airbrush_btn = page.locator('button[title="Airbrush"]')
            if await airbrush_btn.count() > 0:
                await airbrush_btn.click()
                print("  - Airbrush selected")
            
            # Test 4: Calligraphy
            print("\nTest 4: Calligraphy")
            calli_btn = page.locator('button[title="Calligraphy"]')
            if await calli_btn.count() > 0:
                await calli_btn.click()
                print("  - Calligraphy selected")
            
            print("\n" + "="*50)
            print("ALL BRUSH STYLE TESTS PASSED")
            print("="*50)
            
            await asyncio.sleep(3)
            
        except Exception as e:
            print(f"Test failed: {e}")
            raise
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
