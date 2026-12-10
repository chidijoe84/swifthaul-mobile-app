export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalDocument {
  title: string;
  subtitle: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}

const UPDATED = '10 December 2026';

export const LEGAL_DOCUMENTS: Record<'privacy' | 'terms', LegalDocument> = {
  privacy: {
    title: 'Privacy policy',
    subtitle: 'How we handle your data',
    updated: UPDATED,
    intro:
      'SwiftHaul operates an on-demand dispatch and delivery platform in Nigeria. This policy explains what personal information we collect, why we collect it, and the choices you have.',
    sections: [
      {
        heading: 'Information we collect',
        bullets: [
          'Account details: name, email, phone, profile photo and a hashed password. Google sign-in also gives us your Google account identifier and basic profile.',
          'Delivery details: pickup and drop-off addresses, recipient name and phone, package description, notes and proof of delivery.',
          'Location: device location while you use the app, rider location while online or on a delivery, and pickup/drop-off coordinates.',
          'Payments: wallet balance, transaction history and payment references. Card details are handled by Paystack; we do not store full card numbers.',
          'Rider verification: vehicle, licence, insurance, identity documents, NIN where required, and bank account details.',
          'Support and device data: support tickets, chat messages, device model, OS, app version, IP address, push token and crash reports.',
        ],
      },
      {
        heading: 'How we use it',
        bullets: [
          'Create and secure accounts, verify riders and prevent fraud.',
          'Match deliveries with nearby riders, calculate prices and provide live tracking.',
          'Process wallet top-ups, delivery payments, cash-on-delivery reconciliation, refunds and earnings.',
          'Send delivery updates, security alerts and support responses.',
          'Improve safety, resolve disputes, enforce our terms and meet legal obligations.',
        ],
      },
      {
        heading: 'Legal bases',
        paragraphs: [
          'We process data under the Nigeria Data Protection Act 2023 and other applicable laws. Depending on the activity, we rely on performance of our contract with you, our legitimate interests in running and securing the service, your consent (for example location and push notifications), and legal obligations.',
        ],
      },
      {
        heading: 'Sharing',
        paragraphs: [
          'We share only what is needed: the rider assigned to your delivery, payment processors such as Paystack, cloud/email/SMS/support providers working on our behalf, and authorities where required by law. We do not sell your personal information.',
        ],
      },
      {
        heading: 'Location and permissions',
        paragraphs: [
          'Riders share location while online or on a delivery so customers and dispatch can track the package. Customers share pickup and drop-off coordinates when booking. You can change location and notification permissions in your device settings, but some features may stop working.',
        ],
      },
      {
        heading: 'Retention and deletion',
        paragraphs: [
          'We keep account data while your account is active. When you delete your account, we remove or anonymise your profile, saved addresses, device tokens and rider documents.',
          'Transaction, delivery and audit records required for tax, accounting, fraud prevention or legal compliance are retained without your name, email or phone number.',
          'Delete in the app from Account → Delete account, or request deletion on our website. Web requests are normally processed within 30 days.',
        ],
      },
      {
        heading: 'Security',
        paragraphs: [
          'We use encryption in transit, hashed passwords, access controls and audit logging. No system is completely secure, so use a strong password and keep your device and sign-in details private.',
        ],
      },
      {
        heading: 'Your rights',
        paragraphs: [
          'Subject to applicable law, you may access, correct, delete, restrict or object to processing, request portability, or withdraw consent. Contact support@swifthaul.ng. You may also complain to the Nigeria Data Protection Commission.',
        ],
      },
      {
        heading: 'Children and international transfers',
        paragraphs: [
          'SwiftHaul is not intended for anyone under 18, and we do not knowingly collect data from children.',
          'Some providers may process data outside Nigeria. Where that happens, we use contractual and organisational safeguards consistent with the Nigeria Data Protection Act.',
        ],
      },
      {
        heading: 'Changes and contact',
        paragraphs: [
          'We may update this policy and will post the new version with a revised date. Questions? Email support@swifthaul.ng.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms & conditions',
    subtitle: 'The rules for using SwiftHaul',
    updated: UPDATED,
    intro:
      'By creating an account or using SwiftHaul, you agree to these terms. Please read them carefully. If you do not agree, do not use the service.',
    sections: [
      {
        heading: 'The service',
        paragraphs: [
          'SwiftHaul connects customers who need packages delivered with independent riders. We provide dispatch, pricing, tracking, payment and support tools. Riders are responsible for the safe collection and delivery of packages.',
        ],
      },
      {
        heading: 'Accounts and eligibility',
        paragraphs: [
          'You must be at least 18 and provide accurate information. You are responsible for activity on your account and for keeping your password and device secure. Accounts are personal and may not be sold or shared.',
        ],
      },
      {
        heading: 'Pricing, payment and wallet',
        paragraphs: [
          'Prices are shown before you book and may include distance, speed and package-size charges. You can pay from your SwiftHaul wallet or by cash on delivery where available. Wallet top-ups are processed by Paystack. Cash-on-delivery payments are collected by riders and reconciled by SwiftHaul.',
          'Wallet balances cannot be transferred to another person. Refunds are reviewed case by case and may be returned to your wallet or original payment method.',
        ],
      },
      {
        heading: 'Cancellations and failed deliveries',
        paragraphs: [
          'You may cancel before a rider is assigned at no charge. After assignment, a cancellation fee may apply. If the recipient is unavailable, the address is wrong or the package cannot be handed over, the rider may return the package or follow support instructions; additional fees may apply.',
        ],
      },
      {
        heading: 'Rider terms',
        paragraphs: [
          'Riders must keep their vehicle, licence, insurance and documents valid and complete verification before accepting jobs. Riders must follow traffic laws, handle packages with care, keep customer information confidential and remit cash-on-delivery payments when required. Earnings are paid to the bank account on file after applicable deductions.',
        ],
      },
      {
        heading: 'Prohibited items',
        paragraphs: [
          'You may not send illegal goods, weapons, explosives, hazardous materials, live animals, human remains, cash or items that require a licence you do not hold. We may refuse, hold or report prohibited packages.',
        ],
      },
      {
        heading: 'Customer responsibilities',
        paragraphs: [
          'Provide accurate pickup and drop-off details, package the item securely and make sure someone can receive it. Do not ask a rider to carry more than their vehicle can safely handle.',
        ],
      },
      {
        heading: 'Limitation of liability',
        paragraphs: [
          'To the extent permitted by law, SwiftHaul is not liable for indirect or consequential loss, or for loss caused by inaccurate addresses, prohibited items, inadequate packaging or events outside our reasonable control. Nothing in these terms limits liability that cannot be limited by law.',
        ],
      },
      {
        heading: 'Suspension and termination',
        paragraphs: [
          'We may suspend or close accounts for fraud, safety concerns, abuse, non-payment or breach of these terms. You may delete your account at any time in the app or through our deletion request page.',
        ],
      },
      {
        heading: 'Disputes and governing law',
        paragraphs: [
          'These terms are governed by the laws of the Federal Republic of Nigeria. Contact support first so we can try to resolve the issue. Disputes that cannot be resolved may be referred to the courts of Nigeria.',
        ],
      },
      {
        heading: 'Changes and contact',
        paragraphs: [
          'We may update these terms and will post the revised version with a new date. Continued use after an update means you accept the revised terms. Contact support@swifthaul.ng with questions.',
        ],
      },
    ],
  },
};
