@echo off
REM Creates .github\workflows and moves workflow templates into place
if not exist ".github\workflows" (
  mkdir ".github\workflows"
)
if exist "ci-workflow.yml" (
  move /Y "ci-workflow.yml" ".github\workflows\ci.yml"
)
if exist "bundle-check-workflow.yml" (
  move /Y "bundle-check-workflow.yml" ".github\workflows\bundle-check.yml"
)
if exist "lighthouse-workflow.yml" (
  move /Y "lighthouse-workflow.yml" ".github\workflows\lighthouse.yml"
)
echo Workflows moved to .github\workflows (if files existed)
pause