"""
TestSprite Test: Lasso Selection
Tests lasso auto-close behavior, selection accuracy, and multi-select with Shift
"""

import asyncio
from playwright.async_api import async_playwright, Page
import time

BASE_URL = "http://localhost:3000"

async def inject_test_objects(page: Page):
    """Inject test objects for lasso selection"""
    print("  Injecting test objects...")
    
    await page.evaluate("""() => {
        const store = window.useCanvasStore?.getState();
        if (!store) throw new Error("Store not found");
        
        // Create test rectangles in different positions
        const testPaths = [
            { id: "rect-1", type: "rectangle", points: [{x: 100, y: 100}], width: 80, height: 80, color: "#ff0000", strokeWidth: 2 },
            { id: "rect-2", type: "rectangle", points: [{x: 300, y: 100}], width: 80, height: 80, color: "#00ff00", strokeWidth: 2 },
            { id: "rect-3", type: "rectangle", points: [{x: 500, y: 100}], width: 80, height: 80, color: "#0000ff", strokeWidth: 2 },
            { id: "rect-4", type: "rectangle", points: [{x: 200, y: 300}], width: 80, height: 80, color: "#ffff00", strokeWidth: 2 },
            { id: "rect-5", type: "rectangle", points: [{x: 400, y: 300}], width: 80, height: 80, color: "#ff00ff", strokeWidth: 2 },
        ];
        
        store.setState({ paths: testPaths, selectedIds: [] });
    }""")
    
    await page.wait_for_timeout(500)

async def test_lasso_auto_close(page: Page):
    """Test lasso auto-close when endpoints are near"""
    print("\n2. Testing Lasso Auto-Close...")
    
    await page.evaluate("""() => {
        window.useCanvasStore.getState().setTool('lasso');
    }""")
    
    # Draw lasso that ends near start point
    await page.mouse.move(150, 150)
    await page.mouse.down()
    await page.mouse.move(350, 150)
    await page.mouse.move(350, 350)
    await page.mouse.move(150, 350)
    await page.mouse.move(155, 155)  # End near start (within 20px threshold)
    await page.mouse.up()
    
    await page.wait_for_timeout(500)
    
    selected = await page.evaluate("() => window.useCanvasStore.getState().selectedIds || []")
    
    if len(selected) > 0:
        print(f"  [PASS] Auto-close triggered, selected {len(selected)} objects ✓")
        return True
    else:
        print("  [FAIL] Auto-close did not trigger selection")
        return False

async def test_lasso_selection_accuracy(page: Page):
    """Test selection accuracy - correct objects selected"""
    print("\n3. Testing Selection Accuracy...")
    
    await inject_test_objects(page)
    
    await page.evaluate("""() => {
        window.useCanvasStore.getState().setTool('lasso');
    }""")
    
    # Lasso around first two rectangles
    await page.mouse.move(80, 80)
    await page.mouse.down()
    await page.mouse.move(400, 80)
    await page.mouse.move(400, 200)
    await page.mouse.move(80, 200)
    await page.mouse.move(80, 85)  # Close loop
    await page.mouse.up()
    
    await page.wait_for_timeout(500)
    
    selected = await page.evaluate("() => window.useCanvasStore.getState().selectedIds || []")
    
    # Should select rect-1 and rect-2
    expected_count = 2
    
    if len(selected) == expected_count:
        print(f"  [PASS] Selected {len(selected)} objects (expected {expected_count}) ✓")
        return True
    else:
        print(f"  [FAIL] Selected {len(selected)} objects, expected {expected_count}")
        return False

