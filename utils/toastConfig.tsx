import { BaseToast, ErrorToast, ToastConfigParams } from 'react-native-toast-message';
import { Theme } from '@/constants/Theme';

export const toastConfig = {
  success: (props: ToastConfigParams<any>) => (
    <BaseToast
      {...props}
      style={{
        borderLeftColor: Theme.colors.success,
        backgroundColor: Theme.colors.background.secondary,
        borderLeftWidth: 5,
      }}
      contentContainerStyle={{
        paddingHorizontal: 15,
      }}
      text1Style={{
        fontSize: Theme.typography.fontSize.base,
        fontWeight: Theme.typography.fontWeight.semibold,
        color: Theme.colors.text.primary,
      }}
      text2Style={{
        fontSize: Theme.typography.fontSize.sm,
        color: Theme.colors.text.secondary,
      }}
    />
  ),
  error: (props: ToastConfigParams<any>) => (
    <ErrorToast
      {...props}
      style={{
        borderLeftColor: Theme.colors.error,
        backgroundColor: Theme.colors.background.secondary,
        borderLeftWidth: 5,
      }}
      contentContainerStyle={{
        paddingHorizontal: 15,
      }}
      text1Style={{
        fontSize: Theme.typography.fontSize.base,
        fontWeight: Theme.typography.fontWeight.semibold,
        color: Theme.colors.text.primary,
      }}
      text2Style={{
        fontSize: Theme.typography.fontSize.sm,
        color: Theme.colors.text.secondary,
      }}
    />
  ),
  info: (props: ToastConfigParams<any>) => (
    <BaseToast
      {...props}
      style={{
        borderLeftColor: Theme.colors.accent.cyan,
        backgroundColor: Theme.colors.background.secondary,
        borderLeftWidth: 5,
      }}
      contentContainerStyle={{
        paddingHorizontal: 15,
      }}
      text1Style={{
        fontSize: Theme.typography.fontSize.base,
        fontWeight: Theme.typography.fontWeight.semibold,
        color: Theme.colors.text.primary,
      }}
      text2Style={{
        fontSize: Theme.typography.fontSize.sm,
        color: Theme.colors.text.secondary,
      }}
    />
  ),
};
