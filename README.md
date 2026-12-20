# GoKart

Food delivery platform with real-time tracking and AI-powered recommendations.

Tagline: **Food that matches your mood.**

## Tech Stack
- Frontend: React + Tailwind CSS + Framer Motion
- Backend: Node.js + Express.js + Socket.io
- Database: MongoDB Atlas (via `MONGO_URI`)
- Auth: JWT + bcrypt
- Payment: Dummy UPI/Card/COD flow
- AI: Rule-based suggestion engine using mood, taste, budget, weather, time, and past orders

## Project Structure
```txt
GO Kart/
  backend/
    src/
      config/
      controllers/
      middleware/
      models/
      routes/
      seed/
      services/
      sockets/
      utils/
  frontend/
    src/
      api/
      components/
      context/
      pages/
      store/
  docs/
    API.md
```

## Setup
1. Create env files:
   - `backend/.env` from `backend/.env.example`
   - `frontend/.env` from `frontend/.env.example`
2. Install dependencies:
   - `cd backend && npm install`
   - `cd ../frontend && npm install`
3. Seed data:
   - `cd backend && npm run seed`
4. Run backend:
   - `npm run dev`
5. Run frontend:
   - `cd ../frontend && npm run dev`

## Demo Credentials (from seed)
- Admin account: `admin@gokart.com`. From the backend directory run `npm run reset-admin` in a private terminal to issue a new password and invalidate existing sessions. The demo admin password is disabled.
- User: `user@gokart.com` / `User@123`
- Restaurant: `owner1@gokart.com` / `Owner@123`
- Delivery: create via registration role `delivery`

## Main Features
- User auth, profile, addresses, favourites, cart, checkout, orders, tracking
- Restaurant dashboard: manage menu, handle orders, update statuses
- Delivery dashboard: accept assigned orders, update delivery status
- Admin dashboard with metrics and analytics bars
- Real-time updates through Socket.io:
  - restaurant new-order event
  - cross-role order status update event
- AI assistant page:
  - recommendation cards
  - smart combo suggestions
  - surprise mode

## Dummy Payment
- Methods: UPI, Card, COD
- Test Card:
  - Number: `4242424242424242`
  - Expiry: `12/30`
  - CVV: `123`
- Invoice/receipt data returned from backend.

## Deployment

### Backend on Render
1. Create Web Service from `backend` folder.
2. Build command: `npm install`
3. Start command: `npm start`
4. Add env vars:
   - `MONGO_URI`
   - `JWT_SECRET`
   - `JWT_EXPIRES_IN`
   - `FRONTEND_URL`
   - `NODE_ENV=production`

### Frontend on Vercel
1. Import `frontend` folder as Vercel project.
2. Build command: `npm run build`
3. Output directory: `dist`
4. Add env vars:
   - `VITE_API_URL=https://<render-backend-url>/api`
   - `VITE_SOCKET_URL=https://<render-backend-url>`

## API Reference
- Full endpoints: [docs/API.md](/c:/Users/GOLDY SHARMA/OneDrive/Desktop/GO Kart/docs/API.md)

## Notes
- Cloudinary config is included in backend for image upload extension.
- Current seed uses high-quality Unsplash images for HD food cards.
- Architecture is modular and ready for scaling to microservices later.

