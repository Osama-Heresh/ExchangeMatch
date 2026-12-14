import type { BilingualEmailTemplate } from './types';

export const BILINGUAL_EMAIL_TEMPLATES: Record<string, BilingualEmailTemplate> = {
  organization_invitation: {
    templateId: 'organization_invitation',
    subjectEn: 'You have been invited to join {{organizationName}} on ExchangeMatch™',
    subjectAr: 'تمت دعوتك للانضمام إلى {{organizationName}} على منصة ExchangeMatch™',
    bodyEn: (data) =>
      `Hello,\n\n${data.invitedByName} has invited you to join "${data.organizationName}" as a ${data.role} on ExchangeMatch™ — Crypto Exchange & Listing Intelligence.\n\nAccept your invitation securely here:\n${data.acceptUrl}\n\nThis invitation link expires on ${data.expiresAt}.\n\nBest regards,\nThe ExchangeMatch Team`,
    bodyAr: (data) =>
      `مرحباً،\n\nلقد قام ${data.invitedByName} بدعوتك للانضمام إلى فريق "${data.organizationName}" بصلاحية ${data.role} على منصة ExchangeMatch™ — ذكاء إدراج الأصول الرقمية والبورصات المشفرة.\n\nيمكنك قبول الدعوة بأمان من خلال الرابط التالي:\n${data.acceptUrl}\n\nتنتهي صلاحية هذا الرابط في ${data.expiresAt}.\n\nمع خالص التحية،\nفريق ExchangeMatch`,
  },
  account_registration: {
    templateId: 'account_registration',
    subjectEn: 'Welcome to ExchangeMatch™ — Verify your institutional account',
    subjectAr: 'مرحباً بك في ExchangeMatch™ — تأكيد حسابك المؤسسي',
    bodyEn: (data) =>
      `Welcome to ExchangeMatch™,\n\nThank you for registering your workspace account (${data.email}). Confirm your email address to access diligence tools and match intelligence:\n${data.verificationUrl}\n\nBest regards,\nThe ExchangeMatch Team`,
    bodyAr: (data) =>
      `مرحباً بك في ExchangeMatch™،\n\nشكراً لتسجيل حساب مساحة العمل الخاصة بك (${data.email}). يُرجى تأكيد بريدك الإلكتروني للوصول إلى أدوات العناية الواجبة وذكاء المطابقة:\n${data.verificationUrl}\n\nمع أطيب التحيات،\nفريق ExchangeMatch`,
  },
  subscription_confirmation: {
    templateId: 'subscription_confirmation',
    subjectEn: 'Subscription Confirmed: {{planName}} Plan (Invoice {{invoiceNumber}})',
    subjectAr: 'تأكيد الاشتراك: باقة {{planName}} (فاتورة رقم {{invoiceNumber}})',
    bodyEn: (data) =>
      `Hello,\n\nYour organization "${data.organizationName}" is now active on the ${data.planName} tier ($${data.amountUsd} ${data.currency}).\n\nYour official receipt and invoice (${data.invoiceNumber}) are available in your organization billing console.\n\nBest regards,\nExchangeMatch Billing`,
    bodyAr: (data) =>
      `مرحباً،\n\nتم تفعيل اشتراك مؤسستك "${data.organizationName}" في باقة ${data.planName} بنجاح بقيمة ($${data.amountUsd} ${data.currency}).\n\nإيصالك وفاتورتك الرسمية (${data.invoiceNumber}) متاحة الآن في لوحة إدارة الفواتير الخاصة بمؤسستك.\n\nمع التحية،\nإدارة الفواتير في ExchangeMatch`,
  },
  payment_failure: {
    templateId: 'payment_failure',
    subjectEn: 'Action Required: Recurring Payment Failed for {{organizationName}}',
    subjectAr: 'إجراء مطلوب: تعذر معالجة الدفعة الدورية لمؤسسة {{organizationName}}',
    bodyEn: (data) =>
      `Attention,\n\nThe automated renewal payment for "${data.organizationName}" could not be processed (${data.failureReason || 'Card declined'}). A 7-day grace period is active until ${data.gracePeriodEndsAt}.\n\nPlease update your payment method or retry in your billing console:\n${data.billingUrl}\n\nBest regards,\nExchangeMatch Financial Ops`,
    bodyAr: (data) =>
      `تنبيه هام،\n\nتعذر إتمام دفعة التجديد التلقائي لمؤسسة "${data.organizationName}" (${data.failureReason || 'رفضت جهة الإصدار العملية'}). تم منح فترة سماح مدتها 7 أيام تنتهي في ${data.gracePeriodEndsAt}.\n\nيرجى تحديث طريقة الدفع أو إعادة المحاولة من خلال لوحة الفواتير:\n${data.billingUrl}\n\nمع التحية،\nالعمليات المالية في ExchangeMatch`,
  },
  refund_notification: {
    templateId: 'refund_notification',
    subjectEn: 'Refund Processed: ${{amountUsd}} for Invoice {{invoiceNumber}}',
    subjectAr: 'تمت معالجة الاسترداد: ${{amountUsd}} للفاتورة رقم {{invoiceNumber}}',
    bodyEn: (data) =>
      `Hello,\n\nA refund of $${data.amountUsd} has been processed for invoice ${data.invoiceNumber} (${data.reason}). Funds will reflect per your financial provider's settlement schedule.\n\nBest regards,\nExchangeMatch Support`,
    bodyAr: (data) =>
      `مرحباً،\n\nتمت معالجة استرداد مالي بقيمة $${data.amountUsd} للفاتورة رقم ${data.invoiceNumber} (السبب: ${data.reason}). ستظهر الأموال وفقاً لجدول التسوية الخاص بمزود الخدمة المالية لديك.\n\nمع التحية،\nدعم ExchangeMatch`,
  },
  security_alert: {
    templateId: 'security_alert',
    subjectEn: 'Security Alert: Privileged role change on ExchangeMatch™',
    subjectAr: 'تنبيه أمني: تغيير الصلاحيات في منصة ExchangeMatch™',
    bodyEn: (data) =>
      `Security Notification,\n\nA privileged role change was recorded for account ${data.targetEmail}: ${data.roleChangeDescription}.\n\nIf you did not authorize this action, contact security immediately.\n\nExchangeMatch Security Operations`,
    bodyAr: (data) =>
      `إشعار أمني،\n\nتم تسجيل تغيير في الصلاحيات للحساب ${data.targetEmail}: ${data.roleChangeDescription}.\n\nإذا لم تقم بتفويض هذا الإجراء، يرجى التواصل مع فريق الأمان فوراً.\n\nعمليات أمان ExchangeMatch`,
  },
  support_ticket_update: {
    templateId: 'support_ticket_update',
    subjectEn: 'Support Ticket #{{ticketId}} Status Updated: {{status}}',
    subjectAr: 'تحديث تذكرة الدعم رقم #{{ticketId}}: {{status}}',
    bodyEn: (data) =>
      `Hello,\n\nYour support request #${data.ticketId} ("${data.subject}") has been updated to "${data.status}".\n\nLatest update: ${data.updateNotes}\n\nView details in your dashboard.\n\nExchangeMatch Customer Support`,
    bodyAr: (data) =>
      `مرحباً،\n\nتم تحديث حالة طلب الدعم رقم #${data.ticketId} ("${data.subject}") إلى "${data.status}".\n\nآخر تحديث: ${data.updateNotes}\n\nيمكنك الاطلاع على التفاصيل من لوحة التحكم.\n\nخدمة عملاء ExchangeMatch`,
  },
};
