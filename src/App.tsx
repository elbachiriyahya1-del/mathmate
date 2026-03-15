/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { Chat } from './components/Chat';
import { Message, TeacherNote } from './types';
import { getChatResponse } from './services/gemini';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { signInWithPopup, onAuthStateChanged, User as FirebaseUser, signOut } from 'firebase/auth';
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { LogIn, LogOut, Plus, MessageSquare, Files } from 'lucide-react';
import { extractTextFromPDF } from './utils/pdf';

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [notes, setNotes] = useState<TeacherNote[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
      if (!u) {
        setMessages([]);
        setNotes([]);
        setCurrentSessionId(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync Notes
  useEffect(() => {
    if (!user || !isAuthReady) return;

    const notesQuery = query(collection(db, 'notes'), orderBy('uploadDate', 'desc'));
    const unsubscribe = onSnapshot(notesQuery, (snapshot) => {
      const fetchedNotes = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as TeacherNote))
        .filter(n => n.userId === user.uid);
      setNotes(fetchedNotes);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notes');
    });

    return () => unsubscribe();
  }, [user, isAuthReady]);

  // Sync Messages (if session exists)
  useEffect(() => {
    if (!user || !isAuthReady || !currentSessionId) return;

    const msgsQuery = query(
      collection(db, `sessions/${currentSessionId}/messages`),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(msgsQuery, (snapshot) => {
      const fetchedMsgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      setMessages(fetchedMsgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `sessions/${currentSessionId}/messages`);
    });

    return () => unsubscribe();
  }, [user, isAuthReady, currentSessionId]);

  useEffect(() => {
    const handleClear = async () => {
      if (!currentSessionId) {
        setMessages([]);
        return;
      }
      // For simplicity in this version, we'll just start a new session
      setCurrentSessionId(null);
      setMessages([]);
    };
    window.addEventListener('clear-chat', handleClear);
    return () => window.removeEventListener('clear-chat', handleClear);
  }, [currentSessionId]);

  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const userDoc = doc(db, 'users', result.user.uid);
      await setDoc(userDoc, {
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        role: 'student'
      }, { merge: true });
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleSendMessage = useCallback(async (content: string) => {
    if (!user) {
      handleLogin();
      return;
    }

    let sessionId = currentSessionId;
    if (!sessionId) {
      try {
        const sessionRef = await addDoc(collection(db, 'sessions'), {
          userId: user.uid,
          createdAt: Date.now(),
          title: content.substring(0, 30) + '...'
        });
        sessionId = sessionRef.id;
        setCurrentSessionId(sessionId);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'sessions');
        return;
      }
    }

    const userMessage = {
      role: 'user' as const,
      content,
      timestamp: Date.now(),
    };

    setIsLoading(true);
    try {
      await addDoc(collection(db, `sessions/${sessionId}/messages`), userMessage);
      
      const response = await getChatResponse([...messages, { ...userMessage, id: 'temp' }], notes);
      
      const modelMessage = {
        role: 'model' as const,
        content: response,
        timestamp: Date.now(),
      };

      await addDoc(collection(db, `sessions/${sessionId}/messages`), modelMessage);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `sessions/${sessionId}/messages`);
    } finally {
      setIsLoading(false);
    }
  }, [user, currentSessionId, messages, notes]);

  const handleAddNote = async (note: TeacherNote) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'notes'), {
        ...note,
        userId: user.uid
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notes');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    try {
      let content = '';
      if (file.type === 'application/pdf') {
        content = await extractTextFromPDF(file);
      } else {
        content = await file.text();
      }

      const newNote: TeacherNote = {
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        content: content,
        uploadDate: Date.now(),
        userId: user.uid,
      };

      await handleAddNote(newNote);
    } catch (error) {
      console.error("Error processing file:", error);
      alert("Failed to process file. Please try again.");
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveNote = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notes/${id}`);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white p-10 rounded-3xl shadow-xl border border-slate-100 text-center">
          <div className="w-20 h-20 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-8 shadow-lg shadow-indigo-200">
            <LogIn size={40} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-4">Welcome to MathMate</h1>
          <p className="text-slate-500 mb-8">
            Sign in with your student account to start learning with your teacher's notes.
          </p>
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg hover:shadow-slate-200"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="Google" />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full bg-slate-100 overflow-hidden font-sans antialiased relative">
      <Sidebar 
        notes={notes} 
        onAddNote={handleAddNote} 
        onRemoveNote={handleRemoveNote}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onUploadClick={() => fileInputRef.current?.click()}
      />
      
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".pdf,.txt"
        className="hidden"
      />

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col relative min-w-0 pb-[72px] md:pb-0">
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 bg-white/80 backdrop-blur-sm border border-slate-200 rounded-xl text-[10px] md:text-xs font-bold text-slate-600 hover:bg-white hover:text-red-600 transition-all shadow-sm"
          >
            <LogOut size={14} />
            <span className="hidden xs:inline">Sign Out</span>
          </button>
        </div>

        <Chat 
          messages={messages} 
          onSendMessage={handleSendMessage} 
          isLoading={isLoading}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />

        {/* Mobile Bottom Tap Bar */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 h-[72px] bg-white border-t border-slate-100 flex items-center justify-around px-6 z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="flex flex-col items-center gap-1 text-indigo-600"
          >
            <MessageSquare size={20} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Chat</span>
          </button>
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center -mt-10 w-14 h-14 bg-indigo-600 rounded-full text-white shadow-lg shadow-indigo-200 border-4 border-white active:scale-95 transition-transform"
          >
            <Plus size={24} />
          </button>

          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="flex flex-col items-center gap-1 text-slate-400"
          >
            <Files size={20} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Notes</span>
          </button>
        </div>
      </div>
    </div>
  );
}

