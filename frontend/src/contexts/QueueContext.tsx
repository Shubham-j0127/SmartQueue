import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import io from 'socket.io-client';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface QueueEntry {
  id: string;
  tokenNumber: string;
  customerId: string;
  customerName: string;
  service: string;
  joinedAt: Date;
  completedAt?: Date;
  status: 'waiting' | 'called' | 'completed';
  isEmergency: boolean;
}

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  type: 'customer' | 'admin';
}

interface QueueContextType {
  user: User | null;
  queue: QueueEntry[];
  completedQueue: QueueEntry[];
  services: string[];
  login: (email: string, password: string, isAdmin: boolean) => Promise<boolean>;
  register: (name: string, email: string, phone: string, address: string, password: string) => Promise<boolean>;
  logout: () => void;
  joinQueue: (name: string, service: string) => Promise<QueueEntry | null>;
  callCustomer: (tokenNumber: string) => Promise<void>; // Now marks customer as completed
  completeCustomer: (tokenNumber: string) => Promise<void>;
  addEmergency: (name: string, service: string, customerId?: string) => Promise<QueueEntry | null>;
  getUserQueueEntry: () => QueueEntry | null;
  getWaitingTime: (tokenNumber: string) => number;
  getCurrentPosition: (tokenNumber: string) => number;
}

const QueueContext = createContext<QueueContextType | undefined>(undefined);

const API_BASE = 'http://localhost:5000/api';

// Admin credentials - CHANGE THESE VALUES TO UPDATE ADMIN LOGIN
const ADMIN_EMAIL = 'shubhamjadhav9927@gmail.com';
const ADMIN_PASSWORD = 'Shubham@9927';

