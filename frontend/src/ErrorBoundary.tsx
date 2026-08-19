import { Component, type ErrorInfo, type ReactNode } from 'react'

/**
 * A blank white page tells you nothing. This puts the actual error on screen,
 * which is the difference between a screenshot that diagnoses itself and one
 * that only says "it broke".
 */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null; stack: string }
> {
  state = { error: null as Error | null, stack: '' }

  static getDerivedStateFromError(error: Error) {
    return { error, stack: '' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ error, stack: info.componentStack ?? '' })
  }

  render() {
    const { error, stack } = this.state
    if (!error) return this.props.children

    return (
      <div style={{ padding: 28, font: '13px ui-monospace, SFMono-Regular, Menlo, monospace' }}>
        <h1 style={{ font: '600 17px ui-sans-serif, system-ui', margin: '0 0 10px' }}>
          CryoDiagram hit a runtime error
        </h1>
        <pre style={{ color: '#b03a3a', whiteSpace: 'pre-wrap', margin: '0 0 16px' }}>
          {error.message}
        </pre>
        <pre style={{ opacity: 0.6, whiteSpace: 'pre-wrap', fontSize: 11 }}>{stack}</pre>
      </div>
    )
  }
}
