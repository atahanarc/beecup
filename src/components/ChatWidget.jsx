
import React, { useState, useRef, useEffect, useSyncExternalStore } from 'react';
import { MessageCircle, X, Send, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CONFIG, useAppContext } from '../context/AppContext';
import { loadProducts } from '../services/catalogue';
import { recommend } from '../services/suggestions';
import { answer, getMenu, subscribeMenu, setMenu } from '../services/aiService';

const ChatWidget = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { id: 1, text: "Selam! 👋 Ürün adı, bütçe veya kategori yaz. Menüden birlikte seçelim.", sender: 'bot' }
    ]);
    const [input, setInput] = useState("");
    const menu = useSyncExternalStore(subscribeMenu, getMenu);
    const { user } = useAppContext();
    const [thinking, setThinking] = useState(false);
    const canRank = import.meta.env.VITE_GEMINI_FREE_VERIFIED === 'true' &&
        Boolean(import.meta.env.VITE_APPCHECK_SITE_KEY) &&
        user?.emailVerified && user.email === CONFIG.adminEmail;
    useEffect(() => {
        if (!isOpen) return;
        let active = true;
        loadProducts().then(rows => { if (active) setMenu(rows); })
            .catch(() => { if (active && getMenu() === null) setMenu([]); });
        return () => { active = false; };
    }, [isOpen]);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen, menu]);

    const handleSend = async (choice) => {
        const question = choice || input.trim();
        if (choice === 'Öğle önerisi' || choice === 'Gemini ile seç') {
            if (thinking || !menu?.length) return;
            const useModel = choice === 'Gemini ile seç' && canRank;
            setThinking(true);
            const id = Date.now();
            setMessages(prev => [...prev.slice(-38),
                {id, text:question, sender:'user'}, {id:id+1, text:'Menüye bakıyorum…',sender:'bot'}]);
            try {
                const reply = await recommend(menu, useModel
                    ? fields => import('../services/aiRanking').then(m=>m.rankLunch(fields)) : null);
                setMessages(prev => prev.map(row=>row.id === id+1 ? {...row,text:reply} : row));
            } finally { setThinking(false); }
            return;
        }
        if (!question) return;
        setMessages(prev => [...prev.slice(-38),
            { id: Date.now(), text: question, sender: 'user' },
            { id: Date.now() + 1, question, sender: 'bot' }
        ]);
        if (!choice) setInput("");
    };

    return (
        <div className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-50 font-sans">
            {/* CHAT PENCERESİ */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.9 }}
                        className="bg-white w-[350px] max-w-[85vw] h-[500px] max-h-[80dvh] rounded-2xl shadow-2xl flex flex-col overflow-hidden mb-4 border border-gray-100"
                    >
                        {/* HEADER */}
                        <div className="bg-[#132A13] p-4 flex justify-between items-center text-white">
                            <div className="flex items-center gap-2">
                                <div className="bg-white/20 p-2 rounded-full">
                                    <Sparkles size={18} className="text-yellow-400" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm">BeeCup Asistan</h3>
                                    <p className="text-[10px] text-gray-300 flex items-center gap-1">
                                        Menü rehberi
                                    </p>
                                </div>
                            </div>
                            <button aria-label="Asistanı kapat" onClick={() => setIsOpen(false)} className="hover:bg-white/10 p-1 rounded-lg transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        {/* MESAJLAR */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                            {messages.map((msg) => (
                                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`whitespace-pre-line break-words max-w-[80%] p-3 text-sm rounded-2xl ${msg.sender === 'user'
                                        ? 'bg-[#4F772D] text-white rounded-tr-none'
                                        : 'bg-white text-gray-700 shadow-sm border border-gray-100 rounded-tl-none'
                                        }`}>
                                        {msg.question ? answer(msg.question, menu) : msg.text}
                                    </div>
                                </div>
                            ))}
                            {menu?.length === 0 && (
                                <Link to="/menu" className="block text-sm underline text-green-900">
                                    Menüyü aç ve fiyatları yükle
                                </Link>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* INPUT */}
                        <div className="p-3 bg-white border-t border-gray-100">
                            <div className="flex flex-wrap gap-1.5 mb-2">
                                {['250 TL altı','En ucuz wrap',canRank ? 'Gemini ile seç' : 'Öğle önerisi'].map(text =>
                                    <button key={text} type="button" disabled={thinking || !menu?.length} onClick={()=>handleSend(text)}
                                        className="text-xs font-medium px-2.5 py-2 rounded-full bg-[#eff4dc] text-[#294a1b] hover:bg-[#ecf39e] disabled:opacity-50">{text}</button>)}
                            </div>
                            <form
                                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                                className="flex gap-2"
                            >
                                <input
                                    type="text" maxLength={300}
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Ürün adı veya kategori..."
                                    className="min-w-0 flex-1 bg-gray-100 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-[#4F772D]/20 outline-none text-gray-700"
                                />
                                <button
                                    type="submit" aria-label="Gönder"
                                    disabled={!input.trim()}
                                    className="bg-[#132A13] text-white p-2 rounded-xl hover:bg-[#4F772D] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Send size={18} />
                                </button>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* AÇMA BUTONU */}
            {!isOpen && (
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label="BeeCup Asistanı aç" onClick={() => setIsOpen(true)}
                    className="bg-[#132A13] p-3 sm:p-4 rounded-full text-white shadow-xl hover:shadow-2xl hover:bg-[#4F772D] transition-all flex items-center justify-center group"
                >
                    <MessageCircle size={26} className="group-hover:rotate-12 transition-transform" />
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-500"></span>
                    </span>
                </motion.button>
            )}
        </div>
    );
};

export default ChatWidget;
