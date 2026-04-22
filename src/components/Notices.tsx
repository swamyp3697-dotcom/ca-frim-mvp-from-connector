import React, { useEffect, useState } from 'react';
import { 
  AlertTriangle, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  ExternalLink,
  Clock,
  CheckCircle2,
  FileWarning,
  Plus,
  Send,
  Archive,
  CheckCircle,
  FileText,
  MessageSquare,
  Mail,
  Globe,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, collection, onSnapshot, OperationType, handleFirestoreError, addDoc, updateDoc, doc, deleteDoc } from '../lib/firebase';
import Modal from './Modal';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function Notices() {
  const [notices, setNotices] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isResponseModalOpen, setIsResponseModalOpen] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [selectedChannel, setSelectedChannel] = useState<'Portal' | 'Email' | 'WhatsApp'>('Portal');
  const [isAIAnalyzing, setIsAIAnalyzing] = useState(false);

  const [newNotice, setNewNotice] = useState({
    client: '',
    type: '',
    priority: 'High',
    issueDate: new Date().toISOString().split('T')[0],
    deadline: '',
    description: '',
    status: 'Pending'
  });

  const [responseDraft, setResponseDraft] = useState('');

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'notices'), (snapshot) => {
      if (!snapshot.empty) {
        setNotices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } else {
        setNotices([]);
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'notices'));

    return () => unsubscribe();
  }, []);

  const handleLogNotice = async () => {
    try {
      await addDoc(collection(db, 'notices'), {
        ...newNotice,
        createdAt: new Date().toISOString()
      });
      setIsModalOpen(false);
      setNewNotice({
        client: '',
        type: '',
        priority: 'High',
        issueDate: new Date().toISOString().split('T')[0],
        deadline: '',
        description: '',
        status: 'Pending'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notices');
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'notices', id), { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notices/${id}`);
    }
  };

  const handleSendResponse = async () => {
    if (!selectedNotice) return;
    try {
      await updateDoc(doc(db, 'notices', selectedNotice.id), { 
        status: 'Responded',
        responseDraft: responseDraft,
        responseChannel: selectedChannel,
        respondedAt: new Date().toISOString()
      });

      if (selectedChannel === 'Email') {
        const mailtoUrl = `mailto:?subject=Response to Notice: ${selectedNotice.type}&body=${encodeURIComponent(responseDraft)}`;
        window.open(mailtoUrl, '_blank');
      } else if (selectedChannel === 'WhatsApp') {
        const waUrl = `https://wa.me/?text=${encodeURIComponent(`*Response to Notice: ${selectedNotice.type}*\n\n${responseDraft}`)}`;
        window.open(waUrl, '_blank');
      }

      setIsResponseModalOpen(false);
      setResponseDraft('');
      alert(`Response successfully recorded via ${selectedChannel}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notices/${selectedNotice.id}`);
    }
  };

  const handleAIDraft = async () => {
    if (!selectedNotice) return;
    setIsAIAnalyzing(true);
    try {
      const prompt = `As a professional Chartered Accountant, draft a formal response to a statutory notice.
      Notice Type: ${selectedNotice.type}
      Client: ${selectedNotice.client}
      Description: ${selectedNotice.description}
      
      The response should be professional, cite relevant law if possible (keep it general if unsure), and ask for an extension or provide a preliminary explanation. 
      Channel: ${selectedChannel} (Adjust tone slightly for WhatsApp if needed, but keep it professional).`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setResponseDraft(response.text || '');
    } catch (error) {
      console.error("AI Drafting failed:", error);
      alert("Failed to generate AI draft. Please check your Gemini API key.");
    } finally {
      setIsAIAnalyzing(false);
    }
  };

  const filteredNotices = notices.filter(n => {
    const matchesSearch = n.client.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         n.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPriority = filterPriority === 'All' || n.priority === filterPriority;
    const matchesStatus = filterStatus === 'All' || n.status === filterStatus;
    return matchesSearch && matchesPriority && matchesStatus;
  });

  const stats = {
    critical: notices.filter(n => n.priority === 'Critical' && n.status !== 'Resolved').length,
    pending: notices.filter(n => n.status === 'Pending').length,
    resolved: notices.filter(n => n.status === 'Resolved').length
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-serif font-bold text-slate-900">Statutory Notices</h2>
          <p className="text-slate-500 mt-1">Track and manage government notices and response deadlines.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-red-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
        >
          <Plus size={20} />
          Log New Notice
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="glass-card p-6 rounded-2xl border-l-4 border-red-500">
          <p className="text-slate-500 text-sm font-medium">Critical Deadlines</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{stats.critical} Notices</p>
        </div>
        <div className="glass-card p-6 rounded-2xl border-l-4 border-amber-500">
          <p className="text-slate-500 text-sm font-medium">Pending Response</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{stats.pending} Notices</p>
        </div>
        <div className="glass-card p-6 rounded-2xl border-l-4 border-emerald-500">
          <p className="text-slate-500 text-sm font-medium">Resolved (Total)</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.resolved} Notices</p>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search by client or notice type..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 transition-all w-80 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <select 
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none"
            >
              <option value="All">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
            </select>
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Responded">Responded</option>
              <option value="Resolved">Resolved</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredNotices.map((notice, i) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              key={notice.id} 
              className="p-6 flex items-start justify-between hover:bg-slate-50/50 transition-colors group"
            >
              <div className="flex gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  notice.priority === 'Critical' ? 'bg-red-100 text-red-600' : 
                  notice.priority === 'High' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
                }`}>
                  <FileWarning size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-900">{notice.client}</h4>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                      notice.priority === 'Critical' ? 'bg-red-600 text-white' : 
                      notice.priority === 'High' ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {notice.priority}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-brand-primary mt-0.5">{notice.type}</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-lg">{notice.description}</p>
                  <div className="flex items-center gap-4 mt-3">
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Calendar size={12} /> Issued: {notice.issueDate}
                    </span>
                    <span className={`text-xs font-bold flex items-center gap-1 ${
                      notice.status === 'Overdue' ? 'text-red-600' : 'text-slate-500'
                    }`}>
                      <Clock size={12} /> Deadline: {notice.deadline}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col items-end gap-3">
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                  notice.status === 'Responded' ? 'bg-emerald-100 text-emerald-700' :
                  notice.status === 'Overdue' ? 'bg-red-100 text-red-700' :
                  'bg-amber-100 text-amber-700'
                }`}>
                  {notice.status}
                </span>
                <div className="flex items-center gap-2">
                  {notice.status !== 'Resolved' && (
                    <button 
                      onClick={() => {
                        setSelectedNotice(notice);
                        setIsResponseModalOpen(true);
                      }}
                      className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      Draft Response
                    </button>
                  )}
                  {notice.status === 'Responded' && (
                    <button 
                      onClick={() => handleUpdateStatus(notice.id, 'Resolved')}
                      className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-colors" 
                      title="Mark as Resolved"
                    >
                      <CheckCircle size={18} />
                    </button>
                  )}
                  <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors" title="Archive Notice"><Archive size={18} /></button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Log Statutory Notice"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Client</label>
            <select 
              value={newNotice.client}
              onChange={(e) => setNewNotice({...newNotice, client: e.target.value})}
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
            >
              <option>Acme Corporation</option>
              <option>Global Tech</option>
              <option>Indus Logistics</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Notice Type</label>
              <input 
                type="text" 
                value={newNotice.type}
                onChange={(e) => setNewNotice({...newNotice, type: e.target.value})}
                placeholder="e.g. GST ASMT-10"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Priority</label>
              <select 
                value={newNotice.priority}
                onChange={(e) => setNewNotice({...newNotice, priority: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Issue Date</label>
              <input 
                type="date" 
                value={newNotice.issueDate}
                onChange={(e) => setNewNotice({...newNotice, issueDate: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Response Deadline</label>
              <input 
                type="date" 
                value={newNotice.deadline}
                onChange={(e) => setNewNotice({...newNotice, deadline: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Description / Summary</label>
            <textarea 
              rows={3}
              value={newNotice.description}
              onChange={(e) => setNewNotice({...newNotice, description: e.target.value})}
              placeholder="Brief details of the notice..."
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none resize-none"
            />
          </div>
          <button 
            onClick={handleLogNotice}
            className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
          >
            Log Notice
          </button>
        </div>
      </Modal>

      <Modal 
        isOpen={isResponseModalOpen} 
        onClose={() => setIsResponseModalOpen(false)} 
        title="Draft & Send Response"
      >
        {selectedNotice && (
          <div className="space-y-6">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-slate-900">{selectedNotice.client}</h4>
                  <p className="text-xs text-brand-primary font-bold">{selectedNotice.type}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                  selectedNotice.priority === 'Critical' ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}>
                  {selectedNotice.priority}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2">{selectedNotice.description}</p>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-3">Select Response Channel</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'Portal', icon: Globe, label: 'Govt Portal' },
                  { id: 'Email', icon: Mail, label: 'Email' },
                  { id: 'WhatsApp', icon: MessageSquare, label: 'WhatsApp' }
                ].map((channel) => (
                  <button
                    key={channel.id}
                    onClick={() => setSelectedChannel(channel.id as any)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                      selectedChannel === channel.id 
                        ? 'border-brand-primary bg-brand-primary/5 text-brand-primary' 
                        : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'
                    }`}
                  >
                    <channel.icon size={20} />
                    <span className="text-[10px] font-bold uppercase">{channel.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-bold text-slate-700">Response Content</label>
                <button 
                  onClick={handleAIDraft}
                  disabled={isAIAnalyzing}
                  className="text-xs font-bold text-brand-primary flex items-center gap-1 hover:underline disabled:opacity-50"
                >
                  {isAIAnalyzing ? (
                    <RefreshCw size={12} className="animate-spin" />
                  ) : (
                    <Sparkles size={12} />
                  )}
                  AI Draft
                </button>
              </div>
              <textarea 
                rows={6}
                value={responseDraft}
                onChange={(e) => setResponseDraft(e.target.value)}
                placeholder={`Draft your official ${selectedChannel} response here...`}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none resize-none text-sm leading-relaxed"
              />
            </div>

            <div className="flex gap-3">
              <button 
                className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
              >
                <FileText size={18} /> Save Draft
              </button>
              <button 
                onClick={handleSendResponse}
                className="flex-1 py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20"
              >
                <Send size={18} /> 
                {selectedChannel === 'Portal' ? 'Submit to Portal' : `Send via ${selectedChannel}`}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
