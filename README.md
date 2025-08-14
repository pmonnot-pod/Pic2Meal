# Fridge to MealPrep

A smart meal planning app that generates personalized meal plans from photos of your fridge, pantry, and freezer.

## Quick Start

### Prerequisites
- Node.js 18+ 
- pnpm

### Development Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Start the API server:**
   ```bash
   cd apps/api
   pnpm dev
   ```
   The API will run on http://localhost:4000

3. **Start the web app (in a new terminal):**
   ```bash
   cd apps/web
   pnpm dev
   ```
   The web app will run on http://localhost:3000

4. **Open your browser:**
   Navigate to http://localhost:3000 to see the app

### Important Notes

- **Both servers must be running** for the app to work properly
- The API server provides the meal plan data
- The web app fetches data from the API
- If you see "Loading meal plan..." indefinitely, check that the API server is running on port 4000

## Project Structure

- `apps/api/` - Fastify API server with meal planning logic
- `apps/web/` - Next.js web application
- `packages/` - Shared packages and contracts

## Features

- 📸 Photo capture for fridge, pantry, and freezer
- 🍽️ Personalized meal preferences and constraints
- 📋 AI-generated meal plans
- 📱 Mobile-optimized interface
- 🔄 Real-time data fetching with React Query

## Troubleshooting

### "Nothing showing in Latest Plan page"
- Ensure both servers are running
- Check that the API server is accessible at http://localhost:4000
- Verify the web app can reach the API (check browser network tab)
- Look for CORS errors in the browser console

### API Connection Issues
- Verify the API server is running on port 4000
- Check that `NEXT_PUBLIC_API_URL` is set correctly in `.env.local`
- Ensure no firewall or antivirus is blocking the connection


