import "./globals.css";

export const metadata = {
  title: "Spirali e Nautilus",
  description: "Esplora una spirale con progressione geometrica e q circa 1,32: confronta raggi esatti e arrotondati e sovrapponi gli archi a una conchiglia Nautilus.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
