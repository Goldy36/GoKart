import React, { useState, useEffect } from "react";
import { useRestaurantOwner } from "../../context/RestaurantOwnerContext";
import { useNavigate } from "react-router-dom";
import Loader from "../../components/common/Loader";

const PortalDashboardPage = () => {
  const navigate = useNavigate();
  const { owner, restaurant, token, isAuthenticated } = useRestaurantOwner();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/portal/login");
      return;
    }

    fetchDashboard();
  }, [isAuthenticated, token]);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:3000/api/portal/dashboard", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch dashboard");

      setDashboard(data.dashboard);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold text-red-600 mb-2">Error</h2>
          <p className="text-gray-700">{error}</p>
          <button
            onClick={() => navigate("/portal/login")}
            className="mt-4 bg-orange-500 text-white px-6 py-2 rounded-lg hover:bg-orange-600"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return null;
  }

  const StatCard = ({ label, value, icon, bgColor }) => (
    <div className={`${bgColor} rounded-lg shadow-md p-6 text-white`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-opacity-80 mb-1">{label}</p>
          <p className="text-3xl font-bold">{value}</p>
        </div>
        <div className="text-4xl opacity-20">{icon}</div>
      </div>
    </div>
  );

  const stats = dashboard.statistics;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white py-8">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">{dashboard.restaurant.name}</h1>
              <p className="text-orange-100 mt-1">Welcome back, {owner?.fullName}</p>
            </div>
            <div className="text-center">
              <div className="flex items-center gap-2">
                <img
                  src={dashboard.restaurant.image || "/placeholder.jpg"}
                  alt={dashboard.restaurant.name}
                  className="w-16 h-16 rounded-full object-cover"
                />
                <div>
                  <p className="text-xl font-semibold">⭐ {stats.averageRating}</p>
                  <p className="text-sm text-orange-100">{stats.totalRevenue} reviews</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Key Statistics */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Today's Performance</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              label="Today's Revenue"
              value={`₹${stats.todayRevenue.toLocaleString()}`}
              icon="💰"
              bgColor="bg-green-500"
            />
            <StatCard
              label="Pending Orders"
              value={stats.pendingOrders}
              icon="📋"
              bgColor="bg-blue-500"
            />
            <StatCard
              label="Completed Today"
              value={stats.completedOrders}
              icon="✅"
              bgColor="bg-purple-500"
            />
            <StatCard
              label="Active Customers"
              value={stats.customerCount}
              icon="👥"
              bgColor="bg-pink-500"
            />
          </div>
        </div>

        {/* Overall Statistics */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Overall Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              label="Total Revenue"
              value={`₹${stats.totalRevenue.toLocaleString()}`}
              icon="📊"
              bgColor="bg-indigo-500"
            />
            <StatCard
              label="This Month"
              value={`₹${stats.thisMonthRevenue.toLocaleString()}`}
              icon="📈"
              bgColor="bg-cyan-500"
            />
            <StatCard
              label="Total Orders"
              value={stats.totalOrders}
              icon="📦"
              bgColor="bg-teal-500"
            />
            <StatCard
              label="Cancellations"
              value={stats.cancelledOrders}
              icon="❌"
              bgColor="bg-red-500"
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <button
              onClick={() => navigate("/portal/orders")}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition text-left"
            >
              <div className="text-3xl mb-2">📋</div>
              <h3 className="font-bold text-gray-800">Manage Orders</h3>
              <p className="text-gray-600 text-sm">View and update orders</p>
            </button>

            <button
              onClick={() => navigate("/portal/menu")}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition text-left"
            >
              <div className="text-3xl mb-2">🍔</div>
              <h3 className="font-bold text-gray-800">Manage Menu</h3>
              <p className="text-gray-600 text-sm">Add/edit food items</p>
            </button>

            <button
              onClick={() => navigate("/portal/analytics")}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition text-left"
            >
              <div className="text-3xl mb-2">📊</div>
              <h3 className="font-bold text-gray-800">View Analytics</h3>
              <p className="text-gray-600 text-sm">Sales and insights</p>
            </button>

            <button
              onClick={() => navigate("/portal/profile")}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition text-left"
            >
              <div className="text-3xl mb-2">⚙️</div>
              <h3 className="font-bold text-gray-800">Settings</h3>
              <p className="text-gray-600 text-sm">Profile & preferences</p>
            </button>
          </div>
        </div>

        {/* Recent Orders */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Recent Orders</h2>
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            {dashboard.recentOrders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Order ID</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Customer</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Amount</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.recentOrders.map(order => (
                      <tr key={order._id} className="border-t border-gray-200 hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{order._id.slice(-6)}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{order.user?.name}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            order.status === 'Delivered' ? 'bg-green-100 text-green-800' :
                            order.status === 'Preparing' ? 'bg-blue-100 text-blue-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">₹{order.totalAmount}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{new Date(order.createdAt).toLocaleTimeString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">No recent orders</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortalDashboardPage;
