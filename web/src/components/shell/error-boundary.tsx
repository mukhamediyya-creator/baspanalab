import { Component, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"

/** A page that fails to load (for example after an update) offers a reload instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode; title: string; text: string; action: string }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Empty className="min-h-[60vh]">
        <EmptyHeader>
          <EmptyTitle>{this.props.title}</EmptyTitle>
          <EmptyDescription>{this.props.text}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={() => location.reload()}>{this.props.action}</Button>
        </EmptyContent>
      </Empty>
    )
  }
}
