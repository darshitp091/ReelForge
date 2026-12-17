import { useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { oneDark } from '@codemirror/theme-one-dark';
import { Check, Copy } from 'lucide-react';
import { cn } from '../lib/utils';

interface LiveCompositionPaneProps {
  value: object | string;
  onChange?: (nextJson: string) => void;
  readOnly?: boolean;
  title?: string;
  height?: string;
  className?: string;
}

export function LiveCompositionPane({
  value,
  onChange,
  readOnly = true,
  title = 'movie_definition.json',
  height = '380px',
  className,
}: LiveCompositionPaneProps) {
  const [copied, setCopied] = useState(false);

  const formatted = useMemo(() => {
    if (typeof value === 'string') return value;
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return '{}';
    }
  }, [value]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border border-white/[0.09] bg-[#0B0B0D]',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-white/[0.09] bg-[#121216] px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-xs text-[#FAFAFA] truncate">{title}</span>
          <span className="text-xs text-[#52525B] hidden sm:inline">·</span>
          <span className="font-mono text-[11px] text-[#A1A1AA] hidden sm:inline">
            JSON Schema
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.09] bg-[#0B0B0D] px-2.5 py-1 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy JSON</span>
            </>
          )}
        </button>
      </div>

      <div className="text-xs leading-relaxed [&_.cm-editor]:!bg-[#0B0B0D] [&_.cm-gutters]:!bg-[#0B0B0D] [&_.cm-gutters]:!border-white/[0.06] [&_.cm-gutters]:!text-[#52525B] [&_.cm-scroller]:font-mono">
        <CodeMirror
          value={formatted}
          height={height}
          theme={oneDark}
          extensions={[json()]}
          editable={!readOnly}
          onChange={onChange}
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            highlightActiveLine: !readOnly,
            highlightActiveLineGutter: !readOnly,
          }}
        />
      </div>
    </div>
  );
}
