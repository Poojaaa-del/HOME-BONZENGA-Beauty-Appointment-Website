import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

const VendorDashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {user?.name || 'Vendor'}!
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your services, appointments, and business
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Today's Appointments */}
          <div className="bg-card p-6 rounded-lg border">
            <h2 className="text-xl font-semibold mb-4">Today's Appointments</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">No appointments today</p>
              <button className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors">
                View Calendar
              </button>
            </div>
          </div>

          {/* Recent Bookings */}
          <div className="bg-card p-6 rounded-lg border">
            <h2 className="text-xl font-semibold mb-4">Recent Bookings</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">No recent bookings</p>
              <button className="w-full bg-secondary text-secondary-foreground px-4 py-2 rounded-md hover:bg-secondary/90 transition-colors">
                View All Bookings
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-card p-6 rounded-lg border">
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors">
                Add Service
              </button>
              <button className="w-full bg-secondary text-secondary-foreground px-4 py-2 rounded-md hover:bg-secondary/90 transition-colors">
                Update Profile
              </button>
            </div>
          </div>
        </div>

        {/* Business Overview */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-6">Business Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="text-3xl font-bold text-primary mb-2">0</div>
              <h3 className="font-semibold">Total Appointments</h3>
              <p className="text-sm text-muted-foreground">This month</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="text-3xl font-bold text-green-600 mb-2">0</div>
              <h3 className="font-semibold">Completed</h3>
              <p className="text-sm text-muted-foreground">This month</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">0</div>
              <h3 className="font-semibold">Pending</h3>
              <p className="text-sm text-muted-foreground">This month</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="text-3xl font-bold text-yellow-600 mb-2">0</div>
              <h3 className="font-semibold">Cancelled</h3>
              <p className="text-sm text-muted-foreground">This month</p>
            </div>
          </div>
        </div>

        {/* Services Management */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-6">Your Services</h2>
          <div className="bg-card p-6 rounded-lg border">
            <div className="flex justify-between items-center mb-4">
              <p className="text-muted-foreground">No services added yet</p>
              <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors">
                Add Your First Service
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorDashboard;
