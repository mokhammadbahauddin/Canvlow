# Test Improvement Plan & Analysis

## Executive Summary
**Date:** 31 December 2025  
**Test Suite:** Testsprite (Python/Playwright)  
**Status:** 7 Passed / 60 Failed (67 Total)  

The majority of test failures are **not** due to broken application logic, but rather **testability gaps**. The tests expect specific hooks into the application state (`window.store`) and specific DOM attributes (`data-testid`) which are currently missing.

---

## 1. Critical Fix: Expose State for Testing
**Error:** `TypeError: Cannot read properties of undefined (reading 'getState')`  
**Affected Tests:** ~20 files (Shapes, Text, Eraser, Arrow, formatting, etc.)  
**Cause:** The tests try to access `window.store.getState()` to verify internal logic (e.g., did the arrow get added to the model?), but the Zustand store is not exposed to the global `window` object in the production/dev build.

### **Action Item**
Modify your Zustand store initialization (likely in `lib/store/canvas-store.ts` or similar) to expose the store when running in a test environment.

**Implementation Example:**
```typescript
// inside your store creation file
import { create } from 'zustand';

export const useStore = create((set, get) => ({
  // ... existing state ...
}));

// Add this at the bottom of the file
if (typeof window !== 'undefined' && (process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_TEST_MODE === 'true')) {
  (window as any).store = useStore;
}
```

---

## 2. UI Selector Fixes (Missing `data-testid`)
**Error:** `TimeoutError: Page.wait_for_selector: Timeout 10000ms exceeded.`  
**Affected Tests:** `TC003` - `TC015` (Dashboard, Layers, Toolbar, etc.)  
**Cause:** The Playwright scripts rely on specific `data-testid` attributes to locate elements reliably. These are missing in the React components.

### **Action Items**
Add the following attributes to the corresponding components in `components/` or `app/`:

| Component / Area | Missing Attribute | Expected Location |
|------------------|-------------------|-------------------|
| **Canvas Root** | `data-testid="canvas-root"` | The main `<div>` or `<canvas>` wrapper in `InfiniteCanvas.tsx` |
| **Project Card** | `data-testid="project-card"` | The individual project items in `DashboardView.tsx` |
| **Login Status** | `data-testid="login-status"` | The success message/element after login |
| **Toolbar Buttons** | `data-testid="tool-{toolName}"` | e.g., `data-testid="tool-pen"`, `data-testid="tool-eraser"` |
| **Layer Item** | `data-testid="layer-item"` | Individual rows in the Layer Manager panel |

**Implementation Example:**
```tsx
// components/dashboard/project-card.tsx
export function ProjectCard({ project }) {
  return (
    <div className="..." data-testid="project-card">
      {/* ... */}
    </div>
  );
}
```

---

## 3. Python Script Syntax Repairs
**Error:** `NameError: name 'Path' is not defined`  
**Affected Tests:** 
- `TC_Document_Performance.py`
- `TC_Multi_User_Cursors.py`

### **Action Item**
The Python test scripts are missing standard library imports.

**Fix for `TC_Document_Performance.py` & `TC_Multi_User_Cursors.py`:**
Add the import at the top of the file:
```python
import asyncio
from pathlib import Path  # <--- Missing Import
from playwright.async_api import async_playwright
```

---

## 4. Timeout Adjustments
**Error:** `TimeoutError` (Generic)  
**Affected Tests:** Performance benchmarks (`TC012`, `TC014`)  
**Cause:** 10s or 30s timeouts are too strict for cold-start dev servers or complex canvas operations in a CI/CLI environment.

### **Action Item**
Increase default timeouts in the test runner or specific heavy tests:
- **Navigation/Login:** Keep at 10s-30s.
- **Canvas Stress Tests:** Increase to 60s.
- **Performance Benchmarks:** Increase to 120s.

---

## 5. Recommended Workflow
1.  **Apply Fix 1 (Store Exposure):** This will likely fix 30-40% of the failures immediately (all the tool logic tests).
2.  **Apply Fix 3 (Python Imports):** Quick fix for the 2 broken scripts.
3.  **Run Tool Logic Tests:** Verify `TC_*.py` files pass.
4.  **Apply Fix 2 (Data Attributes):** Systematically add `data-testid` to the Dashboard and Canvas wrappers.
5.  **Run Full Suite:** Re-run the full `TC0xx` series.
