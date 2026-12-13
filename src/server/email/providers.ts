import * as nodemailer from 'nodemailer';
import { Resend } from 'resend';

export interface EmailProvider {
  sendEmail(params: { from: string; to: string; subject: string; html: string }): Promise<void>;
}

const SEQUENZY_SEND_URL = 'https://api.sequenzy.com/api/v1/transactional/send';

export class SequenzyProvider implements EmailProvider {
  private apiKey: string;
  private endpoint: string;

  constructor(apiKey: string, endpoint = SEQUENZY_SEND_URL) {
    this.apiKey = apiKey;
    this.endpoint = endpoint;
  }

  async sendEmail({
    from,
    to,
    subject,
    html,
  }: {
    from: string;
    to: string;
    subject: string;
    html: string;
  }) {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        body: html,
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      success?: boolean;
      error?: string;
    } | null;

    if (!response.ok || data?.success === false) {
      const detail = data?.error || response.statusText || 'Unknown error';
      throw new Error(`Sequenzy email send failed (${response.status}): ${detail}`);
    }
  }
}

export class ResendProvider implements EmailProvider {
  private resend: Resend;

  constructor(apiKey: string) {
    this.resend = new Resend(apiKey);
  }

  async sendEmail({
    from,
    to,
    subject,
    html,
  }: {
    from: string;
    to: string;
    subject: string;
    html: string;
  }) {
    await this.resend.emails.send({
      from,
      to,
      subject,
      html,
    });
  }
}

export class SMTPProvider implements EmailProvider {
  private transporter: nodemailer.Transporter;

  constructor(config: {
    host: string;
    port: number;
    secure?: boolean;
    auth?: {
      user: string;
      pass: string;
    };
  }) {
    this.transporter = nodemailer.createTransport(config);
  }

  async sendEmail({
    from,
    to,
    subject,
    html,
  }: {
    from: string;
    to: string;
    subject: string;
    html: string;
  }) {
    await this.transporter.sendMail({
      from,
      to,
      subject,
      html,
    });
  }
}

export class ConsoleProvider implements EmailProvider {
  async sendEmail({ from, to, subject, html }: { from: string; to: string; subject: string; html: string; }) {
    /* eslint-disable no-console */
    console.log("=== EMAIL (Console Provider) ===");
    console.log(`From: ${from}`);
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    // Do NOT print the full HTML; it may contain one‑time tokens.
    console.log("HTML: [redacted for security]");
    console.log("================================");
  }
}

export class MailhogProvider implements EmailProvider {
  private transporter: nodemailer.Transporter;

  constructor(host = 'localhost', port = 1025) {
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: false,
      ignoreTLS: true,
    });
  }

  async sendEmail({
    from,
    to,
    subject,
    html,
  }: {
    from: string;
    to: string;
    subject: string;
    html: string;
  }) {
    await this.transporter.sendMail({
      from,
      to,
      subject,
      html,
    });
    console.log(`Email sent to Mailhog: ${to}`);
  }
}