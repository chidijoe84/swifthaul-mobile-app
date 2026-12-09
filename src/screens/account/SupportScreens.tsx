import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, radius, shadows, typography } from '../../theme';
import { Icon } from '../../components/Icon';
import { Badge, Button, DetailHeader, EmptyState } from '../../components/ui';
import { timeAgo } from '../../utils/delivery';
import {
  AccountField,
  AccountMessage,
  accountStyles,
  errorMessage,
  SectionHeading,
} from './shared';

const CATEGORIES = [
  { value: 'delivery_issue', label: 'Delivery' },
  { value: 'payment', label: 'Payment' },
  { value: 'account', label: 'Account' },
  { value: 'other', label: 'Other' },
];

const FAQS = {
  customer: [
    {
      q: 'How do I track my delivery?',
      a: 'Open the delivery from your Deliveries tab. Live map updates appear as soon as a rider is assigned.',
    },
    {
      q: 'My rider cannot find my address',
      a: 'Call the rider from the live tracking screen. You can also add landmarks to your saved address so future pickups are easier.',
    },
    {
      q: 'How do refunds work?',
      a: 'If a delivery is cancelled before pickup, wallet payments are returned automatically. Card top-up refunds can take 3–5 business days.',
    },
  ],
  rider: [
    {
      q: 'When do I get paid?',
      a: 'Completed delivery earnings appear in your Earnings tab. Withdrawals are processed to the bank account saved in your profile.',
    },
    {
      q: 'Why is my document still pending?',
      a: 'Our team reviews documents manually. Most checks finish within 24 hours. If a document was rejected, the reason appears on the Documents page.',
    },
    {
      q: 'How do I report a delivery issue?',
      a: 'Open the delivery in your Jobs tab and contact the customer or send us a request here. Include the delivery reference so we can help faster.',
    },
  ],
} as const;

function statusTone(status: string): 'green' | 'amber' | 'gray' | 'red' {
  if (status === 'resolved' || status === 'closed') return 'green';
  if (status === 'in_progress') return 'amber';
  if (status === 'open') return 'gray';
  return 'red';
}

function statusLabel(status: string): string {
  if (status === 'in_progress') return 'In progress';
  if (status === 'resolved') return 'Resolved';
  if (status === 'closed') return 'Closed';
  return 'Open';
}

