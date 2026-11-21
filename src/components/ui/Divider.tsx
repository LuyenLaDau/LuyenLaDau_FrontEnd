interface DividerProps {
  text?: string;
  className?: string;
}

export default function Divider({ text, className = "" }: DividerProps) {
  if (!text) {
    return <hr className={`border-neutral-200 ${className}`} />;
  }

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <div className="flex-1 h-px bg-neutral-200" />
      <span className="font-label text-base uppercase tracking-widest text-neutral-400 whitespace-nowrap">
        {text}
      </span>
      <div className="flex-1 h-px bg-neutral-200" />
    </div>
  );
}
