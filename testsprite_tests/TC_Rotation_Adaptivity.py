"""
TestSprite: Rotation Adaptivity Test
Tests if UI components stay reachable and visible at 0, 90, 180, 270 degrees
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
            
            # Helper to check if elements are in view
            async def check_ui_positions(angle):
                print(f"\n🔄 Testing HUD Rotation: {angle}°")
                
                # Check Zoom Control
                zoom = page.locator('button[title="Zoom In"]').first
                if await zoom.count() > 0:
                    box = await zoom.bounding_box()
                    if box:
                        print(f"  ✅ Zoom control visible at {box['x']}, {box['y']}")
                    else:
                        print("  ❌ Zoom control hidden!")
                
                # Check Minimap
                minimap = page.locator('canvas').first
                if await minimap.count() > 0:
                    box = await minimap.bounding_box()
                    if box:
                        print(f"  ✅ Minimap visible at {box['x']}, {box['y']}")
                    else:
                        print("  ❌ Minimap hidden!")
                
                # Check Dock (Toolbar)
                dock = page.locator('button[title="Ink"]').first
                if await dock.count() > 0:
                    box = await dock.bounding_box()
                    if box:
                         print(f"  ✅ Dock visible at {box['x']}, {box['y']}")
            
            # 0 Degrees (Default)
            await check_ui_positions(0)
            
            # Rotate to 90
            rotate_btn = page.locator('button[title*="Rotate HUD"]').first
            if await rotate_btn.count() > 0:
                await rotate_btn.click()
                await asyncio.sleep(1)
                await check_ui_positions(90)
                
                # Rotate to 180
                await rotate_btn.click()
                await asyncio.sleep(1)
                await check_ui_positions(180)
                
                # Rotate to 270
                await rotate_btn.click()
                await asyncio.sleep(1)
                await check_ui_positions(270)
                
                # Back to 0
                await rotate_btn.click()
                await asyncio.sleep(1)
                await check_ui_positions(0)
            else:
                print("❌ Could not find Rotate HUD button")

            print("\n" + "="*50)
            print("✅ ROTATION ADAPTIVITY TESTS COMPLETED")
            print("="*50)
            
            await asyncio.sleep(2)
            
        except Exception as e:
            print(f"❌ Test failed: {e}")
            raise
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
