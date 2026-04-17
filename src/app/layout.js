import "./globals.css";

export const metadata = {
  title: "Fibonacci Tiling Viewer",
  description: "Spirale di Fibonacci con sequenza Ben sovrapposta al Nautilus",
};

export default function RootLayout({ children }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
