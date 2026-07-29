import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/axios';
import { Table, Column } from '../components/ui/Table';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { ScheduledEmailItem, PaginatedResponse } from '../types';
import { Search, Calendar, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const ScheduledEmails: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch, isRefetching } = useQuery<PaginatedResponse<ScheduledEmailItem>>({
    queryKey: ['scheduled-emails', page, search],
    queryFn: async () => {
      const res = await api.get('/emails/scheduled', {
        params: { page, limit: 10, search: search || undefined },
      });
      return res.data.data;
    },
    refetchInterval: 4000, // Poll every 4s for live queue updates
  });

  const columns: Column<ScheduledEmailItem>[] = [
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
      header: 'Scheduled For',
      cell: (item) => (
        <span className="text-xs text-gray-300 font-mono">
          {new Date(item.scheduledFor).toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (item) => {
        const variantMap = {
          PENDING: 'pending',
          PROCESSING: 'processing',
          RESCHEDULED: 'rescheduled',
          SENT: 'sent',
          FAILED: 'failed',
        } as const;

        return (
          <Badge variant={variantMap[item.status] || 'default'}>
            {item.status}
          </Badge>
        );
      },
    },
    {
      header: 'Idempotency Key',
      cell: (item) => (
        <span
          title={item.id}
          className="text-[11px] font-mono text-gray-500 bg-gray-900 px-2 py-1 rounded border border-gray-800"
        >
          {item.id.slice(0, 8)}...{item.id.slice(-4)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-6 h-6 text-indigo-400" />
            Scheduled Email Queue
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Live view of pending and rescheduled emails waiting in BullMQ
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
        emptyText="No scheduled emails found"
        page={data?.page || 1}
        totalPages={data?.totalPages || 1}
        totalItems={data?.total}
        onPageChange={(p) => setPage(p)}
      />
    </div>
  );
};
