import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { findActive, setActive } from '../src/active';
import { useApi } from '../src/api';
import StartDialog from '../src/StartDialog';
import { c } from '../src/theme';
import { Button, Card, H1, H2, Page, Status, T, Tile, useWide } from '../src/ui';

// Opens the workout you're doing, or lets you start one
export default function Workout() {
  const wide = useWide();
  const [starting, setStarting] = useState(false);
  const { data, error, reload } = useApi('/workouts');
  const active = data && findActive(data);

  useEffect(() => {
    if (data) setActive(active?.id ?? null);
  }, [data, active]);

  if (active) return <Redirect href={`/log/${active.id}`} />;
  return (
    <Page>
      <H1>Workout</H1>
      {!data && <Status error={error} onRetry={reload} />}
      {data && (
        <Card style={[{ alignItems: 'center', gap: 14, paddingVertical: 28 }, wide && { maxWidth: 420 }]}>
          <Tile accent={c.lime} />
          <H2>No workout in progress</H2>
          <T color={c.muted} style={{ textAlign: 'center' }}>Start one and it stays on this tab until you finish.</T>
          <Button icon="plus" title="Start workout" onPress={() => setStarting(true)} style={{ alignSelf: 'stretch' }} />
        </Card>
      )}
      {starting && <StartDialog onClose={() => setStarting(false)} />}
    </Page>
  );
}
