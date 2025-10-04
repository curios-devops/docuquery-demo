import ChatHeader from '../ChatHeader';
import { ThemeProvider } from '@/hooks/use-theme';

export default function ChatHeaderExample() {
  return (
    <ThemeProvider>
      <ChatHeader cvCount={28} />
    </ThemeProvider>
  );
}
