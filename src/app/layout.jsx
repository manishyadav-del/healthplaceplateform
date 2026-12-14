import './globals.css';
import { ClientErrorMonitor } from '@/components/monitoring/ClientErrorMonitor';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata = {
  title: 'HealthHub — Personal Health Journey & Community',
  description:
    'Learn from reviewed health articles, privately track your health journey, and connect with supportive communities.',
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
