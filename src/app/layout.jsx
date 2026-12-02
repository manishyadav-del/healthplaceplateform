import './globals.css';
import { ClientErrorMonitor } from '@/components/monitoring/ClientErrorMonitor';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata = {
  title: 'Personal Health Platform — Private Health Journey & Community',
  description:
    'Learn about health, privately track your health journey, connect with supportive communities, and manage your personal wellness.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full flex flex-col bg-[#F7F9F7] text-[#17251E] font-sans antialiased">
        <ClientErrorMonitor />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
