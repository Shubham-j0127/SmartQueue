import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, Users, Zap, Shield, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Clock,
      title: 'Save Time',
      description: 'No more waiting in long physical queues. Join from anywhere.',
    },
    {
      icon: Users,
      title: 'Real-time Updates',
      description: 'Track your position and estimated wait time in real-time.',
    },
    {
      icon: Zap,
      title: 'Quick Service',
      description: 'Optimized queue management for faster service delivery.',
    },
    {
      icon: Shield,
      title: 'Secure & Safe',
      description: 'Your data is protected with enterprise-grade security.',
    },
  ];

  const comparison = [
    {
      feature: 'Wait in physical line',
      manual: true,
      digital: false,
    },
    {
      feature: 'Real-time position tracking',
      manual: false,
      digital: true,
    },
    {
      feature: 'Estimated wait time',
      manual: false,
      digital: true,
    },
    {
      feature: 'Join from anywhere',
      manual: false,
      digital: true,
    },
    {
      feature: 'SMS/App notifications',
      manual: false,
      digital: true,
    },
    {
      feature: 'Paper tickets required',
      manual: true,
      digital: false,
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative gradient-hero py-20 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,hsl(173_45%_85%/0.4),transparent_50%)]" />
        <div className="container mx-auto px-4 relative">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-primary font-medium mb-4 animate-fade-in">
              Smart Queue Management System
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-heading font-bold text-foreground mb-6 leading-tight">
              "Your time is precious.{' '}
              <span className="text-gradient">Let us manage the wait.</span>"
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Skip the hassle of physical queues. Join digitally, track your position in real-time, 
              and arrive just when it's your turn.
            </p>
            <Button
              size="lg"
              className="gradient-primary text-lg px-8 py-6 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 group"
              onClick={() => navigate('/auth')}
            >
              Join Queue Now
              <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
              Why Choose Digital Queue?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Experience the future of queue management with our smart digital solution
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card
                key={index}
                className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 bg-card"
              >
                <CardContent className="p-6 text-center">
                  <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4">
                    <feature.icon className="w-7 h-7 text-primary-foreground" />
                  </div>
                  <h3 className="text-xl font-heading font-semibold text-card-foreground mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison Section */}
      <section className="py-20 bg-muted/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
              Manual Queue vs Digital Queue
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              See how digital queue management transforms your waiting experience
            </p>
          </div>
          <div className="max-w-3xl mx-auto">
            <Card className="overflow-hidden shadow-xl border-0">
              <div className="grid grid-cols-3 bg-primary text-primary-foreground p-4 font-heading font-semibold">
                <div>Feature</div>
                <div className="text-center">Manual Queue</div>
                <div className="text-center">Digital Queue</div>
              </div>
              {comparison.map((item, index) => (
                <div
                  key={index}
                  className={`grid grid-cols-3 p-4 items-center ${
                    index % 2 === 0 ? 'bg-card' : 'bg-muted/30'
                  }`}
                >
                  <div className="text-card-foreground font-medium">{item.feature}</div>
                  <div className="flex justify-center">
                    {item.manual ? (
                      <CheckCircle2 className="w-6 h-6 text-muted-foreground" />
                    ) : (
                      <XCircle className="w-6 h-6 text-destructive/60" />
                    )}
                  </div>
                  <div className="flex justify-center">
                    {item.digital ? (
                      <CheckCircle2 className="w-6 h-6 text-primary" />
                    ) : (
                      <XCircle className="w-6 h-6 text-destructive/60" />
                    )}
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 gradient-primary">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-primary-foreground mb-4">
            Ready to Skip the Wait?
          </h2>
          <p className="text-primary-foreground/80 max-w-2xl mx-auto mb-8">
            Join thousands of smart users who save hours every week with our digital queue system.
          </p>
          <Button
            size="lg"
            variant="secondary"
            className="text-lg px-8 py-6 rounded-full shadow-lg hover:shadow-xl transition-all duration-300"
            onClick={() => navigate('/auth')}
          >
            Get Started Free
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-foreground text-background py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-background/60">
            © 2024 QueueSmart. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
