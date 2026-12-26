import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { rest } from '../src/format';
import { c } from '../src/theme';
import { resetTimer, startTimer, stopTimer, useTimer } from '../src/timer';
import { Button, Card, H1, Page, T } from '../src/ui';

const SIZE = 236;
const RADIUS = SIZE / 2 - 8;
const LENGTH = 2 * Math.PI * RADIUS;

export default function Timer() {
  const { seconds, running, started } = useTimer();
  const share = (seconds % 60) / 60; // the ring goes round once a minute

  return (
    <Page>
      <H1>Timer</H1>
      <Card style={{ alignItems: 'center', gap: 20, paddingVertical: 20 }}>
        <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }} aria-hidden>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={c.border} strokeWidth={9} />
            {share > 0 && (
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={c.lime} strokeWidth={9}
                strokeLinecap="round" strokeDasharray={[LENGTH * share, LENGTH]} />
            )}
          </Svg>
          <T role="timer" w="d700" size={52} style={{ fontVariant: ['tabular-nums'] }}>{rest(seconds)}</T>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
          <Button kind="soft" height={48} title="Reset" disabled={!started} onPress={resetTimer} style={{ flex: 1 }} />
          <Button kind={running ? 'danger' : 'primary'} height={48} title={running ? 'Stop' : 'Start'} onPress={running ? stopTimer : startTimer} style={{ flex: 1 }} />
        </View>
      </Card>
    </Page>
  );
}
