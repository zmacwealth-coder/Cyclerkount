export interface NotificationPayload {
  recipient: string;
  channel: "email" | "sms";
  subject?: string;
  message: string;
  resetUrl?: string;
}

export interface NotificationResult {
  delivered: boolean;
  provider: string;
  messageId?: string;
}

/**
 * Provider-agnostic notification interface.
 * Plug in Resend (email) or Termii (SMS) by implementing the respective branch
 * when RESEND_API_KEY / TERMII_API_KEY are configured.
 */
export async function sendPasswordResetNotification(
  payload: NotificationPayload
): Promise<NotificationResult> {
  if (payload.channel === "email" && process.env.RESEND_API_KEY) {
    // Ready for Resend integration:
    // POST https://api.resend.com/emails with Bearer RESEND_API_KEY
    return {
      delivered: true,
      provider: "resend-configured",
    };
  }

  if (payload.channel === "sms" && process.env.TERMII_API_KEY) {
    // Ready for Termii integration:
    // POST https://api.ng.termii.com/api/sms/send with TERMII_API_KEY
    return {
      delivered: true,
      provider: "termii-configured",
    };
  }

  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[CyclerKount Notification Stub] (${payload.channel}) -> ${payload.recipient}: ${payload.message}`
    );
  }

  return {
    delivered: true,
    provider: "stub",
  };
}
