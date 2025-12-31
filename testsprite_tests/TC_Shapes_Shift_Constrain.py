"""
TestSprite Test: Shapes Shift-Constrain
Tests Shift modifier for constrained shape proportions (square, perfect circle)
"""

import asyncio
from playwright.async_api import async_playwright, Page
import math

BASE_URL = "http://localhost:3000"

async def draw_shape(page: Page, tool: str, start_x: int, start_y: int, end_x: int, end_y: int, hold_shift: bool = False):
    """Draw a shape with optional Shift modifier"""
    # Set tool
    await page.evaluate(f"""() => {{
        window.useCanvasStore.getState().setTool('{tool}');
    }}""")
    
    await page.wait_for_timeout(200)
    
    # Draw shape
    if hold_shift:
        await page.keyboard.down("Shift")
    
    await page.mouse.move(start_x, start_y)
    await page.mouse.down()
    await page.mouse.move(end_x, end_y)
    await page.mouse.up()
    
    if hold_shift:
        await page.keyboard.up("Shift")
    
    await page.wait_for_timeout(300)

async def get_last_path(page: Page):
    """Get the most recently created path"""
    return await page.evaluate("""() => {
        const paths = window.useCanvasStore.getState().paths;
        return paths[paths.length - 1];
    }""")

async def test_rectangle_shift_constraint(page: Page):
    """Test Shift makes rectangle into square"""
    print("\n2. Testing Rectangle Shift-Constrain (Square)...")
    
    # Draw rectangle WITHOUT Shift
    await draw_shape(page, "rectangle", 100, 100, 250, 200, hold_shift=False)
    rect_normal = await get_last_path(page)
    
    print(f"  Normal rectangle: {rect_normal['width']:.0f} x {rect_normal['height']:.0f}")
    
    # Draw rectangle WITH Shift
    await draw_shape(page, "rectangle", 350, 100, 500, 200, hold_shift=True)
    rect_shift = await get_last_path(page)
    
    print(f"  Shift rectangle: {rect_shift['width']:.0f} x {rect_shift['height']:.0f}")
    
    # Verify: Shift rectangle should be square (width ≈ height)
    diff = abs(rect_shift['width'] - rect_shift['height'])
    
    if diff < 5:  # Within 5px tolerance
        print(f"  [PASS] Shift created square (diff: {diff:.1f}px) ✓")
        return True
    else:
        print(f"  [FAIL] Not square (diff: {diff:.1f}px)")
        return False

async def test_circle_shift_constraint(page: Page):
    """Test Shift makes ellipse into perfect circle"""
    print("\n3. Testing Circle Shift-Constrain (Perfect Circle)...")
    
    # Draw ellipse WITHOUT Shift
    await draw_shape(page, "circle", 100, 300, 250, 400, hold_shift=False)
    circle_normal = await get_last_path(page)
    
    print(f"  Normal ellipse: {circle_normal['width']:.0f} x {circle_normal['height']:.0f}")
    
    # Draw circle WITH Shift
    await draw_shape(page, "circle", 350, 300, 500, 400, hold_shift=True)
    circle_shift = await get_last_path(page)
    
    print(f"  Shift circle: {circle_shift['width']:.0f} x {circle_shift['height']:.0f}")
    
    # Verify: Shift circle should have equal width/height
    diff = abs(circle_shift['width'] - circle_shift['height'])
    
    if diff < 5:  # Within 5px tolerance
        print(f"  [PASS] Shift created perfect circle (diff: {diff:.1f}px) ✓")
        return True
    else:
        print(f"  [FAIL] Not perfect circle (diff: {diff:.1f}px)")
        return False

async def test_alt_center_draw(page: Page):
    """Test Alt modifier for center-draw mode"""
    print("\n4. Testing Alt-Center Draw...")
    
    # Draw rectangle from corner (normal)
    await page.keyboard.up("Alt")  # Ensure Alt is up
    await draw_shape(page, "rectangle", 200, 500, 300, 600, hold_shift=False)
    rect_corner = await get_last_path(page)
    
    # Draw rectangle from center (Alt)
    await page.keyboard.down("Alt")
    await draw_shape(page, "rectangle", 200, 700, 300, 800, hold_shift=False)
    await page.keyboard.up("Alt")
    rect_center = await get_last_path(page)
    
    # Center-draw should create larger rectangle (2x in each dimension)
    # Because mouse goes from center to edge, not corner to corner
    print(f"  Corner: {rect_corner['width']:.0f} x {rect_corner['height']:.0f}")
    print(f"  Center: {rect_center['width']:.0f} x {rect_center['height']:.0f}")
    
    # Alt mode should make it roughly 2x larger
    if rect_center['width'] > rect_corner['width'] * 1.5:
        print("  [PASS] Alt-center draw works ✓")
        return True
    else:
        print("  [FAIL] Alt-center not applied")
        return False

async def test_combined_modifiers(page: Page):
    """Test Shift+Alt together (square from center)"""
    print("\n5. Testing Shift+Alt Combined...")
    
    # Hold both Shift and Alt
    await page.keyboard.down("Shift")
    await page.keyboard.down("Alt")
    
    await draw_shape(page, "rectangle", 500, 500, 600, 650, hold_shift=False)
    
    await page.keyboard.up("Alt")
    await page.keyboard.up("Shift")
    
    rect_combined = await get_last_path(page)
    
    print(f"  Combined: {rect_combined['width']:.0f} x {rect_combined['height']:.0f}")
    
    # Should be square (Shift) and large (Alt)
    diff = abs(rect_combined['width'] - rect_combined['height'])
    is_square = diff < 5
    is_large = rect_combined['width'] > 100
    
    if is_square and is_large:
        print(f"  [PASS] Shift+Alt creates large square ✓")
        return True
    else:
        print(f"  [FAIL] Square: {is_square}, Large: {is_large}")
        return False

async def main():
    print("="*60)
    print("SHAPES SHIFT-CONSTRAIN TESTING")
    print("="*60)
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        page = await browser.new_page()
        
        try:
            print("\n1. Loading Canvas...")
            await page.goto(f"{BASE_URL}/canvas", timeout=30000)
            await page.wait_for_load_state("networkidle")
            await page.wait_for_timeout(2000)
            
            # Run tests
            results = []
            results.append(await test_rectangle_shift_constraint(page))
            results.append(await test_circle_shift_constraint(page))
            results.append(await test_alt_center_draw(page))
            results.append(await test_combined_modifiers(page))
            
            # Summary
            passed = sum(results)
            total = len(results)
            
            print("\n" + "="*60)
            print("SHAPES SHIFT-CONSTRAIN RESULTS")
            print("="*60)
            print(f"  Tests Passed: {passed}/{total}")
            
            if passed == total:
                print("  [SUCCESS] All shape constraint tests passed! ✓")
                return True
            else:
                print(f"  [FAILED] {total - passed} test(s) failed")
                return False
            
        finally:
            await browser.close()

if __name__ == "__main__":
    success = asyncio.run(main())
    exit(0 if success else 1)
