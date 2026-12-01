export function readBrandColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    black: styles.getPropertyValue('--black').trim(),
    white: styles.getPropertyValue('--white').trim(),
    gray: styles.getPropertyValue('--gray').trim(),
    accent: styles.getPropertyValue('--accent').trim(),
    panel: styles.getPropertyValue('--panel').trim(),
    raised: styles.getPropertyValue('--panel-raised').trim(),
    line: styles.getPropertyValue('--line').trim(),
    controlBorder: styles.getPropertyValue('--control-border').trim(),
  };
}
