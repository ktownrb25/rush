import { InternetIdentityProvider } from "@caffeineai/core-infrastructure";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import LoadingScreen from "./components/LoadingScreen";
import "./index.css";

BigInt.prototype.toJSON = function () {
  return this.toString();
};

declare global {
  interface BigInt {
    toJSON(): string;
  }
}

const queryClient = new QueryClient();

function Root() {
  const [showLoader, setShowLoader] = useState(true);
  const [loaderVisible, setLoaderVisible] = useState(true);

  useEffect(() => {
    // Start fade-out after 1800ms
    const fadeTimer = setTimeout(() => {
      setLoaderVisible(false);
    }, 1800);

    // Unmount completely after fade-out animation (300ms)
    const unmountTimer = setTimeout(() => {
      setShowLoader(false);
    }, 2150);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(unmountTimer);
    };
  }, []);

  return (
    <>
      {showLoader && (
        <LoadingScreen isVisible={loaderVisible} subtitle="Loading..." />
      )}
      <QueryClientProvider client={queryClient}>
        <InternetIdentityProvider>
          <App />
        </InternetIdentityProvider>
      </QueryClientProvider>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(<Root />);
