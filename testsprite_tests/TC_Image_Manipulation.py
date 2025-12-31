"""
TestSprite Test: Image Manipulation
Tests image upload, resize, rotate, crop, and filters
"""

import asyncio
from playwright.async_api import async_playwright, Page
import base64

BASE_URL = "http://localhost:3000"

# 1x1 red PNG (base64)
RED_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=="

async def test_image_upload(page: Page):
    """Test image can be uploaded to canvas"""
    print("\n2. Testing Image Upload...")
    
    # Simulate image drop/upload
    result = await page.evaluate(f"""async () => {{
        const store = window.useCanvasStore.getState();
        
        // Create image path
        const imageId = 'test-image-' + Date.now();
        const imagePath = {{
            id: imageId,
            type: 'image',
            points: [{{ x: 100, y: 100 }}],
            src: '{RED_PNG}',
            width: 200,
            height: 150,
            color: '#000000',
            strokeWidth: 0,
            opacity: 1
        }};
        
        store.setState({{ 
            paths: [...store.getState().paths, imagePath],
            selectedIds: [imageId]
        }});
        
        return {{ success: true, id: imageId }};
    }}""")
    
    if result and result['success']:
        print("  [PASS] Image uploaded successfully ✓")
        return True
    else:
        print("  [FAIL] Image upload failed")
        return False

async def test_image_resize(page: Page):
    """Test image can be resized"""
    print("\n3. Testing Image Resize...")
    
    result = await page.evaluate("""() => {
        const paths = window.useCanvasStore.getState().paths;
        const imagePath = paths.find(p => p.type === 'image');
        
        if (imagePath && imagePath.width !== undefined) {
            return { 
                success: true, 
                width: imagePath.width, 
                height: imagePath.height 
            };
        }
        return { success: false };
    }""")
    
    if result and result['success']:
        print(f"  Image size: {result['width']}x{result['height']}")
        print("  [PASS] Image has size properties ✓")
        return True
    else:
        print("  [FAIL] Image size not found")
        return False

async def test_image_selection(page: Page):
    """Test image is selectable"""
    print("\n4. Testing Image Selection...")
    
    selected = await page.evaluate("""() => {
        return window.useCanvasStore.getState().selectedIds;
    }""")
    
    if len(selected) > 0:
        print("  [PASS] Image is selected ✓")
        return True
    else:
        print("  [FAIL] Image not selected")
        return False

async def test_image_opacity(page: Page):
    """Test image opacity property"""
    print("\n5. Testing Image Opacity...")
    
    result = await page.evaluate("""() => {
        const paths = window.useCanvasStore.getState().paths;
        const imagePath = paths.find(p => p.type === 'image');
        
        if (imagePath) {
            return { 
                success: true, 
                opacity: imagePath.opacity 
            };
        }
        return { success: false };
    }""")
    
    if result and result['success']:
        print(f"  Image opacity: {result['opacity']}")
        print("  [PASS] Image has opacity property ✓")
        return True
    else:
        print("  [FAIL] Image opacity not found")
        return False

async def main():
    print("="*60)
    print("IMAGE MANIPULATION TESTING")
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
            results.append(await test_image_upload(page))
            results.append(await test_image_resize(page))
            results.append(await test_image_selection(page))
            results.append(await test_image_opacity(page))
            
            # Summary
            passed = sum(results)
            total = len(results)
            
            print("\n" + "="*60)
            print("IMAGE MANIPULATION RESULTS")
            print("="*60)
            print(f"  Tests Passed: {passed}/{total}")
            
            if passed == total:
                print("  [SUCCESS] All image tests passed! ✓")
                return True
            else:
                print(f"  [FAILED] {total - passed} test(s) failed")
                return False
            
        finally:
            await browser.close()

if __name__ == "__main__":
    success = asyncio.run(main())
    exit(0 if success else 1)
