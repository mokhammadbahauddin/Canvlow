"""
TC_Eraser_Hit_Testing.py
========================
TestSprite Verification Script for Eraser Tool

Tests:
1. Draw a thin stroke (strokeWidth ~2px)
2. Switch to Eraser tool
3. Click on the stroke to erase it
4. Verify the stroke is deleted
5. Undo and verify restoration
6. Test at different zoom levels
"""

import asyncio
from playwright.async_api import async_playwright, expect

async def run_test():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False, args=["--no-sandbox", "--disable-web-security"])
        context = await browser.new_context()
        page = await context.new_page()
        
        test_results = {
            "draw_stroke": False,
            "eraser_deletes": False,
            "undo_restores": False,
            "zoom_hit_test": False
        }
        
        try:
            # 1. Navigate to app - try direct studio URL first
            print("[NAV] Navigating to app...")
            await page.goto("http://localhost:3000/studio", wait_until="networkidle", timeout=15000)
            
            # Wait for Canvas - try different approaches
            print("[WAIT] Waiting for canvas...")
            try:
                await page.wait_for_selector('[data-testid="canvas-root"]', timeout=5000)
            except:
                # Maybe we're on landing/dashboard, try clicking to enter
                print("[NAV] Canvas not found, checking for dashboard...")
                try:
                    # Look for project card or create new button
                    create_btn = page.locator('button:has-text("New"), button:has-text("Create"), button:has-text("Start")')
                    if await create_btn.count() > 0:
                        await create_btn.first.click()
                        await page.wait_for_timeout(2000)
                except:
                    pass
                
                # Try navigating directly 
                await page.goto("http://localhost:3000/?skipOnboarding=true", wait_until="networkidle")
                await page.wait_for_selector('[data-testid="canvas-root"]', timeout=10000)
            
            await page.wait_for_timeout(1000)  # Allow UI to settle
            
            canvas = page.locator('[data-testid="canvas-root"]')
            box = await canvas.bounding_box()
            center_x = box["x"] + box["width"] / 2
            center_y = box["y"] + box["height"] / 2
            
            # ============================================
            # TEST 1: Draw a thin stroke with Pen tool
            # ============================================
            print("\n[TEST1] Drawing thin stroke...")
            
            # Select Pen tool (press 'p')
            await page.keyboard.press("p")
            await page.wait_for_timeout(300)
            
            # Draw a horizontal line
            stroke_start_x = center_x - 50
            stroke_end_x = center_x + 50
            stroke_y = center_y
            
            await page.mouse.move(stroke_start_x, stroke_y)
            await page.mouse.down()
            await page.mouse.move(stroke_end_x, stroke_y, steps=20)
            await page.mouse.up()
            
            await page.wait_for_timeout(500)  # Wait for stroke to flush
            
            # Count paths
            initial_paths = await page.evaluate("""() => {
                const paths = document.querySelectorAll('svg g path');
                return paths.length;
            }""")
            print(f"   [OK] Drew stroke. Path count: {initial_paths}")
            test_results["draw_stroke"] = initial_paths > 0
            
            # ============================================
            # TEST 2: Eraser deletes the stroke
            # ============================================
            print("\n[TEST2] Testing eraser hit-detection...")
            
            # Select Eraser tool (press 'e')
            await page.keyboard.press("e")
            await page.wait_for_timeout(300)
            
            # Click on the middle of the stroke
            await page.mouse.click(center_x, stroke_y)
            await page.wait_for_timeout(500)
            
            after_erase_paths = await page.evaluate("""() => {
                const paths = document.querySelectorAll('svg g path');
                return paths.length;
            }""")
            
            if after_erase_paths < initial_paths:
                print(f"   [OK] Eraser deleted stroke! Paths: {initial_paths} -> {after_erase_paths}")
                test_results["eraser_deletes"] = True
            else:
                print(f"   [FAIL] Eraser missed! Paths still: {after_erase_paths}")
                # Try clicking multiple points along the stroke
                print("   [RETRY] Retrying with multiple clicks...")
                for offset in [-30, 0, 30]:
                    await page.mouse.click(center_x + offset, stroke_y)
                    await page.wait_for_timeout(200)
                
                after_retry = await page.evaluate("""() => {
                    const paths = document.querySelectorAll('svg g path');
                    return paths.length;
                }""")
                
                if after_retry < initial_paths:
                    print(f"   [WARN] Eraser worked after multiple clicks. Paths: {after_retry}")
                    test_results["eraser_deletes"] = True
                else:
                    print(f"   [CRITICAL] Eraser still failing. Hit-testing needs fix!")
                    await page.screenshot(path="testsprite_tests/tmp/eraser_fail.png")
            
            # ============================================
            # TEST 3: Undo restores the stroke
            # ============================================
            print("\n[TEST3] Testing Undo...")
            
            await page.keyboard.press("Control+z")
            await page.wait_for_timeout(500)
            
            after_undo_paths = await page.evaluate("""() => {
                const paths = document.querySelectorAll('svg g path');
                return paths.length;
            }""")
            
            if after_undo_paths >= initial_paths:
                print(f"   [OK] Undo restored stroke! Paths: {after_undo_paths}")
                test_results["undo_restores"] = True
            else:
                print(f"   [FAIL] Undo didn't restore. Paths: {after_undo_paths}")
            
            # ============================================
            # TEST 4: Eraser works at different zoom levels
            # ============================================
            print("\n[TEST4] Testing at 2x zoom...")
            
            # Zoom in (Ctrl+scroll or use zoom control)
            await page.keyboard.down("Control")
            await page.mouse.wheel(0, -300)  # Scroll up to zoom in
            await page.keyboard.up("Control")
            await page.wait_for_timeout(500)
            
            # Draw another stroke
            await page.keyboard.press("p")
            await page.wait_for_timeout(200)
            
            await page.mouse.move(center_x, center_y + 50)
            await page.mouse.down()
            await page.mouse.move(center_x + 80, center_y + 50, steps=15)
            await page.mouse.up()
            await page.wait_for_timeout(500)
            
            paths_before_zoom_erase = await page.evaluate("""() => {
                return document.querySelectorAll('svg g path').length;
            }""")
            
            # Switch to eraser and try to delete
            await page.keyboard.press("e")
            await page.wait_for_timeout(200)
            await page.mouse.click(center_x + 40, center_y + 50)
            await page.wait_for_timeout(500)
            
            paths_after_zoom_erase = await page.evaluate("""() => {
                return document.querySelectorAll('svg g path').length;
            }""")
            
            if paths_after_zoom_erase < paths_before_zoom_erase:
                print(f"   [OK] Eraser works at zoom! Paths: {paths_before_zoom_erase} -> {paths_after_zoom_erase}")
                test_results["zoom_hit_test"] = True
            else:
                print(f"   [FAIL] Eraser missed at zoom level!")
            
            # ============================================
            # SUMMARY
            # ============================================
            print("\n" + "=" * 50)
            print("TEST RESULTS:")
            for test, passed in test_results.items():
                status = "[PASS]" if passed else "[FAIL]"
                print(f"   {test}: {status}")
            
            all_passed = all(test_results.values())
            if all_passed:
                print("\n=== ALL TESTS PASSED! ===")
            else:
                print("\n=== SOME TESTS FAILED - Fix required ===")
                await page.screenshot(path="testsprite_tests/tmp/eraser_test_final.png")
            
            return all_passed
            
        except Exception as e:
            print(f"\n[ERROR] TEST ERROR: {e}")
            await page.screenshot(path="testsprite_tests/tmp/eraser_error.png")
            raise
        finally:
            await browser.close()

if __name__ == "__main__":
    result = asyncio.run(run_test())
    exit(0 if result else 1)
