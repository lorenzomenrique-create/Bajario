import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { themes, type ThemePreference } from './tokens';
const ThemeContext = createContext<{colors:typeof themes.light | typeof themes.dark;dark:boolean;preference:ThemePreference;setPreference:(value:ThemePreference)=>Promise<void>}>({ colors: themes.light, dark: false, preference: 'light' as ThemePreference,
  setPreference: async (_value: ThemePreference): Promise<void> => {} });
export function ThemeProvider({ children }: PropsWithChildren) {
  const db = useSQLiteContext();
  const system = useColorScheme();
  const [preference, update] = useState<ThemePreference>('light');
  useEffect(() => { let active = true;
    db.getFirstAsync<{value: string}>('SELECT value FROM settings WHERE key=?', 'theme').then(row => {
      if (active && (row?.value === 'light' || row?.value === 'dark' || row?.value === 'system')) update(row.value);
    }).catch(() => { /* Keep the accessible default; writes surface errors to the settings screen. */ });
    return () => { active = false; };
  }, [db]);
  const dark = preference === 'dark' || preference === 'system' && system === 'dark';
  async function setPreference(value: ThemePreference) {
    await db.runAsync('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', 'theme', value);
    update(value);
  }
  return <ThemeContext.Provider value={{colors: dark ? themes.dark : themes.light, dark, preference, setPreference}}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
