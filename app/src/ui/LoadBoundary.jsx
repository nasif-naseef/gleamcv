import { Component } from "react";

// Catches a screen whose file did not arrive (or that broke while drawing), so the rest of the
// app stays. `fallback` is shown in its place; `onFail` is told once it is off the page.
// A new `of` (another screen) tries again.
export default class LoadBoundary extends Component {
  state = { failed: false, of: this.props.of };
  static getDerivedStateFromProps({ of }, state) {
    return of === state.of ? null : { failed: false, of };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
