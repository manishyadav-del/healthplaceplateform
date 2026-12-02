import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function ErrorState({
  title = 'Unable to load data',
  message = 'Something went wrong while fetching your records. Please try again.',
  onRetry,
}) {
  return (
    <div className="bg-white border border-[#D9534F]/30 rounded-xl p-6 text-center space-y-3">
      <div className="w-10 h-10 rounded-full bg-[#FDECEC] text-[#D9534F] flex items-center justify-center mx-auto">
        <AlertCircle className="w-5 h-5" />
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-bold text-[#17251E]">{title}</h3>
        <p className="text-sm text-[#718078] max-w-md mx-auto">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </Button>
      )}
    </div>
  );
}
