const STATUS_STYLES = {
  Disponible: 'bg-sage-bg text-sage-text border-sage-border',
  Agotado: 'bg-soldrose-bg text-soldrose-text border-soldrose-border',
  Vendido: 'bg-soldrose-bg text-soldrose-text border-soldrose-border',
};

const DOT_STYLES = {
  Disponible: 'bg-sage-text',
  Agotado: 'bg-soldrose-text',
  Vendido: 'bg-soldrose-text',
};

export default function StatusBadge({ status = 'Disponible', size = 'sm', className = '' }) {
  const displayStatus = status === 'Vendido' ? 'Agotado' : status;
  const style = STATUS_STYLES[displayStatus] || STATUS_STYLES.Disponible;
  const dot = DOT_STYLES[displayStatus] || DOT_STYLES.Disponible;
  const padding = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-wide backdrop-blur-sm ${padding} ${style} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {displayStatus}
    </span>
  );
}
