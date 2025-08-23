import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link } from "react-router-dom";
import { FaCut, FaSpa, FaHandSparkles, FaPaintBrush } from "react-icons/fa";
import { GiComb } from "react-icons/gi";
import Navigation from '@/components/Navigation';

import { 
  Search, 
  MapPin, 
  Calendar, 
  CreditCard, 
  Star,
  Scissors,
  Palette,
  Sparkles
} from 'lucide-react';

const LandingPage = () => {
  const [isOpen, setIsOpen] = useState(false);
  console.log('LandingPage component rendering');
  
  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero Section */}
<section className="py-20 px-4 relative overflow-hidden">
      {/* Background decorative icons */}
<FaCut
  size={96}
  className="absolute top-12 left-12 text-amber-800 opacity-20 pointer-events-none"
/>
<GiComb
  size={112}
  className="absolute bottom-12 right-12 text-amber-900 opacity-25 pointer-events-none"
/>
<FaSpa
  size={80}
  className="absolute top-40 right-20 text-amber-800 opacity-20 pointer-events-none"
/>
<FaHandSparkles
  size={84}
  className="absolute bottom-24 left-20 text-amber-900 opacity-30 pointer-events-none"
/>

      {/* Foreground Content */}
      <div className="container mx-auto text-center relative z-10">
        <Badge variant="outline" className="mb-4 border-primary/20 text-primary">
          Beauty Services at Your Doorstep
        </Badge>

        <h1 className="text-4xl md:text-6xl font-bold mb-6">
          <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            Book Beauty Services
          </span>
          <br />
          <span className="text-foreground">Anytime, Anywhere</span>
        </h1>

        <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-12 leading-relaxed">
          Connect with professional beauticians and salons near you. Book hair,
          makeup, and wellness services with just a few taps. Quality service,
          guaranteed satisfaction.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Link to="/register?role=customer">
            <Button
              size="lg"
              className="bg-gradient-to-r from-primary to-accent hover:shadow-lg hover:shadow-primary/25 transform hover:scale-105 transition-all duration-300"
            >
              Book Services
              <Calendar className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <Link to="/register?role=vendor">
            <Button
              variant="outline"
              size="lg"
              className="border-primary/20 hover:bg-primary/5 hover:border-primary/40 transform hover:scale-105 transition-all duration-300 hover:text-black"
            >
              Join as Professional
              <Scissors className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Feature highlights */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
          <Card className="border-border/50 hover:border-primary/20 transition-all duration-300">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Search className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Easy Search</h3>
              <p className="text-sm text-muted-foreground">
                Find nearby professionals with ratings and reviews
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover:border-primary/20 transition-all duration-300">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-semibold mb-2">At-Home Service</h3>
              <p className="text-sm text-muted-foreground">
                Professional services delivered to your location
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover:border-primary/20 transition-all duration-300">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Flexible Booking</h3>
              <p className="text-sm text-muted-foreground">
                Book instantly or schedule for later
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover:border-primary/20 transition-all duration-300">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                <CreditCard className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-semibold mb-2">Secure Payment</h3>
              <p className="text-sm text-muted-foreground">
                Multiple payment options with secure processing
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>



      {/* Services Section */}
      <section className="py-20 bg-muted/20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              <span className="text-foreground">Popular</span>
              <br />
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Beauty Services
              </span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              From everyday styling to special occasion looks, find the perfect service for every need.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Scissors,
                title: 'Hair Services',
                description: 'Cutting, styling, coloring, and treatments by professional stylists',
                services: ['Haircut & Styling', 'Hair Coloring', 'Hair Treatment', 'Blowdry']
              },
              {
                icon: Palette,
                title: 'Makeup Services',
                description: 'Professional makeup for all occasions and events',
                services: ['Bridal Makeup', 'Party Makeup', 'Photoshoot Makeup', 'Everyday Makeup']
              },
              {
                icon: Sparkles,
                title: 'Skincare & Spa',
                description: 'Rejuvenating treatments for healthy, glowing skin',
                services: ['Facial Treatment', 'Deep Cleansing', 'Anti-aging', 'Massage Therapy']
              }
            ].map((service, index) => (
              <Card key={index} className="group hover:shadow-xl hover:shadow-primary/10 transition-all duration-500 hover:-translate-y-2 border-border/50 hover:border-primary/20">
                <CardHeader>
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-all duration-300 ${
                    index % 2 === 0 
                      ? 'bg-primary/10 group-hover:bg-primary/20' 
                      : 'bg-accent/10 group-hover:bg-accent/20'
                  }`}>
                    <service.icon className={`w-7 h-7 ${
                      index % 2 === 0 ? 'text-primary' : 'text-accent'
                    }`} />
                  </div>
                  <CardTitle className="text-xl group-hover:text-primary transition-colors">
                    {service.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-6 leading-relaxed">
                    {service.description}
                  </p>
                  
                  <div className="space-y-2">
                    {service.services.map((item) => (
                      <div key={item} className="flex items-center text-sm">
                        <Star className="w-3 h-3 text-primary mr-2 flex-shrink-0" />
                        <span className="text-muted-foreground">{item}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <Card className="inline-block p-8 bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
            <CardContent className="p-0">
              <h3 className="text-3xl font-bold mb-4">Ready to Get Started?</h3>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                Join thousands of satisfied customers who trust BeautyBook for their beauty needs.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/register?role=customer">
                  <Button size="lg" className="bg-gradient-to-r from-primary to-accent hover:shadow-lg hover:shadow-primary/25 transform hover:scale-105 transition-all duration-300">
                    Book Your First Service
                  </Button>
                </Link>
                <Link to="/search">
                  <Button variant="outline" size="lg" className="border-primary/20 hover:bg-primary/5">
                    Browse Services
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/20">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center space-x-2 mb-4">
                <Sparkles className="h-8 w-8 text-primary" />
                <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  BeautyBook
                </span>
              </div>
              <p className="text-muted-foreground mb-4 max-w-md">
                Connecting customers with professional beauty service providers for convenient, 
                high-quality at-home services.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">For Customers</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div>Book Services</div>
                <div>Find Professionals</div>
                <div>Track Bookings</div>
                <div>Leave Reviews</div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">For Professionals</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div>Join Platform</div>
                <div>Manage Bookings</div>
                <div>Grow Business</div>
                <div>Get Paid</div>
              </div>
            </div>
          </div>
          
          <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
            © 2024 BeautyBook. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
