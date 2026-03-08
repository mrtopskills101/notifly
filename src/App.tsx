import { Bell, Check, Send, Users, Radio, User, History, LayoutDashboard, Smartphone } from "lucide-react";
import { useState, useEffect, useRef, type FormEvent, type FC } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

// Types
type User = {
  id: number;
  username: string;
  last_seen: string;
};

type Notification = {
  id: number;
  title: string;
  message: string;
  type: 'broadcast' | 'targeted';
  target_user_id: number | null;
  created_at: string;
  read: boolean;
};

// --- Components ---

const Toast: FC<{ title: string; message: string; onClose: () => void }> = ({ title, message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed top-4 right-4 z-50 w-80 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-800 p-4 flex gap-3"
    >
      <div className="bg-indigo-100 dark:bg-indigo-900/30 p-2 rounded-full h-fit">
        <Bell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
      </div>
      <div className="flex-1">
        <h4 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{title}</h4>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{message}</p>
      </div>
      <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600">
        <span className="sr-only">Close</span>
        ×
      </button>
    </motion.div>
  );
};

// --- Admin Dashboard ---

const AdminDashboard = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedUser, setSelectedUser] = useState<number | 'all'>('all');
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchHistory();
    const interval = setInterval(() => {
        fetchUsers();
        fetchHistory();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchUsers = async () => {
    const res = await fetch('/api/users');
    if (res.ok) setUsers(await res.json());
  };

  const fetchHistory = async () => {
    const res = await fetch('/api/notifications/all');
    if (res.ok) setNotifications(await res.json());
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!title || !message) return;
    setSending(true);

    try {
      if (selectedUser === 'all') {
        await fetch('/api/notifications/broadcast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, message }),
        });
      } else {
        await fetch('/api/notifications/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: selectedUser, title, message }),
        });
      }
      setTitle("");
      setMessage("");
      fetchHistory();
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans p-6 md:p-12">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Header */}
        <div className="lg:col-span-12 mb-8">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-2">Notify<span className="text-indigo-600">Admin</span></h1>
          <p className="text-zinc-500 font-mono">SYSTEM CONTROL PANEL v1.0</p>
        </div>

        {/* Compose Section */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 rounded-none border border-black/10 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-indigo-600" />
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Send className="w-5 h-5" /> Compose Notification
            </h2>
            
            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Target Audience</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUser('all')}
                    className={cn(
                      "flex items-center justify-center gap-2 p-3 border text-sm font-medium transition-all",
                      selectedUser === 'all' 
                        ? "bg-indigo-600 text-white border-indigo-600" 
                        : "bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400"
                    )}
                  >
                    <Radio className="w-4 h-4" /> Broadcast
                  </button>
                  <select
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                    className={cn(
                        "p-3 border text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500",
                        selectedUser !== 'all' ? "border-indigo-600 ring-2 ring-indigo-500" : "border-zinc-200"
                    )}
                  >
                    <option value="all">Select Specific User...</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.username}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-3 bg-zinc-50 border border-zinc-200 focus:border-indigo-600 focus:outline-none transition-colors"
                  placeholder="e.g. System Maintenance"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  className="w-full p-3 bg-zinc-50 border border-zinc-200 focus:border-indigo-600 focus:outline-none transition-colors resize-none"
                  placeholder="Type your notification content here..."
                />
              </div>

              <button
                type="submit"
                disabled={sending || !title || !message}
                className="w-full bg-black text-white p-4 font-bold uppercase tracking-widest hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {sending ? "Sending..." : "Send Notification"}
              </button>
            </form>
          </div>

          {/* Active Users List */}
          <div className="bg-white p-6 border border-black/10 shadow-sm">
             <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Users className="w-5 h-5" /> Active Users ({users.length})
            </h2>
            <div className="max-h-48 overflow-y-auto pr-2 space-y-2">
              {users.length === 0 ? (
                <p className="text-zinc-400 text-sm italic">No users registered yet.</p>
              ) : (
                users.map(user => (
                  <div key={user.id} className="flex items-center justify-between p-2 bg-zinc-50 border border-zinc-100">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center font-bold text-xs">
                        {user.username.substring(0, 2).toUpperCase()}
                      </div>
                      <span className="font-medium text-sm">{user.username}</span>
                    </div>
                    <span className="text-xs font-mono text-zinc-400">ID: {user.id}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* History Section */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-black/10 shadow-sm min-h-[600px] flex flex-col">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <History className="w-5 h-5" /> Transmission Log
              </h2>
              <span className="text-xs font-mono bg-zinc-200 px-2 py-1 rounded text-zinc-600">
                {notifications.length} RECORDS
              </span>
            </div>
            
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-zinc-100 sticky top-0 z-10">
                  <tr>
                    <th className="p-4 text-xs font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-200">Type</th>
                    <th className="p-4 text-xs font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-200">Content</th>
                    <th className="p-4 text-xs font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-200 w-32">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.map((notif) => (
                    <tr key={notif.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors group">
                      <td className="p-4 align-top">
                        <span className={cn(
                          "inline-flex items-center px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide border",
                          notif.type === 'broadcast' 
                            ? "bg-purple-50 text-purple-700 border-purple-200" 
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        )}>
                          {notif.type === 'broadcast' ? <Radio className="w-3 h-3 mr-1" /> : <User className="w-3 h-3 mr-1" />}
                          {notif.type}
                        </span>
                        {notif.target_user_id && (
                            <div className="mt-1 text-[10px] font-mono text-zinc-400">
                                To: User #{notif.target_user_id}
                            </div>
                        )}
                      </td>
                      <td className="p-4 align-top">
                        <div className="font-bold text-sm text-zinc-900">{notif.title}</div>
                        <div className="text-sm text-zinc-600 mt-1">{notif.message}</div>
                      </td>
                      <td className="p-4 align-top">
                        <div className="font-mono text-xs text-zinc-400">
                          {format(new Date(notif.created_at), 'MMM d, HH:mm')}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {notifications.length === 0 && (
                    <tr>
                        <td colSpan={3} className="p-12 text-center text-zinc-400 italic">No notifications sent yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Client App ---

const ClientApp = () => {
  const [user, setUser] = useState<User | null>(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeToasts, setActiveToasts] = useState<{id: number, title: string, message: string}[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!usernameInput) return;

    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: usernameInput }),
    });

    if (res.ok) {
      const userData = await res.json();
      setUser(userData);
      connectWebSocket(userData.id);
      fetchNotifications(userData.id);
    }
  };

  const fetchNotifications = async (userId: number) => {
    const res = await fetch(`/api/notifications/${userId}`);
    if (res.ok) {
      setNotifications(await res.json());
    }
  };

  const connectWebSocket = (userId: number) => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('Connected to WS');
      ws.send(JSON.stringify({ type: 'register', userId }));
    };

    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type === 'notification') {
        const notif = payload.data;
        // Add to list
        setNotifications(prev => [notif, ...prev]);
        // Show toast
        const toastId = Date.now();
        setActiveToasts(prev => [...prev, { id: toastId, title: notif.title, message: notif.message }]);
      }
    };

    ws.onclose = () => {
      console.log('WS Disconnected');
      // Simple reconnect logic could go here
    };

    wsRef.current = ws;
  };

  const removeToast = (id: number) => {
    setActiveToasts(prev => prev.filter(t => t.id !== id));
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-zinc-100">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-indigo-200">
              <Smartphone className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-zinc-900">Client Login</h1>
            <p className="text-zinc-500 mt-2">Enter a username to simulate a client device.</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Username (e.g. alice)"
              className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
            />
            <button
              type="submit"
              className="w-full bg-indigo-600 text-white p-4 rounded-xl font-semibold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
            >
              Connect Device
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 font-sans pb-20">
      {/* Toast Container */}
      <AnimatePresence>
        {activeToasts.map(toast => (
          <Toast
            key={toast.id}
            title={toast.title}
            message={toast.message}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </AnimatePresence>

      {/* App Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            Inbox
          </h1>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-zinc-600">{user.username}</span>
            <div className="w-8 h-8 bg-zinc-200 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-zinc-500" />
            </div>
          </div>
        </div>
      </header>

      {/* Notification Feed */}
      <main className="max-w-md mx-auto p-4 space-y-4">
        {notifications.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-zinc-200 rounded-full mx-auto flex items-center justify-center mb-4">
              <Bell className="w-6 h-6 text-zinc-400" />
            </div>
            <h3 className="text-zinc-900 font-medium">No notifications</h3>
            <p className="text-zinc-500 text-sm mt-1">You're all caught up!</p>
          </div>
        ) : (
          notifications.map(notif => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              key={notif.id}
              className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-100 relative overflow-hidden"
            >
              {notif.type === 'broadcast' && (
                <div className="absolute top-0 right-0 bg-indigo-50 text-indigo-600 text-[10px] px-2 py-1 font-bold uppercase rounded-bl-xl">
                  Broadcast
                </div>
              )}
              <div className="flex gap-4">
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                  notif.type === 'broadcast' ? "bg-indigo-100 text-indigo-600" : "bg-emerald-100 text-emerald-600"
                )}>
                  {notif.type === 'broadcast' ? <Radio className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-900">{notif.title}</h3>
                  <p className="text-zinc-600 text-sm mt-1 leading-relaxed">{notif.message}</p>
                  <p className="text-xs text-zinc-400 mt-3 font-medium">
                    {format(new Date(notif.created_at), 'h:mm a')}
                  </p>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </main>
    </div>
  );
};

// --- Main Layout ---

export default function App() {
  const [view, setView] = useState<'landing' | 'admin' | 'client'>('landing');

  if (view === 'landing') {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-8 max-w-2xl">
          <h1 className="text-6xl font-bold tracking-tighter mb-4">Notify<span className="text-indigo-600">.io</span></h1>
          <p className="text-xl text-zinc-500">Real-time notification infrastructure demo.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-lg mx-auto">
            <button
              onClick={() => setView('admin')}
              className="group relative p-8 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-2xl transition-all text-left"
            >
              <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <LayoutDashboard className="w-6 h-6 text-zinc-400" />
              </div>
              <h3 className="text-xl font-bold text-zinc-900 mb-2">Admin Portal</h3>
              <p className="text-zinc-500 text-sm">Send broadcasts and manage users.</p>
            </button>

            <button
              onClick={() => setView('client')}
              className="group relative p-8 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-2xl transition-all text-left"
            >
              <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <Smartphone className="w-6 h-6 text-zinc-400" />
              </div>
              <h3 className="text-xl font-bold text-zinc-900 mb-2">Client App</h3>
              <p className="text-zinc-500 text-sm">Simulate a user device receiving alerts.</p>
            </button>
          </div>
          
          <p className="text-xs text-zinc-400 pt-8">
            Tip: Open the Client App in a new tab (or multiple tabs) to see real-time delivery.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="fixed top-4 left-4 z-50">
        <button 
          onClick={() => setView('landing')}
          className="bg-black/80 hover:bg-black text-white px-4 py-2 rounded-full text-xs font-bold backdrop-blur-sm transition-colors"
        >
          ← Back to Home
        </button>
      </div>
      {view === 'admin' ? <AdminDashboard /> : <ClientApp />}
    </div>
  );
}
