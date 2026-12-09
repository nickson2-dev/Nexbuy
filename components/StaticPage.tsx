import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Shield, HelpCircle, FileText, Mail, Truck, RefreshCw, Send, Phone, MessageCircle } from 'lucide-react';
import { User, SupportMessage } from '../types';
import { sendSupportMessage, listenToSupportMessages } from '../services/firebase';
import { SELLER_CONTACT } from '../constants';

interface StaticPageProps {
  title: string;
  onBack: () => void;
  user: User;
}

const StaticPage: React.FC<StaticPageProps> = ({ title, onBack, user }) => {
  const [message, setMessage] = useState('');
  const [chatMessages, setChatMessages] = useState<SupportMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (title.toLowerCase().includes('help') && user.isLoggedIn) {
      const unsubscribe = listenToSupportMessages((messages) => {
        setChatMessages(messages.filter(m => m.userId === user.id));
      });
      return () => unsubscribe();
    }
  }, [title, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !user.isLoggedIn) return;
    setIsSending(true);
    try {
      await sendSupportMessage({
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        message: message.trim(),
        isAdmin: false,
      });
      setMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSending(false);
    }
  };

  const getIcon = () => {
    const t = title.toLowerCase();
    if (t.includes('help')) return <HelpCircle size={40} className="text-indigo-500" />;
    if (t.includes('privacy') || t.includes('terms')) return <Shield size={40} className="text-indigo-500" />;
    if (t.includes('shipping')) return <Truck size={40} className="text-indigo-500" />;
    if (t.includes('return')) return <RefreshCw size={40} className="text-indigo-500" />;
    return <FileText size={40} className="text-indigo-500" />;
  };

  const isHelpCenter = title.toLowerCase().includes('help');

  return (
    <div className="min-h-screen bg-white animate-fade-in">
      <div className="max-w-4xl mx-auto px-6 py-12 lg:py-20">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors mb-10 group"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-xs font-black uppercase tracking-widest">Back to Store</span>
        </button>

        <div className="flex flex-col items-center text-center mb-12">
          <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center mb-6">
            {getIcon()}
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter italic uppercase mb-4">
            {title}
          </h1>
          <div className="w-16 h-1.5 bg-indigo-600 rounded-full" />
        </div>

        {/* Direct Contact Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <a href={`tel:${SELLER_CONTACT.phoneRaw}`} className="p-5 bg-slate-50 hover:bg-emerald-50 rounded-3xl border border-slate-100 flex items-center gap-4 transition-colors">
            <Phone size={22} className="text-emerald-600 shrink-0" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Call Seller</p>
              <p className="text-sm font-black text-slate-900">{SELLER_CONTACT.phoneRaw}</p>
            </div>
          </a>
          <a href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="p-5 bg-slate-50 hover:bg-emerald-50 rounded-3xl border border-slate-100 flex items-center gap-4 transition-colors">
            <MessageCircle size={22} className="text-emerald-600 shrink-0" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">WhatsApp</p>
              <p className="text-sm font-black text-slate-900">Chat Now</p>
            </div>
          </a>
          <a href={`mailto:${SELLER_CONTACT.email}`} className="p-5 bg-slate-50 hover:bg-indigo-50 rounded-3xl border border-slate-100 flex items-center gap-4 transition-colors">
            <Mail size={22} className="text-indigo-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email Seller</p>
              <p className="text-xs font-black text-slate-900 truncate">{SELLER_CONTACT.email}</p>
            </div>
          </a>
        </div>

        {isHelpCenter ? (
          <div className="bg-slate-900 rounded-[36px] overflow-hidden shadow-2xl border border-white/5 flex flex-col h-[520px]">
            <div className="p-6 bg-slate-800/50 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-widest">Live Support Messages</h3>
                <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest mt-1">
                  Or call/WhatsApp {SELLER_CONTACT.phoneRaw} anytime
                </p>
              </div>
            </div>

            <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 space-y-4 no-scrollbar">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3 opacity-50">
                  <HelpCircle size={40} className="text-slate-500" />
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Send a message to the seller below</p>
                </div>
              ) : (
                chatMessages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.isAdmin ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-[80%] p-4 rounded-3xl text-sm ${
                      msg.isAdmin ? 'bg-slate-800 text-slate-200 rounded-tl-none' : 'bg-indigo-600 text-white rounded-tr-none'
                    }`}>
                      <p className="font-medium leading-relaxed">{msg.message}</p>
                      <p className="text-[9px] mt-2 font-black uppercase tracking-widest opacity-50">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-5 bg-slate-800/50 border-t border-white/5">
              {user.isLoggedIn ? (
                <form onSubmit={handleSendMessage} className="flex gap-3">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message to the seller..."
                    className="flex-grow bg-slate-900 border border-white/10 rounded-2xl px-5 py-3.5 text-white text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-600"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !message.trim()}
                    className="w-14 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-500 transition-all disabled:opacity-50"
                  >
                    <Send size={18} />
                  </button>
                </form>
              ) : (
                <p className="text-center text-xs font-bold text-slate-400">
                  Sign in to send an in-app message, or call/WhatsApp {SELLER_CONTACT.phoneRaw}.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100">
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-3">Cash on Delivery Policy</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                Nexota Uganda operates on a Cash on Delivery basis. You inspect your product upon delivery and pay cash directly to our courier, or coordinate directly with our seller at {SELLER_CONTACT.phoneRaw}.
              </p>
            </div>
            <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100">
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-3">Direct Seller Support</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                For order updates, returns, exchanges, or product inquiries regarding {title}, reach us directly by phone/WhatsApp at {SELLER_CONTACT.phoneRaw} or email {SELLER_CONTACT.email}.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaticPage;
