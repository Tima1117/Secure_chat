import { useState, useRef, KeyboardEvent } from 'react';
import { FiSend, FiPaperclip, FiMic, FiSmile, FiX } from 'react-icons/fi';
import { useDropzone } from 'react-dropzone';
import EmojiPicker from 'emoji-picker-react';
import clsx from 'clsx';
import type { Message } from '@/types';

interface MessageInputProps {
  onSend: (content: string, file?: File) => void;
  onTyping: () => void;
  replyTo?: Message;
  onCancelReply?: () => void;
}

export function MessageInput({ onSend, onTyping, replyTo, onCancelReply }: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => {
      if (files.length > 0) {
        setSelectedFile(files[0]);
      }
    },
    noClick: true,
  });

  const handleSend = () => {
    if (!message.trim() && !selectedFile) return;

    onSend(message, selectedFile || undefined);
    setMessage('');
    setSelectedFile(null);
    setShowEmoji(false);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    onTyping();
    
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], 'voice.webm', { type: 'audio/webm' });
        setSelectedFile(audioFile);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="border-t border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface">
      {/* Reply indicator */}
      {replyTo && (
        <div className="px-4 py-2 bg-gray-50 dark:bg-dark-elevated flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-700 dark:text-dark-text-secondary">
              Ответ на {replyTo.sender.display_name}
            </p>
            <p className="text-sm text-gray-600 dark:text-dark-text-tertiary truncate">
              {replyTo.content}
            </p>
          </div>
          <button
            onClick={onCancelReply}
            className="p-1 hover:bg-gray-200 dark:hover:bg-dark-surface rounded"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* File preview */}
      {selectedFile && (
        <div className="px-4 py-2 bg-gray-50 dark:bg-dark-elevated flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FiPaperclip className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-700 dark:text-dark-text-primary">
              {selectedFile.name}
            </span>
          </div>
          <button
            onClick={() => setSelectedFile(null)}
            className="p-1 hover:bg-gray-200 dark:hover:bg-dark-surface rounded"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      <div {...getRootProps()} className="p-4">
        <input {...getInputProps()} />
        
        <div
          className={clsx(
            'flex items-end gap-2 p-3 rounded-2xl transition-colors',
            'bg-gray-100 dark:bg-dark-elevated',
            isDragActive && 'bg-primary-50 dark:bg-primary-900/20'
          )}
        >
          {/* Emoji picker button */}
          <div className="relative">
            <button
              onClick={() => setShowEmoji(!showEmoji)}
              className="p-2 hover:bg-gray-200 dark:hover:bg-dark-surface rounded-lg transition-colors"
            >
              <FiSmile className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary" />
            </button>

            {showEmoji && (
              <div className="absolute bottom-full left-0 mb-2 z-50">
                <EmojiPicker
                  onEmojiClick={(emoji) => {
                    setMessage(prev => prev + emoji.emoji);
                    setShowEmoji(false);
                  }}
                  theme={document.documentElement.classList.contains('dark') ? 'dark' : 'light'}
                />
              </div>
            )}
          </div>

          {/* Text input */}
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onInput={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Написать сообщение..."
            className="flex-1 bg-transparent resize-none outline-none text-gray-900 dark:text-dark-text-primary placeholder-gray-500 dark:placeholder-dark-text-tertiary max-h-32"
            rows={1}
          />

          {/* File attach button */}
          <label className="p-2 hover:bg-gray-200 dark:hover:bg-dark-surface rounded-lg transition-colors cursor-pointer">
            <FiPaperclip className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary" />
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setSelectedFile(e.target.files[0]);
                }
              }}
            />
          </label>

          {/* Voice record button */}
          <button
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onMouseLeave={stopRecording}
            className={clsx(
              'p-2 rounded-lg transition-colors',
              isRecording
                ? 'bg-red-500 text-white'
                : 'hover:bg-gray-200 dark:hover:bg-dark-surface'
            )}
          >
            <FiMic className={clsx('w-5 h-5', isRecording ? 'text-white' : 'text-gray-600 dark:text-dark-text-secondary')} />
          </button>

          {/* Send button */}
          <button
            onClick={handleSend}
            disabled={!message.trim() && !selectedFile}
            className={clsx(
              'p-2 rounded-lg transition-colors',
              message.trim() || selectedFile
                ? 'bg-primary-500 hover:bg-primary-600 text-white'
                : 'bg-gray-300 dark:bg-dark-border text-gray-500 cursor-not-allowed'
            )}
          >
            <FiSend className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
