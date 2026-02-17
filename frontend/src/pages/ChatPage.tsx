import { ChatList } from '@/components/ChatList';
import { ChatWindow } from '@/components/ChatWindow';

export function ChatPage() {
  return (
    <div className="h-screen flex">
      <div className="w-80 flex-shrink-0">
        <ChatList />
      </div>
      <ChatWindow />
    </div>
  );
}
