import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

import AuthPage from "./pages/AuthPage";
import DeliveryDashboard from "./pages/delivery/DeliveryDashboard";
import AssignedPickups from "./pages/delivery/AssignedPickups";
import PickupDetails from "./pages/delivery/PickupDetails";
import MapView from "./pages/delivery/MapView";
import PickupHistory from "./pages/delivery/PickupHistory";
import DeliveryProfile from "./pages/delivery/DeliveryProfile";
import Unauthorized from "./pages/Unauthorized";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/delivery" replace />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            
            {/* Delivery Partner Routes */}
            <Route path="/delivery" element={
              <ProtectedRoute requiredRole="delivery_partner">
                <DeliveryDashboard />
              </ProtectedRoute>
            } />
            <Route path="/delivery/pickups" element={
              <ProtectedRoute requiredRole="delivery_partner">
                <AssignedPickups />
              </ProtectedRoute>
            } />
            <Route path="/delivery/pickups/:id" element={
              <ProtectedRoute requiredRole="delivery_partner">
                <PickupDetails />
              </ProtectedRoute>
            } />
            <Route path="/delivery/map" element={
              <ProtectedRoute requiredRole="delivery_partner">
                <MapView />
              </ProtectedRoute>
            } />
            <Route path="/delivery/history" element={
              <ProtectedRoute requiredRole="delivery_partner">
                <PickupHistory />
              </ProtectedRoute>
            } />
            <Route path="/delivery/profile" element={
              <ProtectedRoute requiredRole="delivery_partner">
                <DeliveryProfile />
              </ProtectedRoute>
            } />
            
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
