import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  User, 
  Shield, 
  Bell, 
  Database, 
  Cloud, 
  Smartphone,
  ChevronRight,
  Save,
  Plus,
  Languages,
  Trash2,
  Edit2,
  X as CloseIcon,
  Mail,
  Globe,
  Link as LinkIcon,
  ListTodo
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, collection, onSnapshot, setDoc, doc, OperationType, handleFirestoreError } from '../lib/firebase';
import { DEFAULT_COMPLIANCE_CATEGORIES, COMPLIANCE_CHECKLISTS } from '../lib/constants';
import { useAuth } from '../contexts/AuthContext';
import Modal from './Modal';

export default function Settings() {
  const { user } = useAuth();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [isIntegrationsModalOpen, setIsIntegrationsModalOpen] = useState(false);
  const [categories, setCategories] = useState<string[]>(DEFAULT_COMPLIANCE_CATEGORIES);
  const [checklists, setChecklists] = useState<Record<string, string[]>>(COMPLIANCE_CHECKLISTS);
  const [selectedCatForChecklist, setSelectedCatForChecklist] = useState('GST');
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [profile, setProfile] = useState({
    name: user?.displayName || '',
    email: user?.email || '',
    firmName: 'Swamy & Associates',
    frn: '123456W'
  });

  React.useEffect(() => {
    const unsubscribeCats = onSnapshot(doc(db, 'settings', 'compliance_categories'), (snapshot) => {
      if (snapshot.exists()) {
        setCategories(snapshot.data().list || DEFAULT_COMPLIANCE_CATEGORIES);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, 'settings/compliance_categories'));

    const unsubscribeChecklists = onSnapshot(doc(db, 'settings', 'checklists'), (snapshot) => {
      if (snapshot.exists()) {
        setChecklists(snapshot.data().data || COMPLIANCE_CHECKLISTS);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, 'settings/checklists'));

    return () => {
      unsubscribeCats();
      unsubscribeChecklists();
    };
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProfileModalOpen(false);
  };

  const handleAddCategory = async () => {
    if (newCategory && !categories.includes(newCategory)) {
      const updated = [...categories, newCategory];
      setCategories(updated);
      setNewCategory('');
      try {
        await setDoc(doc(db, 'settings', 'compliance_categories'), { list: updated });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/compliance_categories');
      }
    }
  };

  const handleRemoveCategory = async (cat: string) => {
    const updated = categories.filter(c => c !== cat);
    setCategories(updated);
    try {
      await setDoc(doc(db, 'settings', 'compliance_categories'), { list: updated });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/compliance_categories');
    }
  };

  const handleAddChecklistItem = async () => {
    if (!newChecklistItem) return;
    const currentList = checklists[selectedCatForChecklist] || [];
    const updatedList = [...currentList, newChecklistItem];
    const updatedChecklists = { ...checklists, [selectedCatForChecklist]: updatedList };
    
    setChecklists(updatedChecklists);
    setNewChecklistItem('');
    
    try {
      await setDoc(doc(db, 'settings', 'checklists'), { data: updatedChecklists });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/checklists');
    }
  };

  const handleRemoveChecklistItem = async (idx: number) => {
    const currentList = checklists[selectedCatForChecklist] || [];
    const updatedList = currentList.filter((_, i) => i !== idx);
    const updatedChecklists = { ...checklists, [selectedCatForChecklist]: updatedList };
    
    setChecklists(updatedChecklists);
    
    try {
      await setDoc(doc(db, 'settings', 'checklists'), { data: updatedChecklists });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/checklists');
    }
  };

  const settingsSections = [
    { icon: User, label: 'Profile Settings', desc: 'Manage your personal information and firm details.', action: () => setIsProfileModalOpen(true) },
    { icon: Smartphone, label: 'Junior Mode', desc: 'Simplify UI for junior staff (hides advanced analytics).' },
    { icon: Languages, label: 'Language Support', desc: 'Switch between English and Hindi (हिन्दी).' },
    { icon: Shield, label: 'Security & Privacy', desc: 'Configure two-factor auth and data access permissions.' },
    { icon: Bell, label: 'Notifications', desc: 'Customize email and push alerts for deadlines.' },
    { icon: Database, label: 'Data Management', desc: 'Customize compliance categories and practice data.', action: () => setIsDataModalOpen(true) },
    { icon: Cloud, label: 'Integrations', desc: 'Connect with Tally, Zoho, or Govt Portals.', action: () => setIsIntegrationsModalOpen(true) },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-10">
        <h2 className="text-3xl font-serif font-bold text-slate-900">Practice Settings</h2>
        <p className="text-slate-500 mt-1">Configure your Autopilot environment and firm preferences.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
              {settingsSections.map((section, i) => (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={section.label}
                  onClick={() => section.action?.()}
                  className="glass-card p-6 rounded-2xl flex items-center justify-between group cursor-pointer hover:bg-slate-50 transition-colors"
                >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600 group-hover:bg-brand-primary group-hover:text-white transition-colors">
                  <section.icon size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{section.label}</h3>
                  <p className="text-sm text-slate-500">{section.desc}</p>
                </div>
              </div>
              <ChevronRight size={20} className="text-slate-300 group-hover:text-slate-500 transition-colors" />
            </motion.div>
          ))}
        </div>

        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="font-bold text-slate-900 mb-6">Firm Profile</h3>
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-24 h-24 bg-brand-primary rounded-2xl flex items-center justify-center text-white text-3xl font-bold mb-4 overflow-hidden">
                {user?.photoURL ? <img src={user.photoURL} alt="Profile" referrerPolicy="no-referrer" /> : user?.displayName?.charAt(0) || 'S'}
              </div>
              <h4 className="font-bold text-slate-900 text-lg">{user?.displayName || 'Swamy Practice'}</h4>
              <p className="text-sm text-slate-500">{user?.email || 'swamyp2002@gmail.com'}</p>
              <span className="mt-2 px-3 py-1 bg-brand-secondary/10 text-brand-secondary text-[10px] font-bold uppercase tracking-wider rounded-full">
                Principal Partner
              </span>
            </div>
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Firm Reg No.</span>
                <span className="font-bold text-slate-900">123456W</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Subscription</span>
                <span className="font-bold text-emerald-600">Enterprise</span>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl bg-slate-900 text-white">
            <h3 className="font-bold mb-2">Need Help?</h3>
            <p className="text-sm text-slate-400 mb-4">Our support team is available 24/7 for statutory emergencies.</p>
            <button className="w-full py-3 bg-white text-slate-900 rounded-xl font-bold hover:bg-slate-100 transition-all">
              Contact Support
            </button>
          </div>
        </div>
      </div>

      <div className="mt-10 flex justify-end">
        <button className="flex items-center gap-2 bg-brand-primary text-white px-8 py-3 rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20">
          <Save size={20} />
          Save All Changes
        </button>
      </div>

      <Modal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
        title="Edit Firm Profile"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Firm Name</label>
            <input 
              type="text" 
              value={profile.firmName}
              onChange={(e) => setProfile({...profile, firmName: e.target.value})}
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Principal Partner</label>
            <input 
              type="text" 
              value={profile.name}
              onChange={(e) => setProfile({...profile, name: e.target.value})}
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">FRN</label>
              <input 
                type="text" 
                value={profile.frn}
                onChange={(e) => setProfile({...profile, frn: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Email</label>
              <input 
                type="email" 
                value={profile.email}
                onChange={(e) => setProfile({...profile, email: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
              />
            </div>
          </div>
          <button type="submit" className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all">
            Update Profile
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={isDataModalOpen}
        onClose={() => setIsDataModalOpen(false)}
        title="Data Management"
      >
        <div className="space-y-8">
          <section>
            <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Database size={16} className="text-brand-primary" />
              Compliance Categories
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Customize the categories available in Tasks and Compliance sections.
            </p>
            
            <div className="flex gap-2 mb-4">
              <input 
                type="text" 
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category (e.g. PF/ESI)"
                className="flex-1 px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none text-sm"
              />
              <button 
                onClick={handleAddCategory}
                className="p-2 bg-brand-primary text-white rounded-xl hover:bg-brand-primary/90 transition-all"
              >
                <Plus size={20} />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <div 
                  key={cat}
                  className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg text-sm font-medium text-slate-700 group"
                >
                  {cat}
                  <button 
                    onClick={() => handleRemoveCategory(cat)}
                    className="text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="pt-6 border-t border-slate-100">
            <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <ListTodo size={16} className="text-brand-primary" />
              Checklist Configuration
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Define statutory steps for each compliance category.
            </p>

            <div className="mb-4">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Select Category</label>
              <select 
                value={selectedCatForChecklist}
                onChange={(e) => setSelectedCatForChecklist(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 mb-4">
              <input 
                type="text" 
                value={newChecklistItem}
                onChange={(e) => setNewChecklistItem(e.target.value)}
                placeholder="Add statutory step..."
                className="flex-1 px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none text-sm"
              />
              <button 
                onClick={handleAddChecklistItem}
                className="p-2 bg-brand-primary text-white rounded-xl hover:bg-brand-primary/90 transition-all"
              >
                <Plus size={20} />
              </button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
              {(checklists[selectedCatForChecklist] || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg group">
                  <span className="text-xs text-slate-700">{item}</span>
                  <button 
                    onClick={() => handleRemoveChecklistItem(idx)}
                    className="text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <div className="pt-6 border-t border-slate-100">
            <button 
              onClick={() => setIsDataModalOpen(false)}
              className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isIntegrationsModalOpen}
        onClose={() => setIsIntegrationsModalOpen(false)}
        title="External Integrations"
      >
        <div className="space-y-6">
          <p className="text-sm text-slate-500">
            Connect your practice with external tools to automate invoice ingestion and compliance tracking.
          </p>

          <div className="space-y-4">
            <div className="p-4 border border-slate-200 rounded-2xl flex items-center justify-between group hover:border-brand-primary transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                  <Mail size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Email Ingestion (IMAP)</h4>
                  <p className="text-xs text-slate-500">Automatically fetch invoices from your billing email.</p>
                </div>
              </div>
              <button className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-brand-primary hover:text-white transition-all">
                Configure
              </button>
            </div>

            <div className="p-4 border border-slate-200 rounded-2xl flex items-center justify-between group hover:border-brand-primary transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                  <Globe size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">GST Portal (API)</h4>
                  <p className="text-xs text-slate-500">Sync GSTR-2A/2B data for automated reconciliation.</p>
                </div>
              </div>
              <button className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-brand-primary hover:text-white transition-all">
                Connect
              </button>
            </div>

            <div className="p-4 border border-slate-200 rounded-2xl flex items-center justify-between group hover:border-brand-primary transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
                  <LinkIcon size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Tally / Zoho Books</h4>
                  <p className="text-xs text-slate-500">Push invoices directly to your accounting software.</p>
                </div>
              </div>
              <button className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-brand-primary hover:text-white transition-all">
                Link App
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
            <button 
              onClick={() => setIsIntegrationsModalOpen(false)}
              className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
