import "./globals.css";
import ClientProviders from "@/components/ClientProviders";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";

export const metadata = {
  title: "MyTracker",
  description: "Job application and financial tracker",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <AppRouterCacheProvider>
          <ClientProviders>{children}</ClientProviders>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
