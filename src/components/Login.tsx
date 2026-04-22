import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'motion/react';
import { LayoutDashboard, User, ShieldCheck } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [loginType, setLoginType] = useState<'ca' | 'client'>('ca');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPassword, setClientPassword] = useState('');

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-primary p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white p-10 rounded-3xl shadow-2xl max-w-md w-full text-center"
      >
        <h1 className="text-4xl font-serif font-bold text-brand-primary mb-2">Autopilot</h1>
        <p className="text-slate-500 mb-8">Secure Practice Management for CAs</p>
        
        <div className="flex bg-slate-100 p-1 rounded-2xl mb-8">
          <button 
            onClick={() => setLoginType('ca')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${loginType === 'ca' ? 'bg-white text-brand-primary shadow-sm' : 'text-slate-500'}`}
          >
            <ShieldCheck size={14} />
            CA Practice
          </button>
          <button 
            onClick={() => setLoginType('client')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${loginType === 'client' ? 'bg-white text-brand-primary shadow-sm' : 'text-slate-500'}`}
          >
            <User size={14} />
            Client Portal
          </button>
        </div>

        <div className="space-y-6">
          {loginType === 'ca' ? (
            <>
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 text-left">
                <h3 className="font-bold text-slate-900 mb-2">Secure Access</h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Log in with your authorized firm account to access client data, compliance calendars, and staff workflows.
                </p>
              </div>

              <button 
                onClick={login}
                className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20"
              >
                <img src="https://www.gstatic.com/firebase/builtins/external/google_g_logo.svg" className="w-6 h-6" alt="Google" />
                Sign in with Google
              </button>
            </>
          ) : (
            <div className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Client Email</label>
                <input 
                  type="email" 
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Portal Password</label>
                <input 
                  type="password" 
                  value={clientPassword}
                  onChange={(e) => setClientPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-primary/20 outline-none"
                />
              </div>
              <button 
                onClick={() => alert('Client Portal Login logic would go here. For now, use "Preview Portal" from the CA Dashboard.')}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
              >
                Access Portal
              </button>
            </div>
          )}
        </div>

        <p className="mt-8 text-xs text-slate-400">
          By signing in, you agree to our Terms of Service and Privacy Policy.
        </p>
      </motion.div>
    </div>
  );
}
