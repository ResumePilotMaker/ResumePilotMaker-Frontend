import { Toaster } from "react-hot-toast";

const HotToast = () => (
  <Toaster
    position="top-right"
    reverseOrder={false}
    gutter={10}
    toastOptions={{
      duration: 3800,
      style: {
        background: "#ffffff",
        color: "#0f172a",
        padding: "12px 14px",
        borderRadius: "10px",
        border: "1px solid #e2e8f0",
        boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 4px 10px -4px rgba(15, 23, 42, 0.04)",
        fontSize: "13px",
        fontWeight: "500",
        maxWidth: "380px",
      },
      success: {
        duration: 3000,
        iconTheme: {
          primary: "#059669",
          secondary: "#ecfdf5",
        },
        style: {
          borderLeft: "3px solid #10b981",
        },
      },
      error: {
        duration: 4500,
        iconTheme: {
          primary: "#dc2626",
          secondary: "#fef2f2",
        },
        style: {
          borderLeft: "3px solid #ef4444",
        },
      },
      loading: {
        duration: Infinity,
        style: {
          borderLeft: "3px solid #3299a8",
        },
      },
    }}
  />
);

export default HotToast;
