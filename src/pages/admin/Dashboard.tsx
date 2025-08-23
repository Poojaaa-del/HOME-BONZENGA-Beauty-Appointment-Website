import React from "react";
import { useAuth } from "@/contexts/AuthContext";

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {user?.name || "Admin"}!
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage the platform, users, and monitor system health
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* System Overview */}
          <div className="bg-card p-6 rounded-lg border">
            <h2 className="text-xl font-semibold mb-4">System Overview</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span>Total Users:</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span>Total Vendors:</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span>Total Customers:</span>
                <span className="font-semibold">0</span>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-card p-6 rounded-lg border">
            <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">No recent activity</p>
              <button className="w-full bg-secondary text-secondary-foreground px-4 py-2 rounded-md hover:bg-secondary/90 transition-colors">
                View All Activity
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-card p-6 rounded-lg border">
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors">
                Manage Users
              </button>
              <button className="w-full bg-secondary text-secondary-foreground px-4 py-2 rounded-md hover:bg-secondary/90 transition-colors">
                System Settings
              </button>
            </div>
          </div>
        </div>

        {/* Platform Statistics */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-6">Platform Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="text-3xl font-bold text-primary mb-2">0</div>
              <h3 className="font-semibold">Total Users</h3>
              <p className="text-sm text-muted-foreground">All time</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="text-3xl font-bold text-green-600 mb-2">0</div>
              <h3 className="font-semibold">Active Vendors</h3>
              <p className="text-sm text-muted-foreground">This month</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">0</div>
              <h3 className="font-semibold">Total Bookings</h3>
              <p className="text-sm text-muted-foreground">This month</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="text-3xl font-bold text-yellow-600 mb-2">0</div>
              <h3 className="font-semibold">Revenue</h3>
              <p className="text-sm text-muted-foreground">This month</p>
            </div>
          </div>
        </div>

        {/* User Management */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-6">User Management</h2>
          <div className="bg-card p-6 rounded-lg border">
            <div className="flex justify-between items-center mb-4">
              <p className="text-muted-foreground">No users to display</p>
              <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors">
                View All Users
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
