import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Sparkles, Menu, X, User, LogOut, Search, Calendar } from 'lucide-react';
import logo from '../components/logo.jpg';

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-4 z-50 flex justify-center">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between rounded-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-md">
        
        {/* Logo */}
        <div className="flex items-center space-x-3">
          <img 
            src={logo} 
            alt="Home Bonzenga Logo" 
            className="h-10 w-10 rounded-full object-cover border-2 border-primary/20 shadow-lg"
          />
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              HOME BONZENGA
            </span>
          </Link>
        </div>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center space-x-4">
          {user ? (
            <>
              <Link to="/search">
                <Button variant="ghost" className="rounded-full px-5 py-2">
                  <Search className="w-4 h-4 mr-2" />
                  Find Services
                </Button>
              </Link>
              
              {user.role === 'CUSTOMER' && (
                <Link to="/customer">
                  <Button variant="ghost" className="rounded-full px-5 py-2">
                    <Calendar className="w-4 h-4 mr-2" />
                    My Bookings
                  </Button>
                </Link>
              )}
              
              {user.role === 'VENDOR' && (
                <Link to="/vendor">
                  <Button variant="ghost" className="rounded-full px-5 py-2">
                    <Calendar className="w-4 h-4 mr-2" />
                    Manage Bookings
                  </Button>
                </Link>
              )}
              
              {user.role === 'ADMIN' && (
                <Link to="/admin">
                  <Button variant="ghost" className="rounded-full px-5 py-2">
                    <User className="w-4 h-4 mr-2" />
                    Admin Panel
                  </Button>
                </Link>
              )}
              
              <div className="flex items-center space-x-2">
                <span className="text-sm text-muted-foreground">
                  Welcome, {user.firstName}!
                </span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleLogout}
                  className="rounded-full px-3 py-1"
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  Logout
                </Button>
              </div>
            </>
          ) : (
            <>
              <Link to="/search">
                <Button variant="ghost" className="rounded-full px-5 py-2">
                  Find Services
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" className="rounded-full px-5 py-2">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button className="w-full rounded-full px-5 py-2">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden p-2 rounded-full bg-muted"
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {isOpen && (
        <div className="absolute top-20 left-0 w-full bg-background/95 backdrop-blur shadow-md rounded-b-2xl flex flex-col items-center space-y-3 py-4 md:hidden">
          {user ? (
            <>
              <Link to="/search" className="w-11/12">
                <Button variant="ghost" className="w-full rounded-full py-2">
                  <Search className="w-4 h-4 mr-2" />
                  Find Services
                </Button>
              </Link>
              
              {user.role === 'CUSTOMER' && (
                <Link to="/customer" className="w-11/12">
                  <Button variant="ghost" className="w-full rounded-full py-2">
                    <Calendar className="w-4 h-4 mr-2" />
                    My Bookings
                  </Button>
                </Link>
              )}
              
              {user.role === 'VENDOR' && (
                <Link to="/vendor" className="w-11/12">
                  <Button variant="ghost" className="w-full rounded-full py-2">
                    <Calendar className="w-4 h-4 mr-2" />
                    Manage Bookings
                  </Button>
                </Link>
              )}
              
              {user.role === 'ADMIN' && (
                <Link to="/admin" className="w-11/12">
                  <Button variant="ghost" className="w-full rounded-full py-2">
                    <User className="w-4 h-4 mr-2" />
                    Admin Panel
                  </Button>
                </Link>
              )}
              
              <div className="w-11/12 pt-2 border-t border-border">
                <span className="block text-sm text-muted-foreground mb-2 px-4">
                  Welcome, {user.firstName}!
                </span>
                <Button 
                  variant="outline" 
                  onClick={handleLogout}
                  className="w-full rounded-full py-2"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>
            </>
          ) : (
            <>
              <Link to="/search" className="w-11/12">
                <Button variant="ghost" className="w-full rounded-full py-2">
                  Find Services
                </Button>
              </Link>
              <Link to="/login" className="w-11/12">
                <Button variant="outline" className="w-full rounded-full py-2">
                  Login
                </Button>
              </Link>
              <Link to="/register" className="w-11/12">
                <Button className="w-full rounded-full py-2">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navigation;