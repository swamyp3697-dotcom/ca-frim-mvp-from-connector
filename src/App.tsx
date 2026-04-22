/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Clients from './components/Clients';
import Compliance from './components/Compliance';
import Documents from './components/Documents';
import Billing from './components/Billing';
import Settings from './components/Settings';
import Staff from './components/Staff';
import Tasks from './components/Tasks';
import Notices from './components/Notices';
import SecurityCenter from './components/SecurityCenter';
import ClientProfile from './components/ClientProfile';
import ClientPortal from './components/ClientPortal';
import Login from './components/Login';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { motion, AnimatePresence } from 'motion/react';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [portalClientId, setPortalClientId] = useState<string | null>(null);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSelectedClientId(null);
    setPortalClientId(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (portalClientId) {
    return <ClientPortal clientId={portalClientId} onLogout={() => setPortalClientId(null)} />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar activeTab={activeTab} setActiveTab={handleTabChange} />
      
      <main className="flex-1 lg:ml-64 transition-all duration-300">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab + (selectedClientId || '')}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'dashboard' && <Dashboard onSelectClient={(id) => { setActiveTab('clients'); setSelectedClientId(id); }} />}
            {activeTab === 'clients' && (
              selectedClientId ? (
                <ClientProfile 
                  clientId={selectedClientId} 
                  onBack={() => setSelectedClientId(null)} 
                  onPreviewPortal={(id) => setPortalClientId(id)}
                />
              ) : (
                <Clients onSelectClient={setSelectedClientId} />
              )
            )}
            {activeTab === 'compliance' && <Compliance />}
            {activeTab === 'notices' && <Notices />}
            {activeTab === 'tasks' && <Tasks />}
            {activeTab === 'security' && <SecurityCenter />}
            {activeTab === 'documents' && <Documents />}
            {activeTab === 'billing' && <Billing />}
            {activeTab === 'staff' && <Staff />}
            {activeTab === 'settings' && <Settings />}
            {activeTab !== 'dashboard' && activeTab !== 'clients' && activeTab !== 'compliance' && activeTab !== 'documents' && activeTab !== 'billing' && activeTab !== 'settings' && activeTab !== 'staff' && activeTab !== 'tasks' && activeTab !== 'notices' && activeTab !== 'security' && (
              <div className="p-8 flex flex-col items-center justify-center h-[80vh] text-slate-400">
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                  <span className="text-4xl">🚧</span>
                </div>
                <h2 className="text-xl font-bold text-slate-600 capitalize">{activeTab} Section</h2>
                <p>This module is currently under development.</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
