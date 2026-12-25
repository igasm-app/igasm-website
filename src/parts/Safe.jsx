import { Component } from "react";

/** Light that cannot be drawn is simply not there; the words never go with it. */
export default class Safe extends Component {
  state = { ok: true };
  static getDerivedStateFromError() {
    return { ok: false };
  }
  componentDidCatch() {}
  render() {
    return this.state.ok ? this.props.children : null;
  }
}
