import React, { useState, useEffect, useRef } from 'react';
import { Send, ChevronLeft } from 'lucide-react';
import { supabase } from '../supabase/client';

interface DBMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  read: boolean;
}

interface ConvPartner {
  id: string;
  avatar: string;
  nickname: string;
  school: string;
  lastMsg: string;
  lastTime: string;
  unread: number;
}

export const Messages: React.FC = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const [partners, setPartners] = useState<ConvPartner[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<ConvPartner | null>(null);
  const [messages, setMessages] = useState<DBMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 获取当前用户
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserId(user.id);
    });
  }, []);

  // 拉取所有会话对象列表
  const fetchPartners = async (uid: string) => {
    const { data } = await supabase
      .from('messages')
      .select('sender_id, receiver_id, content, created_at, read')
      .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
      .order('created_at', { ascending: false });

    if (!data) return;

    // 按对话伙伴分组
    const map = new Map<string, { lastMsg: string; lastTime: string; unread: number }>();
    data.forEach((msg: any) => {
      const pid = msg.sender_id === uid ? msg.receiver_id : msg.sender_id;
      if (!map.has(pid)) {
        map.set(pid, {
          lastMsg: msg.content,
          lastTime: msg.created_at,
          unread: (!msg.read && msg.receiver_id === uid) ? 1 : 0,
        });
      } else {
        const entry = map.get(pid)!;
        if (!msg.read && msg.receiver_id === uid) entry.unread += 1;
      }
    });

    const list: ConvPartner[] = [];
    for (const [pid, info] of map) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('username, avatar_url, school')
        .eq('id', pid)
        .single();
      list.push({
        id: pid,
        avatar: profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${pid}`,
        nickname: profile?.username || '用户',
        school: profile?.school || '',
        lastMsg: info.lastMsg,
        lastTime: info.lastTime,
        unread: info.unread,
      });
    }
    setPartners(list);
    setLoading(false);
  };

  useEffect(() => {
    if (!userId) return;
    fetchPartners(userId);

    // 监听新消息，刷新会话列表
    const ch = supabase
      .channel('inbox')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `receiver_id=eq.${userId}`,
      }, () => fetchPartners(userId))
      .subscribe();

    return () => { ch.unsubscribe(); };
  }, [userId]);

  // 拉取指定会话消息
  const fetchMessages = async (partnerId: string) => {
    if (!userId) return;
    const { data } = await supabase
      .from('messages')
      .select('*')
      .or(
        `and(sender_id.eq.${userId},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${userId})`
      )
      .order('created_at', { ascending: true });
    if (data) setMessages(data);

    // 标记已读
    await supabase
      .from('messages')
      .update({ read: true })
      .eq('sender_id', partnerId)
      .eq('receiver_id', userId)
      .eq('read', false);
  };

  // 切换对话
  const handleSelectPartner = (partner: ConvPartner) => {
    setSelectedPartner(partner);
    fetchMessages(partner.id);
    // 清除未读
    setPartners(prev => prev.map(p => p.id === partner.id ? { ...p, unread: 0 } : p));
  };

  // 实时订阅当前会话
  useEffect(() => {
    if (!userId || !selectedPartner) return;
    const ch = supabase
      .channel(`conv-${selectedPartner.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
      }, (payload) => {
        const msg = payload.new as DBMessage;
        const inConv =
          (msg.sender_id === userId && msg.receiver_id === selectedPartner.id) ||
          (msg.sender_id === selectedPartner.id && msg.receiver_id === userId);
        if (inConv) {
          setMessages(prev => [...prev, msg]);
          // 自动标记已读
          if (msg.receiver_id === userId) {
            supabase.from('messages').update({ read: true }).eq('id', msg.id);
          }
        }
      })
      .subscribe();
    return () => { ch.unsubscribe(); };
  }, [userId, selectedPartner]);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 发送消息
  const handleSend = async () => {
    if (!newMessage.trim() || !selectedPartner || !userId || sending) return;
    setSending(true);
    const { error } = await supabase.from('messages').insert({
      sender_id: userId,
      receiver_id: selectedPartner.id,
      content: newMessage.trim(),
      read: false,
    });
    if (!error) {
      setNewMessage('');
      fetchPartners(userId);
    }
    setSending(false);
  };

  const formatTime = (t: string) => {
    const d = new Date(t);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    return isToday
      ? d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
  };

  if (!userId) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-gray-500">
        请先登录后查看消息
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-gray-400">
        加载中...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">消息中心</h1>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 h-[600px] flex">

        {/* 会话列表 */}
        <div className={`${selectedPartner ? 'hidden md:flex' : 'flex'} w-full md:w-80 flex-col border-r border-gray-200`}>
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-semibold text-gray-700">会话列表</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {partners.length === 0 && (
              <div className="p-8 text-center text-gray-400 text-sm">暂无会话</div>
            )}
            {partners.map(partner => (
              <button
                key={partner.id}
                onClick={() => handleSelectPartner(partner)}
                className={`w-full p-4 flex items-center gap-3 hover:bg-gray-50 transition-colors text-left ${
                  selectedPartner?.id === partner.id ? 'bg-blue-50' : ''
                }`}
              >
                <img src={partner.avatar} alt={partner.nickname} className="w-12 h-12 rounded-full flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900 truncate">{partner.nickname}</span>
                    <span className="text-xs text-gray-400 ml-2 flex-shrink-0">{formatTime(partner.lastTime)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <p className="text-sm text-gray-500 truncate">{partner.lastMsg}</p>
                    {partner.unread > 0 && (
                      <span className="ml-2 flex-shrink-0 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                        {partner.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 聊天窗口 */}
        <div className={`${selectedPartner ? 'flex' : 'hidden md:flex'} flex-1 flex-col`}>
          {selectedPartner ? (
            <>
              {/* 头部 */}
              <div className="p-4 border-b border-gray-200 flex items-center gap-3">
                <button
                  onClick={() => setSelectedPartner(null)}
                  className="md:hidden p-2 hover:bg-gray-100 rounded-full"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <img src={selectedPartner.avatar} alt={selectedPartner.nickname} className="w-10 h-10 rounded-full" />
                <div>
                  <div className="font-medium">{selectedPartner.nickname}</div>
                  <div className="text-xs text-gray-500">{selectedPartner.school}</div>
                </div>
              </div>

              {/* 消息列表 */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map(msg => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender_id === userId ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] px-4 py-2 rounded-2xl ${
                        msg.sender_id === userId
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      <p className="text-sm">{msg.content}</p>
                      <span className={`text-xs mt-1 block ${msg.sender_id === userId ? 'text-blue-100' : 'text-gray-400'}`}>
                        {formatTime(msg.created_at)}
                      </span>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* 输入框 */}
              <div className="p-4 border-t border-gray-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleSend()}
                    placeholder="输入消息..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleSend}
                    disabled={sending || !newMessage.trim()}
                    className="p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors disabled:opacity-50"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              <p>选择一个会话开始聊天</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
