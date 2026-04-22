import React, { useEffect, useState } from 'react';
import { 
  CreditCard, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  MoreVertical,
  ExternalLink,
  Trash2,
  Printer,
  Send,
  ChevronDown,
  FileText,
  IndianRupee,
  Inbox,
  Sparkles,
  Upload,
  RefreshCw,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { db, collection, onSnapshot, OperationType, handleFirestoreError, addDoc, updateDoc, doc, deleteDoc } from '../lib/firebase';
import Modal from './Modal';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientId: string;
  date: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  status: 'Paid' | 'Pending' | 'Overdue' | 'Draft';
  notes?: string;
}

export default function Billing() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'inbox'>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanFile, setScanFile] = useState<File | null>(null);
  const [scanPreview, setScanPreview] = useState<string | null>(null);
  
  const [newInvoice, setNewInvoice] = useState<Partial<Invoice>>({
    clientName: '',
    clientId: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [{ id: '1', description: '', quantity: 1, rate: 0, amount: 0 }],
    taxRate: 18,
    status: 'Pending',
    notes: ''
  });

  useEffect(() => {
    const unsubscribeInvoices = onSnapshot(collection(db, 'invoices'), (snapshot) => {
      if (!snapshot.empty) {
        setInvoices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Invoice)));
      } else {
        setInvoices([]);
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'invoices'));

    const unsubscribeClients = onSnapshot(collection(db, 'clients'), (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeInvoices();
      unsubscribeClients();
    };
  }, []);

  const calculateTotals = (items: InvoiceItem[], taxRate: number) => {
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
    const taxAmount = (subtotal * taxRate) / 100;
    const total = subtotal + taxAmount;
    return { subtotal, taxAmount, total };
  };

  const handleAddItem = () => {
    const items = [...(newInvoice.items || []), { id: Date.now().toString(), description: '', quantity: 1, rate: 0, amount: 0 }];
    setNewInvoice({ ...newInvoice, items });
  };

  const handleUpdateItem = (id: string, field: keyof InvoiceItem, value: any) => {
    const items = (newInvoice.items || []).map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        if (field === 'quantity' || field === 'rate') {
          updatedItem.amount = updatedItem.quantity * updatedItem.rate;
        }
        return updatedItem;
      }
      return item;
    });
    setNewInvoice({ ...newInvoice, items });
  };

  const handleRemoveItem = (id: string) => {
    const items = (newInvoice.items || []).filter(item => item.id !== id);
    setNewInvoice({ ...newInvoice, items });
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const { subtotal, taxAmount, total } = calculateTotals(newInvoice.items || [], newInvoice.taxRate || 18);
    const invoiceData = {
      ...newInvoice,
      invoiceNumber: `INV-${new Date().getFullYear()}-${(invoices.length + 1).toString().padStart(3, '0')}`,
      subtotal,
      taxAmount,
      total,
      source: 'Manual',
      createdAt: new Date().toISOString()
    };

    try {
      await addDoc(collection(db, 'invoices'), invoiceData);
      setIsModalOpen(false);
      setNewInvoice({
        clientName: '',
        clientId: '',
        date: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        items: [{ id: '1', description: '', quantity: 1, rate: 0, amount: 0 }],
        taxRate: 18,
        status: 'Pending',
        notes: ''
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'invoices');
    }
  };

  const handleScanInvoice = async () => {
    if (!scanFile) return;
    setIsScanning(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.readAsDataURL(scanFile);
      });
      
      const base64Data = await base64Promise;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              {
                inlineData: {
                  data: base64Data,
                  mimeType: scanFile.type,
                },
              },
              {
                text: `Extract invoice details from this image. Return a JSON object with the following fields:
                - invoiceNumber (string)
                - clientName (string)
                - date (string, YYYY-MM-DD)
                - dueDate (string, YYYY-MM-DD)
                - items (array of objects with description, quantity, rate, amount)
                - subtotal (number)
                - taxRate (number)
                - taxAmount (number)
                - total (number)
                
                If you cannot find a field, leave it as null or empty string. 
                Try to match the clientName with one of these known clients if possible: ${clients.map(c => c.name).join(', ')}.
                If it's a new client, just use the name from the invoice.`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              invoiceNumber: { type: Type.STRING },
              clientName: { type: Type.STRING },
              date: { type: Type.STRING },
              dueDate: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    description: { type: Type.STRING },
                    quantity: { type: Type.NUMBER },
                    rate: { type: Type.NUMBER },
                    amount: { type: Type.NUMBER },
                  }
                }
              },
              subtotal: { type: Type.NUMBER },
              taxRate: { type: Type.NUMBER },
              taxAmount: { type: Type.NUMBER },
              total: { type: Type.NUMBER },
            }
          }
        }
      });

      const extractedData = JSON.parse(response.text || '{}');
      
      const scannedInvoice = {
        invoiceNumber: extractedData.invoiceNumber || `SCAN-${Math.floor(Math.random() * 1000)}`,
        clientName: extractedData.clientName || 'Unknown Client',
        clientId: clients.find(c => c.name.toLowerCase().includes((extractedData.clientName || '').toLowerCase()))?.id || 'new',
        date: extractedData.date || new Date().toISOString().split('T')[0],
        dueDate: extractedData.dueDate || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        items: extractedData.items || [{ id: '1', description: 'Extracted Service', quantity: 1, rate: 0, amount: 0 }],
        subtotal: extractedData.subtotal || 0,
        taxRate: extractedData.taxRate || 18,
        taxAmount: extractedData.taxAmount || 0,
        total: extractedData.total || 0,
        status: 'Draft',
        source: 'AI Scan',
        createdAt: new Date().toISOString()
      };
      
      await addDoc(collection(db, 'invoices'), scannedInvoice);
      setIsScanning(false);
      setIsScanModalOpen(false);
      setScanFile(null);
      setScanPreview(null);
    } catch (error) {
      console.error("AI Extraction Error:", error);
      handleFirestoreError(error, OperationType.CREATE, 'invoices');
      setIsScanning(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: Invoice['status']) => {
    try {
      await updateDoc(doc(db, 'invoices', id), { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `invoices/${id}`);
    }
  };

  const handleSyncSources = async () => {
    setIsScanning(true);
    // Simulate fetching from Email and GST Portal
    setTimeout(async () => {
      const syncedInvoices = [
        {
          invoiceNumber: `EMAIL-${Math.floor(Math.random() * 1000)}`,
          clientName: 'Acme Corporation',
          clientId: 'c1',
          date: new Date().toISOString().split('T')[0],
          dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          items: [{ id: '1', description: 'Cloud Subscription - March', quantity: 1, rate: 4500, amount: 4500 }],
          subtotal: 4500,
          taxRate: 18,
          taxAmount: 810,
          total: 5310,
          status: 'Draft',
          source: 'Email',
          createdAt: new Date().toISOString()
        },
        {
          invoiceNumber: `GST-${Math.floor(Math.random() * 1000)}`,
          clientName: 'Indus Logistics',
          clientId: 'c3',
          date: new Date().toISOString().split('T')[0],
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          items: [{ id: '1', description: 'GSTR-2A Auto-match', quantity: 1, rate: 12000, amount: 12000 }],
          subtotal: 12000,
          taxRate: 18,
          taxAmount: 2160,
          total: 14160,
          status: 'Draft',
          source: 'GST Portal',
          createdAt: new Date().toISOString()
        }
      ];

      try {
        for (const inv of syncedInvoices) {
          await addDoc(collection(db, 'invoices'), inv);
        }
        setIsScanning(false);
        alert('Successfully synced 2 new invoices from external sources.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'invoices');
        setIsScanning(false);
      }
    }, 2000);
  };

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.clientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = activeTab === 'all' || ((inv as any).source !== 'Manual' && inv.status === 'Draft');
    return matchesSearch && matchesTab;
  });

  const stats = {
    collected: invoices.filter(i => i.status === 'Paid').reduce((sum, i) => sum + i.total, 0),
    pending: invoices.filter(i => i.status === 'Pending').reduce((sum, i) => sum + i.total, 0),
    overdue: invoices.filter(i => i.status === 'Overdue').reduce((sum, i) => sum + i.total, 0),
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-serif font-bold text-slate-900">Billing & Invoices</h2>
          <p className="text-slate-500 mt-1">Professional fee management and statutory tax invoicing.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsScanModalOpen(true)}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-6 py-3 rounded-xl font-bold hover:bg-slate-50 transition-all shadow-sm"
          >
            <Sparkles size={20} className="text-brand-primary" />
            AI Scan & Extract
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-brand-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
          >
            <Plus size={20} />
            Create Professional Invoice
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="glass-card p-6 rounded-2xl bg-emerald-50 border-emerald-100">
          <p className="text-emerald-600 text-sm font-bold uppercase tracking-wider">Total Collected</p>
          <h3 className="text-3xl font-bold text-slate-900 mt-1">₹{stats.collected.toLocaleString()}</h3>
          <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
            <CheckCircle2 size={12} /> Real-time collection tracking
          </p>
        </div>
        <div className="glass-card p-6 rounded-2xl bg-amber-50 border-amber-100">
          <p className="text-amber-600 text-sm font-bold uppercase tracking-wider">Pending Dues</p>
          <h3 className="text-3xl font-bold text-slate-900 mt-1">₹{stats.pending.toLocaleString()}</h3>
          <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
            <Clock size={12} /> {invoices.filter(i => i.status === 'Pending').length} Invoices pending
          </p>
        </div>
        <div className="glass-card p-6 rounded-2xl bg-red-50 border-red-100">
          <p className="text-red-600 text-sm font-bold uppercase tracking-wider">Overdue</p>
          <h3 className="text-3xl font-bold text-slate-900 mt-1">₹{stats.overdue.toLocaleString()}</h3>
          <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
            <AlertCircle size={12} /> Action required on overdue fees
          </p>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <div className="flex bg-white p-1 rounded-xl border border-slate-200">
              <button 
                onClick={() => setActiveTab('all')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'all' ? 'bg-brand-primary text-white shadow-md' : 'text-slate-500 hover:text-slate-700'}`}
              >
                All Invoices
              </button>
              <button 
                onClick={() => setActiveTab('inbox')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${activeTab === 'inbox' ? 'bg-brand-primary text-white shadow-md' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <Inbox size={14} />
                Smart Inbox
                <span className="bg-red-500 text-white text-[8px] px-1.5 py-0.5 rounded-full">3</span>
              </button>
            </div>
            <div className="w-px h-6 bg-slate-200" />
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search by client or invoice #..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 transition-all w-64 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleSyncSources}
              disabled={isScanning}
              className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 cursor-pointer hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={14} className={isScanning ? 'animate-spin' : ''} />
              Sync Sources
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 cursor-pointer hover:bg-slate-50">
              <Filter size={14} />
              Filter
            </div>
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Invoice #</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Source</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Client</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Amount</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Status</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredInvoices.map((inv, i) => (
              <motion.tr 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={inv.id} 
                className="hover:bg-slate-50/50 transition-colors group cursor-pointer"
                onClick={() => { setSelectedInvoice(inv); setIsDetailOpen(true); }}
              >
                <td className="p-6">
                  <div className="font-mono text-sm text-slate-900 font-bold">{inv.invoiceNumber}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-tighter">{inv.date}</div>
                </td>
                <td className="p-6">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    (inv as any).source === 'Email' ? 'bg-blue-50 text-blue-600' :
                    (inv as any).source === 'AI Scan' ? 'bg-purple-50 text-purple-600' :
                    (inv as any).source === 'GST Portal' ? 'bg-emerald-50 text-emerald-600' :
                    'bg-slate-50 text-slate-600'
                  }`}>
                    {(inv as any).source || 'Manual'}
                  </span>
                </td>
                <td className="p-6 font-bold text-slate-900">{inv.clientName}</td>
                <td className="p-6 font-bold text-slate-900">₹{inv.total.toLocaleString()}</td>
                <td className="p-6">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' :
                    inv.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                    inv.status === 'Overdue' ? 'bg-red-100 text-red-700' :
                    inv.status === 'Draft' ? 'bg-purple-100 text-purple-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {inv.status}
                  </span>
                </td>
                <td className="p-6">
                  <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors"><Download size={18} /></button>
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors"><Send size={18} /></button>
                    <div className="relative group/menu">
                      <button className="p-2 text-slate-400 hover:text-slate-600"><MoreVertical size={18} /></button>
                      <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-xl shadow-xl border border-slate-100 py-2 hidden group-hover/menu:block z-20">
                        <button onClick={() => handleUpdateStatus(inv.id, 'Paid')} className="w-full px-4 py-2 text-left text-xs font-bold text-emerald-600 hover:bg-slate-50">Mark as Paid</button>
                        <button onClick={() => handleUpdateStatus(inv.id, 'Overdue')} className="w-full px-4 py-2 text-left text-xs font-bold text-red-600 hover:bg-slate-50">Mark as Overdue</button>
                        <button onClick={async () => await deleteDoc(doc(db, 'invoices', inv.id))} className="w-full px-4 py-2 text-left text-xs font-bold text-slate-400 hover:bg-red-50 hover:text-red-600">Delete</button>
                      </div>
                    </div>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Invoice Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Generate Professional Invoice"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-6 max-h-[80vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Client</label>
              <select 
                value={newInvoice.clientId}
                onChange={(e) => {
                  const client = clients.find(c => c.id === e.target.value);
                  setNewInvoice({ ...newInvoice, clientId: e.target.value, clientName: client?.name });
                }}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              >
                <option value="">Select a client</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Tax Rate (GST %)</label>
              <select 
                value={newInvoice.taxRate}
                onChange={(e) => setNewInvoice({ ...newInvoice, taxRate: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              >
                <option value={0}>0% (Exempt)</option>
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18% (Standard)</option>
                <option value={28}>28%</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Invoice Date</label>
              <input 
                type="date" 
                value={newInvoice.date}
                onChange={(e) => setNewInvoice({ ...newInvoice, date: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Due Date</label>
              <input 
                type="date" 
                value={newInvoice.dueDate}
                onChange={(e) => setNewInvoice({ ...newInvoice, dueDate: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-sm font-bold text-slate-700 uppercase tracking-wider">Line Items</label>
              <button 
                type="button"
                onClick={handleAddItem}
                className="text-xs font-bold text-brand-primary flex items-center gap-1 hover:underline"
              >
                <Plus size={14} /> Add Item
              </button>
            </div>
            {newInvoice.items?.map((item, index) => (
              <div key={item.id} className="grid grid-cols-12 gap-3 items-end bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="col-span-6">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Description</label>
                  <input 
                    type="text" 
                    value={item.description}
                    onChange={(e) => handleUpdateItem(item.id, 'description', e.target.value)}
                    placeholder="e.g. GST Filing"
                    className="w-full bg-transparent border-b border-slate-200 py-1 focus:border-brand-primary outline-none text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Qty</label>
                  <input 
                    type="number" 
                    value={item.quantity}
                    onChange={(e) => handleUpdateItem(item.id, 'quantity', parseInt(e.target.value))}
                    className="w-full bg-transparent border-b border-slate-200 py-1 focus:border-brand-primary outline-none text-sm"
                  />
                </div>
                <div className="col-span-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Rate</label>
                  <input 
                    type="number" 
                    value={item.rate}
                    onChange={(e) => handleUpdateItem(item.id, 'rate', parseInt(e.target.value))}
                    className="w-full bg-transparent border-b border-slate-200 py-1 focus:border-brand-primary outline-none text-sm"
                  />
                </div>
                <div className="col-span-1 flex justify-end">
                  <button 
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    className="text-slate-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-900 text-white p-6 rounded-2xl space-y-2">
            <div className="flex justify-between text-sm text-slate-400">
              <span>Subtotal</span>
              <span>₹{calculateTotals(newInvoice.items || [], newInvoice.taxRate || 18).subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-400">
              <span>GST ({newInvoice.taxRate}%)</span>
              <span>₹{calculateTotals(newInvoice.items || [], newInvoice.taxRate || 18).taxAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-2 border-t border-white/10">
              <span>Total Amount</span>
              <span className="text-brand-secondary">₹{calculateTotals(newInvoice.items || [], newInvoice.taxRate || 18).total.toLocaleString()}</span>
            </div>
          </div>

          <button 
            type="submit"
            className="w-full py-4 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2 shadow-xl shadow-brand-primary/20"
          >
            <CreditCard size={20} />
            Generate & Save Invoice
          </button>
        </form>
      </Modal>

      {/* AI Scan Modal */}
      <Modal
        isOpen={isScanModalOpen}
        onClose={() => {
          setIsScanModalOpen(false);
          setScanFile(null);
          setScanPreview(null);
        }}
        title="AI Invoice Extraction"
      >
        <div className="space-y-6">
          <div 
            onClick={() => document.getElementById('invoice-upload')?.click()}
            className="p-12 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-center group hover:border-brand-primary transition-all cursor-pointer overflow-hidden relative"
          >
            {scanPreview ? (
              <img src={scanPreview} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-20" />
            ) : (
              <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mb-4 group-hover:bg-brand-primary group-hover:text-white transition-all">
                <Upload size={32} />
              </div>
            )}
            <div className="relative z-10">
              <h4 className="font-bold text-slate-900">{scanFile ? scanFile.name : 'Upload Invoice PDF/Image'}</h4>
              <p className="text-sm text-slate-500 mt-1">Drag and drop or click to browse files.</p>
              <p className="text-[10px] text-slate-400 mt-4 uppercase tracking-widest">Supports GST Invoices, Bills, and Receipts</p>
            </div>
            <input 
              id="invoice-upload"
              type="file" 
              className="hidden" 
              accept="image/*,application/pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setScanFile(file);
                  const reader = new FileReader();
                  reader.onload = () => setScanPreview(reader.result as string);
                  reader.readAsDataURL(file);
                }
              }}
            />
          </div>

          <div className="bg-blue-50 p-4 rounded-xl flex gap-3">
            <Sparkles className="text-blue-600 shrink-0" size={20} />
            <p className="text-xs text-blue-700 leading-relaxed">
              Our AI engine will automatically extract Client Name, GSTIN, Invoice Number, Date, and Line Items. You can review and approve before saving.
            </p>
          </div>

          <button 
            onClick={handleScanInvoice}
            disabled={isScanning || !scanFile}
            className="w-full py-4 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isScanning ? (
              <>
                <RefreshCw size={20} className="animate-spin" />
                Extracting Data...
              </>
            ) : (
              <>
                <Sparkles size={20} />
                Start AI Extraction
              </>
            )}
          </button>
        </div>
      </Modal>

      {/* Invoice Detail Modal (Preview) */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Invoice Preview"
      >
        {selectedInvoice && (
          <div className="space-y-8">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-serif font-bold text-slate-900 italic">Autopilot</h3>
                <p className="text-xs text-slate-500">Professional CA Practice</p>
              </div>
              <div className="text-right">
                <h4 className="text-xl font-bold text-slate-900">INVOICE</h4>
                <p className="text-sm font-mono text-slate-500">{selectedInvoice.invoiceNumber}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-12">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-2 tracking-widest">Bill To</p>
                <h5 className="font-bold text-slate-900">{selectedInvoice.clientName}</h5>
                <p className="text-sm text-slate-500 mt-1">GSTIN: 27AAAAA0000A1Z5</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-2 tracking-widest">Invoice Details</p>
                <p className="text-sm text-slate-600">Date: <span className="font-bold">{selectedInvoice.date}</span></p>
                <p className="text-sm text-slate-600">Due Date: <span className="font-bold text-red-500">{selectedInvoice.dueDate}</span></p>
              </div>
            </div>

            <table className="w-full text-left">
              <thead>
                <tr className="border-b-2 border-slate-900">
                  <th className="py-4 text-xs font-bold uppercase tracking-wider">Description</th>
                  <th className="py-4 text-xs font-bold uppercase tracking-wider text-center">Qty</th>
                  <th className="py-4 text-xs font-bold uppercase tracking-wider text-right">Rate</th>
                  <th className="py-4 text-xs font-bold uppercase tracking-wider text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedInvoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-4 text-sm font-medium text-slate-900">{item.description}</td>
                    <td className="py-4 text-sm text-slate-600 text-center">{item.quantity}</td>
                    <td className="py-4 text-sm text-slate-600 text-right">₹{item.rate.toLocaleString()}</td>
                    <td className="py-4 text-sm font-bold text-slate-900 text-right">₹{item.amount.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end">
              <div className="w-64 space-y-3">
                <div className="flex justify-between text-sm text-slate-500">
                  <span>Subtotal</span>
                  <span>₹{selectedInvoice.subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-500">
                  <span>GST ({selectedInvoice.taxRate}%)</span>
                  <span>₹{selectedInvoice.taxAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-3 border-t-2 border-slate-900">
                  <span>Total</span>
                  <span className="text-brand-primary">₹{selectedInvoice.total.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="pt-8 border-t border-slate-100 flex gap-3">
              <button 
                onClick={() => window.print()}
                className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all"
              >
                <Printer size={18} /> Print PDF
              </button>
              <button 
                onClick={() => alert(`Invoice ${selectedInvoice.invoiceNumber} has been queued for delivery to ${selectedInvoice.clientName}'s registered email.`)}
                className="flex-1 py-3 bg-brand-primary text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-brand-primary/90 transition-all"
              >
                <Send size={18} /> Email Client
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
