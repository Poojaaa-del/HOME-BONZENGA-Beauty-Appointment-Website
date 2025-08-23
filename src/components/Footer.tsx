import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  Github, 
  Twitter, 
  Linkedin, 
  Mail, 
  Heart,
  ArrowUp
} from 'lucide-react';

const Footer = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (href: string) => {
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-card border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Footer Content */}
        <div className="py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Brand Column */}
            <div className="lg:col-span-2">
              <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-4">
                Ccube Netvix
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md leading-relaxed">
                Creating exceptional digital experiences that combine cutting-edge technology 
                with thoughtful design. Your vision, our expertise.
              </p>
              <div className="flex space-x-4">
                <Button variant="outline" size="sm" className="hover:bg-primary/10 hover:border-primary/20">
                  <Github className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" className="hover:bg-primary/10 hover:border-primary/20">
                  <Twitter className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" className="hover:bg-primary/10 hover:border-primary/20">
                  <Linkedin className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" className="hover:bg-primary/10 hover:border-primary/20">
                  <Mail className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
              <nav className="space-y-3">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => scrollToSection('#home')}
                  className="h-auto p-0 justify-start text-muted-foreground hover:text-primary"
                >
                  Home
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => scrollToSection('#about')}
                  className="h-auto p-0 justify-start text-muted-foreground hover:text-primary"
                >
                  About
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => scrollToSection('#services')}
                  className="h-auto p-0 justify-start text-muted-foreground hover:text-primary"
                >
                  Services
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => scrollToSection('#contact')}
                  className="h-auto p-0 justify-start text-muted-foreground hover:text-primary"
                >
                  Contact
                </Button>
              </nav>
            </div>

            {/* Services */}
            <div>
              <h4 className="text-lg font-semibold mb-4">Services</h4>
              <nav className="space-y-3">
                <div className="text-muted-foreground text-sm">Web Development</div>
                <div className="text-muted-foreground text-sm">Mobile Apps</div>
                <div className="text-muted-foreground text-sm">UI/UX Design</div>
                <div className="text-muted-foreground text-sm">E-Commerce</div>
                <div className="text-muted-foreground text-sm">Optimization</div>
              </nav>
            </div>
          </div>
        </div>

        <Separator />

        {/* Bottom Footer */}
        <div className="py-6 flex flex-col sm:flex-row justify-between items-center">
          <div className="flex items-center text-sm text-muted-foreground mb-4 sm:mb-0">
            <span>Made with</span>
            <Heart className="w-4 h-4 mx-1 text-red-500 fill-current" />
            <span>by Ccube Netvix Team</span>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-sm text-muted-foreground">
              © 2025 Ccu<span style={{ fontSize: '0.7em', verticalAlign: 'super' }}>³</span>e Netvix. All rights reserved.
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={scrollToTop}
              className="hover:bg-primary/10 hover:border-primary/20"
            >
              <ArrowUp className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;