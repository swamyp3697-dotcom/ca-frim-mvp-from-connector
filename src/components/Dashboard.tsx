import React, { useEffect, useState } from 'react';
import { 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  TrendingUp,
  ArrowUpRight,
  Search,
  Bell,
  Users,
  ChevronRight,
  FileText,
  CreditCard,
  Plus,
  Upload,
  Send,
  ShieldCheck
} from 'lucide-react';
import { motion } from 'motion/react';
import { db, collection, onSnapshot, query, orderBy, limit, OperationType, handleFirestoreError, Timestamp } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import Modal from './Modal';
import Notifications from './Notifications';

interface Stat {
  label: string;
  value: string;
  change: string;
  icon: any;
  color: string;
}

interface Deadline {
  id: string;
  clientId?: string;
  clientName: string;
  type: string;
  dueDate: any;
  status: string;
  priority: string;
}

export default function Dashboard({ onSelectClient }: { onSelectClient?: (id: string) => void }) {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stat[]>([
    { label: 'Active Clients', value: '0', change: '0%', icon: Users, color: 'text-blue-600' },
    { label: 'Pending Filings', value: '0', change: '0%', icon: Clock, color: 'text-amber-600' },
    { label: 'Completed (MTD)', value: '0', change: '0%', icon: CheckCircle2, color: 'text-emerald-600' },
    { label: 'Revenue (MTD)', value: '₹0', change: '0%', icon: TrendingUp, color: 'text-indigo-600' },
  ]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [clientsList, setClientsList] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    // Fetch Clients
    const unsubscribeClients = onSnapshot(collection(db, 'clients'), (snapshot) => {
      if (!snapshot.empty) {
        setClientsList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setStats(prev => prev.map(s => s.label === 'Active Clients' ? { ...s, value: snapshot.size.toString() } : s));
      } else {
        setClientsList([]);
        setStats(prev => prev.map(s => s.label === 'Active Clients' ? { ...s, value: '0' } : s));
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'clients'));

    // Fetch Upcoming Deadlines
    const q = query(collection(db, 'compliance'), orderBy('dueDate', 'asc'), limit(5));
    const unsubscribeCompliance = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const docs = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            dueDate: data.dueDate instanceof Timestamp ? data.dueDate.toDate() : new Date(data.dueDate),
            priority: data.status === 'Overdue' ? 'critical' : data.status === 'Due Soon' ? 'high' : 'medium'
          };
        }) as Deadline[];
        setDeadlines(docs);
        
        const pending = docs.filter(d => d.status !== 'Completed').length;
        setStats(prev => prev.map(s => s.label === 'Pending Filings' ? { ...s, value: pending.toString() } : s));
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'compliance'));

    return () => {
      unsubscribeClients();
      unsubscribeCompliance();
    };
  }, [user]);

  // Modal States
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', type: 'Pvt Ltd', gst: '' });
  const [notification, setNotification] = useState<string | null>(null);

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    showNotification(`Client "${newClient.name}" added successfully!`);
    setActiveModal(null);
    setNewClient({ name: '', type: 'Pvt Ltd', gst: '' });
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {notification && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 text-white px-6 py-3 rounded-xl shadow-2xl font-bold flex items-center gap-3"
        >
          <CheckCircle2 className="text-emerald-400" size={20} />
          {notification}
        </motion.div>
      )}

      {/* Header */}
      <header className="flex justify-between items-center mb-10">
        <div>
          <h2 className="text-3xl font-serif font-bold text-slate-900">Welcome back, {user?.displayName?.split(' ')[0] || 'Swamy'}</h2>
          <p className="text-slate-500 mt-1">Here's what's happening with your practice today.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search clients..." 
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 transition-all w-64"
            />
          </div>
          <button 
            onClick={() => setIsNotificationsOpen(true)}
            className="p-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors relative"
          >
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-brand-primary rounded-full border-2 border-white"></span>
          </button>
          <Notifications isOpen={isNotificationsOpen} onClose={() => setIsNotificationsOpen(false)} />
          <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-white font-bold overflow-hidden">
            {user?.photoURL ? <img src={user.photoURL} alt="Profile" referrerPolicy="no-referrer" /> : user?.displayName?.charAt(0) || 'S'}
          </div>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 rounded-2xl border-l-4 border-red-500 bg-red-50/30"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-red-100 text-red-600">
              <AlertCircle size={24} />
            </div>
            <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-red-100 text-red-600 uppercase tracking-wider">
              High Risk
            </span>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">Potential Penalties</h3>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            ₹{deadlines.filter(d => d.status === 'Overdue').length * 500}
          </p>
          <p className="text-[10px] text-red-600 mt-2 font-bold">
            {deadlines.filter(d => d.status === 'Overdue' || d.status === 'Urgent').length} Deadlines missed/near expiry
          </p>
        </motion.div>

        {stats.map((stat, i) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: (i + 1) * 0.1 }}
            key={stat.label}
            className="glass-card p-6 rounded-2xl"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-xl bg-slate-50 ${stat.color}`}>
                <stat.icon size={24} />
              </div>
              <span className={`text-xs font-bold px-2 py-1 rounded-lg ${
                stat.change.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
              }`}>
                {stat.change}
              </span>
            </div>
            <h3 className="text-slate-500 text-sm font-medium">{stat.label}</h3>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Critical Alerts: DSC Expiry */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="text-red-500" size={20} />
          <h3 className="font-bold text-slate-900">Critical Compliance Alerts</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {deadlines.filter(d => d.priority === 'critical').slice(0, 3).map((alert, i) => (
            <div key={i} className="p-4 rounded-xl border flex items-center justify-between bg-red-50 border-red-100">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{alert.type}</p>
                <h4 className="font-bold text-slate-900">{alert.clientName}</h4>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-red-600">{alert.dueDate.toLocaleDateString()}</p>
                <button className="text-[10px] font-bold text-brand-primary underline">Action Required</button>
              </div>
            </div>
          ))}
          {deadlines.filter(d => d.priority === 'critical').length === 0 && (
            <div className="col-span-3 p-8 text-center bg-emerald-50 border border-emerald-100 rounded-xl">
              <p className="text-emerald-700 font-bold">No critical alerts at the moment.</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Deadlines List */}
        <div className="lg:col-span-2 glass-card rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Clock size={18} className="text-brand-secondary" />
              Upcoming Deadlines
            </h3>
            <button className="text-sm font-medium text-brand-secondary hover:underline flex items-center gap-1">
              View Calendar <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {deadlines.length > 0 ? deadlines.map((deadline) => (
              <div 
                key={deadline.id} 
                onClick={() => deadline.clientId && onSelectClient?.(deadline.clientId)}
                className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-10 rounded-full ${
                    deadline.priority === 'critical' ? 'bg-red-500' :
                    deadline.priority === 'high' ? 'bg-amber-500' :
                    deadline.priority === 'medium' ? 'bg-blue-500' : 'bg-slate-300'
                  }`} />
                  <div>
                    <h4 className="font-bold text-slate-900">{deadline.clientName}</h4>
                    <p className="text-sm text-slate-500">{deadline.type} • Due {deadline.dueDate.toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                    deadline.status === 'Overdue' ? 'bg-red-100 text-red-700' :
                    deadline.status === 'Urgent' ? 'bg-amber-100 text-amber-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {deadline.status}
                  </span>
                  <ChevronRight size={18} className="text-slate-300 group-hover:text-slate-500 transition-colors" />
                </div>
              </div>
            )) : (
              <div className="p-12 text-center text-slate-400">
                <p>No upcoming deadlines found.</p>
              </div>
            )}
          </div>
        </div>

        {/* Firm Insights & Quick Actions */}
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-brand-secondary" />
              Firm Insights
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-xl">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase">Filing Efficiency</span>
                  <span className="text-xs font-bold text-emerald-600">0%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: '0%' }} />
                </div>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase">Revenue Target</span>
                  <span className="text-xs font-bold text-blue-600">₹0 / ₹5L</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: '0%' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl bg-brand-primary text-white">
            <h3 className="font-bold mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => setActiveModal('addClient')}
                className="p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors flex flex-col items-center gap-2 text-center"
              >
                <Users size={20} />
                <span className="text-xs font-medium">Add Client</span>
              </button>
              <button 
                onClick={() => setActiveModal('uploadDoc')}
                className="p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors flex flex-col items-center gap-2 text-center"
              >
                <FileText size={20} />
                <span className="text-xs font-medium">Upload Doc</span>
              </button>
              <button 
                onClick={() => setActiveModal('notice')}
                className="p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors flex flex-col items-center gap-2 text-center"
              >
                <AlertCircle size={20} />
                <span className="text-xs font-medium">Raise Notice</span>
              </button>
              <button 
                onClick={() => setActiveModal('bill')}
                className="p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors flex flex-col items-center gap-2 text-center"
              >
                <CreditCard size={20} />
                <span className="text-xs font-medium">Generate Bill</span>
              </button>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl">
            <h3 className="font-bold text-slate-900 mb-4">Firm Activity</h3>
            <div className="space-y-4">
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <Clock size={40} className="mb-3 opacity-20" />
                <p className="text-sm font-medium">No recent activity</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <Modal 
        isOpen={activeModal === 'addClient'} 
        onClose={() => setActiveModal(null)} 
        title="Add New Client"
      >
        <form onSubmit={handleAddClient} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Entity Name</label>
            <input 
              type="text" 
              required
              value={newClient.name}
              onChange={(e) => setNewClient({...newClient, name: e.target.value})}
              placeholder="e.g. Acme Corp"
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Type</label>
              <select 
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                value={newClient.type}
                onChange={(e) => setNewClient({...newClient, type: e.target.value})}
              >
                <option>Pvt Ltd</option>
                <option>LLP</option>
                <option>Proprietorship</option>
                <option>Partnership</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">GSTIN</label>
              <input 
                type="text" 
                placeholder="27AAAAA0000A1Z5"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                value={newClient.gst}
                onChange={(e) => setNewClient({...newClient, gst: e.target.value})}
              />
            </div>
          </div>
          <button type="submit" className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2">
            <Plus size={20} />
            Create Client Profile
          </button>
        </form>
      </Modal>

      <Modal 
        isOpen={activeModal === 'uploadDoc'} 
        onClose={() => setActiveModal(null)} 
        title="Upload Document"
      >
        <div className="space-y-6">
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center text-center hover:border-brand-primary/50 transition-colors cursor-pointer">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-400">
              <Upload size={32} />
            </div>
            <p className="font-bold text-slate-900">Click or drag to upload</p>
            <p className="text-sm text-slate-500 mt-1">PDF, Excel, or Images (Max 10MB)</p>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Select Client</label>
            <select className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none" required>
              <option value="">Select Client</option>
              {clientsList.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <button 
            onClick={() => { showNotification('Document uploaded successfully!'); setActiveModal(null); }}
            className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all"
          >
            Start Upload
          </button>
        </div>
      </Modal>

      <Modal 
        isOpen={activeModal === 'notice'} 
        onClose={() => setActiveModal(null)} 
        title="Raise Compliance Notice"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Client</label>
            <select className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none" required>
              <option value="">Select Client</option>
              {clientsList.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Notice Type</label>
            <select className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none">
              <option>Pending Documents</option>
              <option>Tax Payment Reminder</option>
              <option>Statutory Notice (Govt)</option>
              <option>Fee Outstanding</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Message</label>
            <textarea 
              rows={4}
              placeholder="Enter notice details..."
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none resize-none"
            />
          </div>
          <button 
            onClick={() => { showNotification('Notice sent to client!'); setActiveModal(null); }}
            className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2"
          >
            <Send size={18} />
            Send Notice via WhatsApp/Email
          </button>
        </div>
      </Modal>

      <Modal 
        isOpen={activeModal === 'bill'} 
        onClose={() => setActiveModal(null)} 
        title="Generate Invoice"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Client</label>
            <select className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none" required>
              <option value="">Select Client</option>
              {clientsList.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Amount (₹)</label>
              <input 
                type="number" 
                placeholder="5000"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Service</label>
              <select className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none">
                <option>GST Filing</option>
                <option>Income Tax Audit</option>
                <option>Consultancy</option>
                <option>Company Incorporation</option>
              </select>
            </div>
          </div>
          <button 
            onClick={() => { showNotification('Invoice generated and sent!'); setActiveModal(null); }}
            className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2"
          >
            <CreditCard size={18} />
            Generate & Send Invoice
          </button>
        </div>
      </Modal>
    </div>
  );
}
