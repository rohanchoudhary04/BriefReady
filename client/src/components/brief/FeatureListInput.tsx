import { useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface FeatureListInputProps {
  features: string[];
  onChange: (features: string[]) => void;
  error?: string;
}

export function FeatureListInput({
  features,
  onChange,
  error,
}: FeatureListInputProps) {
  const [draftFeature, setDraftFeature] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleAddFeature = () => {
    const trimmed = draftFeature.trim();
    if (!trimmed) {
      setLocalError('Enter a feature description before adding.');
      return;
    }

    const exists = features.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    );
    if (exists) {
      setLocalError('This feature is already in your list.');
      return;
    }

    onChange([...features, trimmed]);
    setDraftFeature('');
    setLocalError(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddFeature();
    }
  };

  const handleRemoveFeature = (index: number) => {
    onChange(features.filter((_, i) => i !== index));
  };

  const displayError = localError ?? error;

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <label
          htmlFor="expected-feature-input"
          className="block text-xs font-medium text-[#172033]"
        >
          Expected Features
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex-1">
            <Input
              id="expected-feature-input"
              type="text"
              value={draftFeature}
              onChange={(event) => {
                setDraftFeature(event.target.value);
                if (localError) setLocalError(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder="e.g. User authentication with Google OAuth"
              className="h-10"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-10 shrink-0"
            onClick={handleAddFeature}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Feature
          </Button>
        </div>
        {displayError ? (
          <p className="text-xs text-[#DC2626]" role="alert">
            {displayError}
          </p>
        ) : (
          <p className="text-xs text-[#64748B]">
            Add key capabilities one by one (press Enter or click Add Feature).
          </p>
        )}
      </div>

      {features.length > 0 && (
        <ul className="space-y-2">
          {features.map((feature, index) => (
            <li
              key={`${feature}-${index}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#172033]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#635BFF]/10 text-[11px] font-semibold text-[#5145E5]">
                  {index + 1}
                </span>
                <span className="truncate">{feature}</span>
              </span>
              <button
                type="button"
                onClick={() => handleRemoveFeature(index)}
                aria-label={`Remove feature ${feature}`}
                className="rounded-md p-1 text-[#64748B] transition-colors hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
