import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/axios';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { Calendar, ShieldCheck, Zap, Activity, CheckCircle2, Clock } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { senders } = useAuth();

  const { data: scheduledData, isLoading: isScheduledLoading } = useQuery({
    queryKey: ['scheduled-emails-stats'],
    queryFn: async () => {
      const res = await api.get('/emails/scheduled?limit=1');
      return res.data.data;
    },
    refetchInterval: 5000,
  });

  const { data: sentData, isLoading: isSentLoading } = useQuery({
    queryKey: ['sent-emails-stats'],
    queryFn: async () => {
      const res = await api.get('/emails/sent?limit=1');
      return res.data.data;
    },
    refetchInterval: 5000,
  });

  const { data: healthData } = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const res = await api.get('/health');
      return res.data;
    },
    refetchInterval: 5000,
  });

  const sender = senders[0];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="p-8 bg-gradient-to-r from-indigo-900/40 via-purple-900/20 to-gray-900 border border-indigo-500/20 rounded-3xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 space-y-2">
          <span className="text-xs font-semibold px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full">
            ReachInbox Engine Active
          </span>
          <h2 className="text-3xl font-bold text-white">Email Automation Command Center</h2>
          <p className="text-gray-400 text-sm max-w-2xl">
            Powered by BullMQ delayed queueing, Redis atomic rate limiters, Nodemailer Ethereal SMTP, and startup reconciliation recovery.
          </p>
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4">
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-400">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium">Pending / Scheduled</span>
            <div className="text-2xl font-bold text-white mt-1">
              {isScheduledLoading ? <Skeleton className="h-7 w-12" /> : scheduledData?.total ?? 0}
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium">Dispatched & Sent</span>
            <div className="text-2xl font-bold text-white mt-1">
              {isSentLoading ? <Skeleton className="h-7 w-12" /> : sentData?.total ?? 0}
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-indigo-400">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium">Hourly Sender Limit</span>
            <div className="text-2xl font-bold text-white mt-1">
              {sender?.hourlyLimit ?? 10} <span className="text-xs font-normal text-gray-400">emails/hr</span>
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3.5 bg-purple-500/10 border border-purple-500/20 rounded-2xl text-purple-400">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium">BullMQ Active Jobs</span>
            <div className="text-2xl font-bold text-white mt-1">
              {healthData?.queue?.counts?.delayed ?? 0 + (healthData?.queue?.counts?.active ?? 0)}
            </div>
          </div>
        </Card>
      </div>

      {/* System Architecture Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              Idempotency & Rate Limit Engine
            </h3>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              ACTIVE
            </span>
          </div>
          <ul className="space-y-2 text-xs text-gray-300">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5" />
              <span><strong>Deterministic Idempotency Hash:</strong> Every email gets a unique SHA-256 key preventing duplicate sends across worker instances.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5" />
              <span><strong>Redis Atomic Counter:</strong> Tracks hourly sender quotas using <code className="text-indigo-300 bg-gray-900 px-1 py-0.5 rounded">INCR</code> and <code className="text-indigo-300 bg-gray-900 px-1 py-0.5 rounded">EXPIRE</code> keys.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5" />
              <span><strong>Graceful Rescheduling:</strong> When hourly rate limit is reached, jobs are delayed to the next hour rather than failed.</span>
            </li>
          </ul>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-400" />
              Startup Reconciliation
            </h3>
            <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
              NO CRON
            </span>
          </div>
          <ul className="space-y-2 text-xs text-gray-300">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5" />
              <span><strong>PostgreSQL Single Source of Truth:</strong> Complete persistent record of all campaigns and scheduled emails.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5" />
              <span><strong>Auto Crash Recovery:</strong> On server reboot, pending emails are scanned and restored into BullMQ queue automatically.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5" />
              <span><strong>Ethereal SMTP Mailer:</strong> Integrated Nodemailer client generates preview URLs for dispatched emails.</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
};
