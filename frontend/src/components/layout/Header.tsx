import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { Plus, LogOut, User as UserIcon } from 'lucide-react';

export interface HeaderProps {
  onOpenCompose: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenCompose }) => {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 border-b border-gray-800 bg-[#111827]/80 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          Production Engine
        </span>
      </div>

      <div className="flex items-center gap-4">
        <Button
          onClick={onOpenCompose}
          leftIcon={<Plus className="w-4 h-4" />}
          variant="primary"
          size="md"
        >
          Compose Email
        </Button>

        <div className="h-6 w-[1px] bg-gray-800" />

        {user && (
          <div className="flex items-center gap-3">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-8 h-8 rounded-full border border-gray-700 object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-indigo-600/30 text-indigo-400 flex items-center justify-center border border-indigo-500/30 font-medium text-xs">
                <UserIcon className="w-4 h-4" />
              </div>
            )}

            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-semibold text-gray-200">{user.name}</span>
              <span className="text-[11px] text-gray-400">{user.email}</span>
            </div>

            <button
              onClick={logout}
              title="Logout"
              className="p-2 text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded-lg transition-colors ml-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
