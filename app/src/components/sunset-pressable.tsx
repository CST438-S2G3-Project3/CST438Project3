import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, type PressableProps } from 'react-native';

// Keep callers' handlers, disabled states, and styles; add consistent visual feedback.
export const SunsetPressable = forwardRef<ComponentRef<typeof Pressable>, PressableProps>(
  function SunsetPressable({ style, disabled, onHoverIn, onHoverOut, ...props }, ref) {
    const [hovered, setHovered] = useState(false);
    return <Pressable ref={ref} accessibilityRole="button" {...props} disabled={disabled}
      onHoverIn={(event) => { setHovered(true); onHoverIn?.(event); }}
      onHoverOut={(event) => { setHovered(false); onHoverOut?.(event); }}
      style={(state) => [typeof style === 'function' ? style(state) : style,
        !disabled && { opacity: state.pressed ? 0.76 : hovered ? 0.9 : 1 },
        disabled && { opacity: 0.5 }]} />;
  }
);
