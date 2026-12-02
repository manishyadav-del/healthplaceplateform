import './globals.css';

export const metadata = {
  title: 'Personal Health Journey & Community Platform',
  description:
    'Learn about health, privately track your health journey, connect with peers facing similar challenges, and improve overall well-being.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full flex flex-col">{children}</body>
    </html>
  );
}
