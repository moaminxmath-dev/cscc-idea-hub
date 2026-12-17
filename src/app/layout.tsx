import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "../fonts/SpaceGrotesk-Regular.woff2",
  weight: "300 700",
  variable: "--font-grotesk",
  display: "swap",
});

const inter = localFont({
  src: "../fonts/Inter-Regular.woff2",
  weight: "300 700",
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CSCC IdeaHub — Community Innovation",
  description: "Community idea-management platform for the Computer Science Coding Club",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`h-full antialiased ${spaceGrotesk.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const stored = localStorage.getItem('cscc_theme');
                const dark = stored === 'dark' || ((!stored || stored === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches);
                const theme = dark ? 'dark' : 'light';
                document.documentElement.setAttribute('data-theme', theme);
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}


