import { View } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useTheme } from '../design/ThemeProvider';
import { affinityBand, affinityColors } from '../design/affinity';
export function AffinityPanel({score,children}:{score:number|null|undefined}&PropsWithChildren) {
  const {dark,colors}=useTheme();const band=affinityBand(score);
  return <View style={{gap:10,padding:16,borderRadius:14,backgroundColor:band===null?colors.soft:affinityColors[dark?'dark':'light'][band]}}>{children}</View>;
}
