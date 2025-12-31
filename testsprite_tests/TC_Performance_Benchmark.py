import asyncio
from playwright.async_api import async_playwright

BASE_URL = "http://localhost:3000"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False, args=["--no-sandbox"])
        page = await browser.new_page(viewport={"width": 1280, "height": 800})
        
        try:
            print("--- STARTING PERFORMANCE BENCHMARK ---")
            
            # 1. Navigation & Onboarding
            await page.goto(BASE_URL + "/?test=true", timeout=30000)
            await page.wait_for_load_state("networkidle")
            
            # Handle Onboarding
            for i in range(4):
                try:
                    next_btn = page.get_by_test_id("onboarding-next").first
                    if await next_btn.is_visible(timeout=500):
                        await next_btn.click()
                        await asyncio.sleep(0.2)
                except:
                    pass
            
            # Open Project
            try:
                project_card = page.get_by_test_id("project-card").first
                await project_card.click(timeout=5000)
                await asyncio.sleep(2)
            except:
                print("[WARN] Could not find project card, assuming already on canvas")

            await asyncio.sleep(1)
            print("[OK] Canvas Loaded")

            # 2. Baseline FPS Measurement
            print("Measuring Baseline FPS...")
            baseline_fps = await page.evaluate("""
                async () => {
                    return new Promise(resolve => {
                        let frames = 0;
                        const startTime = performance.now();
                        function loop() {
                            frames++;
                            if (performance.now() - startTime < 1000) {
                                requestAnimationFrame(loop);
                            } else {
                                resolve(frames);
                            }
                        }
                        requestAnimationFrame(loop);
                    })
                }
            """)
            print(f"  > Baseline FPS: {baseline_fps}")

            # 3. DOM Node Count (Baseline)
            node_count_start = await page.evaluate("document.getElementsByTagName('*').length")
            print(f"  > Baseline DOM Nodes: {node_count_start}")

            # 4. Stress Test: Add 1000 Vector Paths
            print("Injecting 1000 Vector Paths...")
            render_time = await page.evaluate("""
                async () => {
                    // Wait for store to be exposed
                    const waitForStore = () => new Promise(resolve => {
                        if (window.useCanvasStore) return resolve();
                        const i = setInterval(() => {
                            if (window.useCanvasStore) {
                                clearInterval(i);
                                resolve();
                            }
                        }, 100);
                    });
                    
                    await waitForStore();
                    
                    const store = window.useCanvasStore;
                    const paths = Array.from({length: 1000}).map((_, i) => ({
                        id: `perf-${i}`,
                        type: 'path',
                        points: Array.from({length: 10}).map(() => ({
                            x: Math.random() * 2000, 
                            y: Math.random() * 2000
                        })),
                        color: '#000',
                        strokeWidth: 2,
                        opacity: 1
                    }));
                    
                    const start = performance.now();
                    store.setState(state => ({ paths: [...state.paths, ...paths] }));
                    
                    // Force a layout/paint check
                    return new Promise(resolve => {
                        requestAnimationFrame(() => {
                            setTimeout(() => {
                                resolve(performance.now() - start);
                            }, 0);
                        });
                    });
                }
            """)
            print(f"  > Render Time (1000 paths): {render_time:.2f} ms")
            
            await asyncio.sleep(2)

            # 5. Loaded FPS Measurement
            print("Measuring Loaded FPS (with 1000 paths)...")
            loaded_fps = await page.evaluate("""
                async () => {
                    // Simulate interaction during measurement
                    const startPan = performance.now();
                    const interval = setInterval(() => {
                        // Jiggle pan to force React updates
                        if (window.useCanvasStore) {
                           const s = window.useCanvasStore.getState();
                           s.setPan(s.panX + (Math.random()-0.5), s.panY + (Math.random()-0.5));
                        }
                    }, 16);

                    return new Promise(resolve => {
                        let frames = 0;
                        const startTime = performance.now();
                        function loop() {
                            frames++;
                            if (performance.now() - startTime < 1000) {
                                requestAnimationFrame(loop);
                            } else {
                                clearInterval(interval);
                                resolve(frames);
                            }
                        }
                        requestAnimationFrame(loop);
                    })
                }
            """)
            print(f"  > Loaded FPS: {loaded_fps}")
            
            # 6. DOM Node Count (Loaded)
            node_count_end = await page.evaluate("document.getElementsByTagName('*').length")
            print(f"  > Loaded DOM Nodes: {node_count_end}")
            print(f"  > Node Increase: {node_count_end - node_count_start}")

            # 7. Analysis
            print("-" * 30)
            print("BENCHMARK RESULTS:")
            print(f"FPS Drop: {baseline_fps - loaded_fps} frames")
            if loaded_fps < 30:
                print("[FAIL] Performance is CRITICAL (< 30 FPS)")
            elif loaded_fps < 50:
                print("[WARN] Performance is DEGRADED (< 50 FPS)")
            else:
                print("[PASS] Performance is ACCEPTABLE (> 50 FPS)")
            print("-" * 30)

        except Exception as e:
            print(f"[ERROR] Benchmark failed: {e}")
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
