import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Polygon, Polyline, Stop, Text as SvgText } from 'react-native-svg';
import { shortDate, toDate } from './format';
import { c, font } from './theme';

// Three evenly spaced round gridlines that cover the data
const ticksFor = (values) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  for (const step of [2.5, 5, 10, 20, 25, 50, 100, 250, 500]) {
    const low = Math.floor(min / step) * step;
    if (low + step * 2 >= max) return [low, low + step, low + step * 2];
  }
};

export default function Chart({ name, sessions }) {
  const [width, setWidth] = useState(0);
  const height = width > 600 ? 260 : 180;
  const left = 44, right = 16, top = 26, bottom = 34;

  const ticks = ticksFor(sessions.map((p) => p.top_weight_kg));
  const times = sessions.map((p) => toDate(p.workout_date).getTime());
  const span = times.at(-1) - times[0];
  const x = (t) => (span ? left + 10 + ((t - times[0]) / span) * (width - left - right - 10) : (left + width - right) / 2);
  const y = (kg) => top + (1 - (kg - ticks[0]) / (ticks[2] - ticks[0])) * (height - top - bottom);
  const points = sessions.map((p, i) => [x(times[i]), y(p.top_weight_kg)]);
  const first = sessions[0];
  const last = sessions.at(-1);
  const label = { fill: c.muted, fontSize: 11, fontFamily: font[400] };

  // Weights above the dots, newest first, leaving out any that would overlap
  const named = new Set();
  let edge = Infinity;
  for (let i = points.length - 1; i >= 0; i--) {
    if (edge - points[i][0] >= 38) { named.add(i); edge = points[i][0]; }
  }

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }} role="img"
      aria-label={`${name} top set: ${first.top_weight_kg} kg on ${shortDate(first.workout_date)}, ${last.top_weight_kg} kg on ${shortDate(last.workout_date)}`}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.lime} stopOpacity={0.38} /><Stop offset="1" stopColor={c.lime} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {ticks.map((t) => <Line key={t} x1={left} x2={width} y1={y(t)} y2={y(t)} stroke={c.border} />)}
          {ticks.map((t) => <SvgText key={t} x={0} y={y(t) + 4} {...label}>{t}</SvgText>)}
          {span > 0 && (
            <Polygon fill="url(#fade)"
              points={[...points, [points.at(-1)[0], y(ticks[0])], [points[0][0], y(ticks[0])]].map((p) => p.join(',')).join(' ')} />
          )}
          <Polyline points={points.map((p) => p.join(',')).join(' ')} fill="none" stroke={c.lime} strokeWidth={3}
            strokeLinejoin="round" strokeLinecap="round" />
          {points.map(([px, py], i) => {
            const isLast = i === points.length - 1;
            return <Circle key={sessions[i].workout_id} cx={px} cy={py} r={isLast ? 7 : 4} fill={c.lime}
              stroke={c.card} strokeWidth={isLast ? 3 : 0} />;
          })}
          {points.map(([px, py], i) => named.has(i) && (
            <SvgText key={sessions[i].workout_id} x={px} y={py - 12} textAnchor={i && i === points.length - 1 ? 'end' : 'middle'} {...label} fill={c.text} fontFamily={font[600]}>
              {sessions[i].top_weight_kg}
            </SvgText>
          ))}
          <SvgText x={points[0][0]} y={height - 8} textAnchor={span ? 'start' : 'middle'} {...label}>{shortDate(first.workout_date)}</SvgText>
          {span > 0 && <SvgText x={width - 4} y={height - 8} textAnchor="end" {...label}>{shortDate(last.workout_date)}</SvgText>}
        </Svg>
      )}
    </View>
  );
}
