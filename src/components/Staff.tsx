import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Mail, 
  Phone, 
  Shield, 
  UserPlus,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Search
} from 'lucide-react';
import { motion } from 'motion/react';
import { db, collection, onSnapshot, OperationType, handleFirestoreError } from '../lib/firebase';
import Modal from './Modal';

export default function Staff() {
  const [staff, setStaff] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'staff'), (snapshot) => {
      setStaff(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'staff'));

    return () => unsubscribe();
  }, []);

  const filteredStaff = staff.filter(s => 
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-serif font-bold text-slate-900">Firm Staff</h2>
          <p className="text-slate-500 mt-1">Manage team members, roles, and access permissions.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-brand-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
        >
          <UserPlus size={20} />
          Add Team Member
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-500 text-sm font-medium">Total Staff</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{staff.length}</p>
        </div>
        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-500 text-sm font-medium">Active Now</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{staff.filter(s => s.active).length}</p>
        </div>
        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-500 text-sm font-medium">Pending Invites</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">0</p>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search staff..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 transition-all w-64 text-sm"
            />
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Member</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Role</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Status</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Contact</th>
              <th className="p-6 text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredStaff.map((member, i) => (
              <motion.tr 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={member.id} 
                className="hover:bg-slate-50/50 transition-colors group"
              >
                <td className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 font-bold">
                      {member.name?.charAt(0)}
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 block">{member.name}</span>
                      <span className="text-xs text-slate-400">Joined Oct 2025</span>
                    </div>
                  </div>
                </td>
                <td className="p-6">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Shield size={14} className="text-brand-secondary" />
                    <span className="text-sm font-medium">{member.role}</span>
                  </div>
                </td>
                <td className="p-6">
                  <span className={`flex items-center gap-1.5 text-xs font-bold ${
                    member.active ? 'text-emerald-600' : 'text-slate-400'
                  }`}>
                    {member.active ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    {member.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-6">
                  <div className="flex gap-2">
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors" title={member.email}><Mail size={18} /></button>
                    <button className="p-2 text-slate-400 hover:text-brand-primary transition-colors"><Phone size={18} /></button>
                  </div>
                </td>
                <td className="p-6">
                  <button className="p-2 text-slate-400 hover:text-slate-600"><MoreVertical size={18} /></button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Add Team Member"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
            <input 
              type="text" 
              placeholder="e.g. Rahul Sharma"
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Email Address</label>
            <input 
              type="email" 
              placeholder="rahul@firm.com"
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Role</label>
            <select className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none">
              <option>Senior Associate</option>
              <option>Junior Associate</option>
              <option>Articled Assistant</option>
              <option>Manager</option>
              <option>Partner</option>
            </select>
          </div>
          <button 
            onClick={() => setIsModalOpen(false)}
            className="w-full py-3 bg-brand-primary text-white rounded-xl font-bold hover:bg-brand-primary/90 transition-all"
          >
            Send Invitation
          </button>
        </div>
      </Modal>
    </div>
  );
}
