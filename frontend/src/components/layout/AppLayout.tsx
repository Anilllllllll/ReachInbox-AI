import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ComposeModal } from '../email/ComposeModal';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isComposeOpen, setIsComposeOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#0b0f19]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenCompose={() => setIsComposeOpen(true)} />
        <main className="flex-1 p-8 overflow-y-auto">{children}</main>
      </div>

      <ComposeModal isOpen={isComposeOpen} onClose={() => setIsComposeOpen(false)} />
    </div>
  );
};
