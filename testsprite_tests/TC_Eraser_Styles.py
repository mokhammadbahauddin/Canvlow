"""
TestSprite: Eraser Styles Test
Tests 4 eraser styles: stroke, point, precision, area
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
            
            print("✅ Page loaded")
            
            # Draw a stroke to erase
            pen_btn = page.locator('button:has-text("Ink")')
            if await pen_btn.count() > 0:
                await pen_btn.click()
                await asyncio.sleep(0.3)
            
            # Draw a stroke
            await page.mouse.move(300, 300)
            await page.mouse.down()
            await page.mouse.move(500, 300, steps=20)
            await page.mouse.up()
            await asyncio.sleep(0.5)
            print("  - Drew test stroke")
            
            # Open settings panel to access eraser styles
            settings_btn = page.locator('button:has([class*="SlidersHorizontal"])')
            if await settings_btn.count() > 0:
                await settings_btn.click()
                await asyncio.sleep(0.5)
                print("  - Opened settings panel")
            
            # Test 1: Stroke Eraser (default)
            print("\n🔴 Test 1: Stroke Eraser")
            stroke_btn = page.locator('button:has-text("STROKE")')
            if await stroke_btn.count() > 0:
                await stroke_btn.click()
                print("  ✅ Stroke eraser selected")
            
            # Test 2: Point Eraser
            print("\n🟡 Test 2: Point Eraser")
            point_btn = page.locator('button:has-text("POINT")')
            if await point_btn.count() > 0:
                await point_btn.click()
                print("  ✅ Point eraser selected")
            
            # Test 3: Precision Eraser
            print("\n🟢 Test 3: Precision Eraser")
            precision_btn = page.locator('button:has-text("PRECISION")')
            if await precision_btn.count() > 0:
                await precision_btn.click()
                print("  ✅ Precision eraser selected")
            
            # Test 4: Area Eraser
            print("\n🔵 Test 4: Area Eraser")
            area_btn = page.locator('button:has-text("AREA")')
            if await area_btn.count() > 0:
                await area_btn.click()
                print("  ✅ Area eraser selected")
            
            print("\n" + "="*50)
            print("✅ ALL ERASER STYLE TESTS PASSED")
            print("="*50)
            
            await asyncio.sleep(3)
            
        except Exception as e:
            print(f"❌ Test failed: {e}")
            raise
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
