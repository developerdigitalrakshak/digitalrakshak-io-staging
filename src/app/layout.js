import { Geist, Geist_Mono } from "next/font/google";
import ReduxProvider from "../redux/provider";
import { RegisterModalProvider } from "@/context/RegisterModalContext";
import Footer from "./components/Footer";
import "./globals.scss";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "DigitalRakshak APIs",
  description: "DigitalRakshak Verification Infrastructure and APIs",
  // Staging site: search engines are kept out unless SITE_INDEXABLE=true when the site is built
  robots: process.env.SITE_INDEXABLE === 'true' ? { index: true, follow: true } : { index: false, follow: false },
  icons: {
    icon: "/images/logo.png",
    shortcut: "/images/logo.png",
    apple: "/images/logo.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ReduxProvider>
          <RegisterModalProvider>
            {children}
            {/* <Footer /> */}
          </RegisterModalProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
