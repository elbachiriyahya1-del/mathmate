import React, { useRef } from 'react';
import { FileText, Upload, X, Plus, BookOpen } from 'lucide-react';
import { TeacherNote } from '../types';
import { extractTextFromPDF } from '../utils/pdf';

interface SidebarProps {
  notes: TeacherNote[];
  onAddNote: (note: TeacherNote) => void;
  onRemoveNote: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  onUploadClick: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ notes, onAddNote, onRemoveNote, isOpen, onClose, onUploadClick }) => {
  return (
    <div className={`
      fixed inset-y-0 left-0 z-50 w-72 bg-slate-50 border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out
      md:relative md:translate-x-0
      ${isOpen ? 'translate-x-0' : '-translate-x-full'}
    `}>
      <div className="p-6 border-bottom border-slate-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <BookOpen size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">MathMate</h1>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Teacher's Assistant</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="md:hidden p-2 text-slate-400 hover:text-slate-600"
          >
            <X size={20} />
          </button>
        </div>

        <button
          onClick={onUploadClick}
          className="w-full flex items-center justify-center gap-2 bg-white border-2 border-dashed border-slate-300 hover:border-indigo-500 hover:bg-indigo-50/30 p-4 rounded-2xl transition-all group"
        >
          <Upload size={20} className="text-slate-400 group-hover:text-indigo-600" />
          <span className="text-sm font-semibold text-slate-600 group-hover:text-indigo-700">Upload Notes</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <div className="flex items-center justify-between px-2 mb-2">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Lesson Context</h2>
          <button 
            onClick={() => window.dispatchEvent(new CustomEvent('clear-chat'))}
            className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-tighter"
          >
            Clear Chat
          </button>
        </div>
        {notes.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <p className="text-sm text-slate-400 italic">No notes uploaded yet.</p>
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className="group flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl hover:shadow-md hover:border-indigo-200 transition-all cursor-default"
            >
              <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
                <FileText size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 truncate">{note.name}</p>
                <p className="text-[10px] text-slate-400">{new Date(note.uploadDate).toLocaleDateString()}</p>
              </div>
              <button
                onClick={() => onRemoveNote(note.id)}
                className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-slate-400 transition-all"
              >
                <X size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-slate-200 bg-white/50">
        <div className="p-4 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-100">
          <p className="text-xs font-bold uppercase tracking-wider opacity-80 mb-1">Status</p>
          <p className="text-sm font-medium">AI Tutor Active</p>
        </div>
      </div>
    </div>
  );
};
