import { BlurTargetView } from 'expo-blur';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { StyleSheet, type View } from 'react-native';

export type BlurTargetRef = RefObject<ComponentRef<typeof View> | null>;

interface TabBlurContextValue {
  registerTarget: (routeName: string, ref: BlurTargetRef) => void;
  getTarget: (routeName: string) => BlurTargetRef | undefined;
  version: number;
}

const TabBlurContext = createContext<TabBlurContextValue | null>(null);

export function TabBlurProvider({ children }: { children: ReactNode }) {
  const targetsRef = useRef<Record<string, BlurTargetRef>>({});
  const [version, setVersion] = useState(0);

  const registerTarget = useCallback((routeName: string, ref: BlurTargetRef) => {
    targetsRef.current[routeName] = ref;
    setVersion((v) => v + 1);
  }, []);

  const getTarget = useCallback((routeName: string) => {
    return targetsRef.current[routeName];
  }, []);

  const value = useMemo(
    () => ({ registerTarget, getTarget, version }),
    [registerTarget, getTarget, version]
  );

  return (
    <TabBlurContext.Provider value={value}>{children}</TabBlurContext.Provider>
  );
}

export function useTabBlurTarget(routeName: string | undefined): {
  ref: BlurTargetRef | undefined;
  version: number;
} {
  const ctx = useContext(TabBlurContext);
  if (!ctx || !routeName) {
    return { ref: undefined, version: 0 };
  }
  return { ref: ctx.getTarget(routeName), version: ctx.version };
}

export interface TabBlurTargetProps {
  routeName: string;
  children: ReactNode;
}

export function TabBlurTarget({ routeName, children }: TabBlurTargetProps) {
  const ctx = useContext(TabBlurContext);
  const registerTarget = ctx?.registerTarget;
  const targetRef = useRef<ComponentRef<typeof View> | null>(null);

  useEffect(() => {
    registerTarget?.(routeName, targetRef);
  }, [registerTarget, routeName]);

  return (
    <BlurTargetView ref={targetRef} style={styles.target}>
      {children}
    </BlurTargetView>
  );
}

const styles = StyleSheet.create({
  target: {
    flex: 1,
  },
});
