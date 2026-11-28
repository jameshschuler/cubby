export function getProgressIndicatorClass(percent: number): string {
  if (percent >= 100) {
    return '[&_[data-slot=progress-indicator]]:bg-growth';
  }

  if (percent >= 60) {
    return '[&_[data-slot=progress-indicator]]:bg-chart-3';
  }

  return '[&_[data-slot=progress-indicator]]:bg-primary';
}

export function getTargetStatusClass(saved: number, target: number): string {
  if (target <= 0) {
    return '';
  }

  return saved >= target ? 'text-growth' : 'text-chart-3';
}
