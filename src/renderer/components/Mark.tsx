import portrait from '../assets/shelby.jpg';

interface MarkProps {
  size?: number;
  className?: string;
  color?: string;
}

/**
 * Shelby mark — the portrait supplied for the product, cropped to a circle so
 * it reads the same at 24px in the top bar and 96px on the boot screen.
 * `color` draws the hairline ring in the active theme token.
 */
export function Mark({ size = 26, className, color }: MarkProps) {
  return (
    <img
      src={portrait}
      width={size}
      height={size}
      className={className ? `shelby-mark ${className}` : 'shelby-mark'}
      style={{
        width: size,
        height: size,
        boxShadow: color ? `0 0 0 1px ${color}` : undefined,
      }}
      alt="SHELBY VIBECODER 02"
      draggable={false}
    />
  );
}
