import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Linking, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { ErrorState } from '../ui';
import { mapHtml, scriptJson, validPoint, type MapMarker, type MapPoint } from './mapHtml';
export interface OsmMapHandle { center: (point: MapPoint, zoom?: number) => void }
interface Props {
  initialCenter?: MapPoint; initialZoom?: number; markers?: MapMarker[]; editable?: boolean;
  style?: StyleProp<ViewStyle>; onTap?: (point: MapPoint) => void;
  onLongPress?: (point: MapPoint) => void; onSelect?: (id: string) => void;
}
export const OsmMap = forwardRef<OsmMapHandle, Props>(function OsmMap({
  initialCenter={latitude:28.3,longitude:-16.4},initialZoom=7,markers=[],editable=false,style,onTap,onLongPress,onSelect,
},ref) {
  const web=useRef<WebView>(null);
  const [html]=useState(()=>mapHtml(initialCenter,initialZoom));
  const [ready,setReady]=useState(false); const [error,setError]=useState(false);
  useImperativeHandle(ref,()=>({center:(p,zoom=14)=>{if(validPoint(p))web.current?.injectJavaScript(`window.bajarioCenter?.(${scriptJson({...p,zoom})});true;`);}}),[]);
  useEffect(()=>{if(ready)web.current?.injectJavaScript(`window.bajarioUpdate?.(${scriptJson({markers,editable})});true;`);},[markers,editable,ready]);
  return <View style={[{overflow:'hidden',borderRadius:16},style]}>
    <WebView ref={web} source={{html}} originWhitelist={['*']} style={{flex:1}} javaScriptEnabled domStorageEnabled={false}
      applicationNameForUserAgent="Bajario/0.1.0" cacheEnabled mixedContentMode="never" scrollEnabled={false}
      onError={()=>setError(true)} onContentProcessDidTerminate={()=>{setReady(false);web.current?.reload();}}
      onShouldStartLoadWithRequest={request=>{
        if(request.url==='about:blank')return true;
        if(request.url==='https://www.openstreetmap.org/copyright')void Linking.openURL(request.url);
        return false;
      }}
      onMessage={event=>{
        try {
          const data=JSON.parse(event.nativeEvent.data);
          if(data.type==='ready'){setReady(true);setError(false);}
          else if(data.type==='tap' && validPoint(data))onTap?.(data);
          else if(data.type==='longpress' && validPoint(data))onLongPress?.(data);
          else if(data.type==='select' && markers.some(m=>m.id===data.id))onSelect?.(data.id);
        } catch { /* Ignore malformed bridge messages. */ }
      }}/>
    {error && <ErrorState message="No se ha podido abrir el mapa." retry={()=>{setReady(false);setError(false);web.current?.reload();}}/>}
  </View>;
});
