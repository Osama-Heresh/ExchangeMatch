export interface InvitationEmailPayload {
  toEmail: string;
  organizationName: string;
  invitedByName: string;
  role: string;
  acceptUrl: string;
  expiresAt: string;
}

export interface EmailDeliveryResult {
  delivered: boolean;
  providerName: string;
  status: 'sent' | 'not-configured';
  message: string;
  manualShareUrl: string;
}

export interface EmailProvider {
  sendInvitationEmail(payload: InvitationEmailPayload): Promise<EmailDeliveryResult>;
}

class NoopEmailProvider implements EmailProvider {
  async sendInvitationEmail(payload: InvitationEmailPayload): Promise<EmailDeliveryResult> {
    return {
      delivered: false,
      providerName: 'NoopEmailProvider',
      status: 'not-configured',
      message:
        'Transactional email delivery is not configured on this server. Share the secure one-time invitation link directly with the recipient; they can also accept it after signing in with their matching email.',
      manualShareUrl: payload.acceptUrl,
    };
  }
}

let activeProvider: EmailProvider = new NoopEmailProvider();

export function getEmailProvider(): EmailProvider {
  return activeProvider;
}

export function setEmailProvider(provider: EmailProvider): void {
  activeProvider = provider;
}
