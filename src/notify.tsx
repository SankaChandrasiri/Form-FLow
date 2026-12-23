import { Alert, Share } from 'react-native';

export interface NoticeButton { text: string; danger?: boolean; onPress?(): void }
export const notify = (title: string, message?: string, buttons?: NoticeButton[]) =>
  Alert.alert(title, message, buttons?.map(b => ({ text: b.text, onPress: b.onPress, style: b.danger ? 'destructive' as const : 'default' as const })));
export const NoticeHost = () => null;
export const exportText = (_filename: string, text: string) => { Share.share({ title: 'FormFlow data', message: text }).catch(() => {}); };
