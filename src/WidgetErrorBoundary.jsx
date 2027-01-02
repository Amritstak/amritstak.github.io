import { Component } from "react";

export default class WidgetErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="widget-error" role="alert">
          <strong>{this.props.title}</strong>
          <p>{this.props.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}
