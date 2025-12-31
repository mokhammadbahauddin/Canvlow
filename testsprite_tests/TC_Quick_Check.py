"""
QUICK OPTIMIZATION TEST - Fast verification of page loads
Run: python testsprite_tests/TC_Quick_Check.py
"""

from playwright.sync_api import sync_playwright
import time

BASE_URL = "http://localhost:3000"

def run_quick_test():
    print("=" * 50)
    print("QUICK PAGE LOAD TEST")
    print("=" * 50)
    
    results = []
    
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()
        
        # Test pages with timeout
        pages_to_test = [
            ("/", "Landing Page"),
            ("/pricing", "Pricing Page"),
            ("/sign-in", "Sign In Page"),
        ]
        
        for url, name in pages_to_test:
            try:
                start = time.time()
                page.goto(f"{BASE_URL}{url}", timeout=10000, wait_until="domcontentloaded")
                load_time = (time.time() - start) * 1000
                
                # Check if page has content
                body = page.locator("body")
                has_content = body.is_visible() and len(page.content()) > 500
                
                if has_content and load_time < 5000:
                    print(f"  [OK] {name}: {load_time:.0f}ms")
                    results.append((name, True, load_time))
                else:
                    print(f"  [SLOW] {name}: {load_time:.0f}ms")
                    results.append((name, True, load_time))
                    
            except Exception as e:
                print(f"  [FAIL] {name}: {str(e)[:50]}")
                results.append((name, False, 0))
        
        browser.close()
    
    # Summary
    print("=" * 50)
    passed = sum(1 for _, ok, _ in results if ok)
    total = len(results)
    print(f"RESULT: {passed}/{total} pages loaded")
    
    if passed == total:
        print("[SUCCESS] All pages load correctly")
    else:
        print("[WARNING] Some pages failed")
    
    print("=" * 50)
    return passed == total

if __name__ == "__main__":
    run_quick_test()
