#!/usr/bin/env bash

# Angel Chien V5
# Phase 0 - JavaScript Syntax Validation

set -euo pipefail

echo "[V5] Starting JavaScript syntax validation"

# Check all JavaScript files in assets
while IFS= read -r -d '' file; do
    echo "[CHECK] $file"
    node --check "$file"
done < <(find assets -type f -name "*.js" -print0)

echo "[PASS] All JavaScript syntax checks completed"
