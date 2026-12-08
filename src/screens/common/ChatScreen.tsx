import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { io } from 'socket.io-client';
import { apiClient, API_SOCKET_URL } from '../../api/client';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, radius } from '../../theme';
import { Icon } from '../../components/Icon';
import { DetailHeader } from '../../components/ui';
import { dateLabel } from '../../utils/delivery';

function messagesFrom(payload: any): any[] {
  const data = payload?.data?.data ?? payload?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.messages)) return data.messages;
  return [];
}

export function ChatScreen({ navigation, route }: any) {
  const { deliveryId, title = 'Delivery chat' } = route.params ?? {};
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.accessToken);
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView | null>(null);

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  }, []);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get(`/deliveries/${deliveryId}/messages`);
      setMessages(messagesFrom(response.data));
      setError(null);
    } catch (loadError: any) {
      setError(loadError?.response?.data?.message || 'Could not load this conversation.');
    } finally {
      setLoading(false);
      setTimeout(scrollToEnd, 80);
    }
  }, [deliveryId, scrollToEnd]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token || !deliveryId) return;
    const socket = io(API_SOCKET_URL, { auth: { token } });
    socket.emit('join:delivery', { deliveryId });
    const onMessage = (message: any) => {
      if (!message || Number(message.delivery_id) !== Number(deliveryId)) return;
      setMessages((previous) => {
        if (previous.some((row) => Number(row.id) === Number(message.id))) return previous;
        return [...previous, message];
      });
      setTimeout(scrollToEnd, 50);
    };
    socket.on('delivery:message', onMessage);
    return () => {
      socket.disconnect();
    };
  }, [deliveryId, token, scrollToEnd]);

  const send = async (text?: string) => {
    const message = String(text ?? input).trim();
    if (!message || sending) return;
    setSending(true);
    setError(null);
    try {
      const response = await apiClient.post(`/deliveries/${deliveryId}/messages`, { message });
      const created = response.data?.data;
      if (created) {
        setMessages((previous) => {
          if (previous.some((row) => Number(row.id) === Number(created.id))) return previous;
          return [...previous, created];
        });
      }
      setInput('');
      setTimeout(scrollToEnd, 80);
    } catch (sendError: any) {
      setError(sendError?.response?.data?.message || 'Message could not be sent. Try again.');
    } finally {
      setSending(false);
    }
  };

  const canSend = Boolean(input.trim()) && !sending;

  return (
    <View style={styles.screen}>
      <DetailHeader
        title={title}
        subtitle={deliveryId ? `Delivery #${deliveryId}` : undefined}
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.messagesContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToEnd}
        >
          <View style={styles.introCard}>
            <View style={styles.introIcon}>
              <Icon name="chat" size={20} color={colors.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.introTitle}>Delivery chat</Text>
              <Text style={styles.introBody}>
                Coordinate the pickup and hand-off here. Keep personal details out of the chat.
              </Text>
            </View>
          </View>

          {loading ? (
            <ActivityIndicator color={colors.ink} style={{ marginTop: 30 }} />
          ) : messages.length ? (
            messages.map((message, index) => {
              const mine = Number(message.sender_user_id) === Number(user?.id);
              const previous = messages[index - 1];
              const showName =
                !mine &&
                (!previous ||
                  previous.sender_user_id !== message.sender_user_id ||
                  new Date(message.created_at).getTime() -
                    new Date(previous.created_at).getTime() >
                    5 * 60 * 1000);
              return (
                <View key={message.id ?? index} style={[styles.messageRow, mine && styles.messageRowMine]}>
                  <View style={styles.bubbleColumn}>
                    {showName ? (
                      <Text style={styles.senderName}>{message.sender_name || 'SwiftHaul'}</Text>
                    ) : null}
                    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                      <Text style={[styles.messageText, mine && styles.messageTextMine]}>
                        {message.message}
                      </Text>
                    </View>
                    <Text style={[styles.messageTime, mine && { textAlign: 'right' }]}>
                      {dateLabel(message.created_at)}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyChat}>
              <View style={styles.emptyChatIcon}>
                <Icon name="chat" size={24} color={colors.gray500} />
              </View>
              <Text style={styles.emptyChatTitle}>Say hello</Text>
              <Text style={styles.emptyChatBody}>
                Messages between you and the {user?.user_type === 'rider' ? 'customer' : 'rider'} will show
                up here.
              </Text>
            </View>
          )}
          <View style={{ height: 8 }} />
        </ScrollView>

        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) + 4 }]}>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={styles.quickRow}>
            {['On my way', 'I am at the pickup', 'Please call me'].map((quick) => (
              <Pressable key={quick} onPress={() => void send(quick)} style={styles.quickChip}>
                <Text style={styles.quickText}>{quick}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Type a message…"
              placeholderTextColor={colors.gray400}
              style={styles.input}
              multiline
              maxLength={2000}
            />
            <Pressable
              onPress={() => void send()}
              disabled={!canSend}
              style={[styles.sendButton, !canSend && { opacity: 0.4 }]}
            >
              {sending ? (
                <ActivityIndicator color={colors.ink} size="small" />
              ) : (
                <Icon name="arrowRight" size={19} color={colors.ink} />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 12,
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 18,
  },
  introIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  introTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  introBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
    marginTop: 2,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 10,
    justifyContent: 'flex-start',
  },
  messageRowMine: {
    justifyContent: 'flex-end',
  },
  bubbleColumn: {
    maxWidth: '82%',
  },
  senderName: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray500,
    marginBottom: 4,
    marginLeft: 4,
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleMine: {
    backgroundColor: colors.green,
    borderBottomRightRadius: 6,
  },
  bubbleTheirs: {
    backgroundColor: colors.white,
    borderBottomLeftRadius: 6,
  },
  messageText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.ink,
    lineHeight: 20,
  },
  messageTextMine: {
    color: colors.ink,
  },
  messageTime: {
    fontSize: 9,
    fontWeight: '500',
    color: colors.gray400,
    marginTop: 4,
    marginHorizontal: 4,
  },
  emptyChat: {
    alignItems: 'center',
    paddingVertical: 38,
    paddingHorizontal: 30,
  },
  emptyChatIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChatTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 14,
  },
  emptyChatBody: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 5,
  },
  composer: {
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  quickRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  quickChip: {
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 6,
  },
  quickText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray600,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    backgroundColor: colors.gray100,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 46,
    maxHeight: 120,
    fontSize: 14,
    fontWeight: '500',
    color: colors.ink,
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  errorText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.red,
    marginBottom: 8,
    lineHeight: 15,
  },
});