export function HelpSupportScreen({ navigation, route }: any) {
  const user = useAuthStore((s) => s.user);
  const role: 'customer' | 'rider' = user?.user_type === 'rider' ? 'rider' : 'customer';
  const insets = useSafeAreaInsets();
  const params = route?.params ?? {};

  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [category, setCategory] = useState(params.prefillCategory || 'delivery_issue');
  const [subject, setSubject] = useState(params.prefillSubject || '');
  const [message, setMessage] = useState(params.prefillMessage || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/support/tickets');
      const rows = response.data?.data;
      setTickets(Array.isArray(rows) ? rows : []);
    } catch {
      // Keep the compose form usable even when history fails to load.
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const openTickets = tickets.filter((ticket) => !['closed', 'resolved'].includes(ticket.status));
  const closedTickets = tickets.filter((ticket) => ['closed', 'resolved'].includes(ticket.status));

  const submit = async () => {
    setError(null);
    setSuccess(null);
    if (!subject.trim() || subject.trim().length < 4) {
      setError('Add a short subject for your request.');
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      setError('Tell us a little more about what happened.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await apiClient.post('/support/tickets', {
        category,
        subject: subject.trim(),
        message: message.trim(),
      });
      const ticket = response.data?.data;
      setSubject('');
      setMessage('');
      setCategory('delivery_issue');
      setSuccess('Your request has been sent. Our team will reply soon.');
      await load();
      if (ticket?.id) {
        navigation.navigate('SupportTicket', { ticketId: ticket.id, ticket });
      }
    } catch (submitError: any) {
      setError(errorMessage(submitError, 'We could not send your request. Try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Help & support"
        subtitle={role === 'rider' ? 'Rider support' : 'We reply in minutes'}
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[accountStyles.content, { paddingBottom: Math.max(insets.bottom, 20) + 30 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.ink}
              colors={[colors.ink]}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
            />
          }
        >
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Icon name="chat" size={24} color={colors.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>How can we help?</Text>
              <Text style={styles.heroBody}>
                Send us a request and our support team will get back to you in the app.
              </Text>
            </View>
          </View>

          <AccountMessage message={error} />
          <AccountMessage message={success} tone="success" />

          <SectionHeading title="Send a request" hint="Tell us what happened and we will investigate." style={{ marginTop: 8 }} />

          <View style={styles.categoryRow}>
            {CATEGORIES.map((option) => {
              const active = category === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setCategory(option.value)}
                  style={[styles.categoryChip, active && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryText, active && styles.categoryTextActive]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <AccountField
            label="Subject"
            value={subject}
            onChangeText={setSubject}
            placeholder="What do you need help with?"
            maxLength={200}
          />
          <AccountField
            label="Message"
            value={message}
            onChangeText={setMessage}
            placeholder="Share as much detail as you can — delivery reference, time and what went wrong."
            multiline
            maxLength={2000}
          />

          <Button
            title="Send request"
            loading={submitting}
            disabled={submitting}
            onPress={() => void submit()}
          />

          <SectionHeading
            title="Your requests"
            hint={loading ? 'Loading your conversations…' : openTickets.length ? `${openTickets.length} open` : 'Nothing open'}
            style={{ marginTop: 30 }}
          />

          {openTickets.length ? (
            openTickets.map((ticket) => (
              <TicketRow
                key={ticket.id}
                ticket={ticket}
                onPress={() => navigation.navigate('SupportTicket', { ticketId: ticket.id, ticket })}
              />
            ))
          ) : !loading ? (
            <View style={styles.emptyTickets}>
              <Icon name="chat" size={20} color={colors.gray500} />
              <Text style={styles.emptyTicketsText}>You have no open support requests.</Text>
            </View>
          ) : null}

          {closedTickets.length ? (
            <>
              <SectionHeading title="Past requests" style={{ marginTop: 24 }} />
              {closedTickets.map((ticket) => (
                <TicketRow
                  key={ticket.id}
                  ticket={ticket}
                  onPress={() => navigation.navigate('SupportTicket', { ticketId: ticket.id, ticket })}
                />
              ))}
            </>
          ) : null}

          <SectionHeading title="Common questions" style={{ marginTop: 26 }} />
          {FAQS[role].map((faq, index) => {
            const open = expandedFaq === index;
            return (
              <Pressable
                key={faq.q}
                onPress={() => setExpandedFaq(open ? null : index)}
                style={({ pressed }) => [styles.faqCard, pressed && { opacity: 0.8 }]}
              >
                <View style={styles.faqTop}>
                  <Text style={styles.faqQuestion}>{faq.q}</Text>
                  <Icon name={open ? 'close' : 'plus'} size={16} color={colors.gray500} />
                </View>
                {open ? <Text style={styles.faqAnswer}>{faq.a}</Text> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function TicketRow({ ticket, onPress }: { ticket: any; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.ticketCard, pressed && { opacity: 0.75 }]}
    >
      <View style={styles.ticketIcon}>
        <Icon name="chat" size={18} color={colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.ticketSubject} numberOfLines={1}>
          {ticket.subject}
        </Text>
        <Text style={styles.ticketMeta} numberOfLines={1}>
          {ticket.ticket_number} · {timeAgo(ticket.updated_at || ticket.created_at)}
        </Text>
      </View>
      <Badge label={statusLabel(ticket.status)} tone={statusTone(ticket.status)} />
      <Icon name="chevronRight" size={18} color={colors.gray400} style={{ marginLeft: 8 }} />
    </Pressable>
  );
}

export function SupportTicketScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const ticketId = route?.params?.ticketId;
  const [ticket, setTicket] = useState<any>(route?.params?.ticket ?? null);
  const [loading, setLoading] = useState(!route?.params?.ticket);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!ticketId) return;
    try {
      const response = await apiClient.get(`/support/tickets/${ticketId}`);
      setTicket(response.data?.data ?? null);
      setError(null);
    } catch (loadError: any) {
      setError(errorMessage(loadError, 'We could not load this conversation.'));
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const send = async () => {
    if (!reply.trim() || !ticketId) return;
    setSending(true);
    setError(null);
    try {
      await apiClient.post(`/support/tickets/${ticketId}/reply`, { message: reply.trim() });
      setReply('');
      await load();
    } catch (sendError: any) {
      setError(errorMessage(sendError, 'We could not send your message. Try again.'));
    } finally {
      setSending(false);
    }
  };

  const messages: any[] = Array.isArray(ticket?.messages) ? ticket.messages : [];
  const closed = ticket?.status === 'closed';

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title={ticket?.subject || 'Support request'}
        subtitle={ticket?.ticket_number ? `${ticket.ticket_number} · ${statusLabel(ticket.status)}` : 'Loading conversation'}
        onBack={() => navigation.goBack()}
        right={ticket ? <Badge label={statusLabel(ticket.status)} tone={statusTone(ticket.status)} /> : undefined}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.conversationContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {loading ? (
            <Text style={styles.loadingText}>Loading conversation…</Text>
          ) : !ticket ? (
            <EmptyState
              icon="chat"
              title="Request not found"
              body="This support request may have been removed. Go back and try again."
            />
          ) : (
            <>
              <View style={styles.ticketIntro}>
                <Text style={styles.ticketIntroLabel}>Category</Text>
                <Text style={styles.ticketIntroValue}>
                  {CATEGORIES.find((entry) => entry.value === ticket.category)?.label || 'Support'}
                </Text>
                <Text style={styles.ticketIntroTime}>
                  Opened {timeAgo(ticket.created_at)}
                </Text>
              </View>

              {messages.length ? (
                messages.map((entry) => {
                  const mine = entry.role !== 'admin';
                  return (
                    <View
                      key={entry.id}
                      style={[styles.bubbleRow, mine ? styles.bubbleRowMine : styles.bubbleRowSupport]}
                    >
                      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleSupport]}>
                        {!mine ? <Text style={styles.bubbleSender}>SwiftHaul support</Text> : null}
                        <Text style={[styles.bubbleText, mine && { color: colors.ink }]}>{entry.message}</Text>
                        <Text style={[styles.bubbleTime, mine && { color: colors.greenDark }]}>
                          {timeAgo(entry.created_at)}
                        </Text>
                      </View>
                    </View>
                  );
                })
              ) : (
                <Text style={styles.loadingText}>No messages yet.</Text>
              )}

              <AccountMessage message={error} style={{ marginTop: 16 }} />
            </>
          )}
        </ScrollView>

        {ticket && !closed ? (
          <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) + 6 }]}>
            <TextInput
              value={reply}
              onChangeText={setReply}
              placeholder="Write a reply…"
              placeholderTextColor={colors.gray400}
              style={styles.composerInput}
              multiline
              maxLength={1000}
            />
            <Pressable
              onPress={() => void send()}
              disabled={!reply.trim() || sending}
              style={({ pressed }) => [
                styles.sendButton,
                (!reply.trim() || sending) && { opacity: 0.4 },
                pressed && { opacity: 0.8 },
              ]}
            >
              {sending ? (
                <Text style={styles.sendText}>…</Text>
              ) : (
                <Icon name="arrowRight" size={19} color={colors.ink} />
              )}
            </Pressable>
          </View>
        ) : ticket && closed ? (
          <View style={[styles.closedNote, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
            <Icon name="check" size={16} color={colors.greenDark} />
            <Text style={styles.closedText}>This request is closed. Open a new request if you need more help.</Text>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 18,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  heroBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
    marginTop: 3,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 18,
  },
  categoryChip: {
    height: 38,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.gray200,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  categoryChipActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gray600,
  },
  categoryTextActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  ticketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
    ...shadows.card,
  },
  ticketIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  ticketSubject: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  ticketMeta: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 3,
  },
  emptyTickets: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 18,
  },
  emptyTicketsText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray500,
    marginLeft: 8,
  },
  faqCard: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.gray200,
    paddingVertical: 16,
  },
  faqTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  faqQuestion: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
    paddingRight: 12,
  },
  faqAnswer: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 18,
    marginTop: 8,
    paddingRight: 24,
  },
  conversationContent: {
    padding: 20,
    paddingBottom: 32,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 24,
  },
  ticketIntro: {
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 20,
  },
  ticketIntroLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  ticketIntroValue: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 3,
  },
  ticketIntroTime: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 4,
  },
  bubbleRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  bubbleRowMine: {
    justifyContent: 'flex-end',
  },
  bubbleRowSupport: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: radius.lg,
    padding: 12,
  },
  bubbleMine: {
    backgroundColor: colors.green,
    borderBottomRightRadius: 6,
  },
  bubbleSupport: {
    backgroundColor: colors.gray100,
    borderBottomLeftRadius: 6,
  },
  bubbleSender: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.greenDark,
    marginBottom: 4,
  },
  bubbleText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray900,
    lineHeight: 18,
  },
  bubbleTime: {
    fontSize: 9,
    fontWeight: '600',
    color: colors.gray500,
    marginTop: 6,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  composerInput: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '500',
    color: colors.ink,
    marginRight: 10,
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
  },
  closedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  closedText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: colors.greenDark,
    lineHeight: 16,
    marginLeft: 8,
  },
});
