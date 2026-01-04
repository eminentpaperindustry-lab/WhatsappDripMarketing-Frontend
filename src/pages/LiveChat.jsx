// src/pages/LiveChat.jsx
import React, { useEffect, useState, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import API from '../utils/api';
import { io } from 'socket.io-client';

// FIX: Change 'process.env.REACT_APP_SOCKET_URL' to 'import.meta.env.VITE_SOCKET_URL' 
// for modern frontend environments like Vite.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export default function LiveChat() {
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedPhone, setSelectedPhone] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const socketRef = useRef(null);
  const messagesRef = useRef(null);

  useEffect(() => {
    loadContacts();

    // connect socket
    socketRef.current = io(SOCKET_URL, { transports: ['websocket'] });
    // optionally join tenant room - if you have tenantId stored in frontend
    const tenantId = localStorage.getItem('tenantId');
    if (tenantId) socketRef.current.emit('joinTenant', tenantId);

    socketRef.current.on('connect', () => console.log('socket connected', socketRef.current.id));

    socketRef.current.on('message:new', (log) => {
      // if current selectedPhone matches, append the message
      setContacts(prev => {
        // update lastMessage/time for contact list quickly
        const exists = prev.find(p => p.phone === log.to);
        if (exists) {
          return prev.map(p => p.phone === log.to ? { ...p, lastMessage: log.message || '', lastTimestamp: log.timestamp, lastStatus: log.status, count: (p.count || 0) + 1 } : p);
        } else {
          return [{ phone: log.to, lastMessage: log.message || '', lastTimestamp: log.timestamp, lastStatus: log.status, count:1 }, ...prev];
        }
      });

      if (log.to === selectedPhone) {
        setMessages(prev => [...prev, log]);
        // auto-scroll will run in effect
      }
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [selectedPhone]);

  useEffect(() => {
    // scroll to bottom when messages change
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);

  async function loadContacts() {
    try {
      const res = await API.get('/chat/contacts');
      // map results to unified shape: { phone, lastMessage, lastTimestamp, lastStatus, count }
      setContacts(res.data || []);
    } catch (err) {
      console.error('Load contacts error', err);
    }
  }

  async function searchContacts() {
    if (!query) return loadContacts();
    try {
      const res = await API.get(`/chat/contacts/search?q=${encodeURIComponent(query)}`);
      setContacts(res.data || []);
    } catch (err) {
      console.error('Search error', err);
    }
  }

  async function openChat(phone) {
    setSelectedPhone(phone);
    setMessages([]);
    try {
      const res = await API.get(`/chat/${encodeURIComponent(phone)}/messages`);
      setMessages(res.data || []);
    } catch (err) {
      console.error('Load messages error', err);
    }
  }

  async function sendReply() {
    if (!reply.trim() || !selectedPhone) return;
    try {
      const payload = { message: reply.trim(), type: 'text' };
      const res = await API.post(`/chat/${encodeURIComponent(selectedPhone)}/reply`, payload);
      // server will emit message:new; but we can optimistically append
      setMessages(prev => [...prev, res.data.log]);
      setReply('');
    } catch (err) {
      console.error('Send reply error', err);
      // IMPORTANT: Custom UI modal should be used instead of alert()
      console.log('Failed to send reply'); 
    }
  }

  return (
    <div className="flex bg-gray-50 min-h-screen">
      <Sidebar />
      <div className="flex-1 min-h-screen flex flex-col">
        {/* NOTE: Navbar is fixed, so main content needs top padding */}
        <Navbar />
        <main className="flex-1 p-6 pt-24 flex gap-6 overflow-hidden">
          {/* Left: contacts list */}
          <div className="w-80 bg-white rounded-xl shadow-lg p-4 flex flex-col">
            <div className="mb-4 border-b pb-4">
              <input 
                value={query} 
                onChange={e => setQuery(e.target.value)} 
                placeholder="Search phone..." 
                className="w-full border p-2 rounded-lg focus:ring-blue-500 focus:border-blue-500 transition" 
              />
              <div className="flex gap-2 mt-2">
                <button onClick={searchContacts} className="flex-1 bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition">Search</button>
                <button onClick={loadContacts} className="bg-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-300 transition">Reset</button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              {contacts.map(c => (
                <div 
                  key={c.phone} 
                  onClick={() => openChat(c.phone)} 
                  className={`p-3 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors 
                    ${selectedPhone === c.phone ? 'bg-blue-100 border border-blue-300' : ''}`}
                >
                  <div className="font-semibold text-gray-800">{c.phone}</div>
                  <div className="text-sm text-gray-500 truncate">{c.lastMessage || 'Start conversation...'}</div>
                  {c.count > 0 && (
                    <span className="absolute top-2 right-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 bg-red-600 rounded-full">
                      {c.count}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right: chat window */}
          <div className="flex-1 bg-white rounded-xl shadow-lg flex flex-col p-4">
            {!selectedPhone ? (
              <div className="flex items-center justify-center flex-1 text-gray-500 text-xl">
                Select a contact to start messaging
              </div>
            ) : (
              <>
                <div className="border-b pb-3 mb-3 flex justify-between items-center">
                  <div>
                    <div className="font-bold text-lg text-gray-800">{selectedPhone}</div>
                    <div className  ="text-sm text-gray-500">Live Conversation</div>
                  </div>
                  <div>
                    <button onClick={() => { setSelectedPhone(null); setMessages([]); }} className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition">Close Chat</button>
                  </div>
                </div>

                <div ref={messagesRef} className="flex-1 overflow-y-auto mb-4 p-2 space-y-3">
                  {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.direction === 'outbound' || m.direction === 'outgoing' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-xs sm:max-w-md p-3 rounded-xl shadow-md text-sm ${m.direction === 'outbound' || m.direction === 'outgoing' 
                        ? 'bg-blue-600 text-white rounded-br-none' // Outgoing
                        : 'bg-gray-100 text-gray-800 rounded-tl-none' // Incoming
                      }`}>
                        {m.message || (m.payload && JSON.stringify(m.payload).slice(0, 200) + '...')}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3">
                  <input 
                    value={reply} 
                    onChange={e => setReply(e.target.value)} 
                    onKeyPress={(e) => { if (e.key === 'Enter') sendReply(); }}
                    className="flex-1 border p-3 rounded-lg focus:ring-blue-500 focus:border-blue-500 transition" 
                    placeholder="Type your message here..." 
                  />
                  <button 
                    onClick={sendReply} 
                    className="bg-blue-600 text-white px-5 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
                  >
                    Send
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
