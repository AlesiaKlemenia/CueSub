import "./index.css";

import { ErrorBoundary } from "@components/ErrorBoundary";
import { detectSystemLanguage, translations } from "@utils/i18n";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "@/App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary
      fallback={(error) => {
        const lang = detectSystemLanguage();
        const t = translations[lang];
        return (
          <div className="min-h-screen bg-[#12131a] text-[#e3e2e6] flex flex-col items-center justify-center p-6 font-sans">
            <div className="max-w-md w-full bg-[#1e1f26] border border-[#45464d]/30 rounded p-6 shadow-2xl space-y-4">
              <h1 className="text-xl font-semibold text-[#ef4444]">{t.criticalErrorTitle}</h1>
              <p className="text-sm text-[#a9b1d6] leading-relaxed">{t.criticalErrorDesc}</p>
              <div className="bg-[#12131a] p-3 rounded text-[11px] font-mono text-[#bec6e0] overflow-auto max-h-32 border border-[#45464d]/20">
                {error.message}
              </div>
              <button
                onClick={() => window.location.reload()}
                className="w-full py-2 bg-[#bec6e0] text-[#12131a] text-sm font-semibold rounded hover:opacity-90 active:scale-[0.98] transition-all shadow-sm"
              >
                {t.reloadApp}
              </button>
            </div>
          </div>
        );
      }}
    >
      <App />
    </ErrorBoundary>
  </StrictMode>
);
