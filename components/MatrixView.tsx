// components/MatrixView.tsx
import React, { useRef, useState } from 'react';
import { View, ScrollView, StyleSheet, NativeSyntheticEvent, NativeScrollEvent, Platform } from 'react-native';
import { useColorScheme } from 'react-native';
import { ThemedText } from './ThemedText';
import { CrosspointButton } from './CrosspointButton';
import { Meter } from './Meter';
import { MeterLevels, MatrixDestination, MatrixSource } from '../services/Api';
import { Colors } from '../constants/Colors';

interface MatrixViewProps {
  sources: MatrixSource[];
  destinations: MatrixDestination[];
  meterLevels: MeterLevels;
  onButtonClick: (dst: MatrixDestination, src: MatrixSource | null) => void;
}

// Layout Constants
const ROW_HEIGHT = 50;
const HEADER_HEIGHT = 60;
const METER_HEIGHT = 220;
const SOURCE_CELL_WIDTH = 80;
const DEST_LABEL_WIDTH = 120;
const SCROLLBAR_HEIGHT = 15;

export const MatrixView: React.FC<MatrixViewProps> = ({ sources, destinations, meterLevels, onButtonClick }) => {
  const colorScheme = useColorScheme() ?? 'light';
  const theme = Colors[colorScheme];
  const headerScrollViewRef = useRef<ScrollView>(null);
  const bodyScrollViewRef = useRef<ScrollView>(null);
  const scrollbarRef = useRef<ScrollView>(null);
  const [contentWidth, setContentWidth] = useState(0);

  // Track which ScrollView is currently being touched
  const isScrolling = useRef(false);

  const getButtonState = (dst: MatrixDestination, src: MatrixSource): ('patched' | 'desired_inactive' | 'overpatched' | 'unpatched') => {
    const isDesired = dst.desired?.src === src.id;
    const isActiveInOthers = !!dst.others?.some(o => o.src === src.id);
    if (isDesired) {
      return (dst.state === 'patched' || dst.state === 'partial') ? 'patched' : 'desired_inactive';
    } else if (isActiveInOthers) {
      return 'overpatched';
    }
    return 'unpatched';
  };

  const syncScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const xOffset = event.nativeEvent.contentOffset.x;
    
    // Sync all three scroll views to the same offset
    headerScrollViewRef.current?.scrollTo({ x: xOffset, animated: false });
    bodyScrollViewRef.current?.scrollTo({ x: xOffset, animated: false });
    scrollbarRef.current?.scrollTo({ x: xOffset, animated: false });
  };

  const handleButtonClick = (dst: MatrixDestination, src: MatrixSource) => {
    const currentState = getButtonState(dst, src);
    const currentlySelected = dst.desired?.src === src.id;
    
    // If clicking the already selected button, toggle it off
    if (currentlySelected) {
      onButtonClick(dst, null);
    } else {
      // Otherwise, select this source (radio button behavior)
      onButtonClick(dst, src);
    }
  };
  
  return (
    <View style={styles.container}>
      {/* --- Section 1: Fixed Headers (Meters and Source Names) --- */}
      <View style={styles.fixedHeaderContainer}>
        <ScrollView
          ref={headerScrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={syncScroll}
          onScrollBeginDrag={() => (isScrolling.current = true)}
          onScrollEndDrag={() => (isScrolling.current = false)}
          onMomentumScrollEnd={() => (isScrolling.current = false)}
        >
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
        {/* Zebra stripe background layer */}
        <View style={styles.zebraContainer}>
          {destinations.map((dst, index) => (
            <View
              key={`zebra-${dst.id}`}
              style={[
                styles.zebraStripe,
                index % 2 === 1 && { backgroundColor: theme.zebraRow }
              ]}
            />
          ))}
        </View>

        {/* Grid and labels on top of zebra stripes */}
        <View style={styles.bodyLayout}>
          <ScrollView
            ref={bodyScrollViewRef}
            horizontal
            nestedScrollEnabled={true}
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={syncScroll}
            onScrollBeginDrag={() => (isScrolling.current = true)}
            onScrollEndDrag={() => (isScrolling.current = false)}
            onMomentumScrollEnd={() => (isScrolling.current = false)}
            style={styles.gridScroll}
          >
            <View style={styles.gridContentContainer}>
                {destinations.map((dst) => (
                <View key={dst.id} style={styles.gridRow}>
                  {sources.map(src => (
                    <CrosspointButton 
                      key={`${dst.id}-${src.id}`} 
                      state={getButtonState(dst, src)} 
                      onClick={() => handleButtonClick(dst, src)} 
                    />
                  ))}
                  <View style={{ flex: 1 }} />
                </View>
              ))}
            </View>
          </ScrollView>
          <View style={styles.destinationLabelsContainer}>
            {destinations.map((dst) => (
              <View
                key={dst.id}
                style={styles.destinationLabelCell}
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
          scrollEventThrottle={16}
          onScroll={syncScroll}
          onScrollBeginDrag={() => (isScrolling.current = true)}
          onScrollEndDrag={() => (isScrolling.current = false)}
          onMomentumScrollEnd={() => (isScrolling.current = false)}
          style={{marginLeft: Platform.OS === 'web' ? 0 : -DEST_LABEL_WIDTH }}
        >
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
  zebraContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
  },
  zebraStripe: {
    height: ROW_HEIGHT,
    width: '100%',
  },
  gridScroll: {
    flex: 1,
  },
  gridContentContainer: {
    minWidth: '100%',
  },
  bodyLayout: {
    flexDirection: 'row',
  },
  gridRow: {
    flexDirection: 'row',
    height: ROW_HEIGHT,
    alignItems: 'center',
    backgroundColor: 'transparent',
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
    backgroundColor: 'transparent',
  },
  destinationLabelText: { fontWeight: 'bold', fontSize: 12 },
  scrollbarContainer: {
    height: SCROLLBAR_HEIGHT,
    paddingRight: Platform.OS === 'web' ? DEST_LABEL_WIDTH : 0,
  }
});
