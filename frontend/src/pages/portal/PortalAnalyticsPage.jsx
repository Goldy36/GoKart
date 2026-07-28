import React, { useState, useEffect } from "react";
import { useRestaurantOwner } from "../../context/RestaurantOwnerContext";
import Loader from "../../components/common/Loader";

const PortalAnalyticsPage = () => {
  const { token, isAuthenticated } = useRestaurantOwner();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("daily");

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchAnalytics();
    }
  }, [isAuthenticated, token, activeTab]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const endpoint = `/api/portal/analytics/${activeTab}`;
      const response = await fetch(`http://localhost:3000${endpoint}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch analytics");

      setAnalytics(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const SimpleLineChart = ({ data, label }) => {
    if (!data || data.length === 0) {
      return <div className="text-center py-8 text-gray-500">No data available</div>;
    }

    const maxRevenue = Math.max(...data.map(d => d.revenue || 0));
    const height = 200;

    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">{label}</h3>
        <div className="h-64 flex items-end justify-between gap-1 p-4 bg-gray-50 rounded">
          {data.map((item, idx) => (
            <div key={idx} className="flex flex-col items-center flex-1">
              <div
                className="w-full bg-gradient-to-t from-orange-500 to-red-500 rounded-t hover:from-orange-600 hover:to-red-600 transition"
                style={{
                  height: `${(item.revenue / maxRevenue) * 200}px`,
                  minHeight: "4px"
                }}
                title={`₹${item.revenue?.toLocaleString() || 0}`}
              />
              <p className="text-xs text-gray-600 mt-2 text-center">{item._id?.slice(-5)}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between text-sm text-gray-600">
          <span>Total: ₹{data.reduce((sum, d) => sum + (d.revenue || 0), 0).toLocaleString()}</span>
          <span>Avg: ₹{Math.floor(data.reduce((sum, d) => sum + (d.revenue || 0), 0) / data.length).toLocaleString()}</span>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white py-8">
        <div className="max-w-7xl mx-auto px-6">
          <h1 className="text-3xl font-bold">Sales Analytics</h1>
          <p className="text-orange-100 mt-1">Monitor your restaurant performance</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="mb-8 flex gap-4 bg-white rounded-lg shadow-md p-4">
          <button
            onClick={() => setActiveTab("daily")}
            className={`px-6 py-2 rounded-lg font-semibold transition ${
              activeTab === "daily"
                ? "bg-orange-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Daily
          </button>
          <button
            onClick={() => setActiveTab("weekly")}
            className={`px-6 py-2 rounded-lg font-semibold transition ${
              activeTab === "weekly"
                ? "bg-orange-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Weekly
          </button>
          <button
            onClick={() => setActiveTab("monthly")}
            className={`px-6 py-2 rounded-lg font-semibold transition ${
              activeTab === "monthly"
                ? "bg-orange-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Monthly
          </button>
        </div>

        {/* Analytics Charts */}
        <div className="grid grid-cols-1 gap-8">
          <SimpleLineChart
            data={analytics}
            label={`${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Revenue Trend`}
          />

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-gray-600 text-sm font-semibold mb-2">Total Orders</h3>
              <p className="text-3xl font-bold text-gray-800">
                {analytics?.reduce((sum, d) => sum + (d.orders || 0), 0) || 0}
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-gray-600 text-sm font-semibold mb-2">Average Order Value</h3>
              <p className="text-3xl font-bold text-gray-800">
                ₹{analytics?.length > 0 ? Math.floor(analytics.reduce((sum, d) => sum + (d.avgOrderValue || 0), 0) / analytics.length) : 0}
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-gray-600 text-sm font-semibold mb-2">Total Revenue</h3>
              <p className="text-3xl font-bold text-gray-800">
                ₹{analytics?.reduce((sum, d) => sum + (d.revenue || 0), 0).toLocaleString() || 0}
              </p>
            </div>
          </div>

          {/* Detailed Table */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date/Period</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Orders</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Revenue</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Avg Order Value</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics?.map((item, idx) => (
                    <tr key={idx} className="border-t border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{item._id}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{item.orders}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-green-600">₹{item.revenue?.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">₹{Math.floor(item.avgOrderValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortalAnalyticsPage;
