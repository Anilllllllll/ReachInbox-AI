import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { parseCSV, CSVParseResult } from '../../utils/csvParser';
import { api } from '../../api/axios';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Upload, FileText, CheckCircle2, AlertCircle, Clock, CopyX } from 'lucide-react';

export interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [startTime, setStartTime] = useState(() => {
    // Default to current time formatted for datetime-local input
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [delayBetweenEmails, setDelayBetweenEmails] = useState(2);

  const [csvResult, setCsvResult] = useState<CSVParseResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    try {
      const parsed = await parseCSV(file);
      setCsvResult(parsed);
      if (parsed.validCount === 0) {
        toast.error('No valid emails found in the CSV file.');
      } else {
        toast.success(`Found ${parsed.validCount} valid emails.`);
      }
    } catch {
      toast.error('Failed to parse CSV file');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !subject || !body) {
      toast.error('Please fill in campaign title, subject, and body.');
      return;
    }

    if (!csvResult || csvResult.validRecipients.length === 0) {
      toast.error('Please upload a CSV file with valid recipients.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title,
        subject,
        body,
        recipients: csvResult.validRecipients,
        startTime: new Date(startTime).toISOString(),
        delayBetweenEmails: Number(delayBetweenEmails),
      };

      const res = await api.post('/schedule', payload);

      if (res.data.success) {
        toast.success(`Successfully scheduled ${res.data.data.totalScheduled} emails!`);
        queryClient.invalidateQueries({ queryKey: ['scheduled-emails'] });
        queryClient.invalidateQueries({ queryKey: ['sent-emails'] });

        // Reset form
        setTitle('');
        setSubject('');
        setBody('');
        setCsvResult(null);
        setFileName(null);
        onClose();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to schedule campaign');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Compose & Schedule Email Campaign" maxWidth="2xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Campaign Title & Subject */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Campaign Title"
            placeholder="e.g. Q3 Product Announcement"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Input
            label="Email Subject"
            placeholder="e.g. Exclusive Update for You"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
        </div>

        {/* Start Time & Delay Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Start Schedule Time"
            type="datetime-local"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
          <Input
            label="Delay Between Emails (Seconds)"
            type="number"
            min="0"
            step="1"
            value={delayBetweenEmails}
            onChange={(e) => setDelayBetweenEmails(Number(e.target.value))}
            helperText="Stagger dispatch to respect server bandwidth"
          />
        </div>

        {/* Email Body */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-gray-300">Email Body (HTML or Plain Text)</label>
          <textarea
            rows={5}
            className="w-full px-3.5 py-2.5 bg-gray-900/80 border border-gray-800 focus:border-indigo-500 rounded-lg text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            placeholder="Write your email content here..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
          />
        </div>

        {/* CSV Recipient Upload Section */}
        <div className="p-4 bg-gray-900/60 border border-dashed border-gray-700/80 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-200">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>Recipient List (CSV Upload)</span>
            </div>
            <label className="cursor-pointer">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg border border-gray-700 transition-colors">
                <Upload className="w-3.5 h-3.5 text-indigo-400" />
                {fileName ? 'Replace CSV' : 'Select CSV File'}
              </span>
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
          </div>

          {/* CSV Live Preview Counts */}
          {csvResult && (
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-800 text-xs">
              <div className="flex items-center gap-2 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  <strong>{csvResult.validCount}</strong> Valid
                </span>
              </div>

              <div className="flex items-center gap-2 p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-400">
                <CopyX className="w-4 h-4" />
                <span>
                  <strong>{csvResult.duplicateCount}</strong> Duplicates Removed
                </span>
              </div>

              <div className="flex items-center gap-2 p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400">
                <AlertCircle className="w-4 h-4" />
                <span>
                  <strong>{csvResult.invalidCount}</strong> Invalid Ignored
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-800">
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            Queued using BullMQ + Redis
          </span>

          <div className="flex gap-3">
            <Button variant="secondary" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              isLoading={isSubmitting}
              disabled={!csvResult || csvResult.validCount === 0}
            >
              Schedule Campaign
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
