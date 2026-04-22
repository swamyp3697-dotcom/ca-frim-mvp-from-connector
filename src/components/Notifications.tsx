import React from 'react';
import { 
  Bell, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  X,
  FileText,
  CreditCard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Notification {
  id: string;
  title: string;
  description: string;
  time: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
}

const mockNotifications: Notification[] = [
  { id: '1', title: 'GST Filing Successful', description: 'GSTR-1 for Acme Corp has been successfully filed.', time: '2 mins ago', type: 'success', read: false },
  { id: '2', title: 'Upcoming Deadline', description: 'TDS payment for Global Tech is due in 2 days.', time: '1 hour ago', type: 'warning', read: false },
  { id: '3', title: 'New Document Uploaded', description: 'Indus Logistics uploaded a new Bank Statement.', time: '3 hours ago', type: 'info', read: true },
  { id: '4', title: 'Payment Received', description: 'Invoice #INV-001 has been paid by Vertex Solutions.', time: '5 hours ago', type: 'success', read: true },
];

interface NotificationsProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Notifications({ isOpen, onClose }: NotificationsProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="fixed top-24 right-8 w-96 bg-white rounded-2xl shadow-2xl z-[70] border border-slate-100 overflow-hidden"
          >
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Bell size={18} className="text-brand-primary" />
                Notifications
              </h3>
              <button 
                onClick={onClose}
                className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-50">
              {mockNotifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className={`p-4 hover:bg-slate-50 transition-colors cursor-pointer relative ${!notif.read ? 'bg-brand-primary/5' : ''}`}
                >
                  {!notif.read && (
                    <div className="absolute top-4 right-4 w-2 h-2 bg-brand-primary rounded-full" />
                  )}
                  <div className="flex gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      notif.type === 'success' ? 'bg-emerald-100 text-emerald-600' :
                      notif.type === 'warning' ? 'bg-amber-100 text-amber-600' :
                      notif.type === 'error' ? 'bg-red-100 text-red-600' :
                      'bg-blue-100 text-blue-600'
                    }`}>
                      {notif.type === 'success' ? <CheckCircle2 size={18} /> : 
                       notif.type === 'warning' ? <Clock size={18} /> : 
                       notif.type === 'error' ? <AlertCircle size={18} /> : <FileText size={18} />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{notif.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{notif.description}</p>
                      <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase tracking-wider">{notif.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-slate-100 text-center">
              <button className="text-xs font-bold text-brand-primary hover:underline">
                Mark all as read
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
