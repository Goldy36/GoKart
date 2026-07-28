import React from "react";
import { Navigate } from "react-router-dom";
import { useRestaurantOwner } from "../../context/RestaurantOwnerContext";
import Loader from "./Loader";

const PortalProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useRestaurantOwner();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/portal/login" replace />;
  }

  return children;
};

export default PortalProtectedRoute;
