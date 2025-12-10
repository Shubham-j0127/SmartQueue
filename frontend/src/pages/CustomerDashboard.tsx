import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueue } from '@/contexts/QueueContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { LogOut, Clock, Users, Ticket, CheckCircle2, AlertCircle, Bell } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import io, { Socket } from 'socket.io-client';
import { Alert, AlertDescription } from '@/components/ui/alert';

const CustomerDashboard = () => {
  const navigate = useNavigate();
  const { user, logout, joinQueue, getUserQueueEntry, getWaitingTime, getCurrentPosition, services, getMyHistory, queue } = useQueue();

  const [name, setName] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [queueEntry, setQueueEntry] = useState(getUserQueueEntry());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [history, setHistory] = useState([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');

  useEffect(() => {
    if (!user || user.type !== 'customer') {
      navigate('/auth');
    }
  }, [user, navigate]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
      setQueueEntry(getUserQueueEntry());
    }, 1000);
    return () => clearInterval(interval);
  }, [getUserQueueEntry]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      // Fetch history when user is available
      const fetchHistory = async () => {
        const hist = await getMyHistory();
        setHistory(hist);
      };
      fetchHistory();
    }
  }, [user, getMyHistory]);

  useEffect(() => {
    // Initialize Socket.IO connection
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('customer-called', (data: { tokenNumber: string; customerName: string }) => {
      // Check if this notification is for the current user by finding their queue entry
      const userEntry = queue.find(e => e.customerId === user?.id && e.tokenNumber === data.tokenNumber && e.status === 'waiting');
      if (userEntry) {
        setNotificationMessage(`Your token ${data.tokenNumber} has been called! Please proceed to the service counter.`);
        setShowNotification(true);

        // Auto-complete after 30 seconds
        setTimeout(async () => {
          setShowNotification(false);
          // Auto-complete the service
          try {
            const response = await fetch(`http://localhost:5000/api/queue/complete/${data.tokenNumber}`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${localStorage.getItem('token')}`,
              },
            });
            if (response.ok) {
              // Refresh queue data
              setQueueEntry(null);
              toast({
                title: 'Service Completed',
                description: 'Your service has been completed. Thank you!',
              });
            }
          } catch (error) {
            console.error('Auto-complete error:', error);
          }
        }, 30000);
      }
    });

    newSocket.on('customer-joined', () => {
      // Refresh queue data when a customer joins
      setQueueEntry(getUserQueueEntry());
    });

    return () => {
      newSocket.close();
    };
  }, [queue, user]);

  const handleJoinQueue = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !selectedService) {
      toast({
        title: 'Error',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    const entry = await joinQueue(name, selectedService);
    if (entry) {
      setQueueEntry(entry);
      toast({
        title: 'Queue Joined Successfully!',
        description: `Your token number is ${entry.tokenNumber}`,
      });
    } else {
      toast({
        title: 'Error',
        description: 'Failed to join queue. You may already be in the queue.',
        variant: 'destructive',
      });
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const formatTimeIST = (date: Date) => {
    return date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const getExpectedTime = () => {
    if (!queueEntry) return '';
    const waitingMins = getWaitingTime(queueEntry.tokenNumber);
    const expectedTime = new Date(currentTime.getTime() + waitingMins * 60000);
    return formatTimeIST(expectedTime);
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-heading font-bold text-card-foreground">QueueSmart</h1>
            <p className="text-sm text-muted-foreground">Welcome, {user.name}</p>
            <p className="text-xs text-muted-foreground">Customer ID: {user.id}</p>
          </div>
          <Button variant="ghost" onClick={handleLogout} className="text-muted-foreground">
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Notification */}
        {showNotification && (
          <Alert className="mb-8 border-primary bg-primary/5">
            <Bell className="h-4 w-4" />
            <AlertDescription className="text-lg font-medium">
              {notificationMessage}
            </AlertDescription>
          </Alert>
        )}

        {/* Current Time */}
        <div className="text-center mb-8">
          <p className="text-sm text-muted-foreground">Current Time (IST)</p>
          <p className="text-2xl font-heading font-bold text-foreground">
            {formatTimeIST(currentTime)}
          </p>
        </div>

        {queueEntry ? (
          /* Queue Status View */
          <div className="max-w-2xl mx-auto space-y-6">
            <Card className="border-0 shadow-xl overflow-hidden">
              <div className="gradient-primary p-6 text-center">
                <Badge variant="secondary" className="mb-4 text-lg px-4 py-1">
                  Token Number
                </Badge>
                <h2 className="text-5xl font-heading font-bold text-primary-foreground mb-2">
                  {queueEntry.tokenNumber}
                </h2>
                <p className="text-primary-foreground/80">{queueEntry.service}</p>
              </div>
              <CardContent className="p-6">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-4 bg-muted rounded-xl">
                    <Users className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Position</p>
                    <p className="text-2xl font-heading font-bold text-foreground">
                      #{getCurrentPosition(queueEntry.tokenNumber)}
                    </p>
                  </div>
                  <div className="p-4 bg-muted rounded-xl">
                    <Clock className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Est. Wait</p>
                    <p className="text-2xl font-heading font-bold text-foreground">
                      {getWaitingTime(queueEntry.tokenNumber)} min
                    </p>
                  </div>
                  <div className="p-4 bg-muted rounded-xl">
                    <Ticket className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Expected At</p>
                    <p className="text-lg font-heading font-bold text-foreground">
                      {getExpectedTime()}
                    </p>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-accent/50 rounded-xl flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="font-medium text-accent-foreground">Important</p>
                    <p className="text-sm text-muted-foreground">
                      Please arrive 5 minutes before your expected time. Your token may be skipped if you're not present when called.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <CheckCircle2 className="h-6 w-6 text-primary" />
                  <h3 className="text-lg font-heading font-semibold text-card-foreground">
                    Queue Status
                  </h3>
                </div>
                <div className="relative">
                  <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full gradient-primary rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(10, 100 - (getCurrentPosition(queueEntry.tokenNumber) - 1) * 20)}%`,
                      }}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    {getCurrentPosition(queueEntry.tokenNumber) === 1
                      ? "You're next! Please be ready."
                      : `${getCurrentPosition(queueEntry.tokenNumber) - 1} people ahead of you`}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          /* Join Queue Form */
          <Card className="max-w-md mx-auto border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="font-heading text-card-foreground">Join Queue</CardTitle>
              <CardDescription>Select a service to get your token</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleJoinQueue} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Your Name</Label>
                  <Input
                    id="name"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="service">Select Service</Label>
                  <Select value={selectedService} onValueChange={setSelectedService}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a service" />
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((service) => (
                        <SelectItem key={service} value={service}>
                          {service}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full gradient-primary">
                  Join Queue
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default CustomerDashboard;
