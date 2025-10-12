// components/MatrixView.tsx
import React, { useRef, useState } from 'react';
import { View, ScrollView, StyleSheet, NativeSyntheticEvent, NativeScrollEvent, Platform } from 'react-native';
import { useColorScheme } from 'react-native';
import { ThemedText } from './ThemedText';
import { CrosspointButton } from './CrosspointButton';
import { Meter } from './Meter';
import { MeterLevels, MatrixDestination, MatrixSource } from '../services/Api';
import { Colors } from '../constants/Colors'; // Import Colors

interface MatrixViewProps {
  sources: MatrixSource[];
  destinations: MatrixDestination[];
  meterLevels: MeterLevels;
  onButtonClick: (dst: MatrixDestination, src: MatrixSource) => void;
}

// Layout Constants
const ROW_HEIGHT = 50;
const HEADER_HEIGHT = 60;
const METER_HEIGHT = 220;
const SOURCE_CELL_WIDTH = 80;
const DEST_LABEL_WIDTH = 120;
const SCROLLBAR_HEIGHT = 15;

export const MatrixView: React.FC<MatrixViewProps> = ({ sources, destinations, meterLevels, onButtonClick }) => {
  const colorScheme = useColorScheme() ?? 'light'; // Get the current theme
  const theme = Colors[colorScheme];
  const headerScrollViewRef = useRef<ScrollView>(null);
  const bodyScrollViewRef = useRef<ScrollView>(null);
  const scrollbarRef = useRef<ScrollView>(null); // Ref for the bottom scrollbar
  const [contentWidth, setContentWidth] = useState(0); // To set the width of the scrollbar content

  // Ref to prevent onScroll feedback loops
  const scrollResponder = useRef<'header' | 'body' | 'scrollbar' | null>(null);

  const getButtonState = (dst: MatrixDestination, src: MatrixSource): ('patched' | 'desired_inactive' | 'overpatched' | 'unpatched') => {
    // ... (logic from before)
    const isDesired = dst.desired?.src === src.id;
    const isActiveInOthers = !!dst.others?.some(o => o.src === src.id);
    if (isDesired) {
      return (dst.state === 'patched' || dst.state === 'partial') ? 'patched' : 'desired_inactive';
    } else if (isActiveInOthers) {
      return 'overpatched';
    }
    return 'unpatched';
  };

  const syncScroll = (event: NativeSyntheticEvent<NativeScrollEvent>, source: 'header' | 'body' | 'scrollbar') => {
    // If this scroll event was triggered by our code, ignore it.
    if (scrollResponder.current !== null && scrollResponder.current !== source) {
      return;
    }
    scrollResponder.current = source;
    
    const xOffset = event.nativeEvent.contentOffset.x;
    
    // Sync the other two scroll views
    if (source !== 'header') {
      headerScrollViewRef.current?.scrollTo({ x: xOffset, animated: false });
    }
    if (source !== 'body') {
      bodyScrollViewRef.current?.scrollTo({ x: xOffset, animated: false });
    }
    if (source !== 'scrollbar') {
        scrollbarRef.current?.scrollTo({ x: xOffset, animated: false });
    }
  };
  
  return (
    <View style={styles.container}>
      {/* --- Section 1: Fixed Headers (Meters and Source Names) --- */}
      <View style={styles.fixedHeaderContainer}>
        <ScrollView
          ref={headerScrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false} // Hide the header's own scrollbar
          scrollEventThrottle={16}
          onScroll={(e) => syncScroll(e, 'header')}
          onScrollEndDrag={() => (scrollResponder.current = null)}
        >
          {/* We use onLayout to measure the total width of the content */}
          <View onLayout={(e) => setContentWidth(e.nativeEvent.layout.width)}>
            <View style={styles.meterRow}>
              {sources.map(src => {
                const levels = meterLevels[src.id];
                return (
                  <View key={src.id} style={styles.meterCell}>
                    <Meter lpk={levels?.left?.[0]} lrms={levels?.left?.[1]} rpk={levels?.right?.[0]} rrms={levels?.right?.[1]} />
                  </View>
                );
              })}
            </View>
            <View style={styles.sourceHeaderRow}>
              {sources.map(src => (
                <View key={src.id} style={styles.sourceHeaderCell}>
                  <ThemedText style={styles.sourceHeaderText} numberOfLines={2}>{src.name}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
        <View style={styles.headerSpacer} />
      </View>

      {/* --- Section 2: Vertically Scrollable Body --- */}
      <ScrollView style={styles.scrollableBodyContainer}>
        <View style={styles.bodyLayout}>
          <ScrollView
            ref={bodyScrollViewRef}
            horizontal
            nestedScrollEnabled={true} // For native gesture handling
            showsHorizontalScrollIndicator={false} // Hide the body's own scrollbar
            scrollEventThrottle={16}
            onScroll={(e) => syncScroll(e, 'body')}
            onScrollEndDrag={() => (scrollResponder.current = null)}
            style={styles.gridScroll}
          >
            <View style={styles.gridContentContainer}>
                {destinations.map((dst,index) => (
                <View key={dst.id} style={[styles.gridRow,
                  index % 2 === 1 && { backgroundColor: theme.zebraRow }]} // Apply alternating style
                >
                  {sources.map(src => (
                    <CrosspointButton key={`${dst.id}-${src.id}`} state={getButtonState(dst, src)} onClick={() => onButtonClick(dst, src)} />
                  ))}
                  <View style={{ flex: 1 }} />
                </View>
              ))}
            </View>
          </ScrollView>
          <View style={styles.destinationLabelsContainer}>
            {destinations.map((dst, index) => (
              <View
                key={dst.id}
                style={[
                  styles.destinationLabelCell,
                  index % 2 === 1 && { backgroundColor: theme.zebraRow } // Apply alternating style
                ]}
              >
                <ThemedText style={styles.destinationLabelText} numberOfLines={2}>{dst.name}</ThemedText>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      
      {/* --- Section 3: The Fake Bottom Scrollbar --- */}
      <View style={styles.scrollbarContainer}>
        <ScrollView
          ref={scrollbarRef}
          horizontal
          showsHorizontalScrollIndicator={true}
          onScroll={(e) => syncScroll(e, 'scrollbar')}
          onScrollEndDrag={() => (scrollResponder.current = null)}
          style={{marginLeft: Platform.OS === 'web' ? 0 : -DEST_LABEL_WIDTH }}
        >
          {/* This inner view must have the same width as the grid content */}
          <View style={{ width: contentWidth, height: 1 }} />
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fixedHeaderContainer: {
    flexDirection: 'row',
    height: METER_HEIGHT + HEADER_HEIGHT,
    borderBottomWidth: 2,
    borderColor: '#999',
  },
  meterRow: { flexDirection: 'row', height: METER_HEIGHT },
  meterCell: { width: SOURCE_CELL_WIDTH, justifyContent: 'center', alignItems: 'center' },
  sourceHeaderRow: { flexDirection: 'row', height: HEADER_HEIGHT },
  sourceHeaderCell: {
    width: SOURCE_CELL_WIDTH,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 5,
    borderLeftWidth: 1,
    borderColor: '#ccc',
  },
  sourceHeaderText: { fontWeight: 'bold', fontSize: 12, textAlign: 'center' },
  headerSpacer: { width: DEST_LABEL_WIDTH },
  scrollableBodyContainer: {
    flex: 1,
  },
  gridScroll: {
    flex: 1,
  },
  gridContentContainer: {
    minWidth: '100%', // This makes the content area expand to fill the ScrollView frame
  },
  bodyLayout: {
    flexDirection: 'row',
  },
  gridRow: {
    flexDirection: 'row',
    height: ROW_HEIGHT,
    alignItems: 'center',
    //borderBottomWidth: 1,
    //borderColor: '#ccc'
  },
  destinationLabelsContainer: {
    width: DEST_LABEL_WIDTH,
    borderLeftWidth: 2,
    borderColor: '#999',
  },
  destinationLabelCell: {
    height: ROW_HEIGHT,
    justifyContent: 'center',
    paddingLeft: 10,
    //borderBottomWidth: 1,
    //borderColor: '#ccc',
  },
  destinationLabelText: { fontWeight: 'bold', fontSize: 12 },
  scrollbarContainer: {
    height: SCROLLBAR_HEIGHT,
    // On web, the scrollbar should not go under the labels. On native it can.
    paddingRight: Platform.OS === 'web' ? DEST_LABEL_WIDTH : 0,
  }
});
