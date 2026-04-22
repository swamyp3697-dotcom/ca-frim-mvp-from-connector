import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Filter, 
  MoreVertical, 
  ExternalLink,
  Mail,
  Phone,
  MessageSquare,
  Search,
  CheckSquare,
  Square,
  Trash2,
  Send,
  UserCheck,
  UserX,
  Download,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, collection, onSnapshot, OperationType, handleFirestoreError, addDoc, deleteDoc, doc, updateDoc } from '../lib/firebase';
import Modal from './Modal';

export default function Clients({ onSelectClient }: { onSelectClient?: (id: string) => void }) {
  const [clients, setClients] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', type: 'Pvt Ltd', gst: '', email: '', phone: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClients, setSelectedClients] = useState<string[]>([]);

  const toggleSelectAll = () => {
    if (selectedClients.length === filteredClients.length) {
      setSelectedClients([]);
    } else {
      setSelectedClients(filteredClients.map(c => c.id));
    }
  };

  const toggleSelectClient = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedClients.includes(id)) {
      setSelectedClients(selectedClients.filter(cid => cid !== id));
    } else {
      setSelectedClients([...selectedClients, id]);
    }
  };

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'clients'), (snapshot) => {
      if (!snapshot.empty) {
        setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } else {
        setClients([]);
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'clients'));

    return () => unsubscribe();
  }, []);

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = {
      ...newClient,
      status: 'Active',
      filings: '0/12',
      createdAt: new Date().toISOString()
    };
    
    try {
      await addDoc(collection(db, 'clients'), client);
      setIsModalOpen(false);
      setNewClient({ name: '', type: 'Pvt Ltd', gst: '', email: '', phone: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'clients');
    }
  };

  const handleDeleteClient = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this client? This action cannot be undone.')) return;
    
    try {
      await deleteDoc(doc(db, 'clients', id));
      setSelectedClients(selectedClients.filter(cid => cid !== id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `clients/${id}`);
    }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedClients.length} clients?`)) return;
    
    try {
      for (const id of selectedClients) {
        await deleteDoc(doc(db, 'clients', id));
      }
      setSelectedClients([]);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'clients/bulk');
    }
  };

  const toggleClientStatus = async (id: string, currentStatus: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newStatus = currentStatus === 'Active' ? 'On Hold' : 'Active';
    try {
      await updateDoc(doc(db, 'clients', id), { status: newStatus });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `clients/${id}`);
    }
  };

  const handleExportClients = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["Name,Type,GSTIN,Email,Phone,Status"].join(",") + "\n"
      + clients.map(c => [c.name, c.type, c.gst, c.email, c.phone, c.status].join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "clients_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.gst.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-serif font-bold text-slate-900">Clients</h2>
          <p className="text-slate-500 mt-1">Manage your practice's client portfolio and compliance status.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-brand-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
        >
          <Plus size={20} />
          Add New Client
        </button>
      </header>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search clients..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 transition-all w-64 text-sm"
              />
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 cursor-pointer hover:bg-slate-50">
              <Filter size={14} />
              Filter
            </div>
            <p className="text-sm text-slate-500">Showing {filteredClients.length} clients</p>
          </div>
          <div className="flex gap-2">
            {selectedClients.length > 0 && (
              <div className="flex items-center gap-2 mr-4 pr-4 border-r border-slate-200">
                <span className="text-xs font-bold text-brand-primary">{selectedClients.length} Selected</span>
                <button 
                  onClick={handleBulkDelete}
                  className="p-2 text-slate-400 hover:text-red-600 transition-colors" 
                  title="Delete Selected"
                >
                  <Trash2 size={18} />
                </button>
                <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors" title="Send Bulk Reminder"><Send size={18} /></button>
              </div>
            )}
            <button 
              onClick={handleExportClients}
              className="p-2 text-slate-400 hover:text-slate-600" 
              title="Export to CSV"
            >
              <Download size={18} />
            </button>
            <button className="p-2 text-slate-400 hover:text-slate-600"><Mail size={18} /></button>
            <button className="p-2 text-slate-400 hover:text-slate-600"><MessageSquare size={18} /></button>
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="p-6 w-12">
                <button onClick={toggleSelectAll} className="text-slate-400 hover:text-brand-primary transition-colors">
                  {selectedClients.length === filteredClients.length && filteredClients.length > 0 ? <CheckSquare size={20} /> : <Square size={20} />}
                </button>
              </th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Client Name</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Entity Type</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">GSTIN</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Status</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Filings (YTD)</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredClients.map((client, i) => (
              <motion.tr 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={client.id} 
                onClick={() => onSelectClient?.(client.id)}
                className="hover:bg-slate-50/50 transition-colors group cursor-pointer"
              >
                <td className="p-6">
                  <button 
                    onClick={(e) => toggleSelectClient(client.id, e)}
                    className={`${selectedClients.includes(client.id) ? 'text-brand-primary' : 'text-slate-300'} hover:text-brand-primary transition-colors`}
                  >
                    {selectedClients.includes(client.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                  </button>
                </td>
                <td className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 font-bold group-hover:bg-brand-primary group-hover:text-white transition-colors">
                      {client.name.charAt(0)}
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 block">{client.name}</span>
                      <span className="text-xs text-slate-400">{client.email}</span>
                    </div>
                  </div>
                </td>
                <td className="p-6 text-slate-600">{client.type}</td>
                <td className="p-6 font-mono text-sm text-slate-500">{client.gst}</td>
                <td className="p-6">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    client.status === 'Active' ? 'bg-emerald-100 text-emerald-700' :
                    client.status === 'On Hold' ? 'bg-amber-100 text-amber-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {client.status}
                  </span>
                </td>
                <td className="p-6">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-brand-secondary" 
                        style={{ width: `${(parseInt(client.filings.split('/')[0]) / 12) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-600">{client.filings}</span>
                  </div>
                </td>
                <td className="p-6">
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => toggleClientStatus(client.id, client.status, e)}
                      className="p-2 text-slate-400 hover:text-brand-primary transition-colors"
                      title={client.status === 'Active' ? 'Put on Hold' : 'Activate'}
                    >
                      {client.status === 'Active' ? <UserX size={18} /> : <UserCheck size={18} />}
                    </button>
                    <button 
                      onClick={(e) => handleDeleteClient(client.id, e)}
                      className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                      title="Delete Client"
                    >
                      <Trash2 size={18} />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-slate-600"><MoreVertical size={18} /></button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Email</label>
              <input 
                type="email" 
                placeholder="client@example.com"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                value={newClient.email}
                onChange={(e) => setNewClient({...newClient, email: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Phone</label>
              <input 
                type="text" 
                placeholder="+91 98765 43210"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                value={newClient.phone}
                onChange={(e) => setNewClient({...newClient, phone: e.target.value})}
              />
            </div>
          </div>
          <button type="submit" className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2">
            <Plus size={20} />
            Create Client Profile
          </button>
        </form>
      </Modal>
    </div>
  );
}
