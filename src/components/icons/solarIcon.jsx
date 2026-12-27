import { Icon, addCollection } from '@iconify/react';
import { solarCollection } from './solarCollection.js';

// Register the bundled Solar subset once so no runtime icon-network request is made.
addCollection(solarCollection);

/**
 * Solar linear icon adapter. Accepts the same common props as the previous
 * Lucide components (size, className, style, aria-hidden, etc.).
 */
export function createSolarIcon(slug) {
  function SolarIcon({
    size = 24,
    strokeWidth,
    className,
    style,
    color,
    'aria-hidden': ariaHidden = true,
    ...rest
  }) {
    return (
      <Icon
        icon={`solar:${slug}`}
        width={size}
        height={size}
        className={className}
        style={style}
        color={color}
        aria-hidden={ariaHidden}
        data-stroke={strokeWidth || undefined}
        {...rest}
      />
    );
  }
  SolarIcon.displayName = `Solar(${slug})`;
  return SolarIcon;
}

export default createSolarIcon;
