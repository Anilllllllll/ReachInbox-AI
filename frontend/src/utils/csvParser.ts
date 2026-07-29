import Papa from 'papaparse';

export interface ParsedRecipient {
  email: string;
  name?: string;
  customFields?: Record<string, unknown>;
}

export interface CSVParseResult {
  validRecipients: ParsedRecipient[];
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  errors: string[];
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const parseCSV = (file: File): Promise<CSVParseResult> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const validRecipients: ParsedRecipient[] = [];
        const seenEmails = new Set<string>();
        let invalidCount = 0;
        let duplicateCount = 0;
        const errors: string[] = [];

        results.data.forEach((row: any) => {
          // Find email column flexibly (email, Email, EMAIL, E-mail)
          const emailKey = Object.keys(row).find((k) =>
            k.toLowerCase().includes('email')
          );
          const rawEmail = emailKey ? String(row[emailKey]).trim() : '';

          if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
            invalidCount++;
            return;
          }

          const normalizedEmail = rawEmail.toLowerCase();

          if (seenEmails.has(normalizedEmail)) {
            duplicateCount++;
            return; // Skip duplicate
          }

          seenEmails.add(normalizedEmail);

          // Find name column flexibly
          const nameKey = Object.keys(row).find((k) =>
            ['name', 'first_name', 'fullname'].includes(k.toLowerCase())
          );
          const name = nameKey ? String(row[nameKey]).trim() : undefined;

          // Custom fields (all other columns)
          const customFields: Record<string, unknown> = {};
          Object.keys(row).forEach((k) => {
            if (k !== emailKey && k !== nameKey) {
              customFields[k] = row[k];
            }
          });

          validRecipients.push({
            email: normalizedEmail,
            name,
            customFields,
          });
        });

        resolve({
          validRecipients,
          validCount: validRecipients.length,
          invalidCount,
          duplicateCount,
          errors,
        });
      },
      error: (err) => {
        reject(err);
      },
    });
  });
};
