# Restaurant Owner Authentication & Dashboard System - Implementation Guide

## Overview
This document provides a complete guide to the Restaurant Owner Authentication and Dashboard System implemented for the GoKart food delivery platform. The system enables restaurant owners to manage their restaurants, orders, menus, and view detailed analytics.

---

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Backend Implementation](#backend-implementation)
3. [Frontend Implementation](#frontend-implementation)
4. [API Endpoints](#api-endpoints)
5. [Database Schema](#database-schema)
6. [Security Features](#security-features)
7. [Usage Guide](#usage-guide)
8. [Testing](#testing)

---

## Architecture Overview

### System Components

```
GoKart Application
├── Backend (Node.js + Express + MongoDB)
│   ├── Models
│   │   ├── RestaurantOwner (New)
│   │   ├── SalesAnalytics (New)
│   │   └── Restaurant (Updated)
│   ├── Controllers
│   │   ├── ownerAuthController.js (New)
│   │   └── ownerPortalController.js (New)
│   ├── Routes
│   │   └── portalRoutes.js (New)
│   └── Middleware
│       └── portalAuth.js (New)
└── Frontend (React + Vite)
    ├── Context
    │   └── RestaurantOwnerContext.jsx (New)
    ├── Pages
    │   └── portal/
    │       ├── PortalLoginPage.jsx
    │       ├── PortalRegisterPage.jsx
    │       ├── PortalDashboardPage.jsx
    │       ├── PortalAnalyticsPage.jsx
    │       ├── PortalOrdersPage.jsx
    │       ├── PortalMenuPage.jsx
    │       └── PortalProfilePage.jsx
    └── Components
        └── common/
            ├── PortalProtectedRoute.jsx (New)
```

---

## Backend Implementation

### 1. Models

#### RestaurantOwner Model (`backend/src/models/RestaurantOwner.js`)

Stores owner account information with security features:

```javascript
{
  restaurant: ObjectId (ref: Restaurant),
  loginId: String (unique, lowercase),
  passwordHash: String (bcrypt hashed),
  fullName: String,
  email: String (unique),
  phone: String,
  isActive: Boolean,
  lastLogin: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  twoFactorSecret: String,
  twoFactorEnabled: Boolean,
  permissions: {
    canManageOrders: Boolean,
    canManageMenu: Boolean,
    canViewAnalytics: Boolean,
    canManageOffers: Boolean,
    canUpdateProfile: Boolean
  }
}
```

**Key Features:**
- Password hashing with bcrypt
- Password reset functionality
- Role-based permissions
- Activity tracking (lastLogin)

#### SalesAnalytics Model (`backend/src/models/SalesAnalytics.js`)

Tracks daily sales data per restaurant:

```javascript
{
  restaurant: ObjectId (ref: Restaurant),
  date: Date,
  totalOrders: Number,
  completedOrders: Number,
  cancelledOrders: Number,
  totalRevenue: Number,
  averageOrderValue: Number,
  topSellingItems: [{
    foodItemId: ObjectId,
    name: String,
    quantity: Number,
    revenue: Number
  }],
  peakOrderTimes: [{
    hour: Number,
    orderCount: Number
  }],
  customerCount: Number,
  newCustomers: Number,
  averageRating: Number,
  totalReviews: Number
}
```

#### Restaurant Model Updates

Added new fields to track statistics:
- `restaurantOwner`: Reference to RestaurantOwner
- `totalLifetimeRevenue`: Cumulative revenue
- `thisMonthRevenue`: Current month's revenue
- `thisWeekRevenue`: Current week's revenue
- `todayRevenue`: Today's revenue
- `totalOrders`, `completedOrders`, `cancelledOrders`: Order counts
- `totalCustomers`: Unique customer count
- `averageRating`, `totalReviews`: Rating information

### 2. Controllers

#### Owner Authentication Controller (`backend/src/controllers/ownerAuthController.js`)

**Methods:**
- `registerRestaurantOwner()` - Register new owner account
- `loginRestaurantOwner()` - Authenticate owner and generate JWT
- `getOwnerProfile()` - Fetch owner details
- `updateOwnerProfile()` - Update profile information
- `changePassword()` - Change owner password
- `forgotPassword()` - Initiate password reset
- `resetPassword()` - Reset password with token
- `logoutRestaurantOwner()` - Logout handler

#### Portal Controller (`backend/src/controllers/ownerPortalController.js`)

**Dashboard Methods:**
- `getDashboard()` - Get main dashboard with statistics
- `getDailySalesAnalytics()` - Daily sales data
- `getWeeklySalesAnalytics()` - Weekly sales trends
- `getMonthlySalesAnalytics()` - Monthly revenue
- `getTopSellingItems()` - Top performing menu items
- `getPeakOrderTimes()` - Order patterns by hour

**Order Management Methods:**
- `getOrders()` - List and filter orders
- `updateOrderStatus()` - Update order status

**Menu Management Methods:**
- `getMenuItems()` - List all menu items
- `addMenuItem()` - Create new food item
- `updateMenuItem()` - Edit food item
- `deleteMenuItem()` - Remove food item
- `toggleItemAvailability()` - Toggle item availability

### 3. Routes

Portal Routes (`backend/src/routes/portalRoutes.js`):

```
POST   /api/portal/login              - Login owner
POST   /api/portal/register           - Register owner
POST   /api/portal/forgot-password    - Initiate password reset
POST   /api/portal/reset-password     - Reset password

[Protected Routes - Requires Authentication]
GET    /api/portal/profile            - Get owner profile
PUT    /api/portal/profile            - Update profile
POST   /api/portal/change-password    - Change password
POST   /api/portal/logout             - Logout

GET    /api/portal/dashboard          - Get dashboard data
GET    /api/portal/analytics/daily    - Daily analytics
GET    /api/portal/analytics/weekly   - Weekly analytics
GET    /api/portal/analytics/monthly  - Monthly analytics
GET    /api/portal/analytics/top-items  - Top selling items
GET    /api/portal/analytics/peak-times - Peak order times

GET    /api/portal/orders             - List orders
PUT    /api/portal/orders/:orderId/status - Update order status

GET    /api/portal/menu               - List menu items
POST   /api/portal/menu               - Add menu item
PUT    /api/portal/menu/:itemId       - Update menu item
DELETE /api/portal/menu/:itemId       - Delete menu item
PATCH  /api/portal/menu/:itemId/availability - Toggle availability
```

### 4. Middleware

Portal Auth Middleware (`backend/src/middleware/portalAuth.js`):

- `portalAuth()` - Verify JWT token and authenticate owner
- `checkPermission()` - Verify specific permissions

---

## Frontend Implementation

### 1. Context - RestaurantOwnerContext.jsx

Manages owner authentication state globally:

```javascript
const {
  owner,                    // Owner information
  restaurant,              // Restaurant details
  token,                   // JWT token
  isLoading,              // Loading state
  error,                  // Error messages
  isAuthenticated,        // Authentication status
  login(),               // Login function
  register(),            // Register function
  logout(),              // Logout function
  getProfile(),          // Fetch profile
  updateProfile(),       // Update profile
  changePassword(),      // Change password
  forgotPassword(),      // Request password reset
  resetPassword()        // Reset password
} = useRestaurantOwner();
```

**Features:**
- Persistent authentication (localStorage)
- Automatic token validation on mount
- Error handling
- Loading states

### 2. Pages

#### PortalLoginPage
- Login form with email/password
- Remember me functionality
- Forgot password link
- Register redirect

#### PortalRegisterPage
- Restaurant owner registration
- Form validation
- Field requirements display
- Existing account redirect

#### PortalDashboardPage
- Real-time statistics
- Key performance indicators (KPIs):
  - Today's revenue
  - Pending orders
  - Completed orders
  - Active customers
- Recent orders table
- Quick action buttons

#### PortalAnalyticsPage
- Interactive charts for:
  - Daily sales trends
  - Weekly sales analysis
  - Monthly revenue
- Detailed analytics table
- Filter by time period
- Export-ready data

#### PortalOrdersPage
- Order list with filtering
- Status-based filtering
- Order details modal
- Status update functionality
- Search capabilities

#### PortalMenuPage
- Menu item management
- Add/edit/delete items
- Availability toggle
- Category management
- Price updates
- Item image display

#### PortalProfilePage
- Profile information management
- Password change
- Account settings
- Logout functionality

### 3. Protected Routes

PortalProtectedRoute Component:
- Checks authentication status
- Redirects to login if not authenticated
- Shows loader while checking auth
- Integrates with RestaurantOwnerContext

---

## API Endpoints

### Authentication Endpoints

#### POST `/api/portal/register`
Register a new restaurant owner account.

**Request:**
```json
{
  "restaurantId": "restaurant_id",
  "loginId": "owner_login",
  "password": "password",
  "fullName": "Owner Name",
  "email": "owner@email.com",
  "phone": "9876543210"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Restaurant owner registered successfully",
  "token": "jwt_token",
  "owner": {
    "id": "owner_id",
    "loginId": "owner_login",
    "fullName": "Owner Name",
    "email": "owner@email.com",
    "restaurant": {
      "id": "restaurant_id",
      "name": "Restaurant Name",
      "image": "image_url"
    }
  }
}
```

#### POST `/api/portal/login`
Authenticate owner and receive JWT token.

**Request:**
```json
{
  "loginId": "owner_login",
  "password": "password"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "jwt_token",
  "owner": {
    "id": "owner_id",
    "fullName": "Owner Name",
    "email": "owner@email.com",
    "restaurant": {
      "id": "restaurant_id",
      "name": "Restaurant Name"
    }
  }
}
```

### Dashboard Endpoints

#### GET `/api/portal/dashboard`
Get main dashboard with statistics.

**Response:**
```json
{
  "success": true,
  "dashboard": {
    "restaurant": {
      "id": "restaurant_id",
      "name": "Restaurant Name",
      "image": "image_url",
      "rating": 4.5,
      "city": "City Name"
    },
    "statistics": {
      "totalOrders": 150,
      "pendingOrders": 5,
      "completedOrders": 140,
      "cancelledOrders": 5,
      "totalRevenue": 75000,
      "todayRevenue": 5000,
      "thisMonthRevenue": 45000,
      "thisWeekRevenue": 12000,
      "customerCount": 200,
      "averageRating": 4.5
    },
    "recentOrders": []
  }
}
```

### Analytics Endpoints

#### GET `/api/portal/analytics/daily?days=30`
Get daily sales analytics.

**Query Parameters:**
- `days`: Number of days (default: 30)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "2024-01-15",
      "orders": 15,
      "revenue": 7500,
      "avgOrderValue": 500
    }
  ]
}
```

#### GET `/api/portal/analytics/weekly?weeks=12`
Get weekly sales analytics.

#### GET `/api/portal/analytics/monthly?months=12`
Get monthly sales analytics.

#### GET `/api/portal/analytics/top-items?limit=10`
Get top selling food items.

#### GET `/api/portal/analytics/peak-times`
Get peak order times analysis.

### Order Management Endpoints

#### GET `/api/portal/orders?status=all&page=1`
List orders with filtering.

**Query Parameters:**
- `status`: Filter by status (all, Placed, Accepted, Preparing, Ready, Delivered, Cancelled)
- `page`: Page number (default: 1)

#### PUT `/api/portal/orders/:orderId/status`
Update order status.

**Request:**
```json
{
  "status": "Preparing"
}
```

**Valid Statuses:**
- Placed
- Accepted
- Rejected
- Preparing
- Ready
- Picked Up
- Out for Delivery
- Delivered
- Cancelled

### Menu Management Endpoints

#### GET `/api/portal/menu`
List all menu items for restaurant.

#### POST `/api/portal/menu`
Add new menu item.

**Request:**
```json
{
  "name": "Paneer Tikka",
  "description": "Grilled paneer with spices",
  "price": 250,
  "category": "Main Course",
  "image": "image_url",
  "isVeg": true,
  "isAvailable": true
}
```

#### PUT `/api/portal/menu/:itemId`
Update menu item.

#### DELETE `/api/portal/menu/:itemId`
Delete menu item.

#### PATCH `/api/portal/menu/:itemId/availability`
Toggle item availability.

---

## Database Schema

### Collections

#### restaurant_owners
```javascript
db.createCollection("restaurant_owners", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["restaurant", "loginId", "passwordHash", "email"],
      properties: {
        restaurant: { bsonType: "objectId" },
        loginId: { bsonType: "string" },
        passwordHash: { bsonType: "string" },
        fullName: { bsonType: "string" },
        email: { bsonType: "string" },
        phone: { bsonType: "string" },
        isActive: { bsonType: "bool" },
        permissions: { bsonType: "object" }
      }
    }
  }
});

// Indexes
db.restaurant_owners.createIndex({ loginId: 1 }, { unique: true });
db.restaurant_owners.createIndex({ email: 1 }, { unique: true });
db.restaurant_owners.createIndex({ restaurant: 1 }, { unique: true });
```

#### sales_analytics
```javascript
db.sales_analytics.createIndex({ restaurant: 1, date: -1 });
db.sales_analytics.createIndex({ date: 1 });
```

---

## Security Features

### 1. Authentication
- JWT-based authentication
- Secure token generation and validation
- Token expiration (7 days)
- Automatic token refresh capability

### 2. Password Security
- Bcrypt hashing with 10 salt rounds
- Password validation (minimum 6 characters)
- Password reset with token expiration
- Password change requirement

### 3. Authorization
- Role-based access control (RBAC)
- Permission-based endpoint access
- Restaurant isolation (owners can only see their restaurant data)
- Ownership verification on all operations

### 4. Data Isolation
- MongoDB queries filtered by restaurant/owner ID
- No cross-restaurant data leakage
- Secure API responses

### 5. Rate Limiting
- Express rate limiting middleware
- Prevents brute force attacks
- Configurable per endpoint

### 6. HTTPS
- In production, enforce HTTPS only
- Secure cookie flags
- CORS properly configured

---

## Usage Guide

### For Restaurant Owners

#### 1. Account Setup
1. Navigate to `/portal/register`
2. Provide restaurant ID (obtain from admin)
3. Create login ID (minimum 4 characters)
4. Set strong password (minimum 6 characters)
5. Enter contact information
6. Account created and auto-logged in

#### 2. Dashboard Navigation
After login, access:
- **Dashboard** - Overview and KPIs
- **Orders** - Manage all orders
- **Menu** - Add/edit food items
- **Analytics** - View sales trends
- **Settings** - Profile and security

#### 3. Managing Orders
1. Go to **Orders** page
2. Filter by status if needed
3. Click "Details" to view order information
4. Update status as needed
5. System tracks status changes in timeline

#### 4. Managing Menu
1. Go to **Menu** page
2. Click "+ Add New Item"
3. Fill form with item details
4. Set price, category, and images
5. Enable/disable items as needed

#### 5. Viewing Analytics
1. Go to **Analytics** page
2. Select time period (Daily/Weekly/Monthly)
3. View charts and trends
4. See top items and peak times
5. Export data if needed

---

## Testing

### Unit Tests

#### Authentication Tests
```bash
# Test registration
POST /api/portal/register
- Valid data → 201 Created
- Duplicate loginId → 400 Bad Request
- Missing fields → 400 Bad Request
- Invalid email → 400 Bad Request

# Test login
POST /api/portal/login
- Valid credentials → 200 OK with token
- Invalid credentials → 401 Unauthorized
- Missing fields → 400 Bad Request
```

#### Authorization Tests
```bash
# Test protected routes
GET /api/portal/dashboard
- Without token → 401 Unauthorized
- With valid token → 200 OK
- With invalid token → 401 Unauthorized
- With different restaurant token → 403 Forbidden
```

### Integration Tests

#### End-to-End Flow
1. Register new owner
2. Login with credentials
3. Fetch dashboard
4. Update order status
5. Add menu item
6. View analytics
7. Update profile
8. Logout

### Test Data

```javascript
// Sample restaurant owner for testing
{
  restaurant: ObjectId("restaurant_id"),
  loginId: "testowner",
  password: "password123",
  fullName: "Test Owner",
  email: "test@example.com",
  phone: "9876543210"
}

// Sample test scenarios
- Daily revenue tracking
- Order status transitions
- Menu item CRUD operations
- Analytics calculations
- Permission-based access
```

---

## Troubleshooting

### Common Issues

#### 1. Login Fails with "Invalid Credentials"
- Check loginId and password spelling
- Ensure owner account is active
- Verify correct login ID (not email)

#### 2. Dashboard Shows No Data
- Verify owner is linked to restaurant
- Check if restaurant has orders
- Ensure authentication token is valid

#### 3. Orders Not Appearing
- Verify orders exist in database
- Check if orders are linked to restaurant
- Ensure proper date filtering

#### 4. Analytics Not Loading
- Check database connection
- Verify analytics collection exists
- Check for aggregation pipeline errors

### Debug Mode

Enable verbose logging:
```javascript
// In backend
process.env.DEBUG = "gokart:*"

// In frontend
localStorage.setItem("debug", "gokart:*")
```

---

## Future Enhancements

1. **Two-Factor Authentication (2FA)**
   - SMS/Email OTP
   - Authenticator app support

2. **Advanced Analytics**
   - Predictive analytics
   - Customer behavior insights
   - Delivery time optimization

3. **Notifications**
   - Real-time order alerts
   - Performance milestones
   - System notifications

4. **Mobile App**
   - Native iOS/Android apps
   - Push notifications
   - Offline functionality

5. **Integration**
   - Third-party payment gateway reporting
   - Inventory management
   - HR/Staff management

6. **Compliance**
   - GST reporting
   - Tax calculations
   - Audit trails

---

## Support & Documentation

For issues or questions:
1. Check this implementation guide
2. Review API endpoint documentation
3. Check database schema specifications
4. Review error messages in logs
5. Contact development team

---

## Conclusion

The Restaurant Owner Authentication and Dashboard System provides a comprehensive solution for restaurant management. With secure authentication, real-time analytics, and intuitive interfaces, restaurant owners can efficiently manage their operations and make data-driven decisions.

For more information, refer to the code comments and API documentation.
