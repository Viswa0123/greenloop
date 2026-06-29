import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import AdminGuard from "./components/AdminGuard";
import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import PickupManagement from "./pages/admin/PickupManagement";
import RecyclingCompanies from "./pages/admin/RecyclingCompanies";
import Analytics from "./pages/admin/Analytics";
import UserActivity from "./pages/admin/UserActivity";
import AssignPartner from "./pages/admin/AssignPartner";
import PartnerManagement from "./pages/admin/PartnerManagement";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/admin" element={<AdminGuard><AdminLayout><AdminDashboard /></AdminLayout></AdminGuard>} />
            <Route path="/admin/pickups" element={<AdminGuard><AdminLayout><PickupManagement /></AdminLayout></AdminGuard>} />
            <Route path="/admin/recycling-companies" element={<AdminGuard><AdminLayout><RecyclingCompanies /></AdminLayout></AdminGuard>} />
            <Route path="/admin/analytics" element={<AdminGuard><AdminLayout><Analytics /></AdminLayout></AdminGuard>} />
            <Route path="/admin/users" element={<AdminGuard><AdminLayout><UserActivity /></AdminLayout></AdminGuard>} />
            <Route path="/admin/assign-partner" element={<AdminGuard><AdminLayout><AssignPartner /></AdminLayout></AdminGuard>} />
            <Route path="/admin/partners" element={<AdminGuard><AdminLayout><PartnerManagement /></AdminLayout></AdminGuard>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
