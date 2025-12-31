import asyncio
from playwright.async_api import async_playwright, expect

async def run_test():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-web-security"])
        context = await browser.new_context()
        page = await context.new_page()
        
        # 1. Navigate
        print("Navigating to app...")
        await page.goto("http://localhost:3000/?test=true", wait_until="networkidle")
        
        # 2. Enter Project (Click "Start Studying" or "New Drawing")
        # Assuming we start at Dashboard or Landing. URL ?test=true might put us in Dashboard.
        # Check if we are on Dashboard
        try:
            await page.wait_for_selector('[data-testid="project-card"]', timeout=5000)
            print("Dashboard detected.")
            # Click the first project or create new
            await page.click('[data-testid="project-card"]')
        except:
            print("Project card not found, trying to create new...")
            try:
                await page.click('button:has-text("Start Studying")')
            except:
                pass
        
        # Wait for Canvas
        print("Waiting for canvas root...")
        await page.wait_for_selector('[data-testid="canvas-root"]', timeout=10000)
        
        # 3. Select Pen Tool
        print("Selecting Pen Tool...")
        # Assuming there is a UI button for Pen. 
        # If not, we can hotkey 'P' or use the store.
        # Let's try pressing 'p'
        await page.keyboard.press("p")
        
        # 4. Draw a Stroke
        print("Drawing stroke...")
        canvas = page.locator('[data-testid="canvas-root"]')
        box = await canvas.bounding_box()
        center_x = box["x"] + box["width"] / 2
        center_y = box["y"] + box["height"] / 2
        
        await page.mouse.move(center_x, center_y)
        await page.mouse.down()
        await page.mouse.move(center_x + 100, center_y + 100, steps=10)
        await page.mouse.up()
        
        # 5. Verify Path Count
        print("Verifying path creation...")
        # We can evaluate the store state
        path_count = await page.evaluate("""() => {
            const state = JSON.parse(localStorage.getItem('canvas-storage'));
            // Note: zustand might not sync to localstorage instantly if not persisted, 
            // but we can check the DOM or hook into the store if exposed.
            // Better: Check for the 'Pressure Sensitivity Activated' toast or marker 
            // which fires in DrawingInteractionLayer if pressure > 0
            return document.querySelector('[data-testid="test-marker-pressure-sensitivity-detected"]') ? 1 : 0;
        }""")
        
        # Ideally, we should expose the store count for testing.
        # Let's check if <path> elements exist in the SVG
        # The InfiniteCanvas renders <DocumentLayer>, <DrawingLayer> inside an SVG.
        # <DrawingLayer> renders paths.
        
        await page.wait_for_timeout(1000) # Wait for flush
        
        path_elements = await page.locator('svg g path').count()
        print(f"Found {path_elements} SVG path elements.")
        
        if path_elements > 0:
            print("SUCCESS: Strokes are visible.")
        else:
            print("FAILURE: No strokes found.")
            # Capture screenshot
            await page.screenshot(path="testsprite_tests/tmp/stroke_fail.png")
            raise AssertionError("No strokes drawn.")

asyncio.run(run_test())
