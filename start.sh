#!/bin/bash

# YouTube Study Assistant - Startup Script
# Starts both the Python backend and Node.js frontend

echo "Starting YouTube Study Assistant..."

# Start Python backend on port 5001
echo "Starting Python backend on port 5001..."
python -m uvicorn backend.main:app --host 0.0.0.0 --port 5001 &
PYTHON_PID=$!

# Wait for Python backend to start
sleep 2

# Start Node.js frontend on port 5000
echo "Starting Node.js frontend on port 5000..."
npm run dev &
NODE_PID=$!

# Handle shutdown
cleanup() {
    echo "Shutting down..."
    kill $PYTHON_PID 2>/dev/null
    kill $NODE_PID 2>/dev/null
    exit 0
}

trap cleanup SIGINT SIGTERM

# Wait for either process to exit
wait
