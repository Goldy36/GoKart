# Restaurant Owner System - Quick Setup Guide

## Prerequisites

- Node.js (v14+)
- MongoDB (local or Atlas)
- npm or yarn

## Backend Setup

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Environment Variables
Create `.env` file in backend directory:
```
MONGO_URI=mongodb://localhost:27017/gokart
JWT_SECRET=your_jwt_secret_key_here
PORT=3000
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

### 3. Start Backend Server
```bash
npm run dev
```

The backend will start on `http://localhost:3000`

---

## Frontend Setup

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Environment Variables
Create `.env` file in frontend directory:
```
VITE_API_URL=http://localhost:3000/api
```

### 3. Start Frontend Development Server
```bash
npm run dev
```

The frontend will start on `http://localhost:5173`

---

## Access the Portal

### Restaurant Owner Portal

1. **Register as Owner:**
   - Go to `http://localhost:5173/portal/register`
   - Provide restaurant ID (use existing restaurant from database)
   - Create login credentials
   - Submit

2. **Login to Portal:**
   - Go to `http://localhost:5173/portal/login`
   - Enter login ID and password
   - Click "Sign In"

3. **Navigate Portal:**
   - Dashboard: View statistics
   - Orders: Manage all orders
   - Menu: Add/edit food items
   - Analytics: View sales trends
   - Settings: Update profile

---

## Database Setup

### Create Indexes

```javascript
// In MongoDB shell or Atlas UI
use gokart

// RestaurantOwner indexes
db.restaurantowners.createIndex({ loginId: 1 }, { unique: true })
db.restaurantowners.createIndex({ email: 1 }, { unique: true })
db.restaurantowners.createIndex({ restaurant: 1 }, { unique: true })

// SalesAnalytics indexes
db.salesanalytics.createIndex({ restaurant: 1, date: -1 })
db.salesanalytics.createIndex({ date: 1 })
```

### Sample Data

```javascript
// Create a sample restaurant owner
db.restaurantowners.insertOne({
  restaurant: ObjectId("your_restaurant_id"),
  loginId: "testrestaurant",
  passwordHash: "hashed_password", // Will be hashed by bcrypt
  fullName: "Test Restaurant Owner",
  email: "owner@testrestaurant.com",
  phone: "9999999999",
  isActive: true,
  createdAt: new Date(),
  permissions: {
    canManageOrders: true,
    canManageMenu: true,
    canViewAnalytics: true,
    canManageOffers: true,
    canUpdateProfile: true
  }
})
```

---

## API Testing

### Using curl

#### Register Owner
```bash
curl -X POST http://localhost:3000/api/portal/register \
  -H "Content-Type: application/json" \
  -d '{
    "restaurantId": "restaurant_id",
    "loginId": "testowner",
    "password": "password123",
    "fullName": "Test Owner",
    "email": "owner@example.com",
    "phone": "9876543210"
  }'
```

#### Login
```bash
curl -X POST http://localhost:3000/api/portal/login \
  -H "Content-Type: application/json" \
  -d '{
    "loginId": "testowner",
    "password": "password123"
  }'
```

#### Get Dashboard
```bash
curl -X GET http://localhost:3000/api/portal/dashboard \
  -H "Authorization: Bearer <your_jwt_token>"
```

### Using Postman

1. Import the API collection
2. Set environment variables:
   - `base_url`: http://localhost:3000/api
   - `token`: Your JWT token from login response
3. Test endpoints with pre-configured requests

---

## Common Issues & Solutions

### Issue: "Restaurant not found"
**Solution:** Ensure the restaurant ID exists in the database and is correct

### Issue: "MongoDB Connection Failed"
**Solution:** Check MongoDB is running and connection string is correct

### Issue: "CORS Error"
**Solution:** Verify CORS configuration in backend and frontend URL matches

### Issue: "Invalid Token"
**Solution:** Ensure token is not expired and properly formatted in Authorization header

---

## File Structure

```
backend/
├── src/
│   ├── models/
│   │   ├── RestaurantOwner.js        [NEW]
│   │   ├── SalesAnalytics.js         [NEW]
│   │   └── Restaurant.js             [UPDATED]
│   ├── controllers/
│   │   ├── ownerAuthController.js    [NEW]
│   │   └── ownerPortalController.js  [NEW]
│   ├── routes/
│   │   └── portalRoutes.js           [NEW]
│   ├── middleware/
│   │   └── portalAuth.js             [NEW]
│   └── app.js                        [UPDATED]

frontend/
├── src/
│   ├── context/
│   │   └── RestaurantOwnerContext.jsx [NEW]
│   ├── pages/
│   │   └── portal/
│   │       ├── PortalLoginPage.jsx
│   │       ├── PortalRegisterPage.jsx
│   │       ├── PortalDashboardPage.jsx
│   │       ├── PortalAnalyticsPage.jsx
│   │       ├── PortalOrdersPage.jsx
│   │       ├── PortalMenuPage.jsx
│   │       └── PortalProfilePage.jsx
│   ├── components/
│   │   └── common/
│   │       └── PortalProtectedRoute.jsx
│   ├── App.jsx                      [UPDATED]
│   └── main.jsx                     [UPDATED]
```

---

## Next Steps

1. **Test the system** with sample data
2. **Verify all endpoints** are working
3. **Test authentication flow** - Register, Login, Access Protected Routes
4. **Test dashboard** - Verify data displays correctly
5. **Test order management** - Update statuses
6. **Test menu management** - Add/Edit/Delete items
7. **Test analytics** - Verify charts display data
8. **Deploy** when ready

---

## Support

For detailed information, refer to:
- `RESTAURANT_OWNER_SYSTEM_GUIDE.md` - Complete implementation guide
- Backend code comments
- Frontend component documentation

---

## Features Implemented

✅ Restaurant Owner Registration & Login
✅ JWT Authentication with secure tokens
✅ Role-Based Access Control (RBAC)
✅ Restaurant Data Isolation
✅ Personalized Dashboard with KPIs
✅ Order Management (View, Filter, Update Status)
✅ Menu Management (CRUD operations)
✅ Sales Analytics (Daily, Weekly, Monthly)
✅ Peak Order Time Analysis
✅ Top Selling Items Report
✅ Profile Management
✅ Password Management
✅ Protected Routes
✅ Error Handling & Validation

---

## Security Features

✅ Password Hashing (bcrypt)
✅ JWT Token Authentication
✅ Authorization Middleware
✅ CORS Configuration
✅ Rate Limiting
✅ Input Validation
✅ SQL Injection Prevention
✅ XSS Protection

---

Ready to go! Happy coding! 🚀
