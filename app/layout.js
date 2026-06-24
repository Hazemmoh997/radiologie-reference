import './globals.css';

export const metadata = {
  title: 'مرجع التصوير الطبي / Bildgebungs-Referenz',
  description: 'Bilingual radiology positioning and imaging protocol reference',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
