import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '../store/chatStore';
import { useFamilyStore } from '../store/familyStore';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { formatRelativeTime } from '../lib/utils';
import {
  MessageCircle,
  Send,
  Plus,
  Search,
  Users,
  Phone,
  Video,
  MoreVertical,
  Image,
  Smile
} from 'lucide-react';

export function ChatPage() {
  const {
    conversations,
    currentConversation,
    messages,
    sending,
    fetchConversations,
    sendMessage,
    createPrivateConversation,
    setCurrentConversation,
    subscribeToMessages
  } = useChatStore();
  const { currentFamily, familyMembers } = useFamilyStore();
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (currentFamily?.id && familyMembers.length === 0) {
      // Fetch members if not loaded
    }
  }, [currentFamily?.id, familyMembers]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (currentConversation) {
      const unsubscribe = subscribeToMessages(currentConversation.id);
      return unsubscribe;
    }
  }, [currentConversation?.id, subscribeToMessages]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !currentConversation) return;

    try {
      await sendMessage(currentConversation.id, messageInput);
      setMessageInput('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleStartChat = async (memberId: string) => {
    if (!currentFamily) return;

    try {
      const existing = conversations.find(
        c => !c.is_group && c.participants.some(p => p.user_id === memberId)
      );

      if (existing) {
        setCurrentConversation(existing);
      } else {
        await createPrivateConversation(memberId);
        const { conversations: updated } = useChatStore.getState();
        const newConv = updated.find(
          c => !c.is_group && c.participants.some(p => p.user_id === memberId)
        );
        if (newConv) setCurrentConversation(newConv);
      }

      setShowNewChatModal(false);
    } catch (error) {
      console.error('Failed to start chat:', error);
    }
  };

  const getConversationName = (conv: typeof currentConversation) => {
    if (!conv) return '';
    if (conv.is_group) return conv.name || 'Group Chat';
    const otherParticipant = conv.participants.find(p => p.profile?.id !== useChatStore.getState().currentConversation?.participants[0]?.user_id);
    return otherParticipant?.profile?.full_name || 'Chat';
  };

  const filteredConversations = conversations.filter(c => {
    const name = c.is_group ? (c.name || '') : (c.participants.find(p => p.profile)?.profile?.full_name || '');
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="h-[calc(100vh-8rem)] flex">
      <div className="w-80 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Messages</h2>
          <Button variant="ghost" size="sm" onClick={() => setShowNewChatModal(true)}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 border-none text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              {searchQuery ? 'No conversations found' : 'No conversations yet'}
            </div>
          ) : (
            filteredConversations.map(conv => {
              const name = conv.is_group ? conv.name : conv.participants.find(p => p.profile?.id !== useChatStore.getState().currentConversation?.participants[0]?.user_id)?.profile?.full_name || 'Chat';
              const avatar = !conv.is_group ? conv.participants.find(p => p.profile)?.profile?.avatar_url : null;

              return (
                <button
                  key={conv.id}
                  onClick={() => setCurrentConversation(conv)}
                  className={`w-full p-3 flex items-center gap-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                    currentConversation?.id === conv.id
                      ? 'bg-blue-50 dark:bg-blue-900/20'
                      : ''
                  }`}
                >
                  <div className="relative">
                    {conv.is_group ? (
                      <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                        <Users className="w-6 h-6 text-gray-500 dark:text-gray-400" />
                      </div>
                    ) : (
                      <Avatar src={avatar} name={name || 'Chat'} size="md" />
                    )}
                    {conv.unread_count > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center">
                        {conv.unread_count}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="font-medium text-gray-900 dark:text-white truncate">
                      {name}
                    </p>
                    {conv.last_message && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                        {conv.last_message.content}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">
                    {conv.last_message && formatRelativeTime(conv.last_message.created_at)}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {currentConversation ? (
          <>
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {currentConversation.is_group ? (
                  <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                    <Users className="w-5 h-5 text-gray-500" />
                  </div>
                ) : (
                  <Avatar
                    src={currentConversation.participants.find(p => p.profile)?.profile?.avatar_url}
                    name={getConversationName(currentConversation)}
                    size="sm"
                  />
                )}
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {getConversationName(currentConversation)}
                  </h3>
                  <p className="text-sm text-green-500">Online</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm">
                  <Phone className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm">
                  <Video className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center text-gray-500 dark:text-gray-400">
                    <MessageCircle className="w-12 h-12 mx-auto mb-2" />
                    <p>Start the conversation</p>
                  </div>
                </div>
              ) : (
                messages.map((message) => {
                  const isOwn = true;
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex items-end gap-2 max-w-[70%] ${isOwn ? 'flex-row-reverse' : ''}`}>
                        <Avatar
                          src={message.sender?.avatar_url}
                          name={message.sender?.full_name || 'User'}
                          size="xs"
                        />
                        <div
                          className={`px-4 py-2 rounded-2xl ${
                            isOwn
                              ? 'bg-blue-600 text-white rounded-br-md'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-md'
                          }`}
                        >
                          <p className="text-sm">{message.content}</p>
                          <p className={`text-xs mt-1 ${isOwn ? 'text-blue-200' : 'text-gray-500'}`}>
                            {formatRelativeTime(message.created_at)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm">
                  <Image className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="sm">
                  <Smile className="w-5 h-5" />
                </Button>
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  className="flex-1 px-4 py-2 rounded-full bg-gray-100 dark:bg-gray-700 border-none text-sm"
                />
                <Button onClick={handleSendMessage} loading={sending} size="sm">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-gray-500 dark:text-gray-400">
              <MessageCircle className="w-16 h-16 mx-auto mb-4" />
              <p className="text-lg">Select a conversation to start messaging</p>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={showNewChatModal} onClose={() => setShowNewChatModal(false)} title="New Conversation">
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Select a family member to start a conversation with
          </p>
          <div className="max-h-64 overflow-y-auto space-y-2">
            {familyMembers
              .filter(m => m.status === 'approved')
              .map((member) => {
                const profile = (member as { profile?: { id: string; full_name: string; avatar_url?: string } }).profile;
                return (
                  <button
                    key={member.user_id}
                    onClick={() => handleStartChat(member.user_id)}
                    className="w-full p-3 flex items-center gap-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Avatar src={profile?.avatar_url} name={profile?.full_name || 'Member'} size="sm" />
                    <span className="font-medium text-gray-900 dark:text-white">
                      {profile?.full_name}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      </Modal>
    </div>
  );
}
