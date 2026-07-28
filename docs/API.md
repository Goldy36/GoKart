# GoKart API Documentation

Base URL: `http://localhost:5000/api`

Authentication:
- Use `Authorization: Bearer <jwt_token>` for protected routes.

## Auth
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

## Public
- `GET /public/restaurants?search=&cuisine=&minRating=&maxPrice=&deliveryTime=`
- `GET /public/restaurants/:restaurantId`

## User Module
- `PUT /user/profile`
- `POST /user/addresses`
- `DELETE /user/addresses/:addressId`
- `POST /user/cart`
- `GET /user/cart`
- `DELETE /user/cart/:foodItemId`
- `POST /user/favourites`
- `GET /user/favourites`
- `POST /user/orders`
- `GET /user/orders`
- `GET /user/orders/:orderId`
- `POST /user/reviews`

## Restaurant Module
- `GET /restaurant/dashboard`
- `POST /restaurant/profile`
- `POST /restaurant/food-items`
- `PUT /restaurant/food-items/:foodItemId`
- `DELETE /restaurant/food-items/:foodItemId`
- `GET /restaurant/orders`
- `PATCH /restaurant/orders/:orderId/status`

Status values:
- `Accepted`, `Rejected`, `Preparing`, `Picked Up`, `Out for Delivery`, `Delivered`

## Delivery Module
- `GET /delivery/dashboard`
- `PATCH /delivery/orders/:orderId/accept`
- `PATCH /delivery/orders/:orderId/status`

Delivery status values:
- `Out for Delivery`, `Delivered`

## Admin Module
- `GET /admin/dashboard`
- `GET /admin/users`
- `GET /admin/restaurants`
- `GET /admin/delivery-partners`
- `GET /admin/orders`

## Payments
- `POST /payment/dummy-pay`

Payload:
```json
{
  "orderId": "string",
  "method": "UPI | Card | COD",
  "upiId": "optional",
  "cardNumber": "4242424242424242",
  "expiry": "12/30",
  "cvv": "123"
}
```

## AI Suggestions
- `POST /ai/suggestions`

Payload:
```json
{
  "mood": "happy|sad|tired|stressed|bored",
  "taste": "spicy|sweet|healthy|fast food|Indian|Chinese|Italian",
  "budget": 300,
  "weather": "hot|cold|rainy",
  "timeOfDay": "breakfast|lunch|evening|dinner"
}
```
