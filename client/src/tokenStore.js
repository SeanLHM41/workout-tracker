import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Keeps you logged in between visits: the Keychain on iPhone, localStorage in browsers
const KEY = 'workout-log-token';
const web = Platform.OS === 'web';

export const loadToken = async () => (web ? localStorage.getItem(KEY) : SecureStore.getItemAsync(KEY));
export const saveToken = async (token) => (web ? localStorage.setItem(KEY, token) : SecureStore.setItemAsync(KEY, token));
export const clearToken = async () => (web ? localStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY));
