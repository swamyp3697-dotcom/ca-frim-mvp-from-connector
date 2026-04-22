import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  MessageSquare, 
  Upload, 
  CreditCard, 
  Download, 
  Eye,
  Clock,
  CheckCircle2,
  AlertCircle,
  LogOut,
  User,
  RefreshCw,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, collection, onSnapshot, query, where, doc, addDoc, OperationType, handleFirestoreError } from '../lib/firebase';

interface ClientPortalProps {
  clientId: string;
  onLogout: () => void;
}

export default function ClientPortal({ clientId, onLogout }: ClientPortalProps) {
  const [client, setClient] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [filings, setFilings] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    // Fetch Client Info & Settings
    const unsubscribeClient = onSnapshot(doc(db, 'clients', clientId), (snapshot) => {
      if (snapshot.exists()) {
        setClient(snapshot.data());
      }
    });

    // Fetch Invoices
    const qInvoices = query(collection(db, 'invoices'), where('clientId', '==', clientId));
    const unsubscribeInvoices = onSnapshot(qInvoices, (snapshot) => {
      setInvoices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Fetch Filings
    const qFilings = query(collection(db, 'compliance'), where('clientId', '==', clientId));
    const unsubscribeFilings = onSnapshot(qFilings, (snapshot) => {
      setFilings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Fetch Communication Logs
    const qLogs = query(collection(db, 'communication'), where('clientId', '==', clientId));
    const unsubscribeLogs = onSnapshot(qLogs, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)).sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      ));
    });

    return () => {
      unsubscribeClient();
      unsubscribeInvoices();
      unsubscribeFilings();
      unsubscribeLogs();
    };
  }, [clientId]);

  const [newMessage, setNewMessage] = useState('');
  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    try {
      await addDoc(collection(db, 'communication'), {
        clientId,
        clientName: client.name,
        message: newMessage,
        sender: 'Client',
        timestamp: new Date().toISOString(),
        type: 'Portal Message'
      });
      setNewMessage('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'communication');
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    // Simulate upload
    setTimeout(() => {
      setIsUploading(false);
      alert('Document uploaded successfully for CA review.');
    }, 1500);
  };

  if (!client) return <div className="p-8 text-center">Loading Portal...</div>;

  const settings = client.portalSettings || { allowUploads: true, showLogs: true, showInvoices: true };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-white flex flex-col fixed h-full">
        <div className="p-8">
          <h1 className="text-2xl font-serif font-bold italic text-brand-secondary">Client Hub</h1>
          <p className="text-[10px] uppercase tracking-widest opacity-50 mt-1">Powered by Autopilot</p>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white'}`}
          >
            <LayoutDashboard size={20} />
            <span className="font-medium">Overview</span>
          </button>
          
          {settings.showInvoices && (
            <button 
              onClick={() => setActiveTab('billing')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'billing' ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white'}`}
            >
              <CreditCard size={20} />
              <span className="font-medium">Invoices</span>
            </button>
          )}

          <button 
            onClick={() => setActiveTab('documents')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'documents' ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white'}`}
          >
            <FileText size={20} />
            <span className="font-medium">Documents</span>
          </button>

          {settings.showLogs && (
            <button 
              onClick={() => setActiveTab('messages')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'messages' ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white'}`}
            >
              <MessageSquare size={20} />
              <span className="font-medium">Communication</span>
            </button>
          )}
        </nav>

        <div className="p-6 border-t border-white/10">
          <div className="flex items-center gap-3 mb-6 px-4">
            <div className="w-10 h-10 bg-brand-secondary rounded-full flex items-center justify-center text-slate-900 font-bold">
              {client.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate">{client.name}</p>
              <p className="text-[10px] opacity-50 truncate">{client.email}</p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-white/60 hover:text-white transition-colors"
          >
            <LogOut size={20} />
            <span className="font-medium">Exit Portal</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-serif font-bold text-slate-900">Welcome back, {client.name.split(' ')[0]}</h2>
            <p className="text-slate-500">Here's your practice compliance overview.</p>
          </div>
          {settings.allowUploads && (
            <div className="relative">
              <input type="file" id="portal-upload" className="hidden" onChange={handleUpload} />
              <button 
                onClick={() => document.getElementById('portal-upload')?.click()}
                disabled={isUploading}
                className="flex items-center gap-2 bg-brand-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
              >
                {isUploading ? <RefreshCw size={20} className="animate-spin" /> : <Upload size={20} />}
                Upload Documents
              </button>
            </div>
          )}
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-card p-6 rounded-2xl bg-white border border-slate-100">
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Pending Filings</p>
                  <h3 className="text-3xl font-bold text-slate-900 mt-2">{filings.filter(f => f.status !== 'Completed').length}</h3>
                  <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                    <Clock size={12} /> Action required soon
                  </p>
                </div>
                <div className="glass-card p-6 rounded-2xl bg-white border border-slate-100">
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Outstanding Fees</p>
                  <h3 className="text-3xl font-bold text-slate-900 mt-2">₹{invoices.filter(i => i.status !== 'Paid').reduce((sum, i) => sum + i.total, 0).toLocaleString()}</h3>
                  <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                    <AlertCircle size={12} /> {invoices.filter(i => i.status !== 'Paid').length} Unpaid Invoices
                  </p>
                </div>
                <div className="glass-card p-6 rounded-2xl bg-white border border-slate-100">
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Compliance Score</p>
                  <h3 className="text-3xl font-bold text-slate-900 mt-2">92%</h3>
                  <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                    <CheckCircle2 size={12} /> Excellent Standing
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="glass-card rounded-2xl overflow-hidden bg-white border border-slate-100">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                    <h4 className="font-bold text-slate-900">Upcoming Deadlines</h4>
                    <button className="text-xs font-bold text-brand-primary">View Calendar</button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {filings.slice(0, 4).map((filing) => (
                      <div key={filing.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${filing.status === 'Completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                            <FileText size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{filing.title}</p>
                            <p className="text-[10px] text-slate-500 uppercase font-bold">{filing.type}</p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider ${filing.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {filing.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-card rounded-2xl overflow-hidden bg-white border border-slate-100">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                    <h4 className="font-bold text-slate-900">Recent Documents</h4>
                    <button className="text-xs font-bold text-brand-primary">All Files</button>
                  </div>
                  <div className="p-6 grid grid-cols-1 gap-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between group hover:border-brand-primary/30 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-colors">
                            <FileText size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">Acknowledgement_{i}.pdf</p>
                            <p className="text-[10px] text-slate-400 uppercase font-bold">Statutory Receipt</p>
                          </div>
                        </div>
                        <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors">
                          <Download size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'billing' && settings.showInvoices && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass-card rounded-2xl overflow-hidden bg-white border border-slate-100"
            >
              <div className="p-6 border-b border-slate-100">
                <h4 className="font-bold text-slate-900">Your Invoices</h4>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Invoice #</th>
                    <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Date</th>
                    <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Amount</th>
                    <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Status</th>
                    <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-6 font-mono text-sm font-bold text-slate-900">{inv.invoiceNumber}</td>
                      <td className="p-6 text-sm text-slate-500">{inv.date}</td>
                      <td className="p-6 font-bold text-slate-900">₹{inv.total.toLocaleString()}</td>
                      <td className="p-6">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-6 text-right">
                        <button className="p-2 text-brand-primary hover:bg-brand-primary/10 rounded-lg transition-colors">
                          <Download size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          )}

          {activeTab === 'messages' && settings.showLogs && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-card rounded-2xl bg-white border border-slate-100 p-6">
                  <h4 className="font-bold text-slate-900 mb-6">Message History</h4>
                  <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
                    {logs.length > 0 ? logs.map((log) => (
                      <div key={log.id} className={`flex flex-col ${log.sender === 'Client' ? 'items-end' : 'items-start'}`}>
                        <div className={`max-w-[80%] p-4 rounded-2xl text-sm ${
                          log.sender === 'Client' 
                            ? 'bg-brand-primary text-white rounded-tr-none' 
                            : 'bg-slate-100 text-slate-700 rounded-tl-none'
                        }`}>
                          <p className="font-bold text-[10px] mb-1 opacity-70 uppercase tracking-widest">{log.sender}</p>
                          {log.message}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1">{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    )) : (
                      <div className="text-center py-12 text-slate-400">
                        <MessageSquare size={40} className="mx-auto mb-4 opacity-20" />
                        <p>No messages yet. Start a conversation with your CA.</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-8 pt-6 border-t border-slate-100 flex gap-3">
                    <input 
                      type="text" 
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type your message to the CA..."
                      className="flex-1 px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                    />
                    <button 
                      onClick={handleSendMessage}
                      className="p-3 bg-brand-primary text-white rounded-xl hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
                    >
                      <Send size={20} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-1 space-y-6">
                <div className="glass-card p-6 rounded-2xl bg-slate-900 text-white">
                  <h4 className="font-bold mb-4">CA Firm Contact</h4>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center">
                        <User size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-bold">Autopilot CA Firm</p>
                        <p className="text-[10px] opacity-50">Primary Consultant</p>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-white/10 space-y-3">
                      <div className="flex items-center gap-2 text-xs opacity-70">
                        <Clock size={14} />
                        Mon - Sat: 10 AM - 7 PM
                      </div>
                      <div className="flex items-center gap-2 text-xs opacity-70">
                        <AlertCircle size={14} />
                        Response time: ~2 hours
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
