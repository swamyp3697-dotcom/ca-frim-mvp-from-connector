import React, { useState } from 'react';
import { 
  Shield, 
  Lock, 
  Eye, 
  History, 
  Smartphone, 
  Key,
  CheckCircle2,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import { motion } from 'motion/react';

export default function SecurityCenter() {
  const [auditLogs] = useState([
    { id: '1', action: 'Document Downloaded', user: 'Rahul Sharma', resource: 'Acme_Bank_Stmt.pdf', time: '10 mins ago', ip: '192.168.1.45' },
    { id: '2', action: 'Login Successful', user: 'Priya Patel', resource: 'Web App', time: '1 hour ago', ip: '103.45.21.12' },
    { id: '3', action: 'Settings Changed', user: 'Admin', resource: 'GST Config', time: '3 hours ago', ip: '192.168.1.1' },
  ]);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-10">
        <h2 className="text-3xl font-serif font-bold text-slate-900">Security Vault</h2>
        <p className="text-slate-500 mt-1">Enterprise-grade protection for your client's sensitive data.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Security Status */}
          <div className="glass-card p-8 rounded-2xl bg-slate-900 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
                  <Shield size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">System Integrity: Optimal</h3>
                  <p className="text-slate-400 text-sm">All data is encrypted with AES-256 at rest.</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-white/5 rounded-xl border border-white/10">
                  <div className="flex items-center gap-2 mb-2">
                    <Lock size={16} className="text-emerald-400" />
                    <span className="text-sm font-bold">End-to-End Encryption</span>
                  </div>
                  <p className="text-xs text-slate-400">Documents are encrypted before leaving the browser.</p>
                </div>
                <div className="p-4 bg-white/5 rounded-xl border border-white/10">
                  <div className="flex items-center gap-2 mb-2">
                    <Smartphone size={16} className="text-blue-400" />
                    <span className="text-sm font-bold">2FA Enabled</span>
                  </div>
                  <p className="text-xs text-slate-400">Multi-factor authentication required for all staff.</p>
                </div>
              </div>
            </div>
            <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl" />
          </div>

          {/* Audit Logs */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <History size={20} className="text-brand-secondary" />
                Access Audit Logs
              </h3>
              <button className="text-xs font-bold text-brand-primary hover:underline">Export Logs</button>
            </div>
            <div className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                      <Eye size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{log.action}</p>
                      <p className="text-xs text-slate-500">{log.user} • {log.resource}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-900">{log.time}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{log.ip}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="font-bold text-slate-900 mb-4">Security Checklist</h3>
            <div className="space-y-4">
              {[
                { label: 'Data Backups', status: 'Daily', icon: CheckCircle2, color: 'text-emerald-500' },
                { label: 'Staff Permissions', status: 'Restricted', icon: CheckCircle2, color: 'text-emerald-500' },
                { label: 'SSL Certificate', status: 'Active', icon: CheckCircle2, color: 'text-emerald-500' },
                { label: 'Inactive Sessions', status: 'Auto-kill', icon: AlertCircle, color: 'text-amber-500' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-2">
                    <item.icon size={16} className={item.color} />
                    <span className="text-sm text-slate-600">{item.label}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-900">{item.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl bg-brand-primary text-white">
            <h3 className="font-bold mb-2">GDPR & IT Act Compliance</h3>
            <p className="text-sm text-slate-300 mb-4">Your firm is compliant with Indian IT Act 2000 data protection rules.</p>
            <button className="w-full py-3 bg-white text-brand-primary rounded-xl font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-2">
              View Certificate <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
