import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Calendar, Send, Mail } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Scheduled Emails', path: '/scheduled', icon: Calendar },
    { name: 'Sent Emails', path: '/sent', icon: Send },
  ];

  return (
    <aside className="w-64 bg-[#111827] border-r border-gray-800 flex flex-col h-screen sticky top-0">
      {/* Brand Logo Header */}
      <div className="flex items-center gap-3 px-6 h-16 border-b border-gray-800">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <Mail className="w-5 h-5 text-white" />
        </div>
        <span className="text-lg font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          ReachInbox
        </span>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all ${
                isActive
                  ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Environment Badge */}
      <div className="p-4 m-4 bg-gray-900/60 border border-gray-800/80 rounded-xl text-xs text-gray-400 space-y-1">
        <div className="flex items-center justify-between">
          <span>Engine Status</span>
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
        </div>
        <p className="text-[11px] text-gray-500 font-mono">BullMQ + Redis Active</p>
      </div>
    </aside>
  );
};
