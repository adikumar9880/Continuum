#!/bin/sh
# Startup script with better error handling and logging

set -e  # Exit on error

echo "=========================================="
echo "Continuum API - Railway Startup"
echo "=========================================="
echo "Working directory: $(pwd)"
echo "Python version: $(python --version)"
echo "Uvicorn check: $(python -m uvicorn --version)"

# Navigate to backend
cd /app/backend
echo "Changed to: $(pwd)"

# List the main.py to confirm it exists
echo "main.py exists: $(test -f main.py && echo 'YES' || echo 'NO')"
echo "routes/ exists: $(test -d routes && echo 'YES' || echo 'NO')"
echo "services/ exists: $(test -d services && echo 'YES' || echo 'NO')"
echo "model/ exists: $(test -d model && echo 'YES' || echo 'NO')"

echo ""
echo "Starting uvicorn server..."
echo "=========================================="

# Start uvicorn with verbose output
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --log-level info
