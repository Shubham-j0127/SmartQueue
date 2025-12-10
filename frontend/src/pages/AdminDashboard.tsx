import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueue } from '@/contexts/QueueContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  LogOut, Phone, AlertTriangle, Users, CheckCircle2, 
  Clock, Plus, List, Activity 
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout, queue, completedQueue, callCustomer, completeCustomer, addEmergency, services, getCustomerHistory } = useQueue();
  
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyService, setEmergencyService] = useState('');
  const [emergencyCustomerId, setEmergencyCustomerId] = useState('');
  const [showCompleted, setShowCompleted] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [customerHistory, setCustomerHistory] = useState([]);

  useEffect(() => {
    if (!user || user.type !== 'admin') {
      navigate('/auth');
    }
  }, [user, navigate]);

  const handleCallCustomer = (tokenNumber: string, customerName: string) => {
    callCustomer(tokenNumber);
    toast({
      title: 'Customer Service Completed',
      description: `${customerName} (${tokenNumber}) service has been completed`,
    });
  };

  const handleAddEmergency = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!emergencyName || !emergencyService) {
      toast({
        title: 'Error',
        description: 'Please fill in patient name and service',
        variant: 'destructive',
      });
      return;
    }

    const entry = await addEmergency(emergencyName, emergencyService, emergencyCustomerId);
    if (entry) {
      toast({
        title: 'Emergency Added',
        description: `${entry.customerName} added to queue with token ${entry.tokenNumber}`,
      });
      setEmergencyName('');
      setEmergencyService('');
      setEmergencyCustomerId('');
      setDialogOpen(false);
    } else {
      toast({
        title: 'Error',
        description: 'Failed to add emergency case',
        variant: 'destructive',
      });
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSearchHistory = async () => {
    if (!customerId.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a customer ID',
        variant: 'destructive',
      });
      return;
    }

    const history = await getCustomerHistory(customerId.trim());
    setCustomerHistory(history);
    if (history.length === 0) {
      toast({
        title: 'No History Found',
        description: 'No queue history found for this customer ID',
        variant: 'destructive',
      });
    }
  };

  const waitingQueue = queue.filter(e => e.status === 'waiting');
  const allEmergencyCases = [...queue, ...completedQueue].filter(e => e.isEmergency);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 bg-card border-r border-border p-6 flex flex-col">
        <div className="mb-8">
          <h1 className="text-xl font-heading font-bold text-card-foreground">QueueSmart</h1>
          <p className="text-sm text-muted-foreground">Admin Panel</p>
        </div>

        <nav className="space-y-2 flex-1">
          <Button
            variant={!showCompleted && !showHistory ? 'secondary' : 'ghost'}
            className="w-full justify-start"
            onClick={() => { setShowCompleted(false); setShowHistory(false); }}
          >
            <Users className="mr-2 h-4 w-4" />
            Active Queue
          </Button>
          <Button
            variant={showCompleted ? 'secondary' : 'ghost'}
            className="w-full justify-start"
            onClick={() => { setShowCompleted(true); setShowHistory(false); }}
          >
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Completed
          </Button>
          <Button
            variant={showHistory ? 'secondary' : 'ghost'}
            className="w-full justify-start"
            onClick={() => { setShowCompleted(false); setShowHistory(true); }}
          >
            <Activity className="mr-2 h-4 w-4" />
            Customer History
          </Button>
        </nav>

        <Separator className="my-4" />

        <Button variant="ghost" onClick={handleLogout} className="justify-start text-muted-foreground">
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Waiting</p>
                  <p className="text-3xl font-heading font-bold text-card-foreground">
                    {waitingQueue.length}
                  </p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Clock className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed Today</p>
                  <p className="text-3xl font-heading font-bold text-card-foreground">
                    {completedQueue.length}
                  </p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Emergency Cases</p>
                  <p className="text-3xl font-heading font-bold text-card-foreground">
                    {allEmergencyCases.length}
                  </p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-destructive/10 flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-heading font-bold text-foreground">
              {showHistory ? 'Customer History' : showCompleted ? 'Completed Customers' : 'Active Queue'}
            </h2>
            <p className="text-muted-foreground">
              {showHistory
                ? 'View customer queue history'
                : showCompleted
                ? 'List of all served customers'
                : 'Manage customers waiting in queue'}
            </p>
          </div>
          
          {!showCompleted && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-primary">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Emergency
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    Add Emergency Case
                  </DialogTitle>
                  <DialogDescription>
                    Emergency cases will be added to the front of the queue. This may increase wait times for other patients.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddEmergency} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="emergency-name">Patient Name</Label>
                    <Input
                      id="emergency-name"
                      placeholder="Enter patient name"
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emergency-customer-id">Customer ID (Optional)</Label>
                    <Input
                      id="emergency-customer-id"
                      placeholder="Enter registered customer ID"
                      value={emergencyCustomerId}
                      onChange={(e) => setEmergencyCustomerId(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emergency-service">Service Required</Label>
                    <Select value={emergencyService} onValueChange={setEmergencyService}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select service" />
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
                  <Button type="submit" className="w-full bg-destructive hover:bg-destructive/90">
                    Add to Queue
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Content */}
        {showHistory ? (
          /* History View */
          <Card className="border-0 shadow-xl">
            <CardContent className="p-6">
              <div className="flex gap-4 mb-6">
                <div className="flex-1">
                  <Label htmlFor="customer-id">Customer ID</Label>
                  <Input
                    id="customer-id"
                    placeholder="Enter customer ID"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                  />
                </div>
                <div className="flex items-end">
                  <Button onClick={handleSearchHistory} className="gradient-primary">
                    Search History
                  </Button>
                </div>
              </div>

              <ScrollArea className="h-[400px]">
                {customerHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                    <Activity className="h-12 w-12 mb-4 opacity-50" />
                    <p>Enter a customer ID and click "Search History" to view their queue history</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {customerHistory.map((entry, index) => (
                      <div
                        key={entry.id}
                        className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="text-center min-w-[60px]">
                            <p className="text-xs text-muted-foreground">#{index + 1}</p>
                            <p className="text-lg font-heading font-bold text-foreground">
                              {entry.tokenNumber}
                            </p>
                          </div>
                          <Separator orientation="vertical" className="h-10" />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-foreground">{entry.customerName}</p>
                              {entry.isEmergency && (
                                <Badge variant="destructive" className="text-xs">
                                  Emergency
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{entry.service}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(entry.joinedAt).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant={
                            entry.status === 'completed'
                              ? 'secondary'
                              : entry.status === 'called'
                              ? 'default'
                              : 'outline'
                          }
                          className={
                            entry.status === 'completed'
                              ? 'bg-primary/10 text-primary'
                              : entry.status === 'called'
                              ? 'bg-orange-100 text-orange-800'
                              : ''
                          }
                        >
                          {entry.status === 'completed' && <CheckCircle2 className="mr-1 h-3 w-3" />}
                          {entry.status.charAt(0).toUpperCase() + entry.status.slice(1)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        ) : (
          /* Queue List */
          <Card className="border-0 shadow-xl">
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                {(showCompleted ? completedQueue : waitingQueue).length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                    <List className="h-12 w-12 mb-4 opacity-50" />
                    <p>No {showCompleted ? 'completed customers' : 'customers in queue'}</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {(showCompleted ? completedQueue : waitingQueue).map((entry, index) => (
                      <div
                        key={entry.id}
                        className={`p-4 flex items-center justify-between hover:bg-muted/50 transition-colors ${
                          entry.isEmergency ? 'bg-destructive/5' : ''
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="text-center min-w-[60px]">
                            <p className="text-xs text-muted-foreground">#{index + 1}</p>
                            <p className="text-lg font-heading font-bold text-foreground">
                              {entry.tokenNumber}
                            </p>
                          </div>
                          <Separator orientation="vertical" className="h-10" />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-foreground">{entry.customerName}</p>
                              {entry.isEmergency && (
                                <Badge variant="destructive" className="text-xs">
                                  Emergency
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{entry.service}</p>
                          </div>
                        </div>

                        {!showCompleted && (
                          <div className="flex gap-2">
                            {entry.status === 'waiting' && (
                              <Button
                                onClick={() => handleCallCustomer(entry.tokenNumber, entry.customerName)}
                                className="gradient-primary"
                              >
                                <Phone className="mr-2 h-4 w-4" />
                                Call
                              </Button>
                            )}
                            {entry.status === 'called' && (
                              <Button
                                onClick={() => completeCustomer(entry.tokenNumber)}
                                variant="secondary"
                              >
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                Complete
                              </Button>
                            )}
                          </div>
                        )}

                        {showCompleted && (
                          <div className="flex flex-col items-end gap-1">
                            <Badge variant="secondary" className="bg-primary/10 text-primary">
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              Completed
                            </Badge>
                            {entry.completedAt && (
                              <p className="text-xs text-muted-foreground">
                                {entry.completedAt.toLocaleString('en-IN', {
                                  timeZone: 'Asia/Kolkata',
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
