import React from 'react';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { Mail, ShieldCheck, Zap, Server } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Login: React.FC = () => {
  const { loginWithGoogle, isLoading } = useAuth();

  return (
    <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111827] border border-gray-800 rounded-3xl p-8 shadow-2xl shadow-black/80 flex flex-col items-center text-center space-y-6">
        {/* Brand Icon */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-xl shadow-indigo-500/30">
          <Mail className="w-8 h-8 text-white" />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-gray-100">Welcome to ReachInbox</h1>
          <p className="text-sm text-gray-400 mt-1">
            Production-Grade Full Stack Email Scheduler
          </p>
        </div>

        {/* Feature Badges */}
        <div className="w-full grid grid-cols-2 gap-3 text-left">
          <div className="p-3 bg-gray-900/80 border border-gray-800 rounded-xl text-xs space-y-1">
            <Zap className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold text-gray-200 block">BullMQ + Redis</span>
            <span className="text-gray-500">Atomic Job Queue</span>
          </div>

          <div className="p-3 bg-gray-900/80 border border-gray-800 rounded-xl text-xs space-y-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold text-gray-200 block">Idempotent</span>
            <span className="text-gray-500">Zero Duplicates</span>
          </div>
        </div>

        <div className="w-full pt-4 space-y-3 border-t border-gray-800">
          {/* Real Google OAuth Login Component */}
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={(credentialResponse) => {
                loginWithGoogle(credentialResponse.credential);
              }}
              onError={() => {
                console.log('Login Failed');
              }}
              useOneTap
              theme="filled_black"
              shape="pill"
            />
          </div>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-gray-800"></div>
            <span className="flex-shrink mx-4 text-xs text-gray-500 uppercase font-medium">Or</span>
            <div className="flex-grow border-t border-gray-800"></div>
          </div>

          {/* Quick Dev Login */}
          <Button
            variant="secondary"
            className="w-full"
            isLoading={isLoading}
            onClick={() => loginWithGoogle()}
            leftIcon={<Server className="w-4 h-4 text-indigo-400" />}
          >
            Continue with Dev / Test User
          </Button>
        </div>
      </div>
    </div>
  );
};
