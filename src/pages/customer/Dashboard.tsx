import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const CustomerDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {user?.name || 'Customer'}!
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your beauty appointments and discover new services
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Upcoming Appointments */}
          <div className="bg-card p-6 rounded-lg border">
            <h2 className="text-xl font-semibold mb-4">Upcoming Appointments</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">No upcoming appointments</p>
              <button 
                onClick={() => navigate('/search')}
                className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors"
              >
                Book New Appointment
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
              <button 
                onClick={() => navigate('/search')}
                className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors"
              >
                Search Services
              </button>
              <button className="w-full bg-secondary text-secondary-foreground px-4 py-2 rounded-md hover:bg-secondary/90 transition-colors">
                View Profile
              </button>
            </div>
          </div>
        </div>

        {/* Featured Services */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-6">Featured Services</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full mx-auto mb-3 flex items-center justify-center">
                <span className="text-2xl">💅</span>
              </div>
              <h3 className="font-semibold">Manicure</h3>
              <p className="text-sm text-muted-foreground">Professional nail care</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full mx-auto mb-3 flex items-center justify-center">
                <span className="text-2xl">💇‍♀️</span>
              </div>
              <h3 className="font-semibold">Hair Styling</h3>
              <p className="text-sm text-muted-foreground">Cut, color & styling</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full mx-auto mb-3 flex items-center justify-center">
                <span className="text-2xl">✨</span>
              </div>
              <h3 className="font-semibold">Facial</h3>
              <p className="text-sm text-muted-foreground">Rejuvenating treatments</p>
            </div>
            <div className="bg-card p-4 rounded-lg border text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full mx-auto mb-3 flex items-center justify-center">
                <span className="text-2xl">🎨</span>
              </div>
              <h3 className="font-semibold">Makeup</h3>
              <p className="text-sm text-muted-foreground">Professional application</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
