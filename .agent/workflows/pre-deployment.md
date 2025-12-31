---
description: Complete pre-deployment workflow covering testing, integration, virtualization, PWA icons, and deployment
---

# Pre-Deployment Workflow

This workflow covers all remaining tasks to make the app production-ready.

## Phase 1: Test & Fix Everything
// turbo
1. Check if dev server is running:
   ```bash
   netstat -ano | findstr :3000
   ```

2. If not running, start the dev server:
   ```bash
   npm run dev
   ```

// turbo
3. Run full E2E test suite:
   ```bash
   python testsprite_tests/TC_Full_Flow.py
   ```

4. Run payment flow test:
   ```bash
   python testsprite_tests/TC_Payment_Flow.py
   ```

5. Run canvas stress test:
   ```bash
   python testsprite_tests/TC_Canvas_Stress.py
   ```

6. Review test results and fix any failures

---

## Phase 2: Integrate ToolPropertiesPanel
1. Add ToolPropertiesPanel import to `components/canvas/infinite-canvas.tsx`
2. Render the panel inside the HUD wrapper
3. Verify settings changes reflect in drawing tools
4. Test on mobile viewport

---

## Phase 3: Dashboard Virtualization
1. Install react-window (use cmd if PowerShell blocked):
   ```bash
   cmd /c "npm install react-window @types/react-window"
   ```

2. Create `components/dashboard/virtualized-project-grid.tsx`
3. Replace project grid in DashboardView with virtualized version
4. Add intersection observer for lazy thumbnail loading
5. Run performance test:
   ```bash
   python testsprite_tests/TC_Dashboard_Performance.py
   ```

---

## Phase 4: Generate PWA Icons
1. Create base icon at 512x512 (use generate_image tool or Figma)
2. Generate icon sizes: 72, 96, 128, 144, 152, 192, 384, 512
3. Save to `public/icons/` directory
4. Create shortcut icons for manifest
5. Test PWA installation on mobile Chrome

---

## Phase 5: Deployment Prep
1. Create Vercel project or connect to existing
2. Configure environment variables in Vercel:
   - NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
   - CLERK_SECRET_KEY
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
   - STRIPE_SECRET_KEY
   - STRIPE_WEBHOOK_SECRET
   - NEXT_PUBLIC_APP_URL (production URL)

// turbo
3. Run production build test:
   ```bash
   npm run build
   ```

4. Fix any build errors
5. Configure Stripe webhook for production URL
6. Deploy and verify all flows work

---

## Verification Checklist
- [ ] All TestSprite tests pass
- [ ] ToolPropertiesPanel working
- [ ] Dashboard handles 100+ projects smoothly
- [ ] PWA installable on mobile
- [ ] Production build succeeds
- [ ] Stripe payments work in production
- [ ] Auth flow works end-to-end
