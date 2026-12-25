import { forwardRef, type ComponentRef, type Ref } from 'react';
import {
  Pressable as RNPressable,
  View as RNView,
  type PressableProps,
  type ViewProps,
} from 'react-native';

/** Host instance for RN 0.88, whose View/Pressable ref types resolve to the component instead. */
export type HostViewRef = ComponentRef<typeof RNView>;
export type HostPressableRef = ComponentRef<typeof RNPressable>;

function assignRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') {
    ref(node);
    return;
  }
  if (ref) {
    ref.current = node;
  }
}

export const HostView = forwardRef<HostViewRef, ViewProps>(function HostView(props, ref) {
  return <RNView {...props} ref={(node) => assignRef(ref, node as HostViewRef | null)} />;
});

export const HostPressable = forwardRef<HostPressableRef, PressableProps>(
  function HostPressable(props, ref) {
    return (
      <RNPressable {...props} ref={(node) => assignRef(ref, node as HostPressableRef | null)} />
    );
  },
);
