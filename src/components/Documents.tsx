import React, { useState } from 'react';
import { 
  FileText, 
  Upload, 
  Search, 
  Filter, 
  MoreVertical, 
  Download, 
  Trash2,
  Eye,
  FolderOpen,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Modal from './Modal';
import { GoogleGenAI } from "@google/genai";
import { db, collection, onSnapshot } from '../lib/firebase';
import { useEffect } from 'react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function Documents() {
  const [docs, setDocs] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [loadingSummaries, setLoadingSummaries] = useState<Record<string, boolean>>({});
  const [expandedSummaries, setExpandedSummaries] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'clients'), (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const handleSummarize = async (doc: any) => {
    if (summaries[doc.id]) {
      setExpandedSummaries(prev => ({ ...prev, [doc.id]: !prev[doc.id] }));
      return;
    }

    setLoadingSummaries(prev => ({ ...prev, [doc.id]: true }));
    
    try {
      const prompt = `You are an expert Indian Chartered Accountant. 
      Summarize the following document for a client. 
      Document Name: ${doc.name}
      Document Type: ${doc.type}
      Client: ${doc.client}
      
      Since this is a mock application, please provide a professional, 3-sentence summary of what such a document typically contains and its significance for the client's compliance. 
      Focus on key dates, filing requirements, and potential impact on the client's business.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      const summary = response.text || "Could not generate summary.";
      setSummaries(prev => ({ ...prev, [doc.id]: summary }));
      setExpandedSummaries(prev => ({ ...prev, [doc.id]: true }));
    } catch (error) {
      console.error("AI Summarization failed:", error);
      setSummaries(prev => ({ ...prev, [doc.id]: "Error generating summary. Please try again." }));
    } finally {
      setLoadingSummaries(prev => ({ ...prev, [doc.id]: false }));
    }
  };

  const filteredDocs = docs.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    d.client.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-serif font-bold text-slate-900">Document Vault</h2>
          <p className="text-slate-500 mt-1">Securely manage and access all client statutory documents.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-brand-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
        >
          <Upload size={20} />
          Upload Document
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {['GST', 'Income Tax', 'Legal', 'Banking'].map((cat, i) => (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={cat}
            className="glass-card p-6 rounded-2xl flex items-center gap-4 cursor-pointer hover:bg-slate-50 transition-colors"
          >
            <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-brand-primary">
              <FolderOpen size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">{cat}</h3>
              <p className="text-xs text-slate-500">{Math.floor(Math.random() * 20) + 5} Files</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search documents..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 transition-all w-64 text-sm"
              />
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 cursor-pointer hover:bg-slate-50">
              <Filter size={14} />
              Filter
            </div>
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">File Name</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Client</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Type</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Date</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Size</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredDocs.map((doc, i) => (
              <React.Fragment key={doc.id}>
                <motion.tr 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="hover:bg-slate-50/50 transition-colors group"
                >
                <td className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
                      <FileText size={20} />
                    </div>
                    <span className="font-bold text-slate-900">{doc.name}</span>
                  </div>
                </td>
                <td className="p-6 text-slate-600">{doc.client}</td>
                <td className="p-6">
                  <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase tracking-wider">
                    {doc.type}
                  </span>
                </td>
                <td className="p-6 text-slate-500 text-sm">{doc.date}</td>
                <td className="p-6 text-slate-500 text-sm">{doc.size}</td>
                <td className="p-6">
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleSummarize(doc)}
                      disabled={loadingSummaries[doc.id]}
                      className={`p-2 transition-colors rounded-lg ${
                        summaries[doc.id] 
                          ? 'text-brand-secondary bg-brand-secondary/10 hover:bg-brand-secondary/20' 
                          : 'text-slate-400 hover:text-brand-primary hover:bg-slate-100'
                      }`}
                      title="AI Summarize"
                    >
                      {loadingSummaries[doc.id] ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Sparkles size={18} />
                      )}
                    </button>
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors"><Eye size={18} /></button>
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors"><Download size={18} /></button>
                    <button className="p-2 text-slate-400 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                  </div>
                </td>
              </motion.tr>
              
              {/* Collapsible AI Summary Section */}
              <AnimatePresence>
                {expandedSummaries[doc.id] && summaries[doc.id] && (
                  <motion.tr
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="bg-slate-50/80"
                  >
                    <td colSpan={6} className="p-0">
                      <div className="px-6 py-4 border-b border-slate-100">
                        <div className="flex items-start gap-3 bg-white p-4 rounded-xl border border-brand-secondary/20 shadow-sm">
                          <div className="mt-1 p-1.5 bg-brand-secondary/10 rounded-lg text-brand-secondary">
                            <Sparkles size={14} />
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                              <h5 className="text-xs font-bold uppercase tracking-wider text-brand-secondary">AI Document Summary</h5>
                              <button 
                                onClick={() => setExpandedSummaries(prev => ({ ...prev, [doc.id]: false }))}
                                className="text-slate-400 hover:text-slate-600"
                              >
                                <ChevronUp size={14} />
                              </button>
                            </div>
                            <p className="text-sm text-slate-700 leading-relaxed italic">
                              "{summaries[doc.id]}"
                            </p>
                          </div>
                        </div>
                      </div>
                    </td>
                  </motion.tr>
                )}
              </AnimatePresence>
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Upload New Document"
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
            <select className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none">
              {clients.map(c => <option key={c.id}>{c.name}</option>)}
              {clients.length === 0 && <option disabled>No clients found</option>}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Document Category</label>
            <select className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none">
              <option>GST Returns</option>
              <option>Income Tax Returns</option>
              <option>Bank Statements</option>
              <option>Legal Documents</option>
              <option>Audit Reports</option>
            </select>
          </div>
          <button 
            onClick={() => setIsModalOpen(false)}
            className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all"
          >
            Start Upload
          </button>
        </div>
      </Modal>
    </div>
  );
}
