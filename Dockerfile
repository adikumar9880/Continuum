# Multi-stage build for Continuum

# Stage 1: Build frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

# Stage 2: Runtime - Python with built frontend
FROM python:3.13-slim

WORKDIR /app

# Copy startup script
COPY start.sh ./
RUN chmod +x ./start.sh

# Copy backend code and model
COPY backend/ ./backend/

# Install curl for debugging
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy pre-built frontend from stage 1
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Expose port
EXPOSE 8000

# Set PYTHONUNBUFFERED for real-time logs
ENV PYTHONUNBUFFERED=1

# Run startup script
CMD ["./start.sh"]
