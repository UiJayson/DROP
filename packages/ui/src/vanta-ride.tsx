import { colors, spacing, vanta } from '@drop/ui-tokens';
import { Feather } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from './controls';
import { GlowCard } from './glow';
import { KekeGlyph, YellowStar } from './keke';
import { typeStyle } from './theme';
import { Pill } from './vanta-controls';

export function RideOfferCard({
  name,
  rating,
  rides,
  tag,
  etaLabel,
  spanLabel,
  price,
  acceptLabel,
  onAccept,
  onDecline,
  acceptTestID,
  declineTestID,
}: {
  name: string;
  rating: number;
  rides: number;
  tag: string;
  etaLabel: string;
  spanLabel: string;
  price: string;
  acceptLabel: string;
  onAccept: () => void;
  onDecline?: () => void;
  acceptTestID?: string;
  declineTestID?: string;
}) {
  const initial = name.slice(0, 1).toUpperCase();
  return (
    <GlowCard contentStyle={styles.offerPad}>
      <View style={styles.top}>
        <InitialAvatar letter={initial} size={44} />
        <View style={styles.grow}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.meta}>
            <YellowStar />
            <Text style={styles.metaText}>{rating.toFixed(1)}</Text>
            <Text style={styles.metaDot}>·</Text>
            <Text style={styles.metaText}>{rides.toLocaleString('en-NG')} trips</Text>
          </View>
        </View>
        <View style={styles.end}>
          <Text style={styles.price}>{price}</Text>
          <Text style={styles.place}>Cash</Text>
        </View>
      </View>
      <View style={styles.facts}>
        <Pill label={tag} />
        <View style={styles.fact}>
          <KekeGlyph size={14} color={vanta.muted} />
          <Text style={styles.factText}>{etaLabel} to pickup</Text>
        </View>
        <Text style={styles.factText}>{spanLabel}</Text>
      </View>
      <View style={styles.actions}>
        {onDecline ? (
          <View style={styles.grow}>
            <Button
              size="compact"
              variant="secondary"
              label="Decline"
              onPress={onDecline}
              testID={declineTestID}
              hint={`Decline ${name}`}
            />
          </View>
        ) : null}
        <View style={styles.grow}>
          <Button
            size="compact"
            label={acceptLabel}
            onPress={onAccept}
            testID={acceptTestID}
            hint={`${acceptLabel} ${name}`}
          />
        </View>
      </View>
    </GlowCard>
  );
}

export function RouteTimeline({
  pickupTime,
  pickupName,
  pickupStation,
  pickupAddress,
  dropoffTime,
  dropoffName,
  dropoffStation,
  dropoffAddress,
  children,
}: {
  pickupTime: string;
  pickupName: string;
  pickupStation: string;
  pickupAddress: string;
  dropoffTime: string;
  dropoffName: string;
  dropoffStation: string;
  dropoffAddress: string;
  children?: ReactNode;
}) {
  return (
    <GlowCard>
      <Stop
        time={pickupTime}
        name={pickupName}
        station={pickupStation}
        address={pickupAddress}
        marker="start"
        icon="home"
      />
      <View style={styles.lineCol}>
        <View style={styles.stem} />
      </View>
      <Stop
        time={dropoffTime}
        name={dropoffName}
        station={dropoffStation}
        address={dropoffAddress}
        marker="end"
        icon="map-pin"
      />
      {children ? <View style={styles.chipRow}>{children}</View> : null}
    </GlowCard>
  );
}

function Stop({
  time,
  name,
  station,
  address,
  marker,
}: {
  time: string;
  name: string;
  station: string;
  address: string;
  marker: 'start' | 'end';
  /** Kept for call sites. Stops no longer draw a decorative icon. */
  icon?: keyof typeof Feather.glyphMap;
}) {
  return (
    <View style={styles.stop}>
      <Text style={[styles.time, styles.timeCol]}>{time}</Text>
      <View style={[styles.dot, marker === 'start' ? styles.dotStart : styles.dotEnd]} />
      <View style={styles.grow}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.station}>{station}</Text>
        <Text style={styles.place}>{address}</Text>
      </View>
    </View>
  );
}

export function InitialAvatar({ letter, size = 48 }: { letter: string; size?: number }) {
  return (
    <View style={[styles.avatarInner, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={styles.initial}>{letter}</Text>
    </View>
  );
}

export function FeatureChip({
  icon,
  label,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.chip}>
      <Feather name={icon} size={18} color={vanta.muted} />
      <Text style={styles.chipLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  offerPad: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  initial: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
  },
  grow: { flex: 1 },
  name: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    color: colors.textSecondary,
    ...typeStyle('label'),
  },
  metaDot: {
    color: colors.textTertiary,
    ...typeStyle('label'),
  },
  facts: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  factText: {
    color: colors.textSecondary,
    ...typeStyle('label'),
  },
  end: { alignItems: 'flex-end' },
  time: {
    color: colors.textPrimary,
    ...typeStyle('label'),
    fontFamily: typeStyle('timer').fontFamily,
  },
  price: {
    color: colors.textPrimary,
    ...typeStyle('title'),
    fontVariant: ['tabular-nums'],
  },
  place: {
    color: colors.textSecondary,
    ...typeStyle('caption'),
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  stop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 6,
  },
  dotStart: { backgroundColor: colors.primary },
  dotEnd: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.textPrimary,
  },
  lineCol: {
    marginLeft: 56 + spacing.sm + 4,
    height: 20,
    justifyContent: 'center',
  },
  stem: {
    width: 2,
    height: 20,
    borderRadius: 1,
    backgroundColor: colors.surface3,
  },
  chip: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  chipLabel: {
    color: colors.textPrimary,
    ...typeStyle('caption'),
    textAlign: 'center',
  },
  chipRow: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderColor: colors.separator,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  station: {
    color: colors.textSecondary,
    ...typeStyle('label'),
    marginTop: 2,
  },
  timeCol: {
    width: 56,
  },
  avatarInner: {
    backgroundColor: colors.surface3,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