export function QueueProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [completedQueue, setCompletedQueue] = useState<QueueEntry[]>([]);
  const [services, setServices] = useState<string[]>([]);
  const [socket, setSocket] = useState<any>(null);

  const login = async (email: string, password: string, isAdmin: boolean): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, isAdmin }),
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const register = async (name: string, email: string, phone: string, address: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, address, password }),
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Register error:', error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const joinQueue = async (name: string, service: string): Promise<QueueEntry | null> => {
    if (!user || user.type !== 'customer') return null;

    try {
      const response = await fetch(`${API_BASE}/queue/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ service }),
      });
      const data = await response.json();
      if (response.ok) {
        const entry: QueueEntry = {
          id: data.id,
          tokenNumber: data.token_number,
          customerId: data.customer_id,
          customerName: data.customer_name,
          service: data.service,
          joinedAt: new Date(data.joined_at),
          completedAt: data.completed_at ? new Date(data.completed_at) : undefined,
          status: data.status,
          isEmergency: data.is_emergency,
        };
        setQueue(prev => [...prev, entry]);
        return entry;
      } else {
        console.error('Join queue error:', data.error);
        return null;
      }
    } catch (error) {
      console.error('Join queue error:', error);
      return null;
    }
  };

  const callCustomer = async (tokenNumber: string) => {
    try {
      const response = await fetch(`${API_BASE}/queue/call/${tokenNumber}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        // Refresh queue
        fetchQueue();
      }
    } catch (error) {
      console.error('Call customer error:', error);
    }
  };

  const completeCustomer = async (tokenNumber: string) => {
    try {
      const response = await fetch(`${API_BASE}/queue/complete/${tokenNumber}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        // Refresh queue
        fetchQueue();
      }
    } catch (error) {
      console.error('Complete customer error:', error);
    }
  };

  const addEmergency = async (name: string, service: string, customerId?: string): Promise<QueueEntry | null> => {
    try {
      const requestBody: any = { name, service };
      if (customerId && customerId.trim()) {
        requestBody.customerId = customerId.trim();
      }

      const response = await fetch(`${API_BASE}/queue/emergency`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });
      const data = await response.json();
      if (response.ok) {
        const entry: QueueEntry = {
          id: data.id,
          tokenNumber: data.token_number,
          customerId: data.customer_id,
          customerName: data.customer_name,
          service: data.service,
          joinedAt: new Date(data.joined_at),
          status: data.status,
          isEmergency: data.is_emergency,
        };
        setQueue(prev => [entry, ...prev]);
        return entry;
      } else {
        console.error('Add emergency error:', data.error);
        return null;
      }
    } catch (error) {
      console.error('Add emergency error:', error);
      return null;
    }
  };

  const getUserQueueEntry = (): QueueEntry | null => {
    if (!user || user.type !== 'customer') return null;
    return queue.find(e => e.customerId === user.id && e.status === 'waiting') || null;
  };

  const getWaitingTime = (tokenNumber: string): number => {
    const position = getCurrentPosition(tokenNumber);
    return position * 5; // 5 minutes per customer
  };

  const getCurrentPosition = (tokenNumber: string): number => {
    const waitingQueue = queue.filter(e => e.status === 'waiting');
    const index = waitingQueue.findIndex(e => e.tokenNumber === tokenNumber);
    return index === -1 ? 0 : index + 1;
  };

  const getMyHistory = async (): Promise<QueueEntry[]> => {
    if (!user || user.type !== 'customer') return [];
    try {
      const response = await fetch(`${API_BASE}/queue/my-history`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        return data.map((item: any) => ({
          id: item.id,
          tokenNumber: item.token_number,
          customerId: item.customer_id,
          customerName: item.customer_name,
          service: item.service,
          joinedAt: new Date(item.joined_at),
          status: item.status,
          isEmergency: item.is_emergency,
        }));
      } else {
        console.error('Failed to fetch my history');
        return [];
      }
    } catch (error) {
      console.error('Error fetching my history:', error);
      return [];
    }
  };

  const getCustomerHistory = async (customerId: string): Promise<QueueEntry[]> => {
    if (!user || user.type !== 'admin') return [];
    try {
      const response = await fetch(`${API_BASE}/queue/history/${customerId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        return data.map((item: any) => ({
          id: item.id,
          tokenNumber: item.token_number,
          customerId: item.customer_id,
          customerName: item.customer_name,
          service: item.service,
          joinedAt: new Date(item.joined_at),
          completedAt: item.completed_at ? new Date(item.completed_at) : undefined,
          status: item.status,
          isEmergency: item.is_emergency,
        }));
      } else {
        console.error('Failed to fetch customer history');
        return [];
      }
    } catch (error) {
      console.error('Error fetching customer history:', error);
      return [];
    }
  };

  const fetchServices = async () => {
    try {
      const response = await fetch(`${API_BASE}/services`);
      if (response.ok) {
        const data = await response.json();
        setServices(data);
      } else {
        console.error('Failed to fetch services');
      }
    } catch (error) {
      console.error('Error fetching services:', error);
    }
  };

  const fetchQueue = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE}/queue`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        const queueEntries: QueueEntry[] = data.map((item: any) => ({
          id: item.id,
          tokenNumber: item.token_number,
          customerId: item.customer_id,
          customerName: item.customer_name,
          service: item.service,
          joinedAt: new Date(item.joined_at),
          completedAt: item.completed_at ? new Date(item.completed_at) : undefined,
          status: item.status,
          isEmergency: item.is_emergency,
        }));
        setQueue(queueEntries.filter(e => e.status === 'waiting' || e.status === 'called'));
        setCompletedQueue(queueEntries.filter(e => e.status === 'completed'));
      } else {
        console.error('Failed to fetch queue');
      }
    } catch (error) {
      console.error('Error fetching queue:', error);
    }
  };

  // Verify token on app initialization
  useEffect(() => {
    const verifyToken = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        try {
          const response = await fetch(`${API_BASE}/auth/me`, {
            headers: {
              Authorization: `Bearer ${storedToken}`,
            },
          });
          if (response.ok) {
            const data = await response.json();
            setUser(data.user);
            setToken(storedToken);
          } else {
            // Token is invalid, remove it
            localStorage.removeItem('token');
            setToken(null);
          }
        } catch (error) {
          console.error('Token verification error:', error);
          localStorage.removeItem('token');
          setToken(null);
        }
      }
    };

    verifyToken();
  }, []);

  useEffect(() => {
    fetchServices();
    fetchQueue();
  }, [token]);

  // Initialize Socket.IO connection
  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('customer-called', (data: { tokenNumber: string; customerName: string }) => {
      // Refresh queue when a customer is called
      fetchQueue();
      // Emit queue-updated event for real-time updates
      newSocket.emit('queue-updated');
      // Show notification to admin
      if (user?.type === 'admin') {
        // Could add toast notification here
        console.log(`Customer ${data.customerName} (${data.tokenNumber}) has been called`);
      }
    });

    newSocket.on('customer-completed', (data: { tokenNumber: string; customerName: string }) => {
      // Refresh queue when a customer is completed
      fetchQueue();
      // Emit queue-updated event for real-time updates
      newSocket.emit('queue-updated');
      // Show notification to admin
      if (user?.type === 'admin') {
        // Could add toast notification here
        console.log(`Customer ${data.customerName} (${data.tokenNumber}) service completed`);
      }
    });

    newSocket.on('customer-joined', () => {
      // Refresh queue when a customer joins
      fetchQueue();
    });

    return () => {
      newSocket.close();
    };
  }, [user]);

  return (
    <QueueContext.Provider
      value={{
        user,
        queue,
        completedQueue,
        services,
        login,
        register,
        logout,
        joinQueue,
        callCustomer,
        completeCustomer,
        addEmergency,
        getUserQueueEntry,
        getWaitingTime,
        getCurrentPosition,
        getMyHistory,
        getCustomerHistory,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
}

export function useQueue() {
  const context = useContext(QueueContext);
  if (!context) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return context;
}
