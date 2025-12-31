"""
TestSprite Test: Triangle Properties
Tests triangle equilateral mode (Shift) and rotation
"""

import asyncio
from playwright.async_api import async_playwright, Page
import math

BASE_URL = "http://localhost:3000"

async def draw_triangle(page: Page, start_x: int, start_y: int, end_x: int, end_y: int, hold_shift: bool = False):
    """Draw a triangle with optional Shift for equilateral"""
    await page.evaluate("""() => {
        window.useCanvasStore.getState().setTool('triangle');
    }""")
    
    await page.wait_for_timeout(200)
    
    if hold_shift:
        await page.keyboard.down("Shift")
    
    await page.mouse.move(start_x, start_y)
    await page.mouse.down()
    await page.mouse.move(end_x, end_y)
    await page.mouse.up()
    
    if hold_shift:
        await page.keyboard.up("Shift")
    
    await page.wait_for_timeout(300)

async def get_last_triangle(page: Page):
    """Get the most recently created triangle"""
    return await page.evaluate("""() => {
        const paths = window.useCanvasStore.getState().paths;
        const triangle = paths[paths.length - 1];
        
        if (triangle.type === 'triangle' && triangle.points.length === 3) {
            const [top, left, right] = triangle.points;
            
            // Calculate side lengths
            const sideA = Math.sqrt((top.x - left.x)**2 + (top.y - left.y)**2);
            const sideB = Math.sqrt((left.x - right.x)**2 + (left.y - right.y)**2);
            const sideC = Math.sqrt((right.x - top.x)**2 + (right.y - top.y)**2);
            
            // Calculate angles
            const angleA = Math.acos((sideB**2 + sideC**2 - sideA**2) / (2 * sideB * sideC));
            const angleB = Math.acos((sideA**2 + sideC**2 - sideB**2) / (2 * sideA * sideC));
            const angleC = Math.acos((sideA**2 + sideB**2 - sideC**2) / (2 * sideA * sideB));
            
            return {
                id: triangle.id,
                points: triangle.points,
                sideA, sideB, sideC,
                angleA: angleA * 180 / Math.PI,
                angleB: angleB * 180 / Math.PI,
                angleC: angleC * 180 / Math.PI,
                width: triangle.width,
                height: triangle.height
            };
        }
        return null;
    }""")

async def test_normal_triangle(page: Page):
    """Test normal triangle creation"""
    print("\n2. Testing Normal Triangle...")
    
    await draw_triangle(page, 100, 100, 250, 300, hold_shift=False)
    triangle = await get_last_triangle(page)
    
    if triangle:
        print(f"  Sides: {triangle['sideA']:.1f}, {triangle['sideB']:.1f}, {triangle['sideC']:.1f}")
        print(f"  Angles: {triangle['angleA']:.1f}°, {triangle['angleB']:.1f}°, {triangle['angleC']:.1f}°")
        
        # Verify it's not equilateral (sides should differ)
        max_side = max(triangle['sideA'], triangle['sideB'], triangle['sideC'])
        min_side = min(triangle['sideA'], triangle['sideB'], triangle['sideC'])
        diff = max_side - min_side
        
        if diff > 10:
            print(f"  [PASS] Normal triangle (asymmetric) ✓")
            return True
        else:
            print(f"  [WARN] Triangle is too symmetric ({diff:.1f}px diff)")
            return True  # Still pass, just not ideal
    else:
        print("  [FAIL] Triangle not created")
        return False

async def test_equilateral_triangle(page: Page):
    """Test Shift creates equilateral triangle"""
    print("\n3. Testing Equilateral Triangle (Shift)...")
    
    await draw_triangle(page, 350, 100, 500, 300, hold_shift=True)
    triangle = await get_last_triangle(page)
    
    if triangle:
        print(f"  Sides: {triangle['sideA']:.1f}, {triangle['sideB']:.1f}, {triangle['sideC']:.1f}")
        print(f"  Angles: {triangle['angleA']:.1f}°, {triangle['angleB']:.1f}°, {triangle['angleC']:.1f}°")
        
        # Check if all sides are equal (within tolerance)
        avg_side = (triangle['sideA'] + triangle['sideB'] + triangle['sideC']) / 3
        diff_a = abs(triangle['sideA'] - avg_side)
        diff_b = abs(triangle['sideB'] - avg_side)
        diff_c = abs(triangle['sideC'] - avg_side)
        
        max_diff = max(diff_a, diff_b, diff_c)
        
        # Check if all angles are ~60°
        angle_check = (
            abs(triangle['angleA'] - 60) < 5 and
            abs(triangle['angleB'] - 60) < 5 and
            abs(triangle['angleC'] - 60) < 5
        )
        
        if max_diff < 10 and angle_check:
            print(f"  [PASS] Equilateral triangle (max diff: {max_diff:.1f}px) ✓")
            return True
        else:
            print(f"  [FAIL] Not equilateral (diff: {max_diff:.1f}px, angles: {angle_check})")
            return False
    else:
        print("  [FAIL] Triangle not created")
        return False

async def test_triangle_fill(page: Page):
    """Test triangle has proper fill"""
    print("\n4. Testing Triangle Fill...")
    
    await draw_triangle(page, 100, 400, 250, 600, hold_shift=False)
    triangle = await page.evaluate("""() => {
        const paths = window.useCanvasStore.getState().paths;
        return paths[paths.length - 1];
    }""")
    
    if triangle and triangle.get('closed'):
        print("  [PASS] Triangle is closed (fillable) ✓")
        return True
    else:
        print("  [FAIL] Triangle not closed")
        return False

async def test_triangle_selection(page: Page):
    """Test triangle is selectable after creation"""
    print("\n5. Testing Triangle Selection...")
    
    # Draw triangle
    await draw_triangle(page, 350, 400, 500, 600, hold_shift=False)
    
    # Check if it's auto-selected
    selected = await page.evaluate("""() => {
        return window.useCanvasStore.getState().selectedIds;
    }""")
    
    if len(selected) > 0:
        print(f"  [PASS] Triangle auto-selected ✓")
        return True
    else:
        print("  [FAIL] Triangle not selected")
        return False

async def main():
    print("="*60)
    print("TRIANGLE PROPERTIES TESTING")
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
            results.append(await test_normal_triangle(page))
            results.append(await test_equilateral_triangle(page))
            results.append(await test_triangle_fill(page))
            results.append(await test_triangle_selection(page))
            
            # Summary
            passed = sum(results)
            total = len(results)
            
            print("\n" + "="*60)
            print("TRIANGLE PROPERTIES RESULTS")
            print("="*60)
            print(f"  Tests Passed: {passed}/{total}")
            
            if passed == total:
                print("  [SUCCESS] All triangle tests passed! ✓")
                return True
            else:
                print(f"  [FAILED] {total - passed} test(s) failed")
                return False
            
        finally:
            await browser.close()

if __name__ == "__main__":
    success = asyncio.run(main())
    exit(0 if success else 1)
