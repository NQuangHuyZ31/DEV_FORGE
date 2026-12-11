import { createElement, lazy, type ComponentType, type ReactNode } from 'react'

/**
 * Wraps a named-export tool component into a React.lazy renderer for route code-splitting.
 */
export function createLazyRenderer<P extends object = Record<string, never>>(
  loader: () => Promise<ComponentType<P>>,
): (props?: P) => ReactNode {
  const LazyComponent = lazy(() => loader().then((Component) => ({ default: Component })))
  return (props?: P) => createElement(LazyComponent, (props ?? {}) as P)
}
