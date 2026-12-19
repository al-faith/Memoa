import { Alert, Platform, type AlertButton, type AlertOptions } from 'react-native';

/**
 * Cross-platform alert helper. On web, React Native's Alert.alert is a no-op,
 * so we fall back to window.alert / window.confirm and invoke the matching
 * button's onPress handler.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons, options);
    return;
  }
  if (typeof window === 'undefined') return;
  const text = message ? `${title}\n\n${message}` : title;
  if (!buttons || buttons.length === 0) {
    window.alert(text);
    return;
  }
  if (buttons.length === 1) {
    window.alert(text);
    const only = buttons[0];
    if (only.style !== 'cancel') only.onPress?.();
    return;
  }
  const confirmButton = buttons.find((button) => button.style !== 'cancel') ?? buttons[buttons.length - 1];
  const cancelButton = buttons.find((button) => button.style === 'cancel');
  if (window.confirm(text)) {
    confirmButton?.onPress?.();
  } else {
    cancelButton?.onPress?.();
  }
}
