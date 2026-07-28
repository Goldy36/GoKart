import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useRestaurantOwner } from "../../context/RestaurantOwnerContext";
import Loader from "../../components/common/Loader";

const PortalRegisterPage = () => {
  const navigate = useNavigate();
  const { register, isLoading, error } = useRestaurantOwner();
  const [formData, setFormData] = useState({
    restaurantId: "",
    loginId: "",
    password: "",
    confirmPassword: "",
    fullName: "",
    email: "",
    phone: ""
  });
  const [localError, setLocalError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setLocalError("");
  };

  const validateForm = () => {
    if (!formData.restaurantId) {
      setLocalError("Restaurant ID is required");
      return false;
    }
    if (!formData.loginId || formData.loginId.length < 4) {
      setLocalError("Login ID must be at least 4 characters");
      return false;
    }
    if (!formData.password || formData.password.length < 6) {
      setLocalError("Password must be at least 6 characters");
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setLocalError("Passwords do not match");
      return false;
    }
    if (!formData.fullName) {
      setLocalError("Full name is required");
      return false;
    }
    if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) {
      setLocalError("Valid email is required");
      return false;
    }
    if (!formData.phone || !/^\d{10}$/.test(formData.phone)) {
      setLocalError("Valid 10-digit phone number is required");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!validateForm()) return;

    try {
      await register({
        restaurantId: formData.restaurantId,
        loginId: formData.loginId,
        password: formData.password,
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone
      });
      navigate("/portal/dashboard");
    } catch (err) {
      setLocalError(err.message || "Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-red-500 px-6 py-8">
          <h1 className="text-3xl font-bold text-white text-center mb-2">
            Create Owner Account
          </h1>
          <p className="text-center text-orange-100">
            Register your restaurant portal account
          </p>
        </div>

        {/* Form */}
        <div className="px-6 py-8 max-h-96 overflow-y-auto">
          {(error || localError) && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700 text-sm">{error || localError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Restaurant ID */}
            <div>
              <label htmlFor="restaurantId" className="block text-sm font-medium text-gray-700 mb-1">
                Restaurant ID
              </label>
              <input
                id="restaurantId"
                name="restaurantId"
                type="text"
                value={formData.restaurantId}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition text-sm"
                placeholder="Enter restaurant ID"
                disabled={isLoading}
              />
            </div>

            {/* Login ID */}
            <div>
              <label htmlFor="loginId" className="block text-sm font-medium text-gray-700 mb-1">
                Login ID
              </label>
              <input
                id="loginId"
                name="loginId"
                type="text"
                value={formData.loginId}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition text-sm"
                placeholder="Choose a login ID (min 4 characters)"
                disabled={isLoading}
              />
            </div>

            {/* Full Name */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                value={formData.fullName}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition text-sm"
                placeholder="Your full name"
                disabled={isLoading}
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition text-sm"
                placeholder="your@email.com"
                disabled={isLoading}
              />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition text-sm"
                placeholder="10-digit number"
                disabled={isLoading}
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition text-sm"
                placeholder="Min 6 characters"
                disabled={isLoading}
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition text-sm"
                placeholder="Re-enter password"
                disabled={isLoading}
              />
            </div>

            {/* Register Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white py-2 rounded-lg font-semibold hover:from-orange-600 hover:to-red-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center mt-4"
            >
              {isLoading ? <Loader /> : "Create Account"}
            </button>
          </form>

          {/* Login Link */}
          <p className="text-center text-gray-600 text-sm mt-4">
            Already have an account?{" "}
            <Link
              to="/portal/login"
              className="text-orange-500 hover:text-orange-600 font-semibold"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PortalRegisterPage;
