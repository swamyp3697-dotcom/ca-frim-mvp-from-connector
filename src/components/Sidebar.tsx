import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  FileText, 
  CreditCard, 
  Settings, 
  LogOut,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' },
  { icon: Users, label: 'Clients', id: 'clients' },
  { icon: Calendar, label: 'Compliance', id: 'compliance' },
  { icon: AlertTriangle, label: 'Notices', id: 'notices' },
  { icon: CheckCircle2, label: 'Tasks', id: 'tasks' },
  { icon: ShieldCheck, label: 'Security', id: 'security' },
  { icon: FileText, label: 'Documents', id: 'documents' },
  { icon: CreditCard, label: 'Billing', id: 'billing' },
  { icon: Users, label: 'Staff', id: 'staff' },
  { icon: Settings, label: 'Settings', id: 'settings' },
];

interface SidebarProps {
  activeTab: string;
  setActiveTab: (id: string) => void;
}

export default function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  const handleNav = (id: string) => {
    setActiveTab(id);
    setIsOpen(false);
  };

  return (
    <>
      {/* Mobile Menu Toggle */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-6 left-6 z-[100] p-3 bg-brand-primary text-white rounded-xl shadow-lg"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      <AnimatePresence>
        {(isOpen || (typeof window !== 'undefined' && window.innerWidth >= 1024)) && (
          <motion.div 
            initial={{ x: -256 }}
            animate={{ x: 0 }}
            exit={{ x: -256 }}
            transition={{ type: 'spring', damping: 20 }}
            className={`w-64 h-screen bg-brand-primary text-white flex flex-col fixed left-0 top-0 z-50 lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
          >
            <div className="p-8">
              <h1 className="text-2xl font-serif font-bold italic tracking-tight">
                Autopilot
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] opacity-50 mt-1">
                CA Practice Management
              </p>
            </div>

            <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                      isActive 
                        ? 'bg-white/10 text-white' 
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <item.icon size={20} className={isActive ? 'text-brand-secondary' : ''} />
                    <span className="font-medium">{item.label}</span>
                    {isActive && (
                      <motion.div 
                        layoutId="active-pill"
                        className="ml-auto"
                      >
                        <ChevronRight size={16} className="text-brand-secondary" />
                      </motion.div>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-6 border-t border-white/10">
              <button className="flex items-center gap-3 px-4 py-3 w-full text-white/60 hover:text-white transition-colors">
                <LogOut size={20} />
                <span className="font-medium">Logout</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
