import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

export class MailerService {
  private transporter: Transporter | null = null;

  private async getTransporter(): Promise<Transporter> {
    if (this.transporter) {
      return this.transporter;
    }

    if (env.SMTP_USER && env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
      logger.info('📧 Configured Nodemailer with provided SMTP credentials');
    } else {
      // Generate Ethereal test account automatically
      logger.warn('No SMTP credentials provided. Creating Ethereal Test Account...');
      const testAccount = await nodemailer.createTestAccount();
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      logger.info(`✨ Ethereal Test Account created: ${testAccount.user}`);
    }

    return this.transporter;
  }

  async sendMail(options: SendMailOptions) {
    const transporter = await this.getTransporter();
    const mailOptions = {
      from: options.from || env.SMTP_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
    };

    const info = await transporter.sendMail(mailOptions);
    const previewUrl = nodemailer.getTestMessageUrl(info);

    logger.info(
      { messageId: info.messageId, recipient: options.to, previewUrl },
      '✉️ Email dispatched via Nodemailer'
    );

    return {
      messageId: info.messageId,
      response: info.response,
      previewUrl: previewUrl || undefined,
    };
  }
}
