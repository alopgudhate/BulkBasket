import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';

type MailTransporter = nodemailer.Transporter<SMTPTransport.SentMessageInfo>;

/**
 * Dev-only email sending — creates a throwaway Ethereal SMTP account on
 * first use (no real credentials needed) and logs a preview URL for each
 * message. Swapping in a real provider (SES/Postmark/SendGrid) later is a
 * config change to createTransporter(), not a change to callers.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporterPromise: Promise<MailTransporter> | null = null;

  private getTransporter(): Promise<MailTransporter> {
    if (!this.transporterPromise) {
      this.transporterPromise = this.createTransporter();
    }
    return this.transporterPromise;
  }

  private async createTransporter(): Promise<MailTransporter> {
    const testAccount = await nodemailer.createTestAccount();
    this.logger.log(`Created Ethereal test SMTP account: ${testAccount.user}`);
    return nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }

  async send(to: string, subject: string, html: string): Promise<void> {
    const transporter = await this.getTransporter();
    const info = await transporter.sendMail({
      from: 'BulkBasket <no-reply@bulkbasket.dev>',
      to,
      subject,
      html,
    });
    this.logger.log(
      `Email sent to ${to}: ${nodemailer.getTestMessageUrl(info)}`,
    );
  }
}
