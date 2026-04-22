import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Filter,
  Search,
  MoreVertical,
  User,
  Calendar,
  Tag,
  FileText,
  AlertTriangle,
  ChevronDown,
  ListTodo,
  MessageSquare as MessageIcon,
  Timer,
  History as HistoryIcon,
  Sparkles,
  Send,
  CheckCircle,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, collection, onSnapshot, query, orderBy, OperationType, handleFirestoreError, doc, updateDoc, addDoc, Timestamp } from '../lib/firebase';
import { DEFAULT_COMPLIANCE_CATEGORIES, COMPLIANCE_CHECKLISTS } from '../lib/constants';
import Modal from './Modal';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function Tasks() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedTaskForTime, setSelectedTaskForTime] = useState<any>(null);
  const [timeLog, setTimeLog] = useState({ hours: 0, minutes: 0, description: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>(DEFAULT_COMPLIANCE_CATEGORIES);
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

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Get specific checklist for the category or use default
    const checklistLabels = COMPLIANCE_CHECKLISTS[newTask.category] || COMPLIANCE_CHECKLISTS['Default'];
    
    const taskData = {
      ...newTask,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      timeLogs: [],
      activityLog: [{ action: 'Task Created', user: 'Admin', timestamp: new Date().toISOString() }],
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
        category: categories[0] || 'GST',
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

    // Calculate progress and update status if needed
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

  useEffect(() => {
    const unsubscribeCats = onSnapshot(doc(db, 'settings', 'compliance_categories'), (snapshot) => {
      if (snapshot.exists()) {
        const list = snapshot.data().list || DEFAULT_COMPLIANCE_CATEGORIES;
        setCategories(list);
        setNewTask(prev => ({ ...prev, category: list[0] || 'GST' }));
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, 'settings/compliance_categories'));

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
      unsubscribeCats();
      unsubscribeTasks();
      unsubscribeClients();
      unsubscribeStaff();
    };
  }, []);

  const filteredTasks = tasks.filter(t => 
    t.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.clientName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return 'bg-emerald-100 text-emerald-700';
      case 'In Progress': return 'bg-blue-100 text-blue-700';
      case 'Pending': return 'bg-amber-100 text-amber-700';
      case 'Overdue': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical': return 'text-red-600';
      case 'High': return 'text-amber-600';
      default: return 'text-slate-400';
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-serif font-bold text-slate-900">Practice Workflow</h2>
          <p className="text-slate-500 mt-1">Specialized tracking for statutory filings and audit cycles.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-brand-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
        >
          <Plus size={20} />
          Create Compliance Task
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Active Filings', value: tasks.length, color: 'text-slate-900' },
          { label: 'Critical Deadlines', value: tasks.filter(t => t.priority === 'Critical').length, color: 'text-red-600' },
          { label: 'Awaiting Documents', value: tasks.filter(t => t.docStatus === 'Pending from Client').length, color: 'text-amber-600' },
          { label: 'Completed', value: tasks.filter(t => t.status === 'Completed').length, color: 'text-emerald-600' },
        ].map((stat, i) => (
          <div key={i} className="glass-card p-6 rounded-2xl">
            <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
            <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search by client, title or category..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 transition-all w-80 text-sm"
              />
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 cursor-pointer hover:bg-slate-50">
              <Filter size={14} />
              Filter
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredTasks.length > 0 ? filteredTasks.map((task, i) => (
            <div key={task.id} className="group">
              <div 
                onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)}
                className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    task.status === 'Completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                  }`}>
                    {task.status === 'Completed' ? <CheckCircle2 size={20} /> : <Clock size={20} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900">{task.title}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-500 rounded uppercase tracking-wider">
                        {task.category}
                      </span>
                      {task.priority === 'Critical' && <AlertTriangle size={14} className="text-red-500" />}
                    </div>
                    <div className="flex items-center gap-4 mt-1">
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <User size={12} /> {task.clientName}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Tag size={12} /> {task.period}
                      </span>
                      <span className={`text-xs font-bold flex items-center gap-1 ${getPriorityColor(task.priority)}`}>
                        <Calendar size={12} /> Due {task.dueDate}
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="mt-3 w-48 h-1 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-brand-primary transition-all duration-500"
                        style={{ width: `${Math.round((task.checklist?.filter((i: any) => i.completed).length / task.checklist?.length) * 100) || 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-6">
                  <div className="text-right hidden md:block">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Doc Status</p>
                    <p className={`text-xs font-bold ${task.docStatus === 'Received' ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {task.docStatus}
                    </p>
                  </div>
                  <div className="flex -space-x-2">
                    <div className="w-8 h-8 rounded-full border-2 border-white bg-brand-primary/10 flex items-center justify-center text-[10px] font-bold text-brand-primary">
                      {task.assignee?.charAt(0) || 'U'}
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${getStatusColor(task.status)}`}>
                    {task.status}
                  </span>
                  <ChevronDown size={18} className={`text-slate-300 transition-transform ${expandedTask === task.id ? 'rotate-180' : ''}`} />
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
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h5 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-2">
                            <ListTodo size={14} /> Compliance Checklist
                          </h5>
                          <span className="text-[10px] font-bold text-brand-primary bg-brand-primary/5 px-2 py-0.5 rounded">
                            {Math.round((task.checklist?.filter((i: any) => i.completed).length / task.checklist?.length) * 100)}% Complete
                          </span>
                        </div>
                        <div className="space-y-3">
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

                        <div className="mt-8">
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
                      <div className="space-y-4">
                        <div>
                          <h5 className="text-xs font-bold text-slate-400 uppercase mb-2 flex items-center justify-between">
                            <span>Internal Notes</span>
                            <button 
                              onClick={() => handleAIAnalysis(task)}
                              className="text-brand-primary flex items-center gap-1 hover:underline"
                            >
                              <Sparkles size={12} /> AI Assistant
                            </button>
                          </h5>
                          <div className="text-sm text-slate-600 bg-white p-4 rounded-xl border border-slate-100 min-h-[100px] shadow-sm">
                            {task.notes || 'No internal notes added for this task.'}
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 bg-white rounded-xl border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Time Spent</p>
                            <p className="text-sm font-bold text-slate-900">
                              {task.timeLogs?.reduce((acc: number, log: any) => acc + log.hours + (log.minutes / 60), 0).toFixed(1)} hrs
                            </p>
                          </div>
                          <div className="p-3 bg-white rounded-xl border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Last Update</p>
                            <p className="text-sm font-bold text-slate-900">
                              {task.lastUpdated ? new Date(task.lastUpdated).toLocaleDateString() : 'N/A'}
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              const nextStatus = task.status === 'Pending' ? 'In Progress' : task.status === 'In Progress' ? 'Completed' : 'Pending';
                              updateDoc(doc(db, 'tasks', task.id), { 
                                status: nextStatus,
                                activityLog: [...(task.activityLog || []), { action: `Status changed to ${nextStatus}`, user: 'Admin', timestamp: new Date().toISOString() }]
                              });
                            }}
                            className="flex-1 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                          >
                            <RefreshCw size={14} /> Update Status
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedTaskForTime(task);
                              setIsTimeModalOpen(true);
                            }}
                            className="flex-1 py-3 bg-brand-primary text-white rounded-xl text-xs font-bold hover:bg-brand-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20"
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
          )) : (
            <div className="p-12 text-center text-slate-400">
              <p>No tasks found. Create one to get started!</p>
            </div>
          )}
        </div>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Create Compliance Task"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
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
                {categories.map(cat => (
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
          </div>
          <div className="grid grid-cols-2 gap-4">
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
            <label className="block text-sm font-bold text-slate-700 mb-1">Document Status</label>
            <select 
              value={newTask.docStatus}
              onChange={(e) => setNewTask({...newTask, docStatus: e.target.value})}
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
            >
              <option>Pending from Client</option>
              <option>Received</option>
              <option>Partially Received</option>
              <option>Under Review</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Internal Notes</label>
            <textarea 
              rows={3}
              value={newTask.notes}
              onChange={(e) => setNewTask({...newTask, notes: e.target.value})}
              placeholder="e.g. Client has provided the purchase register..."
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
