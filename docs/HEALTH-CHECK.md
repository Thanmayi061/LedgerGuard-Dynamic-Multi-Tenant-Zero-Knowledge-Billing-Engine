# LedgerGuard Backend Health Check Guide

## Purpose
This guide explains how to verify backend and database health.

## Health Check Endpoints
- GET /health
- GET /api/v1/health

## Testing
Start the backend:

cd backend
npm run dev

In another terminal:

curl -i http://localhost:4000/health

## MongoDB Status
- connected: Database is reachable.
- disconnected: No active connection.
- error: A database error occurred.
- unconfigured: MongoDB URI is missing or invalid.

A successful ping returns pong.

## Redis Status
The application may use an in-memory fallback when Redis is unavailable.
This is not equivalent to a connection to a Redis server.

## Troubleshooting
1. Verify that the backend is running.
2. Check the /health endpoint.
3. Verify MongoDB Atlas Network Access.
4. Check DNS and network connectivity if an SRV timeout occurs.
5. Never commit .env or expose database credentials.

## Expected Healthy Response
- Application: up
- Database: connected
- Database ping: pong
