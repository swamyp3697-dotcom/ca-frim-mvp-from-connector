import React, { useEffect, useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon,
  Filter,
  Download,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Bell,
  MoreVertical,
  ChevronDown,
  ListTodo,
  History as HistoryIcon,
  Sparkles,
  Timer,
  RefreshCw,
  AlertTriangle,
  User,
  Tag,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, collection, onSnapshot, OperationType, handleFirestoreError, addDoc, updateDoc, doc } from '../lib/firebase';
import { DEFAULT_COMPLIANCE_CATEGORIES, COMPLIANCE_CHECKLISTS } from '../lib/constants';
import Modal from './Modal';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function Compliance() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedTaskForTime, setSelectedTaskForTime] = useState<any>(null);
  const [timeLog, setTimeLog] = useState({ hours: 0, minutes: 0, description: '' });
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [currentMonthIndex, setCurrentMonthIndex] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [expandedTask, setExpandedTask] = useState<string | null>(null);

  const [newTask, setNewTask] = useState({
    title: '',
    category: 'GST',
    period: '',
    clientName: '',
    assignee: '',
    dueDate: '',
    priority: 'Medium',
    docStatus: 'Pending from Client',
    notes: ''
  });

  useEffect(() => {
    const unsubscribeTasks = onSnapshot(collection(db, 'tasks'), (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'tasks'));

    const unsubscribeClients = onSnapshot(collection(db, 'clients'), (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubscribeStaff = onSnapshot(collection(db, 'staff'), (snapshot) => {
      setStaff(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeTasks();
      unsubscribeClients();
      unsubscribeStaff();
    };
  }, []);

  const handlePrevMonth = () => {
    if (currentMonthIndex === 0) {
      setCurrentMonthIndex(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonthIndex(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonthIndex === 11) {
      setCurrentMonthIndex(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonthIndex(prev => prev + 1);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const checklistLabels = COMPLIANCE_CHECKLISTS[newTask.category] || COMPLIANCE_CHECKLISTS['Default'];
    
    const taskData = {
      ...newTask,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      timeLogs: [],
      activityLog: [{ action: 'Task Created from Calendar', user: 'Admin', timestamp: new Date().toISOString() }],
      checklist: checklistLabels.map((label, idx) => ({
        id: idx + 1,
        label,
        completed: false
      }))
    };

    try {
      await addDoc(collection(db, 'tasks'), taskData);
      setIsModalOpen(false);
      setNewTask({
        title: '',
        category: 'GST',
        period: '',
        clientName: '',
        assignee: '',
        dueDate: '',
        priority: 'Medium',
        docStatus: 'Pending from Client',
        notes: ''
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    }
  };

  const handleToggleChecklist = async (taskId: string, itemId: number) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const newChecklist = task.checklist.map((item: any) => 
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );

    const completedCount = newChecklist.filter((i: any) => i.completed).length;
    const progress = (completedCount / newChecklist.length) * 100;
    
    let newStatus = task.status;
    if (progress === 100) newStatus = 'Completed';
    else if (progress > 0) newStatus = 'In Progress';

    try {
      await updateDoc(doc(db, 'tasks', taskId), { 
        checklist: newChecklist,
        status: newStatus,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
    }
  };

  const handleLogTime = async () => {
    if (!selectedTaskForTime) return;
    const log = {
      ...timeLog,
      timestamp: new Date().toISOString(),
      user: 'Admin'
    };

    try {
      const task = tasks.find(t => t.id === selectedTaskForTime.id);
      const newLogs = [...(task.timeLogs || []), log];
      await updateDoc(doc(db, 'tasks', selectedTaskForTime.id), { 
        timeLogs: newLogs,
        activityLog: [...(task.activityLog || []), { action: `Logged ${timeLog.hours}h ${timeLog.minutes}m`, user: 'Admin', timestamp: new Date().toISOString() }]
      });
      setIsTimeModalOpen(false);
      setTimeLog({ hours: 0, minutes: 0, description: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${selectedTaskForTime.id}`);
    }
  };

  const handleAIAnalysis = async (task: any) => {
    setIsAnalyzing(true);
    setIsAIModalOpen(true);
    setAiAnalysis('Analyzing task data and identifying risks...');

    try {
      const prompt = `As a CA compliance expert, analyze this task:
      Title: ${task.title}
      Category: ${task.category}
      Period: ${task.period}
      Checklist: ${task.checklist.map((i: any) => `${i.label}: ${i.completed ? 'Done' : 'Pending'}`).join(', ')}
      Notes: ${task.notes || 'None'}
      
      Identify potential risks, suggest the next 3 immediate actions, and draft a professional email to the client if any information is missing. Format the response in clear sections.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setAiAnalysis(response.text || 'No analysis generated.');
    } catch (error) {
      console.error("AI Analysis failed:", error);
      setAiAnalysis("Failed to generate AI analysis. Please ensure your Gemini API key is configured.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filteredEvents = tasks.filter(e => {
    if (!e.dueDate) return false;
    const date = new Date(e.dueDate);
    const matchesSearch = e.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         e.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         e.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'All' || e.status === filterStatus;
    const matchesType = filterType === 'All' || e.category === filterType;
    const matchesMonth = date.getMonth() === currentMonthIndex && date.getFullYear() === currentYear;
    
    return matchesSearch && matchesStatus && matchesType && matchesMonth;
  }).sort((a, b) => new Date(a.dueDate).getDate() - new Date(b.dueDate).getDate());

  const stats = {
    total: filteredEvents.length,
    completed: filteredEvents.filter(e => e.status === 'Completed').length,
    pending: filteredEvents.filter(e => e.status !== 'Completed').length
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-12">
        <div>
          <h2 className="text-3xl font-serif font-bold text-slate-900">Compliance Calendar</h2>
          <p className="text-slate-500 mt-1">Track all statutory deadlines and filing statuses.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search events..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 transition-all w-64"
            />
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-brand-primary text-white px-4 py-2 rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
          >
            <Plus size={18} />
            Add Event
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-500 text-sm font-medium">Total Deadlines</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-500 text-sm font-medium">Pending Filings</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{stats.pending}</p>
        </div>
        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-500 text-sm font-medium">Completed</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.completed}</p>
        </div>
      </div>

      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <h3 className="text-4xl font-serif font-bold text-brand-primary">{months[currentMonthIndex]}</h3>
          <span className="text-2xl font-light text-slate-400">{currentYear}</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <select 
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-transparent text-xs font-bold px-3 py-1.5 outline-none text-slate-600"
            >
              <option value="All">All Types</option>
              <option value="GST">GST</option>
              <option value="Income Tax">Income Tax</option>
              <option value="TDS">TDS</option>
              <option value="ROC">ROC</option>
            </select>
            <div className="w-px h-4 bg-slate-200 mx-1"></div>
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent text-xs font-bold px-3 py-1.5 outline-none text-slate-600"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Due Soon">Due Soon</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handlePrevMonth} className="p-2 hover:bg-slate-100 rounded-lg transition-colors"><ChevronLeft size={24} /></button>
            <button onClick={handleNextMonth} className="p-2 hover:bg-slate-100 rounded-lg transition-colors"><ChevronRight size={24} /></button>
          </div>
        </div>
      </div>

      {/* Timeline View */}
      <div className="space-y-0 border-t border-slate-200">
        {filteredEvents.length > 0 ? filteredEvents.map((task, i) => {
          const day = new Date(task.dueDate).getDate();
          return (
            <div key={task.id} className="group border-b border-slate-100">
              <div 
                onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)}
                className="py-10 flex items-start gap-12 hover:bg-slate-50/50 transition-colors cursor-pointer px-4"
              >
                {/* Oversized Number */}
                <div className="w-32 shrink-0 relative">
                  <span className="text-8xl font-serif font-black text-slate-100 group-hover:text-brand-primary/5 transition-colors absolute -top-4 -left-2 select-none">
                    {day < 10 ? `0${day}` : day}
                  </span>
                  <div className="relative z-10 pt-4 pl-4">
                    <span className="text-2xl font-serif font-bold text-slate-900">{day}</span>
                    <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">{months[currentMonthIndex].substring(0, 3)}</p>
                  </div>
                </div>

                {/* Event Content */}
                <div className="flex-1 pt-4">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      task.category === 'GST' ? 'bg-blue-100 text-blue-700' :
                      task.category === 'TDS/TCS' ? 'bg-amber-100 text-amber-700' :
                      task.category === 'Income Tax' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-purple-100 text-purple-700'
                    }`}>
                      {task.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {task.status === 'Completed' ? (
                        <CheckCircle2 size={14} className="text-emerald-500" />
                      ) : task.status === 'In Progress' ? (
                        <Clock size={14} className="text-blue-500" />
                      ) : (
                        <AlertCircle size={14} className="text-amber-500" />
                      )}
                      <span className={`text-xs font-medium ${
                        task.status === 'Completed' ? 'text-emerald-600' :
                        task.status === 'In Progress' ? 'text-blue-600' :
                        'text-amber-600'
                      }`}>
                        {task.status}
                      </span>
                    </div>
                  </div>
                  <h4 className="text-xl font-bold text-slate-900 group-hover:text-brand-primary transition-colors">
                    {task.title} <span className="text-slate-400 font-normal text-sm ml-2">— {task.clientName}</span>
                  </h4>
                  <p className="text-slate-500 mt-1 max-w-md line-clamp-1">{task.notes}</p>
                </div>

                {/* Actions */}
                <div className="pt-4 pr-8 flex items-center gap-3">
                  <ChevronDown size={20} className={`text-slate-300 transition-transform ${expandedTask === task.id ? 'rotate-180' : ''}`} />
                </div>
              </div>

              <AnimatePresence>
                {expandedTask === task.id && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden bg-slate-50/50 border-t border-slate-100"
                  >
                    <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-12">
                      <div>
                        <div className="flex items-center justify-between mb-6">
                          <h5 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-2">
                            <ListTodo size={14} /> Compliance Checklist
                          </h5>
                          <span className="text-[10px] font-bold text-brand-primary bg-brand-primary/5 px-2 py-0.5 rounded">
                            {Math.round((task.checklist?.filter((i: any) => i.completed).length / task.checklist?.length) * 100) || 0}% Complete
                          </span>
                        </div>
                        <div className="space-y-4">
                          {task.checklist?.map((item: any) => (
                            <div key={item.id} className="flex items-center gap-3">
                              <button 
                                onClick={() => handleToggleChecklist(task.id, item.id)}
                                className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                                item.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-white border-slate-200 text-transparent hover:border-brand-primary'
                              }`}>
                                <CheckCircle2 size={12} />
                              </button>
                              <span className={`text-sm ${item.completed ? 'text-slate-400 line-through' : 'text-slate-700 font-medium'}`}>
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="mt-10">
                          <h5 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2">
                            <HistoryIcon size={14} /> Activity Log
                          </h5>
                          <div className="space-y-3 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                            {task.activityLog?.map((log: any, idx: number) => (
                              <div key={idx} className="flex items-start gap-3 text-[10px]">
                                <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-1"></div>
                                <div className="flex-1">
                                  <p className="text-slate-600 font-medium">{log.action}</p>
                                  <p className="text-slate-400">{log.user} • {new Date(log.timestamp).toLocaleString()}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <h5 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center justify-between">
                            <span>Internal Notes</span>
                            <button 
                              onClick={() => handleAIAnalysis(task)}
                              className="text-brand-primary flex items-center gap-1 hover:underline"
                            >
                              <Sparkles size={12} /> AI Assistant
                            </button>
                          </h5>
                          <div className="text-sm text-slate-600 bg-white p-5 rounded-2xl border border-slate-100 min-h-[120px] shadow-sm">
                            {task.notes || 'No internal notes added for this task.'}
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 bg-white rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Time Spent</p>
                            <p className="text-lg font-bold text-slate-900">
                              {task.timeLogs?.reduce((acc: number, log: any) => acc + log.hours + (log.minutes / 60), 0).toFixed(1)} hrs
                            </p>
                          </div>
                          <div className="p-4 bg-white rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Priority</p>
                            <p className={`text-lg font-bold ${
                              task.priority === 'Critical' ? 'text-red-600' :
                              task.priority === 'High' ? 'text-amber-600' :
                              'text-slate-900'
                            }`}>
                              {task.priority}
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-3">
                          <button 
                            onClick={() => {
                              const nextStatus = task.status === 'Pending' ? 'In Progress' : task.status === 'In Progress' ? 'Completed' : 'Pending';
                              updateDoc(doc(db, 'tasks', task.id), { 
                                status: nextStatus,
                                activityLog: [...(task.activityLog || []), { action: `Status changed to ${nextStatus}`, user: 'Admin', timestamp: new Date().toISOString() }]
                              });
                            }}
                            className="flex-1 py-4 bg-white border border-slate-200 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                          >
                            <RefreshCw size={14} /> Update Status
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedTaskForTime(task);
                              setIsTimeModalOpen(true);
                            }}
                            className="flex-1 py-4 bg-brand-primary text-white rounded-2xl text-xs font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20"
                          >
                            <Timer size={14} /> Log Time
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        }) : (
          <div className="py-20 text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
              <CalendarIcon size={40} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No compliance tasks found</h3>
            <p className="text-slate-500">Try adjusting your search or filters for this month.</p>
          </div>
        )}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Create Compliance Task"
      >
        <form onSubmit={handleAddEvent} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Task Title</label>
            <input 
              type="text" 
              required
              value={newTask.title}
              onChange={(e) => setNewTask({...newTask, title: e.target.value})}
              placeholder="e.g. GSTR-1 Filing"
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Compliance Category</label>
              <select 
                value={newTask.category}
                onChange={(e) => setNewTask({...newTask, category: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              >
                {DEFAULT_COMPLIANCE_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Filing Period</label>
              <input 
                type="text" 
                required
                value={newTask.period}
                onChange={(e) => setNewTask({...newTask, period: e.target.value})}
                placeholder="e.g. March 2026"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Client</label>
              <select 
                value={newTask.clientName}
                onChange={(e) => setNewTask({...newTask, clientName: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                required
              >
                <option value="">Select Client</option>
                {clients.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Due Date</label>
              <input 
                type="date" 
                required
                value={newTask.dueDate}
                onChange={(e) => setNewTask({...newTask, dueDate: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Assignee</label>
              <select 
                value={newTask.assignee}
                onChange={(e) => setNewTask({...newTask, assignee: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                required
              >
                <option value="">Select Assignee</option>
                {staff.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Priority</label>
              <select 
                value={newTask.priority}
                onChange={(e) => setNewTask({...newTask, priority: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Internal Notes</label>
            <textarea 
              rows={3}
              value={newTask.notes}
              onChange={(e) => setNewTask({...newTask, notes: e.target.value})}
              placeholder="Additional details..."
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none resize-none"
            />
          </div>
          <button 
            type="submit"
            className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
          >
            Create Compliance Task
          </button>
        </form>
      </Modal>

      {/* Log Time Modal */}
      <Modal 
        isOpen={isTimeModalOpen} 
        onClose={() => setIsTimeModalOpen(false)} 
        title="Log Time Spent"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Hours</label>
              <input 
                type="number" 
                min="0"
                value={timeLog.hours}
                onChange={(e) => setTimeLog({...timeLog, hours: parseInt(e.target.value) || 0})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Minutes</label>
              <input 
                type="number" 
                min="0" 
                max="59"
                value={timeLog.minutes}
                onChange={(e) => setTimeLog({...timeLog, minutes: parseInt(e.target.value) || 0})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Work Description</label>
            <textarea 
              rows={3}
              value={timeLog.description}
              onChange={(e) => setTimeLog({...timeLog, description: e.target.value})}
              placeholder="What did you work on?"
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none resize-none"
            />
          </div>
          <button 
            onClick={handleLogTime}
            className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all"
          >
            Save Time Log
          </button>
        </div>
      </Modal>

      {/* AI Analysis Modal */}
      <Modal 
        isOpen={isAIModalOpen} 
        onClose={() => setIsAIModalOpen(false)} 
        title="AI Compliance Assistant"
      >
        <div className="space-y-6">
          {isAnalyzing ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-4">
              <div className="w-12 h-12 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-500 font-medium animate-pulse">Consulting Gemini AI...</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="p-4 bg-brand-primary/5 rounded-2xl border border-brand-primary/10">
                <div className="flex items-center gap-2 text-brand-primary font-bold mb-3">
                  <Sparkles size={18} />
                  AI Risk Assessment & Recommendations
                </div>
                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap prose prose-slate max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                  {aiAnalysis}
                </div>
              </div>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(aiAnalysis);
                    alert('Analysis copied to clipboard!');
                  }}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
                >
                  <FileText size={18} /> Copy Analysis
                </button>
                <button 
                  onClick={() => setIsAIModalOpen(false)}
                  className="flex-1 py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all"
                >
                  Got it
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
