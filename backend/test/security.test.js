import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { createRequire } from "node:module";
import { once } from "node:events";
import User from "../src/models/User.js";
import Restaurant from "../src/models/Restaurant.js";
import FoodItem from "../src/models/FoodItem.js";
import Order from "../src/models/Order.js";
import DeliveryPartner from "../src/models/DeliveryPartner.js";
import { initSocket } from "../src/sockets/index.js";
import bcrypt from "bcryptjs";

process.env.NODE_ENV = "test";
const { default: app } = await import("../src/app.js");

test("GoKart security boundaries", async t => {
  const db = "gokart_test_" + randomUUID().replaceAll("-", "");
  await mongoose.connect("mongodb://127.0.0.1:27017/" + db, { serverSelectionTimeoutMS: 3000 });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const io = new Server(server);
  initSocket(io);
  t.after(async () => {
    await io.close();
    assert.equal(mongoose.connection.name, db);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const base = "http://127.0.0.1:" + server.address().port;
  async function api(path, status, cookie = "", body, method = body ? "POST" : "GET", origin = "http://localhost:5173") {
    const response = await fetch(base + "/api" + path, {
      method, headers: { cookie, origin, "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    assert.equal(response.status, status, method + " " + path + " returned " + response.status);
    const value = response.status === 204 ? {} : await response.json();
    const header = response.headers.get("set-cookie");
    if (header && !path.endsWith("/logout")) {
      assert.match(header, /HttpOnly/);
      assert.match(header, /SameSite=Lax/);
      assert.equal(value.token, undefined);
      value.cookie = header.match(/gokart_session=[a-f0-9]{64}/)[0];
    }
    return value;
  }
  const password = randomUUID();
  const account = role => User.create({ name: "Sample", email: randomUUID() + "@example.com", password, role });
  const login = async user => (await api("/auth/login", 200, "", { email: user.email, password })).cookie;
  const customer = await account("user");
  const other = await login(await account("user"));
  const cookie = await login(customer);
  const admin = await login(await account("admin"));
  await t.test("only authenticated admins, logout revokes access", async () => {
    await api("/admin/dashboard", 401);
    await api("/admin/dashboard", 403, cookie);
    await api("/admin/dashboard", 200, admin);
    await api("/auth/logout", 204, admin, {});
    await api("/admin/dashboard", 401, admin);
    await api("/portal/register", 403, cookie, {});
    await api("/auth/logout", 403, cookie, {}, "POST", "https://example.invalid");
  });
  await t.test("registration, profile and public fields", async () => {
    const profile = { name: "Asha", email: "asha@example.com", password };
    await api("/auth/register", 403, "", { ...profile, role: "admin" });
    await api("/auth/register", 400, "", { ...profile, name: "<script>example</script>" });
    await api("/user/profile", 400, cookie, { ...profile, name: "<b>Asha</b>" }, "PUT");
    const result = await api("/auth/register", 201, "", profile);
    assert.equal(result.user.role, "user");
    assert.equal((await api("/auth/me", 200, result.cookie)).user.password, undefined);
  });
  const owner = await account("restaurantOwner");
  const restaurant = await Restaurant.create({ name: "First", address: "Test", owner: owner.id,
    portalPasswordHash: await bcrypt.hash(password, 4), portalLoginId: "CAFE", ownerEmail: owner.email });
  const second = await Restaurant.create({ name: "Second", address: "Test", owner: owner.id,
    portalPasswordHash: await bcrypt.hash(password, 4), portalLoginId: "CAFE2" });
  const food = await FoodItem.create({ name: "Dinner", restaurant: restaurant.id, price: 1000 });
  const foodItemId = food.id;
  await t.test("customer can sign in again after two days and six months", async t => {
    const start = Date.now();
    t.mock.timers.enable({ apis: ["Date"], now: start });
    const email = "returning@example.com";
    const credentials = { email, password: randomUUID(), role: "user" };
    const registered = await api("/auth/register", 201, "", { ...credentials, name: "Returning Customer" });
    let previous = registered.cookie;
    await api("/user/profile", 200, previous, { email, name: "Updated Name" }, "PUT");
    await api("/user/addresses", 201, previous, { line1: "Test", city: "Delhi", state: "Delhi", zipCode: "110001" });
    for (const days of [2, 183]) {
      t.mock.timers.setTime(start + days * 86400000);
      await api("/auth/me", 401, previous);
      const fresh = await api("/auth/login", 200, previous, credentials);
      assert.notEqual(fresh.cookie, previous);
      const { user } = await api("/auth/me", 200, fresh.cookie);
      assert.equal(user._id, registered.user.id);
      assert.equal(user.name, "Updated Name");
      assert.equal(user.addresses.length, 1);
      previous = fresh.cookie;
    }
    await api("/auth/logout", 204, previous, {});
    await api("/auth/me", 401, previous);
    await api("/auth/login", 200, "", credentials);
  });
  await t.test("restaurant isolation and public projection", async () => {
    const detail = await api("/public/restaurants/" + restaurant.id, 200);
    for (const key of ["portalPasswordHash", "ownerEmail", "owner", "portalLoginId", "totalOrders"])
      assert.equal(detail.restaurant[key], undefined);
    const staff = await api("/auth/restaurant-login", 200, "", { restaurantLoginId: second.portalLoginId, password });
    await api("/restaurant/food-items/" + food.id, 403, staff.cookie, { price: 1 }, "PUT");
    await api("/restaurant/food-items/" + food.id, 403, cookie, { price: 1 }, "PUT");
    assert.equal((await FoodItem.findById(food.id)).price, 1000);
  });
  await t.test("owner portal sessions are scoped to one restaurant", async () => {
    const manager = await login(await account("admin"));
    const credentials = { loginId: "store22", password };
    await api("/portal/register", 201, manager, {
      ...credentials, restaurantId: second.id, fullName: "Store Manager",
      email: "manager@example.com", phone: "9876543210"
    });
    const portal = (await api("/portal/login", 200, "", credentials)).cookie;
    await api("/admin/dashboard", 401, portal);
    await api("/portal/profile", 200, portal);
    await api("/portal/menu/" + food.id, 403, portal, { price: 1 }, "PUT");
    await api("/portal/logout", 200, portal, {});
    await api("/portal/profile", 401, portal);
  });
  await t.test("socket access requires a valid session and binds the room on the server", async () => {
    const { io: connect } = createRequire(new URL("../../frontend/package.json", import.meta.url))("socket.io-client");
    const options = { transports: ["websocket"], reconnection: false, timeout: 2000 };
    const guest = connect(base, options);
    const [err] = await once(guest, "connect_error");
    assert.match(err.message, /sign in/);
    guest.close();
    const client = connect(base, { ...options, extraHeaders: { Cookie: cookie } });
    try {
      await once(client, "connect", { signal: AbortSignal.timeout(3000) });
      const rooms = io.sockets.sockets.get(client.id).rooms;
      assert.deepEqual([...rooms].sort(), [client.id, "user:" + customer.id].sort());
    } finally {
      client.close();
    }
  });
  const address = await api("/user/addresses", 201, cookie, { line1: "Test", city: "Delhi", state: "Delhi", zipCode: "110001" });
  const addressId = address.addresses[0]._id;
  await t.test("quantity limits and authoritative order prices", async () => {
    for (const quantity of [-1, 0, 1.5, 21, "1", true])
      await api("/user/cart", 400, cookie, { foodItemId, quantity });
    await api("/user/cart", 400, cookie, { foodItemId, price: 1 });
    await api("/user/cart", 200, cookie, { foodItemId, quantity: 1 });
    await api("/user/cart", 400, cookie, { foodItemId, quantity: 20 });
    await api("/user/cart/" + food.id, 400, cookie, { quantity: -1 }, "PATCH");
    await api("/user/orders", 400, cookie, { addressId, total: 1 });
    await api("/user/orders", 400, cookie, { addressId, itemCustomizations: [{ foodItemId, price: 1 }] });
    const estimate = await api("/user/cart/estimate?addressId=" + addressId, 200, cookie);
    assert.equal(estimate.estimate.total, 1050);
    const { order } = await api("/user/orders", 201, cookie, { addressId });
    assert.equal(order.subtotal, 1000);
    assert.equal(order.total, 1050);
    assert.equal(await Order.countDocuments(), 1);
  });
  const { id: orderId } = await Order.findOne();
  await t.test("private orders, payment amount and repeat payment", async () => {
    await api("/user/orders/" + orderId, 404, other);
    await api("/user/orders/" + orderId, 200, cookie);
    const payment = { orderId, method: "COD" };
    await api("/payment/dummy-pay", 404, other, payment);
    await api("/payment/dummy-pay", 400, cookie, { ...payment, amount: 1 });
    const value = await api("/payment/dummy-pay", 200, cookie, payment);
    assert.equal(value.payment.amount, 1050);
    await api("/payment/dummy-pay", 409, cookie, payment);
  });
  const operator = await account("admin");
  const control = await login(operator);
  const patch = (path, body, status = 200) => api("/admin/" + path, status, control, body, "PATCH");
  await t.test("customer suspension, restoration and forced logout are admin-only", async () => {
    const member = await account("user");
    const path = "users/" + member.id;
    const original = await login(member);
    await api("/admin/" + path, 403, cookie, { suspended: true }, "PATCH");
    await patch("users/" + operator.id, { suspended: true }, 404);
    await patch(path, { suspended: true, role: "admin" }, 400);
    await patch(path, { suspended: true });
    await api("/auth/me", 401, original);
    await api("/auth/login", 403, "", { email: member.email, password });
    await patch(path, { suspended: false });
    const fresh = await login(member);
    await api("/admin/" + path + "/sign-out", 200, control, {});
    await api("/auth/me", 401, fresh);
  });
  await t.test("listing pause, portal lock and password rotation remain independent", async () => {
    const path = "restaurants/" + restaurant.id;
    const signIn = (secret, status = 200) => api("/auth/restaurant-login", status, "", { restaurantLoginId: "CAFE", password: secret });
    const session = await signIn(password);
    await patch(path + "/listing", { listingPaused: true });
    await api("/public/restaurants/" + restaurant.id, 404);
    assert.equal((await api("/public/foods", 200)).items.length, 0);
    await api("/user/cart", 404, cookie, { foodItemId });
    await api("/restaurant/orders", 200, session.cookie);
    await patch(path + "/listing", { listingPaused: false });
    await api("/public/restaurants/" + restaurant.id, 200);
    await patch(path + "/access", { portalAccessEnabled: false });
    await api("/restaurant/orders", 401, session.cookie);
    const issued = await api("/admin/" + path + "/credentials", 200, control, { reset: true });
    assert.equal(issued.credentials.length, 1);
    const secret = issued.credentials[0].password;
    await signIn(secret, 403);
    await patch(path + "/access", { portalAccessEnabled: true });
    await signIn(password, 401);
    await signIn(secret);
    await api("/auth/restaurant-login", 200, "", { restaurantLoginId: "CAFE2", password });
    const log = await api("/admin/activity", 200, control);
    assert.equal(log.events[0].actor._id, operator.id);
    assert(!JSON.stringify(log).includes(secret));
    await api("/admin/activity", 403, cookie);
  });
  await t.test("order transitions, courier availability and feedback review", async () => {
    const unpaid = await Order.create({ user: customer.id, restaurant: restaurant.id, subtotal: 100, total: 105 });
    await patch("orders/" + unpaid.id, { status: "Accepted" }, 409);
    await patch("orders/" + unpaid.id, { status: "Rejected" });
    await api("/payment/dummy-pay", 409, cookie, { orderId: unpaid.id, method: "COD" });
    const path = "orders/" + orderId;
    await patch(path, { status: "Delivered" }, 400);
    await patch(path, { status: "Ready" }, 409);
    await patch(path, { status: "Preparing" });
    await patch(path, { status: "Ready" });
    const courier = await account("delivery");
    const partner = await DeliveryPartner.create({ user: courier.id });
    const auth = await login(courier);
    await patch("delivery-partners/" + partner.id, { isAvailable: false });
    await api("/delivery/orders/" + orderId + "/accept", 403, auth, {}, "PATCH");
    await patch("delivery-partners/" + partner.id, { isAvailable: true });
    const { feedback } = await api("/user/feedback", 201, cookie, {
      orderId, ratings: { foodQuality: 4, deliveryExperience: 3, packaging: 5, valueForMoney: 4 }
    });
    await patch("feedback/" + feedback._id, { reviewed: true });
    assert.equal((await api("/admin/feedback", 200, control)).feedbacks[0].reviewed, true);
    for (const section of ["users", "orders", "restaurants", "delivery-partners"]) await api("/admin/" + section, 200, control);
  });
  await t.test("only one courier can accept a delivery", async () => {
    const courier = async () => {
      const person = await account("delivery");
      await DeliveryPartner.create({ user: person.id });
      return login(person);
    };
    const first = await courier(), next = await courier();
    const path = "/delivery/orders/" + orderId;
    await api(path + "/accept", 200, first, {}, "PATCH");
    await api(path + "/accept", 404, next, {}, "PATCH");
    await api(path + "/status", 403, next, { status: "Delivered" }, "PATCH");
  });
});
