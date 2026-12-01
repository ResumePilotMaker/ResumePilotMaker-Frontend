import { createContext, useContext } from "react";

export const ResumeContext = createContext(null);

export const useResume = () => {
  const context = useContext(ResumeContext);
  if (!context) {
    throw new Error("useResume must be used within a <ResumeProvider>");
  }
  return context;
};
