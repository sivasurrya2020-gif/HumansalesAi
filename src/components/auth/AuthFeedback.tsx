import React from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export const AuthError: React.FC<{ message: string }> = ({ message }) => (
  <div
    role="alert"
    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/12 border border-rose-400/30 text-xs text-rose-200 leading-relaxed animate-fade-in"
  >
    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
    <span>{message}</span>
  </div>
);

export const AuthSuccess: React.FC<{ message: string }> = ({ message }) => (
  <div
    role="status"
    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-400/30 text-xs text-emerald-200 leading-relaxed animate-fade-in"
  >
    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
    <span>{message}</span>
  </div>
);

export const AuthLoading: React.FC<{ label?: string }> = ({
  label = 'Securing your session…',
}) => (
  <div
    role="status"
    className="flex items-center justify-center gap-2 py-2 text-xs text-[#94A3B8] animate-fade-in"
  >
    <Loader2 className="w-3.5 h-3.5 text-[#38BDF8] animate-spin shrink-0" aria-hidden="true" />
    <span>{label}</span>
  </div>
);
