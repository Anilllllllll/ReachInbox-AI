import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/axios';
import { Table, Column } from '../components/ui/Table';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { SentEmailItem, PaginatedResponse } from '../types';
import { Search, Send, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const SentEmails: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch, isRefetching } = useQuery<PaginatedResponse<SentEmailItem>>({
    queryKey: ['sent-emails', page, search],
    queryFn: async () => {
      const res = await api.get('/emails/sent', {
        params: { page, limit: 10, search: search || undefined },
      });
      return res.data.data;
    },
    refetchInterval: 5000,
  });

  const columns: Column<SentEmailItem>[] = [
    {
      header: 'Campaign & Subject',
      cell: (item) => (
        <div>
          <span className="font-semibold text-gray-100 block">{item.campaign.title}</span>
          <span className="text-xs text-gray-400">{item.campaign.subject}</span>
        </div>
      ),
    },
    {
      header: 'Recipient',
      cell: (item) => (
        <div>
          <span className="font-medium text-indigo-300 block">{item.recipientEmail}</span>
          {item.recipientName && <span className="text-xs text-gray-400">{item.recipientName}</span>}
        </div>
      ),
    },
    {
      header: 'Dispatched Timestamp',
      cell: (item) => {
        const time = item.sentAt || item.failedAt;
        return (
          <span className="text-xs text-gray-300 font-mono">
            {time ? new Date(time).toLocaleString() : '-'}
          </span>
        );
      },
    },
    {
      header: 'Status',
      cell: (item) => (
        <Badge variant={item.status === 'SENT' ? 'sent' : 'failed'}>
          {item.status}
        </Badge>
      ),
    },
    {
      header: 'Ethereal SMTP / Error Log',
      cell: (item) => {
        const previewUrl = item.sendEvents?.[0]?.response?.previewUrl;
        const errorMsg = item.errorMessage || item.sendEvents?.[0]?.error;

        if (item.status === 'SENT' && previewUrl) {
          return (
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-medium transition-colors"
            >
              <span>View Ethereal Email</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          );
        }

        if (item.status === 'FAILED' && errorMsg) {
          return (
            <div className="flex items-center gap-1.5 text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-lg">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate max-w-[200px]" title={errorMsg}>
                {errorMsg}
              </span>
            </div>
          );
        }

        return <span className="text-xs text-gray-500">-</span>;
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Send className="w-6 h-6 text-emerald-400" />
            Sent & Dispatched Email History
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Historical audit log of executed Nodemailer Ethereal SMTP dispatches
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Input
              placeholder="Search recipient email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
            isLoading={isRefetching}
            leftIcon={<RefreshCw className="w-4 h-4" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Table */}
      <Table
        columns={columns}
        data={data?.items || []}
        isLoading={isLoading}
        emptyText="No sent emails logged yet"
        page={data?.page || 1}
        totalPages={data?.totalPages || 1}
        totalItems={data?.total}
        onPageChange={(p) => setPage(p)}
      />
    </div>
  );
};