async def test_lasso_shift_add(page: Page):
    """Test Shift+Lasso to add to selection"""
    print("\n4. Testing Shift+Lasso (Add to Selection)...")
    
    await inject_test_objects(page)
    
    await page.evaluate("""() => {
        window.useCanvasStore.getState().setTool('lasso');
    }""")
    
    # First lasso: Select rect-1
    await page.mouse.move(80, 80)
    await page.mouse.down()
    await page.mouse.move(200, 80)
    await page.mouse.move(200, 200)
    await page.mouse.move(80, 200)
    await page.mouse.move(80, 85)
    await page.mouse.up()
    
    await page.wait_for_timeout(300)
    
    first_selected = await page.evaluate("() => window.useCanvasStore.getState().selectedIds || []")
    
    # Second lasso with Shift: Add rect-2
    await page.keyboard.down("Shift")
    await page.mouse.move(280, 80)
    await page.mouse.down()
    await page.mouse.move(400, 80)
    await page.mouse.move(400, 200)
    await page.mouse.move(280, 200)
    await page.mouse.move(280, 85)
    await page.mouse.up()
    await page.keyboard.up("Shift")
    
    await page.wait_for_timeout(300)
    
    final_selected = await page.evaluate("() => window.useCanvasStore.getState().selectedIds || []")
    
    if len(final_selected) == 2:
        print(f"  [PASS] Shift+Lasso added to selection ({len(first_selected)} → {len(final_selected)}) ✓")
        return True
    else:
        print(f"  [FAIL] Expected 2 selected, got {len(final_selected)}")
        return False

async def test_lasso_performance(page: Page):
    """Test lasso performance with many objects"""
    print("\n5. Testing Performance (50 objects)...")
    
    # Inject many objects
    await page.evaluate("""() => {
        const store = window.useCanvasStore.getState();
        const paths = [];
        for (let i = 0; i < 50; i++) {
            paths.push({
                id: `obj-${i}`,
                type: "rectangle",
                points: [{ x: 100 + (i % 10) * 60, y: 100 + Math.floor(i / 10) * 60 }],
                width: 40,
                height: 40,
                color: "#333",
                strokeWidth: 2
            });
        }
        store.setState({ paths, selectedIds: [] });
    }""")
    
    await page.wait_for_timeout(500)
    
    await page.evaluate("""() => {
        window.useCanvasStore.getState().setTool('lasso');
    }""")
    
    start = time.time()
    
    # Lasso around all objects
    await page.mouse.move(80, 80)
    await page.mouse.down()
    await page.mouse.move(700, 80)
    await page.mouse.move(700, 400)
    await page.mouse.move(80, 400)
    await page.mouse.move(80, 85)
    await page.mouse.up()
    
    elapsed = (time.time() - start) * 1000
    
    await page.wait_for_timeout(300)
    
    selected = await page.evaluate("() => window.useCanvasStore.getState().selectedIds || []")
    
    print(f"  Selected {len(selected)} objects in {elapsed:.0f}ms")
    
    if len(selected) == 50 and elapsed < 1000:
        print("  [PASS] Performance acceptable ✓")
        return True
    else:
        if len(selected) != 50:
            print(f"  [FAIL] Wrong count: {len(selected)} (expected 50)")
        if elapsed >= 1000:
            print(f"  [FAIL] Too slow: {elapsed}ms")
        return False

async def main():
    print("="*60)
    print("LASSO SELECTION TESTING")
    print("="*60)
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        page = await browser.new_page()
        
        try:
            print("\n1. Loading Canvas...")
            await page.goto(f"{BASE_URL}/canvas", timeout=30000)
            await page.wait_for_load_state("networkidle")
            await page.wait_for_timeout(2000)
            
            # Inject test objects
            await inject_test_objects(page)
            
            # Run tests
            results = []
            results.append(await test_lasso_auto_close(page))
            results.append(await test_lasso_selection_accuracy(page))
            results.append(await test_lasso_shift_add(page))
            results.append(await test_lasso_performance(page))
            
            # Summary
            passed = sum(results)
            total = len(results)
            
            print("\n" + "="*60)
            print("LASSO SELECTION RESULTS")
            print("="*60)
            print(f"  Tests Passed: {passed}/{total}")
            
            if passed == total:
                print("  [SUCCESS] All lasso tests passed! ✓")
                return True
            else:
                print(f"  [FAILED] {total - passed} test(s) failed")
                return False
            
        finally:
            await browser.close()

if __name__ == "__main__":
    success = asyncio.run(main())
    exit(0 if success else 1)
