import React, { useEffect, useState } from 'react';
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  MapPin, 
  Globe, 
  FileText, 
  History, 
  ShieldCheck,
  ExternalLink,
  Download,
  Eye,
  Plus,
  MessageSquare,
  CheckCircle2,
  Clock,
  FileBarChart,
  Lock,
  Settings as SettingsIcon,
  ToggleLeft,
  ToggleRight,
  Key,
  LayoutDashboard,
  Trash2,
  CheckSquare,
  Square
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, doc, onSnapshot, collection, query, where, OperationType, handleFirestoreError, updateDoc, deleteDoc, writeBatch } from '../lib/firebase';

interface ClientProfileProps {
  clientId: string;
  onBack: () => void;
  onPreviewPortal?: (id: string) => void;
}

export default function ClientProfile({ clientId, onBack, onPreviewPortal }: ClientProfileProps) {
  const [client, setClient] = useState<any>(null);
  const [filings, setFilings] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [docCategory, setDocCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [portalPassword, setPortalPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const updatePortalSetting = async (key: string, value: any) => {
    setIsUpdating(true);
    try {
      const portalSettings = client.portalSettings || {};
      await updateDoc(doc(db, 'clients', clientId), {
        portalSettings: {
          ...portalSettings,
          [key]: value
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `clients/${clientId}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSetPassword = async () => {
    if (!portalPassword) return;
    setIsUpdating(true);
    try {
      await updateDoc(doc(db, 'clients', clientId), {
        portalPassword: portalPassword
      });
      alert('Portal password updated successfully!');
      setPortalPassword('');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `clients/${clientId}`);
    } finally {
      setIsUpdating(false);
    }
  };

  useEffect(() => {
    const unsubscribeClient = onSnapshot(doc(db, 'clients', clientId), (snapshot) => {
      if (snapshot.exists()) {
        setClient(snapshot.data());
      }
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.GET, `clients/${clientId}`));

    const q = query(collection(db, 'compliance'), where('clientId', '==', clientId));
    const unsubscribeFilings = onSnapshot(q, (snapshot) => {
      setFilings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'compliance'));

    const qDocs = query(collection(db, 'documents'), where('clientId', '==', clientId));
    const unsubscribeDocs = onSnapshot(qDocs, (snapshot) => {
      if (!snapshot.empty) {
        setDocuments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } else {
        // Fallback mock docs if none in DB
        setDocuments([
          { id: 'd1', name: 'GST_Registration.pdf', category: 'Registration', size: '1.2 MB', type: 'PDF' },
          { id: 'd2', name: 'PAN_Card.pdf', category: 'Registration', size: '0.8 MB', type: 'PDF' },
          { id: 'd3', name: 'March_Invoices.zip', category: 'Invoices', size: '4.5 MB', type: 'ZIP' },
          { id: 'd4', name: 'TDS_Challan.pdf', category: 'Tax', size: '0.5 MB', type: 'PDF' },
        ]);
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'documents'));

    return () => {
      unsubscribeClient();
      unsubscribeFilings();
      unsubscribeDocs();
    };
  }, [clientId]);

  const handleToggleDoc = (id: string) => {
    setSelectedDocs(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (selectedDocs.length === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedDocs.length} documents?`)) return;

    try {
      const batch = writeBatch(db);
      selectedDocs.forEach(id => {
        batch.delete(doc(db, 'documents', id));
      });
      await batch.commit();
      setSelectedDocs([]);
      alert('Documents deleted successfully.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'documents/bulk');
    }
  };

  const handleDownloadAll = () => {
    const docsToDownload = filteredDocs;
    if (docsToDownload.length === 0) return;
    alert(`Downloading ${docsToDownload.length} documents from category: ${docCategory}`);
    // In real app, this would trigger a zip download or multiple downloads
  };

  const filteredDocs = documents.filter(d => docCategory === 'All' || d.category === docCategory);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-[60vh]">
        <div className="w-12 h-12 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500">Client not found.</p>
        <button onClick={onBack} className="mt-4 text-brand-primary font-bold flex items-center gap-2 mx-auto">
          <ArrowLeft size={18} /> Back to Clients
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors group"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-medium">Back to Client List</span>
        </button>

        <button 
          onClick={() => onPreviewPortal?.(clientId)}
          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-slate-800 transition-all text-sm shadow-lg shadow-slate-900/20"
        >
          <LayoutDashboard size={18} />
          Preview Client Portal
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Client Info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-8 rounded-2xl text-center">
            <div className="w-24 h-24 bg-brand-primary rounded-3xl flex items-center justify-center text-white text-4xl font-bold mx-auto mb-4 shadow-xl shadow-brand-primary/20">
              {client.name.charAt(0)}
            </div>
            <h2 className="text-2xl font-serif font-bold text-slate-900">{client.name}</h2>
            <p className="text-slate-500 mt-1">{client.type}</p>
            <div className="mt-4 flex justify-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                client.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
              }`}>
                {client.status}
              </span>
            </div>

            <div className="mt-8 space-y-4 text-left">
              <div className="flex items-center gap-3 text-slate-600">
                <Mail size={18} className="text-slate-400" />
                <span className="text-sm">{client.email || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Phone size={18} className="text-slate-400" />
                <span className="text-sm">{client.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <ShieldCheck size={18} className="text-slate-400" />
                <span className="text-sm font-mono">{client.gst || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <MapPin size={18} className="text-slate-400" />
                <span className="text-sm">Mumbai, Maharashtra</span>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-slate-100 grid grid-cols-2 gap-4">
              <button className="p-3 bg-slate-50 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors flex flex-col items-center gap-1">
                <Mail size={20} />
                <span className="text-[10px] font-bold uppercase">Email</span>
              </button>
              <button className="p-3 bg-slate-50 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors flex flex-col items-center gap-1">
                <Phone size={20} />
                <span className="text-[10px] font-bold uppercase">Call</span>
              </button>
            </div>
            <button className="w-full mt-4 py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20">
              <FileBarChart size={18} />
              Generate Compliance Report
            </button>
          </div>

          <div className="glass-card p-6 rounded-2xl">
            <h3 className="font-bold text-slate-900 mb-4">Quick Links</h3>
            <div className="space-y-2">
              <button className="w-full flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors group">
                <span className="text-sm text-slate-600">GST Portal</span>
                <ExternalLink size={16} className="text-slate-300 group-hover:text-slate-500" />
              </button>
              <button className="w-full flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors group">
                <span className="text-sm text-slate-600">Income Tax Portal</span>
                <ExternalLink size={16} className="text-slate-300 group-hover:text-slate-500" />
              </button>
              <button className="w-full flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors group">
                <span className="text-sm text-slate-600">MCA Services</span>
                <ExternalLink size={16} className="text-slate-300 group-hover:text-slate-500" />
              </button>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <SettingsIcon size={18} className="text-brand-primary" />
              Client Portal Settings
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div>
                  <p className="text-sm font-bold text-slate-900">Document Uploads</p>
                  <p className="text-[10px] text-slate-500">Allow client to upload files</p>
                </div>
                <button 
                  onClick={() => updatePortalSetting('allowUploads', !client.portalSettings?.allowUploads)}
                  className={`transition-colors ${client.portalSettings?.allowUploads ? 'text-brand-primary' : 'text-slate-300'}`}
                >
                  {client.portalSettings?.allowUploads ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div>
                  <p className="text-sm font-bold text-slate-900">Communication Logs</p>
                  <p className="text-[10px] text-slate-500">Visible to client</p>
                </div>
                <button 
                  onClick={() => updatePortalSetting('showLogs', !client.portalSettings?.showLogs)}
                  className={`transition-colors ${client.portalSettings?.showLogs ? 'text-brand-primary' : 'text-slate-300'}`}
                >
                  {client.portalSettings?.showLogs ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div>
                  <p className="text-sm font-bold text-slate-900">Invoice Viewing</p>
                  <p className="text-[10px] text-slate-500">Access to billing section</p>
                </div>
                <button 
                  onClick={() => updatePortalSetting('showInvoices', !client.portalSettings?.showInvoices)}
                  className={`transition-colors ${client.portalSettings?.showInvoices ? 'text-brand-primary' : 'text-slate-300'}`}
                >
                  {client.portalSettings?.showInvoices ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Portal Access Password</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input 
                      type="password"
                      placeholder="Set custom password"
                      value={portalPassword}
                      onChange={(e) => setPortalPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-primary/20 outline-none"
                    />
                  </div>
                  <button 
                    onClick={handleSetPassword}
                    disabled={isUpdating || !portalPassword}
                    className="px-3 py-2 bg-brand-primary text-white rounded-lg text-xs font-bold hover:bg-brand-primary/90 transition-all disabled:opacity-50"
                  >
                    Set
                  </button>
                </div>
                {client.portalPassword && (
                  <p className="text-[10px] text-emerald-600 mt-2 flex items-center gap-1 font-bold">
                    <Lock size={10} /> Password is set
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Filings & Documents */}
        <div className="lg:col-span-2 space-y-8">
          {/* Filing History */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <History size={20} className="text-brand-secondary" />
                Filing History
              </h3>
              <button className="text-sm font-bold text-brand-primary flex items-center gap-1">
                <Plus size={16} /> Add Filing
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {filings.length > 0 ? filings.map((filing) => (
                <div key={filing.id} className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg ${
                      filing.status === 'Completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{filing.title}</h4>
                      <p className="text-xs text-slate-500">{filing.type} • Period: March 2026</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      filing.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {filing.status}
                    </span>
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors">
                      <Download size={18} />
                    </button>
                  </div>
                </div>
              )) : (
                <div className="p-12 text-center text-slate-400">
                  <p>No filing history found.</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Documents */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
              <div className="flex items-center gap-4">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <FileText size={20} className="text-brand-secondary" />
                  Recent Documents
                </h3>
                <select 
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                  className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none"
                >
                  <option value="All">All Categories</option>
                  <option value="Registration">Registration</option>
                  <option value="Invoices">Invoices</option>
                  <option value="Tax">Tax</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                {selectedDocs.length > 0 && (
                  <button 
                    onClick={handleBulkDelete}
                    className="flex items-center gap-2 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100 transition-all"
                  >
                    <Trash2 size={14} />
                    Delete ({selectedDocs.length})
                  </button>
                )}
                <button 
                  onClick={handleDownloadAll}
                  className="flex items-center gap-2 px-3 py-1.5 bg-brand-primary/10 text-brand-primary rounded-lg text-xs font-bold hover:bg-brand-primary/20 transition-all"
                >
                  <Download size={14} />
                  Download All
                </button>
                <button className="text-sm font-bold text-brand-primary flex items-center gap-1 ml-2">
                  <Plus size={16} /> Upload New
                </button>
              </div>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDocs.length > 0 ? filteredDocs.map((doc) => (
                <div key={doc.id} className={`p-4 border rounded-xl flex items-center justify-between group transition-all ${
                  selectedDocs.includes(doc.id) ? 'border-brand-primary bg-brand-primary/5' : 'border-slate-100 hover:border-brand-primary/30'
                }`}>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => handleToggleDoc(doc.id)}
                      className={`transition-colors ${selectedDocs.includes(doc.id) ? 'text-brand-primary' : 'text-slate-300'}`}
                    >
                      {selectedDocs.includes(doc.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                    </button>
                    <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-colors">
                      <FileText size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{doc.name}</p>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">{doc.type} • {doc.size} • {doc.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors"><Eye size={16} /></button>
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors"><Download size={16} /></button>
                  </div>
                </div>
              )) : (
                <div className="col-span-2 py-12 text-center text-slate-400">
                  <p>No documents found in this category.</p>
                </div>
              )}
            </div>
          </div>

          {/* Communication Log */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare size={20} className="text-brand-secondary" />
                Communication Log
              </h3>
              <button className="text-sm font-bold text-brand-primary flex items-center gap-1">
                <Plus size={16} /> Log Interaction
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {[
                { type: 'WhatsApp', msg: 'Reminder sent for GST documents', date: 'Today, 10:30 AM', status: 'Delivered' },
                { type: 'Email', msg: 'Invoice for March 2026 sent', date: 'Yesterday, 4:15 PM', status: 'Opened' },
                { type: 'Call', msg: 'Discussed TDS notice response', date: '10 Apr, 11:00 AM', status: 'Completed' },
              ].map((log, i) => (
                <div key={i} className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500">
                      <MessageSquare size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{log.msg}</p>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">{log.type} • {log.date}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-1 bg-emerald-50 text-emerald-600 rounded uppercase tracking-wider">
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
